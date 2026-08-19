import { byId, frame, html, on, spacer } from '../lib/dom';
import { plural } from '../lib/format';
import { buildExport, importPayload, loadSessions, wipeAll } from '../lib/storage';
import type { Ctx } from '../types';

/**
 * Data in, data out, data gone. That is the whole settings screen.
 *
 * There is no account, no sync, and no toggle that changes how the drill behaves.
 * Nothing here is a preference — the drill has one shape, and configuring it would
 * only be another way to avoid doing it.
 */
export function renderSettings(root: HTMLElement, ctx: Ctx): void {
  const { state } = ctx;
  const sessions = loadSessions();

  frame(root, {
    top: html`<span class="phase-name">Settings</span>${spacer}`,
    main: html`
      <section class="block">
        <h2 class="h">Your data</h2>
        <p class="body">
          ${plural(sessions.length, 'session', 'sessions')} stored in this browser. Nothing is sent
          anywhere, ever. The app makes no network requests once it has loaded.
        </p>
        <div class="start-actions">
          <button class="action" id="export">Export JSON</button>
          <button class="action" id="importBtn">Import JSON</button>
          <input type="file" id="importFile" accept="application/json,.json" hidden />
        </div>
        ${state.notice ? html`<p class="note" style="margin-top:1rem">${state.notice}</p>` : ''}
      </section>

      <section class="block">
        <h2 class="h">Moving to another browser or device</h2>
        <p class="body">
          Sessions are stored per browser and per address, so the copy you ran from a local file and
          this one do not share history. Export from the old one, import here. Importing never
          overwrites: sessions already present are skipped, so running it twice is safe.
        </p>
      </section>

      <section class="block">
        <h2 class="h">Delete</h2>
        <p class="body">
          This removes every session, permanently, from this browser. Export first if you want a
          copy.
        </p>
        <div class="start-actions">
          ${state.confirmWipe
            ? html`
                <button class="action" id="wipeYes">Yes, delete everything</button>
                <button class="link" id="wipeNo">cancel</button>
              `
            : html`<button class="link" id="wipe">delete all data</button>`}
        </div>
      </section>
    `,
    bottom: html`<button class="link" id="back">back</button>${spacer}`,
  });

  on('back', 'click', () => {
    state.notice = '';
    ctx.go('start');
  });

  on('export', 'click', exportJSON);

  on('importBtn', 'click', () => byId<HTMLInputElement>('importFile')?.click());
  on('importFile', 'change', () => {
    const input = byId<HTMLInputElement>('importFile');
    const file = input?.files?.[0];
    if (!file) return;
    file
      .text()
      .then((text) => {
        state.notice = importPayload(text).message;
        ctx.render();
      })
      .catch(() => {
        state.notice = 'Could not read that file.';
        ctx.render();
      });
  });

  // Two steps, inline. Never a confirm() dialog — a modal that steals focus is the
  // opposite of what a quiet app should do, and it cannot be styled or read back.
  on('wipe', 'click', () => {
    state.confirmWipe = true;
    ctx.render();
  });
  on('wipeNo', 'click', () => {
    state.confirmWipe = false;
    ctx.render();
  });
  on('wipeYes', 'click', () => {
    wipeAll();
    state.active = null;
    state.pending = null;
    state.lastSaved = null;
    state.confirmWipe = false;
    state.notice = '';
    ctx.go('start');
  });
}

function exportJSON(): void {
  const blob = new Blob([JSON.stringify(buildExport(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ten-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
