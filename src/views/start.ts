import { REROLL_LIMIT } from '../constants';
import { plural } from '../lib/format';
import { byId, frame, html, on, raw, spacer } from '../lib/dom';
import { pickPrompt } from '../lib/promptPicker';
import { loadSessions } from '../lib/storage';
import type { Ctx } from '../types';

export function renderStart(root: HTMLElement, ctx: Ctx): void {
  const { state } = ctx;
  const sessions = loadSessions();
  if (!state.pending) {
    state.pending = { prompt: pickPrompt(sessions), rerolls: 0 };
  }
  const pending = state.pending;
  const rerollsLeft = REROLL_LIMIT - pending.rerolls;

  // Shown once, right after finishing. Counts only — no streak, no comparison to
  // yesterday, no encouragement. The number is there to be read, not to be beaten.
  let saved = raw('');
  if (state.lastSaved) {
    const c = state.lastSaved;
    const ratio = c.draft > 0 ? (c.expand / c.draft).toFixed(2) : '—';
    saved = html`
      <p class="note">
        Saved. ${c.draft} &rarr; ${c.expand} &rarr; ${c.final} words. Expansion ${ratio}&times;.
      </p>
      <div style="height:1.25rem"></div>
    `;
  }

  frame(root, {
    top: html`<span class="phase-name">Ten</span>${spacer}
      <span class="note">${plural(sessions.length, 'session', 'sessions')}</span>`,

    main: html`
      <div class="start">
        <div>
          ${saved}
          <p class="prompt">${pending.prompt}</p>
        </div>
        <div class="start-actions">
          <button class="action primary" id="begin">Begin</button>
          <button class="link" id="reroll" ${rerollsLeft <= 0 ? raw('disabled') : ''}>
            different prompt
          </button>
          <span class="note">${rerollsLeft > 0 ? `${rerollsLeft} left` : 'no swaps left'}</span>
        </div>
        <p class="note">Ten minutes: draft 3:00, expand 4:00, tighten 2:00, read aloud 1:00.</p>
      </div>
    `,

    bottom: html`
      <button class="link" id="toHistory">history</button>
      <button class="link" id="toWhy">why this works</button>
      <button class="link" id="toSettings">settings</button>
      ${spacer}
    `,
  });

  on('begin', 'click', ctx.begin);
  byId('begin')?.focus();

  on('reroll', 'click', () => {
    if (pending.rerolls >= REROLL_LIMIT) return;
    pending.rerolls += 1;
    pending.prompt = pickPrompt(sessions, [pending.prompt]);
    ctx.render();
    byId('begin')?.focus();
  });

  on('toHistory', 'click', () => {
    state.page = 0;
    ctx.go('history');
  });
  on('toWhy', 'click', () => ctx.go('why'));
  on('toSettings', 'click', () => ctx.go('settings'));
}
