import type { Counts, Session, Texts } from '../types';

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
 * The one number the app tracks over time: phase 2 divided by phase 1.
 * Returns 0 for a session with an empty draft, which callers render as an em dash.
 */
export function ratioOf(session: Session): number {
  const d = session.counts.draft;
  return d > 0 ? session.counts.expand / d : 0;
}
