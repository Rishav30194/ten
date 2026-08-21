import { EDITOR_ATTRS, focusAtEnd } from '../components/editor';
import { FLOOR_RATIO, TARGET_RATIO, TICK_MS } from '../constants';
import { moveAt } from '../data/moves';
import { LAST_PHASE, phaseAt } from '../data/phases';
import { byId, frame, html, on, raw, spacer, type SafeHTML } from '../lib/dom';
import { clock } from '../lib/format';
import { structures } from '../lib/structures';
import { words } from '../lib/words';
import type { ActiveSession, Ctx } from '../types';

/**
 * The drill itself: one phase on screen at a time, a deadline in the top bar, and
 * whatever you are writing filling everything in between.
 *
 * Two things update without a re-render. The clock ticks four times a second, and the
 * word counts update on every keystroke. Both patch a single text node rather than
 * rebuilding the view, because rebuilding would replace the <textarea> and take the
 * caret with it. This is the one place in the app where the "just re-render" rule is
 * deliberately broken, and it is why `render()` is never called from the ticker.
 */
export function renderDrill(root: HTMLElement, ctx: Ctx): () => void {
  const active = ctx.state.active;
  if (!active) {
    ctx.go('start');
    return () => {};
  }

  const phase = phaseAt(active.phase);
  const isLast = active.phase === LAST_PHASE;

  frame(root, {
    top: html`
      <span class="phase-name">${phase.label}</span>
      ${spacer}
      ${phase.key === 'final' ? '' : raw(`<span class="metric${phase.key === 'draft' ? ' dim' : ''}" id="metric"></span>`)}
      <span class="clock" id="clock"></span>
    `,
    main: body(active),
    bottom: html`
      <span class="note" id="footnote"></span>
      ${spacer}
      <button class="action" id="next">${isLast ? 'Done' : 'Next'}</button>
    `,
    wide: phase.key === 'expand',
  });

  const editor = byId<HTMLTextAreaElement>('editor');
  if (editor) {
    editor.value = active.texts[phase.key];
    editor.addEventListener('input', () => {
      active.texts[phase.key] = editor.value;
      updateMetrics(active);
      ctx.saveSoon();
    });
    // Cmd/Ctrl+Enter ends the phase early. There is no pause and no way to fail a
    // phase, so this is the only keyboard control the drill needs.
    editor.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        ctx.advance();
      }
    });
    focusAtEnd(editor);
  }

  on('next', 'click', ctx.advance);

  on('move', 'click', () => {
    active.moveIndex += 1;
    const m = moveAt(active.moveIndex);
    const label = byId('moveLabel');
    const text = byId('moveText');
    if (label) label.textContent = m.name;
    if (text) text.textContent = m.text;
    ctx.save();
  });

  updateMetrics(active);
  updateClock(active);

  const ticker = window.setInterval(() => {
    if (!ctx.state.active) return;
    // The deadline is an absolute timestamp, so a tab that was backgrounded for
    // three minutes lands on the correct phase the moment it wakes, with no drift.
    if (Date.now() >= ctx.state.active.deadline) {
      ctx.advance();
      return;
    }
    updateClock(ctx.state.active);
  }, TICK_MS);

  return () => window.clearInterval(ticker);
}

function body(a: ActiveSession): SafeHTML {
  switch (phaseAt(a.phase).key) {
    case 'draft':
      return html`
        <p class="prompt-small">${a.prompt}</p>
        <textarea class="writing" id="editor" ${EDITOR_ATTRS} placeholder="Start writing."></textarea>
      `;

    case 'expand': {
      const move = moveAt(a.moveIndex);
      return html`
        <div class="work">
          <div class="editor">
            <div class="source" id="source">${a.texts.draft || '(empty draft)'}</div>
            <textarea class="writing" id="editor" ${EDITOR_ATTRS}></textarea>
          </div>
          <aside>
            <button class="move" id="move">
              <span class="move-label" id="moveLabel">${move.name}</span>
              <span class="move-text" id="moveText">${move.text}</span>
              <span class="move-next">next move &rsaquo;</span>
            </button>
          </aside>
        </div>
      `;
    }

    case 'tighten':
      return html`
        <p class="prompt-small">Delete words, don't rewrite ideas. Aim to lose about 15%.</p>
        <textarea class="writing" id="editor" ${EDITOR_ATTRS}></textarea>
      `;

    case 'final':
      return html`
        <p class="prompt-small">
          Read it out loud. Any sentence you stumble on is broken &mdash; fix it or split it.
          Nowhere to speak? Mouth the words. Your tongue finds the same breaks silently.
        </p>
        <textarea class="read-large" id="editor" ${EDITOR_ATTRS}></textarea>
      `;
  }
}

function updateClock(a: ActiveSession): void {
  const el = byId('clock');
  if (el) el.textContent = clock(a.deadline - Date.now());
}

/**
 * The counts in the bars. Words in the top bar, structures in the bottom one.
 *
 * The structure count is the one to read. Word count says how much you wrote;
 * connective markers say how much of it carries a cause, a consequence, a contrast, or
 * a specific — the thing the phase actually asked for, and the thing padding cannot
 * fake. See lib/structures.ts for what is and is not counted.
 *
 * The warning uses `--accent` and plain words. Nothing in this app is ever red, and
 * falling below the floor is information, not a failure.
 */
function updateMetrics(a: ActiveSession): void {
  const metric = byId('metric');
  const foot = byId('footnote');
  const draftCount = words(a.texts.draft);

  switch (phaseAt(a.phase).key) {
    case 'draft': {
      const n = words(a.texts.draft);
      if (metric) metric.textContent = `${n} ${n === 1 ? 'word' : 'words'}`;
      // Nothing is measured in phase 1. Counting structures here would turn drafting
      // into editing, which is what the phase split exists to prevent.
      if (foot) foot.textContent = '';
      break;
    }

    case 'expand': {
      const n = words(a.texts.expand);
      const target = Math.ceil(draftCount * TARGET_RATIO);
      if (metric) metric.textContent = `${n} / ${target} words`;
      if (foot) {
        const added = structures(a.texts.expand) - structures(a.texts.draft);
        const ratio = draftCount > 0 ? `${(n / draftCount).toFixed(2)}× the draft` : '';
        const built = `${added >= 0 ? '+' : ''}${added} ${added === 1 || added === -1 ? 'structure' : 'structures'}`;
        foot.textContent = ratio ? `${ratio} · ${built}` : built;
        foot.className = 'note';
      }
      break;
    }

    case 'tighten': {
      const n = words(a.texts.tighten);
      const from = words(a.texts.expand);
      if (metric) metric.textContent = `${n} / ${from} words`;
      if (foot) {
        const had = structures(a.texts.expand);
        const kept = structures(a.texts.tighten);
        const floor = Math.ceil(draftCount * FLOOR_RATIO);
        const pct = from > 0 ? Math.round((1 - n / from) * 100) : 0;

        // The floor is a word count, and on its own it misreads a good session. Cutting
        // hard while every because-clause survives is the drill working, not padding
        // being exposed — so the warning needs both halves to be true.
        if (draftCount > 0 && n < floor && kept < had) {
          foot.textContent = `below ${FLOOR_RATIO}× the draft, and ${had - kept} of ${had} structures went with it`;
          foot.className = 'note warn';
        } else {
          const parts: string[] = [];
          if (pct > 0) parts.push(`cut ${pct}%`);
          if (had > 0) {
            parts.push(kept >= had ? `all ${had} structures held` : `${kept} of ${had} structures held`);
          }
          foot.textContent = parts.join(' · ');
          foot.className = 'note';
        }
      }
      break;
    }

    case 'final':
      if (metric) metric.textContent = '';
      if (foot) {
        foot.textContent = '';
        foot.className = 'note';
      }
      break;
  }
}
