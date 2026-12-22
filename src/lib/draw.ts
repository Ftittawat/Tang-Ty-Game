/** Name draw (/draw): picks one name at a time from the list kept in the back office. */

export const NAME_MAX = 60;

/** `drawn_at` is null while the name is still in the pot. */
export type DrawName = { id: number; name: string; drawn_at: string | null };

/** One name per line. Trims, collapses spaces, and drops blanks and repeats. */
export const parseNames = (text: string) => [
  ...new Set(text.split(/\r?\n/).map((s) => s.trim().replace(/\s+/g, " ")).filter(Boolean)),
];
