/**
 * Counting the structures in a piece of writing.
 *
 * The expansion ratio measures volume. Volume is gameable: padding reaches 1.6x as
 * easily as five because-clauses do, and the tighten phase is the only thing standing
 * between the two — checked by the same person, ninety seconds later, with nothing to
 * compare against. This module is the missing comparison.
 *
 * It counts connective markers: the words that attach a cause, a consequence, a
 * specific, a contrast, a relative clause, or a sequence to a claim. One marker per
 * kind per occurrence, nothing weighted. The six kinds are the six moves in
 * `data/moves.ts`, on purpose — the number the app shows you is a count of the thing
 * it just asked you to do.
 *
 * This is a marker count, not a parser. "I think that it broke" scores a relative it
 * has not earned, and a because-clause written without the word `because` scores
 * nothing. Both are fine: the number is only ever read as a difference between two
 * versions of the same person's writing on the same day, and the noise is the same on
 * both sides of that subtraction. Anything that actually parsed clauses would be a
 * grammar engine, which is the one thing the drill is built to keep off the screen.
 */

export type StructureKind =
  | 'cause'
  | 'consequence'
  | 'specific'
  | 'contrast'
  | 'relative'
  | 'sequence';

export const STRUCTURE_KINDS: readonly StructureKind[] = [
  'cause',
  'consequence',
  'specific',
  'contrast',
  'relative',
  'sequence',
];

/** Shown in the session detail breakdown. Lower case: these sit in 0.75rem faint ink. */
export const KIND_LABEL: Record<StructureKind, string> = {
  cause: 'cause',
  consequence: 'consequence',
  specific: 'specific',
  contrast: 'contrast',
  relative: 'relative',
  sequence: 'sequence',
};

/**
 * Deliberately conservative. Every marker here does structural work in most of its
 * uses; anything that is usually something else was left out. Bare `so` is the one to
 * notice — it carries a consequence in "so the build broke" and nothing at all in "so
 * slow", and the second is common enough in a first draft that only `so that` is
 * counted.
 */
const MARKERS: Record<StructureKind, readonly string[]> = {
  cause: ['because', 'since', 'due to', 'owing to', 'which is why', 'the reason'],
  consequence: [
    'as a result',
    'so that',
    'therefore',
    'meant that',
    'which meant',
    'led to',
    'leading to',
    'resulted in',
    'ended up',
  ],
  specific: ['for example', 'for instance', 'such as', 'specifically', 'namely'],
  contrast: [
    'rather than',
    'instead of',
    'compared to',
    'as opposed to',
    'whereas',
    'although',
    'though',
    'unlike',
    'but',
  ],
  relative: ['which', 'that', 'who', 'whose'],
  sequence: ['and then', 'then', 'after', 'before', 'once', 'until', 'finally'],
};

const KIND_OF = new Map<string, StructureKind>();
for (const kind of STRUCTURE_KINDS) {
  for (const marker of MARKERS[kind]) KIND_OF.set(marker, kind);
}

/**
 * One alternation, longest marker first. The order is load-bearing: alternation is
 * leftmost-first at each position, so `so that` has to be tried before `so` would be,
 * and `and then` before `then`. Sorting by length gets that for every pair without
 * anyone having to maintain the order by hand.
 */
const PATTERN = [...KIND_OF.keys()]
  .sort((a, b) => b.length - a.length)
  // A marker can straddle a line break, so the space between its words is any run of
  // whitespace rather than a literal space.
  .map((marker) => marker.replace(/ /g, '\\s+'))
  .join('|');

const MARKER_RE = new RegExp(`\\b(?:${PATTERN})\\b`, 'gi');

export type Breakdown = Record<StructureKind, number>;

function zeroed(): Breakdown {
  return { cause: 0, consequence: 0, specific: 0, contrast: 0, relative: 0, sequence: 0 };
}

export function structureBreakdown(text: string | null | undefined): Breakdown {
  const out = zeroed();
  // matchAll works on a copy of the regex, so the shared MARKER_RE never carries
  // lastIndex from one call into the next.
  for (const m of String(text ?? '').matchAll(MARKER_RE)) {
    const kind = KIND_OF.get(m[0].toLowerCase().replace(/\s+/g, ' '));
    if (kind) out[kind] += 1;
  }
  return out;
}

/** Total connective markers in a piece of text. */
export function structures(text: string | null | undefined): number {
  const b = structureBreakdown(text);
  let total = 0;
  for (const kind of STRUCTURE_KINDS) total += b[kind];
  return total;
}
