import { REROLL_LIMIT } from '../constants';
import { PHASES } from '../data/phases';
import { longestSentence } from '../lib/echo';
import { clock, plural, shortDate } from '../lib/format';
import { byId, frame, html, on, raw, spacer } from '../lib/dom';
import { pickPrompt } from '../lib/promptPicker';
import { loadSessions } from '../lib/storage';
import { structuresAdded } from '../lib/words';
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
  // yesterday, no encouragement. The numbers are there to be read, not to be beaten.
  //
  // Under them sits the one comparison the app does make: the longest sentence you
  // wrote today, beside the longest sentence from a session weeks ago. A chart cannot
  // show you that your sentences changed shape. Neither line is labelled better.
  let saved = raw('');
  if (state.lastSaved) {
    const s = state.lastSaved;
    const c = s.counts;
    const ratio = c.draft > 0 ? (c.expand / c.draft).toFixed(2) : '—';
    const added = structuresAdded(s);
    const today = longestSentence(s.texts.final);
    const echo = state.echo;

    saved = html`
      <p class="note">
        Saved. ${c.draft} &rarr; ${c.expand} &rarr; ${c.final} words. Expansion ${ratio}&times;.
        Structures ${added >= 0 ? `+${added}` : added}.
      </p>
      ${echo && today
        ? html`
            <div class="echo">
              <div class="echo-one">
                <span class="note">today</span>
                <p class="echo-line">${today}</p>
              </div>
              <div class="echo-one">
                <span class="note">${shortDate(echo.date)}</span>
                <p class="echo-line">${echo.sentence}</p>
              </div>
              <p class="note">Your longest sentence, then and now. Nothing to score.</p>
            </div>
          `
        : ''}
      <div style="height:1.25rem"></div>
    `;
  }

  // Read from PHASES rather than written out, so the line cannot drift from the drill.
  const timings = PHASES.map((p) => `${p.label.toLowerCase()} ${clock(p.secs * 1000)}`).join(', ');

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
        <p class="note">Ten minutes: ${timings}.</p>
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
