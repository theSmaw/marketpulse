import {
  EVIDENCE_ABSENCE_READS,
  EVIDENCE_KINDS,
  NO_EVIDENCE_RECORDED,
  TOOL_REFUSALS,
  describeEvidenceSource,
} from "@marketpulse/shared";
import { expect, test, type Page } from "@playwright/test";

import { expectNothingFailedToRender } from "../support/app.js";
import { expectNoAxeViolations } from "../support/axe.js";
import { backendOrigin } from "../support/pair.js";

// **The evidence disclosure in a real browser** (Task 8.2.4, Story 8.2's ACs
// 3–8) — the half `investigation-workspace.spec.ts` deliberately does not
// carry, because that spec is about the route and this one is about one row
// opening.
//
// ## Grounded OUTSIDE the frame the page drew, which is the lesson this
// ## repository paid for twice
//
// *A pass-through spec proves fidelity, never correctness* — Task 5.2.4's own
// finding, and four overview specs were green against a server with its ranking
// deleted because each furnished the order it then checked. The shape that
// catches a lying producer is a claim grounded in something the frame cannot
// supply, so every assertion here about what a card says is checked against
// **two** independent things:
//
// 1. **The backend's own SSE body**, fetched by this spec directly rather than
//    read off the page — `rawData`, the `source` slug and the refusal word come
//    from `GET /investigations/:id/events?from=0`, not from the DOM.
// 2. **`packages/shared`'s own closed vocabularies** — `EVIDENCE_KINDS`,
//    `TOOL_REFUSALS`, `EVIDENCE_ABSENCE_READS`. A refusal word the backend
//    invented, or a `kind` nothing here declares, fails against the vocabulary
//    rather than against a string this spec typed out. This is the same shape
//    `overview-breadth-counts.spec.ts` uses when it asks `GET /securities` for
//    its own denominator.
//
// And the mapper is checked by **difference**: the card must draw
// `describeEvidenceSource(slug)` and must **not** draw the slug, which is what
// a pass-through that forwarded the raw word would fail (AC 7).
//
// ## What a gated machine sees here, and what it does not
//
// **Three stores, three different runs, and this spec is written to be
// insensitive to which one it is on** — measured on 2026-12-15 rather than
// assumed, because Task 8.2.3's own record had predicted two of the three from
// a machine that could only reach one:
//
// - **CI** — 516 securities, zero bars, no provider. Every tool refuses; a
//   refusal is still a finding with a claim and a duration, so six rows
//   complete and six chevrons draw, of which **one** (breadth) is evidenced.
// - **A storeless laptop** (no database reachable at all) — five findings and
//   one `STEP_FAILED`, because the sixth step is the only one that reads
//   `market_bars` and it throws rather than refusing. Five chevrons, one row
//   with none.
// - **A laptop with a populated store** — six findings and **two** evidenced,
//   because `calculate_rolling_correlation` answers with a real figure and an
//   `alpaca:sip` `calculated_metric` item carrying `method` and `security`.
//
// **Those three readings are 2026-12-15's and have NOT been re-taken** (noted
// 2026-12-24): Task 8.6.1 inserted `get_industry_breadth` as the sixth of
// seven steps, and its evidence carries the same `market-overview-pass` source
// the market-wide row's does — so every count above is one row short and the
// evidenced count on each store is very likely one higher. Left as the dated
// record it is rather than guessed at; re-measure by running this spec.
//
// So nothing here is written against a row index or a fixed count of cards:
// the failed-row assertion runs over `[data-step="failed"]` wherever one
// exists, the chevron count is compared against the number of
// `FINDING_CREATED` frames the backend actually sent, and the geometry test
// computes which row to press.
//
// What no store reaches: `alpaca:iex`, `trailing-window` and the
// `${provider}:${feed}` family, which need a live socket. Those are
// unit-tested against the real mapper and have never been drawn in a browser.

/**
 * **Symbols no other spec seeds**, measured by grepping every `e2e/**\/*.ts`
 * for each candidate rather than carried over from a list in a task file —
 * Task 8.1.4's own brief named five as "confirmed free" and two of them were
 * not. `POST /investigations` is idempotent per symbol while a run is live, so
 * a shared symbol is Story 7.6's own defect: six presses, one row.
 */
const POINTER_SUBJECT = "PANW";
const KEYBOARD_SUBJECT = "SNPS";
const REFUSAL_SUBJECT = "CDNS";
const FAILED_ROW_SUBJECT = "WDAY";
const GEOMETRY_SUBJECT = "ACN";

/** The one step that is evidenced on **every** store, including CI's — it
 * reads the in-process overview pass rather than `market_bars`. */
const BREADTH_DESCRIPTION = "Calculate market breadth";

/** The one source every store can produce an item from. */
const BREADTH_SOURCE = "market-overview-pass";

/** The pipeline's own seven steps — `INVESTIGATION_STEP_COUNT`, which this
 * package cannot import. Six until Task 8.6.1 inserted the industry-breadth
 * step beside the market-wide one. */
const STEP_COUNT = 7;

interface WireFindingFrame {
  readonly finding:
    | {
        readonly evidenced: true;
        readonly stepId: string;
        readonly evidence: readonly {
          readonly kind: string;
          readonly source: string;
          readonly rawData: string;
          readonly retrievedAt: string;
          readonly observedAt?: string;
          readonly method?: string;
          readonly security?: string;
        }[];
      }
    | {
        readonly evidenced: false;
        readonly stepId: string;
        readonly because: string;
      }
    // **The composed arm** (Task 8.6.3) — a claim no step produced, so it
    // carries no `stepId`, no `evidenced` and nothing to disclose. It is
    // declared here rather than ignored because `findingsFromTheBackend` has
    // to recognise it in order to drop it: `!finding.evidenced` is `true` for
    // a frame with no such key at all, so a reader that did not know about
    // this arm would count the composed claim as a REFUSAL and then assert
    // its `because` against `TOOL_REFUSALS`.
    | {
        readonly composed: true;
        readonly sourceFindingIds: readonly string[];
      };
}

/**
 * Start a real run and hand back its id — and **assert the seed landed**, per
 * Story 7.6's own lesson: a second `POST` for a symbol this suite already
 * seeded returns the first run rather than a new one, so a spec that assumes
 * its own seed is passing against somebody else's row.
 */
async function startRun(page: Page, symbol: string): Promise<string> {
  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol },
  });
  expect(started.ok()).toBe(true);
  const body = (await started.json()) as {
    id: string;
    subjectSymbols: readonly string[];
  };
  expect(body.id).not.toBe("");
  // **The run this test is about is about THIS symbol** — the one assertion
  // that catches an idempotent `POST` handing back another spec's run.
  expect(body.subjectSymbols).toStrictEqual([symbol]);
  return body.id;
}

/**
 * **The backend's own answer, read by this spec rather than by the page** —
 * every `FINDING_CREATED` frame in the run's event log. The SSE response ends
 * at the terminal event, so one request returns the whole body.
 */
async function findingsFromTheBackend(
  page: Page,
  id: string,
): Promise<readonly StepBoundFinding[]> {
  const stream = await page.request.get(
    `${backendOrigin}/investigations/${id}/events?from=0`,
  );
  expect(stream.ok()).toBe(true);
  const text = await stream.text();
  const findings: StepBoundFinding[] = [];
  for (const line of text.split("\n")) {
    if (!line.startsWith("data: ")) continue;
    const frame = JSON.parse(line.slice("data: ".length)) as {
      type: string;
    } & Partial<WireFindingFrame>;
    if (frame.type !== "FINDING_CREATED" || frame.finding === undefined)
      continue;
    // **The composed arm is dropped here, once** (Task 8.6.3) — every
    // assertion in this spec is about a step's own ROW, and a claim no step
    // produced has no row, no chevron and no ledger. Dropping it at the reader
    // rather than at each call site is what keeps `!finding.evidenced` meaning
    // *refused* everywhere below.
    if ("composed" in frame.finding) continue;
    findings.push(frame.finding);
  }
  return findings;
}

/** A finding a step produced — the two arms this spec asserts about. */
type StepBoundFinding = Exclude<
  WireFindingFrame["finding"],
  { readonly composed: true }
>;

/** The row whose description is this one — rows carry no role and no name, so
 * `data-step` plus the drawn description is the handle. */
function rowFor(page: Page, description: string) {
  return page.locator("[data-step]").filter({ hasText: description });
}

async function openRun(page: Page, id: string): Promise<void> {
  await page.goto(`/investigations/${id}`);
  await expect(page.locator("[data-step]")).toHaveCount(STEP_COUNT, {
    timeout: 10_000,
  });
  await expect(
    page.locator('[data-step="queued"], [data-step="running"]'),
  ).toHaveCount(0, { timeout: 10_000 });
}

// --- AC 3, AC 5, AC 6, AC 7: the one real card, by pointer ---

test("pressing a finding's chevron reveals the evidence the backend actually sent", async ({
  page,
}) => {
  const id = await startRun(page, POINTER_SUBJECT);

  // **Read before the page is opened**, so nothing the browser did can be the
  // source of the expectation.
  const sent = await findingsFromTheBackend(page, id);
  // **Found by its own source rather than by position**, because on a
  // populated store there are two evidenced findings and on CI there is one —
  // and this test is about the one every store produces.
  // **This predicate now matches TWO steps, and it is correct only because of
  // array order** (noted 2026-12-24, Task 8.6.1): `get_market_breadth` and
  // `get_industry_breadth` both carry `market-overview-pass` as their one
  // item's source, and `investigationTools` runs the market-wide one FIRST, so
  // `find` returns it. What this test is about — an evidenced finding whose
  // item has three real absences — is true of either, so the order is a
  // convenience rather than a correctness requirement; if the two ever stop
  // agreeing on that shape, this has to name the step instead of the source.
  const breadth = sent.find(
    (finding) =>
      finding.evidenced && finding.evidence[0]?.source === BREADTH_SOURCE,
  );
  if (breadth?.evidenced !== true)
    throw new Error(`the backend sent no ${BREADTH_SOURCE} finding at all`);
  const [item] = breadth.evidence;
  if (item === undefined) throw new Error("an evidenced finding with no items");
  // The vocabulary, checked against the shared package rather than against a
  // string typed here: a `kind` this bundle has never declared would otherwise
  // reach a reader's screen as whatever the mapper happened to do with it.
  expect(EVIDENCE_KINDS).toContain(item.kind);
  expect(item.source).toBe(BREADTH_SOURCE);

  await openRun(page, id);

  const row = rowFor(page, BREADTH_DESCRIPTION);
  await expect(row).toHaveCount(1);
  const toggle = row.locator("[data-step-evidence='toggle']");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  // Nothing is disclosed until a reader asks: the panel is in the DOM (so
  // `aria-controls` never dangles) but `hidden`, so no text in it is readable.
  await expect(page.getByText(item.rawData, { exact: true })).toHaveCount(0);

  await toggle.click();

  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const card = row.locator('[data-evidence="item"]');
  await expect(card).toHaveCount(breadth.evidence.length);

  // **AC 6 — the reference, verbatim, and never an anchor.** Asserted against
  // the backend's own `rawData`, so a card that drew a prettified or truncated
  // version fails here rather than looking fine.
  await expect(card.getByText(item.rawData, { exact: true })).toBeVisible();
  await expect(card.getByRole("link")).toHaveCount(0);

  // **AC 7 — the mapper ran**, proved as a DIFFERENCE: the sentence is drawn
  // and the slug is not. A pass-through that forwarded the raw source word
  // would satisfy "something is drawn" and fail this.
  const sentence = describeEvidenceSource(item.source);
  expect(sentence).not.toBe(item.source);
  await expect(card.getByText(sentence, { exact: true })).toBeVisible();
  await expect(card.getByText(item.source, { exact: true })).toHaveCount(0);

  // **AC 3 and AC 5 — no field the item does not carry.** The breadth item has
  // no `security` (a count over the tracked equities has no subject), no
  // `observedAt` and no `method`; the card must draw no label for any of them
  // and no dash standing in for one.
  // **Lower-cased, because `innerText` reflects `text-transform`** and the
  // uppercase is a stylesheet's doing — asserting it would be asserting a
  // style, which is the one thing a test at this level must not do.
  const labels = (await card.locator("dt").allInnerTexts()).map((label) =>
    label.toLowerCase(),
  );
  const absent = (
    [
      ["security", "Security"],
      ["observedAt", "Observed"],
      ["method", "Method"],
    ] as const
  ).filter(([field]) => item[field] === undefined);
  expect(absent.length).toBeGreaterThan(0);
  for (const [, label] of absent)
    expect(labels).not.toContain(label.toLowerCase());
  // `Retrieved` and `Reference` are present on every item, so the absences
  // above are absences rather than a card that drew nothing at all.
  expect(labels).toContain("retrieved");
  expect(labels).toContain("reference");
  const text = (await card.innerText()).replace(/‑/gu, "");
  expect(text).not.toContain("—");
  expect(text).not.toContain("–");

  // **The one check only a browser can make about this new primitive**, and
  // it is a gate rather than coverage (`e2e/README.md`'s own standing rule —
  // an axe pass is never an accessibility claim). What it is here for is two
  // rules nothing below this level can run: `definition-list`/`dlitem`, which
  // judge markup a browser silently reparents and `pnpm verify` cannot see —
  // this card's visually-hidden caption is a `<p>` SIBLING of the `<dl>` for
  // exactly that reason — and `color-contrast` on a `--ink-secondary` label
  // register this surface had not spent before.
  await expectNoAxeViolations(page, "/investigations/:id, a card expanded");

  // Pressing again shuts it, and `aria-expanded` is what carries that.
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(row.locator('[data-evidence="item"]')).toHaveCount(0);

  await expectNothingFailedToRender(page);
});

// --- The same control, from the keyboard alone ---

test("the chevron opens and closes from the keyboard, and focus stays on it", async ({
  page,
}) => {
  const id = await startRun(page, KEYBOARD_SUBJECT);
  await openRun(page, id);

  const toggle = rowFor(page, BREADTH_DESCRIPTION).locator(
    "[data-step-evidence='toggle']",
  );
  // **The name carries the step**, because a chevron has no accessible name at
  // all and five reading `Show evidence` tell a listener nothing apart.
  await expect(toggle).toHaveAccessibleName(
    `Show evidence for ${BREADTH_DESCRIPTION}`,
  );
  // `aria-controls` names an element that exists while the panel is shut —
  // the whole reason the panel stays in the DOM.
  const controls = await toggle.getAttribute("aria-controls");
  expect(controls).not.toBeNull();
  await expect(page.locator(`#${String(controls)}`)).toHaveCount(1);

  await toggle.focus();
  await expect(toggle).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  // **Focus does not move**, which is the whole of the keyboard contract for a
  // disclosure: a reader who opened a card is still standing on the control
  // that opens it.
  await expect(toggle).toBeFocused();
  await expect(
    rowFor(page, BREADTH_DESCRIPTION).locator('[data-evidence="item"]'),
  ).toHaveCount(1);

  await page.keyboard.press(" ");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await expect(
    rowFor(page, BREADTH_DESCRIPTION).locator('[data-evidence="item"]'),
  ).toHaveCount(0);

  await expectNothingFailedToRender(page);
});

// --- AC 4: a finding that gathered nothing ---

test("a refused step discloses one sentence rather than an empty list", async ({
  page,
}) => {
  const id = await startRun(page, REFUSAL_SUBJECT);

  const sent = await findingsFromTheBackend(page, id);
  const refusals = sent.filter((finding) => !finding.evidenced);
  expect(refusals.length).toBeGreaterThan(0);

  await openRun(page, id);

  // Every row that can disclose anything, opened — which row holds which
  // refusal is the orchestrator's business and not this spec's, so each
  // sentence is located by its own text rather than by an index.
  const toggles = page.locator("[data-step-evidence='toggle']");
  const toggleCount = await toggles.count();
  for (let index = 0; index < toggleCount; index += 1)
    await toggles.nth(index).click();
  await expect(toggles.first()).toHaveAttribute("aria-expanded", "true");

  for (const refusal of refusals) {
    // **The word is one of the closed vocabulary**, checked against
    // `packages/shared`'s own list rather than against a string this spec
    // typed — a refusal word the backend invented fails here.
    expect(TOOL_REFUSALS).toContain(refusal.because);
    const read =
      EVIDENCE_ABSENCE_READS[
        refusal.because as keyof typeof EVIDENCE_ABSENCE_READS
      ];
    const expected = `${read}, ${NO_EVIDENCE_RECORDED}.`;

    const row = page.locator("[data-step]").filter({ hasText: expected });
    await expect(row, `no row disclosed “${expected}”`).not.toHaveCount(0);
    // **No `<dl>` and no "0 items"** — the unevidenced arm is a sentence,
    // never an empty ledger, which is ADR 0029's own subject.
    await expect(row.locator('[data-evidence="item"]')).toHaveCount(0);
  }

  // And the ledgers that ARE drawn are exactly the evidenced findings' own —
  // so the absence above is an absence rather than a page that disclosed
  // nothing at all.
  await expect(page.locator('[data-evidence="item"]')).toHaveCount(
    sent.filter((finding) => finding.evidenced).length,
  );

  await expectNothingFailedToRender(page);
});

// --- A `STEP_FAILED` row has nothing to disclose and grows no control ---

test("a step that threw draws no chevron at all", async ({ page }) => {
  const id = await startRun(page, FAILED_ROW_SUBJECT);

  const sent = await findingsFromTheBackend(page, id);
  await openRun(page, id);

  // **Environment-sensitive by design, and the assertion is not.** On CI the
  // correlation step (the seventh since Task 8.6.1) refuses (a finding, a
  // toggle); on a machine with no database it
  // throws (no finding, no toggle). Whichever this machine is, the invariant is
  // the same: a row with no finding has no toggle, and every row with one has.
  const failed = page.locator('[data-step="failed"]');
  const failedCount = await failed.count();
  for (let index = 0; index < failedCount; index += 1)
    await expect(
      failed.nth(index).locator("[data-step-evidence='toggle']"),
    ).toHaveCount(0);

  // The count that ties it to the backend: one toggle per `FINDING_CREATED`
  // frame the backend actually sent, no more and no fewer.
  await expect(page.locator("[data-step-evidence='toggle']")).toHaveCount(
    sent.length,
  );
  expect(sent.length + failedCount).toBe(STEP_COUNT);

  await expectNothingFailedToRender(page);
});

// --- AC 8: nothing above the pressed control moves ---

test("expanding a card moves nothing above the control that was pressed", async ({
  page,
}) => {
  const id = await startRun(page, GEOMETRY_SUBJECT);
  await openRun(page, id);

  /** Every row's own top, in document coordinates. */
  const geometry = async () =>
    await page
      .locator("[data-step]")
      .evaluateAll((rows) =>
        rows.map((row) =>
          Math.round(row.getBoundingClientRect().y + window.scrollY),
        ),
      );

  // **The last row that can disclose anything AND has a row beneath it.**
  //
  // Both halves are load-bearing and the second is environment-dependent,
  // which is the reason it is computed rather than written as an index: the
  // correlation step (the seventh since Task 8.6.1) refuses on CI (a toggle on
  // the very last row, so nothing is
  // below it to move) and throws on a machine with no database (no toggle
  // there at all). Pressing the last row that still has a neighbour below
  // makes both ends of the assertion mean something on either machine.
  const owner = await page
    .locator("[data-step]")
    .evaluateAll((rows) =>
      rows.reduce(
        (last, row, index) =>
          index < rows.length - 1 &&
          row.querySelector("[data-step-evidence='toggle']") !== null
            ? index
            : last,
        -1,
      ),
    );
  expect(owner).toBeGreaterThanOrEqual(0);

  const toggle = page
    .locator("[data-step]")
    .nth(owner)
    .locator("[data-step-evidence='toggle']");
  const before = await geometry();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const after = await geometry();

  // **Every row at or above the pressed one is at the identical y**, which is
  // AC 8 as Gate 1 settled it: a disclosure reserves its own room by growing
  // downward, so a reader's eye never has to re-find the row they pressed.
  expect(after.slice(0, owner + 1)).toStrictEqual(before.slice(0, owner + 1));
  // And a row below really did move, so the equality above is a measurement
  // rather than a card that failed to open.
  expect(after.length).toBeGreaterThan(owner + 1);
  expect(after[owner + 1]).toBeGreaterThan(before[owner + 1] ?? 0);

  await expectNothingFailedToRender(page);
});
