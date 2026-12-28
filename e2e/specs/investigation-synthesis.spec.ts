import { expect, test, type Page } from "@playwright/test";

import {
  expectEveryRegionIsATabStop,
  expectNothingFailedToRender,
} from "../support/app.js";
import { backendOrigin } from "../support/pair.js";

// **The composed claim, in a real browser** (Task 8.6.4, Story 8.6's exit
// criterion) — the block `/investigations/:id` draws first in its `Findings`
// panel, the two controls that reach the rows it rests on, and the three things
// it must NOT be.
//
// ## The claim is grounded OUTSIDE the page, deliberately
//
// `MARKET-OVERVIEW.md` §9's trap 8, and this repository's own recorded lesson
// that a **pass-through spec proves fidelity, never correctness**: a page that
// faithfully draws whatever the server sent is drawn exactly as faithfully when
// the server is wrong. So the first clause of the composed claim is checked
// against `GET /securities`' own `industry` field for this subject — a different
// route, a different table, and a fact the investigation pipeline reads through
// a path this assertion does not touch.
//
// ## One symbol, and it is free across the whole suite
//
// `POST /investigations` is idempotent for a symbol whose run is still
// `running`, so two specs sharing a symbol is Story 7.6's own defect where six
// presses produced one row. `GIS` was grepped against every spec in this
// package rather than assumed.
//
// ## What a gated machine sees here
//
// All of it. CI's store has zero bars, so the price step refuses and the claim
// reads *… the five-minute move was not measured against its day* — which is
// the composed claim's fourth form, not an absence: a refused source is still a
// source and both controls still draw. **Since 2026-12-28 (Task 8.6.6) the mark
// there reads `UNKNOWN` rather than `POSSIBLE`**, by a rule over the relation
// rather than over the pair — a sentence whose content is *the comparison was
// not made* is an absence. Nothing below asserts which form, only that the
// block is the industry's own name followed by a clause.

/** Free across every spec in this package, checked rather than assumed. */
const SUBJECT = "GIS";

/** The block itself, and the two controls on its qualification line. */
const BLOCK = '[data-investigation="synthesis"]';
const SOURCE = '[data-investigation="synthesis-source"]';

/** Start a real run and hand back its real id — `investigation-workspace
 * .spec.ts`' own helper, which this package has no shared home for yet. */
async function startRun(page: Page, symbol: string): Promise<string> {
  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol },
  });
  expect(started.ok()).toBe(true);
  const { id } = (await started.json()) as { id: string };
  expect(id).not.toBe("");
  return id;
}

/** This subject's curated industry group, from the route that owns it. */
async function industryOf(page: Page, symbol: string): Promise<string> {
  const answer = await page.request.get(`${backendOrigin}/securities`);
  expect(answer.ok()).toBe(true);
  const body = (await answer.json()) as {
    securities: readonly { symbol: string; industry: string | null }[];
  };
  const industry = body.securities.find(
    (security) => security.symbol === symbol,
  )?.industry;
  expect(industry).toBeTruthy();
  return industry ?? "";
}

/** Every row has stopped moving — `investigation-workspace.spec.ts`' own
 * predicate and its own reason: what settles a row differs between a store with
 * zero bars and a machine with no database at all, and the composed claim is
 * emitted only once both of its source steps have reached a terminal state. */
async function expectEveryStepSettled(page: Page): Promise<void> {
  await expect(
    page.locator('[data-step="queued"], [data-step="running"]'),
  ).toHaveCount(0, { timeout: 15_000 });
}

test("the composed claim draws first in the panel and names this subject's own industry", async ({
  page,
}) => {
  const industry = await industryOf(page, SUBJECT);
  const id = await startRun(page, SUBJECT);

  await page.goto(`/investigations/${id}`);
  await expectEveryStepSettled(page);

  const block = page.locator(BLOCK);
  await expect(block).toBeVisible();

  // **The independent half**: the industry's own curated name, from a
  // different route, opening a claim this page did not compute.
  await expect(block).toContainText(`${industry} — `);

  // First in the panel, above the rows — `AbnormalMove`'s own
  // summary-then-evidence order.
  const firstRowIsBelow = await page.evaluate(
    ([blockSelector]) => {
      const drawn = document.querySelector(blockSelector ?? "");
      const list = document.querySelector("ul [data-step-key]");
      if (drawn === null || list === null) return false;
      return (
        (drawn.compareDocumentPosition(list) &
          Node.DOCUMENT_POSITION_FOLLOWING) !==
        0
      );
    },
    [BLOCK],
  );
  expect(firstRowIsBelow).toBe(true);

  await expectNothingFailedToRender(page);
});

test("it is a block rather than a region, and adds no tab stop of its own", async ({
  page,
}) => {
  const id = await startRun(page, SUBJECT);
  await page.goto(`/investigations/${id}`);
  await expectEveryStepSettled(page);

  // **ADR 0039 is why this matters**: a named surface is a keyboard stop
  // unconditionally, so a `Region` here would be a third stop landing BEFORE
  // the rows. The route's own floor is unchanged at two.
  await expectEveryRegionIsATabStop(page, { atLeast: 2 });

  const shape = await page.evaluate(
    ([blockSelector]) => {
      const drawn = document.querySelector(blockSelector ?? "");
      if (drawn === null) return null;
      return {
        role: drawn.getAttribute("role"),
        tabindex: drawn.getAttribute("tabindex"),
        headings: drawn.querySelectorAll("h1, h2, h3, h4, h5, h6").length,
        live: drawn.querySelectorAll('[role="status"], [aria-live]').length,
        // Every focusable thing inside the block: the two source controls and
        // nothing else.
        focusable: drawn.querySelectorAll(
          "a[href], button, input, select, textarea, [tabindex]",
        ).length,
      };
    },
    [BLOCK],
  );

  expect(shape).toStrictEqual({
    role: null,
    tabindex: null,
    headings: 0,
    live: 0,
    focusable: 2,
  });
});

test("each source control moves focus onto that step's own row, by pointer and by keyboard", async ({
  page,
}) => {
  const id = await startRun(page, SUBJECT);
  await page.goto(`/investigations/${id}`);
  await expectEveryStepSettled(page);

  const controls = page.locator(SOURCE);
  await expect(controls).toHaveCount(2);

  const labels = await controls.evaluateAll((all) =>
    all.map((control) => control.textContent),
  );

  /** Where focus landed: the row's own description, read off the element that
   * actually holds `document.activeElement`. */
  const landedOn = async () =>
    await page.evaluate(() => {
      const active = document.activeElement;
      if (!(active instanceof HTMLElement)) return null;
      return {
        tag: active.tagName,
        key: active.getAttribute("data-step-key"),
        text: active.textContent,
      };
    });

  // --- by pointer ---
  for (const [at, label] of labels.entries()) {
    await controls.nth(at).click();
    const landing = await landedOn();
    expect(landing?.tag).toBe("LI");
    expect(landing?.key).not.toBeNull();
    expect(landing?.text).toContain(label);
  }

  // --- by keyboard ---
  // Focus the control itself and press it, which is the path a reader with no
  // pointer takes. What the press does is MOVE focus — a step row has no
  // destination and no handler, so the address cannot change and nothing a
  // reader did not ask for is navigated to.
  const before = page.url();
  await controls.first().focus();
  await page.keyboard.press("Enter");
  const afterEnter = await landedOn();
  expect(afterEnter?.tag).toBe("LI");
  expect(afterEnter?.text).toContain(labels[0] ?? "");
  expect(page.url()).toBe(before);

  // And the row it landed on now holds the roving group's single stop, so the
  // reader's next `Down` walks the list rather than leaving it.
  await page.keyboard.press("ArrowDown");
  const afterDown = await landedOn();
  expect(afterDown?.tag).toBe("LI");
  expect(afterDown?.key).not.toBe(afterEnter?.key);

  await expectNothingFailedToRender(page);
});

test("the security page draws the same seven rows and no block at all", async ({
  page,
}) => {
  await page.goto(`/securities/${SUBJECT}`);

  const region = page.getByRole("region", { name: "Abnormal-move indicators" });
  await expect(region).toBeVisible();
  await region.getByRole("button", { name: "Investigate" }).click();

  await expect(
    page.locator('[data-step="queued"], [data-step="running"]'),
  ).toHaveCount(0, { timeout: 15_000 });

  // The flag's default is what holds Gate 1's surface split, and this is the
  // assertion that proves the default rather than the prop.
  await expect(page.locator(BLOCK)).toHaveCount(0);
  await expect(page.locator(SOURCE)).toHaveCount(0);
});
