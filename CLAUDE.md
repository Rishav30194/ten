# Ten — Agent Instructions

A local, single-user writing drill. See `README.md` for what it does, `WHY.md` for what the exercise
is for, and `ARCHITECTURE.md` for the layer-by-layer map of the code.

## Shape of the code

Plain TypeScript modules, built by Vite, deployed to GitHub Pages. **No UI framework and no runtime
dependencies.** Three dev dependencies: `vite`, `typescript`, `vite-plugin-pwa`. Keep it that way —
React, a state library, or a CSS framework would all be more machinery than five screens can justify,
and the app has to open instantly, every day.

Dependency direction is strictly one way and must stay that way:

```
main.ts → app.ts → views/ → components/ → lib/ → data/ + types.ts
```

Views never import `app.ts`. They receive a `Ctx` and call back through it. Adding an upward import
turns the graph into a cycle.

`lib/` is pure: no DOM, no storage, no `Date.now()` — anything time-dependent takes `now` as an
argument. `app.ts` is the only module with side effects. Keep new logic in `lib/` and new effects in
`app.ts`.

## Rules that matter

- **The text the user is writing is the largest thing on screen at all times.** Timer, word count,
  and controls sit at the edges in the top and bottom bars, at 0.75rem, in `--ink-faint`.
- **`render()` rebuilds the whole view.** The only exceptions are `updateClock()` and
  `updateMetrics()` in `views/drill.ts`, which patch text nodes on a 250ms tick so the textarea never
  loses its caret. Never call `render()` from the ticker.
- **Interpolate through the `html` tagged template** (`lib/dom.ts`), which escapes by default.
  `raw()` is only for markup this app generated — never for anything the user typed.
- **Timers are deadline-based** (`active.deadline`, an absolute ms timestamp), not
  countdown-accumulator based. This is what makes reload-resume and background-tab drift correct.
- **Anything read from `localStorage` is validated at runtime** in `lib/storage.ts`. A TypeScript
  type is not a guarantee about stored text. Malformed records are dropped, never trusted.
- **No dialogs.** Destructive actions use a two-step inline confirm (see `state.confirmWipe`), not
  `confirm()`.
- **Structures are counted with a regex, and that is the ceiling.** `lib/structures.ts` counts
  connective markers — the six moves, as words. It is deliberately dumb: no parser, no grammar
  engine, and above all no model call. It overcounts `that` and misses a because-clause written
  without `because`, and neither matters, because the number is only ever read as a difference
  between two versions of the same text. "Make the counter smarter" is how this app grows an AI
  feature by accident. Adding or removing a marker is a data edit to `MARKERS`; anything more is not.
- **The tighten floor needs both halves.** Below `FLOOR_RATIO` words *and* structures lost. Cutting
  hard while every marker survives is a good session, and warning about it was the bug.
- **Colour is not a signal.** `--accent` is the only non-ink colour and it is a muted slate blue.
  Nothing is ever red. The tighten-floor warning uses `--accent` and plain words.
- Both light and dark palettes are defined as full token sets in `src/style.css` on `:root`,
  `@media (prefers-color-scheme: dark)`, and `:root[data-theme="dark"]`. If you add a colour, add it
  to all three or it will break in one theme.
- Editors carry `spellcheck="false"` plus `data-gramm`/`data-gramm_editor`/`data-enable-grammarly`
  set to `false` (`components/editor.ts`). That is the anti-feature "no grammar correction during
  phases 1–3" being enforced against third-party extensions, not decoration — don't drop them.
- **`base`, `start_url`, and `scope` must all agree on `/ten/`.** A mismatch fails silently: a blank
  page with 404s on every asset, or an installed app that opens in a browser tab.
- **`registerType: 'prompt'`, never `'autoUpdate'`.** The app is only ever open mid-session.

## Anti-features — do not add these

The user is actively breaking a short-form video habit. The app must not recreate that loop.

- No streaks, streak-shaming, or "don't break the chain". Total sessions completed only.
- No notifications, badges, reminders, sounds, or animation on the timer.
- No social, sharing, or accounts. Export and import are file-based and local.
- No gamification: no points, levels, badges, or confetti.
- **No AI anything.** No rewriting, no suggestions, no analysis of the user's text. The structural
  work is the exercise. The app makes no network requests after load, and that is a feature to
  preserve, not an accident. (A "patterns" view calling the Anthropic API existed in the
  single-file version and was deliberately removed.)
- No grammar or spelling correction during phases 1–3.
- No infinite scroll anywhere. History paginates at 20.
- No settings that change the drill. It has one shape; configuring it is another way to avoid it.

## Constants worth knowing

In `src/constants.ts`: `TARGET_RATIO` 1.6 (phase 2 goal), `FLOOR_RATIO` 1.3 (phase 3 warning floor),
`PAGE_SIZE` 20, `REROLL_LIMIT` 2, `STALE_MS` 10 min (an abandoned session older than this is banked,
not resumed), `PROMPT_COOLDOWN_MS` 14 days, `ECHO_MIN_AGE_MS` 7 days (how old the sentence shown
beside today's has to be).

Phase durations live in `src/data/phases.ts` and nowhere else — the start screen builds its "Ten
minutes: ..." line from them. Draft 2:30, Expand 4:30, Tighten 2:00, Read aloud 1:00.

Structures are **derived from `session.texts`, never stored.** That is why they work on history
written before the feature existed, and why the export format did not change. Do not add them to
`Counts`.

## Testing

There is no test framework, on purpose. `npm run typecheck` covers shapes. Everything else is
verified by driving the real app in a browser (`npm run dev`):

1. Run a full four-phase session; confirm each phase's text carries forward.
2. Watch the word count, ratio, and structure count update live while typing, with no caret jumps.
3. In Tighten, cut below 1.3× the draft **while keeping every marker** and confirm the bar reads
   "all N structures held" in normal ink; then cut the markers out too and confirm the warning
   appears in `--accent`.
4. Finish a session and confirm the start screen shows today's longest sentence beside an older one.
5. In History, switch between "structures added" and "expansion ratio"; confirm the chart, its axis,
   its tooltip, and the figure at the end of each row all follow the switch.
6. Reload mid-phase; confirm the session resumes at the right phase with the right time left.
7. Set `ten.active.deadline` more than 10 minutes in the past, reload, confirm the session is banked
   into history rather than resumed.
8. Seed `ten.sessions` with synthetic records to check the chart, its tooltip, and pagination. Back
   up whatever is already in `localStorage` first — seeding overwrites real history.
9. Export, wipe, re-import; confirm history returns and a second import adds nothing.
10. Check both light and dark, and a phone-width viewport.
