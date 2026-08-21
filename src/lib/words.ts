import type { Counts, Session, Texts } from '../types';
import { structures } from './structures';

/** Words are runs of non-whitespace. Punctuation attaches, so "don't" is one word. */
export function words(text: string | null | undefined): number {
  const m = String(text ?? '').match(/\S+/g);
  return m ? m.length : 0;
}

export function countAll(texts: Texts): Counts {
  return {
    draft: words(texts.draft),
    expand: words(texts.expand),
    tighten: words(texts.tighten),
    final: words(texts.final),
  };
}

/**
 * Volume over time: phase 2 divided by phase 1.
 * Returns 0 for a session with an empty draft, which callers render as an em dash.
 */
export function ratioOf(session: Session): number {
  const d = session.counts.draft;
  return d > 0 ? session.counts.expand / d : 0;
}

/**
 * Structure over time: connective markers in phase 2 minus phase 1.
 *
 * This is the better of the two signals, because padding cannot raise it. It is
 * derived from the stored text rather than from a stored count, which is why it works
 * on every session already in history — nothing had to be migrated, and nothing about
 * the export format changed.
 */
export function structuresAdded(session: Session): number {
  return structures(session.texts.expand) - structures(session.texts.draft);
}
