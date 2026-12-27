import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

import { expectNothingFailedToRender } from "../support/app.js";
import {
  INVESTIGATIONS_LIST_ROUTE_PATTERN,
  backendOrigin,
} from "../support/pair.js";

// **`/`'s `Current investigations` region staying true after mount** (Task
// 7.6.2) — Story 7.6's acceptance criterion 8, in the one direction Gate 1 left
// standing: a run reaching a terminal state is reflected here **without a
// reload**.
//
// `overview-investigation-highlight.spec.ts`' own pattern — a real `POST
// /investigations` through `page.request` against the real backend, with `/`
// already open — and the reason that pattern exists transfers verbatim: the
// press itself happens on a security page two routes away, and driving the
// backend directly is what makes a browser-level spec able to address a run at
// all.
//
// ## Why a gated machine can run this
//
// Most of Epic 7 is unreachable on CI — 516 securities, zero bars, no
// provider, so five of the pipeline's seven steps refuse for ever. None of that
// matters here: a **refusal is an outcome**, the run completes, and
// `GET /investigations` reports a status rather than a figure. This region is
// the first surface in this epic whose whole subject is reachable on a store
// with no bars in it.
//
// ## What is REAL in each test, and what is furnished
//
// The second test furnishes the list body, and the reason is a measurement
// rather than a convenience: **no backend on any machine can hold a run
// `running` long enough for a browser to watch it**. Story 7.2 measured the
// whole six-step pipeline at **p50 32.0 ms** and Task 7.5.2 measured a cancel
// request answered at **28.3 ms** always landing during step 6, on 5 of 5
// symbols — which is why `Stop`'s own observability was verified at the unit
// level with a controllable fake rather than by adding a synthetic delay to
// production code. The same discipline applies here: the **transition** is
// produced through the shipped predicate, the shipped collapse and the real
// poll, and only the two bodies are furnished.
//
// The first test furnishes **nothing**. Every byte of it comes from the real
// backend; the only intervention is *when* the page's first answer is allowed
// to arrive, which is an ordinary slow first request.

const OVERVIEW = "/";

/**
 * **A symbol no other spec investigates**, reserved here (Task 7.6.2's own
 * instruction).
 *
 * `overview-investigation-highlight.spec.ts` runs `NVDA` and `AMD` and
 * `security-investigate.spec.ts` runs `NVDA`; this region's own list is
 * cross-security, so a shared symbol would make one spec's rows another's
 * flake. `COST` is tracked (`apps/backend/src/universe.ts`) and appears in no
 * other spec in this suite.
 */
const SUBJECT = "COST";

const region = (page: Page) =>
  page.getByRole("region", { name: "Current investigations" });

/** The region's own list, by the accessible name the component gives it. */
const list = (page: Page) =>
  page.getByRole("list", { name: "Current investigations" });

async function open(page: Page): Promise<void> {
  await page.goto(OVERVIEW, { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("region", { name: "Market proxies" }),
  ).toBeVisible();
}

/** One row of `GET /investigations`' own wire shape. */
const row = (status: string, id = "inv-held-open") => ({
  id,
  subjectSymbols: [SUBJECT],
  status,
  createdAt: "2026-12-02T14:40:00.000Z",
});

test("a run started while / is open reaches the region with no navigation", async ({
  page,
}) => {
  test.slow();

  // **The page's first list request, held open** — released only once the run
  // exists, so what lands is an answer that genuinely includes it. Nothing is
  // fulfilled: the request continues to the real backend when it is let go.
  let held = 0;
  let release: (() => void) | undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(INVESTIGATIONS_LIST_ROUTE_PATTERN, async (route: Route) => {
    // **The method check this pattern cannot make** — the `POST` below crosses
    // the same path and must reach the backend untouched.
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    held += 1;
    // **The hold is bounded by `API_TIMEOUT_MS`, not by this test's
    // patience**: `apiRequest` abandons a request after five seconds and the
    // region would then draw its failure state. Everything between the hold
    // and the release below is one page load and one `POST`, measured well
    // inside that — but it is the reason nothing else is done in between.
    await released;
    await route.continue();
  });

  await open(page);

  // **Channel: the hold.** Without it, a region that drew the row because the
  // page happened to re-mount reads exactly like one that waited.
  await expect.poll(() => held, { timeout: 10_000 }).toBeGreaterThan(0);
  // And the region is in its reservation while the request is outstanding: no
  // row, so the assertion below cannot be satisfied by something already drawn.
  await expect(region(page).getByRole("link", { name: SUBJECT })).toHaveCount(
    0,
  );

  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol: SUBJECT },
  });
  expect(started.ok()).toBe(true);
  const run = (await started.json()) as { id: string; status: string };
  // The 201 is answered from the orchestrator's own synchronous prefix, so the
  // run is recorded before this returns — which is what makes the release
  // below deterministic rather than a race with the pipeline.
  expect(run.status).toBe("running");

  release?.();

  // **The row, with no navigation of any kind.** `page.goto` ran once, before
  // the investigation existed.
  //
  // **At least one rather than exactly one, and the count is deliberately not
  // the claim**: Story 7.6's Gate 1 settled that two investigations of one
  // security both show, keyed on their own ids and never deduplicated by
  // ticker — so a second execution of this spec against a backend that has not
  // restarted draws two `COST` rows, which is the product working. The
  // ground-truth assertion is the one below.
  await expect(
    region(page).getByRole("link", { name: SUBJECT }),
  ).not.toHaveCount(0, { timeout: 20_000 });
  await expect(list(page)).toContainText(SUBJECT);
  expect(page.url().endsWith("/")).toBe(true);

  // **Grounded OUTSIDE the page**, which is this suite's own lesson about
  // pass-through specs: the page agreeing with the frame it was handed proves
  // fidelity and never correctness, so the question *is THIS run in the answer
  // the route gives* is asked of the backend independently. `run.id` reaches no
  // screen in this product, deliberately, so this is the only place a browser
  // can tell this run's row from an earlier one's.
  const answer = await page.request.get(`${backendOrigin}/investigations`);
  expect(answer.ok()).toBe(true);
  const { investigations } = (await answer.json()) as {
    investigations: readonly {
      id: string;
      subjectSymbols: readonly string[];
    }[];
  };
  expect(
    investigations.map((investigation) => investigation.id),
    "the run this test started is not in the five rows the route answers — " +
      "something started at least five newer investigations between the " +
      "release and this read, which is only reachable from another spec " +
      "running concurrently",
  ).toContain(run.id);
  // And the region drew that answer's tickers rather than some other list: one
  // link per row the route sent, in the route's own order.
  expect(
    (await region(page).getByRole("link").allInnerTexts()).map((text) =>
      text.trim(),
    ),
  ).toStrictEqual(
    investigations.map((investigation) => investigation.subjectSymbols[0]),
  );

  await expectNothingFailedToRender(page);
});

test("the poll carries a running row to its terminal state, and then stops", async ({
  page,
}) => {
  test.slow();

  // **Two furnished bodies and a counter** — see this file's header for why
  // the running half cannot be produced by any backend this product has. Both
  // go through the shipped predicate (`isInvestigationListResponse`, including
  // its order check) and the shipped collapse, so the transition is real.
  let served = 0;
  let status = "running";
  await page.route(INVESTIGATIONS_LIST_ROUTE_PATTERN, async (route: Route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    served += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ investigations: [row(status)], total: 1 }),
    });
  });

  await open(page);

  // The running row, drawn — the state AC 8 is about being *in* before it can
  // be about leaving.
  await expect(list(page)).toContainText("Running");
  await expect(list(page)).toContainText(SUBJECT);
  // **Counted rather than asserted equal to one**, which is a real finding
  // about this level rather than a loosened assertion: the pair `pnpm e2e`
  // drives is the DEVELOPMENT build, so `StrictMode`'s double-invoke makes the
  // mount cost **two** requests — the first aborted immediately and answered
  // `aborted`, which the hook drops by design. A gated run of a production
  // bundle would see one. Either way what this test is about is the growth
  // from here.
  const mounted = served;
  expect(mounted).toBeGreaterThan(0);

  status = "completed";

  // **The poll, observed as a change on screen rather than as a request
  // count**: nothing was pressed, nothing navigated, and the word moved.
  await expect(list(page)).toContainText("Completed", { timeout: 30_000 });
  await expect(list(page)).not.toContainText("Running");
  // Channel: the second answer was really served. A region that had never
  // asked again and a region whose `Running` word was simply never drawn read
  // the same at the end.
  expect(served).toBeGreaterThan(mounted);

  // **And then it stops**, which is the half of Gate 1's decision a count is
  // the only instrument for: an all-terminal list has nothing left to wait on.
  // Two whole intervals with no further request is the claim.
  const settled = served;
  await page.waitForTimeout(22_000);
  expect(served).toBe(settled);

  await expectNothingFailedToRender(page);
});
