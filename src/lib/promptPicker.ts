import { PROMPT_COOLDOWN_MS } from '../constants';
import { PROMPTS } from '../data/prompts';
import type { Session } from '../types';

/**
 * Draw a prompt at random, avoiding anything written about in the last 14 days.
 *
 * The fallbacks matter more than they look. With sixty-odd prompts and a 14-day window the
 * pool cannot normally empty, but a burst of sessions in one day, or an imported
 * history, can drain it. Rather than repeat-block forever, the filter relaxes in two
 * steps: first drop the cooldown and honour only the explicit avoid list, then give
 * up and allow anything. The drill starting is more important than perfect variety.
 */
export function pickPrompt(sessions: Session[], avoid: string[] = [], now = Date.now()): string {
  const cutoff = now - PROMPT_COOLDOWN_MS;
  const recent = new Set(
    sessions.filter((s) => new Date(s.date).getTime() >= cutoff).map((s) => s.prompt),
  );
  for (const p of avoid) recent.add(p);

  let pool = PROMPTS.filter((p) => !recent.has(p));
  if (pool.length === 0) pool = PROMPTS.filter((p) => !avoid.includes(p));
  if (pool.length === 0) pool = [...PROMPTS];

  const picked = pool[Math.floor(Math.random() * pool.length)];
  // PROMPTS is a non-empty literal, so pool is non-empty by the last fallback.
  return picked ?? PROMPTS[0]!;
}
