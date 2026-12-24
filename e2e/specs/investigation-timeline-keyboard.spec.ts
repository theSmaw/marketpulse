import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { expect, test, type Page } from "@playwright/test";

import {
  expectEveryRegionIsATabStop,
  expectNothingFailedToRender,
} from "../support/app.js";
import { backendOrigin } from "../support/pair.js";

// **Story 8.4's keyboard model in a real browser** (Task 8.4.3) — the proof
// Tasks 8.4.1 and 8.4.2 owe, because neither ran a browser at all: both were
// built on a machine whose `/investigations/:id` reached only its failure
// state, where there are no step rows to stand on.
//
// ## What is here, and what is deliberately NOT
//
// Two things nothing below a browser can answer:
//
//   1. **The whole keyboard path end to end** — `Tab` to the region, `Down`
//      twice to a step, `Enter` into its evidence, `Escape` twice back out,
//      `Up` to the previous step. Each of those five is asserted at the unit
//      level already; what is not, and cannot be, is that a real sequential
//      tab order reaches the list at all, that the chevron has genuinely left
//      it, and that `:focus-visible` resolves on an `<li>` the way the row's
//      own inset ring assumes.
//   2. **A `queued → running → completed` transition under a reader's
//      stationary hands** (AC 4) — Task 8.4.1 proved this in jsdom against a
//      hand-driven reducer; this proves it against the shipped decoder, the
//      shipped React reconciliation and a real `document.activeElement`.
//
// The ordering (AC 1), the clamp (AC 2), the two `Escape` levels' own state
// rules (AC 3) and the live region's silence (AC 5) are all unit-level claims
// with no layout and no timing in them, and they stay there.
//
// ## The live transition is STREAMED, because the real pipeline is too fast
//
// Measured on this machine against the real backend on 2026-12-21: a six-step
// run's SSE response **closes 0.128 s after the request**. There is no browser
// gesture that fits inside that, which is the same finding Story 7.5 recorded
// for `Stop` (a cancel answered at 28.3 ms, landing in step 6 on 5 of 5
// symbols). So this spec takes the **real backend's own recorded body for a
// real run** and serves it back one frame at a time from a local server, with
// a gap between frames. Every byte the page decodes was produced by the
// shipped orchestrator; what is furnished is the *pacing*, which is the one
// thing the assertion is about.
//
// A local `node:http` server rather than `route.fulfill`, because `fulfill`
// takes a whole body and a whole body is not a stream — the page would decode
// six steps in one microtask and there would be no transition to stand
// through. `route.continue({ url })` re-points the request at it; the client
// is a bare `fetch(url, { signal })` with no custom header (see
// `investigation-stream.ts`), so one `access-control-allow-origin` is the
// whole of what CORS needs here and no preflight is issued.

/** The SSE route, and nothing else under `/investigations` —
 * `investigation-workspace.spec.ts`' own fence, for its own stated reason. */
const EVENTS_ROUTE = "**/investigations/*/events*";

/**
 * **One symbol, grepped fresh against the whole suite rather than inherited.**
 *
 * `pnpm e2e` runs against one process-global store and `POST /investigations`
 * is idempotent for a symbol whose run is still `running`, so two specs
 * sharing one symbol is Story 7.6's own defect (six presses, one row). `SYY`
 * returns **zero** hits anywhere under `e2e/` as a substring, which is a
 * stronger check than a ticker list: it cannot be hiding inside a furnished
 * body either.
 */
const SUBJECT = "SYY";

/** The pipeline's own seven steps — `INVESTIGATION_STEP_COUNT`, which this
 * package cannot import. Six until Task 8.6.1 inserted the industry-breadth
 * step beside the market-wide one. */
const STEP_COUNT = 7;

/**
 * **How slowly the recorded body is handed back**, which is the one furnished
 * quantity in this spec.
 *
 * Measured rather than chosen: a real run's own log is 33 frames, so 150 ms
 * apart is ~5 s of stream — long enough that a reader standing on the
 * second-to-last row waits seconds for it to move, and short enough that this
 * test is not the slowest in the suite. The real backend answers the same 33
 * frames in **0.128 s**, which is why the pacing has to be furnished at all.
 */
const FRAME_GAP_MS = 150;

/** Start a real run and hand back its real id. */
async function startRun(page: Page, symbol: string): Promise<string> {
  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol },
  });
  expect(started.ok()).toBe(true);
  const { id } = (await started.json()) as { id: string };
  expect(id).not.toBe("");
  return id;
}

/** This run's own event log, as the real backend serves it. */
async function replayBody(page: Page, id: string): Promise<string> {
  const stream = await page.request.get(
    `${backendOrigin}/investigations/${id}/events?from=0`,
  );
  expect(stream.ok()).toBe(true);
  return await stream.text();
}

/** The findings surface — `Panel`'s own named `<section>`. */
const findings = (page: Page) => page.getByRole("region", { name: "Findings" });

/** What has focus, in the three terms every assertion here is written in. */
const focusState = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    return {
      tag: active?.tagName ?? null,
      stepKey: active?.getAttribute("data-step-key") ?? null,
      role: active?.getAttribute("role") ?? null,
      label: active?.getAttribute("aria-label") ?? null,
      isBody: active === document.body,
    };
  });

/** `Tab` until focus lands on a step row, counting the presses. A loop with a
 * ceiling rather than a fixed count: the number of stops before the list is a
 * property of the page's chrome, not of this story, and asserting it here
 * would make this spec fail for somebody else's correct change. */
async function tabToTheFirstStep(page: Page): Promise<number> {
  for (let presses = 1; presses <= 40; presses += 1) {
    await page.keyboard.press("Tab");
    const { stepKey } = await focusState(page);
    if (stepKey !== null) return presses;
  }
  throw new Error("no step row was reachable by Tab in 40 presses");
}

/**
 * **The LAST row's own key, read off the DOM rather than computed from
 * `STEP_COUNT`** (Task 8.6.1).
 *
 * The row that transitions last is the pipeline's **final array member** —
 * `scripted-agent-provider.ts` runs the tools in array order, strictly
 * sequentially, so the final step's events are the last steps' events in the
 * log a replay is paced through. In the timeline view the queued group sorts
 * after everything that has run and keeps its queue order, so the last
 * `li[data-step-key]` in DOM order IS that row whether or not any step has
 * started yet.
 *
 * **This replaces `STEP_COUNT - 2`, which was already one row short of its own
 * comment.** With six steps that arithmetic landed on position 4, the
 * second-to-last; the test still worked because a paced replay gives a reader
 * seconds on either of the last two rows, but the stated reason was false. The
 * repair is to key on the row that is last **because it is last** rather than
 * on arithmetic over a count, so the next author who inserts a tool rather
 * than appending one cannot reopen it — which is exactly what Task 8.6.1 would
 * have done, moving the arithmetic onto a `Map` lookup that completes almost
 * instantly.
 */
async function lastStepKey(page: Page): Promise<string> {
  const keys = await page
    .locator("li[data-step-key]")
    .evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-step-key") ?? ""),
    );
  const last = keys.at(-1);
  if (last === undefined || last === "") {
    throw new Error("no step row carried a `data-step-key`");
  }
  return last;
}

/** `ArrowDown` until focus is on the row carrying `key`. A bounded loop rather
 * than a press count, for `tabToTheFirstStep`'s reason: the DOM order is the
 * roving order and the number of presses between two rows is a property of the
 * list rather than of this test. */
async function arrowDownTo(page: Page, key: string): Promise<void> {
  for (let presses = 0; presses <= 40; presses += 1) {
    const { stepKey } = await focusState(page);
    if (stepKey === key) return;
    await page.keyboard.press("ArrowDown");
  }
  throw new Error(`row ${key} was not reachable by ArrowDown in 40 presses`);
}

test("the whole keyboard path runs on a real investigation", async ({
  page,
}) => {
  const id = await startRun(page, SUBJECT);
  await page.goto(`/investigations/${id}`);
  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 10_000,
  });
  await expect(
    page.locator('[data-step="queued"], [data-step="running"]'),
  ).toHaveCount(0, { timeout: 10_000 });

  // --- Tab reaches the list, and reaches ONE stop in it -------------------
  await page.keyboard.press("Escape");
  const presses = await tabToTheFirstStep(page);
  expect(presses).toBeGreaterThan(0);
  expect(await focusState(page)).toMatchObject({ tag: "LI", stepKey: "0" });

  // **One stop for the whole list, which is what a roving group IS** —
  // `STEP_COUNT` rows carrying `tabindex="0"` would be `STEP_COUNT` stops and
  // this is the only assertion that can tell the two apart.
  expect(await page.locator('li[data-step-key][tabindex="0"]').count()).toBe(1);

  // **And the chevron has genuinely left the sequential order** (Task 8.4.2) —
  // seven rows with a reachable toggle each would be fourteen stops.
  expect(
    await findings(page).locator('button[data-step-evidence="toggle"]').count(),
  ).toBeGreaterThan(0);
  expect(
    await findings(page)
      .locator('button[data-step-evidence="toggle"]:not([tabindex="-1"])')
      .count(),
  ).toBe(0);

  // --- Down, Down -------------------------------------------------------
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  expect(await focusState(page)).toMatchObject({ tag: "LI", stepKey: "2" });
  // The stop moved with the reader: a `Tab` away and back must not land six
  // rows from where they were reading.
  expect(
    await page.locator('li[data-step-key="2"]').getAttribute("tabindex"),
  ).toBe("0");

  // --- Enter opens the card and puts the reader inside it ----------------
  const subject = page.locator('li[data-step-key="2"]');
  const toggle = subject.locator('button[data-step-evidence="toggle"]');
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const inCard = await focusState(page);
  expect(inCard.role).toBe("group");
  expect(inCard.label).toMatch(/^Evidence for /u);
  expect(inCard.stepKey).toBeNull();

  // --- Escape, twice ------------------------------------------------------
  // First: back to the row, and the card STAYS open — the visible state must
  // not depend on how the reader left it.
  await page.keyboard.press("Escape");
  expect(await focusState(page)).toMatchObject({ tag: "LI", stepKey: "2" });
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  // Second: the card closes and focus stays put. This is the only keyboard
  // path to shut a card now that the chevron is out of the tab order.
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(await focusState(page)).toMatchObject({ tag: "LI", stepKey: "2" });

  // --- Up, to the previous step ------------------------------------------
  await page.keyboard.press("ArrowUp");
  expect(await focusState(page)).toMatchObject({ tag: "LI", stepKey: "1" });

  // **Clamped, not wrapped** — a sequence of steps is not a ring.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  expect(await focusState(page)).toMatchObject({ tag: "LI", stepKey: "0" });

  // **AC 6, with the new stops in the list** — ~~one named region on this
  // route, unchanged in count by this story~~: the timeline added stops INSIDE
  // the region Story 8.1 already established, never a region of its own.
  //
  // **Two since Task 8.5.2**, which added `Comparison` beside the findings — a
  // titled, `scrollable` `Panel`, so it is in this check's own population
  // (`section[aria-labelledby]`) and owes the stop. The clause about this
  // story's own stops is unchanged and is still the point: the rows this test
  // walks are stops inside a region, never regions.
  await expectEveryRegionIsATabStop(page, { atLeast: 2 });
  // **An EXACT count beside the floor**, which is what caught this task rather
  // than the floor above it: the floor only rises, so a region added without
  // anybody noticing passes it. This went red on `2` when `Comparison` landed,
  // which is the assertion working — the rows this test walks must stay stops
  // inside a region, and a story that turned one into a region of its own
  // should have to say so here.
  expect(await page.locator("section[aria-labelledby]").count()).toBe(2);

  await expectNothingFailedToRender(page);
});

test("a step changing status under a focused reader does not drop them to the body", async ({
  page,
}) => {
  // The real body of a real run, paced by a local server — see this file's
  // header for why it cannot be `route.fulfill`.
  const id = await startRun(page, SUBJECT);
  const body = await replayBody(page, id);
  const frames = body
    .split("\n\n")
    .filter((frame) => frame.trim() !== "")
    .map((frame) => `${frame}\n\n`);
  expect(frames.length).toBeGreaterThan(STEP_COUNT);

  let released = 0;
  const server: Server = createServer((request, response) => {
    response.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      "access-control-allow-origin": "*",
    });
    let at = 0;
    const tick = setInterval(() => {
      if (at >= frames.length) {
        clearInterval(tick);
        response.end();
        return;
      }
      response.write(frames[at]);
      at += 1;
      released = at;
    }, FRAME_GAP_MS);
    request.on("close", () => {
      clearInterval(tick);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;

  try {
    await page.route(EVENTS_ROUTE, async (route) => {
      await route.continue({
        url: `http://127.0.0.1:${String(port)}/events`,
      });
    });

    await page.goto(`/investigations/${id}`);

    // The seeded rows land on the run's own `INVESTIGATION_STARTED`, long
    // before any of them has finished — which is the state this test needs and
    // the real pipeline never holds for longer than a few milliseconds.
    await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
      timeout: 15_000,
    });
    const still = page.locator('[data-step="queued"], [data-step="running"]');
    expect(await still.count()).toBeGreaterThan(0);

    // **Stand on the row that will transition LAST**, so the reader is
    // standing there for seconds before it moves rather than racing the
    // stream to it. The first draft stood on *the first row still queued*,
    // read a moment earlier — and the row had already started by the time
    // focus landed, so `toHaveAttribute("data-step", "running")` was
    // satisfied on arrival and the whole test passed with the `key` fix
    // reverted. Proved by planting exactly that: see this task's record.
    //
    // **Read off the DOM rather than computed** (Task 8.6.1) — see
    // {@link lastStepKey}: `STEP_COUNT - 2` stood on the second-to-last row,
    // one short of what this comment claims, and an inserted tool would have
    // moved it onto a step that completes almost instantly.
    const key = await lastStepKey(page);
    await page.keyboard.press("Escape");
    await tabToTheFirstStep(page);
    await arrowDownTo(page, key);

    const before = await focusState(page);
    expect(before).toMatchObject({ tag: "LI", stepKey: key, isBody: false });
    const row = page.locator(`li[data-step-key="${key}"]`);
    // **Asserted AFTER focus is established, never before** — this is what
    // makes the two waits below real transitions rather than two reads of a
    // state the row was already in.
    await expect(row).toHaveAttribute("data-step", "queued");

    // --- the transition, with nothing touched -----------------------------
    await expect(row).toHaveAttribute("data-step", "running", {
      timeout: 15_000,
    });
    expect(await focusState(page)).toMatchObject({
      tag: "LI",
      stepKey: key,
      isBody: false,
    });

    await expect(row).toHaveAttribute(
      /* completed, or failed where a tool
      threw — the store this runs against decides which, and neither is a
      dropped focus */ "data-step",
      /completed|failed/u,
      { timeout: 15_000 },
    );
    expect(await focusState(page)).toMatchObject({
      tag: "LI",
      stepKey: key,
      isBody: false,
    });

    // The pacing really did pace: every frame was released one at a time
    // rather than the page having decoded a whole body in one microtask.
    expect(released).toBeGreaterThan(STEP_COUNT);

    await expectNothingFailedToRender(page);
  } finally {
    await new Promise<void>((resolve) => {
      server.close(() => {
        resolve();
      });
    });
  }
});

test("the security page's own checklist grows no stop and no chevron", async ({
  page,
}) => {
  // **The one regression two individually-correct tasks could produce together
  // without either seeing it** (Task 8.4.3's own brief). `timeline` and
  // `showEvidence` both default to `false` and `/securities/:symbol` passes
  // neither — so that surface must carry no row stop, no step key, and no
  // disclosure at all.
  await page.goto(`/securities/${SUBJECT}`);

  const region = page.getByRole("region", {
    name: "Abnormal-move indicators",
  });
  await expect(region).toBeVisible();
  await region.locator("[data-investigation-control]").click();

  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 15_000,
  });

  // No roving group: no key, no `tabindex` rendered at all (`undefined`, which
  // is what keeps this surface's markup unchanged to the attribute).
  expect(await page.locator("li[data-step-key]").count()).toBe(0);
  expect(await page.locator("li[tabindex]").count()).toBe(0);
  // And no disclosure, which is Story 8.2's own scoping rather than this
  // story's: evidence belongs to the surface whose whole subject is one run.
  expect(
    await page.locator('button[data-step-evidence="toggle"]').count(),
  ).toBe(0);
  // The keyboard hint names keys that do not exist here, so it must not be
  // drawn — a claim about a mechanism is a claim either way.
  expect(await page.getByText(/Up and Down move between steps/u).count()).toBe(
    0,
  );

  await expectNothingFailedToRender(page);
});
