import { act, render, screen, waitFor, within } from "@testing-library/react";
import { createRef } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  COMPARISON_REFUSED,
  FINDING_TYPES,
  NO_CHART_FOR_THIS_CLAIM,
  REQUEST_ID_HEADER,
  isComparingFindingType,
  isSingleSeriesFindingType,
  scoreAnomaly,
  toWireAnomalyScore,
} from "@marketpulse/shared";

import badgeStyles from "../components/AnomalyBadge/AnomalyBadge.module.css";
import confidenceStyles from "../components/ConfidenceMark/ConfidenceMark.module.css";
import { OPEN_INVESTIGATION_LABEL } from "../components/InvestigationChecklist/InvestigationChecklist.js";
import panelStyles from "../components/Panel/Panel.module.css";
import { barSeriesFixtureResponse, stubFetch } from "../fixtures/stub-fetch.js";
import {
  CONNECTION_LOST_SENTENCE,
  INVESTIGATION_STEP_COUNT,
  investigationAttachmentSentence,
} from "../investigations/index.js";
import { BAND_WORD_ABSENCES, NO_SCORE } from "../market/index.js";
import type { ComparisonChartHandle } from "./comparison-subject.js";
import {
  BAND_LABEL,
  COMPARATOR_STROKES,
  ComparisonRegion,
  COMPARISON_STRUCTURE,
  COMPARISON_WINDOWS_DISAGREE,
  COMPARISON_TITLE,
  InvestigationRun,
  NO_CLAIM_ON_THIS_STEP,
  NO_STEP_SELECTED,
} from "./InvestigationRun.js";
import runStyles from "./InvestigationRun.module.css";
import { investigationPath, ROUTE_PATTERNS, securityPath } from "./paths.js";

import type { FactorAnswer, WireAnomalyOutcome } from "@marketpulse/shared";
import type { LiveFeedView, SymbolReturnView } from "../market/index.js";

// `/investigations/:id` — the two states Task 8.1.1 builds, plus the third
// (*the stream opened*) that proves the 404's sentence is not reachable from a
// held id.
//
// **Rendered through a real `<Routes>` rather than `renderWithContext`.** That
// helper puts a `MemoryRouter` around the element and nothing else, so
// `useParams` would resolve to `{}` and every test here would be about the
// empty-id case. The route pattern is read from `ROUTE_PATTERNS` and the
// address from `investigationPath`, so a test cannot pass against a pattern the
// application does not declare.

afterEach(() => {
  vi.unstubAllGlobals();
});

const HELD_ID = "ba6f9f4e-0000-4000-8000-000000000001";

/**
 * **A feed holding nothing** — every gated run's permanent state, and this
 * route's state in all but the tests that say otherwise (Task 8.3.1).
 *
 * `App` owns the one socket and this route takes what it is holding as a prop,
 * so a test furnishes the view rather than opening anything: `pnpm test`'s
 * no-socket contract is why the props exist in this shape at all.
 */
const QUIET_FEED: LiveFeedView = {
  status: "live",
  feed: "iex",
  backendReachable: true,
  observedAt: undefined,
  unreadable: 0,
  observations: new Map(),
  fromSnapshot: new Set<string>(),
  resumes: 0,
  overview: undefined,
  symbolReturn: undefined,
};

function renderAt(id: string, liveFeed: LiveFeedView = QUIET_FEED) {
  return render(
    <MemoryRouter initialEntries={[investigationPath(id)]}>
      <Routes>
        <Route
          path={ROUTE_PATTERNS.investigation}
          element={<InvestigationRun liveFeed={liveFeed} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

/** A real SSE frame, so the generator's own line framing runs rather than
 * being bypassed — the stream opening is the fact under test, and a body that
 * is not SSE would prove the `!response.ok` branch twice instead.
 *
 * **The subject is a parameter since Task 8.1.4**, which needs two runs with
 * two different subjects in one test; every existing caller takes the default
 * and is unchanged. */
function sseResponse(
  symbol = "NVDA",
  runId = "inv-1",
  /**
   * **Emit a real `FINDING_CREATED` too, so at least one row carries a
   * confidence mark** — Task 8.3.2's positive control, and `false` by default
   * so every existing caller is unchanged.
   *
   * The `stepId` matches whatever the first seeded placeholder is:
   * `updateStep` takes `step.id === stepId || step.id === undefined`, so a
   * finding arriving before any `STEP_STARTED` lands on the first row, which
   * is the real ordering the backend produces.
   */
  withFinding = false,
): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `id: 1\nevent: INVESTIGATION_STARTED\ndata: ${JSON.stringify({
            type: "INVESTIGATION_STARTED",
            seq: 1,
            investigationId: runId,
            investigation: {
              id: runId,
              title: `Investigate ${symbol}`,
              subjectSymbols: [symbol],
            },
          })}\n\n`,
        ),
      );
      if (withFinding)
        controller.enqueue(
          encoder.encode(
            `id: 2\nevent: FINDING_CREATED\ndata: ${JSON.stringify({
              type: "FINDING_CREATED",
              seq: 2,
              investigationId: runId,
              finding: {
                evidenced: false,
                id: "finding-1",
                stepId: "step-1",
                type: "PRICE_OBSERVATION",
                claim: "Last price — nothing observed to measure",
                confidence: "UNKNOWN",
                because: "nothing-observed",
              },
            })}\n\n`,
          ),
        );
      controller.close();
    },
  });

  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });
}

function notFoundResponse(requestId: string): Response {
  return new Response(
    JSON.stringify({
      code: "NOT_FOUND",
      message: "No investigation with this id.",
      requestId,
    }),
    {
      status: 404,
      headers: {
        "content-type": "application/json",
        [REQUEST_ID_HEADER]: requestId,
      },
    },
  );
}

/**
 * **Every score below is minted by the SHIPPED SCORER** rather than typed —
 * `anomaly-score.test.ts`' own rule, inherited: a hand-written band beside a
 * hand-written contribution closes in the fixture and proves nothing about the
 * product.
 */
const ranked = (rank: number): FactorAnswer => ({
  state: "ranked",
  rank,
  aboveSample: false,
  sampleCount: 4620,
});

const refused: FactorAnswer = {
  state: "refused",
  refusal: "no-subject-move",
  sampleCount: 0,
  minimumSampleCount: 2500,
};

const outcome = (price: FactorAnswer, excess: FactorAnswer) =>
  toWireAnomalyScore(
    scoreAnomaly({ price, excess, volume: { state: "no-distribution" } }),
  );

/** A real score, in the band two ranked factors of this size produce. */
const ELEVATED = outcome(ranked(95), ranked(66));
/** Every gated run's permanent state: nothing to rank anything against. */
const UNSCORED = outcome(refused, refused);
/** A sector SPDR: the relative move is a question that does not arise. */
const BENCHMARK = outcome(refused, {
  state: "inapplicable",
  because: "is-benchmark",
});

/** One security's `return` frame, as the gateway sends it for a focus. */
const returnFor = (
  symbol: string,
  score: WireAnomalyOutcome | null,
): SymbolReturnView => ({
  symbol,
  figure: {
    measured: true,
    percent: 0.42,
    from: { at: "2026-12-16T18:01:00.000Z", price: 119, feed: "iex" },
    to: { at: "2026-12-16T18:06:00.000Z", price: 119.5, feed: "iex" },
    observed: 3,
    spanMinutes: 5,
    percentile: null,
  },
  volume: null,
  score,
});

const feedHolding = (symbolReturn: SymbolReturnView): LiveFeedView => ({
  ...QUIET_FEED,
  symbolReturn,
});

/**
 * **The word actually on screen**, told from the hidden reservation twins by
 * the one thing that distinguishes them: the twins are `aria-hidden` and the
 * drawn one is not. In document order the matches are the label, the value box
 * and then the drawn word, so the last is the word.
 */
const drawnBand = (): string => {
  const band = screen.getByText(BAND_LABEL).parentElement;
  const spans = [
    ...(band?.querySelectorAll("span:not([aria-hidden='true'])") ?? []),
  ];
  return spans[spans.length - 1]?.textContent ?? "";
};

describe("InvestigationRun", () => {
  it("asks for this id's own event log, replayed from the beginning", async () => {
    const stub = stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    await waitFor(() => {
      expect(stub.calls).toHaveLength(1);
    });
    // The id reaches the transport as the address spelled it, and the replay is
    // from zero — a workspace attaching to a finished run must receive every
    // event, which is the whole mechanism Story 8.1 rests on.
    expect(stub.calls[0]?.url).toContain(`/investigations/${HELD_ID}/events`);
    expect(stub.calls[0]?.url).toContain("from=0");
  });

  // --- The state this task exists for (Story 8.1's AC 4) ---

  it("names the fact plainly for an id this service does not hold", async () => {
    stubFetch(() => Promise.resolve(notFoundResponse("req-not-held")));

    renderAt("made-up-id");

    const sentence = await screen.findByText(
      investigationAttachmentSentence("not-held"),
    );
    expect(sentence).toBeDefined();
  });

  it("carries the correlation id the response actually sent", async () => {
    stubFetch(() => Promise.resolve(notFoundResponse("req-not-held")));

    renderAt("made-up-id");

    expect(await screen.findByText("req-not-held")).toBeDefined();
  });

  it("offers no retry control for an id this service does not hold", async () => {
    stubFetch(() => Promise.resolve(notFoundResponse("req-not-held")));

    renderAt("made-up-id");

    await screen.findByText(investigationAttachmentSentence("not-held"));
    // **The absence is the assertion.** A 404 from a 200-entry, process-
    // lifetime store will never become a 200, so a control here would be a
    // button that cannot help — and the sentence's own last clause is what
    // tells a reader that, which is why both are asserted rather than one.
    expect(screen.queryByRole("button")).toBeNull();
  });

  // --- And the state it must never be confused with (Done when 3) ---

  it("draws a different, retry-offering sentence for a 5xx", async () => {
    stubFetch(() => Promise.resolve(new Response("", { status: 503 })));

    renderAt(HELD_ID);

    const sentence = await screen.findByText(
      investigationAttachmentSentence("service"),
    );
    expect(sentence).toBeDefined();
    // A 503 must never read as *this run was evicted*.
    expect(
      screen.queryByText(investigationAttachmentSentence("not-held")),
    ).toBeNull();
    expect(screen.getByRole("button", { name: /Try again/u })).toBeDefined();
  });

  it("draws a third sentence, with a retry, when nothing answers at all", async () => {
    stubFetch(() => Promise.reject(new Error("network down")));

    renderAt(HELD_ID);

    expect(
      await screen.findByText(investigationAttachmentSentence("unreachable")),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: /Try again/u })).toBeDefined();
    // Nothing answered, so there was no header to read an id off — and the
    // reference is absent rather than drawn empty or drawn as `null`.
    expect(screen.queryByText(/Reference/u)).toBeNull();
  });

  it("asks again when the reader presses the control", async () => {
    const stub = stubFetch(() =>
      Promise.resolve(new Response("", { status: 503 })),
    );

    renderAt(HELD_ID);

    const button = await screen.findByRole("button", { name: /Try again/u });
    expect(stub.calls).toHaveLength(1);

    button.click();

    await waitFor(() => {
      expect(stub.calls).toHaveLength(2);
    });
  });

  it("keeps the reader's place when they press the control", async () => {
    // **The regression test for a real defect an independent review found.**
    // The press used to bump a subscription key, which derived the attachment
    // back to `attaching` — unmounting the button that held focus, with
    // nothing recovering it, so a keyboard reader was dropped to `<body>`
    // (Story 6.4's class of defect, one surface over) and met a cover under a
    // panel headed `Findings` for the next 160 ms.
    // The first answer fails; the retry never settles, so the whole in-flight
    // window is under test rather than a race with a resolution.
    let first = true;
    const retryStub = stubFetch(() => {
      if (first) {
        first = false;
        return Promise.resolve(new Response("", { status: 503 }));
      }
      return new Promise<Response>(() => undefined);
    });

    renderAt(HELD_ID);

    const button = await screen.findByRole("button", { name: /Try again/u });
    button.focus();
    expect(document.activeElement).toBe(button);

    button.click();

    await waitFor(() => {
      expect(retryStub.calls).toHaveLength(2);
    });

    // The SAME element, still focused — not a replacement that happened to be
    // focusable, which is why identity is asserted rather than only the tag.
    expect(document.activeElement).toBe(button);
    expect(document.body).not.toBe(document.activeElement);

    // And through the cover window: the failure body stays on screen, so the
    // panel keeps its own titleless treatment rather than reading `Findings`
    // over nothing.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(document.activeElement).toBe(button);
    expect(
      screen.getByText(investigationAttachmentSentence("service")),
    ).toBeDefined();
    expect(screen.queryByText("Findings")).toBeNull();
    // The control says the press landed, in its own word rather than by
    // disappearing — `CurrentInvestigationsFailed`'s shape.
    expect(screen.getByRole("button", { name: /Trying again/u })).toBeDefined();
  });

  it("carries its own subject in the control's accessible name", async () => {
    // Task 2.14.7's finding, inherited: a wholly unreachable backend can put
    // two `Try again` controls in one session, and two reading *Try again,
    // button* are two questions a reader cannot tell apart.
    stubFetch(() => Promise.resolve(new Response("", { status: 503 })));

    renderAt(HELD_ID);

    expect(
      await screen.findByRole("button", {
        name: "Try again — this investigation",
      }),
    ).toBeDefined();
  });

  // --- The stream that DID open ---

  it("says nothing about a missing investigation once the stream opens", async () => {
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    // **Task 8.1.2 replaced the deferred field with the real surface**, whose
    // own stated condition — *the first surface that reads this run's own event
    // log rather than only whether this service holds it* — this route now is.
    // The subject anchor is what proves a frame was read rather than only a
    // status: its ticker came off `INVESTIGATION_STARTED`.
    expect(await screen.findByRole("link", { name: "NVDA" })).toBeDefined();
    expect(
      screen.queryByText(investigationAttachmentSentence("not-held")),
    ).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  // --- The seven claims, and the subject they are about (Task 8.1.2) ---

  it("links the subject's ticker to its own security page", async () => {
    // Story 8.1's AC 7 and the *names the subject* half of AC 9. Resolved at
    // render from the decoded event — there is no `navigate()` on this route,
    // which `one-home-for-imperative-navigation` holds product-wide.
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    const link = await screen.findByRole("link", { name: "NVDA" });
    expect(link.getAttribute("href")).toBe(securityPath("NVDA"));
  });

  it("draws no link to the page it is already on, and still draws the ticker", async () => {
    // **Task 8.1.4.** `InvestigationChecklist`'s own `Open investigation` link
    // is keyed on *this checklist has an id*, which is unambiguous on
    // `/securities/:symbol` and always true here — the id comes off the very
    // run this page replays — so before `suppressWorkspaceLink` this route
    // rendered an anchor pointing at its own address.
    //
    // The ticker is asserted in the same test on purpose: the absence only
    // means something beside a presence, since a page that had stopped drawing
    // anchors at all would satisfy the `toHaveLength(0)` just as well.
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    await screen.findByRole("link", { name: "NVDA" });
    expect(
      screen.queryByRole("link", { name: OPEN_INVESTIGATION_LABEL }),
    ).toBeNull();
    expect(
      document.querySelectorAll('[data-investigation="open"]'),
    ).toHaveLength(0);
    // The only anchor inside the panel is the subject's own.
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("draws the checklist's own rows once the stream has named a run", async () => {
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    await screen.findByRole("link", { name: "NVDA" });
    // `InvestigationChecklist`'s own `<ul>`/`<li>`, reused rather than
    // reimplemented, which is what makes AC 3's *the identical six claims* a
    // property of one rendering. This fixture's stream carries only
    // `INVESTIGATION_STARTED` and then closes, so what is drawn is the seeded
    // rows with the **last one replaced** by the dropped-stream row the hook's
    // own `withConnectionLost` produces — that substitution is the checklist's
    // existing shipped behaviour (its `index === steps.length - 1` clause), not
    // an extra row, so the count is unchanged by it.
    expect(screen.getByRole("list")).toBeDefined();
    expect(screen.getAllByRole("listitem")).toHaveLength(
      INVESTIGATION_STEP_COUNT,
    );
    // **Scoped to the list, and that is the whole point of this line.**
    // `CONNECTION_LOST_SENTENCE` has **two** homes in this state by design: the
    // dropped row's own `description`, which is what this test is about, and
    // the panel's `role="status"` live region, which speaks it once. An
    // unscoped `getByText` matches **one** element before `COVER_AFTER_MS`
    // (160 ms) and **two** after it, so it is a strict-mode violation waiting
    // on a race rather than an assertion — green on a quiet machine and red
    // under `pnpm test`'s own parallelism.
    //
    // Found 2027-01-01 by Task 8.7.5's gate, on a change touching **no file
    // under `apps/frontend/src`**, and repaired rather than re-run: the spec
    // passed 53/53 alone at load 22.79, which is **higher** than the load it
    // failed at. `docs/GAPS.md` records the identical ambiguity in this
    // sentence's e2e sibling being filed as contention for **three consecutive
    // tasks** before CI read its own message — *"concurrency changed the
    // timing; the ambiguity was always there"* — and that sibling was repaired
    // by scoping, exactly as this is.
    expect(
      within(screen.getByRole("list")).getByText(CONNECTION_LOST_SENTENCE),
    ).toBeDefined();
    // And the panel keeps its own title in this state — only the `failed` state
    // loses it (Task 8.1.1's own probe finding).
    expect(screen.getByText("Findings")).toBeDefined();
  });

  it("draws no subject anchor and no claims while nothing has been read", () => {
    vi.useFakeTimers();
    try {
      stubFetch(() => new Promise<Response>(() => undefined));

      renderAt(HELD_ID);

      act(() => {
        vi.advanceTimersByTime(300);
      });

      // The cover is drawn and nothing else: no ticker, no rows. A page that
      // painted seven blank placeholder rows here would be making a claim about
      // the shape of a run it has not read — those rows are a press's own
      // optimistic paint and this page has no press.
      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.queryByRole("list")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  // --- The heading (Task 8.1.1's own rule; Task 8.1.4 owns AC 9's test) ---

  it("renders one h1 that does not rewrite itself when the stream opens", async () => {
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    const before = screen.getAllByRole("heading", { level: 1 });
    expect(before).toHaveLength(1);
    const title = before[0]?.textContent;

    await screen.findByRole("link", { name: "NVDA" });

    const after = screen.getAllByRole("heading", { level: 1 });
    expect(after).toHaveLength(1);
    // Stable, general wording: the subject arrives on
    // `INVESTIGATION_STARTED`, which this task deliberately does not read, and
    // a heading that renamed itself would re-announce the one element that
    // answers *what is this page* under a reader who had just arrived.
    expect(after[0]?.textContent).toBe(title);
  });

  /**
   * **Two workspaces are visibly different pages, and the heading is not what
   * makes them so** (Task 8.1.4, the second half of Story 8.1's AC 9).
   *
   * Asserted as its own test rather than folded into the heading check above,
   * because the two claims are opposites and conflating them is how one of them
   * quietly stops being checked: the `<h1>` is **byte-identical** across every
   * run by Task 8.1.1's own rule, and what carries the difference is the subject
   * anchor Task 8.1.2 put in `Panel`'s `meta` slot — its text and its `href`.
   *
   * `App.test.tsx` owns the other half (this route's heading differs from every
   * declared path's); that one needs the whole route table and this one needs
   * two streams, which is why they are two files rather than one.
   */
  it("tells two investigations apart by their subject anchors, not by their heading", async () => {
    const headings: (string | null | undefined)[] = [];
    const anchors: { text: string | null; href: string | null }[] = [];

    for (const symbol of ["NVDA", "AMD"]) {
      const stub = stubFetch(() =>
        Promise.resolve(sseResponse(symbol, `inv-${symbol}`)),
      );
      const { unmount } = renderAt(`${symbol}-run-id`);

      const link = await screen.findByRole("link", { name: symbol });
      headings.push(screen.getByRole("heading", { level: 1 }).textContent);
      anchors.push({
        text: link.textContent,
        href: link.getAttribute("href"),
      });
      expect(stub.calls).toHaveLength(1);

      unmount();
      vi.unstubAllGlobals();
    }

    // **Identical, on purpose.** A heading that named the subject would rewrite
    // itself the moment the stream's first frame landed.
    expect(headings[0]).toBe("Investigation");
    expect(headings[1]).toBe(headings[0]);

    // **And the pages are still distinguishable**, which is the claim AC 9 is
    // actually about — each anchor reads its own ticker and opens its own
    // security page, resolved at render from that run's own decoded event.
    expect(anchors[0]).toStrictEqual({
      text: "NVDA",
      href: securityPath("NVDA"),
    });
    expect(anchors[1]).toStrictEqual({
      text: "AMD",
      href: securityPath("AMD"),
    });
    expect(anchors[0]).not.toStrictEqual(anchors[1]);
  });

  // --- The cover, and when it is not there ---

  it("draws nothing at all for the first 160 ms and a cover after it", () => {
    // ADR 0028's own threshold, and the reason it is not zero: an attach
    // resolves well inside this window in the ordinary case (Story 7.1
    // measured a p50 of 52.8 ms press→stream-confirmed), so anything drawn
    // immediately is a flash nobody can read.
    //
    // A `fetch` that never settles, so nothing here depends on a microtask
    // ordering — the only thing moving is the clock.
    vi.useFakeTimers();
    try {
      stubFetch(() => new Promise<Response>(() => undefined));

      const { container } = renderAt(HELD_ID);

      const covers = () =>
        container.querySelectorAll("div[aria-hidden='true']").length;

      expect(covers()).toBe(0);

      act(() => {
        vi.advanceTimersByTime(159);
      });
      expect(covers()).toBe(0);

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(covers()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  // --- Every tab stop on this route has a name (AC 8, Task 8.1.4) ---

  it("gives its panel a name wherever it gives it a tab stop", async () => {
    // **The pair, in one test, because the defect is in the relationship.**
    // AC 8 wanted `Panel`'s `scrollable` here — `overflow: auto` plus
    // `tabIndex={0}` — and a first draft passed it unconditionally, including
    // in the one state that deliberately has no title. `Panel` derives
    // `aria-labelledby` from the title and has no `aria-label`, so that state
    // became a focusable `<section>` with no accessible name at all.
    //
    // `expectEveryRegionIsATabStop`'s own population is
    // `section[aria-labelledby]`, so what this asserts is exactly the
    // biconditional that check needs: named implies a stop, unnamed implies no
    // stop.
    for (const [respond, named] of [
      [() => Promise.resolve(sseResponse()), true],
      [() => Promise.resolve(notFoundResponse("req-1")), false],
    ] as const) {
      const stub = stubFetch(respond);
      const { unmount, container } = renderAt(HELD_ID);
      await waitFor(() => {
        expect(stub.calls).toHaveLength(1);
      });

      const section = container.querySelector("section");
      if (section === null) {
        throw new Error("this route draws no section at all");
      }
      expect(section.hasAttribute("aria-labelledby")).toBe(named);
      // `tabIndex`, not the attribute: an absent `tabindex` and `-1` are two
      // spellings of *not a stop* and this reads both as `-1`.
      expect(section.tabIndex).toBe(named ? 0 : -1);

      unmount();
      vi.unstubAllGlobals();
    }
  });

  /**
   * **The regression test for the one defect Story 8.1's own close found, and
   * it exists only because two individually-correct fixes combine.**
   *
   * Task 8.1.4 made the titled states `scrollable`, so the panel is a real
   * keyboard stop while an attach is outstanding — AC 8, and correct. Task
   * 8.1.2 strips the title in the `failed` state so `Findings` never sits over
   * a sentence saying there are none, and Task 8.1.4 correctly made `scrollable`
   * travel **with** the title rather than being passed unconditionally — also
   * correct, because an untitled `<section tabIndex={0}>` is a nameless stop.
   *
   * Their combination is a reader standing on the stop at the moment it stops
   * existing: `tabIndex` is removed from the element holding focus, the browser
   * blurs it, and nothing catches what was dropped. Measured by this story's own
   * Gate 2 review in Chromium — `SECTION` before the failure, `BODY` after it.
   *
   * The attach is held open so the reader can genuinely be standing there, which
   * is the whole premise: a 404 that resolves before a reader can press Tab
   * cannot reproduce this.
   */
  it("catches the focus the panel's own stop drops when the attach then fails", async () => {
    let answer: ((response: Response) => void) | undefined;
    stubFetch(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    );

    const { container } = renderAt(HELD_ID);

    const section = container.querySelector("section");
    if (section === null) {
      throw new Error("this route draws no section at all");
    }
    // The reader tabs into the panel while the attach is still outstanding.
    // `focus()` rather than a synthesised key press: what is under test is what
    // happens to focus once it is there, and the stop's own existence is Task
    // 8.1.4's test immediately above.
    section.focus();
    expect(document.activeElement).toBe(section);
    expect(section.tabIndex).toBe(0);

    answer?.(notFoundResponse("req-dropped"));
    await screen.findByText(investigationAttachmentSentence("not-held"));

    // The stop is correctly gone — neither of the two fixes is reversed here.
    expect(section.tabIndex).toBe(-1);
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(screen.queryByText("Findings")).toBeNull();

    // **What is asserted is where focus LANDED, not merely that it is not on
    // `<body>`** — and that is forced by a real difference between the two
    // levels rather than being thoroughness. A browser blurs an element the
    // moment `tabindex` is removed from it, so the unrepaired state there is
    // `BODY`; jsdom implements no such blur, so the unrepaired state here is
    // focus still sitting on a `<section>` that is no longer a stop and no
    // longer has a name. `not.toBe(document.body)` is therefore **green on the
    // defect** at this level — the recovery's own condition admits both
    // readings for exactly that reason, and the sentence is what separates
    // repaired from broken on either.
    expect(document.activeElement).toBe(
      screen.getByText(investigationAttachmentSentence("not-held")),
    );
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).not.toBe(section);
  });

  // --- No second clock, no second connection word (AC 10) ---

  it("says nothing about the feed in any of its states", async () => {
    for (const respond of [
      () => Promise.resolve(notFoundResponse("req-1")),
      () => Promise.resolve(new Response("", { status: 503 })),
      () => Promise.resolve(sseResponse()),
    ]) {
      const stub = stubFetch(respond);
      const { unmount, container } = renderAt(HELD_ID);
      await waitFor(() => {
        expect(stub.calls).toHaveLength(1);
      });

      // `live`/`stale`/`disconnected` have one home and it is the status bar,
      // which is not on this route's own tree at all. Asserted on the rendered
      // text rather than left to `pnpm invariants`, because the invariant greps
      // for a producer and this is about what reaches a reader.
      const text = container.textContent;
      expect(text).not.toMatch(/\b(?:live|stale|disconnected)\b/iu);

      unmount();
      vi.unstubAllGlobals();
    }
  });
  // --- The subject's anomaly band, as a word in the header (Task 8.3.1) ---

  describe("the subject's anomaly band", () => {
    it("draws no band at all before the subject is known", async () => {
      // The subject arrives on `INVESTIGATION_STARTED`. Until it does there is
      // no security for a band to be about, and the whole `meta` slot — ticker
      // and band together — is absent rather than present and empty.
      const stub = stubFetch(() => new Promise<Response>(() => undefined));
      renderAt(HELD_ID);

      await waitFor(() => {
        expect(stub.calls).toHaveLength(1);
      });

      expect(screen.queryByText(BAND_LABEL)).toBeNull();
      expect(screen.queryByText(NO_SCORE)).toBeNull();
    });

    it("draws the band word once the feed holds a score for the subject", async () => {
      stubFetch(() => Promise.resolve(sseResponse("NVDA")));
      renderAt(HELD_ID, feedHolding(returnFor("NVDA", ELEVATED)));

      await screen.findByText(BAND_LABEL);
      // The drawn word rather than one of the hidden reservation twins — see
      // `drawnBand`, which tells them apart by the one thing that distinguishes
      // them in the DOM.
      await waitFor(() => {
        expect(drawnBand()).toBe("elevated");
      });
    });

    it("says so plainly where nothing could be scored (AC 2)", async () => {
      // CI's and every fresh store's permanent state: zero bars, no provider,
      // no composite generation. `queryAllByText` because the reservation
      // renders this sentence hidden as well as drawn.
      stubFetch(() => Promise.resolve(sseResponse("NVDA")));
      renderAt(HELD_ID, feedHolding(returnFor("NVDA", UNSCORED)));

      await screen.findByText(BAND_LABEL);
      await waitFor(() => {
        expect(drawnBand()).toBe(NO_SCORE);
      });
    });

    it("says a landmark is a benchmark rather than implying a wait", async () => {
      // `excessMoveReference` answers `is-benchmark` for a `sector_etf` and for
      // nothing else, so the clause this reads IS the landmark set — no ticker
      // list in the frontend, and no second copy of the curated universe's own
      // membership.
      stubFetch(() => Promise.resolve(sseResponse("XLK")));
      renderAt(HELD_ID, feedHolding(returnFor("XLK", BENCHMARK)));

      await screen.findByText(BAND_LABEL);
      await waitFor(() => {
        expect(drawnBand()).toBe("Not scored \u00b7 it is the benchmark");
      });
    });

    it("draws no band for a frame about another security", async () => {
      // The gateway answers the focus a browser last declared, so the frame on
      // screen during this route's own subscribe round trip is whatever the
      // previous screen asked for. A band under the wrong name is a verdict
      // about the wrong security.
      stubFetch(() => Promise.resolve(sseResponse("NVDA")));
      renderAt(HELD_ID, feedHolding(returnFor("AMD", ELEVATED)));

      await screen.findByText(BAND_LABEL);
      expect(drawnBand()).toBe("");
    });

    it("keeps the last word it drew when a later frame carries no score", async () => {
      // A band is a state that persists, and `score: null` is *this gateway
      // said nothing* — a browser holding a bundle across a deploy — never *it
      // is no longer unusual*. Erasing a drawn word on our own silence would be
      // a claim.
      stubFetch(() => Promise.resolve(sseResponse("NVDA")));
      const { rerender } = renderAt(
        HELD_ID,
        feedHolding(returnFor("NVDA", ELEVATED)),
      );

      await screen.findByText(BAND_LABEL);
      await waitFor(() => {
        expect(drawnBand()).toBe("elevated");
      });

      rerender(
        <MemoryRouter initialEntries={[investigationPath(HELD_ID)]}>
          <Routes>
            <Route
              path={ROUTE_PATTERNS.investigation}
              element={
                <InvestigationRun
                  liveFeed={feedHolding(returnFor("NVDA", null))}
                />
              }
            />
          </Routes>
        </MemoryRouter>,
      );

      expect(drawnBand()).toBe("elevated");
    });

    it("reserves the room for every sentence it could draw", async () => {
      // The ticker arrives on `INVESTIGATION_STARTED` and the score on the next
      // `return` frame for the focus this route has just declared — a separate
      // round trip — so without the reservation the ticker steps left the
      // moment the word lands. The twins are `aria-hidden`, so a listener is
      // handed one word rather than a list of every word this header could
      // have said.
      stubFetch(() => Promise.resolve(sseResponse("NVDA")));
      const { container } = renderAt(HELD_ID);

      await screen.findByText(BAND_LABEL);

      const reserved = [...container.querySelectorAll("[aria-hidden='true']")]
        .map((element) => element.textContent)
        .filter((text) => text !== "");

      for (const absence of BAND_WORD_ABSENCES)
        expect(reserved).toContain(absence);
    });

    it("declares its subject to the feed only once it has one", async () => {
      // The guard: `onLiveSymbols?.([])` while the subject is unknown would be
      // this route saying *clear what you are holding* when what it means is
      // *this hook has nothing to say yet*.
      const symbols: (readonly string[])[] = [];
      const focuses: (string | undefined)[] = [];

      const stub = stubFetch(() => new Promise<Response>(() => undefined));
      const { unmount } = render(
        <MemoryRouter initialEntries={[investigationPath(HELD_ID)]}>
          <Routes>
            <Route
              path={ROUTE_PATTERNS.investigation}
              element={
                <InvestigationRun
                  liveFeed={QUIET_FEED}
                  onLiveSymbols={(next) => symbols.push(next)}
                  onLiveFocus={(next) => focuses.push(next)}
                />
              }
            />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(stub.calls).toHaveLength(1);
      });

      expect(symbols).toStrictEqual([]);
      expect(focuses).toStrictEqual([]);

      unmount();

      // And nothing on the way out either, which is the half a cleanup written
      // without the guard would have got wrong.
      expect(symbols).toStrictEqual([]);
      expect(focuses).toStrictEqual([]);
    });

    it("declares the subject and withdraws it on unmount", async () => {
      const symbols: (readonly string[])[] = [];
      const focuses: (string | undefined)[] = [];

      stubFetch(() => Promise.resolve(sseResponse("NVDA")));
      const { unmount } = render(
        <MemoryRouter initialEntries={[investigationPath(HELD_ID)]}>
          <Routes>
            <Route
              path={ROUTE_PATTERNS.investigation}
              element={
                <InvestigationRun
                  liveFeed={QUIET_FEED}
                  onLiveSymbols={(next) => symbols.push(next)}
                  onLiveFocus={(next) => focuses.push(next)}
                />
              }
            />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(focuses).toStrictEqual(["NVDA"]);
      });
      expect(symbols).toStrictEqual([["NVDA"]]);

      unmount();

      expect(symbols).toStrictEqual([["NVDA"], []]);
      expect(focuses).toStrictEqual(["NVDA", undefined]);
    });
  });

  // --- AC 3: the two marks are at two levels of the page (Task 8.3.2) ---

  describe("the band and the confidence mark never share a row", () => {
    /**
     * **Asserted on the two components' OWN class names**, read out of their
     * own modules rather than matched by a hash pattern — this package's
     * Vitest config merges the build config precisely so a rendered component
     * carries Vite's real scoped names, and an import here goes stale in the
     * one way that matters: it fails to resolve if the class is renamed or
     * deleted, where a regex over `_mark_` would silently stop matching and
     * the test would keep passing.
     *
     * The two queries are **containment**, not identity, which is the claim
     * AC 3 actually makes: not *these two elements are not siblings* but
     * *neither subtree holds the other's mark anywhere inside it*. A later
     * story that moves the band one element deeper, or draws a second
     * confidence mark in a footer, is still covered.
     */
    /**
     * **A class name read out of a module, with the absent case LOUD.**
     *
     * `noUncheckedIndexedAccess` types every entry of a CSS-module record as
     * `string | undefined`, and the obvious `?? ""` would turn a renamed class
     * into the selector `.`, which throws — or, worse here, into a query that
     * silently matches nothing and leaves `toHaveLength(0)` passing for the
     * wrong reason. Throwing by name is what makes a rename a failure that
     * says what moved.
     */
    const selector = (name: string | undefined, called: string): string => {
      if (name === undefined)
        throw new Error(`no class named ${called} in its module`);
      return `.${name}`;
    };

    const PANEL_HEADER = selector(panelStyles.header, "Panel.header");
    const PANEL_BODY = selector(panelStyles.body, "Panel.body");
    const BAND = selector(runStyles.band, "InvestigationRun.band");
    const MARK = selector(confidenceStyles.mark, "ConfidenceMark.mark");
    const BADGE = selector(badgeStyles.badge, "AnomalyBadge.badge");

    const subtrees = (container: HTMLElement) => ({
      header: container.querySelector(PANEL_HEADER),
      body: container.querySelector(PANEL_BODY),
    });

    it("keeps every confidence mark out of the header and the band out of every row", async () => {
      stubFetch(() => Promise.resolve(sseResponse("NVDA", "inv-1", true)));
      const { container } = renderAt(
        HELD_ID,
        feedHolding(returnFor("NVDA", ELEVATED)),
      );

      await screen.findByText(BAND_LABEL);
      await waitFor(() => {
        expect(drawnBand()).toBe("elevated");
      });

      const { header, body } = subtrees(container);
      expect(header).not.toBeNull();
      expect(body).not.toBeNull();

      // **The positive controls first.** Without them this test is green on a
      // page that draws neither mark at all, which is exactly the state an
      // earlier draft of it was accidentally in: the stream fixture emitted
      // only `INVESTIGATION_STARTED`, every row was a queued placeholder, and
      // *no confidence mark in the header* was true because there was no
      // confidence mark anywhere.
      expect(header?.querySelectorAll(BAND)).toHaveLength(1);
      expect(body?.querySelectorAll(MARK).length).toBeGreaterThan(0);

      // The header holds the band and no claim's confidence.
      expect(header?.querySelectorAll(MARK)).toHaveLength(0);
      // And no row holds a band — neither this route's own word nor the
      // lozenge `/securities/:symbol` draws, which is the component this
      // story's whole decision is about not putting here.
      expect(body?.querySelectorAll(BAND)).toHaveLength(0);
      expect(body?.querySelectorAll(BADGE)).toHaveLength(0);

      // Nowhere on the route at all, which is the stronger half: a chip
      // outside both subtrees would satisfy the two queries above and still
      // put a filled band on this page.
      expect(container.querySelectorAll(BADGE)).toHaveLength(0);
    });

    it("holds in the no-score state every gated machine is permanently in", async () => {
      // The sentence is longer than any band word and is the state CI renders
      // for ever, so it is the one a regression would most plausibly move
      // somewhere roomier — onto the row, beside the confidence mark.
      stubFetch(() => Promise.resolve(sseResponse("NVDA", "inv-1", true)));
      const { container } = renderAt(
        HELD_ID,
        feedHolding(returnFor("NVDA", UNSCORED)),
      );

      await screen.findByText(BAND_LABEL);
      await waitFor(() => {
        expect(drawnBand()).toBe(NO_SCORE);
      });

      const { header, body } = subtrees(container);
      expect(header?.querySelectorAll(BAND)).toHaveLength(1);
      expect(header?.querySelectorAll(MARK)).toHaveLength(0);
      expect(body?.querySelectorAll(BAND)).toHaveLength(0);
      expect(container.querySelectorAll(BADGE)).toHaveLength(0);
    });
  });

  // --- The comparison region (Task 8.5.2, Story 8.5's ACs 2 and 4) ---

  describe("the comparison region", () => {
    /**
     * **A real pipeline on the wire**, one `STEP_STARTED` and one
     * `FINDING_CREATED` per entry, so each row gets its own `stepId` and the
     * findings land on the rows they belong to.
     *
     * The `STEP_STARTED` is not optional furniture: `updateStep` matches
     * `step.id === stepId || step.id === undefined`, so a finding arriving for
     * a row that has never started lands on the **earliest** row still holding
     * room — which means seven findings with no steps between them would all
     * land on row 0 and this helper would be testing one row seven times.
     *
     * Fewer entries than `INVESTIGATION_STEP_COUNT` leaves the remaining seeded
     * rows `queued`, which is deliberate: a row with no claim at all is one of
     * the four states the region has a sentence for.
     */
    function pipelineResponse(
      findings: readonly {
        readonly type: string;
        readonly comparedWith?: string;
      }[],
    ): Response {
      const encoder = new TextEncoder();
      const frame = (type: string, body: object) =>
        encoder.encode(
          `event: ${type}\ndata: ${JSON.stringify({
            type,
            investigationId: "inv-1",
            ...body,
          })}\n\n`,
        );

      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(
            frame("INVESTIGATION_STARTED", {
              seq: 1,
              investigation: {
                id: "inv-1",
                title: "Investigate NVDA",
                subjectSymbols: ["NVDA"],
              },
            }),
          );

          findings.forEach(({ type, comparedWith }, index) => {
            // `String(index)` rather than a bare interpolation:
            // `restrict-template-expressions` refuses a number in a template,
            // deliberately, and these are identifiers rather than figures.
            const at = String(index);
            const stepId = `step-${at}`;
            controller.enqueue(
              frame("STEP_STARTED", {
                seq: index * 2 + 2,
                stepId,
                description: `Step ${at}`,
                tool: "get_security_snapshot",
                startedAt: `2026-12-16T18:0${at}:00.000Z`,
              }),
            );
            controller.enqueue(
              frame("FINDING_CREATED", {
                seq: index * 2 + 3,
                finding:
                  comparedWith === undefined
                    ? {
                        evidenced: false,
                        id: `finding-${at}`,
                        stepId,
                        type,
                        claim: `Claim ${at}`,
                        confidence: "UNKNOWN",
                        because: "nothing-observed",
                      }
                    : {
                        // The **evidenced** arm, because a comparator only ever
                        // exists on one: a refusal mints none, which is the
                        // whole signal AC 4's own sentence is keyed on
                        // (`createUnevidencedFinding`'s own docblock).
                        evidenced: true,
                        id: `finding-${at}`,
                        stepId,
                        type,
                        comparedWith,
                        claim: `Claim ${at}`,
                        confidence: "SUPPORTED",
                        evidence: [
                          {
                            evidenceId: `finding-${at}:0`,
                            kind: "calculated_metric",
                            source: "alpaca:sip",
                            retrievedAt: "2026-12-16T18:10:00.000Z",
                            method: "excessMove",
                            rawData: "return_baselines:NVDA",
                          },
                        ],
                      },
              }),
            );
          });

          // A terminal event, so the hook does not replace the last row with
          // its dropped-stream sentence — that row carries no step key and is
          // not one a reader can stand on.
          controller.enqueue(
            frame("INVESTIGATION_COMPLETED", {
              seq: findings.length * 2 + 2,
              status: "completed",
              completedAt: "2026-12-16T18:10:00.000Z",
              stepCount: findings.length,
            }),
          );
          controller.close();
        },
      });

      return new Response(stream, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      });
    }

    /** The region's own drawn sentence, by the attribute the region publishes
     * rather than by a class a CSS-module stub decides the value of. */
    const drawnSentence = (container: HTMLElement): string =>
      container.querySelector('[data-comparison="absence"]')?.textContent ?? "";

    /**
     * **Focus a row, which IS the selection** — no click, no second gesture.
     * The rows are `<li>`s carrying `data-step-key`, which is the queue
     * position the checklist reports upward.
     */
    const focusStep = (container: HTMLElement, queuePosition: number) => {
      const at = String(queuePosition);
      const row = container.querySelector<HTMLElement>(
        `li[data-step-key="${at}"]`,
      );
      if (row === null) throw new Error(`no row at queue position ${at}`);
      // **Synchronous**: a `focus()` is a real DOM event, the reporting effect
      // and the route's own re-render both land inside this `act`, and an
      // `async` body here would be an `await` with nothing to wait for.
      act(() => {
        row.focus();
      });
    };

    const renderPipeline = async (
      findings: readonly {
        readonly type: string;
        readonly comparedWith?: string;
      }[],
    ) => {
      // **Two endpoints since Task 8.5.3, and the branch is load-bearing.**
      // The comparison region fetches the subject's own bars the moment a
      // chartable claim is focused, and a stub answering every URL with the
      // event stream hands that request an SSE body — which parses as
      // `unreadable-body`, renders as a failure, and would make every chart
      // assertion below an assertion about a broken fetch. `barSeriesFixtureResponse`
      // is a body recorded off the real endpoint, so what the chart draws here
      // is a real answer rather than one somebody typed.
      stubFetch(({ url }) =>
        Promise.resolve(
          url.includes("/market-data/bars")
            ? barSeriesFixtureResponse("full")
            : pipelineResponse(findings),
        ),
      );
      const { container } = renderAt(HELD_ID);
      await screen.findByRole("link", { name: "NVDA" });
      await waitFor(() => {
        expect(container.querySelector('li[data-step-key="0"]')).not.toBeNull();
      });
      return container;
    };

    it("is a named surface in every state this route draws it in", async () => {
      const container = await renderPipeline([{ type: "MARKET_BREADTH" }]);

      // The title is a SUBJECT and is stable: it does not retreat when no chart
      // can be drawn, which is the whole difference from `Findings`' own
      // conditional title one column over.
      expect(screen.getByText(COMPARISON_TITLE)).toBeDefined();
      expect(drawnSentence(container)).not.toBe("");
    });

    it("says no step is selected before a reader has focused a row", async () => {
      const container = await renderPipeline([{ type: "MARKET_BREADTH" }]);

      // **The absence of a guess is the assertion.** `useStepStop` resolves a
      // stop for `Tab` to find on the first paint, and that is not a selection
      // — a chart drawn for a step nobody chose is a claim this surface has not
      // been asked to make.
      expect(drawnSentence(container)).toBe(NO_STEP_SELECTED);
    });

    // --- AC 2: two no-chart kinds, two sentences ---

    it("says a breadth claim has no subject to draw", async () => {
      const container = await renderPipeline([{ type: "MARKET_BREADTH" }]);

      focusStep(container, 0);

      expect(drawnSentence(container)).toContain(NO_CHART_FOR_THIS_CLAIM);
      expect(drawnSentence(container)).toContain("no subject security");
    });

    it("says a volume-rate claim has a subject and no second series", async () => {
      const container = await renderPipeline([{ type: "VOLUME_RATE" }]);

      focusStep(container, 0);

      expect(drawnSentence(container)).toContain(NO_CHART_FOR_THIS_CLAIM);
      expect(drawnSentence(container)).toContain("not against a second series");
    });

    // --- AC 1, the single-series half: a price claim draws the subject alone
    // --- (Task 8.5.3) ---

    /**
     * The drawn picture, by the attribute the chart publishes.
     *
     * **Not `querySelector("svg")`**, which was the first draft and was wrong
     * in the quiet direction: every `Icon` in this product is an `<svg>`, and
     * the findings column beside this region is full of them — so that query
     * found a chevron on a step row and reported a chart in a state that draws
     * none. Found by this test's own run rather than by reading it.
     */
    const drawnChart = (container: HTMLElement): Element | null =>
      container.querySelector('[data-comparison="chart"]');

    it.each(["PRICE_MOVE", "PRICE_OBSERVATION"])(
      "draws a chart rather than a sentence for a %s claim",
      async (type) => {
        const container = await renderPipeline([{ type }]);

        focusStep(container, 0);
        // The series arrives on its own request, which lands after the focus.
        await waitFor(() => {
          expect(drawnChart(container)).not.toBeNull();
        });

        // **The absence sentence is GONE, not merely accompanied.** A region
        // holding both would be saying there is no chart above a chart, which
        // is the two-homes defect this product has paid for on this screen
        // already.
        expect(drawnSentence(container)).toBe("");
      },
    );

    it("keeps one structural sentence when the chart arrives", async () => {
      const container = await renderPipeline([{ type: "PRICE_MOVE" }]);

      focusStep(container, 0);
      await waitFor(() => {
        expect(drawnChart(container)).not.toBeNull();
      });

      // **Two visually-hidden paragraphs, saying different things, and the
      // region's own one is not duplicated by the chart's.** The region's
      // describes the MECHANISM (this picture follows the timeline's focus) and
      // the chart's describes the CONTENT (which series, which is the subject,
      // what the axis measures) — see `comparison-alternative.ts` for why they
      // are two.
      expect(screen.getAllByText(COMPARISON_STRUCTURE)).toHaveLength(1);

      // **What cannot be asserted here, and is not pretended at.** The content
      // sentence is built from the frame's own drawn series, and jsdom applies
      // no stylesheet, computes no layout and has no `ResizeObserver` — so the
      // plot box is zero, nothing is drawn, and `comparisonAlternative`
      // correctly answers `null` rather than describing an empty picture. The
      // sentence itself is held by `comparison-alternative.test.ts` and the
      // geometry behind it by `chart-geometry.test.ts`; what no machine below a
      // browser can see is the two together.
      expect(screen.queryByText(/series is drawn/u)).toBeNull();
    });

    it("keeps the chart out of the region for a claim with no chart", async () => {
      const container = await renderPipeline([
        { type: "PRICE_MOVE" },
        { type: "MARKET_BREADTH" },
      ]);

      focusStep(container, 0);
      await waitFor(() => {
        expect(drawnChart(container)).not.toBeNull();
      });

      // **The picture blanks to the sentence**, which is AC 4's settled rule
      // generalised: a held picture under a sentence about a different claim
      // would be two claims shown at once.
      focusStep(container, 1);
      expect(drawnChart(container)).toBeNull();
      expect(drawnSentence(container)).toContain(NO_CHART_FOR_THIS_CLAIM);
    });

    // --- AC 4: a refused comparison ---

    it("states the refusal where a comparison carries no comparator", async () => {
      const container = await renderPipeline([{ type: "RELATIVE_MOVE" }]);

      focusStep(container, 0);

      expect(drawnSentence(container)).toBe(COMPARISON_REFUSED);
    });

    // --- AC 1, the comparison half: two series (Task 8.5.4) ---

    it.each(["RELATIVE_MOVE", "PRICE_MOVE"])(
      "draws a chart rather than a sentence for a %s claim with a comparator",
      async (type) => {
        const container = await renderPipeline([{ type, comparedWith: "XLK" }]);

        focusStep(container, 0);
        await waitFor(() => {
          expect(drawnChart(container)).not.toBeNull();
        });

        // The temporary sentence this region drew for a comparing claim is
        // retired: `COMPARISON_NOT_DRAWN_YET` has no branch and no export left,
        // which is its own reversal trigger (*the first commit that draws a
        // comparator series*) firing whole.
        expect(drawnSentence(container)).toBe("");
        expect(drawnSentence(container)).not.toBe(COMPARISON_REFUSED);
      },
    );

    it("asks for the comparator's own bars, at the subject's own window", async () => {
      // **The assertion that catches a chart of one series labelled as two**:
      // the comparator is fetched, by ticker, and over the same window — which
      // is what the two lines sharing one axis and one zero rests on. A
      // comparator drawn from the subject's own answer would draw perfectly and
      // be the same security twice.
      const asked: string[] = [];
      stubFetch(({ url }) => {
        if (url.includes("/market-data/bars")) asked.push(url);
        return Promise.resolve(
          url.includes("/market-data/bars")
            ? barSeriesFixtureResponse("full")
            : pipelineResponse([
                { type: "RELATIVE_MOVE", comparedWith: "XLK" },
              ]),
        );
      });

      const { container } = renderAt(HELD_ID);
      await screen.findByRole("link", { name: "NVDA" });
      await waitFor(() => {
        expect(container.querySelector('li[data-step-key="0"]')).not.toBeNull();
      });

      focusStep(container, 0);
      await waitFor(() => {
        expect(asked.filter((url) => url.includes("XLK"))).not.toHaveLength(0);
      });

      const subject = asked.find((url) => url.includes("symbol=NVDA")) ?? "";
      const comparator = asked.find((url) => url.includes("symbol=XLK")) ?? "";

      // Two requests, two securities, and the same window in both — read off
      // the URLs rather than from this file's own constants, because the thing
      // under test is that one call site spells both.
      expect(subject).not.toBe("");
      expect(comparator).not.toBe("");
      expect(comparator.replace("symbol=XLK", "symbol=NVDA")).toBe(subject);
    });

    it("states a refusal where the two answers cover different windows", async () => {
      // **AC 4, at the one point in this region it can be evaluated**: after
      // both series have come back. Every series here is normalised against its
      // own first drawn close, so two answers covering different stretches put
      // the shared zero at two instants and the gap between the lines stops
      // being the divergence.
      //
      // Two different recorded bodies — `full` is thirty minutes of one morning
      // and `partial` is an hour of that evening — which is a disagreement the
      // real route can reach when one security's stored history is shorter than
      // the other's.
      stubFetch(({ url }) =>
        Promise.resolve(
          !url.includes("/market-data/bars")
            ? pipelineResponse([{ type: "RELATIVE_MOVE", comparedWith: "XLK" }])
            : barSeriesFixtureResponse(
                url.includes("symbol=XLK") ? "partial" : "full",
              ),
        ),
      );

      const { container } = renderAt(HELD_ID);
      await screen.findByRole("link", { name: "NVDA" });
      await waitFor(() => {
        expect(container.querySelector('li[data-step-key="0"]')).not.toBeNull();
      });

      focusStep(container, 0);

      await waitFor(() => {
        expect(drawnSentence(container)).toBe(COMPARISON_WINDOWS_DISAGREE);
      });

      // **And no chart under it**, which is AC 4's settled rule: a picture of a
      // pair beneath a sentence saying the pair cannot be drawn would be two
      // claims shown at once.
      expect(drawnChart(container)).toBeNull();
    });

    // --- The region tracks focus, with no gesture of its own ---

    it("changes its sentence as focus moves between steps", async () => {
      const container = await renderPipeline([
        { type: "MARKET_BREADTH" },
        { type: "VOLUME_RATE" },
        { type: "RELATIVE_MOVE" },
        { type: "RELATIVE_MOVE", comparedWith: "XLK" },
      ]);

      focusStep(container, 0);
      const breadth = drawnSentence(container);

      focusStep(container, 1);
      const volume = drawnSentence(container);

      focusStep(container, 2);
      const refused = drawnSentence(container);

      focusStep(container, 3);
      const drawable = drawnSentence(container);

      // **Four selections, four distinct sentences, and no gesture but focus.**
      // The one failure this catches that each individual assertion above does
      // not: a region that answered the first selection and then held it.
      expect(new Set([breadth, volume, refused, drawable]).size).toBe(4);

      // And it goes BACK — a held picture under a later selection is exactly
      // what AC 4 refuses, and the sentence is this task's own stand-in for it.
      focusStep(container, 0);
      expect(drawnSentence(container)).toBe(breadth);
    });

    it("says there is nothing to compare on a step with no claim yet", async () => {
      // Four findings against seven seeded rows, so rows 4, 5 and 6 are still
      // `queued` — every gated machine's own first paint, and a real state on
      // any run a reader opens while it is still going.
      const container = await renderPipeline([
        { type: "MARKET_BREADTH" },
        { type: "VOLUME_RATE" },
        { type: "RELATIVE_MOVE" },
        { type: "PRICE_MOVE" },
      ]);

      focusStep(container, INVESTIGATION_STEP_COUNT - 1);

      // Distinct from *this claim has no chart*: that is a fact about a claim
      // that exists, and this is a fact about the run.
      expect(drawnSentence(container)).toBe(NO_CLAIM_ON_THIS_STEP);
    });

    it("gives a comparator stroke to exactly the kinds that compare", () => {
      // **Two records, held against each other rather than by reading both**
      // (Task 8.5.4). `COMPARATOR_STROKES` decides whether this region draws
      // one series or two; `packages/shared`' partition decides what the
      // absence sentence says. An eighth claim kind is a compile error in both
      // — but a kind moved from one arm to the other in only one of them is
      // not, and the symptom would be a comparing claim drawn as the subject
      // alone under a heading that says `Comparison`.
      for (const type of FINDING_TYPES) {
        expect(COMPARATOR_STROKES[type] !== undefined).toBe(
          isComparingFindingType(type),
        );
        if (isSingleSeriesFindingType(type)) {
          expect(COMPARATOR_STROKES[type]).toBeUndefined();
        }
      }

      // And the two rhythms are spent one each rather than one of them twice,
      // which is what leaves no third pattern and is why the ceiling is two.
      const spent = FINDING_TYPES.map(
        (type) => COMPARATOR_STROKES[type],
      ).filter((stroke) => stroke !== undefined);
      expect(new Set(spent).size).toBe(spent.length);
    });

    // --- The static structural sentence (Story 8.5's design work) ---

    it("carries a static structural sentence that is not a live region", async () => {
      const container = await renderPipeline([{ type: "MARKET_BREADTH" }]);

      const structure = screen.getByText(COMPARISON_STRUCTURE);
      expect(structure).toBeDefined();
      // **Not a second live region**: this page's one `role="status"` is
      // `useInvestigationReplay`'s and stays single-writer, and a region that
      // spoke on every arrow press is the cadence defect `docs/GAPS.md`'
      // standing screen-reader section already carries for the topology's walk.
      expect(structure.getAttribute("role")).toBeNull();
      expect(structure.getAttribute("aria-live")).toBeNull();
      expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);

      // It names the mechanism rather than restating the drawn sentence — one
      // fact, one home, in one panel.
      expect(COMPARISON_STRUCTURE).not.toContain(NO_CHART_FOR_THIS_CLAIM);
    });

    // --- And the state where there is no subject at all ---

    it("draws no comparison region where there is no run to compare", async () => {
      stubFetch(() => Promise.resolve(notFoundResponse("req-not-held")));

      renderAt("made-up-id");

      await screen.findByText(investigationAttachmentSentence("not-held"));
      // A region headed `Comparison` over a page saying this service holds no
      // such investigation is the header-over-nothing defect Task 8.1.1 found
      // by looking at the rendered page — the findings panel beside it drops
      // its own title in this same state for this same reason.
      expect(screen.queryByText(COMPARISON_TITLE)).toBeNull();
    });
  });
});

// **The comparison region's imperative handle** (Task 8.5.5, Story 8.5's
// AC 6).
//
// Rendered directly rather than through the route, which is the only way to
// hold the handle at all: the route owns the one real caller and passes its own
// `useRef`, so a test driving it through `InvestigationRun` would be testing
// the wiring (which every test in `the comparison region` above already does,
// by focusing a row) rather than the contract. Both are needed — the wiring is
// what makes the handle real, and the contract is what a later producer
// inherits.
describe("ComparisonChartHandle", () => {
  /** The region's own drawn sentence, by the attribute it publishes. */
  const sentenceOf = (container: HTMLElement): string =>
    container.querySelector('[data-comparison="absence"]')?.textContent ?? "";

  const chartOf = (container: HTMLElement): Element | null =>
    container.querySelector('[data-comparison="chart"]');

  it("is safe to call while the region draws nothing, and HOLDS what it was told", () => {
    const handle = createRef<ComparisonChartHandle>();
    const { container, rerender } = render(
      <ComparisonRegion attached={false} ref={handle} />,
    );

    // The route's `attaching` and `failed` states: nothing is drawn, and the
    // handle is still there to be called — which is the whole reason this
    // component is mounted in every state rather than rendered conditionally.
    expect(container.textContent).toBe("");
    expect(handle.current).not.toBeNull();

    act(() => {
      handle.current?.setSubject({ kind: "MARKET_BREADTH", symbol: "NVDA" });
      handle.current?.resetView();
    });
    expect(container.textContent).toBe("");

    // **Held, not dropped** — `setHighlight`'s own division one component
    // over: the first frame this region draws is drawn for the claim it was
    // told about while there was nothing to draw it on.
    rerender(<ComparisonRegion attached ref={handle} />);
    expect(sentenceOf(container)).toContain("market breadth");
  });

  it("clears with the same method it sets with", async () => {
    stubFetch(() => Promise.resolve(barSeriesFixtureResponse("full")));
    const handle = createRef<ComparisonChartHandle>();
    const { container } = render(<ComparisonRegion attached ref={handle} />);

    // Every first paint: nothing selected, and the region says so rather than
    // guessing at a row.
    expect(sentenceOf(container)).toBe(NO_STEP_SELECTED);

    act(() => {
      handle.current?.setSubject({ kind: "PRICE_MOVE", symbol: "NVDA" });
    });
    await waitFor(() => {
      expect(chartOf(container)).not.toBeNull();
    });

    // **One nullable argument rather than a pair**: the path that clears is the
    // path that sets, which is what stops the clearing being the one that gets
    // forgotten.
    act(() => {
      handle.current?.setSubject(null);
    });
    expect(chartOf(container)).toBeNull();
    expect(sentenceOf(container)).toBe(NO_STEP_SELECTED);
  });

  it("re-mounts the drawn picture on resetView, and leaves a sentence alone", async () => {
    stubFetch(() => Promise.resolve(barSeriesFixtureResponse("full")));
    const handle = createRef<ComparisonChartHandle>();
    const { container } = render(<ComparisonRegion attached ref={handle} />);

    act(() => {
      handle.current?.setSubject({ kind: "PRICE_MOVE", symbol: "NVDA" });
    });
    await waitFor(() => {
      expect(chartOf(container)).not.toBeNull();
    });
    const before = chartOf(container);

    act(() => {
      handle.current?.resetView();
    });
    await waitFor(() => {
      expect(chartOf(container)).not.toBeNull();
    });

    // **A different element, which is the whole mechanism**: the drawn subtree
    // is re-keyed, so the component holding the request re-mounts and the held
    // (`stale`) answer on screen is dropped. There is no pan and no zoom on
    // this plot to reset — see the method's own docblock.
    expect(chartOf(container)).not.toBe(before);

    // And it is scoped to the picture: a state drawing a sentence has no view
    // to reset, and pressing it there changes nothing at all.
    act(() => {
      handle.current?.setSubject({ kind: "MARKET_BREADTH", symbol: "NVDA" });
    });
    const sentence = sentenceOf(container);
    act(() => {
      handle.current?.resetView();
    });
    expect(sentenceOf(container)).toBe(sentence);
  });

  it("takes a typed value rather than a finding or an id", () => {
    const handle = createRef<ComparisonChartHandle>();
    render(<ComparisonRegion attached ref={handle} />);

    // Story 8.5's Gate 1 decision 5, as a compile error rather than as prose:
    // a handle taking a finding id would have to reach into the route's own
    // event log to resolve it, and a handle taking a `WireFinding` would make
    // this region a decoder. Declared and never called — `finding.test.ts`'
    // own convention, where the assertion IS that `tsc -b` fails on the line
    // the directive marks.
    const refused = () => {
      // @ts-expect-error — a finding id is not a comparison subject.
      handle.current?.setSubject("finding-3");
    };
    expect(typeof refused).toBe("function");
  });
});
