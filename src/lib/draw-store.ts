import crypto from "node:crypto";
import type Database from "better-sqlite3";
import { db } from "@/lib/db";
import type { DrawName } from "@/lib/draw";

let ready: Database.Database | undefined;

/** The app's database, with this game's own table created on first use. */
function drawDb() {
  const d = db();
  if (ready === d) return d;
  // draw_order, not drawn_at, decides the order: two draws can share a millisecond.
  d.exec(`
    CREATE TABLE IF NOT EXISTS draw_names (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL UNIQUE,
      draw_order INTEGER UNIQUE,
      drawn_at   TEXT
    )
  `);
  ready = d;
  return d;
}

/** Every name, in the order added. */
export function listNames(): DrawName[] {
  return drawDb().prepare("SELECT id, name, drawn_at FROM draw_names ORDER BY id").all() as DrawName[];
}

/** Names already drawn, latest first. */
export function listDrawn(): DrawName[] {
  return drawDb()
    .prepare("SELECT id, name, drawn_at FROM draw_names WHERE draw_order IS NOT NULL ORDER BY draw_order DESC")
    .all() as DrawName[];
}

/** Returns how many were added; names already on the list are skipped. */
export function addNames(names: string[]): number {
  const d = drawDb();
  const insert = d.prepare("INSERT INTO draw_names (name) VALUES (?) ON CONFLICT (name) DO NOTHING");
  return d.transaction(() => names.reduce((n, name) => n + insert.run(name).changes, 0)).immediate();
}

export function deleteName(id: number) {
  drawDb().prepare("DELETE FROM draw_names WHERE id = ?").run(id);
}

/** Draws one name that hasn't come up yet. False when none are left. */
export function drawName(): boolean {
  const d = drawDb();
  return d.transaction(() => {
    const left = d.prepare("SELECT id FROM draw_names WHERE draw_order IS NULL").all() as { id: number }[];
    if (left.length === 0) return false;
    d.prepare(`
      UPDATE draw_names
      SET draw_order = (SELECT COALESCE(MAX(draw_order), 0) + 1 FROM draw_names),
          drawn_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?
    `).run(left[crypto.randomInt(left.length)].id);
    return true;
  }).immediate();
}

/** New round: every name goes back in the pot. The list itself stays. */
export function resetDraw() {
  drawDb().prepare("UPDATE draw_names SET draw_order = NULL, drawn_at = NULL").run();
}
