// What the checklist draws, built up from decoded events — a pure reducer,
// tested without a component or a stream (Task 7.1.4).
//
// **One step, today, and the shape is written for more than one anyway.**
// Story 7.2 adds a second tool; a reducer keyed on `stepId` rather than on
// "the one step" is the difference between that story widening an array and
// that story rewriting this file.

import type {
  WireEvidence,
  WireInvestigationEvent,
} from "./investigation-event.js";
import {
  FINDING_TYPE_FOR_TOOL,
  TOOL_INAPPLICABILITIES,
  TOOL_NAMES,
  inapplicableClaim,
  type Confidence,
  type FindingType,
  type ToolInapplicability,
  type ToolName,
} from "@marketpulse/shared";

/**
 * **Four since 2026-11-30 (Task 7.5.1)** — `failed` joined the three Story 7.1
 * shipped, in the same change that gave `STEP_FAILED` a producer.
 *
 * It is deliberately NOT `StepStatus` (the shared five-member vocabulary):
 * this is what a CHECKLIST ROW can be, and `cancelled` has no producer.
 * ~~until Task 7.5.2 gives `cancel()` a body~~ — **that condition fired on
 * 2026-11-30 and the arity did not change, which is the interesting part.**
 * Cancelling halts the loop *between* steps, so a never-started step stays
 * `queued` and a running one finishes or fails on its own; `CancelledStep`
 * requires both a start and an end instant and therefore has no producer
 * either (see its own docblock in `packages/shared/src/investigation.ts`). A
 * row's four states are told apart by
 * glyph shape alone — `InvestigationChecklist.tsx`'s own totality-checked
 * presenter, where a fifth member is a compile error rather than a row
 * drawing nothing.
 */
export type ChecklistStepStatus = "queued" | "running" | "completed" | "failed";

/**
 * **What licenses this row's claim** (Task 8.2.2) — the domain's own two arms,
 * never a flat nullable array.
 *
 * `EvidencedFinding.evidence` is a non-empty tuple and `UnevidencedFinding` has
 * **no evidence member at all**, so a card is a rendering of which arm arrived
 * rather than of a count: *gathered nothing because there was nothing to
 * gather* is the `because` arm, and *zero evidence items* is a shape this view
 * cannot express. A reader therefore never branches on `items.length`.
 *
 * `items` rather than a second `evidence`, so a reader writes
 * `step.evidence.items` and not `step.evidence.evidence`.
 */
export type StepEvidenceView =
  | {
      readonly evidenced: true;
      readonly items: readonly [WireEvidence, ...WireEvidence[]];
    }
  | { readonly evidenced: false; readonly because: string };

export interface ChecklistStepView {
  /** `undefined` only for the client-optimistic placeholder row painted
   * before any server reply — see {@link optimisticChecklist}. */
  readonly id: string | undefined;
  /** The step's own human sentence (`PRODUCT_SPEC.md` §14's `"Measure
   * move"`) — never the raw tool identifier. `undefined` until the real
   * step is known, which the placeholder row renders as held room rather
   * than as a guessed label. */
  readonly description: string | undefined;
  readonly status: ChecklistStepStatus;
  readonly startedAt: string | undefined;
  readonly completedAt: string | undefined;
  readonly durationMs: number | undefined;
  /**
   * **What this step actually measured, in one line** (Task 7.3.1) — the
   * backend's own `Finding.claim`, arriving on `FINDING_CREATED`.
   *
   * `undefined` in three distinct, correct cases, and they are not one case:
   * a **queued** row (nothing has run), a **running** row (the claim arrives
   * with the outcome), and a completed row whose outcome was
   * **`inapplicable`** — *the question does not arise*, which mints no
   * finding at all and draws the inapplicability sentence Story 7.2 already
   * ships rather than an `UNKNOWN` claim inviting a reader to come back
   * later.
   */
  readonly claim: string | undefined;
  /**
   * How well evidenced the claim is. `undefined` wherever {@link claim} is,
   * and additionally where the level the backend sent is one this bundle does
   * not recognise — dropped rather than guessed, and never a reason to drop
   * the claim with it (`investigation-event.ts`'s own decoder case).
   *
   * **Nothing draws it yet.** Task 7.3.2 ships the `ConfidenceMark`; this
   * task puts the value on the view so that component has something real to
   * read on its first commit rather than a prop threaded through afterwards.
   */
  readonly confidence: Confidence | undefined;
  /**
   * **What licenses the claim** (Task 8.2.2) — see {@link StepEvidenceView}.
   *
   * `undefined` **exactly where {@link claim} is**, and that coupling is the
   * invariant this field is written around rather than a coincidence: the two
   * are written together by `FINDING_CREATED` and cleared together by both
   * stale-clearing sites, so no surface can ever draw a previous run's
   * evidence under a claim that is no longer there. A third state — a claim
   * with unknown evidence — exists only for a row whose outcome was
   * `inapplicable`, which mints no finding at all and whose claim is built in
   * this reducer rather than arriving on one.
   *
   * **Nothing draws it yet.** Task 8.2.3 ships the ledger; this task puts the
   * value on the view so that component reads something real on its first
   * commit rather than having a prop threaded through afterwards — Task
   * 7.3.1's own arrangement for `confidence`, repeated deliberately.
   */
  readonly evidence: StepEvidenceView | undefined;
  /**
   * **The finding's own id** (Task 8.5.1) — `undefined` exactly where
   * {@link claim} is, for {@link evidence}'s own stated reason.
   *
   * **`findingId`, never `id`**: `id` on this view is the STEP's, has been
   * since Story 7.1, and is what `updateStep` matches rows on. Two fields
   * called `id` one object apart is the kind of collision a reader resolves
   * wrongly once and never notices.
   *
   * It is `undefined` on an `inapplicable` row for a reason worth knowing
   * rather than inferring: that outcome mints **no finding at all**, so the
   * claim such a row draws is built in this reducer and there is no id to
   * carry. A surface addressing a finding must therefore tolerate a drawn
   * claim with no id, exactly as it already tolerates one with no evidence.
   */
  readonly findingId: string | undefined;
  /**
   * **Which kind of claim this row holds** (Task 8.5.1) — the first thing
   * Story 8.5's chart reads, because it decides which chart, if any, applies.
   *
   * `undefined` wherever {@link claim} is, **and additionally** where the kind
   * the backend sent is one this bundle does not recognise — dropped rather
   * than guessed, and never a reason to drop the claim with it
   * (`investigation-event.ts`'s own decoder case). That is the same third
   * state {@link confidence} already has and for the same reason.
   */
  readonly findingType: FindingType | undefined;
  /**
   * **Which other security this row's claim compared the subject against**
   * (Task 8.5.1) — a plain `string`, never a `Ticker`, which is this layer's
   * own rule for a fact that arrived over the wire.
   *
   * `undefined` for the four claim kinds that compare nothing **and** for a
   * refused comparison, which mints no comparator because the comparison was
   * refused before a benchmark or a pair was ever differenced
   * (`finding.ts`'s own `createUnevidencedFinding` states it). So *this row
   * has a comparator* and *this row's kind is a comparison* are different
   * questions, and a surface must not derive either from the other.
   */
  readonly comparedWith: string | undefined;
  /**
   * **A second press's own carried-forward claim, not yet replaced by this
   * run's own finding** (Task 7.3.3, AC 11). `false` everywhere except a row
   * that survived {@link resetForNewRun} with a prior-run claim still on it —
   * `optimisticChecklist`'s own fresh placeholders are never stale, because
   * there is nothing on them to be old.
   *
   * Mirrors `bar-series-view.ts`'s own `stale` idiom exactly: a carried
   * answer, marked old, cleared by the first new fact that actually replaces
   * it. `STEP_STARTED` deliberately does NOT clear it — a row's queued and
   * running states render exactly as they do today, claim and all, until
   * that row's own `FINDING_CREATED` or `STEP_COMPLETED` does.
   */
  readonly stale: boolean;
}

/**
 * **What the RUN is doing, as a four-arm union** (Task 7.5.2) — ~~a boolean
 * `terminal`~~, which this field was from Story 7.1 until a run could end in
 * more than one way.
 *
 * The boolean said *has a terminal event been seen*, which is the question
 * `withConnectionLost` and the second-press guard both ask, and it is still
 * answerable here ({@link isTerminalRun}). What it could not say is **which**
 * terminal state a run reached — and the control that started the run has to
 * know, because a stopped run and a completed one are a different sentence and
 * a cancelled run's never-ran rows are a different picture (Story 7.5's AC 8).
 *
 * `running` is the initial arm rather than an absence: a checklist exists only
 * because a reader pressed something.
 *
 * **`connectionLost` stays a separate, orthogonal flag** and is deliberately
 * NOT a fifth arm here. It is a fact about **this browser's own knowledge** —
 * the stream ended and nothing more is coming — never about the
 * investigation's real status, which `PRODUCT_SPEC.md` §13 defines as
 * independent of any one response. A run whose stream dropped is still
 * `running` as far as anything here can honestly say, and collapsing the two
 * would write a guess back onto the run.
 */
export const CHECKLIST_RUN_STATES = [
  "running",
  "completed",
  "cancelled",
  "failed",
] as const;

export type ChecklistRunState = (typeof CHECKLIST_RUN_STATES)[number];

/**
 * **What the composed claim draws, and it belongs to NO step** (Task 8.6.3).
 *
 * It sits on {@link ChecklistState} beside `steps` rather than in it, and the
 * reason is the defect that placement prevents rather than tidiness:
 * `updateStep`'s fallback matches `step.id === undefined` — *the earliest row
 * still holding room* — so a finding with no `stepId` routed through the step
 * path would paint its claim onto an unrelated **queued** row, invisibly, on a
 * collision CI can never produce (it has zero bars, so its own seven rows all
 * fill). `applyInvestigationEvent`'s `FINDING_CREATED` case therefore branches
 * on the composed marker **before** it reaches `updateStep` at all, which
 * `pnpm invariants`' `a-finding-names-a-step-that-was-started` holds.
 *
 * `sourceFindingIds` is what makes AC 5's navigation possible — a reader
 * reaches the two source rows by pointer and by keyboard rather than meeting
 * them restated in prose. **Nothing draws it yet**: Task 8.6.4 ships the block,
 * and this task puts the value on the view so that component reads something
 * real on its first commit rather than having a prop threaded through
 * afterwards — Task 7.3.1's and Task 8.2.2's own arrangement, repeated
 * deliberately.
 */
export interface SynthesisView {
  readonly findingId: string;
  readonly claim: string;
  readonly confidence: Confidence | undefined;
  readonly sourceFindingIds: readonly [string, ...string[]];
  /** A previous press's composed claim, carried forward dimmed — the rows' own
   * {@link ChecklistStepView.stale} idiom, so the block does not blank between
   * a second press and the end of that run's own pipeline. */
  readonly stale: boolean;
}

export interface ChecklistState {
  readonly symbol: string;
  readonly investigationId: string | undefined;
  readonly steps: readonly ChecklistStepView[];
  /** **The composed claim, or nothing** — see {@link SynthesisView}. It is
   * `undefined` until the run's own pipeline has settled, and on every run
   * where either source minted no finding at all. */
  readonly synthesis: SynthesisView | undefined;
  /** Which of the four — see {@link ChecklistRunState}. Anything other than
   * `running` means a terminal event has actually been seen, which is the
   * only thing that tells a dropped stream (never reaches one) from a
   * finished, stopped or failed run (reaches one and then the stream ends on
   * its own). */
  readonly runState: ChecklistRunState;
  /** The stream ended with no terminal event — a fact about this browser's
   * own knowledge, never written back onto the investigation's real
   * status (`PRODUCT_SPEC.md` §13 is independent of any one response). */
  readonly connectionLost: boolean;
}

/** **Has a terminal event actually been seen?** — the exact question the
 * boolean `terminal` field used to be, kept as a derivation so the two
 * readers that only want the yes/no (`withConnectionLost` and the
 * second-press guard) are not rewritten into a list of names that would then
 * need widening with every new terminal arm. */
export const isTerminalRun = (state: ChecklistState): boolean =>
  state.runState !== "running";

const PLACEHOLDER_STEP: ChecklistStepView = {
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
};

/**
 * How many rows the checklist paints on press, before any network response —
 * the number of tools `index.ts`' own `investigationTools` runs (Task 7.2.7).
 *
 * **A COUNT and not the descriptions, deliberately.** Each step's sentence is
 * declared once, in the tool that owns it (`tool-return-percentile.ts`'s
 * `description: "Measure price anomaly"`, and six more beside it), and
 * arrives here on that step's own `STEP_STARTED`. Seeding the labels too
 * would put seven strings in a second home on the other side of the wire, where
 * nothing could tell a stale copy from a current one; seeding the COUNT puts
 * one number there, and `pnpm invariants`' `the-checklist-seeds-one-row-per-
 * tool` fails the build when it disagrees with the pipeline's own length. A
 * seeded row therefore holds reserved room rather than a guessed sentence —
 * the same treatment the single placeholder row has had since Task 7.1.4,
 * now seven deep instead of one (six until Task 8.6.1 inserted the
 * industry-breadth step).
 *
 * **Why the count matters at all**: a checklist that grows from one row to
 * seven as the events land moves everything beneath it seven times, inside a panel
 * Story 7.1 measured at 601px against a 605px budget at 390×780. The rows are
 * a fixed, known list — the pipeline is not model-driven until Epic 10 — so
 * there is nothing to discover here at run time.
 */
export const INVESTIGATION_STEP_COUNT = 7;

/**
 * The checklist's first paint, before any network response — Done-when 3's
 * own requirement: a reader presses `Investigate` and sees the whole queued
 * checklist in the same frame, not after a round trip, and not one row that
 * grows into seven (Story 7.2's own Gate 1 decision, and `PRODUCT_SPEC.md`
 * §14's own example shape, which draws every row at once with some complete
 * and some pending).
 */
export function optimisticChecklist(symbol: string): ChecklistState {
  return {
    symbol,
    investigationId: undefined,
    steps: Array.from({ length: INVESTIGATION_STEP_COUNT }, () => ({
      ...PLACEHOLDER_STEP,
    })),
    // A first press has nothing composed and nothing to carry forward. No held
    // room is reserved here: Task 8.6.4's block reserves its own, in CSS, for
    // the reason `.ledgerRoom` does — this is the view, not the layout.
    synthesis: undefined,
    runState: "running",
    connectionLost: false,
  };
}

/**
 * **The second press's own paint** (Task 7.3.3, AC 11) — a previous run's
 * claims persist, dimmed, rather than `optimisticChecklist`'s blank seven,
 * which would be exactly the case ADR 0028 forbids by name the moment a row
 * carries a real finding rather than a never-yet-answered placeholder.
 *
 * Every field but `claim`/`confidence` resets to the placeholder's own
 * values, `id` included — the fresh run's `STEP_STARTED` events must fill
 * rows positionally exactly as a first press does (`updateStep`'s own
 * `id === undefined` clause), so a row carrying a stale claim forward is
 * otherwise indistinguishable from a freshly seeded one until its own next
 * event lands.
 *
 * `use-investigation.ts`'s `start()` is the one caller, and only for a
 * second-or-later press of the SAME symbol — a fresh symbol or a genuine
 * first press reach `optimisticChecklist` instead, which has nothing to
 * carry forward.
 */
export function resetForNewRun(previous: ChecklistState): ChecklistState {
  return {
    symbol: previous.symbol,
    investigationId: undefined,
    runState: "running",
    connectionLost: false,
    // **Carried forward dimmed, exactly as a row's own claim is** (Task
    // 8.6.3). The block is the FIRST thing in the panel, so blanking it on a
    // second press would move seven rows a reader is watching — which is the
    // case ADR 0028 forbids by name and the reason this field exists on the
    // view rather than being recomputed from the rows.
    synthesis:
      previous.synthesis === undefined
        ? undefined
        : { ...previous.synthesis, stale: true },
    steps: previous.steps.map((step) =>
      step.claim === undefined
        ? { ...PLACEHOLDER_STEP }
        : {
            ...PLACEHOLDER_STEP,
            claim: step.claim,
            confidence: step.confidence,
            // **Carried with the claim it belongs to, EXPLICITLY** (Task
            // 8.2.2). Evidence must never outlive its claim, and here the
            // claim itself survives — dimmed — so the honest carry is both
            // together: dropping the evidence would leave a stale claim whose
            // card said it had gathered nothing, which is a different and
            // false statement about the previous run rather than an absence.
            // Written out rather than left to `PLACEHOLDER_STEP`'s own
            // `undefined`, because the defect this clause exists to prevent is
            // precisely a new field whose behaviour here was never decided.
            evidence: step.evidence,
            // **Carried with the claim for the same reason, and `findingId`
            // is the one that would have been easiest to get wrong** (Task
            // 8.5.1). A dimmed claim a reader can still see must stay
            // addressable and must keep describing what it described: a row
            // carrying a previous run's `RELATIVE_MOVE` claim forward with
            // `comparedWith` reset would read as a comparison against nothing,
            // and one carrying the claim with a FRESH run's eventual
            // comparator would be worse — a drawn chart about one pair under a
            // sentence about another.
            findingId: step.findingId,
            findingType: step.findingType,
            comparedWith: step.comparedWith,
            stale: true,
          },
    ),
  };
}

/** Attaches the real investigation id once the `POST` resolves, without
 * disturbing the steps — the first real event reconciles those. */
export function withInvestigationId(
  state: ChecklistState,
  investigationId: string,
): ChecklistState {
  return { ...state, investigationId };
}

/** `investigation-event.ts`'s own `isConfidence` idiom, one vocabulary over:
 * the wire duplicates `ToolName` as a bare `string` (it is a fact about
 * JSON, not about the domain object), so this reducer narrows it before
 * using it as a typed index. */
function isToolName(value: string): value is ToolName {
  return (TOOL_NAMES as readonly string[]).includes(value);
}

/** Same idiom, for `WireToolOutcome`'s `because` field on an `inapplicable`
 * outcome. */
function isToolInapplicability(value: string): value is ToolInapplicability {
  return (TOOL_INAPPLICABILITIES as readonly string[]).includes(value);
}

function updateStep(
  steps: readonly ChecklistStepView[],
  stepId: string,
  update: (step: ChecklistStepView) => ChecklistStepView,
): readonly ChecklistStepView[] {
  // A seeded placeholder (no `id` yet) is what a real `stepId` first
  // replaces rather than merely updates; everything after that step's own
  // `STEP_STARTED` matches by id. The two clauses are ordered, and that
  // order is what makes seven seeded rows fill left-to-right: a step the
  // pipeline has already named is found by its id wherever it sits, and a
  // step arriving for the first time takes the EARLIEST row still holding
  // room, which under a sequential orchestrator (Story 7.2's own Gate 1
  // decision) is the next one down.
  const index = steps.findIndex(
    (step) => step.id === stepId || step.id === undefined,
  );
  if (index === -1) return [...steps, update(PLACEHOLDER_STEP)];

  return steps.map((step, position) =>
    position === index ? update(step) : step,
  );
}

/**
 * The one reducer this module owns: a decoded event in, the next checklist
 * state out. Events for an id this state does not hold (a stale tab replaying
 * against a different investigation) are refused by the caller before this
 * is reached — see `use-investigation.ts` — so this never has to guess which
 * investigation an event belongs to.
 */
export function applyInvestigationEvent(
  state: ChecklistState,
  event: WireInvestigationEvent,
): ChecklistState {
  switch (event.type) {
    case "INVESTIGATION_STARTED":
      // The steps stay the seeded placeholders a moment longer — this event's own
      // decoded shape carries only `id`/`title`/`subjectSymbols` (see
      // `investigation-event.ts`), and the real step arrives on its own
      // `STEP_STARTED`, which always follows in the same stream.
      return { ...state, investigationId: event.investigation.id };

    case "STEP_STARTED":
      // **Spreads the existing row rather than rebuilding it** (Task
      // 7.3.3) — the one change that lets a second press's stale claim
      // survive into this run's own queued-then-running states exactly as
      // AC 11 asks: "queued/running states render exactly as they do
      // today otherwise." A first press's row is the untouched
      // `PLACEHOLDER_STEP`, so spreading it is a no-op there; only a row
      // `resetForNewRun` carried a claim onto actually keeps anything.
      return {
        ...state,
        steps: updateStep(state.steps, event.stepId, (step) => ({
          ...step,
          id: event.stepId,
          description: event.description,
          status: "running",
          startedAt: event.startedAt,
          completedAt: undefined,
          durationMs: undefined,
        })),
      };

    case "TOOL_CALL_STARTED":
      // Nothing on the checklist changes here — the step is already
      // `running` since `STEP_STARTED`, and this event exists for a later
      // story's own finer-grained UI (a step with more than one tool call).
      return state;

    case "TOOL_CALL_COMPLETED": {
      // **Corrected 2026-11-23 (Task 7.3.1), and corrected again 2026-11-24
      // (Task 7.3.5), on two different mistakes about the same case.** The
      // first correction was right about `ok`/`refused`: the reader for
      // those is the **backend's** own `toFinding`, which derives a claim
      // from the tool's TYPED output before the erasure to `JsonValue` —
      // invariant 1, since a browser assembling a sentence from a wire
      // record would be a second producer of a figure nobody can eyeball.
      // That part is unchanged: `ok` and `refused` still change nothing
      // here, because what they draw is `FINDING_CREATED`'s own claim,
      // arriving on its own event a moment later.
      //
      // **What was wrong is `inapplicable`.** Story 7.3's own Gate 1 settled
      // "the row draws the inapplicability's own sentence with no
      // confidence mark at all" — and `inapplicable` mints no `Finding` at
      // all (AC 3's own refusal to let *the question does not arise*
      // collapse onto `UNKNOWN`), so there is no `FINDING_CREATED` coming
      // for this row, ever. The claim has to be built HERE, from this
      // event's own closed, already-known `because` word — never a figure,
      // never invariant 1's concern, because nothing was measured.
      if (event.outcome.kind !== "inapplicable") return state;

      const tool = isToolName(event.tool) ? event.tool : undefined;
      const because = isToolInapplicability(event.outcome.because)
        ? event.outcome.because
        : undefined;
      // Defensive rather than reachable in practice: both come off this
      // product's OWN wire, and `tool` is validated by `STEP_STARTED` three
      // events earlier for the same step. A sentence this bundle cannot
      // build is a silent no-op — the same shape as a confidence level it
      // does not recognise (`investigation-event.ts`'s own decoder case) —
      // rather than a thrown error over a cosmetic sentence.
      if (tool === undefined || because === undefined) return state;

      return {
        ...state,
        steps: updateStep(state.steps, event.stepId, (step) => ({
          ...step,
          claim: inapplicableClaim(FINDING_TYPE_FOR_TOOL[tool], because),
          // **Explicit, not merely the default** — a stale carried-forward
          // claim (Task 7.3.3) can bring a REAL confidence level with it
          // (`SUPPORTED`, say), and spreading `...step` alone would leave
          // that stale confidence sitting beside this run's own claim,
          // which has none. Caught by this task's own test before it
          // reached a browser. **And `evidence` for the same reason since Task
          // 8.2.2** — a third field whose stale copy would otherwise sit
          // beside this run's own claim, which is the same defect this comment
          // already records once.
          confidence: undefined,
          evidence: undefined,
          // **And the three Task 8.5.1 added, for the third time in this same
          // comment's own story** — an `inapplicable` row's claim is built
          // here, from a closed word, and mints no finding at all, so it has
          // no id, no kind and no comparator of its own. Left to `...step` a
          // carried-forward row would draw *the question does not arise* while
          // a chart beside it drew a previous run's pair.
          findingId: undefined,
          findingType: undefined,
          comparedWith: undefined,
          stale: false,
        })),
      };
    }

    case "FINDING_CREATED": {
      // **The claim and what licenses it are written in one place** (Task
      // 8.2.2), from the frame's own discriminant rather than from whether a
      // field happens to be present — `toWireFinding` sends `evidenced` on
      // both arms for exactly this, and the decoder has already refused a
      // frame it could not place.
      const { finding } = event;

      // **A composed claim belongs to no step, and is routed before
      // `updateStep` is reached at all** (Task 8.6.3).
      //
      // This branch is first, and its position is the guarantee rather than a
      // reading order: `updateStep`'s fallback matches `step.id === undefined`
      // — *the earliest row still holding room* — so a finding with no `stepId`
      // reaching that function would paint its claim onto an unrelated queued
      // row, with nothing on screen saying so and CI structurally unable to
      // produce the collision. Held by `pnpm invariants`'
      // `a-finding-names-a-step-that-was-started`, whose frontend clause is
      // exactly *this test precedes that call*.
      //
      // `stale: false` in the same write, for the rows' own stated reason: this
      // IS the block's re-completion, so a second press's carried-forward
      // composed claim is replaced by a real one here rather than covered by
      // it.
      if ("composed" in finding) {
        return {
          ...state,
          synthesis: {
            findingId: finding.id,
            claim: finding.claim,
            confidence: finding.confidence,
            sourceFindingIds: finding.sourceFindingIds,
            stale: false,
          },
        };
      }

      const evidence: StepEvidenceView = finding.evidenced
        ? { evidenced: true, items: finding.evidence }
        : { evidenced: false, because: finding.because };

      // **Keyed on the FINDING's own `stepId`**, which is the one home for
      // *which step produced this* — the envelope deliberately carries no
      // second copy, so there is no second field here to disagree with it.
      //
      // The claim lands on a row that is still `running`: the orchestrator
      // emits this before that step's `STEP_COMPLETED`, so a reader's row
      // learns what was measured in the same frame it learns the step
      // finished rather than completing first and growing a line afterwards.
      // `stale: false` in the same write — this IS the row's own
      // re-completion AC 11 names: a second press's carried-forward claim
      // is replaced by a real one here, not merely covered by it.
      return {
        ...state,
        steps: updateStep(state.steps, finding.stepId, (step) => ({
          ...step,
          claim: finding.claim,
          confidence: finding.confidence,
          evidence,
          // **Written in the same place as the claim, which is the coupling
          // every field on this row is written around** (Task 8.5.1). The
          // frame carries all three on both arms, so a refused comparison
          // lands here with a real `findingId` and `findingType` and no
          // `comparedWith` — which is the honest shape rather than a gap.
          findingId: finding.id,
          findingType: finding.type,
          comparedWith: finding.comparedWith,
          stale: false,
        })),
      };
    }

    case "STEP_COMPLETED":
      // **A row still `stale` here never got THIS run's own
      // `FINDING_CREATED`** — that event always precedes `STEP_COMPLETED`
      // and clears the flag itself, so `stale` surviving to this point
      // means this run's own outcome was `inapplicable` (or otherwise
      // minted nothing). The carried-forward claim is a PREVIOUS run's
      // answer to a question this run never asked, and is dropped here
      // rather than left to read as current — the same honest-absence
      // shape a first-press `inapplicable` step already draws.
      return {
        ...state,
        steps: updateStep(state.steps, event.stepId, (step) => ({
          ...step,
          status: "completed",
          completedAt: step.startedAt,
          durationMs: event.durationMs,
          // **`evidence` is cleared with the claim, never after it** (Task
          // 8.2.2) — the whole of the latent defect that task was written to
          // close: a clause that cleared `claim` and `confidence` and said
          // nothing about evidence would leave a previous run's provenance
          // sitting under a row with nothing to license.
          // **The three Task 8.5.1 added travel in this same clause** — a
          // field cleared one statement later than the claim it belongs to is
          // the whole of the defect Task 8.2.2 closed, and a chart keyed on a
          // dropped claim's own comparator is a more visible form of it.
          ...(step.stale
            ? {
                claim: undefined,
                confidence: undefined,
                evidence: undefined,
                findingId: undefined,
                findingType: undefined,
                comparedWith: undefined,
              }
            : {}),
          stale: false,
        })),
      };

    case "STEP_FAILED":
      // **One row `failed`, and nothing else touched** (Task 7.5.1) — AC 3's
      // per-step half arriving at the reducer. The run is not terminal here:
      // the remaining steps still arrive on their own events, and
      // `INVESTIGATION_COMPLETED` still follows.
      //
      // `completedAt: step.startedAt` mirrors `STEP_COMPLETED`'s own line
      // directly above, which is itself an existing oddity rather than
      // something this task introduced (the wire carries a duration, not a
      // second instant) — restated rather than diverged from, so the two
      // terminal step states read the same way.
      //
      // **A carried-forward stale claim is dropped here**, exactly as
      // `STEP_COMPLETED` drops one: a step that threw measured nothing, so a
      // previous run's answer sitting in this row is an answer to a question
      // this run never got to ask. A fresh run's row has no claim to drop.
      return {
        ...state,
        steps: updateStep(state.steps, event.stepId, (step) => ({
          ...step,
          status: "failed",
          completedAt: step.startedAt,
          durationMs: event.durationMs,
          // **`evidence` is cleared with the claim, never after it** (Task
          // 8.2.2) — the whole of the latent defect that task was written to
          // close: a clause that cleared `claim` and `confidence` and said
          // nothing about evidence would leave a previous run's provenance
          // sitting under a row with nothing to license.
          // **The three Task 8.5.1 added travel in this same clause** — a
          // field cleared one statement later than the claim it belongs to is
          // the whole of the defect Task 8.2.2 closed, and a chart keyed on a
          // dropped claim's own comparator is a more visible form of it.
          ...(step.stale
            ? {
                claim: undefined,
                confidence: undefined,
                evidence: undefined,
                findingId: undefined,
                findingType: undefined,
                comparedWith: undefined,
              }
            : {}),
          stale: false,
        })),
      };

    case "INVESTIGATION_COMPLETED":
      return { ...state, runState: "completed" };

    case "INVESTIGATION_FAILED":
      // **`terminal` and nothing else, which is the whole of the repair**
      // (Task 7.3.1). This event has had a backend wire case since Task
      // 7.2.1 and no decoder case at all, so a thrown tool was dropped as
      // `unsupported`, the stream then ended with no terminal event this
      // reducer had seen, and `withConnectionLost` drew the
      // dropped-connection sentence — a run that failed reported as a
      // network fault.
      //
      // **No new reader-facing sentence, by decision.** `terminal` is what
      // stops the wrong one being drawn; the right one — what a reader is
      // told about a failed run, and the per-step degradation around it — is
      // Story 7.5's scope, and that story's own `STORY.md` carries this as a
      // constraint it inherits. A sentence written here would be the second
      // home that story would then have to find.
      //
      // **Amended 2026-11-30 (Task 7.5.2): `failed` rather than
      // `terminal: true`.** The widening is the same fact told apart from its
      // two siblings — a run that failed in the orchestrator's own machinery,
      // a run that completed, and a run a reader stopped are three different
      // things for the control above the checklist to say.
      return { ...state, runState: "failed" };

    case "INVESTIGATION_CANCELLED":
      // **A reader stopped it** (Task 7.5.2), and this arm does exactly what
      // its two terminal siblings do and nothing more: the rows are left
      // precisely as they are. Story 7.5's AC 6 is the reason in as many
      // words — nothing already drawn disappears or is marked invalid — so
      // the completed steps keep their findings, the failed ones keep their
      // sentence, and the ones that never started stay `queued`, which is
      // what the backend's own `notRunStepCount` counts.
      //
      // **The three counts on the event are deliberately NOT written onto
      // this state.** They are derivable from `steps` here, and holding them
      // too would be two homes for one fact with nothing saying which wins.
      // What they are for is a check against that derivation — which is the
      // point of their being on the wire at all (a pass-through proves
      // fidelity, never correctness) and which this module's own test makes.
      return { ...state, runState: "cancelled" };

    case "WORKSPACE_COMMAND":
      // **The checklist's state is unchanged by a workspace command, and that
      // is a decision rather than a stub** (Task 7.4.1).
      //
      // A command is an instruction to a DIFFERENT surface — `/`'s topology —
      // and Story 7.4's Gate 1 settled where it is held: lifted into
      // `App.tsx`, outside `<Routes>`, mirroring the existing `onLiveSymbols`
      // upward callback, because the checklist itself stays pinned to the
      // security page per Story 7.1's own decision. Holding it here as well
      // would be a second home for one fact, and the checklist draws no row
      // for it: the command is not a step, has no outcome a reader grades, and
      // adding one would make `INVESTIGATION_STEP_COUNT` disagree with the
      // pipeline (`the-checklist-seeds-one-row-per-tool`).
      //
      // The case exists rather than falling to `default` so this reducer stays
      // exhaustive: a tenth event type is a compile error here, which is the
      // only form of that reminder nobody can forget.
      return state;

    default: {
      // Exhaustive over the eleven members `WireInvestigationEvent` has
      // today.
      const unhandled: never = event;
      return unhandled;
    }
  }
}

/** The stream ended with no terminal event ever seen — the dropped-stream
 * sentence's own condition. A no-op once the investigation has genuinely
 * settled (completed, stopped or failed), so a stream that ends cleanly right
 * after its terminal event never flips this. */
export function withConnectionLost(state: ChecklistState): ChecklistState {
  if (isTerminalRun(state)) return state;
  return { ...state, connectionLost: true };
}
