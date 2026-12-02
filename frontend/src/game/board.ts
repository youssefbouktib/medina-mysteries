import type { Clue, Suspect } from "../api";

/** Evidence board state: pinned card ids and strings between cards (card ids are clue ids or "s:<suspectId>"). */
export type BoardState = { pinned: string[]; links: [string, string][] };
export const EMPTY_BOARD: BoardState = { pinned: [], links: [] };

export const suspectCardId = (id: string) => `s:${id}`;

export function togglePin(b: BoardState, id: string): BoardState {
  return { ...b, pinned: b.pinned.includes(id) ? b.pinned.filter((x) => x !== id) : [...b.pinned, id] };
}

const same = (l: [string, string], a: string, b: string) => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a);

/** Connect two cards with a string, or cut the string if they are already connected. */
export function toggleLink(b: BoardState, a: string, c: string): BoardState {
  if (a === c) return b;
  return b.links.some((l) => same(l, a, c))
    ? { ...b, links: b.links.filter((l) => !same(l, a, c)) }
    : { ...b, links: [...b.links, [a, c]] };
}

export function cardTitle(id: string, clues: Clue[], suspects: Suspect[]): string {
  if (id.startsWith("s:")) return suspects.find((s) => suspectCardId(s.id) === id)?.name ?? id;
  return clues.find((c) => c.id === id)?.title ?? id;
}

/** Text that pre-fills the accusation's evidence field from pinned cards and strings. */
export function evidenceFromBoard(b: BoardState, clues: Clue[], suspects: Suspect[]): string {
  const lines: string[] = [];
  for (const c of clues) if (b.pinned.includes(c.id)) lines.push(`• ${c.title}: ${c.description}`);
  for (const [a, c] of b.links) lines.push(`• I connected "${cardTitle(a, clues, suspects)}" with "${cardTitle(c, clues, suspects)}".`);
  return lines.join("\n");
}

/** If exactly one suspect is pinned, the accusation pre-selects them. */
export function pinnedSuspect(b: BoardState, suspects: Suspect[]): string | null {
  const ids = suspects.filter((s) => b.pinned.includes(suspectCardId(s.id))).map((s) => s.id);
  return ids.length === 1 ? ids[0] : null;
}

export function parseBoard(raw: string | null): BoardState {
  try {
    const v = JSON.parse(raw ?? "");
    if (Array.isArray(v?.pinned) && Array.isArray(v?.links)) return { pinned: v.pinned, links: v.links };
  } catch {
    /* fall through */
  }
  return EMPTY_BOARD;
}
