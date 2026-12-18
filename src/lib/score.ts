/** Scoreboard (/score): one big screen and phone remotes, joined by a room code. Shared by server and browser. */

export type Team = "a" | "b";

export const TEAMS: Record<Team, { name: string; text: string; bg: string; ring: string }> = {
  a: { name: "ทีม A", text: "text-sky-600", bg: "bg-sky-600", ring: "ring-sky-600/25" },
  b: { name: "ทีม B", text: "text-[#ff9500]", bg: "bg-[#ff9500]", ring: "ring-[#ff9500]/25" },
};

export type ScoreState = { code: string; a: number; b: number; version: number };

/** What the stream sends: the new state and which remote request caused it, or that the room was closed. */
export type ScoreEvent = (ScoreState & { opId?: string; closed?: undefined }) | { code: string; closed: true };

export type ScoreOp =
  | { action: "add"; team: Team; delta: number; opId: string }
  | { action: "reset"; opId: string };

/** Largest step for one tap or typed number. */
export const DELTA_MAX = 9999;

export const ROOM_CODE_LENGTH = 6;

/** localStorage: the room this computer last showed, for "กลับห้องเดิม" on /score. */
export const LAST_ROOM_KEY = "tangty-game:score-room";

/** Accepts "123456", "123 456", "123-456" → "123456" (or null). */
export function normalizeRoomCode(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits.length === ROOM_CODE_LENGTH ? digits : null;
}

/** "123 456": easier to read off a screen across the room. */
export const formatRoomCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

export function parseOp(body: unknown): ScoreOp | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const opId = typeof b.opId === "string" && b.opId.length <= 64 ? b.opId : "";
  if (b.action === "reset") return { action: "reset", opId };
  if (b.action !== "add" || (b.team !== "a" && b.team !== "b")) return null;
  const delta = b.delta;
  if (typeof delta !== "number" || !Number.isInteger(delta) || delta === 0 || Math.abs(delta) > DELTA_MAX * 50) return null;
  return { action: "add", team: b.team, delta, opId };
}
