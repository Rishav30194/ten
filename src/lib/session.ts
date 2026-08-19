import { STALE_MS } from '../constants';
import { LAST_PHASE, phaseAt } from '../data/phases';
import type { ActiveSession, Session, Texts } from '../types';
import { countAll } from './words';

/**
 * The rules of the drill, as pure functions.
 *
 * Nothing in this file touches localStorage, the DOM, `Date.now()`, or the router.
 * Every function takes the state and the current time and returns new state. That is
 * what makes the awkward cases — a phase expiring while the tab was closed, a session
 * abandoned overnight — something you can reason about by reading, rather than
 * something you can only discover by running the app at the wrong moment.
 *
 * The caller (app.ts) owns the side effects: persisting, rendering, navigating.
 */

const EMPTY_TEXTS: Texts = { draft: '', expand: '', tighten: '', final: '' };

export function createSession(prompt: string, now: number): ActiveSession {
  return {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    date: new Date(now).toISOString(),
    prompt,
    phase: 0,
    deadline: now + phaseAt(0).secs * 1000,
    moveIndex: 0,
    texts: { ...EMPTY_TEXTS },
  };
}

/**
 * Copy this phase's text into the next phase's slot, if that slot is still empty.
 *
 * This is why you never retype anything: phase 2 opens with your draft already in the
 * editor, phase 3 opens with your expansion. The `if empty` guard is what makes it
 * safe to call more than once — going forward never clobbers work already done.
 */
export function carryForward(a: ActiveSession): ActiveSession {
  if (a.phase >= LAST_PHASE) return a;
  const from = phaseAt(a.phase).key;
  const to = phaseAt(a.phase + 1).key;
  if (a.texts[to]) return a;
  return { ...a, texts: { ...a.texts, [to]: a.texts[from] } };
}

export type AdvanceResult =
  | { done: false; active: ActiveSession }
  | { done: true; session: Session };

/** Move to the next phase, or finish. Called by the Next button and by the timer alike. */
export function advance(a: ActiveSession, now: number): AdvanceResult {
  const carried = carryForward(a);
  const phase = carried.phase + 1;
  if (phase > LAST_PHASE) {
    return { done: true, session: toSession(carried) };
  }
  return {
    done: false,
    active: { ...carried, phase, deadline: now + phaseAt(phase).secs * 1000 },
  };
}

/**
 * Bank an in-flight session into a permanent record.
 *
 * Any phase the session never reached is filled by copying the last one forward, so a
 * session abandoned in phase 2 still has a readable `final` text and honest counts
 * rather than empty strings. A short session is a real session.
 */
export function toSession(a: ActiveSession): Session {
  const texts: Texts = { ...a.texts };
  for (let i = 0; i < LAST_PHASE; i++) {
    const cur = phaseAt(i).key;
    const next = phaseAt(i + 1).key;
    if (!texts[next]) texts[next] = texts[cur];
  }
  return { id: a.id, date: a.date, prompt: a.prompt, texts, counts: countAll(texts) };
}

export type RestoreResult =
  | { kind: 'none' }
  | { kind: 'resume'; active: ActiveSession }
  | { kind: 'banked'; session: Session };

/**
 * Decide what to do with a session found in storage at boot.
 *
 * Three outcomes:
 *
 * - `none`     — nothing was stored.
 * - `banked`   — the session's clock ran out more than STALE_MS (10 min) ago. It is
 *                too old to walk back into, so the writing is saved to history rather
 *                than resumed or thrown away. Closing the tab never loses work.
 * - `resume`   — pick it back up. If phases expired while the tab was closed, roll
 *                forward through them one at a time, carrying the text along, and
 *                hand back a full fresh clock on whichever phase you land in.
 *
 * The loop is bounded by the phase count, so a corrupt deadline cannot spin here.
 */
export function restore(a: ActiveSession | null, now: number): RestoreResult {
  if (!a) return { kind: 'none' };

  if (now - a.deadline > STALE_MS) {
    return { kind: 'banked', session: toSession(a) };
  }

  let current = a;
  for (let guard = 0; guard <= LAST_PHASE; guard++) {
    if (now < current.deadline) return { kind: 'resume', active: current };
    const result = advance(current, now);
    if (result.done) return { kind: 'banked', session: result.session };
    current = result.active;
  }
  return { kind: 'resume', active: current };
}
