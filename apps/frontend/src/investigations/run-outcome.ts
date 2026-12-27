// **What a finished run actually did, in one sentence** (Task 7.5.3) — the
// run-level half of Story 7.5's AC 8, where Tasks 7.5.1 and 7.5.2 built the
// per-row half.
//
// ## Why a module of its own rather than a function in the component
//
// Because the sentence has **two renderings and one home**. It is drawn under
// the checklist (`InvestigationChecklist.tsx`) and spoken in the run's own
// terminal announcement (`use-investigation.ts`'s `liveRegionText`), which is
// ADR 0029's one-fact-one-home rule in the shape this product already uses
// everywhere — `measured-set.ts` is the same shape one feature module over,
// built once and read by the two regions that state the same denominator.
// A sentence assembled in the component would be a second copy the day the
// live region's own wording moved.
//
// ## The register is `Movers`'/`Market breadth`' own
//
// *State the population and the cut*: `5 of 6 steps completed, 1 failed.` is
// `Of the 516 companies we track, 455 were heard from…` at this scale. No
// threshold, no status word, no verdict about the product — the counts and
// nothing else, the same decision the ranked regions' footers took and the
// same one Story 3.10 took for a feed that has stopped.
//
// ## And it says nothing at all about an ordinary run
//
// A run where every step completed draws **no sentence**, which is this
// module's `undefined`. Seven ticks already say it on screen, and a line reading
// `7 of 7 steps completed` would be a second home for a fact a reader can
// count — ADR 0029's rule that a clause renders only when its own data is
// present, arriving at a summary rather than at a provenance ledger. What
// earns the sentence is the thing the glyphs cannot be counted for at a
// glance: **how many of the seven never answered, and why not**.

import type {
  ChecklistState,
  ChecklistStepView,
} from "./investigation-checklist-state.js";

/**
 * **The three counts a terminal run has, derived rather than carried.**
 *
 * `INVESTIGATION_CANCELLED` puts `completedStepCount`/`failedStepCount`/
 * `notRunStepCount` on the wire and the reducer deliberately does **not**
 * write them onto the checklist (its own `INVESTIGATION_CANCELLED` arm says
 * why: two homes for one fact with nothing saying which wins). This is the
 * derivation those three exist to be checked against, and it is the only
 * producer of the figures this sentence spells.
 *
 * `notRun` is a subtraction rather than a count of `queued` rows, so a row in
 * any other non-terminal status is accounted for rather than silently
 * dropped out of a denominator that must add up.
 */
export interface RunStepTally {
  readonly total: number;
  readonly completed: number;
  readonly failed: number;
  readonly notRun: number;
}

export function tallyRunSteps(
  steps: readonly ChecklistStepView[],
): RunStepTally {
  let completed = 0;
  let failed = 0;
  for (const step of steps) {
    if (step.status === "completed") completed += 1;
    if (step.status === "failed") failed += 1;
  }
  return {
    total: steps.length,
    completed,
    failed,
    notRun: steps.length - completed - failed,
  };
}

/**
 * **The counted noun, written once** — `1 step` against `2 steps`, keyed on
 * the **denominator** because that is the noun every clause below attaches to
 * (`5 of 6 steps`, never `5 steps of 6`).
 *
 * This product shipped a counted noun disagreeing with its own count once
 * already — `1 are high`, in the one sentence on the topology a listener
 * hears, in two separate builders (Story 6.8) — which is why the agreement is
 * one function here and is tested at the boundary counts rather than at the
 * only count that occurs in practice.
 *
 * **`failed` needs no agreement at all and that is deliberate rather than an
 * omission.** It is a past-tense verb, so `1 failed` and `2 failed` are both
 * right — the same escape `measured-set.ts`'s own `had` clause takes, and the
 * reason the conjunct is `, 1 failed` rather than `, 1 step failed`.
 */
const stepsWord = (total: number): string => (total === 1 ? "step" : "steps");

/**
 * **What a terminal run says about itself, or `undefined` where it has
 * nothing to add** — total over all four `ChecklistRunState` arms, so a fifth
 * one is a compile error here rather than a finished run with no account of
 * itself.
 *
 * Reading the arms in order:
 *
 * - **`running`** — nothing yet. A sentence counting *so far* would re-draw
 *   itself on every step and would be read as an outcome mid-run.
 * - **`completed` with nothing failed** — `undefined`, see this module's
 *   header. The ordinary run is unchanged by this task.
 * - **`completed` with everything failed** — `None of the 6 steps could
 *   answer.` The arm is keyed on `completed === 0` rather than on
 *   `failed === total`, which are the same condition on a completed run
 *   (every step runs, so the two are each other's complement) and differ only
 *   in which numeral an unreachable mixture would print: this one prints
 *   none, where the other would render `0 of 6 steps completed`.
 * - **`completed` with some failed** — `5 of 6 steps completed, 1 failed.`
 * - **`cancelled`** — `Stopped after 3 of 6 steps.`, and the `, 1 failed`
 *   conjunct where the reader stopped a run that had also lost a step. The
 *   count is `completed + failed`: *steps that ran*, which is the fact the
 *   never-run rows beside it are the complement of. **Both of this task's two
 *   cancelled shapes land here** — the common one (steps never started) and
 *   the narrower race where the step that was running when `Stop` was pressed
 *   finished anyway, which differs only in that count being one higher.
 * - **`failed`** — the orchestrator's own machinery threw
 *   (`INVESTIGATION_FAILED`, whose single producer is Task 7.5.1's outer net).
 *   It says *failed*, never *stopped*: nobody pressed anything. No `, n
 *   failed` conjunct, because the two senses of the word in one sentence read
 *   as one thing said twice, and the rows' own triangles already carry it.
 *
 * **The trailing stop is this sentence's own**, unlike `describeMeasuredSet`'s
 * clause-with-no-punctuation: there is no caller that goes on to say anything
 * after it, and the live region composes it with a second sentence rather
 * than extending it.
 */
export function describeRunOutcome(state: ChecklistState): string | undefined {
  if (state.runState === "running") return undefined;

  const { total, completed, failed } = tallyRunSteps(state.steps);
  const ran = completed + failed;
  const noun = stepsWord(total);

  switch (state.runState) {
    case "cancelled": {
      // `ran === 0` has no producer — the orchestrator starts step 1
      // synchronously before its first `await`, so the earliest reachable
      // press leaves step 1 completed or failed (Task 7.5.2 measured and
      // recorded it). Written anyway, because this function is total over its
      // input and a `0 of 6` numeral is the one thing a reader must never
      // meet from a path nobody checked.
      if (ran === 0) return "Stopped before any step finished.";
      const stopped = `Stopped after ${String(ran)} of ${String(total)} ${noun}`;
      return failed === 0
        ? `${stopped}.`
        : `${stopped}, ${String(failed)} failed.`;
    }
    case "failed":
      return ran === 0
        ? "The investigation failed before any step finished."
        : `The investigation failed after ${String(ran)} of ${String(total)} ${noun}.`;
    case "completed":
      if (failed === 0) return undefined;
      if (completed === 0)
        return `None of the ${String(total)} ${noun} could answer.`;
      return (
        `${String(completed)} of ${String(total)} ${noun} completed, ` +
        `${String(failed)} failed.`
      );
    default: {
      const unhandled: never = state.runState;
      return unhandled;
    }
  }
}

/**
 * **Did this run end before this row ever started?** — the condition the `not
 * run` word in the row's own duration column is drawn under (Task 7.5.3).
 *
 * Two conjuncts, and both are load-bearing. The run has to have **settled in a
 * state that stops the queue** — a `cancelled` or `failed` run is the only
 * kind with rows that will never run, where a `completed` one ran all seven and
 * a `running` one still might. And the row has to be **`queued`**: a row left
 * `running` at a terminal event is a different, non-reachable oddity and
 * keeps its ring rather than being told it never started.
 */
export function stepNeverRan(
  state: ChecklistState,
  step: ChecklistStepView,
): boolean {
  if (state.runState !== "cancelled" && state.runState !== "failed") {
    return false;
  }
  return step.status === "queued";
}
