// The run-level sentence, at every terminal shape and at the counted-noun
// boundaries (Task 7.5.3).
//
// **Why the boundary counts are tested rather than the real one.** Every run
// this product ships has seven steps (six until Task 8.6.1), so the only
// counts that occur in practice are `n of 7` — and this product has already
// shipped a counted noun disagreeing with its own count (`1 are high`, Story
// 6.8, in two separate builders, in the one sentence on the topology a
// listener hears). The agreement is one function, and it is proved at `0`, `1`
// and `2` where it can actually be wrong.

import { describe, expect, it } from "vitest";

import type {
  ChecklistRunState,
  ChecklistState,
  ChecklistStepStatus,
  ChecklistStepView,
} from "./investigation-checklist-state.js";
import {
  describeRunOutcome,
  stepNeverRan,
  tallyRunSteps,
} from "./run-outcome.js";

const step = (
  status: ChecklistStepStatus,
  confidence?: ChecklistStepView["confidence"],
): ChecklistStepView => ({
  id: `step-${status}`,
  description: "Measure move",
  status,
  startedAt: status === "queued" ? undefined : "2026-11-30T14:00:00.000Z",
  completedAt: undefined,
  durationMs: status === "completed" || status === "failed" ? 3 : undefined,
  claim: confidence === undefined ? undefined : "A claim",
  confidence,
  evidence: undefined,
  findingId: undefined,
  findingType: undefined,
  comparedWith: undefined,
  stale: false,
});

const run = (
  runState: ChecklistRunState,
  steps: readonly ChecklistStepView[],
): ChecklistState => ({
  symbol: "NVDA",
  investigationId: "inv-1",
  steps,
  runState,
  synthesis: undefined,
  connectionLost: false,
});

/** `n` completed then `m` failed then `k` queued — the shape every terminal
 * run in this product actually has, since the orchestrator is sequential. */
const shape = (
  completed: number,
  failed: number,
  queued: number,
): readonly ChecklistStepView[] => [
  ...Array.from({ length: completed }, () => step("completed")),
  ...Array.from({ length: failed }, () => step("failed")),
  ...Array.from({ length: queued }, () => step("queued")),
];

describe("tallyRunSteps", () => {
  it("counts the three outcomes and subtracts for the rest, so the four always add up", () => {
    const tally = tallyRunSteps([...shape(3, 1, 1), step("running")]);

    expect(tally).toStrictEqual({
      total: 6,
      completed: 3,
      failed: 1,
      notRun: 2,
    });
    expect(tally.completed + tally.failed + tally.notRun).toBe(tally.total);
  });

  it("agrees with the counts `INVESTIGATION_CANCELLED` puts on the wire", () => {
    // The reducer deliberately does NOT write the event's own three counts
    // onto the checklist — they are derivable, and two homes for one fact is
    // what that arm's docblock refuses. This is the derivation, checked
    // against the figures the backend sent for the earliest reachable press
    // (step 1 completed, the other five never started).
    const tally = tallyRunSteps(shape(1, 0, 5));

    expect(tally.completed).toBe(1);
    expect(tally.failed).toBe(0);
    expect(tally.notRun).toBe(5);
  });
});

describe("describeRunOutcome — a run still going", () => {
  it("says nothing at all", () => {
    expect(describeRunOutcome(run("running", shape(2, 0, 4)))).toBeUndefined();
  });
});

describe("describeRunOutcome — completed", () => {
  it("says nothing where every step completed — the ordinary run is unchanged", () => {
    expect(
      describeRunOutcome(run("completed", shape(6, 0, 0))),
    ).toBeUndefined();
  });

  it("states the count and the failures where some steps failed", () => {
    expect(describeRunOutcome(run("completed", shape(5, 1, 0)))).toBe(
      "5 of 6 steps completed, 1 failed.",
    );
  });

  it("does not pluralise the verb `failed` at two — `2 failed`, never `2 faileds` or `2 steps failed`", () => {
    expect(describeRunOutcome(run("completed", shape(4, 2, 0)))).toBe(
      "4 of 6 steps completed, 2 failed.",
    );
  });

  it("says none could answer where every step failed", () => {
    expect(describeRunOutcome(run("completed", shape(0, 6, 0)))).toBe(
      "None of the 6 steps could answer.",
    );
  });

  it("never prints a bare zero where nothing completed", () => {
    // The arm is keyed on `completed === 0` rather than on `failed === total`
    // precisely so this cannot say `0 of 6 steps completed`.
    const sentence = describeRunOutcome(run("completed", shape(0, 6, 0))) ?? "";
    expect(sentence).not.toContain("0 of");
  });
});

describe("describeRunOutcome — cancelled", () => {
  it("states how many steps ran out of how many there were", () => {
    expect(describeRunOutcome(run("cancelled", shape(3, 0, 3)))).toBe(
      "Stopped after 3 of 6 steps.",
    );
  });

  it("counts the step that finished anyway — the narrower race, one higher", () => {
    // Task 7.5.2's own second cancelled shape: the step that was running when
    // `Stop` was pressed completes before the orchestrator notices, so four of
    // six ran rather than three.
    expect(describeRunOutcome(run("cancelled", shape(4, 0, 2)))).toBe(
      "Stopped after 4 of 6 steps.",
    );
  });

  it("adds the failure conjunct where a stopped run had also lost a step", () => {
    expect(describeRunOutcome(run("cancelled", shape(3, 1, 2)))).toBe(
      "Stopped after 4 of 6 steps, 1 failed.",
    );
  });

  it("counts a step that failed as one that RAN, not as one that never did", () => {
    const sentence = describeRunOutcome(run("cancelled", shape(0, 1, 5)));
    expect(sentence).toBe("Stopped after 1 of 6 steps, 1 failed.");
  });

  it("has a sentence for the unreachable zero-steps press rather than a bare numeral", () => {
    // No producer: the orchestrator starts step 1 synchronously before its
    // first `await` (Task 7.5.2 measured it). Asserted because the function is
    // total and `0 of 6` is the one thing a reader must never meet.
    expect(describeRunOutcome(run("cancelled", shape(0, 0, 6)))).toBe(
      "Stopped before any step finished.",
    );
  });
});

describe("describeRunOutcome — failed", () => {
  it("says FAILED rather than STOPPED — nobody pressed anything", () => {
    expect(describeRunOutcome(run("failed", shape(4, 0, 2)))).toBe(
      "The investigation failed after 4 of 6 steps.",
    );
  });

  it("adds no failure conjunct, so the word is never said twice in one sentence", () => {
    const sentence = describeRunOutcome(run("failed", shape(3, 1, 2))) ?? "";
    expect(sentence).toBe("The investigation failed after 4 of 6 steps.");
    expect(sentence.match(/failed/gu)).toHaveLength(1);
  });

  it("has a sentence where the orchestrator threw before any step finished", () => {
    expect(describeRunOutcome(run("failed", shape(0, 0, 6)))).toBe(
      "The investigation failed before any step finished.",
    );
  });
});

describe("describeRunOutcome — the counted noun", () => {
  it("is singular at a denominator of one", () => {
    expect(describeRunOutcome(run("cancelled", [step("failed")]))).toBe(
      "Stopped after 1 of 1 step, 1 failed.",
    );
    expect(describeRunOutcome(run("completed", [step("failed")]))).toBe(
      "None of the 1 step could answer.",
    );
  });

  it("is plural at a denominator of two", () => {
    expect(describeRunOutcome(run("cancelled", shape(1, 0, 1)))).toBe(
      "Stopped after 1 of 2 steps.",
    );
    expect(describeRunOutcome(run("completed", shape(1, 1, 0)))).toBe(
      "1 of 2 steps completed, 1 failed.",
    );
  });

  it("never writes `1 steps` or `2 step` at any terminal shape", () => {
    for (const runState of ["completed", "cancelled", "failed"] as const) {
      for (let total = 1; total <= 6; total += 1) {
        for (let failed = 0; failed <= total; failed += 1) {
          const sentence =
            describeRunOutcome(
              run(runState, shape(total - failed, failed, 0)),
            ) ?? "";
          expect(sentence).not.toMatch(/\b1 steps\b/u);
          expect(sentence).not.toMatch(/\b([02-9]|\d\d) step\b/u);
        }
      }
    }
  });
});

describe("stepNeverRan", () => {
  it("is true for a queued row on a cancelled or failed run", () => {
    expect(stepNeverRan(run("cancelled", shape(1, 0, 5)), step("queued"))).toBe(
      true,
    );
    expect(stepNeverRan(run("failed", shape(1, 0, 5)), step("queued"))).toBe(
      true,
    );
  });

  it("is false for a queued row on a run that is still going — the state it exists to be told apart from", () => {
    expect(stepNeverRan(run("running", shape(1, 0, 5)), step("queued"))).toBe(
      false,
    );
  });

  it("is false for a queued row on a completed run, which ran every step", () => {
    expect(stepNeverRan(run("completed", shape(6, 0, 0)), step("queued"))).toBe(
      false,
    );
  });

  it("is false for a row that ran, however the run ended", () => {
    for (const status of ["running", "completed", "failed"] as const) {
      expect(stepNeverRan(run("cancelled", shape(1, 0, 5)), step(status))).toBe(
        false,
      );
    }
  });
});
