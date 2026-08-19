# Notes

Working scratch file for `ten`. Not documentation — see `README.md`, `WHY.md`, and
`ARCHITECTURE.md` for that.

## Status

Rebuilt from the single `index.html` into TypeScript modules, built by Vite, deployed to GitHub
Pages as an installable offline app. Verified end to end in a browser: full four-phase session,
live metrics, tighten-floor warning, mid-session reload/resume, stale-session banking, history
pagination, chart with tooltip, session detail, export/wipe/import round trip, malformed-import
rejection, light and dark, zero console errors.

## Open items

- **Phone width not yet checked in a real narrow viewport.** The browser automation could not
  resize the window below the screen-bounds limit, so this is unverified since the rewrite. The CSS
  is unchanged from the version that was checked at phone width, and the only new rules (`.prose`,
  `.toast`, safe-area padding) use `max-width` rather than fixed widths — but confirm it on the
  phone.
- **Install and offline not yet confirmed on a device.** Add to home screen, check it opens
  standalone, then run a session in airplane mode.

## Things deliberately not done

- No test framework. Verification is `npm run typecheck` plus driving the real app (see `CLAUDE.md`
  → Testing).
- No UI framework and no runtime dependencies. Three dev dependencies, and that is the budget.
- **Patterns view removed.** It was the only network call and the only API key in the app. Dropping
  it means the app makes no requests at all after load, which is worth more than the feature was.
  The old implementation is in `legacy/index.html` if it is ever wanted back.

## Ideas parked (not committed to)

- Nothing yet. Anything added here should be checked against the anti-feature list in `CLAUDE.md`
  before it gets built — most "obvious" additions to a daily-habit app are on that list.
