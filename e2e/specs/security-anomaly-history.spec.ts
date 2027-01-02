import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  expectEveryRegionIsATabStop,
  expectNothingFailedToRender,
} from "../support/app.js";
import {
  ANOMALY_HISTORY_ROUTE_PATTERN,
  backendOrigin,
} from "../support/pair.js";

// **`Anomaly history` — the security page's last placeholder region, and the
// claims about it that only a browser can make** (Task 8.7.5).
//
// ## What this file asserts, and what it deliberately does not
//
// The region's own subject matter is **unreachable on every gated machine**.
// CI's store and `marketpulse_bare` hold 516 securities, zero bars and no
// composite generation, so `GET /market-data/anomaly-history` answers an empty
// `sessions` with no `policy` there, for ever, and the only drawing a gated run
// will ever see is the printed empty instrument. That is the state asserted
// unconditionally below; everything that needs a drawn column skips on a store
// that holds none, and says which store it means.
//
// So the unconditional claims are **structure and geometry**:
//
// - the region is named and is a tab stop, and **filling it changed the
//   route's tab count by zero** — measured by difference against the commit
//   before it filled (Task 8.7.5's record: 562 tabbable elements and a
//   558-stop walk, identical either side), and held here by the clause that
//   makes it true, which is that the region contributes exactly one stop and
//   nothing inside it is focusable at all;
// - nothing in it is an anchor — this product has no per-session route, so a
//   held row is not an invisible link. `visibility: hidden` and `aria-hidden`
//   do nothing whatever to an `href`, and Epic 4 needed two sites to fix that;
// - **no empty list is offered to a listener** in any state where no row is
//   reachable (Task 8.7.6) — read from Chromium's own accessibility tree
//   rather than from the markup, which is the only level in this repository
//   that has one;
// - it is **one height in every state** at every width, including the two
//   height pairs this screen is known to be sensitive at;
// - a focused region clears both sticky edges at 390×780, which
//   `scroll-padding` cannot guarantee — it does not help a target taller than
//   the viewport, because the browser will not scroll something it already
//   considers in view, and Task 7.1.4 hit exactly that on the region directly
//   above this one.
//
// ## A pass-through proves fidelity and never correctness
//
// The drawn-record test below compares the page against the route body it
// reads itself, which is **fidelity**: a producer broken into inventing a
// figure is drawn exactly as faithfully as a correct one, and every such
// assertion stays green (Task 4.3.8, proved again by Task 5.2.4 against a
// deleted refusal). The grounding that is available for this region is **the
// store queried outside the query builder**, which needs SQL and therefore
// lives in `security-anomaly-history.database.test.ts`' own
// raw-SQL-recompute case. Neither arm says anything whatever about whether a
// score is **right**: no row of this record has ever been checked against
// anything outside this product.

const EXPLORER = "/securities/NVDA";

/** A landmark — one of the fifteen, scored in no pass and never will be. */
const LANDMARK = "/securities/SPY";

const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 900 },
  { width: 768, height: 800 },
  { width: 390, height: 780 },
] as const;

/** The two height pairs `/securities/:symbol` and `/` are sensitive at. */
const HEIGHT_PAIRS = [
  { width: 1440, height: 680 },
  { width: 1440, height: 500 },
] as const;

const region = (page: Page): Locator =>
  page.getByRole("region", { name: "Anomaly history" });

const heightOf = (locator: Locator): Promise<number> =>
  locator.evaluate((element) =>
    Math.round(element.getBoundingClientRect().height),
  );

interface WireSession {
  readonly observedAt: string;
  readonly score?: number;
  readonly band?: string;
}

interface WireHistory {
  readonly symbol: string;
  readonly sessions: readonly WireSession[];
  readonly disagreed: number;
  readonly sessionCap: number;
}

/**
 * The route's own answer, read by the spec rather than furnished to it.
 *
 * Used for two different jobs and only one of them is an assertion: to decide
 * whether this store holds a record at all (the skip), and to compare the drawn
 * counts against the wire (fidelity — see the header).
 */
async function history(page: Page, symbol: string): Promise<WireHistory> {
  const response = await page.request.get(
    `${backendOrigin}/market-data/anomaly-history?symbol=${symbol}`,
  );
  expect(response.ok()).toBe(true);
  return (await response.json()) as WireHistory;
}

const scoredCount = (body: WireHistory): number =>
  body.sessions.filter((session) => session.score !== undefined).length;

test.use({ viewport: { width: 1440, height: 900 } });

test("the region is a tab stop and holds none of its own", async ({ page }) => {
  await page.goto(EXPLORER);
  await expect(region(page)).toBeVisible();

  // ADR 0039, inherited rather than decided: a tab stop must not appear and
  // disappear under a reader. Asserted over every region on the route, because
  // the defect this replaces is a stop that exists in one state and not
  // another.
  await expectEveryRegionIsATabStop(page, { atLeast: 8 });

  // **The clause that makes "the tab count changed by zero" true**, rather than
  // the count itself, which is a fact about this store's row population. The
  // region was a tab stop while it held a placeholder and is one now; it
  // changed the route's sequence by nothing because nothing inside it is
  // reachable. Gate 1: the rows are not focusable and not anchors.
  const inside = await region(page).evaluate((section) => {
    const focusable = [
      ...section.querySelectorAll(
        "a[href], button, input, select, textarea, [tabindex]",
      ),
    ].filter((element) => element !== section);
    return {
      focusable: focusable.length,
      anchors: section.querySelectorAll("a").length,
      // `tabIndex`, never the attribute: absent and `-1` are two spellings of
      // *not a stop*.
      sectionTabIndex: (section as HTMLElement).tabIndex,
    };
  });

  expect(inside).toEqual({ focusable: 0, anchors: 0, sectionTabIndex: 0 });

  await expectNothingFailedToRender(page);
});

/**
 * The three states this store can reach on a real route, named where they are
 * read rather than at three call sites.
 *
 * - a drawn record, or the honest empty instrument where the store holds none;
 * - **the landmark** — out of population rather than refused, four held rows
 *   and its own sentence, and a real state on every store including a gated
 *   one;
 * - **a symbol this product does not track**, where the request fails and the
 *   region draws its held geometry with the shared sentence over it.
 */
const ROUTES = [EXPLORER, LANDMARK, "/securities/ZZZZ"] as const;

test("it is one height in every state this store can reach, at six viewport pairs", async ({
  page,
}) => {
  const heights: Record<string, number[]> = {};

  // **Three navigations, not eighteen — and the restructuring was PROVED
  // rather than assumed** (2027-01-02, after CI timed this test out).
  //
  // The first shape loaded a fresh document for every route at every viewport:
  // 6 × 3 `page.goto`, which fits a four-worker laptop inside Playwright's
  // 30 s and does not fit `ubuntu-latest`, where this job gets **two**. It
  // failed as `Test timeout of 30000ms exceeded` on a `page.goto` — a timeout
  // rather than a failed assertion, which is the shape that reads as a flake
  // and is not one.
  //
  // **The risk in resizing instead is real and specific to this route.**
  // `AppHeader` and `AppFooter` each MEASURE THEMSELVES and publish
  // `--sticky-chrome-height` / `--sticky-footer-height`, so a value captured
  // on mount could in principle go stale across a resize and give a height
  // that a fresh load would not — which would make this test quietly measure
  // something the product never does.
  //
  // Measured before this was written, both shapes in one run against the same
  // pair: **6 of 6 keys agree, on every figure, including both published
  // sticky heights** — which move correctly under resize (`chrome` 57 → 94 and
  // `footer` 33 → 53 → 73 as the viewport narrows). Load history does not
  // matter either: the navigated arm reached 390 with no prior layout and read
  // the same numbers as the resized arm that arrived there from 1440. The
  // laptop cost fell 8,685 ms → 3,338 ms for the identical readings.
  //
  // **And `networkidle` is gone from this file.** It is the slowest wait
  // available, and the region's own visibility assertion already gates on the
  // thing being measured.
  for (const route of ROUTES) {
    await page.setViewportSize(WIDTHS[0]);
    await page.goto(route);
    await expect(region(page)).toBeVisible();

    for (const viewport of [...WIDTHS, ...HEIGHT_PAIRS]) {
      await page.setViewportSize(viewport);
      await expect(region(page)).toBeVisible();

      const key = `${String(viewport.width)}x${String(viewport.height)}`;
      (heights[key] ??= []).push(await heightOf(region(page)));
    }
  }

  // **The assertion this spec exists for**, and the one nothing below
  // `pnpm e2e` can make: jsdom applies no stylesheet and computes no layout,
  // so every band-by-band reservation in this region renders identically to a
  // broken one in all 2,579 unit tests. The region sits at the foot of a
  // column of three — a region that grows when an answer arrives steps the
  // whole lower page, which `Movers` paid 81 px for once already.
  for (const [key, readings] of Object.entries(heights)) {
    // Anchored on the count first, because the restructuring made the
    // readings accumulate rather than be taken three at a time: a key holding
    // one reading would satisfy *every height here is the same height*
    // vacuously, and a dropped route is exactly the way this loop could come
    // to hold one.
    expect({ key, of: readings.length }).toEqual({ key, of: ROUTES.length });
    expect({ key, readings }).toEqual({
      key,
      readings: readings.map(() => readings[0]),
    });
  }

  // Printed rather than only asserted: the figure at a width is the record, and
  // **one height at a width is the claim — never one height across widths**,
  // because at 390 the cells stack and the region is legitimately different.
  console.log(`heights=${JSON.stringify(heights)}`);

  await expectNothingFailedToRender(page);
});

test("a focused region clears both sticky edges at 390x780", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(EXPLORER);
  await expect(region(page)).toBeVisible();

  await region(page).focus();

  // **Measured, never reasoned about.** `scroll-padding-top`/`-bottom` read the
  // two published sticky heights, and they do not help a target taller than the
  // viewport — the browser does not scroll something it already considers in
  // view. At 390 the status bar wraps to four lines and grows further when the
  // feed stops, so the budget between the two edges is at its narrowest here
  // and on a development machine it is at its widest.
  const clearance = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const px = (name: string): number =>
      Number.parseFloat(root.getPropertyValue(name)) || 0;
    const focused = document.activeElement as HTMLElement | null;
    const box = focused?.getBoundingClientRect();
    return {
      top: Math.round(box?.top ?? 0),
      bottom: Math.round(box?.bottom ?? 0),
      height: Math.round(box?.height ?? 0),
      chrome: px("--sticky-chrome-height"),
      footer: px("--sticky-footer-height"),
      viewport: window.innerHeight,
      name: focused?.getAttribute("aria-labelledby") ?? "",
    };
  });

  console.log(`clearance@390=${JSON.stringify(clearance)}`);

  // The region has to fit between the two edges at all, or no amount of
  // scroll padding can place it clear of them.
  expect(clearance.height).toBeLessThan(
    clearance.viewport - clearance.chrome - clearance.footer,
  );
  // And having been focused, it is clear of both.
  expect(clearance.top).toBeGreaterThanOrEqual(Math.floor(clearance.chrome));
  expect(clearance.bottom).toBeLessThanOrEqual(
    Math.ceil(clearance.viewport - clearance.footer),
  );

  await expectNothingFailedToRender(page);
});

test("the empty instrument is drawn rather than a blank box", async ({
  page,
}) => {
  // **The only state a gated machine will ever draw**, and therefore the one
  // state in this file that is asserted on CI rather than skipped there. The
  // request is failed at the network so the state is produced identically on
  // every store — a developer's populated one included — rather than being
  // whichever state the store happens to hold.
  await page.route(ANOMALY_HISTORY_ROUTE_PATTERN, (route) => route.abort());
  await page.goto(EXPLORER);

  const panel = region(page);
  await expect(panel).toBeVisible();

  // The printed scale renders for real — the Product Owner's call on
  // 2026-12-30, against `RelativePerformance`'s hidden geometry one region up,
  // because a blank box reads as a region nobody finished. Two labels and
  // deliberately not three: the `0` was dropped, 3 px of box overlap measured.
  await expect(panel.getByText("100", { exact: true })).toBeVisible();
  await expect(panel.getByText("32", { exact: true })).toBeVisible();
  await expect(panel.getByText("0", { exact: true })).toHaveCount(0);

  // And the region's naming mitigation, which the Product Owner made binding:
  // `history` already carries three reader-facing senses on this screen, so no
  // **sentence** this region draws may contain the word. `pnpm invariants`
  // holds it over the source; this is the rendered half.
  //
  // **Scoped to the prose and not to the region**, which the first draft got
  // wrong and the run caught: the region's own heading *is* `Anomaly history`
  // and it sits inside the `<section>` the role locator resolves to, so a
  // region-wide negative can never pass — the mitigation was always about what
  // the region **says**, never about the name the Product Owner deliberately
  // kept. A negative assertion that cannot pass is the mirror of one that
  // cannot fail, and this suite has shipped the second kind once already.
  //
  // And it waits for the sentence rather than reading straight away —
  // `useWaited`'s 2,000 ms floor means the region is drawn and deliberately
  // silent before it elapses, which is honest (*we are still asking*) and
  // which the first run of this read caught by returning two empty strings.
  await expect(panel.getByText("No scored sessions to show.")).toBeVisible({
    timeout: 10_000,
  });

  const sentences = await panel
    .locator("p")
    .evaluateAll((elements) =>
      elements.map((element) => element.textContent.trim()),
    );
  console.log(`sentences=${JSON.stringify(sentences)}`);
  expect(sentences.filter((text) => /\bhistory\b/iu.test(text))).toEqual([]);
  // Anchored against vacuity: the sentence it is scoped over is actually drawn.
  expect(sentences.join(" ")).toContain("No scored sessions to show.");

  await expectNothingFailedToRender(page);
});

/**
 * **Task 8.7.6 — what a listener is offered where no row is reachable, read
 * from the accessibility tree rather than from the markup.**
 *
 * The four held rows are `aria-hidden` (they are spacing, not content) and the
 * `<ul>` announced anyway, so a landmark handed a listener `list, 0 items`
 * between two sentences saying there is nothing. Proved here by
 * `Locator.ariaSnapshot()` and by a role query, which is the only level in this
 * repository that resolves a real accessibility tree — jsdom's is Testing
 * Library's approximation and Chromium's is Chromium's.
 *
 * **The three states are chosen so that every one of them holds on every
 * store**, which matters most for the third: CI and `marketpulse_bare` draw the
 * empty instrument for ever, so that is the arm with the longest life and the
 * only one a gated machine ever exercises. The landmark and the untracked
 * symbol are all-held whatever this store holds — a landmark has no row by
 * `0017` §7 and a failed request has no record — so none of the three needs a
 * skip.
 *
 * The positive control is its own test below: a store with a real record must
 * still be OFFERED the list, or *the list never announces* would satisfy this
 * one just as well.
 */
test("no empty list is offered in any state where no row is reachable", async ({
  page,
}) => {
  const states = [
    { what: "a landmark", route: LANDMARK, abort: false },
    { what: "an untracked symbol", route: "/securities/ZZZZ", abort: false },
    // The permanently-empty state, produced at the network so that it is the
    // same state on every store rather than whichever one this store holds.
    { what: "the empty instrument", route: EXPLORER, abort: true },
  ] as const;

  for (const state of states) {
    if (state.abort) {
      await page.route(ANOMALY_HISTORY_ROUTE_PATTERN, (route) => route.abort());
    } else {
      await page.unroute(ANOMALY_HISTORY_ROUTE_PATTERN);
    }

    await page.goto(state.route);
    const panel = region(page);
    await expect(panel).toBeVisible();

    // **Wait for the region to have SETTLED, not merely to be drawn**, or the
    // assertion below passes vacuously off the loading frame — where every row
    // is held too, for a reason that is not the one being proved. A sentence
    // is the marker, because every settled state here has one and no
    // unsettled state does: the held geometry draws `100`, `32` and four
    // non-breaking spaces and nothing with a full stop in it. `useWaited`'s
    // 2,000 ms floor is why the timeout is generous — the region is drawn and
    // deliberately silent before it elapses, which is honest, and which Task
    // 8.7.5's own first run of a sibling read discovered by getting `["", ""]`.
    await expect(panel).toContainText(/\./u, { timeout: 10_000 });

    // **The assertion, through the tree rather than the DOM.** Chromium's own
    // accessibility tree is what a reader's software walks; `aria-hidden` on
    // the `<ul>` takes the list and its four items out of it together.
    await expect(panel.getByRole("list")).toHaveCount(0);
    await expect(panel.getByRole("listitem")).toHaveCount(0);

    // **And the room the rows hold is still held**, which is the half that
    // would break if the repair were *do not render the list*. `Movers` paid
    // 81 px once for a region that shrank when its content did.
    await expect(panel.locator("ul > li")).toHaveCount(4);

    // Printed verbatim, because the gap this closes is written from what a
    // listener is handed rather than from the markup, and `list, 0 items` is
    // the string the record needs to show is gone.
    console.log(
      `aria[${state.what}]=${JSON.stringify(await panel.ariaSnapshot())}`,
    );
  }

  await page.unroute(ANOMALY_HISTORY_ROUTE_PATTERN);
  await expectNothingFailedToRender(page);
});

test("a store with a real record is still offered the list", async ({
  page,
}) => {
  // **The positive control for the test above**, and it is a separate test
  // rather than a clause because it is the one arm that needs a store: without
  // it, hiding the list unconditionally would pass everything above. A mixed
  // list — some scored rows, some held — keeps announcing, with only the held
  // rows out of the tree.
  const body = await history(page, "NVDA");

  test.skip(
    scoredCount(body) === 0,
    "this store holds no scored session for NVDA — CI's and `marketpulse_bare`'s permanent state",
  );

  await page.goto(EXPLORER);
  const panel = region(page);
  await expect(panel).toBeVisible();

  await expect(panel.getByRole("list")).toHaveCount(1);
  // Four `<li>` in the markup, and in the tree only the ones carrying a
  // session — bounded both ways, since the arity is four.
  await expect(panel.locator("ul > li")).toHaveCount(4);
  const reachable = Math.min(scoredCount(body), 4);
  await expect(panel.getByRole("listitem")).toHaveCount(reachable);

  console.log(
    `aria[a drawn record]=${JSON.stringify(await panel.ariaSnapshot())}`,
  );

  await expectNothingFailedToRender(page);
});

test("the drawn record agrees with the wire — fidelity, not correctness", async ({
  page,
}) => {
  const body = await history(page, "NVDA");

  test.skip(
    scoredCount(body) === 0,
    "this store holds no scored session for NVDA — CI's and `marketpulse_bare`'s permanent state",
  );

  await page.goto(EXPLORER);
  const panel = region(page);
  await expect(panel).toBeVisible();

  const depth = body.sessions.length;
  const scored = scoredCount(body);

  // Band 1's two counts, stated separately and never subtracted.
  await expect(panel).toContainText(
    `Our nightly pass covers ${String(depth)} session`,
  );
  await expect(panel).toContainText(`NVDA has a score in ${String(scored)}`);

  // The cut, in `Region`'s own `meta` slot — `Newest 4` rather than `Top 4`,
  // because this list is ordered by time and ranks nothing.
  await expect(page.getByText(/^Newest \d+$/u)).toBeVisible();

  // Exactly four named rows in every state, short lists padded with held ones.
  await expect(panel.locator("ul > li")).toHaveCount(4);

  // **This is the clause the header calls fidelity.** The newest drawn row
  // carries the newest scored session's own figures. It says nothing about
  // whether those figures are right, and deliberately makes **no** comparison
  // against `Abnormal-move indicators`' score ~400 px up: that is computed on
  // read at an intraday instant and this is a session's close, so the two are
  // different quantities and an assertion between them would be flaky and
  // wrong.
  const newest = body.sessions.find((session) => session.score !== undefined);
  expect(newest).toBeDefined();
  await expect(panel).toContainText(String(newest?.score));
  await expect(panel).toContainText(String(newest?.band));

  await expectNothingFailedToRender(page);
});

test("a landmark says it is out of population, never that it was refused", async ({
  page,
}) => {
  const body = await history(page, "SPY");

  test.skip(
    body.sessions.length === 0,
    "this store has run no pass at all, so there is nothing for a landmark to be out of the population of",
  );

  await page.goto(LANDMARK);
  const panel = region(page);
  await expect(panel).toBeVisible();

  // `0017` §7 scores the 501 equities alone, so the fifteen landmarks have no
  // row and never will. `refused` is the wrong reader word twice over — it is
  // already spent as a per-factor word with eleven payloads and a database
  // state, and it implies a judgement about the security where the fact is that
  // the factors had nothing to work with.
  await expect(panel).toContainText("Not scored");
  await expect(panel).toContainText("SPY has a score in none of them");
  await expect(panel).not.toContainText(/refus/iu);

  // The cut falls silent where no row is drawn, rather than promising four.
  await expect(page.getByText(/^Newest \d+$/u)).toHaveCount(0);

  await expectNothingFailedToRender(page);
});
