import type { Phase } from '../types';

/**
 * The drill. Ten minutes, four phases, in this order.
 * Changing a duration changes the exercise — see WHY.md before touching these.
 *
 * Thirty seconds moved from Draft to Expand. Three minutes was long enough to start
 * editing the draft into existence, which is the one thing the phase split exists to
 * prevent, and Expand is where the work actually happens. Every screen that names the
 * durations reads them from here, so this is the only place they are written down.
 */
export const PHASES: readonly Phase[] = [
  { key: 'draft', label: 'Draft', secs: 150 },
  { key: 'expand', label: 'Expand', secs: 270 },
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
