import { SAVE_DEBOUNCE_MS } from './constants';
import { byId } from './lib/dom';
import { pickEcho } from './lib/echo';
import { pickPrompt } from './lib/promptPicker';
import { advance as advancePhase, createSession, restore } from './lib/session';
import {
  appendSession,
  clearActive,
  loadActive,
  loadSessions,
  saveActive,
} from './lib/storage';
import type { AppState, Ctx, Session, View } from './types';
import { renderDetail } from './views/detail';
import { renderDrill } from './views/drill';
import { renderHistory } from './views/history';
import { renderSettings } from './views/settings';
import { renderStart } from './views/start';
import { renderWhy } from './views/why';

/**
 * The one place with side effects.
 *
 * `lib/session.ts` decides what should happen; this file makes it happen — writing to
 * storage, swapping the view, starting and stopping the clock. Keeping those apart is
 * the main structural difference from the single-file version, where the rules of the
 * drill and the DOM updates were interleaved in the same functions.
 *
 * Views never import this module. They are handed a `Ctx` and call back through it, so
 * the dependency graph runs strictly one way: app -> views -> lib -> data.
 */

const state: AppState = {
  view: 'start',
  page: 0,
  detailId: null,
  series: 'structures',
  pending: null,
  active: null,
  lastSaved: null,
  echo: null,
  confirmWipe: false,
  notice: '',
};

let root: HTMLElement;
/** Returned by the drill view to stop its timer. Cleared before every re-render. */
let cleanup: (() => void) | null = null;
let saveTimer: number | null = null;

/* ---------------- rendering ---------------- */

/**
 * Rebuild the whole current view. This is the default for everything.
 *
 * The single exception is the drill's clock and word counts, which patch text nodes
 * directly — see views/drill.ts. Never call this from a timer.
 */
function render(): void {
  cleanup?.();
  cleanup = null;
  root.innerHTML = '';

  switch (state.view) {
    case 'drill':
      cleanup = renderDrill(root, ctx);
      break;
    case 'history':
      renderHistory(root, ctx);
      break;
    case 'session':
      renderDetail(root, ctx);
      break;
    case 'settings':
      renderSettings(root, ctx);
      break;
    case 'why':
      renderWhy(root, ctx);
      break;
    case 'start':
      renderStart(root, ctx);
      break;
  }

  window.scrollTo(0, 0);
}

function go(view: View): void {
  state.view = view;
  state.confirmWipe = false;
  render();
}

/* ---------------- persistence ---------------- */

function save(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (state.active) saveActive(state.active);
}

/** Typing should not be one localStorage write per keystroke. */
function saveSoon(): void {
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(save, SAVE_DEBOUNCE_MS);
}

/* ---------------- session lifecycle ---------------- */

function begin(): void {
  const pending = state.pending;
  if (!pending) return;
  state.active = createSession(pending.prompt, Date.now());
  state.pending = null;
  state.lastSaved = null;
  state.echo = null;
  save();
  go('drill');
}

/**
 * End the current phase. Called by the Next button, by Cmd+Enter, and by the timer
 * running out — all three are the same event as far as the drill is concerned.
 */
function advance(): void {
  if (!state.active) return;
  const result = advancePhase(state.active, Date.now());
  if (result.done) {
    bank(result.session);
    return;
  }
  state.active = result.active;
  save();
  render();
}

/** Write a finished session to history and return to the start screen. */
function bank(session: Session): void {
  appendSession(session);
  clearActive();
  state.active = null;
  state.lastSaved = session;

  const all = loadSessions();
  // Drawn once, here, rather than in the view: the pair of sentences on the start
  // screen has to hold still while it is being read.
  state.echo = pickEcho(all, session.id, Date.now());
  state.pending = { prompt: pickPrompt(all), rerolls: 0 };
  go('start');
}

/* ---------------- boot ---------------- */

const ctx: Ctx = { state, go, render, begin, advance, save, saveSoon };

export function boot(el: HTMLElement): void {
  root = el;

  // Pick up an interrupted session, or bank it if it has gone cold. Closing the tab
  // mid-phase never loses the writing.
  const result = restore(loadActive(), Date.now());
  if (result.kind === 'resume') {
    state.active = result.active;
    state.view = 'drill';
    save();
  } else if (result.kind === 'banked') {
    appendSession(result.session);
    clearActive();
  }

  // Enter starts the drill from the start screen, so the whole thing is reachable
  // without touching the mouse.
  document.addEventListener('keydown', (e) => {
    if (state.view !== 'start' || e.key !== 'Enter' || e.metaKey || e.ctrlKey) return;
    const btn = byId('begin');
    if (btn && document.activeElement !== btn) {
      e.preventDefault();
      begin();
    }
  });

  // A phase can expire while the tab is in the background, where timers are throttled
  // or stopped. Re-deriving from the deadline on return lands on the right phase.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !state.active) return;
    if (Date.now() >= state.active.deadline) advance();
  });

  render();
}
