// `InvestigationChecklist`, driven by plain `ChecklistState` fixtures — the
// same convention `FeedIndicator.test.tsx` states for its own marker: a
// shape is a CSS class this level does not assert on, and what a test CAN
// see is text, structure (an `<svg>` appears only for `complete` and, since
// Task 7.5.1, `failed` — `Marker`'s own two shapes are not svg) and
// the live region's own content. Shape-level verification (dashed vs. ring,
// in greyscale) is this component's own stories file and the browser suite.

import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type {
  ChecklistState,
  ChecklistStepView,
} from "../../investigations/index.js";
import {
  BREADTH_EVIDENCE,
  CONNECTION_LOST_SENTENCE,
  REFUSAL_EVIDENCE,
} from "../../investigations/index.js";
import { investigationPath } from "../../routes/paths.js";
// **A router around every render in this file since Task 8.1.3**, aliased to
// `render` so the forty-odd call sites below are unchanged: the component now
// draws a `<Link>` whenever `investigationId` is present, and `test-render.ts`'s
// own rule is that a component with a router dependency rendered bare throws.
// One import line rather than a sweep, and `renderWithContext` passes its router
// as Testing Library's `wrapper`, so the `rerender` test below still means what
// it says.
import { renderWithContext as render } from "../../test-render.js";
import {
  EVIDENCE_GROUP_LABEL,
  InvestigationChecklist,
  NOT_RUN_WORD,
  OPEN_INVESTIGATION_LABEL,
  SHOW_EVIDENCE_LABEL,
  STEP_FAILED_SENTENCE,
  SYNTHESIS_EYEBROW,
  TIMELINE_KEY_HINT,
  UNTRACKED_SUBJECT_SENTENCE,
} from "./InvestigationChecklist.js";
import styles from "./InvestigationChecklist.module.css";

const QUEUED: ChecklistState = {
  symbol: "NVDA",
  investigationId: undefined,
  steps: [
    {
      id: undefined,
      description: undefined,
      status: "queued",
      startedAt: undefined,
      completedAt: undefined,
      durationMs: undefined,
      claim: undefined,
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    },
  ],
  runState: "running",
  synthesis: undefined,
  connectionLost: false,
};

const RUNNING: ChecklistState = {
  symbol: "NVDA",
  investigationId: "inv-1",
  steps: [
    {
      id: "step-1",
      description: "Measure move",
      status: "running",
      startedAt: "2026-11-16T14:00:00.000Z",
      completedAt: undefined,
      durationMs: undefined,
      claim: undefined,
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    },
  ],
  runState: "running",
  synthesis: undefined,
  connectionLost: false,
};

const COMPLETED: ChecklistState = {
  symbol: "NVDA",
  investigationId: "inv-1",
  steps: [
    {
      id: "step-1",
      description: "Measure move",
      status: "completed",
      startedAt: "2026-11-16T14:00:00.000Z",
      completedAt: "2026-11-16T14:00:00.120Z",
      durationMs: 120,
      claim: "Traded at 184.52 on 12,480 shares in the latest bar",
      confidence: "SUPPORTED",
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    },
  ],
  runState: "completed",
  synthesis: undefined,
  connectionLost: false,
};

const DROPPED: ChecklistState = {
  ...RUNNING,
  connectionLost: true,
};

describe("InvestigationChecklist", () => {
  it("renders nothing visible before any press — Done-when 2", () => {
    // The `Investigate` button itself is NOT this component's: it lives in
    // `Region`'s own `meta` slot (`SecurityExplorer.tsx`), so a reader who
    // has never pressed it sees the live region's empty text node and
    // nothing else here.
    const { container } = render(
      <InvestigationChecklist
        checklist={undefined}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector(`.${String(styles.checklist)}`)).toBeNull();
  });

  it("renders a queued row with held room, no svg, no duration", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={QUEUED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(container.querySelector("svg")).toBeNull();
    expect(container.querySelectorAll(`.${String(styles.row)}`)).toHaveLength(
      1,
    );
  });

  it("publishes each row's own status as `data-step` — the hook the browser suite scopes to", () => {
    // Task 7.2.7. A row carries no role and no accessible name, so with seven
    // of them a browser spec has nothing semantic to count or to scope a
    // per-step duration assertion to. Asserted here as well as there
    // because this is the cheap level: a renamed attribute would otherwise
    // surface as a five-minute browser run going red.
    const mixed: ChecklistState = {
      ...RUNNING,
      steps: [...COMPLETED.steps, ...RUNNING.steps, ...QUEUED.steps],
    };

    const { container } = render(
      <InvestigationChecklist
        checklist={mixed}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(
      [...container.querySelectorAll("[data-step]")].map((row) =>
        row.getAttribute("data-step"),
      ),
    ).toStrictEqual(["completed", "running", "queued"]);
  });

  it("renders a running row under the cover threshold with no breathing class", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={RUNNING}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(screen.getByText("Measure move")).toBeTruthy();
    expect(container.querySelector("svg")).toBeNull();
    const row = container.querySelector(`.${String(styles.row)}`);
    // The one assertion in this file that reaches for a CSS class rather
    // than semantic content — deliberately, because this is this task's
    // own found regression: the breathing ground was wired to
    // `step.status === "running"` alone, which breathed on EVERY running
    // row regardless of how long it had been running. `pastCoverThreshold`
    // is the only thing that may gate `.running`.
    expect(row?.className).not.toContain(styles.running);
  });

  it("adds the breathing class ONLY once pastCoverThreshold is true, never from status alone", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={RUNNING}
        announcement="Measure move running"
        pastCoverThreshold
        subjectUntracked={false}
      />,
    );

    const row = container.querySelector(`.${String(styles.row)}`);
    expect(row?.className).toContain(styles.running);
  });

  it("never applies the breathing class to a queued or completed row, however pastCoverThreshold is set", () => {
    for (const checklist of [QUEUED, COMPLETED]) {
      const { container, unmount } = render(
        <InvestigationChecklist
          checklist={checklist}
          announcement=""
          pastCoverThreshold
          subjectUntracked={false}
        />,
      );
      const row = container.querySelector(`.${String(styles.row)}`);
      expect(row?.className).not.toContain(styles.running);
      unmount();
    }
  });

  it("renders the completed row with the check icon and the real duration", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement="Measure move complete, 120 ms"
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(screen.getByText("Measure move")).toBeTruthy();
    expect(screen.getByText("120 ms")).toBeTruthy();
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("renders the dropped-stream sentence in place of the last known row", () => {
    render(
      <InvestigationChecklist
        checklist={DROPPED}
        announcement={CONNECTION_LOST_SENTENCE}
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    // Twice: once in the row (replacing the step's own description) and
    // once in the live region, which carries the identical sentence.
    expect(screen.getAllByText(CONNECTION_LOST_SENTENCE)).toHaveLength(2);
    // The step's own description is replaced, not shown beside the sentence.
    expect(screen.queryByText("Measure move")).toBeNull();
  });

  it("holds a persistent role=status live region carrying exactly the announcement prop", () => {
    const { rerender } = render(
      <InvestigationChecklist
        checklist={RUNNING}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    const region = screen.getByRole("status");
    expect(region.textContent).toBe("");

    rerender(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement="Measure move complete, 120 ms"
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    // The SAME element, never unmounted — `BarSeriesPanel`/`ChartReading`'s
    // own shape: a region added at the same moment as its first
    // announcement is not reliably read by every screen reader.
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toBe("Measure move complete, 120 ms");
  });

  it("the live region is present even with no checklist at all", () => {
    render(
      <InvestigationChecklist
        checklist={undefined}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(screen.getByRole("status")).toBeTruthy();
  });
});

describe("the claim and its confidence mark (Tasks 7.3.1, 7.3.2)", () => {
  /** The claim line of the one completed row in {@link COMPLETED}. The whole
   * line rather than the sentence alone, because the mark and the claim share
   * one `<p>` — which is the structure under test. */
  const claimLine = () => {
    const line = screen
      .getAllByText(/Traded at 184\.52/u)
      .find((element) => element.tagName === "P");
    if (line === undefined) throw new Error("expected a claim line");
    return line;
  };

  it("draws the claim as a second line on a row that has one", () => {
    render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(claimLine().textContent).toContain(
      "Traded at 184.52 on 12,480 shares in the latest bar",
    );
  });

  it("leads the claim with the confidence mark, spoken in its long form and separated by a real space", () => {
    // **The space is the assertion, and it is the defect this product has
    // already repaired twice** (`ScoreBand`'s figure, `AbnormalMove`'s
    // percentile cell): the separation on screen is a flex `gap`, which a
    // screen reader cannot see, so without the explicit `{" "}` a listener
    // hears `SUPPORTEDTraded at 184.52…`. Asserted as the CONCATENATION the
    // whole line hands a screen reader rather than per element.
    render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(claimLine().textContent).toBe(
      "Confidence: SUPPORTED Traded at 184.52 on 12,480 shares in the latest bar",
    );
  });

  it("draws the claim with no mark where the confidence is one this bundle does not know", () => {
    // A reachable, correct state rather than a defect: the decoder drops an
    // unrecognised level without dropping the claim with it, so the claim is
    // what the reader came for and the mark is absent rather than guessed.
    render(
      <InvestigationChecklist
        checklist={{
          ...COMPLETED,
          steps: COMPLETED.steps.map((step) => ({
            ...step,
            confidence: undefined,
          })),
        }}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(claimLine().textContent).toBe(
      "Traded at 184.52 on 12,480 shares in the latest bar",
    );
  });

  it("draws NOTHING where a row has no claim — absent rather than empty", () => {
    // ADR 0029's rule at the clause level: a queued row, a running row and an
    // `inapplicable` step each have nothing to say, so there is no reserved
    // room and no `NBSP` here. The growth that costs is Task 7.3.2's layout
    // question rather than this task's to hide from.
    const { container } = render(
      <InvestigationChecklist
        checklist={QUEUED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    const row = container.querySelector(`.${styles.row ?? ""}`);
    if (row === null) throw new Error("expected a row");
    // Three paragraphs — glyph, description, duration — and no fourth.
    expect(row.querySelectorAll("p")).toHaveLength(2);
  });

  it("adds ZERO focusable elements and ZERO click handlers to a row — AC 7", () => {
    // **The structural assertion AC 7 asks for rather than a sentence in a
    // record.** No evidence panel, no finding card and no click-to-focus
    // interaction exists: those are `PRODUCT_SPEC.md` §8.2's and Epic 8's by
    // citation, and the easiest way to ship them early by accident is one
    // `onClick`.
    const { container } = render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    // **Scoped to the LIST since Task 8.1.3**, which is what AC 7 was ever
    // about: this component now draws exactly one anchor — the workspace link,
    // outside the `<ul>` entirely — so a whole-container count would read 1 and
    // say nothing about whether a row grew a handler. The row is still the
    // subject; the scope is now stated rather than implied.
    //
    // **And since Task 8.2.3 this list-level clause holds only while
    // `showEvidence` is off, which is the default and is what every call site
    // but `/investigations/:id` passes.** Story 8.2's evidence disclosure adds
    // one real, deliberate focusable to a row — a chevron toggle in a fourth
    // grid column, Gate 1's own decision — so the row's keyboard surface is
    // **no longer** permanently empty. That is a scoped exception rather than a
    // regression of AC 7: what that criterion was written to prevent is the
    // CLAIM becoming pressable (a next author reaching for *click the mark to
    // see the evidence*), and the clause below asserting exactly that is
    // unchanged and now carries the weight. The toggle's own absence here, and
    // its presence with `showEvidence`, are both asserted in this file's own
    // `showEvidence` block.
    const list = container.querySelector("ul");
    if (list === null) throw new Error("expected the checklist list");
    expect(
      list.querySelectorAll(
        'a, button, input, select, textarea, [tabindex], [role="button"]',
      ),
    ).toHaveLength(0);

    const claim = claimLine();
    expect(claim.tagName).toBe("P");
    expect(claim.getAttribute("tabindex")).toBeNull();
    expect(claim.getAttribute("role")).toBeNull();

    // **And nothing inside the claim line either, which is the half the
    // confidence mark added** (Task 7.3.2). The mark is three `<span>`s; a
    // next author reaching for *click the mark to see the evidence* would add
    // the first interactive element this row has ever had.
    expect(
      claim.querySelectorAll(
        "a, button, input, select, textarea, [tabindex], [role]",
      ),
    ).toHaveLength(0);

    // A click handler is not readable from the DOM — React delegates at the
    // root and sets no attribute — so what is asserted instead is that
    // clicking and keying every element in the row leaves the markup
    // byte-identical. That catches the handler a next author would actually
    // write (one that opens or focuses something) and not one that only calls
    // out; the tags above are the rest of the claim.
    const before = container.innerHTML;
    // Every element in the LIST, for the reason above — the workspace anchor
    // outside it is a real destination and clicking it is supposed to do
    // something.
    for (const element of list.querySelectorAll("*")) {
      fireEvent.click(element);
      fireEvent.keyDown(element, { key: "Enter" });
    }

    expect(container.innerHTML).toBe(before);
  });
});

describe("the list structure (Task 7.3.3, AC 12)", () => {
  it("is a <ul> of <li>s, so a browse-mode screen reader announces a list and an item count", () => {
    const mixed: ChecklistState = {
      ...RUNNING,
      steps: [...COMPLETED.steps, ...RUNNING.steps, ...QUEUED.steps],
    };

    render(
      <InvestigationChecklist
        checklist={mixed}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    const list = screen.getByRole("list");
    expect(list.tagName).toBe("UL");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    for (const item of items) expect(item.tagName).toBe("LI");
  });

  it("is still a <li> for the dropped-connection row", () => {
    render(
      <InvestigationChecklist
        checklist={DROPPED}
        announcement={CONNECTION_LOST_SENTENCE}
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("a second press's stale claim (Task 7.3.3, AC 11)", () => {
  const STALE_COMPLETED: ChecklistState = {
    ...COMPLETED,
    steps: COMPLETED.steps.map((step) => ({
      ...step,
      status: "queued",
      stale: true,
    })),
  };

  it("draws a stale claim with the dimming class, and a fresh one without it", () => {
    const { container: staleContainer } = render(
      <InvestigationChecklist
        checklist={STALE_COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );
    const staleClaim = staleContainer.querySelector(`.${String(styles.claim)}`);
    expect(staleClaim?.className).toContain(styles.claimStale);

    const { container: freshContainer } = render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );
    const freshClaim = freshContainer.querySelector(`.${String(styles.claim)}`);
    expect(freshClaim?.className).not.toContain(styles.claimStale);
  });

  it("still draws the claim's text and confidence word while stale — AC 11's own wording, nothing hidden", () => {
    render(
      <InvestigationChecklist
        checklist={STALE_COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(
      screen.getByText(/Traded at 184\.52/u, { selector: "p" }).textContent,
    ).toBe(
      "Confidence: SUPPORTED Traded at 184.52 on 12,480 shares in the latest bar",
    );
  });
});

describe("an inapplicable row (Task 7.3.5, AC 3)", () => {
  const INAPPLICABLE: ChecklistState = {
    ...COMPLETED,
    steps: COMPLETED.steps.map((step) => ({
      ...step,
      claim: "Sector comparison — it is the sector benchmark itself",
      confidence: undefined,
    })),
  };

  it("draws the inapplicability's own sentence, with NO confidence mark at all", () => {
    render(
      <InvestigationChecklist
        checklist={INAPPLICABLE}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(
      screen.getByText(/it is the sector benchmark itself/u).textContent,
    ).toBe("Sector comparison — it is the sector benchmark itself");
    // No `ConfidenceMark` at all — not even a dimmed or stale one. `because`
    // is a structural fact, never evidence, and AC 3's own refusal to let
    // it collapse onto `UNKNOWN` means there is no level to draw here.
    expect(screen.queryByText("Confidence:")).toBeNull();
  });
});

// **An untracked subject — Task 7.4.4, Done-when 4's second half.**
//
// `get_related_securities` refuses an untracked security outright
// (`related-securities.ts`' `untrackedRefusal`, Task 7.4.1), so no
// `WORKSPACE_COMMAND` is ever sent and `/`'s topology does not react at all.
// Without this sentence that absence is indistinguishable from the feature
// being broken — ADR 0029's rule arriving at a refusal rather than at a figure.
describe("a failed row (Task 7.5.1)", () => {
  const FAILED: ChecklistState = {
    symbol: "NVDA",
    investigationId: "inv-1",
    steps: [
      {
        id: "step-1",
        description: "Measure move",
        status: "completed",
        startedAt: "2026-11-30T13:59:59.900Z",
        completedAt: "2026-11-30T14:00:00.000Z",
        durationMs: 100,
        claim: "Traded at 184.52 on 12,480 shares in the latest bar",
        confidence: "SUPPORTED",
        evidence: undefined,
        findingId: undefined,
        findingType: undefined,
        comparedWith: undefined,
        stale: false,
      },
      {
        id: "step-2",
        description: "Compare against sector benchmark",
        status: "failed",
        startedAt: "2026-11-30T14:00:00.000Z",
        completedAt: "2026-11-30T14:00:00.012Z",
        durationMs: 12,
        claim: undefined,
        confidence: undefined,
        evidence: undefined,
        findingId: undefined,
        findingType: undefined,
        comparedWith: undefined,
        stale: false,
      },
      {
        id: undefined,
        description: undefined,
        status: "queued",
        startedAt: undefined,
        completedAt: undefined,
        durationMs: undefined,
        claim: undefined,
        confidence: undefined,
        evidence: undefined,
        findingId: undefined,
        findingType: undefined,
        comparedWith: undefined,
        stale: false,
      },
    ],
    runState: "completed",
    synthesis: undefined,
    connectionLost: false,
  };

  const renderFailed = () =>
    render(
      <InvestigationChecklist
        checklist={FAILED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

  it("draws its own sentence, and nothing from the thrown error", () => {
    // The backend sends `reason: "tool-threw"` and no prose at all — one home
    // for the sentence (ADR 0029), and the standing rule that a thrown message
    // never reaches a client. Asserted by identity against the exported
    // constant rather than by re-typing the string.
    renderFailed();

    expect(screen.getByText(STEP_FAILED_SENTENCE)).toBeTruthy();
    expect(document.body.textContent).not.toContain("tool-threw");
  });

  it("does NOT restate the description the row already draws above it", () => {
    // Settled on this task's own review. The first draft composed the
    // sentence from `step.description`, so the row read `Compare against
    // sector benchmark` over `Compare against sector benchmark — failed.` —
    // one fact with two homes on one row. The `inapplicable` sentence beside
    // it does not repeat the description either.
    const { container } = renderFailed();
    const failedRow = container.querySelector('[data-step="failed"]');

    expect(
      failedRow?.textContent.match(/Compare against sector benchmark/gu),
    ).toHaveLength(1);
  });

  it("draws NO confidence mark — there is no claim to grade", () => {
    const { container } = renderFailed();

    // `ConfidenceMark` is the only thing in this row that carries that class.
    expect(container.textContent).not.toContain("SUPPORTED, ");
    const failedRow = container.querySelector('[data-step="failed"]');
    expect(failedRow?.querySelectorAll("p")).toHaveLength(3);
  });

  it("tells the failed row from the completed one by SHAPE, with no colour anywhere", () => {
    // This product's standing rule: colour is never the sole encoding. The
    // two statuses that draw an `<svg>` must draw DIFFERENT path data —
    // asserted comparatively rather than against a literal, so redrawing
    // either glyph in `Icon.tsx` does not falsify this test.
    const { container } = renderFailed();

    const completedPath = container
      .querySelector('[data-step="completed"] svg path')
      ?.getAttribute("d");
    const failedPath = container
      .querySelector('[data-step="failed"] svg path')
      ?.getAttribute("d");

    expect(completedPath).toBeTruthy();
    expect(failedPath).toBeTruthy();
    expect(failedPath).not.toBe(completedPath);
    // No inline colour on either glyph's wrapper — the glyph inherits
    // `currentColor` and nothing here spends the price or anomaly ramp.
    expect(container.innerHTML).not.toMatch(/style="[^"]*color/u);
  });

  it("publishes `failed` as the row's own `data-step`, beside its neighbours", () => {
    const { container } = renderFailed();

    expect(
      [...container.querySelectorAll("[data-step]")].map((row) =>
        row.getAttribute("data-step"),
      ),
    ).toStrictEqual(["completed", "failed", "queued"]);
  });

  it("never breathes, however pastCoverThreshold is set — only a RUNNING step does", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={FAILED}
        announcement=""
        pastCoverThreshold
        subjectUntracked={false}
      />,
    );

    expect(
      container.querySelector(`[data-step="failed"].${String(styles.running)}`),
    ).toBeNull();
  });

  it("adds zero focusable elements and zero handlers — no `Retry?`, struck at Gate 1", () => {
    // Retry is out of this story's scope entirely (`STORY.md`'s own "Out of
    // scope"), and the easiest way to ship it by accident is one button.
    const { container } = renderFailed();

    const failedRow = container.querySelector('[data-step="failed"]');
    expect(failedRow?.querySelectorAll("button, a, [tabindex]")).toHaveLength(
      0,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/retry/iu)).toBeNull();
  });

  it("says the same thing on a row whose description this browser never saw", () => {
    // Reachable in principle: `STEP_FAILED` is keyed on a `stepId`, and
    // `updateStep`'s own earliest-placeholder clause can land it on a row
    // whose `STEP_STARTED` this browser never saw (a replayed stream joined
    // mid-run). A sentence that names no step needs no fallback for it, which
    // is one state fewer than the composed draft had.
    const { container } = render(
      <InvestigationChecklist
        checklist={{
          ...FAILED,
          steps: FAILED.steps.map((step) =>
            step.status === "failed"
              ? { ...step, description: undefined }
              : step,
          ),
        }}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    const failedRow = container.querySelector('[data-step="failed"]');
    expect(failedRow?.textContent).toContain(STEP_FAILED_SENTENCE);
    expect(failedRow?.textContent).not.toContain("undefined");
  });
});

describe("the untracked-subject sentence (Task 7.4.4)", () => {
  it("states why the related-securities answer is absent", () => {
    render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked
      />,
    );

    const said = screen.getByText(UNTRACKED_SUBJECT_SENTENCE);
    expect(said.tagName).toBe("P");
    // It is a standing fact about the security on screen, not an event: the
    // live region above has exactly one subject and this is not it.
    expect(said.getAttribute("role")).toBeNull();
    expect(said.closest('[role="status"]')).toBeNull();
  });

  it("says nothing for a tracked subject — which is 516 of 516 securities", () => {
    render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(screen.queryByText(UNTRACKED_SUBJECT_SENTENCE)).toBeNull();
    expect(
      document.querySelector('[data-investigation="untracked"]'),
    ).toBeNull();
  });

  it("says nothing before any press, however untracked the subject is", () => {
    // ADR 0029 both ways: a sentence about a step's outcome where no run has
    // happened is an account of something that did not occur. This component
    // renders NOTHING at all before a press (Done-when 2, Task 7.1.4) and this
    // sentence does not break that.
    const { container } = render(
      <InvestigationChecklist
        checklist={undefined}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked
      />,
    );

    expect(screen.queryByText(UNTRACKED_SUBJECT_SENTENCE)).toBeNull();
    expect(container.querySelectorAll("p")).toHaveLength(1);
  });
});

// --------------------------------------------------------------------------
// Task 7.5.3 — the run-level sentence, and `not run` on the rows that never
// started. AC 8's own "distinguishable at a glance" is a VISUAL claim and is
// not what these assert: they hold the words and the structure, and this
// task's `pnpm probe` sweep is the acceptance evidence for the picture.
// --------------------------------------------------------------------------

/**
 * The held space the duration column reserves from first paint, spelled as an
 * escape so *held room* and *empty* are visibly different in an assertion.
 *
 * **It is U+0020, and the constant it mirrors is called `NBSP`** — found by
 * this test failing when it was written as a real no-break space, U+00A0
 * (Task 7.5.3). The component's own `NBSP`
 * has been an ordinary ASCII space since Task 7.1.4; the name is wrong rather
 * than the behaviour, and it is left alone here rather than renamed inside
 * somebody else's shipped constant. Noted so the next reader does not spend
 * the same minute on it.
 */
const NBSP_HELD = " ";

/** `completed` rows, then `failed`, then `queued` — the shape a sequential
 * orchestrator actually leaves behind. */
const runShaped = (
  runState: ChecklistState["runState"],
  completed: number,
  failed: number,
  queued: number,
): ChecklistState => ({
  symbol: "NVDA",
  investigationId: "inv-1",
  runState,
  synthesis: undefined,
  connectionLost: false,
  steps: [
    ...Array.from({ length: completed }, (_, index) => ({
      id: `done-${String(index)}`,
      description: "Measure move",
      status: "completed" as const,
      startedAt: "2026-11-30T14:00:00.000Z",
      completedAt: "2026-11-30T14:00:00.003Z",
      durationMs: 3,
      claim: "Traded at 184.52 on 12,480 shares in the latest bar",
      confidence: "SUPPORTED" as const,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    })),
    ...Array.from({ length: failed }, (_, index) => ({
      id: `failed-${String(index)}`,
      description: "Compare against sector benchmark",
      status: "failed" as const,
      startedAt: "2026-11-30T14:00:00.003Z",
      completedAt: "2026-11-30T14:00:00.015Z",
      durationMs: 12,
      claim: undefined,
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    })),
    ...Array.from({ length: queued }, () => ({
      id: undefined,
      description: undefined,
      status: "queued" as const,
      startedAt: undefined,
      completedAt: undefined,
      durationMs: undefined,
      claim: undefined,
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    })),
  ],
});

const drawOutcome = (checklist: ChecklistState) => {
  const { container } = render(
    <InvestigationChecklist
      checklist={checklist}
      announcement=""
      pastCoverThreshold={false}
      subjectUntracked={false}
    />,
  );
  return {
    container,
    outcome: container.querySelector('[data-investigation="outcome"]'),
  };
};

describe("the run-level outcome sentence (Task 7.5.3)", () => {
  it("draws nothing at all while the run is still going", () => {
    expect(drawOutcome(runShaped("running", 2, 0, 4)).outcome).toBeNull();
  });

  it("draws nothing for a run where every step completed — the ordinary case is unchanged", () => {
    expect(drawOutcome(runShaped("completed", 6, 0, 0)).outcome).toBeNull();
  });

  it("states the count and the failures where some steps failed", () => {
    expect(
      drawOutcome(runShaped("completed", 5, 1, 0)).outcome?.textContent,
    ).toBe("5 of 6 steps completed, 1 failed.");
  });

  it("agrees with its own count at two failures", () => {
    expect(
      drawOutcome(runShaped("completed", 4, 2, 0)).outcome?.textContent,
    ).toBe("4 of 6 steps completed, 2 failed.");
  });

  it("states that none could answer where every step failed", () => {
    expect(
      drawOutcome(runShaped("completed", 0, 6, 0)).outcome?.textContent,
    ).toBe("None of the 6 steps could answer.");
  });

  it("states how far a stopped run got", () => {
    expect(
      drawOutcome(runShaped("cancelled", 3, 0, 3)).outcome?.textContent,
    ).toBe("Stopped after 3 of 6 steps.");
  });

  it("counts the step that finished anyway — the narrower cancelled race", () => {
    expect(
      drawOutcome(runShaped("cancelled", 4, 0, 2)).outcome?.textContent,
    ).toBe("Stopped after 4 of 6 steps.");
  });

  it("says a stopped run also lost a step where it did", () => {
    expect(
      drawOutcome(runShaped("cancelled", 3, 1, 2)).outcome?.textContent,
    ).toBe("Stopped after 4 of 6 steps, 1 failed.");
  });

  it("says FAILED rather than STOPPED where the orchestrator itself threw", () => {
    expect(drawOutcome(runShaped("failed", 4, 0, 2)).outcome?.textContent).toBe(
      "The investigation failed after 4 of 6 steps.",
    );
  });

  it("is a plain paragraph, outside the live region and outside the list", () => {
    // The live region is visually hidden and speaks once; this is the drawn
    // rendering of the same string. A sentence inside the `<ul>` would be a
    // eighth list item to a browse-mode reader counting seven steps.
    const { outcome } = drawOutcome(runShaped("cancelled", 3, 0, 3));

    expect(outcome?.tagName).toBe("P");
    expect(outcome?.getAttribute("role")).toBeNull();
    expect(outcome?.closest('[role="status"]')).toBeNull();
    expect(outcome?.closest("ul")).toBeNull();
    expect(outcome?.closest("li")).toBeNull();
  });

  it("adds no focusable element and no handler — there is no `Retry?`, struck at Gate 1", () => {
    const { container, outcome } = drawOutcome(runShaped("completed", 5, 1, 0));

    // **No `<button>` anywhere, and the only anchor is Task 8.1.3's own
    // workspace link** — the sentence itself still carries nothing focusable,
    // which is what this test was written about. `Retry?` would be a button.
    expect(container.querySelectorAll("button, [tabindex]")).toHaveLength(0);
    expect(container.querySelectorAll("a")).toHaveLength(1);
    expect(outcome?.querySelectorAll("button, a, [tabindex]")).toHaveLength(0);
    expect(outcome?.getAttribute("tabindex")).toBeNull();
  });

  it("says nothing before any press", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={undefined}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(
      container.querySelector('[data-investigation="outcome"]'),
    ).toBeNull();
  });
});

describe("`not run` in the duration column (Task 7.5.3)", () => {
  const durations = (container: HTMLElement) =>
    [...container.querySelectorAll(`.${String(styles.duration)}`)].map(
      (cell) => cell.textContent,
    );

  it("marks every never-started row on a stopped run, and only those", () => {
    const { container } = drawOutcome(runShaped("cancelled", 2, 0, 4));

    expect(durations(container)).toStrictEqual([
      "3 ms",
      "3 ms",
      NOT_RUN_WORD,
      NOT_RUN_WORD,
      NOT_RUN_WORD,
      NOT_RUN_WORD,
    ]);
  });

  it("marks them on a failed run too", () => {
    const { container } = drawOutcome(runShaped("failed", 1, 0, 5));

    expect(
      durations(container).filter((text) => text === NOT_RUN_WORD),
    ).toHaveLength(5);
  });

  it("leaves a queued row on a RUNNING run holding room, which is what it exists to be told apart from", () => {
    const { container } = drawOutcome(runShaped("running", 2, 0, 4));

    expect(durations(container)).toStrictEqual([
      "3 ms",
      "3 ms",
      NBSP_HELD,
      NBSP_HELD,
      NBSP_HELD,
      NBSP_HELD,
    ]);
  });

  it("leaves the duration of a step that ran alone, however the run ended", () => {
    const { container } = drawOutcome(runShaped("cancelled", 1, 1, 4));

    expect(durations(container).slice(0, 2)).toStrictEqual(["3 ms", "12 ms"]);
  });

  it("spends no colour on it — the WORD is the encoding, the ink only agrees", () => {
    // Structural rather than a colour assertion, which no test at this level
    // can make: the class is applied, and the stylesheet's own declaration is
    // a single achromatic ink. A greyscale look is the probe's job.
    const { container } = drawOutcome(runShaped("cancelled", 1, 0, 5));
    const marked = container.querySelectorAll(`.${String(styles.notRun)}`);

    expect(marked).toHaveLength(5);
    for (const cell of marked) {
      expect(cell.classList.contains(String(styles.duration))).toBe(true);
    }
  });

  it("is told apart from a row still waiting by the word alone — both draw the same marker", () => {
    // The dashed marker is deliberately unchanged: the row genuinely never
    // ran, so inventing a fifth glyph for it would be a second encoding of a
    // fact the sentence beneath already states. The consequence is that the
    // word is the WHOLE difference, which is what this asserts.
    const stopped = drawOutcome(runShaped("cancelled", 1, 0, 5));
    const stoppedQueued = stopped.container.querySelectorAll(
      '[data-step="queued"]',
    );

    expect(stoppedQueued).toHaveLength(5);
    for (const row of stoppedQueued) {
      expect(row.querySelector("svg")).toBeNull();
      expect(row.textContent).toContain(NOT_RUN_WORD);
    }
  });
});

// --------------------------------------------------------------------------
// Task 8.1.3 — the door into `/investigations/:id`. Story 8.1's AC 1, and the
// Done-when list's first three items. Item 4 (does the row wrap at any of the
// four widths) is a VISUAL claim no test at this level can make and is this
// task's own `pnpm probe` sweep.
// --------------------------------------------------------------------------

describe("the workspace link (Task 8.1.3)", () => {
  const link = () => document.querySelector('[data-investigation="open"]');

  const draw = (checklist: ChecklistState | undefined) =>
    render(
      <InvestigationChecklist
        checklist={checklist}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

  it("is suppressed when the caller is itself the destination — Task 8.1.4", () => {
    // `/investigations/:id` rebuilds its checklist from the very run it is
    // addressed by, so `investigationId !== undefined` is always true there and
    // the link resolved to the page already on screen. The caller answers *am I
    // the destination*; this component cannot ask.
    render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        suppressWorkspaceLink
      />,
    );

    expect(link()).toBeNull();
    expect(screen.queryByText(OPEN_INVESTIGATION_LABEL)).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    // And nothing else goes with it: the rows and the run's own claim are
    // untouched, which is what makes this a suppressed link rather than a
    // suppressed component.
    expect(screen.getAllByRole("listitem").length).toBeGreaterThan(0);
  });

  it("draws the link when the prop is omitted, which is every other caller", () => {
    // The default is *show the door*, so `SecurityExplorer`'s own call site and
    // the forty-odd fixtures in this file are unchanged by Task 8.1.4. Asserted
    // rather than assumed: a default that flipped would make the link vanish
    // from the one surface it exists for, with nothing red.
    draw(COMPLETED);

    expect(link()).not.toBeNull();
    expect(
      screen.getByRole("link", { name: OPEN_INVESTIGATION_LABEL }),
    ).toBeTruthy();
  });

  it("is absent from the DOM before any press at all", () => {
    draw(undefined);

    expect(link()).toBeNull();
    expect(screen.queryByText(OPEN_INVESTIGATION_LABEL)).toBeNull();
  });

  it("is absent — not disabled — while the id has not arrived", () => {
    // Done-when 1's own distinction. `QUEUED` is the optimistic first paint:
    // seven rows and no `investigationId`, because the `POST` has not resolved
    // and no event has landed. There is no address to go to, so there is no
    // control at all rather than a dead one reserving a tab stop.
    draw(QUEUED);

    expect(link()).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("appears on a STILL-RUNNING investigation the moment the id exists", () => {
    // The key behaviour: it does not wait for a terminal state. The workspace
    // replays from `?from=0` and continues live, so there is nothing to wait
    // for — and `RUNNING` here is one step in, mid-run.
    draw(RUNNING);

    const anchor = screen.getByRole("link", {
      name: OPEN_INVESTIGATION_LABEL,
    });
    expect(anchor.tagName).toBe("A");
    expect(anchor.getAttribute("aria-disabled")).toBeNull();
    expect(anchor.hasAttribute("disabled")).toBe(false);
  });

  it("resolves its href through `investigationPath`, encoding included", () => {
    // Asserted against the shipped builder rather than a typed-out string, so
    // a change to the address shape cannot leave this test agreeing with a
    // stale spelling. The second case is the one `investigationPath`'s own
    // `encodeURIComponent` exists for.
    draw(RUNNING);
    expect(screen.getByRole("link").getAttribute("href")).toBe(
      investigationPath("inv-1"),
    );

    const { unmount } = draw({ ...RUNNING, investigationId: "a b/c" });
    unmount();

    draw({ ...RUNNING, investigationId: "a b/c" });
    const hrefs = screen
      .getAllByRole("link")
      .map((anchor) => anchor.getAttribute("href"));
    expect(hrefs).toContain(investigationPath("a b/c"));
    expect(investigationPath("a b/c")).toBe("/investigations/a%20b%2Fc");
  });

  it("carries exactly the label this task settled, and no second spelling", () => {
    draw(COMPLETED);

    expect(screen.getByRole("link").textContent).toBe(OPEN_INVESTIGATION_LABEL);
    // Not `View evidence` (no evidence exists until Story 8.2) and not
    // `Details` (which names nothing) — `STORY.md`'s own wording.
    expect(document.body.textContent).not.toMatch(/view evidence|details/iu);
  });

  it("survives every terminal state of the run, and the connection-lost one", () => {
    // Done-when 3. A stopped or partly-failed investigation is openable
    // exactly as a completed one is: the terminal arms and `connectionLost`
    // all leave `investigationId` exactly where it is, and only a NEW press
    // (`resetForNewRun`) clears it — which is a different investigation with a
    // different address.
    const states: readonly ChecklistState[] = [
      runShaped("completed", 6, 0, 0),
      runShaped("completed", 5, 1, 0),
      runShaped("cancelled", 3, 0, 3),
      runShaped("failed", 4, 0, 2),
      DROPPED,
    ];

    for (const checklist of states) {
      const { unmount } = draw(checklist);
      const anchor = screen.getByRole("link", {
        name: OPEN_INVESTIGATION_LABEL,
      });
      expect(anchor.getAttribute("href")).toBe(investigationPath("inv-1"));
      unmount();
    }
  });

  it("is the LAST thing in the component, after both sentences", () => {
    // The outcome sentence and the untracked sentence are qualifications of
    // the rows; the way out comes after everything there is to read.
    const { container } = render(
      <InvestigationChecklist
        checklist={runShaped("cancelled", 3, 0, 3)}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked
      />,
    );

    // `[data-investigation]` rather than `p[data-investigation]`: the two
    // sentences carry the attribute on their own `<p>`, and the link carries it
    // on the `<a>` inside its line box.
    const order = [
      ...container.querySelectorAll("ul, [data-investigation]"),
    ].map((element) => element.getAttribute("data-investigation") ?? "list");

    expect(order).toStrictEqual(["list", "outcome", "untracked", "open"]);
  });

  it("is a plain anchor outside the list and outside the live region", () => {
    draw(COMPLETED);

    const anchor = screen.getByRole("link");
    expect(anchor.closest("ul")).toBeNull();
    expect(anchor.closest("li")).toBeNull();
    // Never spoken as part of the run's own progress: the live region has
    // exactly one subject and a destination is not it.
    expect(anchor.closest('[role="status"]')).toBeNull();
    // One anchor on this surface, not one per row.
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("goes away again when a second press resets the id", () => {
    const { rerender } = render(
      <InvestigationChecklist
        checklist={COMPLETED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );
    expect(screen.getByRole("link")).toBeTruthy();

    rerender(
      <InvestigationChecklist
        checklist={{ ...COMPLETED, investigationId: undefined }}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(screen.queryByRole("link")).toBeNull();
  });
});

// **The evidence disclosure** (Task 8.2.3) — on only where `showEvidence` is
// passed, which per Gate 1 is `/investigations/:id` alone.
//
// Every state below carries a REAL evidence view: `BREADTH_EVIDENCE` and
// `REFUSAL_EVIDENCE` are built by running real facts through
// `createEvidencedFinding`/`createUnevidencedFinding` → `toWireFinding` → the
// real decoder → the real reducer, so nothing here hand-types a wire object.
describe("the evidence disclosure (Task 8.2.3)", () => {
  const BASE: ChecklistStepView = {
    id: "step-1",
    description: "Measure move",
    status: "completed",
    startedAt: "2026-11-16T14:00:00.000Z",
    completedAt: "2026-11-16T14:00:00.120Z",
    durationMs: 120,
    claim: undefined,
    confidence: "SUPPORTED",
    evidence: undefined,
    findingId: undefined,
    findingType: undefined,
    comparedWith: undefined,
    stale: false,
  };

  const EVIDENCED: ChecklistState = {
    symbol: "NVDA",
    investigationId: "inv-1",
    steps: [
      {
        ...BASE,
        id: "step-breadth",
        description: "Measure market breadth",
        claim: "334 up, 165 down, 2 flat of 501 measured on 2026-09-11",
        evidence: BREADTH_EVIDENCE,
      },
      {
        ...BASE,
        id: "step-volume",
        description: "Measure volume anomaly",
        claim: "Volume rate — no stored distribution to rank against",
        confidence: "UNKNOWN",
        evidence: REFUSAL_EVIDENCE["no-distribution"],
      },
      {
        // A `STEP_FAILED` row: a step that threw mints no finding at all, so it
        // carries neither evidence nor a refusal word.
        ...BASE,
        id: "step-correlation",
        description: "Measure correlation with the market",
        status: "failed",
        claim: undefined,
        confidence: undefined,
        evidence: undefined,
      },
    ],
    runState: "completed",
    synthesis: undefined,
    connectionLost: false,
  };

  it("draws NOTHING new with `showEvidence` off — the security page's own call site (Done-when 2)", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={EVIDENCED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    const list = container.querySelector("ul");
    if (list === null) throw new Error("expected the checklist list");
    expect(list.querySelectorAll("button")).toHaveLength(0);
    // The fourth grid column is not declared either, which is what keeps the
    // three shipped areas byte-identical there.
    expect(
      container.querySelectorAll(`.${String(styles.rowDisclosable)}`),
    ).toHaveLength(0);
    expect(container.textContent).not.toContain("market-overview-pass");
  });

  it("grows one toggle per row that has something to disclose, and none on a failed row", () => {
    render(
      <InvestigationChecklist
        checklist={EVIDENCED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
      />,
    );

    // Two of the three rows: the evidenced one and the refused one. **Not** the
    // failed one — it has no finding and therefore nothing to disclose, which is
    // an absence this task preserves rather than a case it adds.
    const toggles = screen.getAllByRole("button");
    expect(toggles).toHaveLength(2);

    const failedRow = document.querySelector('[data-step="failed"]');
    expect(failedRow?.querySelectorAll("button")).toHaveLength(0);
  });

  it("names each toggle from its own step's description", () => {
    render(
      <InvestigationChecklist
        checklist={EVIDENCED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
      />,
    );

    expect(
      screen.getByRole("button", {
        name: `${SHOW_EVIDENCE_LABEL} Measure market breadth`,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: `${SHOW_EVIDENCE_LABEL} Measure volume anomaly`,
      }),
    ).toBeTruthy();
  });

  it("reveals that row's own evidence on a press, and only that row's", () => {
    render(
      <InvestigationChecklist
        checklist={EVIDENCED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
      />,
    );

    const breadth = screen.getByRole("button", {
      name: `${SHOW_EVIDENCE_LABEL} Measure market breadth`,
    });
    expect(breadth.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(breadth);

    expect(breadth.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("market-overview-pass:breadth")).toBeTruthy();
    // The refused row beside it is untouched — no shared state, and a card is a
    // property of the row rather than of the list.
    expect(screen.queryByText(/recorded no evidence/)).toBeNull();
  });

  it("lets two rows be open at once, and closes each on its own press", () => {
    render(
      <InvestigationChecklist
        checklist={EVIDENCED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
      />,
    );

    const [breadth, volume] = screen.getAllByRole("button");
    if (breadth === undefined || volume === undefined) {
      throw new Error("expected two toggles");
    }

    fireEvent.click(breadth);
    fireEvent.click(volume);

    expect(screen.getByText("market-overview-pass:breadth")).toBeTruthy();
    expect(screen.getByText(/recorded no evidence/)).toBeTruthy();

    fireEvent.click(breadth);

    expect(screen.queryByText("market-overview-pass:breadth")).toBeNull();
    expect(screen.getByText(/recorded no evidence/)).toBeTruthy();
  });

  it("points `aria-controls` at a panel that exists while shut", () => {
    // A reference that dangles while collapsed is a promise about *move to
    // controlled element* nothing can keep — so the panel stays in the DOM,
    // hidden, and this is the assertion that says so.
    render(
      <InvestigationChecklist
        checklist={EVIDENCED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
      />,
    );

    const breadth = screen.getByRole("button", {
      name: `${SHOW_EVIDENCE_LABEL} Measure market breadth`,
    });
    const controlled = breadth.getAttribute("aria-controls");
    if (controlled === null) throw new Error("expected an aria-controls");

    const panel = document.getElementById(controlled);
    expect(panel).not.toBeNull();
    expect(panel?.hasAttribute("hidden")).toBe(true);

    fireEvent.click(breadth);
    expect(document.getElementById(controlled)?.hasAttribute("hidden")).toBe(
      false,
    );
  });

  it("leaves the CLAIM line with zero focusable elements, with the disclosure on", () => {
    // AC 7's own surviving clause (see the note on the AC 7 test above): the
    // toggle is a deliberate, scoped exception in a column of its own, and the
    // claim itself is still a `<p>` with nothing in it a key press can reach.
    const { container } = render(
      <InvestigationChecklist
        checklist={EVIDENCED}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
      />,
    );

    const claim = container.querySelector(`.${String(styles.claim)}`);
    if (claim === null) throw new Error("expected a claim line");
    expect(claim.tagName).toBe("P");
    expect(claim.getAttribute("tabindex")).toBeNull();
    expect(claim.getAttribute("role")).toBeNull();
    expect(
      claim.querySelectorAll(
        "a, button, input, select, textarea, [tabindex], [role]",
      ),
    ).toHaveLength(0);
  });
});

/**
 * **The timeline arm** (Task 8.4.1) — the ordering, the roving list, the key
 * fix and the dropped-row recovery.
 *
 * Its own `describe` rather than the forty tests above, because every test in
 * it passes `timeline` and every one of them would read as an assertion about
 * the security page's checklist if it sat beside theirs. The security page's
 * own arm is asserted here too, once, as the absence it is.
 */
describe("InvestigationChecklist — the timeline", () => {
  const STEP: ChecklistStepView = {
    id: "step-a",
    description: "A step",
    status: "completed",
    startedAt: "2026-11-16T14:00:00.000Z",
    completedAt: "2026-11-16T14:00:00.120Z",
    durationMs: 120,
    claim: "Something was measured",
    confidence: "SUPPORTED",
    evidence: undefined,
    findingId: undefined,
    findingType: undefined,
    comparedWith: undefined,
    stale: false,
  };

  const SEEDED: ChecklistStepView = {
    ...STEP,
    id: undefined,
    description: undefined,
    status: "queued",
    startedAt: undefined,
    completedAt: undefined,
    durationMs: undefined,
    claim: undefined,
    confidence: undefined,
  };

  /** Three steps whose queue order and start order deliberately disagree: the
   * second step started first, and the third never started at all. */
  const OUT_OF_ORDER: ChecklistState = {
    symbol: "NVDA",
    investigationId: "inv-1",
    steps: [
      {
        ...STEP,
        id: "step-a",
        description: "Second to start",
        startedAt: "2026-11-16T14:00:02.000Z",
      },
      {
        ...STEP,
        id: "step-b",
        description: "First to start",
        startedAt: "2026-11-16T14:00:01.000Z",
      },
      { ...SEEDED, description: "Never started" },
    ],
    runState: "running",
    synthesis: undefined,
    connectionLost: false,
  };

  /** Two rows that can each disclose, for the chevron test below — this
   * describe's own, because the fixture of that name in the evidence block
   * above is scoped to a different one. */
  const DISCLOSABLE: ChecklistState = {
    ...OUT_OF_ORDER,
    steps: [
      {
        ...STEP,
        id: "step-a",
        description: "First",
        evidence: BREADTH_EVIDENCE,
      },
      {
        ...STEP,
        id: "step-b",
        description: "Second",
        evidence: BREADTH_EVIDENCE,
      },
    ],
  };

  const descriptions = (container: HTMLElement): readonly string[] =>
    [...container.querySelectorAll(`.${String(styles.description)}`)].map(
      (row) => row.textContent,
    );

  const stepRows = (container: HTMLElement): readonly HTMLElement[] => [
    ...container.querySelectorAll<HTMLElement>("li[data-step-key]"),
  ];

  /** The three step rows of {@link OUT_OF_ORDER} in drawn order, as a tuple
   * rather than an indexed read — `noUncheckedIndexedAccess` makes every
   * `rows[n]` a possibly-`undefined` this file may not assert away. */
  function threeRows(
    container: HTMLElement,
  ): readonly [HTMLElement, HTMLElement, HTMLElement] {
    const [first, middle, last] = stepRows(container);
    if (first === undefined || middle === undefined || last === undefined) {
      throw new Error("expected three step rows");
    }
    return [first, middle, last];
  }

  /** `.focus()` outside `act` leaves this hook's own `setFocused` unflushed,
   * so the DOM a test then reads is the one from before the stop moved —
   * `fireEvent` flushes for the key tests and nothing flushes for a bare
   * focus. */
  const focusRow = (row: HTMLElement) => {
    act(() => {
      row.focus();
    });
  };

  const timeline = (checklist: ChecklistState) => (
    <InvestigationChecklist
      checklist={checklist}
      announcement=""
      pastCoverThreshold={false}
      subjectUntracked={false}
      showEvidence
      timeline
    />
  );

  it("orders rows by `startedAt`, queued steps last in queue order — AC 1", () => {
    const { container } = render(timeline(OUT_OF_ORDER));

    expect(descriptions(container)).toStrictEqual([
      "First to start",
      "Second to start",
      "Never started",
    ]);
  });

  it("leaves the security page's own checklist in QUEUE order — the prop's whole point", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={OUT_OF_ORDER}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(descriptions(container)).toStrictEqual([
      "Second to start",
      "First to start",
      "Never started",
    ]);
    // And no stop on any row there: `tabIndex` is `undefined`, so the
    // attribute is not rendered at all and nothing can find a row by key.
    expect(stepRows(container)).toHaveLength(0);
    expect(container.querySelectorAll("li[tabindex]")).toHaveLength(0);
  });

  it("gives the list exactly one stop, on the first row, and `-1` to the rest — AC 2", () => {
    const { container } = render(timeline(OUT_OF_ORDER));

    expect(
      stepRows(container).map((row) => row.getAttribute("tabindex")),
    ).toStrictEqual(["0", "-1", "-1"]);
    // And every one of them carries the class the inset focus ring hangs off
    // — a CSS-Modules class-name typo is completely silent otherwise, which
    // is the one thing nothing in `pnpm verify` can see.
    expect(
      container.querySelectorAll(`.${String(styles.rowTimeline)}`),
    ).toHaveLength(3);
  });

  it("moves the stop with the reader, so Tab returns to where they were", () => {
    const { container } = render(timeline(OUT_OF_ORDER));
    const [, middle] = threeRows(container);

    focusRow(middle);

    expect(
      stepRows(container).map((row) => row.getAttribute("tabindex")),
    ).toStrictEqual(["-1", "0", "-1"]);
  });

  it("walks Down and Up and CLAMPS at both ends, never wrapping — AC 2", () => {
    const { container } = render(timeline(OUT_OF_ORDER));
    const [first, middle, last] = threeRows(container);

    focusRow(first);
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(middle);

    fireEvent.keyDown(middle, { key: "ArrowDown" });
    expect(document.activeElement).toBe(last);

    // **Clamped at the bottom** — a sequence of steps is not a ring.
    fireEvent.keyDown(last, { key: "ArrowDown" });
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(last, { key: "ArrowUp" });
    expect(document.activeElement).toBe(middle);

    fireEvent.keyDown(middle, { key: "ArrowUp" });
    expect(document.activeElement).toBe(first);

    // **And at the top.**
    fireEvent.keyDown(first, { key: "ArrowUp" });
    expect(document.activeElement).toBe(first);
  });

  it("leaves every other key to the browser, `Tab` and `Space` included", () => {
    const { container } = render(timeline(OUT_OF_ORDER));
    const [first] = threeRows(container);

    focusRow(first);
    for (const key of ["Tab", " ", "Home", "End", "ArrowLeft", "ArrowRight"]) {
      fireEvent.keyDown(first, { key });
      expect(document.activeElement).toBe(first);
    }
  });

  /**
   * **The latent defect this task fixes, reproduced before it is fixed.**
   *
   * `Row` was keyed `step.id ?? index` from Task 7.1.4 until now. `step.id`
   * arrives from `undefined` at `queued → running` (`updateStep`'s own
   * `STEP_STARTED` clause), so the key CHANGES at exactly that transition and
   * React unmounts the `<li>` and mounts a new one in its place — taking the
   * focus the old node held with it. It was invisible for three stories only
   * because no row had anything focusable on it; this story puts a stop on
   * every row, which is what makes it reachable.
   *
   * The old key cannot be exercised through the shipped component any more, so
   * the mechanism is reproduced directly, on the same two keyings over the same
   * two renders. Both halves are real assertions: the first proves the drop
   * happens, the second proves the queue position prevents it, and the second
   * is then asserted again on the shipped component in the test below.
   */
  it("REPRODUCES the old `key={step.id ?? index}` focus drop, and proves the queue position fixes it", () => {
    function List({
      id,
      keyed,
    }: {
      readonly id: string | undefined;
      readonly keyed: "old" | "new";
    }) {
      return (
        <ul>
          {[{ id, description: "Measure price anomaly" }].map((step, index) => (
            <li key={keyed === "old" ? (step.id ?? index) : index} tabIndex={0}>
              {step.description}
            </li>
          ))}
        </ul>
      );
    }

    // **The old key.** A queued row (no `id`) keys on `0`; the same row
    // `running` keys on `"step-1"`.
    const old = render(<List id={undefined} keyed="old" />);
    const before = old.container.querySelector<HTMLElement>("li");
    if (before === null) throw new Error("expected a row");
    focusRow(before);
    expect(document.activeElement).toBe(before);

    old.rerender(<List id="step-1" keyed="old" />);

    expect(document.activeElement).toBe(document.body);

    // **The new key.** The queue position is `0` in both renders, so React
    // patches the node it already has and the focus on it is never disturbed.
    const fixed = render(<List id={undefined} keyed="new" />);
    const row = fixed.container.querySelector<HTMLElement>("li");
    if (row === null) throw new Error("expected a row");
    focusRow(row);
    expect(document.activeElement).toBe(row);

    fixed.rerender(<List id="step-1" keyed="new" />);

    expect(document.activeElement).toBe(row);
    expect(document.activeElement).not.toBe(document.body);
  });

  it("keeps a focused row's focus through its own `queued → running → completed` transitions — AC 4", () => {
    // The same reading Story 6.4 used to prove its own recovery:
    // `document.activeElement` through a live transition, not a claim about
    // reconciliation.
    const seeded: ChecklistState = {
      symbol: "NVDA",
      investigationId: "inv-1",
      steps: [SEEDED, SEEDED],
      runState: "running",
      synthesis: undefined,
      connectionLost: false,
    };

    const { container, rerender } = render(timeline(seeded));
    const [, watched] = stepRows(container);
    if (watched === undefined) throw new Error("expected two step rows");
    focusRow(watched);
    expect(document.activeElement).toBe(watched);

    const started: ChecklistStepView = {
      ...SEEDED,
      id: "step-2",
      description: "Measure volume anomaly",
      status: "running",
      startedAt: "2026-11-16T14:00:01.000Z",
    };

    rerender(timeline({ ...seeded, steps: [SEEDED, started] }));
    expect(document.activeElement).toBe(watched);
    expect(document.activeElement).not.toBe(document.body);

    rerender(
      timeline({
        ...seeded,
        steps: [SEEDED, { ...started, status: "completed", durationMs: 42 }],
      }),
    );

    expect(document.activeElement).toBe(watched);
    expect(document.activeElement).not.toBe(document.body);
  });

  it("recovers focus to a surviving step when the dropped-connection row swaps under it", () => {
    // The one row swap the key fix does NOT cover: `connectionLost` replaces
    // the last row's subtree with one carrying no `tabIndex` and no step key,
    // so the element a reader is standing on stops being a stop while staying
    // connected — `InvestigationRun.tsx`'s own two-part reading.
    const { container, rerender } = render(timeline(OUT_OF_ORDER));
    const [, , dropped] = threeRows(container);

    focusRow(dropped);
    expect(document.activeElement).toBe(dropped);

    rerender(timeline({ ...OUT_OF_ORDER, connectionLost: true }));

    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.getAttribute("data-step-key")).toBe("1");
    expect(screen.getByText(CONNECTION_LOST_SENTENCE)).toBeTruthy();
  });

  it("recovers to the panel box when no step row survives at all", () => {
    const one: ChecklistState = {
      ...OUT_OF_ORDER,
      steps: [{ ...STEP, description: "The only step" }],
    };

    const { container, rerender } = render(
      <section tabIndex={0} data-box="panel">
        {timeline(one)}
      </section>,
    );

    const [only] = stepRows(container);
    if (only === undefined) throw new Error("expected one step row");
    focusRow(only);

    rerender(
      <section tabIndex={0} data-box="panel">
        {timeline({ ...one, connectionLost: true })}
      </section>,
    );

    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.getAttribute("data-box")).toBe("panel");
  });

  it("does not move the stop when focus lands on a row's evidence chevron", () => {
    // A focus inside a row that is not the row itself keeps the row's own
    // stop, which is what makes `Tab` out of a disclosure return to the list
    // rather than to the top of it.
    const { container } = render(timeline(DISCLOSABLE));
    const [, second] = stepRows(container);
    if (second === undefined) throw new Error("expected two step rows");

    focusRow(second);
    const toggle = second.querySelector<HTMLElement>("button");
    if (toggle === null) throw new Error("expected a disclosure toggle");
    act(() => {
      toggle.focus();
    });

    expect(second.getAttribute("tabindex")).toBe("0");
    // And an arrow pressed from there is not this group's business.
    fireEvent.keyDown(toggle, { key: "ArrowDown" });
    expect(document.activeElement).toBe(toggle);
  });

  /**
   * **`Enter`, `Escape` and the card they reach** (Task 8.4.2, Story 8.4's
   * AC 3).
   *
   * Its own nested block rather than forty tests up, for the same reason the
   * timeline has one: every assertion here is about a surface that passes both
   * `showEvidence` and `timeline`, and `/securities/:symbol` passes neither.
   */
  describe("Enter and Escape (Task 8.4.2)", () => {
    /** The two rows of {@link DISCLOSABLE}, which each have a card. */
    function twoRows(
      container: HTMLElement,
    ): readonly [HTMLElement, HTMLElement] {
      const [first, second] = stepRows(container);
      if (first === undefined || second === undefined) {
        throw new Error("expected two step rows");
      }
      return [first, second];
    }

    /** A row's own disclosed card, found the way a listener would — through
     * the chevron's `aria-controls` rather than through a class, so this
     * never asserts against an element the control does not actually name. */
    function cardOf(row: HTMLElement): HTMLElement {
      const controlled = row
        .querySelector("button")
        ?.getAttribute("aria-controls");
      const card =
        controlled === undefined || controlled === null
          ? null
          : document.getElementById(controlled);
      if (card === null) throw new Error("expected an evidence card");
      return card;
    }

    it("takes the chevron out of the tab order without removing it", () => {
      const { container } = render(timeline(DISCLOSABLE));
      const [first] = twoRows(container);
      const toggle = first.querySelector("button");
      if (toggle === null) throw new Error("expected a disclosure toggle");

      // **`-1`, not absent** — still in the DOM, still carrying the pair that
      // tells a listener the state and names the panel.
      expect(toggle.getAttribute("tabindex")).toBe("-1");
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(toggle.getAttribute("aria-controls")).not.toBeNull();
      // And still clickable by pointer, which is the path this does not touch.
      fireEvent.click(toggle);
      expect(toggle.getAttribute("aria-expanded")).toBe("true");
    });

    it("leaves the security page's own chevron a sequential stop", () => {
      // The one surface where the chevron is still the only thing on the row a
      // key press can reach — removing it there would leave that page's
      // evidence openable by pointer alone.
      render(
        <InvestigationChecklist
          checklist={DISCLOSABLE}
          announcement=""
          pastCoverThreshold={false}
          subjectUntracked={false}
          showEvidence
        />,
      );

      for (const toggle of screen.getAllByRole("button")) {
        expect(toggle.getAttribute("tabindex")).toBeNull();
      }
    });

    it("opens a shut card on `Enter` and moves focus into it — AC 3", () => {
      const { container } = render(timeline(DISCLOSABLE));
      const [first] = twoRows(container);
      const card = cardOf(first);

      focusRow(first);
      expect(card.hasAttribute("hidden")).toBe(true);

      fireEvent.keyDown(first, { key: "Enter" });

      // One visible state, two gestures: this is byte-for-byte what a pointer
      // click on the chevron produces, plus the focus move.
      expect(card.hasAttribute("hidden")).toBe(false);
      expect(first.querySelector("button")?.getAttribute("aria-expanded")).toBe(
        "true",
      );
      expect(document.activeElement).toBe(card);
      // And only that row's — a card is a property of the row, not the list.
      expect(cardOf(twoRows(container)[1]).hasAttribute("hidden")).toBe(true);
    });

    it("moves focus in without touching the state when the card is already open", () => {
      const { container } = render(timeline(DISCLOSABLE));
      const [first] = twoRows(container);
      const toggle = first.querySelector("button");
      if (toggle === null) throw new Error("expected a disclosure toggle");

      fireEvent.click(toggle);
      focusRow(first);
      expect(document.activeElement).toBe(first);

      fireEvent.keyDown(first, { key: "Enter" });

      expect(document.activeElement).toBe(cardOf(first));
      // Not toggled shut — `Enter` is the way IN, never a second toggle.
      expect(toggle.getAttribute("aria-expanded")).toBe("true");
    });

    it("is a silent no-op on a step with nothing to disclose", () => {
      // `OUT_OF_ORDER`'s rows carry no evidence at all, so there is no card,
      // no chevron and nothing for a press to reach. Nothing is drawn and
      // nothing is announced — the absence was already visible before the
      // press, as `ToggleReserve`'s own empty slot.
      const { container } = render(timeline(OUT_OF_ORDER));
      const [first] = threeRows(container);
      focusRow(first);

      const before = container.innerHTML;
      const notPrevented = fireEvent.keyDown(first, { key: "Enter" });

      expect(container.innerHTML).toBe(before);
      expect(document.activeElement).toBe(first);
      expect(container.querySelectorAll('[role="group"]')).toHaveLength(0);
      // **Not swallowed either** — there is no default to prevent, and
      // consuming the key would make an absence feel like a failure.
      expect(notPrevented).toBe(true);
    });

    it("returns focus to the row on `Escape` from inside the card, leaving it OPEN — AC 3", () => {
      const { container } = render(timeline(DISCLOSABLE));
      const [first] = twoRows(container);

      focusRow(first);
      fireEvent.keyDown(first, { key: "Enter" });
      const card = cardOf(first);
      expect(document.activeElement).toBe(card);

      fireEvent.keyDown(card, { key: "Escape" });

      expect(document.activeElement).toBe(first);
      // **Still open.** Closing on exit would make the visible state depend on
      // how the reader left.
      expect(card.hasAttribute("hidden")).toBe(false);
      expect(first.querySelector("button")?.getAttribute("aria-expanded")).toBe(
        "true",
      );
    });

    it("closes an open card on a second `Escape`, taken on the row", () => {
      // The only keyboard path to shut a card now the chevron has left the tab
      // order — and the reader stays exactly where they were.
      const { container } = render(timeline(DISCLOSABLE));
      const [first] = twoRows(container);

      focusRow(first);
      fireEvent.keyDown(first, { key: "Enter" });
      fireEvent.keyDown(cardOf(first), { key: "Escape" });
      fireEvent.keyDown(first, { key: "Escape" });

      expect(cardOf(first).hasAttribute("hidden")).toBe(true);
      expect(first.querySelector("button")?.getAttribute("aria-expanded")).toBe(
        "false",
      );
      expect(document.activeElement).toBe(first);
    });

    it("leaves `Escape` to bubble where there is nothing open", () => {
      const { container } = render(timeline(DISCLOSABLE));
      const [first] = twoRows(container);
      focusRow(first);

      // Neither `preventDefault` nor `stopPropagation` — a decision rather
      // than an omission, so a surrounding surface may one day answer it.
      expect(fireEvent.keyDown(first, { key: "Escape" })).toBe(true);
      expect(document.activeElement).toBe(first);
    });

    it("names the card and keeps it off the sequential tab order", () => {
      const { container } = render(timeline(DISCLOSABLE));
      const [first] = twoRows(container);
      const card = cardOf(first);

      expect(card.getAttribute("tabindex")).toBe("-1");
      expect(card.getAttribute("role")).toBe("group");
      expect(card.getAttribute("aria-label")).toBe(
        `${EVIDENCE_GROUP_LABEL} First`,
      );
      // It gains no live region of its own (AC 5) — see the audit below.
      expect(card.getAttribute("aria-live")).toBeNull();
      expect(card.querySelectorAll("[aria-live], [role=status]")).toHaveLength(
        0,
      );
    });

    it("describes the three keys once, on the list, and only on the timeline", () => {
      const { container } = render(timeline(DISCLOSABLE));

      const described = container
        .querySelector("ul")
        ?.getAttribute("aria-describedby");
      if (described === undefined || described === null) {
        throw new Error("expected the list to name its key hint");
      }
      expect(document.getElementById(described)?.textContent).toBe(
        TIMELINE_KEY_HINT,
      );
      // One home, named once — not seven copies, one per row.
      expect(screen.getAllByText(TIMELINE_KEY_HINT)).toHaveLength(1);
    });

    it("draws no key hint on the security page, where the keys do nothing", () => {
      const { container } = render(
        <InvestigationChecklist
          checklist={DISCLOSABLE}
          announcement=""
          pastCoverThreshold={false}
          subjectUntracked={false}
          showEvidence
        />,
      );

      expect(container.textContent).not.toContain("Up and Down move");
      expect(
        container.querySelector("ul")?.getAttribute("aria-describedby"),
      ).toBeNull();
    });
  });

  /**
   * **AC 5 — the live region keeps exactly one voice** (Task 8.4.2).
   *
   * Confirmed rather than built: `EvidenceLedger` has no live region, no role
   * and no handler of its own, and `use-investigation-replay.ts`'s own
   * `announcement` docblock argues at length against a per-step sentence. What
   * was missing was anything that FAILS when a second writer appears, which a
   * reading of either file cannot be — so this walks the whole keyboard model
   * and asserts the region's text never moves.
   *
   * Nothing here adds a per-step completion announcement, and that is a
   * decision struck at Gate 1 rather than a gap: reversing it would
   * re-introduce the transcript Task 7.3.3 already replaced with a summary one
   * surface over.
   */
  describe("the live region stays the run's own single writer — AC 5", () => {
    const SPOKEN = "Stopped after 1 of 2 steps.";

    const spoken = (container: HTMLElement): string | null =>
      container.querySelector('[role="status"]')?.textContent ?? null;

    it("says the same thing through an arrow, an Enter and both Escapes", () => {
      const { container } = render(
        <InvestigationChecklist
          checklist={DISCLOSABLE}
          announcement={SPOKEN}
          pastCoverThreshold={false}
          subjectUntracked={false}
          showEvidence
          timeline
        />,
      );

      const [first, second] = stepRows(container);
      if (first === undefined || second === undefined) {
        throw new Error("expected two step rows");
      }
      expect(spoken(container)).toBe(SPOKEN);

      focusRow(first);
      fireEvent.keyDown(first, { key: "ArrowDown" });
      expect(document.activeElement).toBe(second);
      expect(spoken(container)).toBe(SPOKEN);

      fireEvent.keyDown(second, { key: "Enter" });
      expect(spoken(container)).toBe(SPOKEN);

      const controlled = second
        .querySelector("button")
        ?.getAttribute("aria-controls");
      const card =
        controlled === undefined || controlled === null
          ? null
          : document.getElementById(controlled);
      if (card === null) throw new Error("expected an evidence card");
      expect(document.activeElement).toBe(card);
      expect(spoken(container)).toBe(SPOKEN);

      fireEvent.keyDown(card, { key: "Escape" });
      expect(spoken(container)).toBe(SPOKEN);

      fireEvent.keyDown(second, { key: "Escape" });
      expect(spoken(container)).toBe(SPOKEN);
    });

    it("has exactly one live region on the whole surface, open card included", () => {
      // The structural half: a second `role="status"`, an `aria-live` anywhere,
      // or a `role="alert"` inside the ledger all fail here — which is what a
      // reading of `EvidenceLedger.tsx` cannot do for a later author.
      const { container } = render(
        <InvestigationChecklist
          checklist={DISCLOSABLE}
          announcement={SPOKEN}
          pastCoverThreshold={false}
          subjectUntracked={false}
          showEvidence
          timeline
        />,
      );

      const [first] = stepRows(container);
      if (first === undefined) throw new Error("expected a step row");
      focusRow(first);
      fireEvent.keyDown(first, { key: "Enter" });

      expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
      expect(container.querySelectorAll("[aria-live]")).toHaveLength(0);
      expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);
      // And the one that exists is the component's own first element, never
      // one inside a row — a region added with its content is not reliably
      // announced at all.
      expect(
        container.querySelector('[role="status"]')?.closest("li"),
      ).toBeNull();
    });
  });

  /**
   * **AC 7 — `not run` and the run-level sentence survive all of this** (Task
   * 8.4.2).
   *
   * Neither this task nor 8.4.1 touches `describeRunOutcome` or
   * `stepNeverRan`, so both should be unchanged — and *should be* is the claim
   * a test exists to replace. The reordering is the live risk: `stepNeverRan`
   * and the dropped-row sentence are both **positional**, and the timeline
   * draws the rows in a different order from the array they read.
   */
  describe("a stopped run through the timeline — AC 7", () => {
    const durations = (container: HTMLElement): readonly (string | null)[] =>
      [...container.querySelectorAll(`.${String(styles.duration)}`)].map(
        (cell) => cell.textContent,
      );

    it("marks every never-started row and states how far a cancelled run got", () => {
      const { container } = render(timeline(runShaped("cancelled", 2, 0, 4)));

      // Two that ran, in start order, then the four that never did — in their
      // own queue order, which is the order the pipeline would have run them.
      expect(durations(container)).toStrictEqual([
        "3 ms",
        "3 ms",
        NOT_RUN_WORD,
        NOT_RUN_WORD,
        NOT_RUN_WORD,
        NOT_RUN_WORD,
      ]);
      expect(
        container.querySelector('[data-investigation="outcome"]')?.textContent,
      ).toBe("Stopped after 2 of 6 steps.");
    });

    it("keeps the failed row's own duration and counts it in the sentence", () => {
      const { container } = render(timeline(runShaped("cancelled", 3, 1, 2)));

      expect(durations(container)).toStrictEqual([
        "3 ms",
        "3 ms",
        "3 ms",
        "12 ms",
        NOT_RUN_WORD,
        NOT_RUN_WORD,
      ]);
      expect(
        container.querySelector('[data-investigation="outcome"]')?.textContent,
      ).toBe("Stopped after 4 of 6 steps, 1 failed.");
    });

    it("draws the partially-failed sentence and no `not run` at all", () => {
      const { container } = render(timeline(runShaped("completed", 5, 1, 0)));

      expect(durations(container)).not.toContain(NOT_RUN_WORD);
      expect(
        container.querySelector('[data-investigation="outcome"]')?.textContent,
      ).toBe("5 of 6 steps completed, 1 failed.");
    });

    it("still draws the sentence outside the list and outside the live region", () => {
      const { container } = render(timeline(runShaped("cancelled", 3, 0, 3)));
      const outcome = container.querySelector('[data-investigation="outcome"]');

      expect(outcome?.closest("ul")).toBeNull();
      expect(outcome?.closest('[role="status"]')).toBeNull();
      expect(outcome?.getAttribute("tabindex")).toBeNull();
    });
  });
});

// The composed claim's block — Task 8.6.4, Story 8.6's exit criterion and
// AC 5. The treatment itself (a 2px `--rule-strong` left edge, zero colour,
// the reserved room) is a CSS class this level cannot see; what it CAN see is
// which surface draws it, what it says, where it sits in the tree, and where
// pressing a source control leaves `document.activeElement`.
describe("the composed claim (Task 8.6.4)", () => {
  const SYNTHESIS_CLAIM =
    "Semiconductors & Semiconductor Equipment — " +
    "the five-minute move ran with its day";

  const composed = (
    synthesis: ChecklistState["synthesis"],
  ): ChecklistState => ({
    symbol: "NVDA",
    investigationId: "inv-1",
    runState: "completed",
    connectionLost: false,
    synthesis,
    steps: [
      "Measure move",
      "Measure price anomaly",
      "Measure volume anomaly",
      "Compare against sector benchmark",
      "Calculate market breadth",
      "Calculate industry breadth",
      "Compare against the broad market",
    ].map((description, index) => ({
      id: `step-${String(index)}`,
      description,
      status: "completed" as const,
      startedAt: "2026-12-27T14:00:00.000Z",
      completedAt: "2026-12-27T14:00:00.001Z",
      durationMs: 1,
      claim: "Measured",
      confidence: "SUPPORTED" as const,
      evidence: undefined,
      findingId:
        index === 1
          ? "finding-price"
          : index === 5
            ? "finding-industry"
            : undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    })),
  });

  const SYNTHESIS: NonNullable<ChecklistState["synthesis"]> = {
    findingId: "finding-synthesis",
    claim: SYNTHESIS_CLAIM,
    confidence: "SUPPORTED",
    sourceFindingIds: ["finding-price", "finding-industry"],
    stale: false,
  };

  const workspace = (checklist: ChecklistState) => (
    <InvestigationChecklist
      checklist={checklist}
      announcement=""
      pastCoverThreshold={false}
      subjectUntracked={false}
      showEvidence
      timeline
      showSynthesis
    />
  );

  const block = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-investigation="synthesis"]');
  const sources = (container: HTMLElement) => [
    ...container.querySelectorAll<HTMLElement>(
      '[data-investigation="synthesis-source"]',
    ),
  ];

  /** One source control, or a thrown test — `!` is forbidden in this tree and
   * a silent `undefined` reaching `fireEvent` is a test that passes by doing
   * nothing. */
  const sourceAt = (container: HTMLElement, at: number): HTMLElement => {
    const control = sources(container)[at];
    if (control === undefined)
      throw new Error(`no source control at ${String(at)}`);
    return control;
  };

  it("draws the claim, the eyebrow and the confidence mark", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));

    expect(block(container)?.textContent).toContain(SYNTHESIS_CLAIM);
    expect(block(container)?.textContent).toContain(SYNTHESIS_EYEBROW);
    expect(block(container)?.textContent).toContain("SUPPORTED");
  });

  // **The whole of Gate 1's surface split**, and the prop's default is what
  // holds it: `/securities/:symbol` passes neither `timeline` nor this, and
  // its panel is unchanged to the element.
  it("draws NOTHING on a surface that does not ask for it", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={composed(SYNTHESIS)}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />,
    );

    expect(block(container)).toBeNull();
    expect(sources(container)).toHaveLength(0);
  });

  // First in the panel, above the `<ul>` — `AbnormalMove`'s own
  // summary-then-evidence order, and the one thing a reader's eye depends on.
  it("sits before the list and outside it", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));
    const drawn = block(container);
    const list = container.querySelector("ul");
    if (drawn === null || list === null)
      throw new Error("the block and the list must both be drawn");

    expect(drawn.closest("ul")).toBeNull();
    expect(
      drawn.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  // **A block, not a region** — ADR 0039 makes a named surface a tab stop
  // unconditionally, and a third stop landing BEFORE the rows is what this
  // shape exists to avoid. The two source controls are the only focusable
  // things it adds.
  it("adds no region, no heading and no stop of its own", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));
    const drawn = block(container);

    expect(drawn?.querySelector("h1, h2, h3, h4, h5, h6")).toBeNull();
    expect(drawn?.getAttribute("tabindex")).toBeNull();
    expect(drawn?.getAttribute("role")).toBeNull();
    expect(drawn?.closest("section")).toBeNull();
  });

  // The labels are each source step's own `description`, verbatim — one string
  // with two renderings, never a second spelling.
  it("labels each source control with its step's own description", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));

    expect(
      sources(container).map((control) => control.textContent),
    ).toStrictEqual(["Measure price anomaly", "Calculate industry breadth"]);
  });

  // **AC 5.** Focus moves; nothing is activated and nothing navigates.
  it("moves focus to the source step's own row — by queue position", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));
    act(() => {
      fireEvent.click(sourceAt(container, 0));
    });
    expect(document.activeElement?.getAttribute("data-step-key")).toBe("1");

    act(() => {
      fireEvent.click(sourceAt(container, 1));
    });
    expect(document.activeElement?.getAttribute("data-step-key")).toBe("5");
  });

  // The press lands on a row before any focus has happened anywhere, which is
  // the whole reason `useStepStop` learns its `<ul>` from a real `ref` rather
  // than from a `focus` event.
  it("reaches a row with no prior focus anywhere on the page", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));

    expect(document.activeElement).toBe(document.body);
    act(() => {
      fireEvent.click(sourceAt(container, 0));
    });

    expect(document.activeElement?.getAttribute("data-step-key")).toBe("1");
  });

  // **The sources are joined by FINDING ID, never by position** — the
  // synthesiser composes by `FindingType` for the same reason, and a pair keyed
  // on *the second and sixth rows* composes the wrong pair the day somebody
  // inserts a tool.
  it("follows the finding id when the rows are reordered", () => {
    const base = composed(SYNTHESIS);
    const reversed: ChecklistState = {
      ...base,
      steps: [...base.steps].reverse(),
    };
    const { container } = render(workspace(reversed));

    act(() => {
      fireEvent.click(sourceAt(container, 0));
    });

    expect(
      document.activeElement?.parentElement?.textContent ??
        document.activeElement?.textContent,
    ).toContain("Measure price anomaly");
  });

  // **Fixed arity**: the room is held whether or not anything draws in it, and
  // the room holds NOTHING mid-run — not even the eyebrow. An empty labelled
  // slot is a promise; empty room is just room.
  it("holds the room and draws no ink at all before a claim is composed", () => {
    const { container } = render(workspace(composed(undefined)));

    expect(block(container)).toBeNull();
    expect(sources(container)).toHaveLength(0);
    expect(
      container.querySelector(`.${styles.synthesisRoom ?? "synthesisRoom"}`),
    ).not.toBeNull();
  });

  // **Not before a press.** `checklist === undefined` renders nothing at all,
  // reserved room included — this component's own first rule.
  it("reserves no room at all before any press", () => {
    const { container } = render(
      <InvestigationChecklist
        checklist={undefined}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
        timeline
        showSynthesis
      />,
    );

    expect(
      container.querySelector(`.${styles.synthesisRoom ?? "synthesisRoom"}`),
    ).toBeNull();
  });

  // **A refused source is still a source.** Dropping a control when its step
  // refuses would make the navigation appear and disappear under a reader —
  // and this is the one state every gated machine is permanently in.
  it("draws both controls where both sources refused", () => {
    const refused = composed(SYNTHESIS);
    const { container } = render(
      workspace({
        ...refused,
        synthesis: { ...SYNTHESIS, confidence: "UNKNOWN" },
        steps: refused.steps.map((step) => ({
          ...step,
          claim: "nothing observed to measure",
          confidence: "UNKNOWN" as const,
        })),
      }),
    );

    expect(sources(container)).toHaveLength(2);
    expect(block(container)?.textContent).toContain("UNKNOWN");
  });

  // **It does not speak.** Story 8.4 narrowed this page to one live-region
  // writer and a second is the defect that story protected against.
  it("carries no live region of its own", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));
    const drawn = block(container);

    expect(drawn?.querySelector('[role="status"], [aria-live]')).toBeNull();
    expect(drawn?.closest('[role="status"]')).toBeNull();
  });

  // The acknowledgement on the two contributing rows is a weight step and
  // nothing else — asserted as *which rows carry the class*, because what a
  // weight looks like is not visible below a browser.
  it("marks exactly the two source rows and no others", () => {
    const { container } = render(workspace(composed(SYNTHESIS)));
    const marked = [
      ...container.querySelectorAll<HTMLElement>(
        `li .${styles.descriptionSource ?? "descriptionSource"}`,
      ),
    ];

    expect(marked.map((element) => element.textContent)).toStrictEqual([
      "Measure price anomaly",
      "Calculate industry breadth",
    ]);
  });
});
