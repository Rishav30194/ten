import { frame, html, on, spacer } from '../lib/dom';
import { longDate } from '../lib/format';
import { findSession } from '../lib/storage';
import { KIND_LABEL, STRUCTURE_KINDS, structureBreakdown } from '../lib/structures';
import { ratioOf, structuresAdded } from '../lib/words';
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
  const added = structuresAdded(s);

  // Where the structure came from, kind by kind. This screen is the one place a
  // breakdown belongs: you open it deliberately, long after the clock stopped, and the
  // useful thing to study is which move you reach for and which you never do.
  const draft = structureBreakdown(s.texts.draft);
  const final = structureBreakdown(s.texts.final);
  const kinds = STRUCTURE_KINDS.filter((k) => final[k] > 0 || draft[k] > 0);

  frame(root, {
    top: html`<span class="phase-name">Session</span>${spacer}
      <span class="note">read only</span>`,
    main: html`
      <section class="block">
        <p class="note">${longDate(s.date)}</p>
        <p class="prompt-small" style="margin-top:0.6rem">${s.prompt}</p>
        <p class="reading" style="white-space:pre-wrap;margin:1.5rem 0 0">${s.texts.final}</p>
        ${kinds.length > 0
          ? html`<p class="note kinds">
              ${kinds.map(
                (k) => html`<span class="kind"
                  >${KIND_LABEL[k]} <strong>${final[k]}</strong
                  ><span class="kind-from">from ${draft[k]}</span></span
                >`,
              )}
            </p>`
          : ''}
        <details class="versions">
          <summary>
            ${s.counts.draft} &rarr; ${s.counts.expand} &rarr; ${s.counts.tighten} &rarr;
            ${s.counts.final} words, expansion ${r > 0 ? `${r.toFixed(2)}×` : '—'}, structures
            ${added >= 0 ? `+${added}` : added} &middot; earlier versions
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
