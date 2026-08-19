# Ten

A 10-minute daily writing drill. One exercise, once a day, in exactly ten minutes.

**Live: https://rishav30194.github.io/ten/**

Add it to your home screen and it opens like an app, works with no signal, and keeps its data on
that device.

New here, or unsure what the exercise is actually for? Read [WHY.md](WHY.md). It is also in the app,
under **why this works**.

## The drill

Four timed phases, ten minutes total. The timer is visible but quiet: no colour changes, no sound,
no pulsing. `Next` is always available early; running out of time advances automatically. There is
no pause, and no way to fail a phase.

| Phase | Time | What happens |
|---|---|---|
| Draft | 3:00 | A prompt is shown. Write freely. Word count is visible but not emphasised. |
| Expand | 4:00 | The draft is shown read-only above an editable copy. Expansion moves cycle one at a time. **Target: ≥ 1.6× the draft word count.** |
| Tighten | 2:00 | Delete words, don't rewrite ideas. Aim to lose ~15%. Warns below 1.3× the draft. |
| Read aloud | 1:00 | Final text, large, nothing else on screen. Any sentence you stumble on is broken. |

The expansion moves are prompts, not a checklist — there's no completion state and no requirement to
use all six. Three good additions beat six forced ones.

| Move | Structure it builds |
|---|---|
| Why | causal clause |
| So what | consequence clause |
| Like what | specificity |
| Compared to what | contrast |
| Which one | relative clause |
| And then | sequence |

`Cmd`/`Ctrl` + `Enter` ends a phase early. `Enter` on the start screen begins.

## Prompts

42 prompts about a real workday, drawn at random, avoiding repeats within 14 days. A "different
prompt" link is limited to two uses per session so prompt-shopping doesn't eat the clock.

## History

- Reverse-chronological list, paginated at 20. No infinite scroll.
- Select a session to read it (read-only); earlier versions are behind a disclosure.
- One chart: expansion ratio (phase 2 ÷ phase 1) over time. It should trend up and then plateau
  around 1.7–1.8. This is the progress signal, and [WHY.md](WHY.md) explains what it means.

## Data

Everything lives in `localStorage` under `ten.sessions`, `ten.active`, and `ten.settings`. Nothing
is ever sent anywhere — once the page has loaded, the app makes no network requests at all.

Settings has JSON export and import, so the data isn't trapped, plus a two-step delete.

If you close the tab mid-session, the writing is kept: reopening resumes the phase you were in. A
session left alone for more than ten minutes past its last deadline is banked into history rather
than lost.

**Storage is per browser and per address.** A copy opened from a local file and the hosted one do
not share history. Export from one, import into the other — importing never overwrites, so running
it twice is safe.

## Running it locally

```
npm install
npm run dev
```

Then open the address it prints. Other commands:

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run typecheck` | TypeScript, no output |
| `npm run build` | Typecheck, then build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `node scripts/icons.mjs` | Regenerate the app icons into `public/` |

## Deploying

Push to `main`. GitHub Actions typechecks, builds, and publishes to GitHub Pages — see
[.github/workflows/deploy.yml](.github/workflows/deploy.yml).

The app is served from a subpath, so `base` in `vite.config.ts` and the manifest's `start_url` and
`scope` must all agree on `/ten/`.

## How it's built

Plain TypeScript, no UI framework. Three dev dependencies: `vite`, `typescript`, `vite-plugin-pwa`.
Nothing at runtime. [ARCHITECTURE.md](ARCHITECTURE.md) has the layer-by-layer map.

The previous single-file version is kept at [legacy/index.html](legacy/index.html) for reference.

## Deliberately not here

No streaks, no notifications, no badges, no reminders, no accounts, no sharing, no points or levels
or confetti, no AI anything, and no grammar or spelling correction during phases 1–3. Total sessions
completed is the only count shown; a broken streak is never displayed and nothing is ever red.
