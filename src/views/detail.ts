import { frame, html, on, spacer } from '../lib/dom';
import { longDate } from '../lib/format';
import { findSession } from '../lib/storage';
import { ratioOf } from '../lib/words';
import type { Ctx, Session } from '../types';

/**
 * One past session, read-only.
 *
 * The final version is what you see. The three earlier versions are behind a
 * disclosure, because the useful thing to reread is what the writing became, and the
 * useful thing to *study* is the distance between the draft and the final — which you
 * only look at when you deliberately open it.
 */
export function renderDetail(root: HTMLElement, ctx: Ctx): void {
  const s = findSession(ctx.state.detailId);
  if (!s) {
    ctx.go('history');
    return;
  }
  const r = ratioOf(s);

  frame(root, {
    top: html`<span class="phase-name">Session</span>${spacer}
      <span class="note">read only</span>`,
    main: html`
      <section class="block">
        <p class="note">${longDate(s.date)}</p>
        <p class="prompt-small" style="margin-top:0.6rem">${s.prompt}</p>
        <p class="reading" style="white-space:pre-wrap;margin:1.5rem 0 0">${s.texts.final}</p>
        <details class="versions">
          <summary>
            ${s.counts.draft} &rarr; ${s.counts.expand} &rarr; ${s.counts.tighten} &rarr;
            ${s.counts.final} words, expansion ${r > 0 ? `${r.toFixed(2)}×` : '—'} &middot; earlier
            versions
          </summary>
          ${version('Draft', s.texts.draft)} ${version('Expanded', s.texts.expand)}
          ${version('Tightened', s.texts.tighten)}
        </details>
      </section>
    `,
    bottom: html`<button class="link" id="back">back to history</button>${spacer}`,
  });

  on('back', 'click', () => ctx.go('history'));
}

function version(label: string, text: Session['texts'][keyof Session['texts']]) {
  return html`<div class="v">
    <h3>${label}</h3>
    <p class="text-block">${text}</p>
  </div>`;
}
