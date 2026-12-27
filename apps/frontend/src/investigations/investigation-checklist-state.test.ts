import { describe, expect, it } from "vitest";

import type {
  WireEvidence,
  WireInvestigationEvent,
} from "./investigation-event.js";
import {
  applyInvestigationEvent,
  CHECKLIST_RUN_STATES,
  INVESTIGATION_STEP_COUNT,
  isTerminalRun,
  optimisticChecklist,
  resetForNewRun,
  withConnectionLost,
  withInvestigationId,
  type ChecklistState,
} from "./investigation-checklist-state.js";

const BASE: WireInvestigationEvent & { type: "INVESTIGATION_STARTED" } = {
  type: "INVESTIGATION_STARTED",
  seq: 1,
  investigationId: "inv-1",
  investigation: {
    id: "inv-1",
    title: "Investigate NVDA",
    subjectSymbols: ["NVDA"],
  },
};

/** **One evidence item, exactly as `evidenceToWire` sends one** (Task 8.2.2).
 * Furnished rather than recorded because this reducer's own subject is what it
 * does WITH an arm, never how one decodes — `investigation-event.test.ts` holds
 * the decode against a real frame's fields. */
const EVIDENCE: readonly [WireEvidence, ...WireEvidence[]] = [
  {
    evidenceId: "finding-1:0",
    kind: "market_observation",
    source: "alpaca:iex",
    retrievedAt: "2026-11-23T14:01:00.500Z",
    rawData: "current-market-state:NVDA",
  },
];

describe("optimisticChecklist", () => {
  it("is one queued, idless placeholder row per tool in the pipeline — the client-optimistic paint", () => {
    const state = optimisticChecklist("NVDA");
    expect(state.symbol).toBe("NVDA");
    expect(state.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
    for (const step of state.steps) {
      expect(step).toStrictEqual({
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
      });
    }
    expect(state.runState).toBe("running");
    expect(state.connectionLost).toBe(false);
  });
});

describe("applyInvestigationEvent", () => {
  it("INVESTIGATION_STARTED sets the real id and leaves the placeholder step", () => {
    const state = applyInvestigationEvent(optimisticChecklist("NVDA"), BASE);
    expect(state.investigationId).toBe("inv-1");
    expect(state.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
    expect(state.steps.every((step) => step.status === "queued")).toBe(true);
  });

  it("STEP_STARTED replaces the first seeded placeholder with the real step, running", () => {
    const afterStart = applyInvestigationEvent(
      optimisticChecklist("NVDA"),
      BASE,
    );
    const state = applyInvestigationEvent(afterStart, {
      type: "STEP_STARTED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-16T14:00:00.000Z",
    });

    expect(state.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
    expect(state.steps[0]).toStrictEqual({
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
    });
  });

  it("fills the seeded rows in order, one per step, without growing the list", () => {
    // Every step, started and completed in the order the orchestrator runs
    // them — the shape Task 7.2.7 cares about: the row COUNT never moves,
    // which is what stops the panel beneath this checklist stepping once per
    // step during one run.
    let state = applyInvestigationEvent(optimisticChecklist("NVDA"), BASE);

    for (let index = 0; index < INVESTIGATION_STEP_COUNT; index += 1) {
      const stepId = `step-${String(index + 1)}`;
      state = applyInvestigationEvent(state, {
        type: "STEP_STARTED",
        seq: 2 + index * 2,
        investigationId: "inv-1",
        stepId,
        description: `Step ${String(index + 1)}`,
        tool: "get_security_snapshot",
        startedAt: "2026-11-16T14:00:00.000Z",
      });

      // Every row before this one is already complete, this one is
      // running, and every row after it is still holding room.
      expect(state.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
      expect(state.steps.map((step) => step.status)).toStrictEqual([
        ...Array.from({ length: index }, () => "completed" as const),
        "running" as const,
        ...Array.from(
          { length: INVESTIGATION_STEP_COUNT - index - 1 },
          () => "queued" as const,
        ),
      ]);

      state = applyInvestigationEvent(state, {
        type: "STEP_COMPLETED",
        seq: 3 + index * 2,
        investigationId: "inv-1",
        stepId,
        status: "completed",
        durationMs: index + 1,
      });
    }

    expect(state.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
    // **Derived from the constant rather than listed** (Task 8.6.1): the loop
    // above is driven by `INVESTIGATION_STEP_COUNT`, so a literal list here is
    // a second copy of the pipeline's length that goes stale on its own.
    expect(state.steps.map((step) => step.description)).toStrictEqual(
      Array.from(
        { length: INVESTIGATION_STEP_COUNT },
        (_unused, index) => `Step ${String(index + 1)}`,
      ),
    );
    expect(state.steps.map((step) => step.durationMs)).toStrictEqual(
      Array.from(
        { length: INVESTIGATION_STEP_COUNT },
        (_unused, index) => index + 1,
      ),
    );
  });

  it("TOOL_CALL_STARTED and TOOL_CALL_COMPLETED do not change the checklist", () => {
    let state = applyInvestigationEvent(optimisticChecklist("NVDA"), BASE);
    state = applyInvestigationEvent(state, {
      type: "STEP_STARTED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-16T14:00:00.000Z",
    });
    const beforeToolEvents = state;

    state = applyInvestigationEvent(state, {
      type: "TOOL_CALL_STARTED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "get_security_snapshot",
    });
    state = applyInvestigationEvent(state, {
      type: "TOOL_CALL_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "get_security_snapshot",
      durationMs: 12,
      outcome: { kind: "ok", value: { symbol: "NVDA" } },
    });

    expect(state).toStrictEqual(beforeToolEvents);
  });

  it("STEP_COMPLETED marks the step complete with its real duration", () => {
    let state = applyInvestigationEvent(optimisticChecklist("NVDA"), BASE);
    state = applyInvestigationEvent(state, {
      type: "STEP_STARTED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-16T14:00:00.000Z",
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 5,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 12,
    });

    expect(state.steps[0]).toStrictEqual({
      id: "step-1",
      description: "Measure move",
      status: "completed",
      // `completedAt` is the step's own `startedAt` carried forward — this
      // story's events carry no separate completion instant, only a
      // duration measured from the start.
      startedAt: "2026-11-16T14:00:00.000Z",
      completedAt: "2026-11-16T14:00:00.000Z",
      durationMs: 12,
      claim: undefined,
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    });
  });

  it("INVESTIGATION_COMPLETED sets runState to completed, nothing else", () => {
    const state = applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "INVESTIGATION_COMPLETED",
      seq: 6,
      investigationId: "inv-1",
      status: "completed",
      completedAt: "2026-11-16T14:00:00.012Z",
      stepCount: 1,
    });

    expect(state.runState).toBe("completed");
    expect(state.connectionLost).toBe(false);
  });
});

describe("withInvestigationId", () => {
  it("sets the id without disturbing the steps", () => {
    const before = optimisticChecklist("NVDA");
    const after = withInvestigationId(before, "inv-1");
    expect(after.investigationId).toBe("inv-1");
    expect(after.steps).toBe(before.steps);
  });
});

describe("withConnectionLost", () => {
  it("sets connectionLost on a non-terminal checklist", () => {
    const state = withConnectionLost(optimisticChecklist("NVDA"));
    expect(state.connectionLost).toBe(true);
  });

  it("is a no-op once the investigation has genuinely finished", () => {
    const completed = applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "INVESTIGATION_COMPLETED",
      seq: 6,
      investigationId: "inv-1",
      status: "completed",
      completedAt: "2026-11-16T14:00:00.012Z",
      stepCount: 1,
    });

    expect(withConnectionLost(completed)).toStrictEqual(completed);
  });

  it("is a no-op once the run has FAILED, which is the whole of the B2 repair", () => {
    // Before Task 7.3.1 `INVESTIGATION_FAILED` had no decoder case at all, so
    // it never reached this reducer, the run stayed `running`, the stream
    // ended, and this function drew the dropped-connection sentence over a
    // run that had actually failed. The repair was one terminal write and
    // nothing else — `runState: "failed"` since Task 7.5.2, `terminal: true`
    // when it shipped — the sentence a reader is owed being Story 7.5's.
    const failed = applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "INVESTIGATION_FAILED",
      seq: 7,
      investigationId: "inv-1",
      status: "failed",
      failedAt: "2026-11-16T14:00:00.012Z",
      stepCount: 0,
    });

    expect(failed.runState).toBe("failed");
    expect(withConnectionLost(failed)).toStrictEqual(failed);
    expect(failed.connectionLost).toBe(false);
  });
});

describe("applyInvestigationEvent — FINDING_CREATED (Task 7.3.1)", () => {
  const started = () =>
    applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure price anomaly",
      tool: "calculate_return_percentile",
      startedAt: "2026-11-23T14:00:00.000Z",
    });

  it("puts the claim and the confidence on the row the FINDING names", () => {
    const state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        evidenced: true,
        evidence: EVIDENCE,
        stepId: "step-1",
        claim: "−4.20% over 5 min — 94th of 4,620",
        confidence: "SUPPORTED",
      },
    });

    expect(state.steps[0]?.claim).toBe("−4.20% over 5 min — 94th of 4,620");
    expect(state.steps[0]?.confidence).toBe("SUPPORTED");
    // The row is still `running` — the orchestrator emits this BEFORE that
    // step's `STEP_COMPLETED`.
    expect(state.steps[0]?.status).toBe("running");
    // And no other row moved.
    expect(state.steps[1]?.claim).toBeUndefined();
  });

  it("survives that step's own STEP_COMPLETED", () => {
    // The completion carries no claim, so a reducer arm that rebuilt the row
    // rather than spreading it would blank the sentence the frame before.
    let state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        evidenced: true,
        evidence: EVIDENCE,
        stepId: "step-1",
        claim: "0 up, 0 down, 0 flat of 0 measured in the last 5 min",
        confidence: "POSSIBLE",
      },
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 4,
    });

    expect(state.steps[0]?.status).toBe("completed");
    expect(state.steps[0]?.claim).toBe(
      "0 up, 0 down, 0 flat of 0 measured in the last 5 min",
    );
    expect(state.steps[0]?.confidence).toBe("POSSIBLE");
  });

  it("leaves the confidence absent where the decoder dropped an unknown level", () => {
    const state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        evidenced: true,
        evidence: EVIDENCE,
        stepId: "step-1",
        claim: "−4.20% over 5 min — 94th of 4,620",
      },
    });

    expect(state.steps[0]?.claim).toBe("−4.20% over 5 min — 94th of 4,620");
    expect(state.steps[0]?.confidence).toBeUndefined();
  });

  it("leaves a row with NO claim if TOOL_CALL_COMPLETED is skipped entirely — the narrower, hypothetical case", () => {
    // Not the real wire sequence for an inapplicable step (that always sends
    // `TOOL_CALL_COMPLETED` first — see the next describe block for the
    // realistic path, added 2026-11-24 by Task 7.3.5), but still a real
    // property worth holding: `STEP_COMPLETED` alone never invents a claim
    // out of nothing.
    const state = applyInvestigationEvent(started(), {
      type: "STEP_COMPLETED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 1,
    });

    expect(state.steps[0]?.status).toBe("completed");
    expect(state.steps[0]?.claim).toBeUndefined();
    expect(state.steps[0]?.confidence).toBeUndefined();
  });
});

describe("the row's own evidence (Task 8.2.2)", () => {
  const started = (stepId = "step-1") =>
    applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-1",
      stepId,
      description: "Count the market's breadth",
      tool: "get_market_breadth",
      startedAt: "2026-12-15T06:39:08.000Z",
    });

  it("writes the EVIDENCED arm onto the row the finding names", () => {
    const state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        stepId: "step-1",
        claim: "334 up, 165 down, 2 flat of 501 measured on 2026-09-11",
        confidence: "SUPPORTED",
        evidenced: true,
        evidence: EVIDENCE,
      },
    });

    expect(state.steps[0]?.evidence).toStrictEqual({
      evidenced: true,
      items: EVIDENCE,
    });
    // And no other row grew one.
    expect(state.steps[1]?.evidence).toBeUndefined();
  });

  it("writes the UNEVIDENCED arm's word, never an empty list", () => {
    // The shape the whole rule rests on: *gathered nothing because there was
    // nothing to gather* is a word, not a count of zero, so a reader branches
    // on the arm and `items.length` is unreachable here by construction.
    const state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        stepId: "step-1",
        claim: "Last price — nothing observed to measure",
        confidence: "UNKNOWN",
        evidenced: false,
        because: "nothing-observed",
      },
    });

    expect(state.steps[0]?.evidence).toStrictEqual({
      evidenced: false,
      because: "nothing-observed",
    });
  });

  /** A second press whose first run produced an evidenced finding, with this
   * run's own `STEP_STARTED` landing — the exact state both stale-clearing
   * sites are reached from. */
  function secondPressMidRun() {
    let state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        stepId: "step-1",
        claim: "334 up, 165 down, 2 flat of 501 measured on 2026-09-11",
        confidence: "SUPPORTED",
        evidenced: true,
        evidence: EVIDENCE,
      },
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 2,
    });
    state = applyInvestigationEvent(state, {
      type: "INVESTIGATION_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      status: "completed",
      completedAt: "2026-12-15T06:39:08.002Z",
      stepCount: 6,
    });

    const second = resetForNewRun(state);
    // The carry itself, asserted here rather than assumed by the two tests
    // below: the claim and its evidence travel together, marked stale.
    expect(second.steps[0]?.stale).toBe(true);
    expect(second.steps[0]?.evidence).toStrictEqual({
      evidenced: true,
      items: EVIDENCE,
    });

    return applyInvestigationEvent(second, {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-2",
      stepId: "step-1",
      description: "Count the market's breadth",
      tool: "get_market_breadth",
      startedAt: "2026-12-15T07:00:00.000Z",
    });
  }

  it("STEP_COMPLETED drops a carried-forward run's evidence WITH its claim", () => {
    // The latent defect this task existed to close: the stale clause cleared
    // `claim` and `confidence` and would have said nothing about `evidence`,
    // leaving a previous run's provenance under a row with nothing to
    // license. A row still `stale` here never got THIS run's own
    // `FINDING_CREATED`.
    const state = applyInvestigationEvent(secondPressMidRun(), {
      type: "STEP_COMPLETED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      status: "completed",
      durationMs: 3,
    });

    expect(state.steps[0]?.claim).toBeUndefined();
    expect(state.steps[0]?.confidence).toBeUndefined();
    expect(state.steps[0]?.evidence).toBeUndefined();
    expect(state.steps[0]?.stale).toBe(false);
  });

  it("STEP_FAILED drops a carried-forward run's evidence WITH its claim", () => {
    // The second site, and the one a narrower change would have missed: a
    // step that threw measured nothing, so a previous run's evidence sitting
    // in this row is provenance for an answer this run never got to make.
    const state = applyInvestigationEvent(secondPressMidRun(), {
      type: "STEP_FAILED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      durationMs: 0,
      reason: "tool-threw",
    });

    expect(state.steps[0]?.status).toBe("failed");
    expect(state.steps[0]?.claim).toBeUndefined();
    expect(state.steps[0]?.confidence).toBeUndefined();
    expect(state.steps[0]?.evidence).toBeUndefined();
    expect(state.steps[0]?.stale).toBe(false);
  });

  it("an INAPPLICABLE outcome replaces a stale row's evidence as well as its confidence", () => {
    // The third site, found by the same reasoning rather than named by the
    // task: `TOOL_CALL_COMPLETED` writes THIS run's own inapplicability
    // sentence onto the row, and a spread alone would have left the previous
    // run's evidence sitting beside a claim that gathered none.
    const state = applyInvestigationEvent(secondPressMidRun(), {
      type: "TOOL_CALL_COMPLETED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 1,
      outcome: { kind: "inapplicable", because: "is-benchmark" },
    });

    expect(state.steps[0]?.claim).toBeDefined();
    expect(state.steps[0]?.confidence).toBeUndefined();
    expect(state.steps[0]?.evidence).toBeUndefined();
  });
});

describe("resetForNewRun (Task 7.3.3, AC 11)", () => {
  /** A terminal checklist with one real finding on the first row and
   * nothing on the rest — a one-step run, same shape the other describe
   * blocks in this file use. */
  function terminalWithOneFinding(): ReturnType<
    typeof applyInvestigationEvent
  > {
    let state = applyInvestigationEvent(optimisticChecklist("NVDA"), BASE);
    state = applyInvestigationEvent(state, {
      type: "STEP_STARTED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-16T14:00:00.000Z",
    });
    state = applyInvestigationEvent(state, {
      type: "FINDING_CREATED",
      seq: 3,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        evidenced: true,
        evidence: EVIDENCE,
        stepId: "step-1",
        claim: "Traded at 184.52 on 12,480 shares in the latest bar",
        confidence: "SUPPORTED",
      },
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 5,
    });
    return applyInvestigationEvent(state, {
      type: "INVESTIGATION_COMPLETED",
      seq: 5,
      investigationId: "inv-1",
      status: "completed",
      completedAt: "2026-11-16T14:00:00.005Z",
      stepCount: 1,
    });
  }

  it("keeps a row's claim and confidence, marked stale, rather than blanking it", () => {
    const after = resetForNewRun(terminalWithOneFinding());

    expect(after.steps[0]).toStrictEqual({
      id: undefined,
      description: undefined,
      status: "queued",
      startedAt: undefined,
      completedAt: undefined,
      durationMs: undefined,
      claim: "Traded at 184.52 on 12,480 shares in the latest bar",
      confidence: "SUPPORTED",
      // **The evidence travels WITH the claim it licenses** (Task 8.2.2).
      // Dropping it here would leave a dimmed claim whose card said it had
      // gathered nothing — a false statement about the previous run rather
      // than an absence — and the rule this field is written around is that
      // evidence never outlives its claim, not that it is always dropped.
      evidence: { evidenced: true, items: EVIDENCE },
      findingId: "finding-1",
      findingType: undefined,
      comparedWith: undefined,
      stale: true,
    });
  });

  it("leaves a row with no prior claim as a plain, non-stale placeholder", () => {
    const after = resetForNewRun(terminalWithOneFinding());

    expect(after.steps[1]).toStrictEqual({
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
    });
  });

  it("resets the investigation id and the terminal/connectionLost flags, keeping the symbol", () => {
    const after = resetForNewRun(terminalWithOneFinding());

    expect(after.symbol).toBe("NVDA");
    expect(after.investigationId).toBeUndefined();
    expect(after.runState).toBe("running");
    expect(after.connectionLost).toBe(false);
    expect(after.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
  });

  it("a stale claim survives STEP_STARTED — queued/running render exactly as they do today otherwise", () => {
    let state = resetForNewRun(terminalWithOneFinding());
    state = applyInvestigationEvent(state, {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-2",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-17T14:00:00.000Z",
    });

    expect(state.steps[0]).toMatchObject({
      status: "running",
      claim: "Traded at 184.52 on 12,480 shares in the latest bar",
      confidence: "SUPPORTED",
      evidence: { evidenced: true, items: EVIDENCE },
      findingId: "finding-1",
      findingType: undefined,
      comparedWith: undefined,
      stale: true,
    });
  });

  it("a real FINDING_CREATED replaces the stale claim and clears the flag", () => {
    let state = resetForNewRun(terminalWithOneFinding());
    state = applyInvestigationEvent(state, {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-2",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-17T14:00:00.000Z",
    });
    state = applyInvestigationEvent(state, {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-2",
      finding: {
        id: "finding-1",
        evidenced: true,
        evidence: EVIDENCE,
        stepId: "step-1",
        claim: "Traded at 185.10 on 9,200 shares in the latest bar",
        confidence: "SUPPORTED",
      },
    });

    expect(state.steps[0]).toMatchObject({
      claim: "Traded at 185.10 on 9,200 shares in the latest bar",
      evidence: { evidenced: true, items: EVIDENCE },
      findingId: "finding-1",
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    });
  });

  it("an INAPPLICABLE re-run drops the stale claim rather than leaving it looking current", () => {
    // The row that completes with no FINDING_CREATED this run never had its
    // `stale` flag cleared by one — which is exactly how STEP_COMPLETED
    // tells "this run re-confirmed it" from "this run never asked".
    let state = resetForNewRun(terminalWithOneFinding());
    state = applyInvestigationEvent(state, {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-2",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-17T14:00:00.000Z",
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      status: "completed",
      durationMs: 1,
    });

    expect(state.steps[0]?.status).toBe("completed");
    expect(state.steps[0]?.claim).toBeUndefined();
    expect(state.steps[0]?.confidence).toBeUndefined();
    expect(state.steps[0]?.stale).toBe(false);
  });
});

describe("TOOL_CALL_COMPLETED's inapplicable sentence (Task 7.3.5, closing AC 3's own gap)", () => {
  // Story 7.3's own Gate 1: "the row draws the inapplicability's own
  // sentence with no confidence mark at all." Phase 3's integrated check
  // found this had never actually been built — `inapplicable` mints no
  // `Finding`, so no `FINDING_CREATED` ever arrives, and nothing else had
  // ever read `TOOL_CALL_COMPLETED`'s own `outcome`.
  const startedCompareSecurities = () =>
    applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Compare against sector benchmark",
      tool: "compare_securities",
      startedAt: "2026-11-24T14:00:00.000Z",
    });

  it("sets the claim from the outcome's own `because`, with no confidence at all", () => {
    const state = applyInvestigationEvent(startedCompareSecurities(), {
      type: "TOOL_CALL_COMPLETED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 0,
      outcome: { kind: "inapplicable", because: "is-benchmark" },
    });

    expect(state.steps[0]?.claim).toBe(
      "Sector comparison — it is the sector benchmark itself",
    );
    expect(state.steps[0]?.confidence).toBeUndefined();
    // The row is still `running` — exactly as `FINDING_CREATED` arrives
    // before `STEP_COMPLETED` for an evidenced finding, this is before it
    // too, which is the orchestrator's own real event order.
    expect(state.steps[0]?.status).toBe("running");
  });

  it("survives the step's own STEP_COMPLETED", () => {
    let state = applyInvestigationEvent(startedCompareSecurities(), {
      type: "TOOL_CALL_COMPLETED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 0,
      outcome: { kind: "inapplicable", because: "no-sector" },
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 0,
    });

    expect(state.steps[0]?.status).toBe("completed");
    expect(state.steps[0]?.claim).toBe(
      "Sector comparison — no sector to compare against",
    );
    expect(state.steps[0]?.confidence).toBeUndefined();
  });

  it("does nothing for an `ok` or `refused` outcome — those are FINDING_CREATED's", () => {
    const beforeOk = startedCompareSecurities();
    const afterOk = applyInvestigationEvent(beforeOk, {
      type: "TOOL_CALL_COMPLETED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 5,
      outcome: { kind: "ok", value: { excessPoints: -3.1 } },
    });
    expect(afterOk).toStrictEqual(beforeOk);

    const afterRefused = applyInvestigationEvent(beforeOk, {
      type: "TOOL_CALL_COMPLETED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 5,
      outcome: { kind: "refused", reason: "mixed-basis" },
    });
    expect(afterRefused).toStrictEqual(beforeOk);
  });

  it("replaces a second press's stale claim with THIS run's own inapplicability — not left looking current, and not blanked either", () => {
    // The interaction Task 7.3.3's `resetForNewRun` and this task's own fix
    // both touch: a row carrying a PREVIOUS run's real claim forward,
    // `stale: true`, whose outcome THIS run is `inapplicable`. Neither
    // "keep showing the old claim as current" (the bug Task 7.3.3 fixed for
    // the no-TOOL_CALL_COMPLETED case) nor "blank it to nothing" is right —
    // the row gets THIS run's own honest sentence.
    const stale: ChecklistState = {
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
          claim: "Sector comparison — −3.10 pts against XLK over 5 min",
          confidence: "SUPPORTED",
          evidence: undefined,
          findingId: undefined,
          findingType: undefined,
          comparedWith: undefined,
          stale: true,
        },
      ],
      runState: "running",
      synthesis: undefined,
      connectionLost: false,
    };

    let state = applyInvestigationEvent(stale, {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-2",
      stepId: "step-1",
      description: "Compare against sector benchmark",
      tool: "compare_securities",
      startedAt: "2026-11-24T14:00:00.000Z",
    });
    expect(state.steps[0]).toMatchObject({
      status: "running",
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: true,
      claim: "Sector comparison — −3.10 pts against XLK over 5 min",
    });

    state = applyInvestigationEvent(state, {
      type: "TOOL_CALL_COMPLETED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 0,
      outcome: { kind: "inapplicable", because: "is-benchmark" },
    });

    expect(state.steps[0]).toMatchObject({
      claim: "Sector comparison — it is the sector benchmark itself",
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    });
  });
});

// --------------------------------------------------------------------------
// Task 7.5.1 — one step's own failure
// --------------------------------------------------------------------------

describe("applyInvestigationEvent — STEP_FAILED", () => {
  /** Two real steps started, so "only one row changed" is checkable. */
  const twoStarted = () => {
    let state = applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure price anomaly",
      tool: "calculate_return_percentile",
      startedAt: "2026-11-30T14:00:00.000Z",
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_STARTED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-2",
      description: "Compare against sector benchmark",
      tool: "compare_securities",
      startedAt: "2026-11-30T14:00:00.012Z",
    });
    return state;
  };

  it("marks the named row `failed` and leaves every other row alone", () => {
    const state = applyInvestigationEvent(twoStarted(), {
      type: "STEP_FAILED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-2",
      durationMs: 12,
      reason: "tool-threw",
    });

    expect(state.steps[1]).toStrictEqual({
      id: "step-2",
      description: "Compare against sector benchmark",
      status: "failed",
      startedAt: "2026-11-30T14:00:00.012Z",
      // `STEP_COMPLETED`'s own idiom — the wire carries a duration, not a
      // second instant.
      completedAt: "2026-11-30T14:00:00.012Z",
      durationMs: 12,
      // A step that threw mints no finding, so there is no claim and no
      // confidence mark — the same treatment `inapplicable` gets.
      claim: undefined,
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    });
    expect(state.steps[0]?.status).toBe("running");
    expect(state.steps[2]?.status).toBe("queued");
  });

  it("does NOT make the run terminal, and does not report a lost connection", () => {
    // AC 2/AC 3: a failed step is a step's own outcome. The remaining steps
    // still arrive, and so does `INVESTIGATION_COMPLETED` — which is what
    // keeps `withConnectionLost` from drawing the dropped-stream sentence
    // over a run that is still going.
    const failed = applyInvestigationEvent(twoStarted(), {
      type: "STEP_FAILED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-2",
      durationMs: 12,
      reason: "tool-threw",
    });

    expect(failed.runState).toBe("running");
    expect(failed.connectionLost).toBe(false);

    const completed = applyInvestigationEvent(failed, {
      type: "INVESTIGATION_COMPLETED",
      seq: 9,
      investigationId: "inv-1",
      status: "completed",
      completedAt: "2026-11-30T14:00:00.100Z",
      stepCount: 6,
    });
    expect(completed.runState).toBe("completed");
  });

  it("drops a second press's carried-forward claim rather than leaving it looking current", () => {
    // `STEP_COMPLETED`'s own rule, one status over: a row still `stale` when
    // its own terminal event lands never got THIS run's finding, and a step
    // that threw never will. The previous run's answer is an answer to a
    // question this run did not get to ask.
    const stale: ChecklistState = {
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
          claim: "Sector comparison — −3.10 pts against XLK over 5 min",
          confidence: "SUPPORTED",
          evidence: undefined,
          findingId: undefined,
          findingType: undefined,
          comparedWith: undefined,
          stale: true,
        },
      ],
      runState: "running",
      synthesis: undefined,
      connectionLost: false,
    };

    let state = applyInvestigationEvent(stale, {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-2",
      stepId: "step-1",
      description: "Compare against sector benchmark",
      tool: "compare_securities",
      startedAt: "2026-11-30T14:00:00.000Z",
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_FAILED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      durationMs: 3,
      reason: "tool-threw",
    });

    expect(state.steps[0]).toMatchObject({
      status: "failed",
      claim: undefined,
      confidence: undefined,
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    });
  });
});

// --------------------------------------------------------------------------
// Task 7.5.2 — a reader's Stop
// --------------------------------------------------------------------------

describe("the run-level state, widened from a boolean (Task 7.5.2)", () => {
  it("is four arms, and `running` is where every checklist starts", () => {
    expect(CHECKLIST_RUN_STATES).toStrictEqual([
      "running",
      "completed",
      "cancelled",
      "failed",
    ]);
    expect(optimisticChecklist("NVDA").runState).toBe("running");
    expect(isTerminalRun(optimisticChecklist("NVDA"))).toBe(false);
  });

  it("answers `isTerminalRun` for every arm but `running`", () => {
    // The exact question the boolean `terminal` field used to be, kept as a
    // derivation so its two readers are not rewritten into a list of names
    // that would need widening with every new terminal arm.
    for (const runState of CHECKLIST_RUN_STATES) {
      expect(isTerminalRun({ ...optimisticChecklist("NVDA"), runState })).toBe(
        runState !== "running",
      );
    }
  });
});

describe("applyInvestigationEvent — INVESTIGATION_CANCELLED (Task 7.5.2)", () => {
  /** A run with one completed row, one failed row and five never started —
   * the exact shape a `Stop` press on the real seven-step pipeline leaves. */
  function partlyRun(): ChecklistState {
    let state = optimisticChecklist("NVDA");
    for (const [index, stepId] of ["step-1", "step-2"].entries()) {
      state = applyInvestigationEvent(state, {
        type: "STEP_STARTED",
        seq: 2 + index,
        investigationId: "inv-1",
        stepId,
        description: `Step ${String(index + 1)}`,
        tool: "get_security_snapshot",
        startedAt: "2026-11-30T14:00:00.000Z",
      });
    }
    state = applyInvestigationEvent(state, {
      type: "FINDING_CREATED",
      seq: 4,
      investigationId: "inv-1",
      finding: {
        id: "finding-1",
        evidenced: true,
        evidence: EVIDENCE,
        stepId: "step-1",
        claim: "Traded at 184.52 on 12,480 shares in the latest bar",
        confidence: "SUPPORTED",
      },
    });
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 5,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 7,
    });
    return applyInvestigationEvent(state, {
      type: "STEP_FAILED",
      seq: 6,
      investigationId: "inv-1",
      stepId: "step-2",
      durationMs: 3,
      reason: "tool-threw",
    });
  }

  const cancelled = (counts: {
    completedStepCount: number;
    failedStepCount: number;
    notRunStepCount: number;
  }): WireInvestigationEvent => ({
    type: "INVESTIGATION_CANCELLED",
    seq: 7,
    investigationId: "inv-1",
    status: "cancelled",
    cancelledAt: "2026-11-30T14:00:00.024Z",
    ...counts,
  });

  it("sets runState to `cancelled` and touches nothing else — AC 6 in as many words", () => {
    const before = partlyRun();
    const after = applyInvestigationEvent(
      before,
      cancelled({
        completedStepCount: 1,
        failedStepCount: 1,
        notRunStepCount: INVESTIGATION_STEP_COUNT - 2,
      }),
    );

    expect(after.runState).toBe("cancelled");
    expect(isTerminalRun(after)).toBe(true);
    expect(after.connectionLost).toBe(false);
    // **Nothing already drawn disappears or is marked invalid.** The completed
    // row keeps its claim and its duration, the failed row keeps its status,
    // and every row that never started stays `queued` — never a fifth state.
    expect(after.steps).toStrictEqual(before.steps);
  });

  it("agrees with the server's own three counts, which is the point of their travelling at all", () => {
    // **A pass-through proves fidelity, never correctness.** The browser can
    // derive all three of these from the rows it holds; the counts are on the
    // wire so that derivation has a server-side answer to check against
    // rather than grading its own homework. This test is that check.
    const event = cancelled({
      completedStepCount: 1,
      failedStepCount: 1,
      // **Derived, never a literal** (Task 8.6.1) — `partlyRun()` seeds
      // `INVESTIGATION_STEP_COUNT` rows and drives two of them, so *the rest*
      // is the count this event has to agree with.
      notRunStepCount: INVESTIGATION_STEP_COUNT - 2,
    });
    const after = applyInvestigationEvent(partlyRun(), event);
    if (event.type !== "INVESTIGATION_CANCELLED") {
      throw new Error("test setup");
    }

    const count = (status: string) =>
      after.steps.filter((step) => step.status === status).length;

    expect(count("completed")).toBe(event.completedStepCount);
    expect(count("failed")).toBe(event.failedStepCount);
    expect(count("queued")).toBe(event.notRunStepCount);
    expect(count("running")).toBe(0);
    expect(
      event.completedStepCount + event.failedStepCount + event.notRunStepCount,
    ).toBe(after.steps.length);
  });

  it("stops `withConnectionLost` drawing the dropped-stream sentence over a run the reader stopped", () => {
    // The same guarantee `INVESTIGATION_FAILED`'s own arm buys, reached by a
    // different producer: the stream ends right after this event (it is
    // terminal), so without the arm the next thing the hook does is report a
    // lost connection for a run that stopped exactly as asked.
    const after = applyInvestigationEvent(
      partlyRun(),
      cancelled({
        completedStepCount: 1,
        failedStepCount: 1,
        notRunStepCount: INVESTIGATION_STEP_COUNT - 2,
      }),
    );

    expect(withConnectionLost(after)).toStrictEqual(after);
    expect(after.connectionLost).toBe(false);
  });

  it("is cleared by a second press, so a new run never starts out cancelled", () => {
    const after = applyInvestigationEvent(
      partlyRun(),
      cancelled({
        completedStepCount: 1,
        failedStepCount: 1,
        notRunStepCount: INVESTIGATION_STEP_COUNT - 2,
      }),
    );

    const again = resetForNewRun(after);
    expect(again.runState).toBe("running");
    expect(again.connectionLost).toBe(false);
  });
});

describe("the row's own finding id, kind and comparator (Task 8.5.1)", () => {
  /** A `RETURN_CORRELATION` finding — the one claim kind on this machine that
   * really does carry a comparator (`calculate_rolling_correlation`'s own
   * `against`), with the shape `toWireFinding` sends for it. */
  const CORRELATION: Extract<
    WireInvestigationEvent,
    { type: "FINDING_CREATED" }
  > = {
    type: "FINDING_CREATED",
    seq: 2,
    investigationId: "inv-1",
    finding: {
      id: "finding-6",
      stepId: "step-1",
      type: "RETURN_CORRELATION",
      comparedWith: "SPY",
      claim: "Positive co-movement with SPY — 48 anchors, 60 sessions",
      confidence: "SUPPORTED",
      evidenced: true,
      evidence: EVIDENCE,
    },
  };

  const started = (
    investigationId = "inv-1",
    startedAt = "2026-12-15T06:39:08.000Z",
  ) =>
    applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "STEP_STARTED",
      seq: 1,
      investigationId,
      stepId: "step-1",
      description: "Compare against the broad market",
      tool: "calculate_rolling_correlation",
      startedAt,
    });

  it("writes all three onto the row the finding names", () => {
    const state = applyInvestigationEvent(started(), CORRELATION);

    expect(state.steps[0]?.findingId).toBe("finding-6");
    expect(state.steps[0]?.findingType).toBe("RETURN_CORRELATION");
    expect(state.steps[0]?.comparedWith).toBe("SPY");
    // And no other row grew any of them.
    expect(state.steps[1]?.findingId).toBeUndefined();
    expect(state.steps[1]?.findingType).toBeUndefined();
    expect(state.steps[1]?.comparedWith).toBeUndefined();
  });

  it("leaves the comparator undefined for a claim kind that compares nothing", () => {
    // *This row has a comparator* and *this row's kind is a comparison* are
    // different questions — the field is genuinely absent on the frame for the
    // four kinds with no comparator, and the reducer writes that through
    // rather than substituting an empty string.
    const state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-4",
        stepId: "step-1",
        type: "MARKET_BREADTH",
        claim: "334 up, 165 down, 2 flat of 501 measured on 2026-09-11",
        confidence: "SUPPORTED",
        evidenced: true,
        evidence: EVIDENCE,
      },
    });

    expect(state.steps[0]?.findingType).toBe("MARKET_BREADTH");
    expect(state.steps[0]?.comparedWith).toBeUndefined();
  });

  it("leaves the kind undefined where the decoder dropped one it does not recognise, keeping the claim", () => {
    // The decoder's drop-the-field rule arriving at the row: a kind this
    // bundle has not learnt leaves a real claim, a real confidence level and
    // — here — a real comparator entirely intact.
    const state = applyInvestigationEvent(started(), {
      type: "FINDING_CREATED",
      seq: 2,
      investigationId: "inv-1",
      finding: {
        id: "finding-7",
        stepId: "step-1",
        comparedWith: "XLK",
        claim: "Sector comparison — no five-minute move to compare",
        confidence: "UNKNOWN",
        evidenced: false,
        because: "no-subject-move",
      },
    });

    expect(state.steps[0]?.claim).toBe(
      "Sector comparison — no five-minute move to compare",
    );
    expect(state.steps[0]?.findingType).toBeUndefined();
    expect(state.steps[0]?.comparedWith).toBe("XLK");
  });

  /** A second press's carried-forward row, mid-run — the shape all four
   * clearing assertions below are taken against. */
  function secondPressMidRun(): ChecklistState {
    let state = applyInvestigationEvent(started(), CORRELATION);
    state = applyInvestigationEvent(state, {
      type: "STEP_COMPLETED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 2,
    });
    state = applyInvestigationEvent(state, {
      type: "INVESTIGATION_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      status: "completed",
      completedAt: "2026-12-15T06:39:08.002Z",
      stepCount: 6,
    });

    const second = resetForNewRun(state);
    // **The carry itself**: a dimmed claim a reader can still see must stay
    // addressable and must keep describing what it described — a carried
    // `RELATIVE_MOVE`/`RETURN_CORRELATION` claim with its comparator reset
    // would read as a comparison against nothing.
    expect(second.steps[0]?.stale).toBe(true);
    expect(second.steps[0]?.findingId).toBe("finding-6");
    expect(second.steps[0]?.findingType).toBe("RETURN_CORRELATION");
    expect(second.steps[0]?.comparedWith).toBe("SPY");

    return applyInvestigationEvent(second, {
      type: "STEP_STARTED",
      seq: 1,
      investigationId: "inv-2",
      stepId: "step-1",
      description: "Compare against the broad market",
      tool: "calculate_rolling_correlation",
      startedAt: "2026-12-15T07:00:00.000Z",
    });
  }

  it("STEP_COMPLETED drops all three WITH the claim they belong to", () => {
    const state = applyInvestigationEvent(secondPressMidRun(), {
      type: "STEP_COMPLETED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      status: "completed",
      durationMs: 3,
    });

    expect(state.steps[0]?.claim).toBeUndefined();
    expect(state.steps[0]?.findingId).toBeUndefined();
    expect(state.steps[0]?.findingType).toBeUndefined();
    expect(state.steps[0]?.comparedWith).toBeUndefined();
  });

  it("STEP_FAILED drops all three WITH the claim they belong to", () => {
    const state = applyInvestigationEvent(secondPressMidRun(), {
      type: "STEP_FAILED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      durationMs: 0,
      reason: "tool-threw",
    });

    expect(state.steps[0]?.status).toBe("failed");
    expect(state.steps[0]?.claim).toBeUndefined();
    expect(state.steps[0]?.findingId).toBeUndefined();
    expect(state.steps[0]?.findingType).toBeUndefined();
    expect(state.steps[0]?.comparedWith).toBeUndefined();
  });

  it("an INAPPLICABLE outcome replaces all three as well as the confidence", () => {
    // The fourth site, and the one a narrower change would have missed twice
    // over: this run's own inapplicability sentence is written here, from a
    // closed word, and mints no finding at all — so the row has no id, no
    // kind and no comparator of its own and must not keep a previous run's.
    const state = applyInvestigationEvent(secondPressMidRun(), {
      type: "TOOL_CALL_COMPLETED",
      seq: 2,
      investigationId: "inv-2",
      stepId: "step-1",
      tool: "calculate_rolling_correlation",
      durationMs: 1,
      outcome: { kind: "inapplicable", because: "is-the-market-proxy" },
    });

    expect(state.steps[0]?.claim).toBeDefined();
    expect(state.steps[0]?.findingId).toBeUndefined();
    expect(state.steps[0]?.findingType).toBeUndefined();
    expect(state.steps[0]?.comparedWith).toBeUndefined();
  });
});

describe("applyInvestigationEvent — the composed finding (Task 8.6.3)", () => {
  const COMPOSED: WireInvestigationEvent & { type: "FINDING_CREATED" } = {
    type: "FINDING_CREATED",
    seq: 9,
    investigationId: "inv-1",
    finding: {
      composed: true,
      id: "finding-8",
      claim:
        "Semiconductors & Semiconductor Equipment — the price move set" +
        " against its breadth",
      confidence: "POSSIBLE",
      sourceFindingIds: ["finding-2", "finding-6"],
    },
  };

  it("holds it beside the steps and NEVER through updateStep's placeholder path", () => {
    // **The test Done-when 4 asks for, and it fails if the routing changes.**
    // Every seeded row is a placeholder with `id: undefined`, which is exactly
    // what `updateStep`'s fallback matches — *the earliest row still holding
    // room*. Routed through that function, row one would quietly acquire this
    // claim under an unrelated step's own description.
    const before = optimisticChecklist("NVDA");
    const state = applyInvestigationEvent(before, COMPOSED);

    expect(state.steps).toStrictEqual(before.steps);
    expect(state.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
    expect(state.synthesis?.claim).toBe(COMPOSED.finding.claim);
    expect(state.synthesis?.confidence).toBe("POSSIBLE");
    expect(state.synthesis?.findingId).toBe("finding-8");
    expect(state.synthesis?.sourceFindingIds).toStrictEqual([
      "finding-2",
      "finding-6",
    ]);
    expect(state.synthesis?.stale).toBe(false);
  });

  it("adds no row where the steps are already full either", () => {
    const started = applyInvestigationEvent(optimisticChecklist("NVDA"), {
      type: "STEP_STARTED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure price anomaly",
      tool: "calculate_return_percentile",
      startedAt: "2026-12-27T14:00:00.000Z",
    });

    const state = applyInvestigationEvent(started, COMPOSED);

    expect(state.steps).toStrictEqual(started.steps);
    expect(state.synthesis).not.toBeUndefined();
  });

  it("carries a previous run's composed claim forward DIMMED on a second press", () => {
    // The block is the first thing in the panel, so blanking it would move
    // seven rows a reader is watching — ADR 0028's own case.
    const settled = applyInvestigationEvent(
      optimisticChecklist("NVDA"),
      COMPOSED,
    );
    const again = resetForNewRun(settled);

    expect(again.synthesis?.claim).toBe(COMPOSED.finding.claim);
    expect(again.synthesis?.stale).toBe(true);

    // And this run's own composed finding replaces it rather than covering it.
    expect(applyInvestigationEvent(again, COMPOSED).synthesis?.stale).toBe(
      false,
    );
  });

  it("holds nothing on a first press", () => {
    expect(optimisticChecklist("NVDA").synthesis).toBeUndefined();
    expect(
      resetForNewRun(optimisticChecklist("NVDA")).synthesis,
    ).toBeUndefined();
  });
});
