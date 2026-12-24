import { describe, expect, expectTypeOf, it } from "vitest";

import type {
  CancelledStep,
  CompletedStep,
  FailedStep,
  Investigation,
  InvestigationEvent,
  InvestigationEventType,
  QueuedStep,
  RunningStep,
  Step,
  StepFailureReason,
  ToolOutcome,
} from "./investigation.js";
import {
  EXCESS_FACTOR_REFUSALS,
  EXCESS_MOVE_INAPPLICABILITIES,
} from "./excess-move.js";
import { PERCENTILE_REFUSALS } from "./return-baseline.js";
import { CORRELATION_REFUSALS } from "./return-correlation.js";
import {
  INVESTIGATION_EVENT_TYPES,
  INVESTIGATION_STATUSES,
  INVESTIGATION_STATUS_LABEL,
  STEP_FAILURE_REASONS,
  STEP_STATUSES,
  STEP_STATUS_LABEL,
  TERMINAL_EVENT_TYPES,
  TOOL_INAPPLICABILITIES,
  TOOL_NAMES,
  TOOL_REFUSALS,
  isInvestigationListResponse,
  isTerminalEventType,
  toInvestigationId,
  toStepId,
  toWireInvestigation,
  toWireInvestigationEvent,
  toWireInvestigationSummary,
  toWireStep,
} from "./investigation.js";
import type { Ticker } from "./ticker.js";

describe("InvestigationStatus and StepStatus", () => {
  it("are two separate vocabularies, not one shared union", () => {
    // Story 7.1's own Gate 1 found a draft that shared one union — `queued`
    // leaking onto an Investigation and `awaiting_user` onto a Step. This is
    // the regression test for that specific defect.
    expect(INVESTIGATION_STATUSES).not.toContain("queued");
    expect(STEP_STATUSES).not.toContain("awaiting_user");
  });

  it("totality-checked labels exist for every member of both vocabularies", () => {
    // The `satisfies Record<keyof T, …>` idiom — removing a status from
    // either vocabulary without also removing its label fails the build
    // here, naming the member, rather than leaving a presenter with a
    // runtime gap.
    for (const status of INVESTIGATION_STATUSES) {
      expect(INVESTIGATION_STATUS_LABEL[status]).toBeTypeOf("string");
    }
    for (const status of STEP_STATUSES) {
      expect(STEP_STATUS_LABEL[status]).toBeTypeOf("string");
    }
  });

  it("Investigation has five members, Step has five, and they differ", () => {
    expect(INVESTIGATION_STATUSES).toStrictEqual([
      "running",
      "awaiting_user",
      "completed",
      "failed",
      "cancelled",
    ]);
    expect(STEP_STATUSES).toStrictEqual([
      "queued",
      "running",
      "completed",
      "failed",
      "cancelled",
    ]);
  });
});

describe("Step", () => {
  const queued: QueuedStep = {
    id: toStepId("step-1"),
    description: "Measure move",
    tool: "get_security_snapshot",
    status: "queued",
  };

  const running: RunningStep = {
    ...queued,
    status: "running",
    startedAt: new Date("2026-11-16T14:00:00Z"),
  };

  const completed: CompletedStep = {
    ...running,
    status: "completed",
    completedAt: new Date("2026-11-16T14:00:00.012Z"),
    durationMs: 12,
  };

  const failed: FailedStep = {
    ...running,
    status: "failed",
    completedAt: new Date("2026-11-16T14:00:00.012Z"),
    durationMs: 12,
    // **A closed vocabulary's word since Task 7.5.1, not free prose.** This
    // read `"tool threw"` while `reason` was a bare `string`; the narrowing to
    // `StepFailureReason` is what makes `String(error)` here a compile error
    // rather than a thrown message on the wire.
    reason: "tool-threw",
  };

  const cancelled: CancelledStep = {
    ...running,
    status: "cancelled",
    completedAt: new Date("2026-11-16T14:00:00.012Z"),
  };

  it("is a discriminated union — a queued step has no timing fields", () => {
    // Asserted with `in`, not `toBeUndefined()` — `exactOptionalPropertyTypes`
    // means "absent" and "present as undefined" are different states, and
    // `toBeUndefined()` on a genuinely absent property and on one set to
    // `undefined` both pass, which hides exactly the thing this test exists
    // to catch.
    expect("startedAt" in queued).toBe(false);
    expect("completedAt" in queued).toBe(false);
    expect("durationMs" in queued).toBe(false);
  });

  it("a completed step cannot omit any of its timing fields", () => {
    expect("startedAt" in completed).toBe(true);
    expect("completedAt" in completed).toBe(true);
    expect("durationMs" in completed).toBe(true);
  });

  it("totals over all five statuses — removing a case is a compile error", () => {
    // The exhaustive switch in `toWireStep` is the real guard; this table
    // proves every member actually produces a distinct, well-formed wire
    // object rather than merely compiling.
    const steps: Step[] = [queued, running, completed, failed, cancelled];
    const wireShapes = steps.map((step) =>
      Object.keys(toWireStep(step)).sort(),
    );

    expect(wireShapes).toStrictEqual([
      ["description", "id", "status", "tool"],
      ["description", "id", "startedAt", "status", "tool"],
      [
        "completedAt",
        "description",
        "durationMs",
        "id",
        "startedAt",
        "status",
        "tool",
      ],
      [
        "completedAt",
        "description",
        "durationMs",
        "id",
        "reason",
        "startedAt",
        "status",
        "tool",
      ],
      ["completedAt", "description", "id", "startedAt", "status", "tool"],
    ]);
  });

  it("serialises every Date field as an ISO 8601 string on the wire", () => {
    const wire = toWireStep(completed);
    expect(wire.startedAt).toBe("2026-11-16T14:00:00.000Z");
    expect(wire.completedAt).toBe("2026-11-16T14:00:00.012Z");
  });

  it("accepts a zero duration as legitimate, never padding it", () => {
    const instant = new Date("2026-11-16T14:00:00Z");
    const instantStep: CompletedStep = {
      ...queued,
      status: "completed",
      startedAt: instant,
      completedAt: instant,
      durationMs: 0,
    };
    expect(toWireStep(instantStep).durationMs).toBe(0);
  });
});

describe("ToolOutcome", () => {
  it("has exactly three members, never a thrown fourth path", () => {
    // **Amended 2026-11-19 (Task 7.2.4): three, not two.** The property this
    // test holds is unchanged and is the one that matters — every member is a
    // VALUE a `TOOL_CALL_COMPLETED` event can carry, and a new one fails the
    // build at the `never` below rather than reaching a surface unhandled.
    // `inapplicable` is *the question does not arise*, which no backfill will
    // ever turn into a figure; it is not a refusal and must not print as one.
    const ok: ToolOutcome<number> = { kind: "ok", value: 1 };
    const refused: ToolOutcome<number> = {
      kind: "refused",
      reason: "nothing-observed",
    };
    const inapplicable: ToolOutcome<number> = {
      kind: "inapplicable",
      because: "is-benchmark",
    };

    function present(outcome: ToolOutcome<number>): string {
      switch (outcome.kind) {
        case "ok":
          return "ok";
        case "refused":
          return "refused";
        case "inapplicable":
          return "inapplicable";
        default: {
          // Exhaustive: a fourth ToolOutcome member fails the build here.
          const unhandled: never = outcome;
          return unhandled;
        }
      }
    }

    expect(present(ok)).toBe("ok");
    expect(present(refused)).toBe("refused");
    expect(present(inapplicable)).toBe("inapplicable");
  });

  it("names the inapplicable field `because`, never `reason`", () => {
    // The field name is a decision rather than a spelling (Task 7.2.4): a
    // handler reading `.reason` off a collapsed outcome does not compile, so
    // *we will not answer yet* and *the question does not arise* cannot be
    // read as one another by accident.
    const inapplicable: ToolOutcome<number> = {
      kind: "inapplicable",
      because: "no-sector",
    };
    expect(Object.keys(inapplicable).sort()).toStrictEqual(["because", "kind"]);
  });

  it("TOOL_INAPPLICABILITIES shares no word with TOOL_REFUSALS", () => {
    // The type-level half is `ToolRefusalsAndInapplicabilitiesAreDisjoint`;
    // this is the runtime half over the two published lists, because a word
    // carried by both would let a surface print either sentence for it with
    // nothing saying which is right.
    const refusals = new Set<string>(TOOL_REFUSALS);
    expect(
      TOOL_INAPPLICABILITIES.filter((word) => refusals.has(word)),
    ).toStrictEqual([]);
  });

  it("TOOL_INAPPLICABILITIES carries every excess-move word plus the two minted here", () => {
    // Task 7.2.4's own hand-off to Task 7.2.6: `no-sector`/`is-benchmark` are
    // `excess-move.ts`'s, reused verbatim, and `is-the-market-proxy` is
    // minted here for the correlation tool rather than in a module whose
    // subject it is not.
    //
    // `no-industry` is Task 8.6.1's, minted here for the same reason and
    // **not** a reuse of `no-sector`: eleven of the fifteen securities it is
    // reachable for are sector SPDRs, which carry a sector WITH a null
    // industry, so `no-sector` would be a true half beside a false one.
    expect([...TOOL_INAPPLICABILITIES]).toStrictEqual([
      ...EXCESS_MOVE_INAPPLICABILITIES,
      "is-the-market-proxy",
      "no-industry",
    ]);
  });

  it("TOOL_REFUSALS distinguishes an unobserved security from an untracked one", () => {
    // The two are genuinely different checks (a map lookup vs. a
    // universe-membership check) and must not share one reason.
    expect(TOOL_REFUSALS.slice(0, 2)).toStrictEqual([
      "nothing-observed",
      "not-tracked",
    ]);
  });

  it("TOOL_REFUSALS reuses the two halves' own words rather than a synonym", () => {
    // Task 7.2.2: the price-anomaly tool refuses for a NUMERATOR reason
    // (`five-minute-return.ts`'s `ReturnRefusal`) or a DENOMINATOR one
    // (`PERCENTILE_REFUSALS`), and the two must not collapse — a silent
    // security and an under-sampled one are different facts. Every member
    // below is spelled by the module that owns it; none is new here.
    //
    // Task 7.2.3 adds the last one — `FACTOR_ANSWER_STATES`' own
    // `no-distribution`, which the volume-anomaly tool answers for every
    // security on every store that exists. A third kind of claim rather
    // than a synonym: the figure exists and the history to rank it against
    // does not.
    // Task 7.2.4 adds `EXCESS_FACTOR_REFUSALS`' own four remaining words,
    // including the pair that must never merge: `split-discontinuity` is the
    // SUBJECT's price break and `reference-split-discontinuity` is the
    // BENCHMARK's, which refuse different securities and are repaired in
    // different places.
    //
    // Task 7.2.5 adds the only member in this list minted FOR a tool:
    // `no-aggregate-yet` is `get_market_breadth`'s own, and it must never be
    // `nothing-observed`, which claims a count of zero over a stated
    // denominator rather than the absence of any count at all.
    expect(TOOL_REFUSALS).toStrictEqual([
      "nothing-observed",
      "not-tracked",
      "no-earlier-endpoint",
      "no-basis",
      "too-few-samples",
      "split-discontinuity",
      "no-distribution",
      "reference-split-discontinuity",
      "mixed-basis",
      "no-subject-move",
      "no-reference-move",
      "no-aggregate-yet",
      // Task 7.2.6 adds `CORRELATION_REFUSALS`' own two, and they are the
      // only pair here that are facts about a PAIR rather than about a
      // security. `too-few-overlapping-samples` is also the word a store
      // with no bars at all answers with, at an overlap of zero.
      "too-few-overlapping-samples",
      "zero-variance",
    ]);
    for (const refusal of PERCENTILE_REFUSALS) {
      expect(TOOL_REFUSALS).toContain(refusal);
    }
    for (const refusal of EXCESS_FACTOR_REFUSALS) {
      expect(TOOL_REFUSALS).toContain(refusal);
    }
    for (const refusal of CORRELATION_REFUSALS) {
      expect(TOOL_REFUSALS).toContain(refusal);
    }
  });

  it("TOOL_NAMES carries the snapshot tool, Story 7.2's five steps and Story 8.6's seventh", () => {
    expect(TOOL_NAMES).toStrictEqual([
      "get_security_snapshot",
      "calculate_return_percentile",
      // Task 7.2.3, and `EPIC.md`'s own order: price anomaly, then volume
      // anomaly.
      "calculate_volume_ratio",
      // Task 7.2.4 — the peer comparison, third of five. Named for the
      // arithmetic, not for the `Compare against sector benchmark` sentence
      // the checklist draws.
      "compare_securities",
      // Task 7.2.5 — market breadth, fourth of five. `get_` rather than
      // `calculate_`, because it reads the one producer's retained answer
      // rather than computing one of its own.
      "get_market_breadth",
      // Task 8.6.1 — industry breadth, **inserted beside its sibling rather
      // than appended**: two populations of one quantity read as siblings only
      // when they are adjacent. The ORDER is asserted here as well as the
      // membership, because a re-ordered pipeline is a different
      // investigation and this is the list that says which.
      "get_industry_breadth",
      // Task 7.2.6 — the compare-market correlation, fifth and last.
      // `calculate_` rather than `get_`, because this one does compute, from
      // two window reads of its own.
      "calculate_rolling_correlation",
    ]);
  });
});

describe("INVESTIGATION_EVENT_TYPES", () => {
  // **Twelve since Task 7.5.2, and the last TWO are names this product
  // minted rather than took from `PRODUCT_SPEC.md` §33's own list.**
  // `STEP_FAILED` is AC 3's per-step half; `INVESTIGATION_CANCELLED` is AC 1's
  // terminal event. §33 carries a dated amendment for each, and the test title
  // no longer claims the §33 list and this vocabulary are the same length.
  it("lists §33's ten names plus `STEP_FAILED` and `INVESTIGATION_CANCELLED`", () => {
    expect(INVESTIGATION_EVENT_TYPES).toHaveLength(12);
    expect(INVESTIGATION_EVENT_TYPES).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "FINDING_CREATED",
      "EVIDENCE_ADDED",
      "WORKSPACE_COMMAND",
      "STEP_COMPLETED",
      "STEP_FAILED",
      "INVESTIGATION_COMPLETED",
      "INVESTIGATION_FAILED",
      "INVESTIGATION_CANCELLED",
    ]);
  });

  it("names the type as a union of all twelve, not only the ones this story emits", () => {
    expectTypeOf<InvestigationEventType>().toEqualTypeOf<
      | "INVESTIGATION_STARTED"
      | "STEP_STARTED"
      | "TOOL_CALL_STARTED"
      | "TOOL_CALL_COMPLETED"
      | "FINDING_CREATED"
      | "EVIDENCE_ADDED"
      | "WORKSPACE_COMMAND"
      | "STEP_COMPLETED"
      | "STEP_FAILED"
      | "INVESTIGATION_COMPLETED"
      | "INVESTIGATION_FAILED"
      | "INVESTIGATION_CANCELLED"
    >();
  });

  it("does NOT make `STEP_FAILED` terminal — a failed step does not end a run", () => {
    // Story 7.5's AC 2 as corrected at Gate 1, held at the one place that
    // decides whether the SSE response closes: a run whose fourth tool threw
    // must keep streaming its remaining two steps and then its own
    // `INVESTIGATION_COMPLETED`.
    expect(isTerminalEventType("STEP_FAILED")).toBe(false);
    expect(TERMINAL_EVENT_TYPES).not.toContain("STEP_FAILED");
  });
});

describe("STEP_FAILURE_REASONS", () => {
  it("is a closed vocabulary of exactly two members, never free prose", () => {
    // The arity is honest rather than a placeholder, and it was ONE until
    // 2026-12-05 (Task 7.7.1): `tool-threw` is a tool that answered with an
    // error, `tool-timed-out` a tool the orchestrator stopped waiting for —
    // whose own promise is still pending when the word is written. A
    // cancellation is neither; it is its own `Step` member with its own
    // status, and ends no step at all.
    expect(STEP_FAILURE_REASONS).toStrictEqual([
      "tool-threw",
      "tool-timed-out",
    ]);
    expectTypeOf<StepFailureReason>().toEqualTypeOf<
      "tool-threw" | "tool-timed-out"
    >();
    expectTypeOf<FailedStep["reason"]>().toEqualTypeOf<StepFailureReason>();
  });

  it("serialises a STEP_FAILED event with its three fields and no thrown message", () => {
    const wire = toWireInvestigationEvent({
      type: "STEP_FAILED",
      seq: 5,
      investigationId: toInvestigationId("inv-1"),
      stepId: toStepId("step-1"),
      durationMs: 12,
      reason: "tool-threw",
    });

    expect(wire).toStrictEqual({
      type: "STEP_FAILED",
      seq: 5,
      investigationId: "inv-1",
      stepId: "step-1",
      durationMs: 12,
      reason: "tool-threw",
    });
    // No `status` literal beside the name, unlike `STEP_COMPLETED`'s own
    // redundant one — the event name already carries that fact.
    expect("status" in wire).toBe(false);
  });
});

describe("isTerminalEventType", () => {
  it("is true for every event that ENDS a run", () => {
    // **Amended 2026-11-18 (Task 7.2.1).** This read "true only for
    // INVESTIGATION_COMPLETED in this story", with
    // `isTerminalEventType("INVESTIGATION_FAILED")` asserted `false` and
    // a comment deferring it to Story 7.5. Its own condition — a run
    // that can fail outright — fired at Story 7.2, whose tools read a
    // database and a calendar where Story 7.1's read a `Map`.
    expect(isTerminalEventType("INVESTIGATION_COMPLETED")).toBe(true);
    expect(isTerminalEventType("INVESTIGATION_FAILED")).toBe(true);
    // **Amended 2026-11-30 (Task 7.5.2).** The third member, and it is the one
    // that keeps a stopped run from holding its SSE response open for ever.
    expect(isTerminalEventType("INVESTIGATION_CANCELLED")).toBe(true);
    expect(isTerminalEventType("STEP_STARTED")).toBe(false);
    expect(isTerminalEventType("STEP_COMPLETED")).toBe(false);
  });

  it("TERMINAL_EVENT_TYPES has exactly three members", () => {
    expect(TERMINAL_EVENT_TYPES).toStrictEqual([
      "INVESTIGATION_COMPLETED",
      "INVESTIGATION_FAILED",
      "INVESTIGATION_CANCELLED",
    ]);
  });

  it("every terminal name is a member of the event vocabulary it is drawn from", () => {
    // A terminal name that is not an event type at all would satisfy
    // `isTerminalEventType` for a frame nothing can send, and the drift is
    // the quiet kind: the list is `as const` and joins nothing.
    for (const type of TERMINAL_EVENT_TYPES) {
      expect(INVESTIGATION_EVENT_TYPES).toContain(type);
    }
  });
});

describe("Investigation", () => {
  it("omits findings/evidence/workspaceState/messages entirely", () => {
    // ADR 0029: a fully-formed record about nothing is a false impression.
    // These four are Story 7.3's and Epic 10/11's to add — not shipped here
    // as empty arrays.
    expectTypeOf<Investigation>().not.toHaveProperty("findings");
    expectTypeOf<Investigation>().not.toHaveProperty("evidence");
    expectTypeOf<Investigation>().not.toHaveProperty("workspaceState");
    expectTypeOf<Investigation>().not.toHaveProperty("messages");
  });

  it("carries EXACTLY ONE subject symbol, as a one-element tuple", () => {
    // Narrowed from `readonly Ticker[]` on 2026-12-02 (Task 7.6.1), per Story
    // 7.6's own Gate 1 correction: `/`'s `Current investigations` region has to
    // answer *which security does this row open*, and a list type leaves that
    // open. A non-empty tuple would too — it makes *at least one* structural
    // and *which one* unanswered — which is why this asserts the arity rather
    // than non-emptiness.
    expectTypeOf<Investigation["subjectSymbols"]>().toEqualTypeOf<
      readonly [Ticker]
    >();
  });

  it("refuses a second subject symbol at the type level", () => {
    const one: Investigation["subjectSymbols"] = ["NVDA" as Ticker];
    expect(one).toHaveLength(1);

    // @ts-expect-error — two subjects is the reversal trigger's own condition
    // (Epic 8's workspace), not a shape this type admits today.
    const two: Investigation["subjectSymbols"] = [
      "NVDA" as Ticker,
      "AMD" as Ticker,
    ];
    expect(two).toHaveLength(2);
  });

  it("serialises to a wire object with ISO instants and nested wire steps", () => {
    const investigation: Investigation = {
      id: toInvestigationId("inv-1"),
      title: "Investigate NVDA",
      createdAt: new Date("2026-11-16T14:00:00Z"),
      mode: "live",
      status: "running",
      subjectSymbols: ["NVDA" as Ticker],
      currentTime: new Date("2026-11-16T14:00:00Z"),
      steps: [
        {
          id: toStepId("step-1"),
          description: "Measure move",
          tool: "get_security_snapshot",
          status: "queued",
        },
      ],
    };

    const wire = toWireInvestigation(investigation);

    expect(wire.createdAt).toBe("2026-11-16T14:00:00.000Z");
    expect(wire.currentTime).toBe("2026-11-16T14:00:00.000Z");
    expect(wire.steps).toStrictEqual([
      {
        id: "step-1",
        description: "Measure move",
        tool: "get_security_snapshot",
        status: "queued",
      },
    ]);
  });
});

describe("toWireInvestigationSummary", () => {
  const investigation: Investigation = {
    id: toInvestigationId("inv-1"),
    title: "Investigate NVDA",
    createdAt: new Date("2026-12-02T14:00:00Z"),
    mode: "live",
    status: "running",
    subjectSymbols: ["NVDA" as Ticker],
    currentTime: new Date("2026-12-02T14:00:00Z"),
    steps: [
      {
        id: toStepId("step-1"),
        description: "Measure move",
        tool: "get_security_snapshot",
        status: "queued",
      },
    ],
  };

  it("carries four fields and the instant as ISO 8601", () => {
    expect(toWireInvestigationSummary(investigation)).toStrictEqual({
      id: "inv-1",
      subjectSymbols: ["NVDA"],
      status: "running",
      createdAt: "2026-12-02T14:00:00.000Z",
    });
  });

  it("does not carry the steps, the title, the mode or the as-of instant", () => {
    // `toWire` walks the MAP's keys, never the value's — so this is the
    // narrowing rather than a field somebody remembered to leave out.
    const wire = toWireInvestigationSummary(investigation);

    expect(Object.keys(wire).sort()).toStrictEqual([
      "createdAt",
      "id",
      "status",
      "subjectSymbols",
    ]);
  });
});

describe("isInvestigationListResponse", () => {
  const row = {
    id: "inv-1",
    subjectSymbols: ["NVDA"],
    status: "running",
    createdAt: "2026-12-02T14:00:00.000Z",
  };

  it("accepts an envelope with rows and a total", () => {
    expect(
      isInvestigationListResponse({ investigations: [row], total: 9 }),
    ).toBe(true);
  });

  it("accepts an empty list — every fresh process is in that state", () => {
    expect(isInvestigationListResponse({ investigations: [], total: 0 })).toBe(
      true,
    );
  });

  it("refuses a bare array, which is the shape the envelope exists to avoid", () => {
    expect(isInvestigationListResponse([row])).toBe(false);
  });

  it("refuses a missing or non-integer total", () => {
    expect(isInvestigationListResponse({ investigations: [row] })).toBe(false);
    expect(
      isInvestigationListResponse({ investigations: [row], total: 1.5 }),
    ).toBe(false);
    expect(
      isInvestigationListResponse({ investigations: [row], total: -1 }),
    ).toBe(false);
  });

  it("refuses a status outside the vocabulary", () => {
    expect(
      isInvestigationListResponse({
        investigations: [{ ...row, status: "queued" }],
        total: 1,
      }),
    ).toBe(false);
  });

  it("refuses a row carrying two subjects rather than drawing the first", () => {
    expect(
      isInvestigationListResponse({
        investigations: [{ ...row, subjectSymbols: ["NVDA", "AMD"] }],
        total: 1,
      }),
    ).toBe(false);
  });

  it("refuses a row carrying no subject at all", () => {
    expect(
      isInvestigationListResponse({
        investigations: [{ ...row, subjectSymbols: [] }],
        total: 1,
      }),
    ).toBe(false);
  });

  it("refuses a malformed ticker, rather than dropping the row", () => {
    // A dropped row would be a shorter list beside an unchanged denominator.
    expect(
      isInvestigationListResponse({
        investigations: [{ ...row, subjectSymbols: ["nvda!"] }],
        total: 1,
      }),
    ).toBe(false);
  });

  it("refuses a body whose rows are not in the selection's own order", () => {
    // Newest first is the comparator's second clause, so an older row above a
    // newer one is a body this reader cannot vouch for — and refusing it whole
    // is `readMovers`' own treatment of `isRankedByMove`, one route over.
    expect(
      isInvestigationListResponse({
        investigations: [
          { ...row, id: "inv-old", createdAt: "2026-12-02T13:00:00.000Z" },
          { ...row, id: "inv-new", createdAt: "2026-12-02T14:00:00.000Z" },
        ],
        total: 2,
      }),
    ).toBe(false);

    expect(
      isInvestigationListResponse({
        investigations: [
          { ...row, id: "inv-new", createdAt: "2026-12-02T14:00:00.000Z" },
          { ...row, id: "inv-old", createdAt: "2026-12-02T13:00:00.000Z" },
        ],
        total: 2,
      }),
    ).toBe(true);
  });

  it("refuses a terminal row above a running one — the order's first clause", () => {
    expect(
      isInvestigationListResponse({
        investigations: [
          {
            ...row,
            id: "inv-done",
            status: "completed",
            createdAt: "2026-12-02T14:00:00.000Z",
          },
          {
            ...row,
            id: "inv-running",
            status: "running",
            createdAt: "2026-12-02T13:00:00.000Z",
          },
        ],
        total: 2,
      }),
    ).toBe(false);
  });

  it("refuses an unparseable instant — an order cannot be vouched for over a NaN", () => {
    expect(
      isInvestigationListResponse({
        investigations: [{ ...row, createdAt: "not an instant" }],
        total: 1,
      }),
    ).toBe(false);
  });

  it("refuses an empty id or an empty instant", () => {
    expect(
      isInvestigationListResponse({
        investigations: [{ ...row, id: "" }],
        total: 1,
      }),
    ).toBe(false);
    expect(
      isInvestigationListResponse({
        investigations: [{ ...row, createdAt: "" }],
        total: 1,
      }),
    ).toBe(false);
  });
});

describe("InvestigationId and StepId", () => {
  it("are branded strings, not interchangeable with a bare string by type", () => {
    const id = toInvestigationId("inv-1");
    expectTypeOf(id).not.toEqualTypeOf<string>();
    expect(id).toBe("inv-1");
  });
});

describe("toWireInvestigationEvent", () => {
  const investigation: Investigation = {
    id: toInvestigationId("inv-1"),
    title: "Investigate NVDA",
    createdAt: new Date("2026-11-16T14:00:00Z"),
    mode: "live",
    status: "running",
    subjectSymbols: ["NVDA" as Ticker],
    currentTime: new Date("2026-11-16T14:00:00Z"),
    steps: [],
  };

  it("totals over every event this product emits — removing a case is a compile error", () => {
    // The exhaustive switch in `toWireInvestigationEvent` is the real
    // guard; this table proves every member actually produces a
    // distinct, well-formed wire object rather than merely compiling —
    // `toWireStep`'s own test, one union over.
    const events: InvestigationEvent[] = [
      {
        type: "INVESTIGATION_STARTED",
        seq: 1,
        investigationId: investigation.id,
        investigation,
      },
      {
        type: "STEP_STARTED",
        seq: 2,
        investigationId: investigation.id,
        stepId: toStepId("step-1"),
        description: "Measure move",
        tool: "get_security_snapshot",
        startedAt: new Date("2026-11-16T14:00:00Z"),
      },
      {
        type: "TOOL_CALL_STARTED",
        seq: 3,
        investigationId: investigation.id,
        stepId: toStepId("step-1"),
        tool: "get_security_snapshot",
      },
      {
        type: "TOOL_CALL_COMPLETED",
        seq: 4,
        investigationId: investigation.id,
        stepId: toStepId("step-1"),
        tool: "get_security_snapshot",
        durationMs: 12,
        outcome: { kind: "refused", reason: "nothing-observed" },
      },
      {
        type: "STEP_COMPLETED",
        seq: 5,
        investigationId: investigation.id,
        stepId: toStepId("step-1"),
        status: "completed",
        durationMs: 12,
      },
      {
        type: "INVESTIGATION_COMPLETED",
        seq: 6,
        investigationId: investigation.id,
        status: "completed",
        completedAt: new Date("2026-11-16T14:00:00.012Z"),
        stepCount: 1,
      },
      // The seventh, added 2026-11-18 (Task 7.2.1). It carries no
      // `stepId` and no `reason` by design — which step threw and what a
      // reader is told about it are Story 7.5's, and a thrown message is
      // internal detail for the same reason a 5xx never carries one.
      {
        type: "INVESTIGATION_FAILED",
        seq: 7,
        investigationId: investigation.id,
        status: "failed",
        failedAt: new Date("2026-11-16T14:00:00.012Z"),
        stepCount: 0,
      },
      // **A stopped run's own terminal event** (Task 7.5.2) — three counts
      // rather than one `stepCount`, because a cancelled run's steps fall
      // into three sets a reader is told apart, and the never-ran one is the
      // only one no duration can reveal.
      {
        type: "INVESTIGATION_CANCELLED",
        seq: 8,
        investigationId: investigation.id,
        status: "cancelled",
        cancelledAt: new Date("2026-11-16T14:00:00.024Z"),
        completedStepCount: 2,
        failedStepCount: 1,
        notRunStepCount: 3,
      },
    ];

    const wireShapes = events.map((event) =>
      Object.keys(toWireInvestigationEvent(event)).sort(),
    );

    expect(wireShapes).toStrictEqual([
      ["investigation", "investigationId", "seq", "type"],
      [
        "description",
        "investigationId",
        "seq",
        "startedAt",
        "stepId",
        "tool",
        "type",
      ],
      ["investigationId", "seq", "stepId", "tool", "type"],
      [
        "durationMs",
        "investigationId",
        "outcome",
        "seq",
        "stepId",
        "tool",
        "type",
      ],
      ["durationMs", "investigationId", "seq", "status", "stepId", "type"],
      ["completedAt", "investigationId", "seq", "status", "stepCount", "type"],
      ["failedAt", "investigationId", "seq", "status", "stepCount", "type"],
      [
        "cancelledAt",
        "completedStepCount",
        "failedStepCount",
        "investigationId",
        "notRunStepCount",
        "seq",
        "status",
        "type",
      ],
    ]);
  });

  it("serialises INVESTIGATION_CANCELLED with its instant as ISO and its three counts as numbers", () => {
    const wire = toWireInvestigationEvent({
      type: "INVESTIGATION_CANCELLED",
      seq: 9,
      investigationId: investigation.id,
      status: "cancelled",
      cancelledAt: new Date("2026-11-16T14:00:00.024Z"),
      completedStepCount: 2,
      failedStepCount: 1,
      notRunStepCount: 3,
    });

    expect(wire).toStrictEqual({
      type: "INVESTIGATION_CANCELLED",
      seq: 9,
      investigationId: "inv-1",
      status: "cancelled",
      cancelledAt: "2026-11-16T14:00:00.024Z",
      completedStepCount: 2,
      failedStepCount: 1,
      notRunStepCount: 3,
    });
  });

  it("serialises every Date field as an ISO 8601 string on the wire", () => {
    const wire = toWireInvestigationEvent({
      type: "STEP_STARTED",
      seq: 1,
      investigationId: investigation.id,
      stepId: toStepId("step-1"),
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: new Date("2026-11-16T14:00:00Z"),
    });
    expect(wire.startedAt).toBe("2026-11-16T14:00:00.000Z");
  });

  it("projects the nested Investigation through toWireInvestigation, never a second copy", () => {
    const wire = toWireInvestigationEvent({
      type: "INVESTIGATION_STARTED",
      seq: 1,
      investigationId: investigation.id,
      investigation,
    });
    expect(wire.investigation).toStrictEqual(
      toWireInvestigation(investigation),
    );
  });

  it("carries a tool outcome unchanged — it is already the wire shape", () => {
    const wire = toWireInvestigationEvent({
      type: "TOOL_CALL_COMPLETED",
      seq: 1,
      investigationId: investigation.id,
      stepId: toStepId("step-1"),
      tool: "get_security_snapshot",
      durationMs: 5,
      outcome: { kind: "ok", value: { symbol: "NVDA" } },
    });
    expect(wire.outcome).toStrictEqual({
      kind: "ok",
      value: { symbol: "NVDA" },
    });
  });
});
