import { chartHTML, SERIES, wireChart } from '../components/chart';
import { PAGE_SIZE } from '../constants';
import { frame, html, on, onEach, spacer } from '../lib/dom';
import { plural, shortDate } from '../lib/format';
import { loadSessions } from '../lib/storage';
import type { Ctx, Series } from '../types';

/**
 * Everything written, newest first, twenty to a page.
 *
 * The pagination is a feature. An endless scroll of past sessions is a way to spend
 * the ten minutes reading instead of writing, which is exactly the loop this app is
 * meant to replace.
 *
 * The chart and the figure at the end of every row show the same series, so the list
 * and the plot always tell one story rather than two.
 */
export function renderHistory(root: HTMLElement, ctx: Ctx): void {
  const { state } = ctx;
  const newestFirst = loadSessions().sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const oldestFirst = [...newestFirst].reverse();

  const pages = Math.max(1, Math.ceil(newestFirst.length / PAGE_SIZE));
  if (state.page >= pages) state.page = pages - 1;
  const slice = newestFirst.slice(state.page * PAGE_SIZE, state.page * PAGE_SIZE + PAGE_SIZE);

  const spec = SERIES[state.series];

  const main =
    newestFirst.length === 0
      ? html`<section class="block"><p class="body">No sessions yet.</p></section>`
      : html`
          <section class="block">
            ${chartHTML(oldestFirst, state.series)}
            <div class="series-pick">
              ${(['structures', 'ratio'] as Series[]).map((key) =>
                key === state.series
                  ? html`<span class="series-on">${SERIES[key].name}</span>`
                  : html`<button class="link" data-series="${key}">${SERIES[key].name}</button>`,
              )}
            </div>
          </section>
          <section class="block">
            <ul class="list">
              ${slice.map(
                (s) => html`
                  <li>
                    <button class="row" data-id="${s.id}">
                      <span class="row-date">${shortDate(s.date)}</span>
                      <span class="row-prompt">${s.prompt}</span>
                      <span class="row-ratio"
                        >${spec.include(s) ? spec.format(spec.value(s)) : '—'}</span
                      >
                    </button>
                  </li>
                `,
              )}
            </ul>
            ${pages > 1
              ? html`
                  <div class="pager">
                    <button class="link" id="prevPage" ${state.page === 0 ? 'disabled' : ''}>
                      newer
                    </button>
                    <span class="note">${state.page + 1} of ${pages}</span>
                    <button class="link" id="nextPage" ${state.page >= pages - 1 ? 'disabled' : ''}>
                      older
                    </button>
                  </div>
                `
              : ''}
          </section>
        `;

  frame(root, {
    top: html`<span class="phase-name">History</span>${spacer}
      <span class="note">${plural(newestFirst.length, 'session', 'sessions')}</span>`,
    main,
    bottom: html`<button class="link" id="back">back</button>${spacer}`,
    wide: true,
  });

  on('back', 'click', () => ctx.go('start'));
  on('prevPage', 'click', () => {
    if (state.page > 0) {
      state.page -= 1;
      ctx.render();
    }
  });
  on('nextPage', 'click', () => {
    if (state.page < pages - 1) {
      state.page += 1;
      ctx.render();
    }
  });
  onEach('.row', 'click', (el) => {
    state.detailId = el.getAttribute('data-id');
    ctx.go('session');
  });
  onEach('[data-series]', 'click', (el) => {
    const key = el.getAttribute('data-series');
    if (key === 'structures' || key === 'ratio') {
      state.series = key;
      ctx.render();
    }
  });

  wireChart(oldestFirst, state.series);
}
