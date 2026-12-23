import crypto from "node:crypto";
import type Database from "better-sqlite3";
import { db } from "@/lib/db";
import { candidates, setupProblem, type Person } from "@/lib/draw";

let ready: Database.Database | undefined;

/** The app's database, with this game's own tables created on first use. */
function drawDb() {
  const d = db();
  if (ready === d) return d;
  d.exec(`
    CREATE TABLE IF NOT EXISTS draw_names (
      id     INTEGER PRIMARY KEY AUTOINCREMENT,
      name   TEXT NOT NULL UNIQUE,
      family TEXT NOT NULL DEFAULT ''
    );
    -- Turn 1 is the starter, who comes up again in the last turn.
    CREATE TABLE IF NOT EXISTS draw_turns (
      turn    INTEGER PRIMARY KEY,
      name_id INTEGER NOT NULL REFERENCES draw_names (id)
    );
  `);
  // v0.2 databases have draw_names without family (and with two columns that are no longer used).
  const columns = d.pragma("table_info(draw_names)") as { name: string }[];
  if (!columns.some((c) => c.name === "family")) {
    d.exec("ALTER TABLE draw_names ADD COLUMN family TEXT NOT NULL DEFAULT ''");
  }
  ready = d;
  return d;
}

/** Everyone, in the order added. */
export function listPeople(): Person[] {
  return drawDb().prepare("SELECT id, name, family FROM draw_names ORDER BY id").all() as Person[];
}

/** Who has been drawn, in order: each one gets the gift of the one after. */
export function listTurns(): Person[] {
  return drawDb()
    .prepare("SELECT n.id, n.name, n.family FROM draw_turns t JOIN draw_names n ON n.id = t.name_id ORDER BY t.turn")
    .all() as Person[];
}

/** Changing people halfway could break pairs already shown, so the list is locked during a round. */
function edit<T>(change: (d: Database.Database) => T): T | null {
  const d = drawDb();
  return d.transaction(() => (d.prepare("SELECT 1 FROM draw_turns").get() ? null : change(d))).immediate();
}

/** Returns how many were added (names already on the list are skipped), or null when locked. */
export const addNames = (names: string[], family: string) =>
  edit((d) => {
    const insert = d.prepare("INSERT INTO draw_names (name, family) VALUES (?, ?) ON CONFLICT (name) DO NOTHING");
    return names.reduce((n, name) => n + insert.run(name, family).changes, 0);
  });

/** Null when locked. */
export const setFamily = (id: number, family: string) =>
  edit((d) => d.prepare("UPDATE draw_names SET family = ? WHERE id = ?").run(family, id).changes);

/** Null when locked. */
export const deleteName = (id: number) =>
  edit((d) => d.prepare("DELETE FROM draw_names WHERE id = ?").run(id).changes);

/**
 * Plays the next turn. `seen` is how many turns the caller's screen shows, so a second click or
 * another device can't draw on someone's behalf. Returns an error message, or null.
 */
export function drawNext(seen: number): string | null {
  const d = drawDb();
  return d.transaction(() => {
    const people = listPeople();
    const turns = listTurns();
    if (turns.length !== seen) return "มีคนกดจับไปก่อนแล้ว นี่คือผลล่าสุด";
    let pool: Person[];
    if (turns.length === 0) {
      const problem = setupProblem(people);
      if (problem) return problem;
      pool = people;
    } else {
      if (turns.length > people.length) return "จับครบทุกคนแล้ว รอแอดมินเริ่มรอบใหม่";
      const drawn = new Set(turns.map((p) => p.id));
      pool = candidates(turns[turns.length - 1], people.filter((p) => !drawn.has(p.id)), turns[0]);
      if (pool.length === 0) return "จับต่อไม่ได้ ให้แอดมินเริ่มรอบใหม่";
    }
    d.prepare("INSERT INTO draw_turns (turn, name_id) VALUES (?, ?)").run(turns.length + 1, pool[crypto.randomInt(pool.length)].id);
    return null;
  }).immediate();
}

/** New round: clears the results. People and families stay. */
export function resetDraw() {
  drawDb().prepare("DELETE FROM draw_turns").run();
}
