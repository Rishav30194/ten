import { ECHO_MIN_AGE_MS } from '../constants';
import type { Echo, Session } from '../types';

/**
 * The sentence carried forward from an earlier session.
 *
 * The chart shows you a number per session. A number cannot show you that your
 * sentences changed shape, and the sentences are the thing the drill is actually
 * moving. So when a session is banked, one sentence from it is put beside one from a
 * session written weeks earlier, on the start screen, with no score and no comment
 * attached to either.
 *
 * The pair is drawn at bank time and held in memory, not recomputed on every render:
 * a comparison that reshuffles while you are reading it is not a comparison.
 */

/** Sentences, split on terminal punctuation and line breaks. Punctuation stays attached. */
export function sentences(text: string | null | undefined): string[] {
  const m = String(text ?? '').match(/[^.!?\n]+[.!?]*/g);
  return m ? m.map((s) => s.trim()).filter((s) => s.length > 0) : [];
}

/**
 * The longest sentence, by word count.
 *
 * The longest one is chosen because it is where structure collects and where it goes
 * wrong: a sentence carrying four clauses is either the best thing in the session or
 * the one you stumbled over reading it aloud. Either way it is the one worth seeing
 * again next to an old one.
 */
export function longestSentence(text: string | null | undefined): string {
  let best = '';
  let bestWords = 0;
  for (const s of sentences(text)) {
    const n = s.split(/\s+/).length;
    if (n > bestWords) {
      bestWords = n;
      best = s;
    }
  }
  return best;
}

/**
 * Draw a sentence from an earlier session to sit beside today's.
 *
 * Sessions at least a week old are preferred, because a sentence from yesterday shows
 * nothing. Early on there are none, so the filter relaxes to any other session rather
 * than showing nothing at all — the same shape of fallback `promptPicker` uses.
 */
export function pickEcho(sessions: Session[], excludeId: string, now: number): Echo | null {
  const usable = sessions.filter((s) => s.id !== excludeId && longestSentence(s.texts.final) !== '');
  if (usable.length === 0) return null;

  const cutoff = now - ECHO_MIN_AGE_MS;
  const old = usable.filter((s) => new Date(s.date).getTime() <= cutoff);
  const pool = old.length > 0 ? old : usable;

  const picked = pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
  if (!picked) return null;
  return { date: picked.date, sentence: longestSentence(picked.texts.final) };
}
