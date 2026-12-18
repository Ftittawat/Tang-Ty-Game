/** Bingo caller (/bingo): one number and one question per draw. One of the games in this app. */

export const BINGO_MAX = 99;

/** The question is a copy, so editing the question file doesn't change what was already called. */
export type BingoDraw = { number: number; question: string; drawn_at: string };

/** Fixed time zone, so the server (UTC in Docker) and the browser render the same text. */
export const drawnAt = (iso: string) =>
  new Date(iso).toLocaleString("th-TH", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok",
  });
