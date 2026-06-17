// Walkthrough-video narrator — reusable overlay, fake mouse pointer, and pacing
// helpers for a Playwright-driven, narrated screen recording. Copy this file
// into the project's e2e/ dir and import it from the *.video.spec.ts the skill
// writes.
//
// Why a fake mouse: Playwright's real pointer is invisible in the video, and
// locator.click() teleports instantly. To make the recording read as a human
// driving the app, every interaction goes through humanClick()/humanMove(): a
// realistic SVG mouse pointer animates (eased) to the target at quick human
// speed, the real mouse follows for genuine hover states, a ripple fires at the
// pointer tip, then the click lands.
//
// Serialized control: all simulated actions (move, click, type) AND the overlay
// updates run through a single module-level promise-chain mutex. Even if a caller
// forgets to await, calls cannot interleave — you never get two inputs typing at
// once or a caption appearing mid-travel. Public helpers serialize; the internal
// primitives (_moveTo/_pulse) do not, so a composite like humanClick that uses a
// primitive cannot deadlock against its own lock.
//
// Aesthetic direction: EDITORIAL. A dark translucent lower-third caption band
// with one warm accent rule, full-bleed intro/outro cards, a realistic pointer.
// A display serif is requested via Google Fonts with a real serif/sans fallback,
// because the recording browser often cannot reach Google Fonts.
//
// Contracts the caller must honour:
//   - Overlay + pointer are pointer-events:none at the top z-index; they never
//     intercept a click or cover a control.
//   - Caption copy must NOT contain any literal the spec later matches with
//     getByText(): same text trips strict-mode. (getByRole name matches are safe.)
//   - Drive ALL clicks via humanClick() and ALL text via typeInto().

import type { Page, Locator } from "@playwright/test";

// Pacing (ms). READ = default caption hold; CARD = full-bleed card hold;
// MOVE = pointer travel; PRE_CLICK_HOLD = cursor sits on the target before the
// click lands; POST_CLICK_HOLD = hold after the click so the result registers;
// SETTLE = generic short settle; TYPE = per-keystroke; BEAT = generic short beat.
// humanClick applies PRE_CLICK_HOLD / POST_CLICK_HOLD so every click reads as
// deliberate. Specs usually override READ/CARD with longer local _HOLD consts.
export const PACE = {
  READ: 2000,
  CARD: 3000,
  MOVE: 280,
  PRE_CLICK_HOLD: 1000,
  POST_CLICK_HOLD: 1000,
  SETTLE: 170,
  TYPE: 38,
  BEAT: 500,
} as const;

const jitter = (base: number, spread = 0.25) =>
  Math.round(base * (1 - spread + Math.random() * spread * 2));

// ── Serialized control ───────────────────────────────────────────────────────
// Every public action chains onto this promise, so simulated control is strictly
// one-at-a-time and in call order regardless of whether the caller awaits.
let _chain: Promise<unknown> = Promise.resolve();
function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const result = _chain.then(() => fn());
  _chain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

// Inject overlay stylesheet, fonts, and the fake mouse pointer once (idempotent).
export async function installNarrator(page: Page, accent = "#e0823d") {
  await page.evaluate((accent) => {
    if (document.getElementById("wt-narrator-style")) return;

    const fonts = document.createElement("link");
    fonts.rel = "stylesheet";
    fonts.href =
      "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=IBM+Plex+Sans:wght@400;500&display=swap";
    document.head.appendChild(fonts);

    const style = document.createElement("style");
    style.id = "wt-narrator-style";
    style.textContent = `
      #wt-narrator, #wt-card { position: fixed; left: 0; right: 0; z-index: 2147483646; pointer-events: none; font-family: "IBM Plex Sans", Georgia, serif; }
      #wt-narrator { bottom: 0; padding: 28px 48px 34px; background: linear-gradient(to top, rgba(11,15,23,0.94) 12%, rgba(11,15,23,0.78) 70%, rgba(11,15,23,0) 100%); color: #f5f3ee; }
      #wt-narrator .wt-cardbox { border-left: 3px solid ${accent}; padding-left: 20px; max-width: 980px; opacity: 0; }
      #wt-narrator .wt-cardbox.wt-show { animation: wtIn .55s cubic-bezier(.2,.7,.2,1) forwards; }
      #wt-narrator .wt-step { font-size: 12px; letter-spacing: .22em; text-transform: uppercase; color: ${accent}; font-weight: 500; margin-bottom: 8px; }
      #wt-narrator .wt-title { font-family: "Fraunces", Georgia, serif; font-size: 30px; font-weight: 600; line-height: 1.12; margin: 0 0 6px; }
      #wt-narrator .wt-body { font-size: 16px; line-height: 1.4; color: #c8c5bc; margin: 0; max-width: 760px; }
      #wt-card { top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; padding: 0 96px; background: radial-gradient(120% 120% at 18% 12%, #16202e 0%, #0b0f17 60%); color: #f5f3ee; opacity: 0; }
      #wt-card.wt-show { animation: wtFade .6s ease forwards; }
      #wt-card .wt-kicker { font-size: 13px; letter-spacing: .28em; text-transform: uppercase; color: ${accent}; font-weight: 500; margin-bottom: 18px; }
      #wt-card .wt-headline { font-family: "Fraunces", Georgia, serif; font-size: 56px; font-weight: 600; line-height: 1.04; margin: 0 0 18px; max-width: 900px; }
      #wt-card .wt-sub { font-size: 19px; line-height: 1.5; color: #c8c5bc; margin: 0; max-width: 720px; }
      /* Fake mouse pointer: the SVG tip sits at the container origin (the click
         point); the container is translated to the target. */
      #wt-cursor { position: fixed; top: 0; left: 0; z-index: 2147483647; pointer-events: none; transform: translate(50vw, 50vh); transition: opacity .2s ease; will-change: transform; }
      #wt-cursor.wt-hidden { opacity: 0; }
      #wt-cursor svg { display: block; filter: drop-shadow(0 2px 3px rgba(0,0,0,.55)); }
      #wt-cursor .wt-ripple { position: absolute; top: 0; left: 0; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; border: 2px solid ${accent}; opacity: 0; }
      #wt-cursor.wt-click .wt-ripple { animation: wtRipple .42s ease-out; }
      @keyframes wtRipple { 0% { transform: scale(.3); opacity: .9; } 100% { transform: scale(2.6); opacity: 0; } }
      @keyframes wtIn { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: none;} }
      @keyframes wtFade { from { opacity: 0;} to { opacity: 1;} }
    `;
    document.head.appendChild(style);

    const cursor = document.createElement("div");
    cursor.id = "wt-cursor";
    cursor.innerHTML =
      '<span class="wt-ripple"></span>' +
      '<svg viewBox="0 0 24 24" width="27" height="27">' +
      '<path d="M0 0 L0 17 L4.2 13.2 L7 19.6 L9.7 18.4 L6.9 12.2 L12.5 12.2 Z" ' +
      'fill="#fafafa" stroke="#161616" stroke-width="1.3" stroke-linejoin="round"/></svg>';
    document.body.appendChild(cursor);
    (window as unknown as { __wtPos: { x: number; y: number } }).__wtPos = {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    };
  }, accent);
}

// ── Internal primitives (NOT serialized — used inside serialized composites) ──
async function _animate(page: Page, x: number, y: number, dur: number) {
  await page.evaluate(
    ({ x, y, dur }) =>
      new Promise<void>((resolve) => {
        const el = document.getElementById("wt-cursor");
        if (!el) return resolve();
        document.body.appendChild(el); // keep pointer topmost over lazily-added overlays
        el.classList.remove("wt-hidden");
        const w = window as unknown as { __wtPos: { x: number; y: number } };
        const start = w.__wtPos || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
        const t0 = performance.now();
        const frame = (t: number) => {
          const p = Math.min(1, (t - t0) / dur);
          const e = ease(p);
          const cx = start.x + (x - start.x) * e;
          const cy = start.y + (y - start.y) * e;
          el.style.transform = `translate(${cx}px, ${cy}px)`;
          w.__wtPos = { x: cx, y: cy };
          if (p < 1) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      }),
    { x, y, dur },
  );
}

async function _moveTo(page: Page, locator: Locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error("humanMove: target has no bounding box (not visible?)");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await _animate(page, x, y, jitter(PACE.MOVE));
  await page.mouse.move(x, y, { steps: 6 });
}

async function _pulse(page: Page) {
  await page.evaluate(() => {
    const el = document.getElementById("wt-cursor");
    if (!el) return;
    el.classList.remove("wt-click");
    void el.offsetWidth;
    el.classList.add("wt-click");
  });
}

// ── Public actions (serialized) ──────────────────────────────────────────────

// Move the fake pointer (and the real pointer, for hover) to a target.
export function humanMove(page: Page, locator: Locator) {
  return serialize(() => _moveTo(page, locator));
}

// Travel to a target, pulse, hold on it, click, then hold again. The canonical
// interaction. PRE_CLICK_HOLD lets the viewer see what is about to be clicked;
// POST_CLICK_HOLD lets the result register before the next action.
export function humanClick(page: Page, locator: Locator) {
  return serialize(async () => {
    await _moveTo(page, locator);
    await _pulse(page);
    await page.waitForTimeout(PACE.PRE_CLICK_HOLD);
    await locator.click();
    await page.waitForTimeout(PACE.POST_CLICK_HOLD);
  });
}

// Travel to a text input, focus it, then type with simulated keystrokes.
// For MUI/contenteditable editors that ignore pressSequentially, pass
// { viaKeyboard: true } to type through page.keyboard after focus.
export function typeInto(
  page: Page,
  locator: Locator,
  value: string,
  opts: { clear?: boolean; viaKeyboard?: boolean } = {},
) {
  return serialize(async () => {
    await _moveTo(page, locator);
    await _pulse(page);
    await locator.click();
    if (opts.clear) {
      await locator.fill(""); // clearing is not interesting to watch; do it instantly
    }
    if (opts.viaKeyboard) {
      await page.keyboard.type(value, { delay: PACE.TYPE });
    } else {
      await locator.pressSequentially(value, { delay: PACE.TYPE });
    }
  });
}

// Update the lower-third caption and replay its fade-in.
export function narrate(
  page: Page,
  args: { step: number; total: number; title: string; body: string },
) {
  return serialize(() =>
    page.evaluate(({ step, total, title, body }) => {
      let el = document.getElementById("wt-narrator");
      if (!el) {
        el = document.createElement("div");
        el.id = "wt-narrator";
        el.innerHTML =
          '<div class="wt-cardbox"><div class="wt-step"></div><h2 class="wt-title"></h2><p class="wt-body"></p></div>';
        document.body.appendChild(el);
      }
      el.style.display = "block";
      const box = el.querySelector(".wt-cardbox") as HTMLElement;
      (el.querySelector(".wt-step") as HTMLElement).textContent = `Step ${step} / ${total}`;
      (el.querySelector(".wt-title") as HTMLElement).textContent = title;
      (el.querySelector(".wt-body") as HTMLElement).textContent = body;
      box.classList.remove("wt-show");
      void box.offsetWidth; // force reflow so the animation replays
      box.classList.add("wt-show");
    }, args),
  );
}

// Show a full-bleed title card. Hides the lower-third and the pointer first: both
// sit near the top z-index, so they would otherwise paint over the card.
export function titleCard(
  page: Page,
  args: { kicker: string; headline: string; sub: string },
) {
  return serialize(() =>
    page.evaluate(({ kicker, headline, sub }) => {
      const band = document.getElementById("wt-narrator");
      if (band) band.style.display = "none";
      const cursor = document.getElementById("wt-cursor");
      if (cursor) cursor.classList.add("wt-hidden");
      let el = document.getElementById("wt-card");
      if (!el) {
        el = document.createElement("div");
        el.id = "wt-card";
        el.innerHTML = '<div class="wt-kicker"></div><h1 class="wt-headline"></h1><p class="wt-sub"></p>';
        document.body.appendChild(el);
      }
      (el.querySelector(".wt-kicker") as HTMLElement).textContent = kicker;
      (el.querySelector(".wt-headline") as HTMLElement).textContent = headline;
      (el.querySelector(".wt-sub") as HTMLElement).textContent = sub;
      el.style.display = "flex";
      el.classList.remove("wt-show");
      void el.offsetWidth;
      el.classList.add("wt-show");
    }, args),
  );
}

export function clearCard(page: Page) {
  return serialize(() =>
    page.evaluate(() => {
      const el = document.getElementById("wt-card");
      if (el) el.style.display = "none";
    }),
  );
}
