# Notes

Working scratch file for `ten`. Not documentation — see `README.md`, `WHY.md`, and
`ARCHITECTURE.md` for that.

## Status

Rebuilt from the single `index.html` into TypeScript modules, built by Vite, deployed to GitHub
Pages as an installable offline app.

The structure signal landed on top of that: the drill now counts connective markers as well as
words, history plots structures added by default, the tighten floor needs both halves before it
warns, prompts cover modes other than explanation, Draft gave thirty seconds to Expand, and the
start screen puts today's longest sentence beside one from a week or more ago.

Verified in a browser: full four-phase session, live metrics with the structure count, both tighten
branches (all markers held below the floor reads normally; markers lost warns in `--accent`), the
sentence pair after banking, both chart series with the switch driving the axis and the row figures,
the per-kind breakdown in session detail, light and dark, no console errors from the app.

## Open items

- **Phone width not yet checked in a real narrow viewport.** The browser automation could not
  resize the window below the screen-bounds limit, so this is unverified since the rewrite. The CSS
  is unchanged from the version that was checked at phone width, and the only new rules (`.prose`,
  `.toast`, `.echo`, `.series-pick`, `.kinds`, safe-area padding) use `max-width` or wrap — but
  confirm it on the phone. `.kinds` and `.series-pick` are the two most likely to wrap badly.
- **Install and offline not yet confirmed on a device.** Add to home screen, check it opens
  standalone, then run a session in airplane mode.
- **The new timings are a judgement call.** Draft 2:30 / Expand 4:30 is one line in
  `src/data/phases.ts` and everything else reads from it. If a fortnight of sessions says the draft
  now ends before the thought does, put it back.

## Things deliberately not done

- No test framework. Verification is `npm run typecheck` plus driving the real app (see `CLAUDE.md`
  → Testing).
- No UI framework and no runtime dependencies. Three dev dependencies, and that is the budget.
- **Patterns view removed.** It was the only network call and the only API key in the app. Dropping
  it means the app makes no requests at all after load, which is worth more than the feature was.
  The old implementation is in `legacy/index.html` if it is ever wanted back.
- **Read aloud is still unenforceable, on purpose.** It is the only phase with an outside check and
  the only one that silently evaporates in an office. Every way to enforce it is an anti-feature: a
  microphone is a network-shaped permission, a timer that will not advance is coercion, a checkbox
  is a lie you tell yourself. It got a sentence of copy instead — mouth the words — which addresses
  the actual failure mode, which is having nowhere to speak rather than forgetting.
- **No smarter structure counter.** A parser or a model call would count clauses properly and would
  also be the thing this app exists to keep off the screen. The regex is the ceiling.

## Ideas parked (not committed to)

- Nothing yet. Anything added here should be checked against the anti-feature list in `CLAUDE.md`
  before it gets built — most "obvious" additions to a daily-habit app are on that list.
