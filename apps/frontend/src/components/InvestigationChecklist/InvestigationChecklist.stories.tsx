import type { Confidence } from "@marketpulse/shared";
import { CLAIM_CEILING, CONFIDENCE_LEVELS } from "@marketpulse/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment } from "react";

import type { ChecklistState } from "../../investigations/index.js";
import { CONNECTION_LOST_SENTENCE } from "../../investigations/index.js";
import gridStyles from "../stories.module.css";
import { InvestigationChecklist } from "./InvestigationChecklist.js";

// The checklist's glyph states and the dropped-stream sentence — Task 7.1.4,
// and a fourth state (`failed`) since Task 7.5.1. Every story below is a plain `ChecklistState`, built by hand rather
// than run through a stream: this component takes a view and draws it, and
// `use-investigation.test.ts`/`investigation-checklist-state.test.ts` are
// where the reducer that produces one is proven.

const meta = {
  title: "Investigations/InvestigationChecklist",
  component: InvestigationChecklist,
  parameters: { layout: "padded" },
  /**
   * **The ordinary case, stated once** (Task 7.4.4): every security in the
   * tracked universe. `UntrackedSubject` below is the one story that overrides
   * it, which is also the one state the sentence it draws is reachable in.
   */
  args: { subjectUntracked: false },
} satisfies Meta<typeof InvestigationChecklist>;

export default meta;

type Story = StoryObj<typeof meta>;

const queued: ChecklistState = {
  symbol: "NVDA",
  investigationId: "inv-1",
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

const running: ChecklistState = {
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

const completed: ChecklistState = {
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

/** The same claim as {@link completed}'s own row, carried forward dimmed —
 * `ConfidenceMark`'s own `Stale` story is the mark alone; this is the whole
 * row, mid-second-press, status reset to `queued` exactly as `resetForNewRun`
 * leaves it (Task 7.3.3, AC 11). */
const staleClaim: ChecklistState = {
  ...completed,
  investigationId: undefined,
  runState: "running",
  steps: completed.steps.map((step) => ({
    ...step,
    id: undefined,
    description: undefined,
    status: "queued",
    startedAt: undefined,
    completedAt: undefined,
    durationMs: undefined,
    stale: true,
  })),
};

/** **AC 3's own case** (Task 7.3.5): `compare_securities` answers
 * `inapplicable` for `XLK` itself — the question does not arise, which
 * mints no `Finding` at all. The row still draws a sentence saying why,
 * with no confidence mark — never the silence this story's own Phase 3
 * verification found shipped instead. */
const inapplicable: ChecklistState = {
  symbol: "XLK",
  investigationId: "inv-1",
  steps: [
    {
      id: "step-4",
      description: "Compare against sector benchmark",
      status: "completed",
      startedAt: "2026-11-24T14:00:00.000Z",
      completedAt: "2026-11-24T14:00:00.000Z",
      durationMs: 0,
      claim: "Sector comparison — it is the sector benchmark itself",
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

const dropped: ChecklistState = {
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
  connectionLost: true,
};

/**
 * **The whole pipeline, mid-run — Task 7.2.7's own subject.** Seven rows since
 * Task 8.6.1, which
 * is what a reader meets from the first frame after a press: `optimisticChecklist`
 * seeds `INVESTIGATION_STEP_COUNT` rows rather than one that grows into seven, so
 * the checklist's HEIGHT is settled before any response arrives.
 *
 * The sentences below are the seven tools' own `description`s copied for a
 * workshop illustration; each one's single home is the tool that declares it
 * (`tool-return-percentile.ts` and six beside it), and nothing reads this
 * story — a sentence that changes there and not here makes a story look dated,
 * never the product wrong.
 */
const wholePipeline: ChecklistState = {
  symbol: "NVDA",
  investigationId: "inv-1",
  steps: [
    {
      id: "step-1",
      description: "Measure move",
      status: "completed",
      startedAt: "2026-11-20T14:00:00.000Z",
      completedAt: "2026-11-20T14:00:00.001Z",
      durationMs: 1,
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
      description: "Measure price anomaly",
      status: "completed",
      startedAt: "2026-11-20T14:00:00.001Z",
      completedAt: "2026-11-20T14:00:00.001Z",
      durationMs: 0,
      claim: "−4.20% over 5 min — 94th of 4,620",
      confidence: "SUPPORTED",
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    },
    {
      id: "step-3",
      description: "Measure volume anomaly",
      status: "completed",
      startedAt: "2026-11-20T14:00:00.001Z",
      completedAt: "2026-11-20T14:00:00.001Z",
      durationMs: 0,
      claim: "Volume rate — no stored distribution to rank against",
      confidence: "UNKNOWN",
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    },
    {
      id: "step-4",
      description: "Compare against sector benchmark",
      status: "completed",
      startedAt: "2026-11-20T14:00:00.001Z",
      completedAt: "2026-11-20T14:00:00.002Z",
      durationMs: 1,
      claim: "−3.10 pts against XLK over 5 min — 92nd of 3,180",
      confidence: "SUPPORTED",
      evidence: undefined,
      findingId: undefined,
      findingType: undefined,
      comparedWith: undefined,
      stale: false,
    },
    {
      id: "step-5",
      description: "Calculate market breadth",
      status: "running",
      startedAt: "2026-11-20T14:00:00.002Z",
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
    // **The seventh row** (Task 8.6.1) — queued, like the one above it,
    // because the industry-breadth step runs between market breadth and the
    // correlation and this illustration is mid-run.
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

/** The same seven rows as a reader meets them in the FIRST frame after the
 * press — every one queued, every one holding room for a sentence that has
 * not arrived yet. */
const wholePipelineQueued: ChecklistState = {
  ...wholePipeline,
  investigationId: undefined,
  steps: wholePipeline.steps.map(() => ({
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
  })),
};

/**
 * **One step failed, the rest unharmed — Task 7.5.1, and AC 8's own subject.**
 *
 * `compare_securities` threw; the three steps before it kept their claims,
 * the three after it ran normally, and the investigation completed. What to
 * look at: whether *succeeded*, *failed* and *never ran* are distinguishable at
 * a glance, and whether one `alert` triangle among six ticks reads as *this one
 * step could not be done* rather than as *something is wrong with the
 * product*. There is deliberately no `Retry?` — struck from this story at Gate
 * 1 — and no colour anywhere: the triangle is the whole encoding.
 */

/**
 * **The three rows after the failed one, in the pipeline's own order** — the
 * description and claim each draws, named rather than derived from an index.
 *
 * One entry per row from position 4 onward, so adding an eighth tool is a
 * missing entry (the row keeps its seeded description) rather than a row
 * silently drawing the wrong tool's name.
 */
const TAIL_ROWS: readonly { description: string; claim: string }[] = [
  {
    description: "Calculate market breadth",
    claim: "Market breadth — 214 up, 287 down of 501",
  },
  {
    description: "Calculate industry breadth",
    // The shipped grammar verbatim since Task 8.6.2 — the group named in
    // front of `breadthClaim`'s own figures, including the tail.
    claim:
      "Semiconductors & Semiconductor Equipment — " +
      "4 up, 16 down, 0 flat of 20 measured in the last 5 min",
  },
  {
    description: "Calculate return correlation",
    claim: "Market correlation — r = 0.78 against SPY over 60 sessions",
  },
];

const oneStepFailed: ChecklistState = {
  ...wholePipeline,
  runState: "completed",
  steps: wholePipeline.steps.map((step, index) => {
    if (index === 3) {
      return {
        ...step,
        status: "failed" as const,
        completedAt: step.startedAt,
        durationMs: 12,
        claim: undefined,
        confidence: undefined,
      };
    }
    if (index < 3) return step;
    // **Keyed on the row rather than on `index === 4`** (Task 8.6.1). The
    // branch this replaces read *market breadth at 4, correlation otherwise*,
    // so the day a seventh tool went in at position 5 the sixth and seventh
    // rows BOTH drew `Calculate return correlation` — a story that names a
    // tool the pipeline does not run at that row, with nothing asserting it
    // and nobody reading it but a person. The same defect shape this task
    // found in `investigation-timeline-keyboard.spec.ts`: a position
    // expressed as arithmetic over a count that moved.
    const tail = TAIL_ROWS[index - 4];
    return {
      ...step,
      id: `step-${String(index + 1)}`,
      ...(tail ?? {}),
      status: "completed" as const,
      completedAt: "2026-11-30T14:00:00.003Z",
      durationMs: 1,
      confidence: "SUPPORTED" as const,
    };
  }),
};

/** Every step failed — AC 2's own limiting case, and still a `completed`
 * investigation. Worth a look because seven triangles is the state that most
 * easily reads as a broken product rather than as seven honest absences. */
const everyStepFailed: ChecklistState = {
  ...oneStepFailed,
  steps: oneStepFailed.steps.map((step, index) => ({
    ...step,
    id: `step-${String(index + 1)}`,
    description: step.description ?? "Calculate return correlation",
    status: "failed" as const,
    startedAt: step.startedAt ?? "2026-11-30T14:00:00.000Z",
    completedAt: step.startedAt ?? "2026-11-30T14:00:00.000Z",
    durationMs: 12,
    claim: undefined,
    confidence: undefined,
  })),
};

/**
 * **A run the reader stopped, with steps that never started — Task 7.5.3, and
 * the common cancelled shape.**
 *
 * Three steps ran, four never did, and the investigation's own terminal event
 * was `INVESTIGATION_CANCELLED`. What to look at: whether the four
 * never-started rows read as *this never happened* rather than as *still
 * waiting* — the marker is deliberately the same dashed one a queued row
 * draws, so the `not run` word in the duration column and the sentence beneath
 * the rows are the whole difference. And whether the sentence reads as a
 * statement of fact rather than as an apology.
 */
const stoppedWithStepsNeverRun: ChecklistState = {
  ...wholePipeline,
  runState: "cancelled",
  steps: wholePipeline.steps.map((step, index) =>
    index < 3
      ? step
      : {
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
        },
  ),
};

/**
 * **The narrower cancelled race — Task 7.5.3's second shape.**
 *
 * The step that was running when `Stop` was pressed finished anyway, because
 * the orchestrator never interrupts a call in flight (AC 1): four of seven ran
 * rather than three. Visually it differs from {@link stoppedWithStepsNeverRun}
 * by one row and by one numeral, which is the point — the picture must not
 * claim three where four happened.
 */
const stoppedWithTheRunningStepFinishing: ChecklistState = {
  ...stoppedWithStepsNeverRun,
  steps: stoppedWithStepsNeverRun.steps.map((step, index) =>
    index === 3
      ? {
          id: "step-4",
          description: "Compare against sector benchmark",
          status: "completed" as const,
          startedAt: "2026-11-30T14:00:00.001Z",
          completedAt: "2026-11-30T14:00:00.002Z",
          durationMs: 1,
          claim: "−3.10 pts against XLK over 5 min — 92nd of 3,180",
          confidence: "SUPPORTED" as const,
          evidence: undefined,
          findingId: undefined,
          findingType: undefined,
          comparedWith: undefined,
          stale: false,
        }
      : step,
  ),
};

/**
 * **The orchestrator's own machinery threw — `INVESTIGATION_FAILED`, whose
 * single producer is Task 7.5.1's outer net.** Not a tool throwing (that is
 * {@link oneStepFailed}, and the run still completes): a store write, the
 * clock or an event append failing, which no machine has produced. Here
 * because the run state exists and draws both of this task's treatments, and
 * because its sentence must say *failed* where the cancelled one says
 * *stopped* — nobody pressed anything.
 */
const orchestratorFailed: ChecklistState = {
  ...stoppedWithStepsNeverRun,
  runState: "failed",
};

/**
 * **The probe target AC 6's ceiling was taken against — the worst case, not an
 * edge case.**
 *
 * Every row completed, every claim exactly `CLAIM_CEILING` characters, and all
 * four confidence levels drawn including the one with no producer in this epic.
 * The tail is `·` rather than words so that the line is at the ceiling **by
 * construction** and cannot drift if that constant moves: the longest claim the
 * six shipped `toFinding` functions can actually produce is 66 characters
 * (`Market correlation — the benchmark’s history crosses a price break`,
 * measured over the full cross-product of `FINDING_TYPES` and
 * `TOOL_REFUSAL_CLAIMS` at Task 7.3.2), and this story pads that to the bound
 * so the probe measures the worst line the mint will ever permit rather than
 * the worst one it happens to emit today.
 *
 * Refusal claims are the longest sentences this product draws and a zero-bar
 * store refuses every step, which is why the empty store is the measurement's
 * worst case — and why these seven rows, rather than `WholePipeline`'s, are what
 * `pnpm probe` was pointed at.
 *
 * ## Amended 2026-12-27 (Task 8.6.2) — the padding had NO wrap opportunity in
 * ## it, so this story could not measure the thing it exists to measure
 *
 * The tail was `·c·c·c…` — a run with no space in it, which CSS line breaking
 * treats as **one unbreakable token**. It overflowed the claim column instead
 * of wrapping, so the row's height was *independent of the ceiling*: raising
 * `CLAIM_CEILING` from 72 to 104 and re-probing returned **byte-identical**
 * grid tracks, which read exactly like a stale build and was diagnosed as one.
 * The pad unit is now a **space** followed by the level's own initial, keeping
 * the per-level distinction the `·` tail carried while offering a break at
 * every space, so the rows move when the constant does. The figures the new
 * ceiling was set from are in that constant's own amendment and were taken
 * against **real prose** of each length rather than against this padding,
 * because a run of spaced single letters is narrower per character than a
 * sentence — a character ceiling is a proxy for a pixel budget, and this story
 * is the proxy's own worst case rather than the budget's.
 */
const atTheCeiling = (level: Confidence): string =>
  "Market correlation — the benchmark’s history crosses a price break".padEnd(
    CLAIM_CEILING,
    ` ${level.slice(0, 1).toLowerCase()}`,
  );

const ceilingClaims: ChecklistState = {
  ...wholePipeline,
  steps: wholePipeline.steps.map((step, index) => {
    const level =
      CONFIDENCE_LEVELS[index % CONFIDENCE_LEVELS.length] ?? "UNKNOWN";
    return {
      ...step,
      id: `step-${String(index + 1)}`,
      description: step.description ?? "Calculate return correlation",
      status: "completed" as const,
      durationMs: 1,
      claim: atTheCeiling(level),
      confidence: level,
    };
  }),
  runState: "completed",
};

/**
 * **The six states Task 7.5.3's probe sweep compares, in one list** — read by
 * both grids below, so the greyscale look and the colour one are the same six
 * states rather than two lists that agree today.
 */
const TERMINAL_SHAPES: readonly (readonly [string, ChecklistState])[] = [
  ["completed, nothing failed", ceilingClaims],
  ["completed, one step failed", oneStepFailed],
  ["completed, every step failed", everyStepFailed],
  ["stopped, three never ran", stoppedWithStepsNeverRun],
  ["stopped, the running step finished", stoppedWithTheRunningStepFinishing],
  ["the orchestrator failed", orchestratorFailed],
];

export const ClaimsAtTheCeiling: Story = {
  args: {
    checklist: ceilingClaims,
    announcement: "",
    pastCoverThreshold: false,
  },
};

export const Queued: Story = {
  args: {
    checklist: queued,
    announcement: "",
    pastCoverThreshold: false,
  },
};
/** First paint, all seven rows — Task 7.2.7's Done-when 1. */
export const SeededOnPress: Story = {
  args: {
    checklist: wholePipelineQueued,
    announcement: "",
    pastCoverThreshold: false,
  },
};
/** Four complete, one running, one still queued — `PRODUCT_SPEC.md` §14's
 * own example shape, which draws the whole checklist at once. */
export const WholePipeline: Story = {
  args: {
    checklist: wholePipeline,
    announcement: "Calculate market breadth running",
    pastCoverThreshold: true,
  },
};
// Running, UNDER the 160 ms cover threshold — a static ring, no breathing.
// This is the ordinary case for this story's own one-tool run.
export const Running: Story = {
  args: {
    checklist: running,
    announcement: "",
    pastCoverThreshold: false,
  },
};
// Running, PAST the threshold — the same static ring, plus the breathing
// row-ground. `pastCoverThreshold` is the one thing that tells these two
// stories apart; neither reads `step.status` for it.
export const RunningBreathing: Story = {
  args: {
    checklist: running,
    announcement: "Measure move running",
    pastCoverThreshold: true,
  },
};
export const Completed: Story = {
  args: {
    checklist: completed,
    announcement: "Measure move complete, 120 ms",
    pastCoverThreshold: false,
  },
};
/** A second press, mid-run: the prior claim is still on screen, dimmed,
 * while the glyph has gone back to queued — AC 11's own case. Compare
 * against `Completed` above, same claim, full ink. */
export const Stale: Story = {
  args: {
    checklist: staleClaim,
    announcement: "",
    pastCoverThreshold: false,
  },
};
/** AC 3: the inapplicability's own sentence, no confidence mark at all —
 * compare against `Completed` above, which has one. */
export const Inapplicable: Story = {
  args: {
    checklist: inapplicable,
    announcement: "",
    pastCoverThreshold: false,
  },
};
/** One failed step among five real answers — Task 7.5.1. */
export const OneStepFailed: Story = {
  args: {
    checklist: oneStepFailed,
    announcement: "",
    pastCoverThreshold: false,
  },
};
/** Every step failed, and the investigation still completed — AC 2's limit. */
export const EveryStepFailed: Story = {
  args: {
    checklist: everyStepFailed,
    announcement: "",
    pastCoverThreshold: false,
  },
};
/** A stopped run with steps that never started — Task 7.5.3. */
export const StoppedWithStepsNeverRun: Story = {
  args: {
    checklist: stoppedWithStepsNeverRun,
    announcement: "Stopped after 3 of 6 steps. 3 findings supported",
    pastCoverThreshold: false,
  },
};
/** A stopped run whose running step finished anyway — the narrower race. */
export const StoppedWithTheRunningStepFinishing: Story = {
  args: {
    checklist: stoppedWithTheRunningStepFinishing,
    announcement: "Stopped after 4 of 6 steps. 4 findings supported",
    pastCoverThreshold: false,
  },
};
/** The orchestrator itself failed — `INVESTIGATION_FAILED`, no producer on
 * any machine this product runs. */
export const OrchestratorFailed: Story = {
  args: {
    checklist: orchestratorFailed,
    announcement: "The investigation failed after 3 of 6 steps.",
    pastCoverThreshold: false,
  },
};

/**
 * **The five terminal shapes beside a normal completed run — Task 7.5.3's own
 * Done-when 1, and the one picture AC 8 is actually judged from.**
 *
 * `pnpm probe --story investigations-investigationchecklist--terminal-shapes`
 * at all four widths is this task's acceptance evidence: nothing below
 * `pnpm e2e` sees a layout, and `pnpm e2e` cannot force a real tool to throw
 * (CI has zero bars and no provider, so every tool there refuses rather than
 * throws) — so a person's look at this grid is what answers *distinguishable
 * at a glance*, not a green suite.
 *
 * What to compare, in order: the first row has no sentence at all (the
 * ordinary run is unchanged by this task), and each of the five below it
 * states a different fact in words — a count with a failure, a count with
 * none answering, two different stopped counts — with `not run` appearing in
 * the duration column of exactly the rows that never started.
 */
export const TerminalShapes: Story = {
  args: {
    checklist: ceilingClaims,
    announcement: "",
    pastCoverThreshold: false,
  },
  parameters: { controls: { disable: true } },
  render: () => (
    <div className={gridStyles.grid}>
      {TERMINAL_SHAPES.map(([label, state]) => (
        <Fragment key={label}>
          <span className={gridStyles.label}>{label}</span>
          {/*
           * **Wrapped, because this component renders a FRAGMENT** — a live
           * region, the list and (since Task 7.5.3) the outcome sentence are
           * two or three siblings, and a grid places each of them in a cell of
           * its own. Without this the six states interleave and a label sits
           * beside the previous state's sentence, which is what the first
           * probe of this grid photographed.
           */}
          <div>
            <InvestigationChecklist
              checklist={state}
              announcement=""
              pastCoverThreshold={false}
              subjectUntracked={false}
            />
          </div>
        </Fragment>
      ))}
    </div>
  ),
};

/** **`grayscale(1)` over the same six — Task 7.5.3's Done-when 1's own
 * "never by hue alone".** Every difference between these six is a word, a
 * numeral or a glyph silhouette; this grid is where that is confirmed rather
 * than asserted. */
export const TerminalShapesInGreyscale: Story = {
  args: {
    checklist: ceilingClaims,
    announcement: "",
    pastCoverThreshold: false,
  },
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ filter: "grayscale(1)" }} className={gridStyles.grid}>
      {TERMINAL_SHAPES.map(([label, state]) => (
        <Fragment key={label}>
          <span className={gridStyles.label}>{label}</span>
          {/*
           * **Wrapped, because this component renders a FRAGMENT** — a live
           * region, the list and (since Task 7.5.3) the outcome sentence are
           * two or three siblings, and a grid places each of them in a cell of
           * its own. Without this the six states interleave and a label sits
           * beside the previous state's sentence, which is what the first
           * probe of this grid photographed.
           */}
          <div>
            <InvestigationChecklist
              checklist={state}
              announcement=""
              pastCoverThreshold={false}
              subjectUntracked={false}
            />
          </div>
        </Fragment>
      ))}
    </div>
  ),
};
export const Dropped: Story = {
  args: {
    checklist: dropped,
    announcement: CONNECTION_LOST_SENTENCE,
    pastCoverThreshold: false,
  },
};

/**
 * **An untracked subject — Task 7.4.4, Done-when 4's second half.**
 *
 * `/securities/PSKY` or `/securities/ZZZZ`: `get_related_securities` refuses
 * outright, so **no `WORKSPACE_COMMAND` is ever sent** and `/`'s topology does
 * not react at all. Without the sentence beneath the rows, that absence is
 * indistinguishable from the feature being broken.
 *
 * What to look at: whether a quiet, uncoloured, markerless sentence under
 * seven rows reads as *this question does not arise for this security*
 * rather than as a failure. It deliberately carries no `Marker` and spends no
 * ink from the status palette, and it is drawn only once a run has been pressed
 * — compare {@link Invisible}, where nothing has.
 */
export const UntrackedSubject: Story = {
  args: {
    checklist: { ...wholePipeline, symbol: "ZZZZ" },
    announcement: "",
    pastCoverThreshold: false,
    subjectUntracked: true,
  },
};

// Nothing pressed yet — Done-when 2. This component renders nothing at all
// here; the `Investigate` button lives in `Region`'s own `meta` slot
// (`SecurityExplorer.tsx`) and is never hidden regardless of this state.
export const Invisible: Story = {
  args: {
    checklist: undefined,
    announcement: "",
    pastCoverThreshold: false,
  },
};

export const AllPermutations: Story = {
  args: {
    checklist: queued,
    announcement: "",
    pastCoverThreshold: false,
  },
  parameters: { controls: { disable: true } },
  render: () => (
    <div className={gridStyles.grid}>
      <span className={gridStyles.label}>queued</span>
      <InvestigationChecklist
        checklist={queued}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>running, under 160ms</span>
      <InvestigationChecklist
        checklist={running}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>running, breathing</span>
      <InvestigationChecklist
        checklist={running}
        announcement=""
        pastCoverThreshold
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>completed</span>
      <InvestigationChecklist
        checklist={completed}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>failed</span>
      <InvestigationChecklist
        checklist={oneStepFailed}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>connection lost</span>
      <InvestigationChecklist
        checklist={dropped}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
    </div>
  ),
};

/**
 * **`grayscale(1)` — Done-when 5.** The four glyphs are told apart by
 * silhouette alone (`Marker`'s `dashed`/`ring`, `Icon`'s `check` and, since
 * Task 7.5.1, `Icon`'s `alert`) and the
 * breathing ground moves between two achromatic surface tones — nothing
 * here spends the price palette or the anomaly ramp, so nothing here is lost
 * when hue is.
 */
export const InGreyscale: Story = {
  args: {
    checklist: queued,
    announcement: "",
    pastCoverThreshold: false,
  },
  render: () => (
    <div style={{ filter: "grayscale(1)" }} className={gridStyles.grid}>
      <span className={gridStyles.label}>queued</span>
      <InvestigationChecklist
        checklist={queued}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>running, breathing</span>
      <InvestigationChecklist
        checklist={running}
        announcement=""
        pastCoverThreshold
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>completed</span>
      <InvestigationChecklist
        checklist={completed}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
      <span className={gridStyles.label}>failed beside completed</span>
      <InvestigationChecklist
        checklist={oneStepFailed}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
      />
    </div>
  ),
};

/**
 * **The timeline arm** (Task 8.4.1) — `/investigations/:id`'s own checklist.
 *
 * Two things are different from every story above and both are on purpose: the
 * rows are ordered by when each step actually STARTED rather than by its queue
 * position, and every row is a keyboard stop (`Tab` into the list, then
 * `Up`/`Down`). The focus ring is the global one turned inward, because
 * adjacent rows' border-boxes touch — press `Tab` and walk the list here to see
 * it sit inside the row's own padding rather than over its neighbours.
 *
 * The fixture's fourth step deliberately started BEFORE its third, so the drawn
 * order and the queue order visibly disagree; the never-started rows draw last,
 * in their own queue order.
 */
const timelineOutOfOrder: ChecklistState = {
  ...wholePipeline,
  steps: wholePipeline.steps.map((step, index) =>
    index === 2
      ? { ...step, startedAt: "2026-11-20T14:00:09.000Z" }
      : index === 3
        ? { ...step, startedAt: "2026-11-20T14:00:03.000Z" }
        : step,
  ),
};

export const Timeline: Story = {
  args: {
    checklist: timelineOutOfOrder,
    announcement: "",
    pastCoverThreshold: false,
    subjectUntracked: false,
    showEvidence: true,
    timeline: true,
  },
};

/*
 * ============================================================================
 * The composed claim (Task 8.6.4, Story 8.6's exit criterion)
 * ============================================================================
 *
 * `/investigations/:id` only — the security page draws the seventh row and not
 * this block, so every story below passes `showSynthesis` beside `timeline`
 * exactly as `InvestigationRun.tsx` does.
 */

/**
 * The seven rows with every description a real pipeline sends, and a
 * `findingId` on the two the composed claim rests on.
 *
 * The ids matter and the positions do not: `synthesisSources` joins
 * `SynthesisView.sourceFindingIds` against each row's own `findingId`, never
 * against a position — see that function's own docblock for the defect that
 * prevents.
 */
const SYNTHESIS_DESCRIPTIONS = [
  "Measure move",
  "Measure price anomaly",
  "Measure volume anomaly",
  "Compare against sector benchmark",
  "Calculate market breadth",
  "Calculate industry breadth",
  "Compare against the broad market",
] as const;

const synthesisRows: ChecklistState = {
  ...wholePipeline,
  runState: "completed",
  steps: wholePipeline.steps.map((step, index) => ({
    ...step,
    id: `step-${String(index + 1)}`,
    description: SYNTHESIS_DESCRIPTIONS[index] ?? "Measure move",
    status: "completed" as const,
    startedAt: "2026-12-27T14:00:00.000Z",
    completedAt: "2026-12-27T14:00:00.001Z",
    durationMs: 1,
    claim: step.claim ?? "Measured",
    confidence: step.confidence ?? ("SUPPORTED" as const),
    findingId:
      index === 1
        ? "finding-price"
        : index === 5
          ? "finding-industry"
          : undefined,
  })),
};

/**
 * **The composed claim as a real run produces it** — this developer's own
 * store, recorded 2026-12-27 off `GET /investigations/:id/events`:
 *
 * ```
 * {"composed":true,"claim":"Semiconductors & Semiconductor Equipment — the
 *  price move was not measured against it","confidence":"POSSIBLE",…}
 * ```
 *
 * `unmeasured` is the arm every gated machine meets, permanently: CI has zero
 * bars so the price step refuses there for ever, and this machine's store is
 * 71 sessions behind with no provider and lands identically.
 *
 * **Amended 2026-12-28 (Task 8.6.6), and the recording above is left standing
 * as the record of what that run emitted.** The product now draws two things
 * differently in this exact state: the claim **names its two spans** (the
 * sentence above compared a five-minute return against a change-from-close
 * lean and said neither), and the mark reads **`UNKNOWN` rather than
 * `POSSIBLE`** — a sentence whose content is *the comparison was not made* is
 * an absence, and `POSSIBLE` claimed some evidence for it. The fixture below
 * is what a run emits today.
 */
const synthesisComposed: ChecklistState = {
  ...synthesisRows,
  synthesis: {
    findingId: "finding-synthesis",
    claim:
      "Semiconductors & Semiconductor Equipment — the five-minute move was" +
      " not measured against its day",
    confidence: "UNKNOWN",
    sourceFindingIds: ["finding-price", "finding-industry"],
    stale: false,
  },
};

/**
 * **The longest claim this producer can make — 102 characters** (95 until
 * 2026-12-28, when Task 8.6.6 named the two spans the sentence compares), the
 * `neither` clause against the longest curated industry label
 * (`Pharmaceuticals, Biotechnology & Life Sciences`). The `unmeasured` clause
 * ties it at the same length; this story draws the `neither` one because a real
 * route cannot produce it.
 *
 * It is **not** `CLAIM_CEILING` (104): that bound is the mint's, measured
 * against a line drawn in a checklist ROW, and `synthesis-claim.ts`'s own
 * docblock records the clause budget — 55 characters — that designed this
 * grammar rather than raising the ceiling a second time. This block's
 * reservation is sized from the figure above, because it is the widest string
 * this surface can actually be handed.
 *
 * This story is what figure 2 of the task's own table was taken against — a
 * real route cannot produce it, because the `neither` relation needs both
 * sides measured and no store here has a price percentile.
 */
const synthesisAtTheCeiling: ChecklistState = {
  ...synthesisComposed,
  synthesis: {
    ...synthesisComposed.synthesis,
    claim:
      "Pharmaceuticals, Biotechnology & Life Sciences — either the" +
      " five-minute move or its day pointed no way",
    confidence: "UNKNOWN",
    sourceFindingIds: ["finding-price", "finding-industry"],
    findingId: "finding-synthesis",
    stale: false,
  },
};

export const SynthesisComposed: Story = {
  args: {
    checklist: synthesisComposed,
    announcement: "",
    pastCoverThreshold: false,
    showEvidence: true,
    timeline: true,
    showSynthesis: true,
  },
};

export const SynthesisAtTheCeiling: Story = {
  args: {
    checklist: synthesisAtTheCeiling,
    announcement: "",
    pastCoverThreshold: false,
    showEvidence: true,
    timeline: true,
    showSynthesis: true,
  },
};

/**
 * **Mid-run, nothing composable yet: the room, and nothing in it — including
 * the eyebrow.**
 *
 * An empty labelled slot is a promise; empty room is just room. Probe this
 * story beside {@link SynthesisComposed} and {@link SynthesisAtTheCeiling} —
 * the three are one height per width, which is the whole reason the room is
 * reserved at all: this block is the FIRST thing in the panel, so everything
 * below it moves when it changes height, including seven rows a reader is
 * watching fill.
 */
export const SynthesisReserved: Story = {
  args: {
    checklist: { ...synthesisRows, synthesis: undefined },
    announcement: "",
    pastCoverThreshold: false,
    showEvidence: true,
    timeline: true,
    showSynthesis: true,
  },
};

/**
 * **`grayscale(1)` over the composed claim** — figure 8 of this task's own
 * table, and the prediction is that it is indistinguishable from the colour
 * capture inside this block.
 *
 * It is structural rather than hopeful: the block declares `--rule-strong`,
 * `--ink-primary` and `--ink-secondary` and nothing else, `ConfidenceMark`
 * spends no colour at all by its own header's rule, and no `--anomaly-*`,
 * `--feed-*`, `--service-*` or `--provenance-*` token is read in any
 * declaration this task added.
 */
export const SynthesisInGreyscale: Story = {
  args: {
    checklist: synthesisComposed,
    announcement: "",
    pastCoverThreshold: false,
    showEvidence: true,
    timeline: true,
    showSynthesis: true,
  },
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ filter: "grayscale(1)" }}>
      <InvestigationChecklist
        checklist={synthesisComposed}
        announcement=""
        pastCoverThreshold={false}
        subjectUntracked={false}
        showEvidence
        timeline
        showSynthesis
      />
    </div>
  ),
};
