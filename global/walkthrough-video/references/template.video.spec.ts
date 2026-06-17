// TEMPLATE — narrated walkthrough video of <FLOW NAME>.
//
// Copy into the project's e2e/ dir as <flow>.video.spec.ts, then replace the
// CONFIGURE / STEP blocks. Keep this spec SEPARATE from any fast CI assertion
// spec — the deliberate pauses and human-paced navigation below belong only in
// the recording.
//
// Drives the flow against the running app (prefer the LIVE backend when the
// point is to prove FE+BE together). Every click goes through humanClick and
// every text input through typeInto, so the synthetic cursor travels to each
// target at quick human speed instead of teleporting. Output:
// test-results/<...>/video.webm, which the skill converts to mp4 and frame-checks.

import { test, expect } from "@playwright/test";
import {
  PACE,
  installNarrator,
  narrate,
  titleCard,
  clearCard,
  humanClick,
  typeInto,
} from "./walkthrough-narrator";

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ── CONFIGURE ──────────────────────────────────────────────────────────────
const TOTAL_STEPS = 2;

// Per-beat reading time (ms). Local to the recording spec, longer than the
// narrator PACE defaults so each caption is readable before the action runs.
// Click padding lives in the narrator (PACE.PRE_CLICK_HOLD / POST_CLICK_HOLD),
// so every humanClick already holds 1s before and after without extra waits.
const READ_HOLD = 4200; // hold a fresh caption before acting
const RESULT_HOLD = 1800; // hold after the action so result + caption both show
const CARD_HOLD = 5200; // hold a full-bleed intro/outro card

test.use({
  viewport: { width: 1280, height: 720 },
  video: { mode: "on", size: { width: 1280, height: 720 } },
});
// ───────────────────────────────────────────────────────────────────────────

test("walkthrough: <flow name>", async ({ page }) => {
  test.setTimeout(120_000);

  // Unique + collision-proof across sibling specs under fullyParallel.
  const uid = `vid-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  const name = `demo-${uid}`;

  await page.goto("/");
  await installNarrator(page);

  await titleCard(page, {
    kicker: "<app> · <context>",
    headline: "<Headline>",
    sub: "<One sentence on what this walkthrough proves.>",
  });
  await page.waitForTimeout(CARD_HOLD);
  await clearCard(page);
  await page.waitForTimeout(PACE.BEAT);

  await test.step("Step 1", async () => {
    await narrate(page, { step: 1, total: TOTAL_STEPS, title: "<Step title>", body: "<One line of commentary>" });
    await page.waitForTimeout(READ_HOLD);

    // Cursor travels, then clicks. Text uses simulated typing after travel.
    await humanClick(page, page.getByRole("button", { name: "New thing" }));
    await typeInto(page, page.getByRole("textbox", { name: "Name" }), name);

    // Assert a real signal. Caption copy above must not contain any literal used
    // in a getByText() match.
    const post = page.waitForResponse(
      (r) => r.url().endsWith("/api/things") && r.request().method() === "POST",
    );
    await humanClick(page, page.getByRole("button", { name: "Create", exact: true }));
    expect((await post).status()).toBe(201);
    await page.waitForTimeout(RESULT_HOLD); // result + caption linger before the next beat
  });

  await test.step("Step 2", async () => {
    await narrate(page, { step: 2, total: TOTAL_STEPS, title: "<Step title>", body: "<One line>" });
    await page.waitForTimeout(READ_HOLD);
    // ... humanClick / typeInto interactions ...
    // ... real assertion ...
    await page.waitForTimeout(RESULT_HOLD);
    // For a MUI Select: await humanClick(combobox); await humanClick(option);
    // For a MUI/CodeMirror editor: typeInto(..., { viaKeyboard: true }).
  });

  await titleCard(page, {
    kicker: "<closing kicker>",
    headline: "<Closing headline>",
    sub: "<One sentence summarising the proof: status codes, what persisted.>",
  });
  await page.waitForTimeout(CARD_HOLD);

  void escapeRegExp; // keep helper available for option/regex matches in real steps
});
