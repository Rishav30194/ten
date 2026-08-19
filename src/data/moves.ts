import type { Move } from '../types';

/**
 * The six expansion moves, shown one at a time during phase 2.
 *
 * Every one of these adds a *structure* — a clause that carries a cause, a
 * consequence, a contrast, or a specific. None of them ask for better words.
 * That is the whole point of the phase, so keep additions structural.
 */
export const MOVES: readonly Move[] = [
  { name: 'Why', text: 'Add a because to your strongest sentence.' },
  { name: 'So what', text: 'What happened as a result? Add it.' },
  { name: 'Like what', text: 'Name one concrete example, number, or tool.' },
  { name: 'Compared to what', text: 'What did you not do, and why? Use rather than or instead of.' },
  { name: 'Which one', text: 'Add a which or that clause to specify a noun.' },
  { name: 'And then', text: 'What came next?' },
];

/** MOVES cycles, so any integer is a valid index. */
export function moveAt(index: number): Move {
  const m = MOVES[((index % MOVES.length) + MOVES.length) % MOVES.length];
  if (!m) throw new Error(`no move at index ${index}`);
  return m;
}
