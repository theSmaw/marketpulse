import { expect, test, type Page } from "@playwright/test";

import {
  expectEveryRegionIsATabStop,
  expectNothingFailedToRender,
} from "../support/app.js";
import { backendOrigin } from "../support/pair.js";

// **`/investigations/:id` in a real browser** (Task 8.1.4) — the proof the three
// tasks before it owe, because a collection of component tests is not the same
// claim as the route, the link and the layout working together.
//
// ## Every run here is REAL, and addressed by the id its own `POST` returned
//
// `page.request.post('<backend>/investigations', { data: { symbol } })`, reading
// `id` off the response body — `overview-investigation-highlight.spec.ts`' own
// established pattern, and the only way a browser-level spec can address the run
// it just started: **nothing on either screen draws the id**, deliberately. A
// spec that located "the latest investigation" instead would be reading rows
// other specs left in the one process-global, 200-entry store this suite shares.
//
// ## One symbol per test, and three of them are not the ones this task reserved
//
// `pnpm e2e` runs against one store and `POST /investigations` is **idempotent
// for a symbol whose run is still `running`** — so two specs sharing a symbol is
// Story 7.6's own defect, where six presses produced one row. Task 8.1.4's own
// brief reserved `TGT`, `LOW`, `ADBE`, `ORCL` and `KO` as "confirmed free", and
// **two of those five are not**: `overview-region-order.spec.ts`'s own `SEEDS`
// really does `POST` `TGT` and `LOW`. `MDLZ` and `KMB` replace them, grepped
// against the whole suite rather than assumed. `ADBE` and `KO` appear in other
// specs only inside **furnished** list bodies, never as a real press, so a real
// run on either cannot interact with anything.
//
// ## What a gated machine can and cannot see here
//
// All of it, which is unusual for this product: the workspace draws a **run**,
// and a run is a fact about this process rather than about the tape. CI's store
// has zero bars and no provider, so every tool refuses — but a refusal is an
// outcome with a duration and a claim, not a throw, so seven rows complete here
// exactly as they do on the deployment (`security-investigate.spec.ts`' own
// account). What no machine can check is whether the single-column page reads
// well, which is `pnpm probe`'s and a person's.

/** AC 1's journey — the only test here that presses anything. */
const PRESS_SUBJECT = "ADBE";
/** AC 2 and AC 3 — the replay, and the reload that must draw the same claims. */
const REPLAY_SUBJECT = "ORCL";
/** AC 7 — the ticker anchor's own destination. */
const TICKER_SUBJECT = "KO";
/** AC 8 — the tab-stop walk. */
const TAB_STOP_SUBJECT = "MDLZ";
/** The degraded arms: *attaching*, and a stream that ends with no terminal
 * event. */
const DEGRADED_SUBJECT = "KMB";

/** The pipeline's own seven steps — `INVESTIGATION_STEP_COUNT`, which this
 * package cannot import (the frontend's module graph is not in this program).
 * `security-investigate.spec.ts` names each sentence; what matters here is the
 * count. Six until Task 8.6.1 inserted the industry-breadth step. */
const STEP_COUNT = 7;

/**
 * **One clause of each attachment sentence**, never the whole paragraph.
 *
 * The one home for all three is `investigation-attachment.ts`, which this
 * package cannot import, so these are the smallest stable fragments that tell
 * the three causes apart — and they are chosen from the part of each sentence
 * that carries its *meaning* rather than its wording: a 404 is permanent, a 5xx
 * is brief.
 */
const NOT_HELD = /not holding an investigation with that id/u;
const SERVICE_AWAY = /could not open this investigation’s event stream/u;

/** The one sentence a dropped stream draws, from `use-investigation.ts`'
 * `CONNECTION_LOST_SENTENCE`. */
const CONNECTION_LOST = /Connection lost — investigation state unknown/u;

/**
 * **The SSE stream, and nothing else under this path.**
 *
 * A glob rather than a predicate, and the fence is the one `pair.ts` records for
 * `INVESTIGATIONS_LIST_ROUTE_PATTERN`: three different requests live under
 * `/investigations`, and a pattern with a trailing wildcard directly after it
 * would swallow the list and the press as well. This one has `/events` in the
 * middle, so it matches exactly one of the three — and it is local to this spec
 * rather than in `pair.ts` because only this spec intercepts it.
 */
const EVENTS_ROUTE = "**/investigations/*/events*";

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

/** This run's own event log, as the real backend serves it. The SSE route ends
 * its HTTP response at the terminal event, so one request returns the whole
 * body — `overview-investigation-highlight.spec.ts`' own technique. */
async function replayBody(page: Page, id: string): Promise<string> {
  const stream = await page.request.get(
    `${backendOrigin}/investigations/${id}/events?from=0`,
  );
  expect(stream.ok()).toBe(true);
  return await stream.text();
}

/** The findings surface — `Panel`'s own named `<section>`. */
function findings(page: Page) {
  return page.getByRole("region", { name: "Findings" });
}

/**
 * **Every row has stopped moving**, which is deliberately not *every row
 * completed*.
 *
 * Measured rather than assumed, and it is an environment difference this spec
 * must not be sensitive to: the correlation step (the seventh since Task
 * 8.6.1) is the only one that reads
 * `market_bars`, so on CI — a reachable store with zero bars — it **refuses**,
 * which is a `completed` row with a duration, while on a developer's machine
 * with no database reachable at all it **throws**, which is `STEP_FAILED` and a
 * `failed` row. Measured here on 2026-12-14: 5 completed and 1 failed with no
 * database, against `security-investigate.spec.ts`' 6 completed on CI.
 *
 * What AC 3 is about is the **identity** of what the replay rebuilds either side
 * of a reload, which is a property of the transport rather than of any tool's
 * answer — so what this waits for is the absence of a row still in flight.
 */
async function expectEveryStepSettled(page: Page): Promise<void> {
  await expect(
    page.locator('[data-step="queued"], [data-step="running"]'),
  ).toHaveCount(0, { timeout: 10_000 });
}

/** Every row's status and text, in order — the comparison AC 3 is about. */
async function claims(page: Page): Promise<readonly string[]> {
  return await page
    .locator("[data-step]")
    .evaluateAll((rows) =>
      rows.map(
        (row) => `${row.getAttribute("data-step") ?? "?"}|${row.textContent}`,
      ),
    );
}

// --- AC 1: press, follow the link, land on the right id ---

test("pressing Investigate and following the new link lands on that run's own workspace", async ({
  page,
}) => {
  await page.goto(`/securities/${PRESS_SUBJECT}`);

  const region = page.getByRole("region", { name: "Abnormal-move indicators" });
  await expect(region).toBeVisible();

  // **The id, captured off the real `POST`** — the assertion this test exists
  // for is that the link's `href` carries *this* run's id, and nothing on
  // either screen draws it.
  const posted = page.waitForResponse(
    (response) =>
      response.url().endsWith("/investigations") &&
      response.request().method() === "POST",
  );
  await region.locator("[data-investigation-control]").click();
  const { id } = (await (await posted).json()) as { id: string };

  // **Absent until the id exists, present for the rest of the run's life**
  // (Task 8.1.3) — so it is waited for rather than assumed, and no duration is
  // waited on first: the link is keyed on the id alone, never on a terminal
  // state.
  const open = region.locator('[data-investigation="open"]');
  await expect(open).toBeVisible({ timeout: 10_000 });
  await expect(open).toHaveAttribute("href", `/investigations/${id}`);

  await open.click();

  await expect(page).toHaveURL(new RegExp(`/investigations/${id}$`, "u"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Investigation",
  );
  // And the page it landed on is about the security the press was on, which is
  // the half an `href` assertion alone cannot prove: the anchor's ticker comes
  // off this run's own `INVESTIGATION_STARTED`, not off the address.
  await expect(
    findings(page).getByRole("link", { name: PRESS_SUBJECT }),
  ).toBeVisible({ timeout: 10_000 });

  await expectNothingFailedToRender(page);
});

// --- AC 2 and AC 3: the replay, and the reload ---

test("a finished run replays its seven claims, and a reload draws the identical ones", async ({
  page,
}) => {
  const id = await startRun(page, REPLAY_SUBJECT);
  // The run's own log, read directly: the request returning at all proves the
  // response was ended, which is what makes this a *finished* run rather than a
  // race with one still going.
  const body = await replayBody(page, id);
  expect(body).toContain("INVESTIGATION_STARTED");

  await page.goto(`/investigations/${id}`);

  // Every row the pipeline ran, rebuilt from events alone — this page never
  // pressed anything, so there is no optimistic seed behind these.
  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 10_000,
  });
  await expectEveryStepSettled(page);
  // A real claim on the first row — CI's zero-bar store refuses every tool and
  // a refusal still mints a finding, so there is a sentence here to lose.
  await expect(
    page.locator("[data-step]").first().locator("p").nth(2),
  ).not.toBeEmpty();
  // A replay of a run that finished before the page opened must never say the
  // connection was lost: `withConnectionLost` is a no-op once a terminal event
  // has been seen, and that is the one thing telling AC 5 from AC 3.
  await expect(page.getByText(CONNECTION_LOST)).toHaveCount(0);

  const before = await claims(page);
  expect(before).toHaveLength(STEP_COUNT);

  // **A fresh page load, not a re-render** — AC 3's *reloaded from a fresh page
  // load*, which is the whole claim the replay transport makes: there is no
  // `GET /investigations/:id`, so every one of these claims was rebuilt from
  // `?from=0` a second time.
  await page.reload();
  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 10_000,
  });
  await expectEveryStepSettled(page);

  expect(await claims(page)).toStrictEqual(before);

  await expectNothingFailedToRender(page);
});

// --- AC 4: the id this service does not hold, and the control that is absent ---

test("an id this service never held says so, carries a reference, and offers no retry", async ({
  page,
}) => {
  await page.goto("/investigations/no-such-run");

  await expect(page.getByText(NOT_HELD)).toBeVisible({ timeout: 10_000 });

  // **The correlation id the response actually sent**, shown whole —
  // `api-client.ts`' rule, never a prefix. Matched as "a reference followed by
  // something", because the value is minted per request and cannot be known
  // here.
  const reference = page.getByText(/^Reference \S+/u);
  await expect(reference).toBeVisible();

  // **The absence, and it is only an assertion because the pairing below
  // proves a control is findable on this very surface when one is warranted.**
  // An unpaired `toHaveCount(0)` over a page with no controls at all is
  // vacuously true, and a page that had quietly stopped rendering its own
  // failure body would satisfy it just as well.
  await expect(page.getByRole("button", { name: /Try again/u })).toHaveCount(0);
  // The sentence's own last clause is what tells a reader why there is nothing
  // to press — with no control on screen, a reader not told that waiting will
  // not help waits for a page that never comes good.
  await expect(
    page.getByText(/Trying again now would produce the same answer/u),
  ).toBeVisible();

  await expectNothingFailedToRender(page);
});

test("a service that is briefly away draws a different sentence and DOES offer a retry", async ({
  page,
}) => {
  // **The pairing for the assertion above, on the same route and the same
  // element.** `Current investigations`' own failed state would prove a retry
  // control exists *somewhere*; this proves that this page draws one whenever
  // the cause is one asking again can help, so the 404's missing button is
  // caused by the cause rather than by the page.
  await page.route(EVENTS_ROUTE, async (route) => {
    await route.fulfill({ status: 503, body: "" });
  });

  await page.goto(`/investigations/${await startRun(page, DEGRADED_SUBJECT)}`);

  await expect(page.getByText(SERVICE_AWAY)).toBeVisible({ timeout: 10_000 });
  // Never *this run was evicted* — a 5xx and a 404 are different facts and the
  // product refuses to round one into the other.
  await expect(page.getByText(NOT_HELD)).toHaveCount(0);

  const retry = page.getByRole("button", { name: /Try again/u });
  await expect(retry).toBeVisible();
  // The subject is in the accessible name (Task 2.14.7's finding): a wholly
  // unreachable backend can put two `Try again` controls in one session.
  await expect(retry).toHaveAccessibleName(/Try again — this investigation/u);
  // Never `disabled`: a disabled control loses focus in every browser.
  await expect(retry).toBeEnabled();

  await expectNothingFailedToRender(page);
});

// --- AC 5: a stream that ends with no terminal event ---

test("a stream that stops mid-run says nothing more is arriving, not that the run failed", async ({
  page,
}) => {
  // **The real frames, with the ending cut off** — which is what a dropped
  // connection *is*. The body comes from the real backend's own replay of a
  // real run; this truncates it after the first event and closes, so every
  // frame the page decodes was produced by the shipped orchestrator rather
  // than typed into a fixture.
  const id = await startRun(page, DEGRADED_SUBJECT);
  const body = await replayBody(page, id);
  const firstFrameEnd = body.indexOf("\n\n");
  expect(firstFrameEnd).toBeGreaterThan(0);
  const truncated = body.slice(0, firstFrameEnd + 2);
  expect(truncated).toContain("INVESTIGATION_STARTED");

  await page.route(EVENTS_ROUTE, async (route) => {
    await route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: truncated,
    });
  });

  await page.goto(`/investigations/${id}`);

  // The checklist is on screen and KEEPS its claims — a reader holding seven
  // rows must not have them replaced by a failure sentence because the
  // connection dropped afterwards.
  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 10_000,
  });
  // **Scoped to the DRAWN sentence, because this product deliberately has
  // two renderings of it** — repaired 2026-12-28 after this line went red on
  // CI with a strict-mode violation naming both:
  //
  //   1) <p role="status" class="_visuallyHidden_">  … (the spoken twin)
  //   2) <p class="_description_ _dropped_">         … (the drawn row)
  //
  // That is ADR 0029's own permitted shape — *a drawn sentence and its spoken
  // twin are one string with two renderings* — so the PRODUCT is right and
  // this assertion was the defect. It was **latent and timing-dependent**:
  // `use-investigation-replay.ts` fills the live region only once
  // `pastCoverThreshold` is true at 160 ms, so an unscoped `getByText` matched
  // one element before that instant and two after it. The row's own treatment
  // (`droppedSentence`) predates this epic's seventh step by three tasks; what
  // changed is only how long the panel now takes to paint, which moved the
  // assertion to the far side of a threshold it was always racing.
  //
  // Scoping to the list is what makes the claim the test is actually about —
  // *the reader SEES it* — rather than *the string occurs somewhere*.
  await expect(page.getByRole("list").getByText(CONNECTION_LOST)).toBeVisible();
  // And it is told apart from both of the other two absences by construction:
  // neither sentence is reachable once a run has been named.
  await expect(page.getByText(NOT_HELD)).toHaveCount(0);
  await expect(page.getByText(SERVICE_AWAY)).toHaveCount(0);

  await expectNothingFailedToRender(page);
});

test("a wait with nothing back yet draws a cover rather than a claim or a sentence", async ({
  page,
}) => {
  // *attaching*, produced by holding the real request open rather than by
  // furnishing a state: the route's own 160 ms threshold (ADR 0028's) is what
  // decides whether anything is drawn at all, and a test that answered
  // instantly would never reach it.
  //
  // **Held until this test lets it go, never for a fixed duration** — the first
  // draft slept 3,000 ms in the handler, which put four assertions in a race
  // with a timer on a loaded runner: every one of them had to land before the
  // real body arrived, and a contended CI worker is exactly where that budget
  // goes. The state is now bounded by the assertions rather than the
  // assertions by the state, so the arm cannot expire early however slow the
  // machine is. The body is read before the route is installed, so nothing
  // inside the handler can fail while a reader is looking at the cover.
  const id = await startRun(page, DEGRADED_SUBJECT);
  const body = await replayBody(page, id);
  let release: () => void = () => {
    throw new Error("the held request was released before it was routed");
  };
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(EVENTS_ROUTE, async (route) => {
    await held;
    await route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body,
    });
  });

  await page.goto(`/investigations/${id}`);

  // The cover, and nothing else. It is `aria-hidden` at the call site, which is
  // also the one handle it has: a block with no text in it carries no role and
  // no name.
  await expect(findings(page).locator('div[aria-hidden="true"]')).toHaveCount(
    1,
  );
  // No rows: seven blank placeholder rows here would be a fully-formed claim
  // about the shape of a run this page has not read.
  await expect(page.locator("[data-step]")).toHaveCount(0);
  await expect(page.getByText(NOT_HELD)).toHaveCount(0);
  await expect(page.getByText(SERVICE_AWAY)).toHaveCount(0);

  await expectNothingFailedToRender(page);

  // **And the held state resolves into the real one**, which is what keeps the
  // assertions above from passing against a page that is simply broken: the
  // same request, released, draws the run's own seven rows.
  release();
  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 10_000,
  });
});

// --- AC 6: the bare route ---

test("the bare route draws no list and points at where an investigation starts", async ({
  page,
}) => {
  await page.goto("/investigations");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Investigation Workspace",
  );
  // No list, which is Gate 1's decision 3: `/`'s `Current investigations`
  // already lists up to five with a stated denominator, and a second list here
  // would be a second home for one fact.
  await expect(page.getByRole("main").getByRole("list")).toHaveCount(0);
  await expect(
    page
      .getByRole("main")
      .getByText(/Every investigation starts from a security’s own page/u),
  ).toBeVisible();

  // A destination a reader can follow, not a sentence naming a control on
  // another screen — the difference that keeps this out of the defect the
  // defaulted search note shipped once.
  const explorer = page
    .getByRole("main")
    .getByRole("link", { name: /Security Explorer/u });
  await expect(explorer).toHaveAttribute("href", "/securities");
  await explorer.click();
  await expect(page).toHaveURL(/\/securities$/u);

  await expectNothingFailedToRender(page);
});

// --- AC 7: the ticker anchor ---

test("the subject's ticker opens its own security page", async ({ page }) => {
  const id = await startRun(page, TICKER_SUBJECT);
  await page.goto(`/investigations/${id}`);

  const ticker = findings(page).getByRole("link", { name: TICKER_SUBJECT });
  await expect(ticker).toBeVisible({ timeout: 10_000 });
  // **Resolved at render from the decoded event**, which is what makes the
  // activation race unrepresentable on a page whose content arrives over a
  // stream: there is no `navigate()` anywhere on this route.
  await expect(ticker).toHaveAttribute("href", `/securities/${TICKER_SUBJECT}`);

  // **And the one anchor this page must NOT draw, asserted beside the one it
  // must** (Task 8.1.4). `InvestigationChecklist`'s own `Open investigation`
  // link is keyed on *this checklist has an id*, which is always true here —
  // so before `suppressWorkspaceLink` this page carried a link to its own
  // address. The pairing is what makes the absence mean something: an
  // unpaired `toHaveCount(0)` would pass just as well against a page that had
  // stopped drawing anchors at all.
  await expect(page.locator('[data-investigation="open"]')).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Open investigation" }),
  ).toHaveCount(0);

  await ticker.click();
  await expect(page).toHaveURL(
    new RegExp(`/securities/${TICKER_SUBJECT}$`, "u"),
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /Security Explorer/u,
  );

  await expectNothingFailedToRender(page);
});

// --- AC 8: the Epic 4 hand-off ---

test("every named region on the workspace route is a keyboard stop", async ({
  page,
}) => {
  const id = await startRun(page, TAB_STOP_SUBJECT);
  await page.goto(`/investigations/${id}`);
  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 10_000,
  });

  // **Two since Task 8.5.2, and the floor is what makes the per-element
  // assertion mean anything** — an empty population satisfies "every region is
  // a stop" vacuously, which is the one way this check passes wrongly. This
  // route draws `Findings` and, beside or beneath it, `Comparison`; `/`'s seven
  // and `/securities/:symbol`'s eight are the other two call sites.
  //
  // The floor is raised rather than the assertion widened: `Comparison` is a
  // titled, `scrollable` `Panel`, so it joins this check's own population
  // (`section[aria-labelledby]`) by construction — and a region that joined the
  // population without joining the tab order is exactly what this check exists
  // to catch, which a stale `atLeast: 1` would have let through silently.
  await expectEveryRegionIsATabStop(page, { atLeast: 2 });
});
