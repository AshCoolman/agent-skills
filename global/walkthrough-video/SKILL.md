---
name: walkthrough-video
author: Ash Coolman
version: 1.0.0
description: "Produce a narrated, paced screen-recording of a user flow, driven by a Playwright test against the running app. Captions and intro/outro cards are injected by the test; every text input is filled with simulated typing; deliberate pauses make it watchable; output is an mp4 (+ webm) plus verification frames. Fires on 'walkthrough video', 'narrated video', 'record a video of this flow', 'demo video of the happy path', '/walkthrough-video'. If no flow is named, record the project's happy path (derive it via the bdd-description skill). SKIP: silent/fast CI e2e specs (no captions, no sleeps); unit/component tests; non-UI tasks; editing the recording in a video editor."
---

# Skill: Walkthrough Video

## Purpose

Record a user flow as a narrated walkthrough video, driven entirely by a
Playwright test. The test injects an on-page commentary overlay (a lower-third
caption per step plus full-bleed intro/outro cards), fills every text input with
simulated typing, and inserts deliberate pauses so the result is watchable.
Prefer recording against the LIVE backend when the point is to prove FE and BE
work together. Deliver an `.mp4` (QuickTime/Slack/browser-playable) plus the
`.webm` source and a handful of extracted frames used to verify the overlay
actually rendered.

This skill governs the *recording* spec only. It is separate from any fast CI
assertion spec — the pauses below belong only in the video.

## Input resolution

1. **Flow named** — the user pointed at a flow, an existing e2e spec, a scenario,
   or an ADR `## Capabilities` block. Drive that.
2. **Nothing named** — record the project's happy path. Derive it first via the
   `bdd-description` skill (run it for the happy path of the project), take the
   happy-path `Feature`/`Scenario` Given/When/Then it produces, and use those as
   the step script. State which flow was chosen before building.

## Procedure

1. **Resolve the flow** (above). Write the ordered step list (one narrated step
   per `When`/`Then` beat).
2. **Find the harness.** Locate `playwright.config.*` (baseURL, `webServer`).
   Confirm the app and any backend the flow needs are reachable (curl the API
   health, check the dev server). If there is no Playwright harness, set up a
   minimal one before continuing; do not invent a different recorder.
3. **Drop in the narrator.** Copy `references/walkthrough-narrator.ts` into the
   project's `e2e/` dir (alongside the specs). It exports `PACE`,
   `installNarrator`, `narrate`, `titleCard`, `clearCard`, `humanClick`,
   `humanMove`, `typeInto`.
4. **Write the video spec** as `e2e/<flow>.video.spec.ts` from
   `references/template.video.spec.ts`: `test.use({ video, viewport })`, intro
   card, one `test.step` per beat (each = `narrate(...)` → `waitForTimeout(READ_HOLD)`
   → interactions via `humanClick`/`typeInto` → real assertion →
   `waitForTimeout(RESULT_HOLD)`), outro card.
   Reuse proven locators from the project's existing fast spec if one exists.
4b. **Split it from CI.** Add `testIgnore: "**/*.video.spec.ts"` to the base
   `playwright.config.*`, and create a sibling `playwright.video.config.ts` that
   spreads the base config but sets `testIgnore: undefined` +
   `testMatch: "**/*.video.spec.ts"`. `testIgnore` blocks even explicitly-named
   files, so recording needs the dedicated config.
5. **Record.** `rm -rf test-results && npx playwright test -c playwright.video.config.ts`.
   Confirm it passes and a non-empty `test-results/<...>/video.webm` exists.
6. **Convert + collect.** Make `artifacts/<flow>-video/`. Copy the webm there.
   Convert to mp4 for players that cannot open webm (macOS QuickTime):
   `ffmpeg -y -i <webm> -c:v libx264 -profile:v high -pix_fmt yuv420p -g 25 -keyint_min 25 -sc_threshold 0 -movflags +faststart -an <mp4>`.
   The `-g 25 -keyint_min 25 -sc_threshold 0` forces a keyframe every second.
   Without it libx264 emits ~7 keyframes across a 60s clip, so scrubbing the
   first few seconds snaps back to the intro-card keyframe and the video reads as
   "stuck on the first slide." If `ffmpeg` is absent, say so and deliver the webm.
7. **Verify the overlay rendered** (mandatory, not optional). Extract spread
   frames and look at them — do not trust that captions drew:
   `for t in 2 9 16 24 32 39; do ffmpeg -y -ss $t -i <mp4> -frames:v 1 frames/t${t}s.png; done`,
   then Read the frames. Confirm: intro card, a mid-flow lower-third with the
   right `STEP n / N`, and the outro card with no lower-third bleeding through.
   A visible overlap or missing caption is a finding to fix, never an artifact to
   explain away.

## Hard rules (each is a bug this skill exists to prevent)

- **Human-paced navigation with a fake mouse, not teleport clicks.** Every click
  goes through `humanClick(page, locator)` and every text input through
  `typeInto(...)`. A realistic SVG mouse pointer (injected by `installNarrator`;
  Playwright's real pointer is invisible in the recording) travels to each target
  with eased motion at quick human speed, triggers real hover, fires a tip ripple,
  then clicks. The pointer tip is the click point. Never call `locator.click()` or
  `.fill()` directly in the video spec — that teleports and reads as robotic. For
  a MUI Select: `humanClick(combobox)` then `humanClick(option)`. For
  MUI/CodeMirror editors that swallow `pressSequentially`, use
  `typeInto(..., { viaKeyboard: true })`. Set `waitForResponse` BEFORE the
  `humanClick` that triggers it (cursor travel fires no request).
- **Simulated control is serialized.** All actions (move, click, type) and overlay
  updates chain through one module-level promise mutex in the helper, so they run
  strictly one-at-a-time in call order even if a caller forgets an `await` — no two
  inputs typing at once, no caption appearing mid-travel. Do not add a competing
  raw `locator.click()`/`.fill()` in the spec; it bypasses the mutex and can
  interleave with a queued action.
- **Caption copy must not collide with `getByText()`.** The overlay is a real DOM
  node. If a caption contains a literal the spec later matches with `getByText()`,
  strict mode finds two matches and fails. Keep dynamic identifiers
  (generated names, base paths) out of caption text; `getByRole` name matches are
  unaffected.
- **Overlay never blocks input.** It is `pointer-events:none` at the top z-index.
  Do not give it pointer events to make a control clickable; click the real
  control underneath.
- **Hide the lower-third under a full-bleed card.** `titleCard` does this; if you
  hand-roll cards, replicate it — same z-index + later-in-DOM means the band
  paints over the card otherwise.
- **Recorder spec is separate from CI, and excluded from the default run.** Never
  add `waitForTimeout` pauses to the project's fast assertion spec. The video spec
  is its own file, and the heavy recording (synthetic cursor + paced waits) starves
  fast assertion specs when run alongside them under `fullyParallel` — seen as a
  sibling spec timing out on a `fill`/`click`. Add `testIgnore: "**/*.video.spec.ts"`
  to `playwright.config` (or put video specs in a dedicated project) so
  `playwright test` stays fast and deterministic; record on demand with
  `playwright test e2e/<flow>.video.spec.ts`.
- **Unique data per run, collision-proof across specs.** If the flow creates
  rows, build names from a per-spec prefix PLUS a random suffix, e.g.
  `` `vid-${Date.now().toString(36)}-${Math.floor(Math.random()*1e6).toString(36)}` ``.
  `Date.now()` alone collides with a sibling spec under `fullyParallel` when both
  start in the same millisecond — a fatal 4xx if the backend has UNIQUE columns.
  Note that rows accumulate in the dev store.
- **Fonts may not load.** The recording browser often cannot reach Google Fonts;
  the narrator ships a real serif/sans fallback. Do not block on the webfont
  rendering, and do not claim a specific typeface renders without a frame proving
  it.

## Pacing

Reading time is wall-clock. Playwright records in real time, so every
`waitForTimeout` is still seconds on screen (no subtitle track, no post-edit).
Timing lives in two layers.

**Narrator `PACE`** — per-interaction micro-timing in `walkthrough-narrator.ts`:

| Const | ms | Role |
|---|---|---|
| `READ` | 2000 | default caption hold (specs usually override with `READ_HOLD`) |
| `CARD` | 3000 | default full-bleed card hold |
| `MOVE` | 280 | fake-cursor travel to a target |
| `PRE_CLICK_HOLD` | 1000 | cursor sits on the target before the click lands |
| `POST_CLICK_HOLD` | 1000 | hold after the click so the result registers |
| `SETTLE` | 170 | generic short settle |
| `TYPE` | 38 | per-keystroke typing delay |
| `BEAT` | 500 | generic short beat |

`humanClick` holds `PRE_CLICK_HOLD` after the cursor arrives, clicks, then holds
`POST_CLICK_HOLD`. Every click reads as deliberate; the spec author adds no waits
around clicks.

**Spec-local holds** — per-beat macro-timing, declared at the top of the video
spec, longer than the `PACE` defaults:

```ts
const READ_HOLD = 4200;   // caption before the action
const RESULT_HOLD = 1800;  // result + caption after the action
const CARD_HOLD = 5200;    // full-bleed intro/outro card
```

Per-beat shape:

```ts
await narrate(page, { step, total, title, body });
await page.waitForTimeout(READ_HOLD);   // caption readable, nothing moving
await humanClick(page, ...);            // PRE/POST_CLICK_HOLD pad the click
await typeInto(page, ..., value);
// ... real assertion ...
await page.waitForTimeout(RESULT_HOLD); // result + caption linger
```

Keep `READ_HOLD` ≥ the time to read the longest caption. A ~4-step flow with
these holds lands around 45-50s. Want longer reads: bump the consts, re-record.

## Closed-loop stop condition

One mechanical PASS/FAIL: the video spec passes (exit 0) AND a non-empty
`video.webm`/`.mp4` exists at the known path. Confirm it FAILS first (spec
absent), drive to PASS, then frame-check. This composes with the
`closed-loop-verifier` skill; if a fast assertion spec for the same flow exists,
re-run it as the adjacent regression check.

## Deliver

Report the mp4 + webm paths and duration, list the steps narrated, and surface
honest caveats (font fallback, accumulated test rows, any sub-step not
automated). Offer to `open` the mp4. Do not commit; the project's commit rules
apply.
