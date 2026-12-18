import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import type Database from "better-sqlite3";
import { db } from "@/lib/db";
import { ROOM_CODE_LENGTH, type ScoreEvent, type ScoreOp, type ScoreState } from "@/lib/score";

/** Rooms nobody touched for this long are removed when a new room is made. */
const ROOM_TTL_DAYS = 1;

let ready: Database.Database | undefined;

function scoreDb() {
  const d = db();
  if (ready === d) return d;
  d.exec(`
    CREATE TABLE IF NOT EXISTS score_rooms (
      code       TEXT PRIMARY KEY,
      score_a    INTEGER NOT NULL DEFAULT 0,
      score_b    INTEGER NOT NULL DEFAULT 0,
      version    INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )
  `);
  ready = d;
  return d;
}

/**
 * Pushes every change to the open streams. In-process is enough: the app runs as one container.
 * Kept on globalThis so dev reloads don't split publishers and listeners across two emitters.
 */
const g = globalThis as unknown as { __scoreEvents?: EventEmitter };
const events = (g.__scoreEvents ??= new EventEmitter().setMaxListeners(0));

const SELECT = "SELECT code, score_a AS a, score_b AS b, version FROM score_rooms WHERE code = ?";

export function getRoom(code: string) {
  return scoreDb().prepare(SELECT).get(code) as ScoreState | undefined;
}

export function createRoom(): string {
  const d = scoreDb();
  d.prepare(`DELETE FROM score_rooms WHERE updated_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${ROOM_TTL_DAYS} days')`).run();
  const insert = d.prepare("INSERT OR IGNORE INTO score_rooms (code) VALUES (?)");
  for (;;) {
    const code = String(crypto.randomInt(10 ** ROOM_CODE_LENGTH)).padStart(ROOM_CODE_LENGTH, "0");
    if (insert.run(code).changes > 0) return code;
  }
}

/** Applies one remote request atomically and tells every stream. Undefined when the room doesn't exist. */
export function applyOp(code: string, op: ScoreOp): ScoreState | undefined {
  const d = scoreDb();
  const set =
    op.action === "reset" ? "score_a = 0, score_b = 0"
    : op.team === "a" ? "score_a = score_a + @delta"
    : "score_b = score_b + @delta";
  const state = d
    .prepare(`UPDATE score_rooms SET ${set}, version = version + 1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
              WHERE code = @code RETURNING code, score_a AS a, score_b AS b, version`)
    .get({ code, delta: op.action === "add" ? op.delta : 0 }) as ScoreState | undefined;
  if (state) events.emit(code, { ...state, opId: op.opId || undefined } satisfies ScoreEvent);
  return state;
}

/** "ปิดห้อง" on the big screen: the room and its score are gone, and every open page is told so. */
export function deleteRoom(code: string) {
  const deleted = scoreDb().prepare("DELETE FROM score_rooms WHERE code = ?").run(code).changes > 0;
  if (deleted) events.emit(code, { code, closed: true } satisfies ScoreEvent);
  return deleted;
}

export function subscribe(code: string, listener: (e: ScoreEvent) => void) {
  events.on(code, listener);
  return () => void events.off(code, listener);
}
