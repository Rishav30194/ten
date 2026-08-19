import type { Phase } from '../types';

/**
 * The drill. Ten minutes, four phases, in this order.
 * Changing a duration changes the exercise — see WHY.md before touching these.
 */
export const PHASES: readonly Phase[] = [
  { key: 'draft', label: 'Draft', secs: 180 },
  { key: 'expand', label: 'Expand', secs: 240 },
  { key: 'tighten', label: 'Tighten', secs: 120 },
  { key: 'final', label: 'Read aloud', secs: 60 },
];

export const LAST_PHASE = PHASES.length - 1;

/** PHASES[i], with the index already bounds-checked. */
export function phaseAt(index: number): Phase {
  const p = PHASES[Math.min(Math.max(index, 0), LAST_PHASE)];
  // PHASES is a non-empty literal, so this is always defined; the check satisfies
  // noUncheckedIndexedAccess without a cast.
  if (!p) throw new Error(`no phase at index ${index}`);
  return p;
}
