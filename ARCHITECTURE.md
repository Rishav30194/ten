# Architecture

A map of the code, from the bottom up. For what the app is *for*, read [WHY.md](WHY.md).

## Shape

Plain TypeScript modules bundled by Vite. No UI framework, no runtime dependencies. Three dev
dependencies: `vite`, `typescript`, `vite-plugin-pwa`.

Views build HTML strings and hand them to a layout helper, then attach listeners by id. That is the
same approach the original single-file version used, kept deliberately: for five screens it is about
sixty lines of machinery instead of a framework, and the whole app is 12 kB gzipped.

## Dependency direction

Strictly one way. Nothing below ever imports anything above it.

```
main.ts          entry: mounts the app, registers the service worker
  │
app.ts           the only module with side effects — storage, navigation, timers
  │
views/           one function per screen; build markup, wire events
  │
components/      reusable fragments: chart, editor attributes
  │
lib/             pure functions — no DOM, no storage, no Date.now()
  │
data/            the tables: phases, moves, prompts
types.ts         every shape in the app
```

Views never import `app.ts`. They receive a `Ctx` (`src/types.ts`) carrying `state`, `go`, `render`,
and the session actions, and call back through it. Without that the graph would be a cycle.

## The layers

### `types.ts`

Every shape, no behaviour. The important one is `ActiveSession.deadline`: **an absolute epoch
timestamp, never a remaining count.** The clock is always derived as `deadline - Date.now()`. That
single choice is what makes reload-resume and background-tab drift correct, and it is the invariant
most worth protecting.

### `data/`

`phases.ts`, `moves.ts`, `prompts.ts`. Editing a prompt list is a data edit, not a code edit.
`phaseAt()` and `moveAt()` wrap indexing so callers never handle a possibly-undefined element.

### `lib/`

Pure functions. No DOM, no storage, no clock reads — anything time-dependent takes `now` as an
argument. This is the layer you can reason about by reading.

| File | Holds |
|---|---|
| `session.ts` | **The rules of the drill.** `createSession`, `carryForward`, `advance`, `toSession`, `restore`. Every one takes state plus `now` and returns new state. |
| `storage.ts` | The only `localStorage` access. Swallows write failures, and validates everything read back. |
| `words.ts` | Word counting, the expansion ratio, and structures added. |
| `structures.ts` | Counting connective markers — the six moves, as a regex. |
| `echo.ts` | Sentence splitting, and drawing the old sentence shown beside today's. |
| `format.ts` | Clock and date formatting. |
| `promptPicker.ts` | Random draw with 14-day repeat avoidance and two relaxing fallbacks. |
| `dom.ts` | The `html` tagged template, `frame`, `byId`, `on`. |
| `updates.ts` | Service worker registration and the update prompt. |

Two things in here are worth knowing about.

**`session.ts` is where the awkward cases live.** A phase expiring while the tab was closed, a
session abandoned overnight, a session that never reached phase 4 — all handled by `restore` and
`toSession`, both pure, both readable in one sitting. In the single-file version this logic was
interleaved with DOM updates and could only be exercised by running the app at the wrong moment.

**`structures.ts` is a marker count, not a parser.** One alternation of connective words, sorted
longest-first so `so that` is tried before `so`. It overcounts `that` and misses a because-clause
written without `because`; that is acceptable because the number is only ever read as a difference
between two versions of the same text, where the noise cancels. Making it "smarter" would mean a
grammar engine or a model call, and the app makes no network requests after load.

**Structures are derived, never stored.** `structuresAdded()` reads `session.texts`, so the number
works on history written before the feature existed and the export format did not change.

**`storage.ts` validates at runtime.** `localStorage` is untyped text that survived across app
versions and possible hand-editing; a TypeScript type proves nothing about it. Each `parse*`
function checks the shape and rejects malformed records rather than letting `undefined` reach the
render.

### `dom.ts` and escaping

Building HTML from strings means your writing goes into those strings, so escaping cannot be
something you remember to do. The `html` tagged template escapes every interpolation by default:

```ts
html`<p>${session.prompt}</p>`       // escaped
html`<div>${raw(chartMarkup)}</div>` // deliberately not — app-generated markup only
```

`raw()` is only ever used on markup this app produced.

### `views/`

One function per screen: `start`, `drill`, `history`, `detail`, `settings`, `why`. Each builds
markup, calls `frame()`, and wires listeners. `renderDrill` is the only one that returns a cleanup
function, because it is the only one that starts a timer.

### `app.ts`

Owns `state`, `render()`, `go()`, and the session actions. `render()` rebuilds the whole current
view. Every state change goes through it.

## The one deliberate exception

`render()` rebuilds everything — **except** the drill's clock and counts, which patch single text
nodes directly (`updateClock` / `updateMetrics` in `views/drill.ts`). `updateMetrics` runs the
structure regex on every keystroke; it is a single pass over a few hundred words and costs nothing
measurable next to the keystroke itself.

Rebuilding would replace the `<textarea>` and take the caret with it, mid-keystroke. So the ticker
never calls `render()`. If you add anything to the drill that needs to update while typing, patch it
the same way.

## Timers

Three things can end a phase, and all three are the same event:

- the **Next** button,
- `Cmd`/`Ctrl` + `Enter`,
- the deadline passing.

All call `ctx.advance()`. The 250ms ticker compares against the absolute deadline, so a tab
backgrounded for three minutes lands on the correct phase the moment it wakes. A `visibilitychange`
listener in `app.ts` covers the case where the browser stopped the timer entirely.

## Build and deploy

Vite builds to `dist/`. `base` is `/ten/` because Pages serves from a subpath — `base`, and the
manifest's `start_url` and `scope`, must all agree or the deploy fails quietly with 404s on every
asset.

`vite-plugin-pwa` generates the service worker with `registerType: 'prompt'`, never `'autoUpdate'`.
The app is only ever open mid-phase, and an automatic swap would replace it underneath a session in
progress. A waiting version says so once in the corner and installs when asked.

Icons are generated by `scripts/icons.mjs`, which writes PNGs directly rather than pulling in an
image library for four flat-colour squares. The output is committed; a normal build never runs it.

## Verification

No test framework, on purpose. `npm run typecheck` catches shape errors; everything else is checked
by driving the real app. The checklist is in [CLAUDE.md](CLAUDE.md) under Testing.
