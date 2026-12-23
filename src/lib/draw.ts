/**
 * Gift draw (/draw). The first draw picks who starts; after that, whoever was just drawn draws
 * next, and the last person gets the starter's gift. So everyone gives once and gets once.
 */

export const NAME_MAX = 60;

/** People with the same `family` never get each other's gift. Empty = no family. */
export type Person = { id: number; name: string; family: string };

const clean = (s: string) => s.trim().replace(/\s+/g, " ");
export const cleanName = clean;

/** One name per line. Trims, collapses spaces, and drops blanks and repeats. */
export const parseNames = (text: string) => [...new Set(text.split(/\r?\n/).map(clean).filter(Boolean))];

const related = (a: Person, b: Person) => a.id === b.id || (a.family !== "" && a.family === b.family);

function familySizes(people: Person[]) {
  const sizes = new Map<string, number>();
  for (const p of people) if (p.family) sizes.set(p.family, (sizes.get(p.family) ?? 0) + 1);
  return sizes;
}

/**
 * Can everyone in `rest` still be lined up between `from` and `starter` with no relatives side by
 * side? In a line of n places a family fits at most every other one, and it can't use the place
 * next to its own member at either end.
 */
function canFinish(from: Person, rest: Person[], starter: Person): boolean {
  if (rest.length === 0) return !related(from, starter);
  for (const [family, size] of familySizes(rest)) {
    const places = rest.length - Number(from.family === family) - Number(starter.family === family);
    if (size > Math.ceil(places / 2)) return false;
  }
  return true;
}

/**
 * Whose gift `giver` may get now: no relatives, and never a pick that would leave the people
 * after them with only relatives.
 */
export function candidates(giver: Person, waiting: Person[], starter: Person): Person[] {
  if (waiting.length === 0) return related(giver, starter) ? [] : [starter];
  return waiting.filter((p) => !related(giver, p) && canFinish(p, waiting.filter((w) => w !== p), starter));
}

/** Why a round can't start with these people, or null when it can. */
export function setupProblem(people: Person[]): string | null {
  if (people.length < 2) return "ต้องมีอย่างน้อย 2 ชื่อถึงจะจับได้";
  for (const [family, size] of familySizes(people)) {
    if (size > people.length / 2) {
      return `ครอบครัว “${family}” มี ${size} คน เกินครึ่งของทั้งหมด ${people.length} คน เลยจับไม่ให้เจอกันเองไม่ได้`;
    }
  }
  return null;
}
