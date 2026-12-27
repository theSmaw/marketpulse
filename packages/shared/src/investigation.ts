import { isCurrentInvestigationOrder } from "./current-investigations.js";
import { toWireFinding } from "./finding.js";
import { isTicker } from "./ticker.js";
import { toWireWorkspaceCommandOutcome } from "./workspace-command.js";
import { asInstant, asIs, toWire } from "./wire-serialiser.js";
import type { RankableInvestigation } from "./current-investigations.js";
import type { Finding } from "./finding.js";
import type { WorkspaceCommandOutcome } from "./workspace-command.js";
import type { JsonValue, WireFields } from "./wire-serialiser.js";
import type {
  ExcessFactorRefusal,
  ExcessMoveInapplicability,
} from "./excess-move.js";
import type { PercentileRefusal } from "./return-baseline.js";
import type { CorrelationRefusal } from "./return-correlation.js";
import type { Ticker } from "./ticker.js";

/**
 * The investigation engine's own domain model (`PRODUCT_SPEC.md` §13/§14),
 * and the two things Story 7.1's own Gate 1 shaping found wrong in this
 * story's first draft before any of it was built.
 *
 * **`Investigation` and `Step` are two SEPARATE status vocabularies, never
 * one shared union.** `queued` exists only on a `Step`; `awaiting_user`
 * exists only on an `Investigation`. A shared type would let a `Step` be
 * `awaiting_user` and an `Investigation` be `queued`, neither of which this
 * product means — found by this story's own business-analyst shaping pass,
 * reading §13 and §14 as two tables rather than one.
 *
 * **A tool never throws; it refuses.** `ToolOutcome<T>` is a closed,
 * two-member union (`ok` / `refused`) rather than a function that can throw
 * — invariant 5's "not enough evidence" is a first-class outcome, and a
 * thrown error is not a value a `TOOL_CALL_COMPLETED` event can carry
 * honestly.
 *
 * **Amended 2026-11-19 (Task 7.2.4): the union has THREE members, and the
 * sentence above is otherwise unchanged.** The *no-thrown-path* half is the
 * load-bearing half and it is still true — nothing was added that a tool can
 * throw. What changed is the count: `inapplicable` joined `ok` and `refused`
 * because *the question does not arise* is a third claim this product had
 * already decided differs in shape (`packages/shared/src/excess-move.ts`
 * chose the word, over four others, in Story 5.6). The arity is corrected
 * here rather than the paragraph rewritten, because the paragraph's own
 * subject is the absence of a throw and not the number of arms.
 */

// --------------------------------------------------------------- lifecycle

/** `PRODUCT_SPEC.md` §13. Only `running` → `completed` is reachable from
 * Story 7.1; `failed`/`cancelled` arrive at Story 7.5; `awaiting_user` has
 * no producer anywhere in this epic and may never gain one — nothing in a
 * deterministic pipeline asks a reader a mid-run question. */
export const INVESTIGATION_STATUSES = [
  "running",
  "awaiting_user",
  "completed",
  "failed",
  "cancelled",
] as const;

export type InvestigationStatus = (typeof INVESTIGATION_STATUSES)[number];

/** `PRODUCT_SPEC.md` §14. A `Step`'s own, separate vocabulary — `queued`
 * is reachable only here, never on an `Investigation`. */
export const STEP_STATUSES = [
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
] as const;

export type StepStatus = (typeof STEP_STATUSES)[number];

/**
 * A trivial totality-checked label, so adding or removing a status is a
 * compile error for whoever presents it — the `satisfies Record<keyof T,
 * …>` idiom this repository already uses for a response schema, applied
 * to a status vocabulary. Task 7.1.4's real presenter (the checklist's
 * glyph/treatment map) is checked the same way; this stub exists so that
 * guarantee is proven here, before any UI reads either vocabulary.
 */
export const INVESTIGATION_STATUS_LABEL = {
  running: "Running",
  awaiting_user: "Awaiting input",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
} satisfies Record<InvestigationStatus, string>;

export const STEP_STATUS_LABEL = {
  queued: "Queued",
  running: "Running",
  completed: "Complete",
  failed: "Failed",
  cancelled: "Cancelled",
} satisfies Record<StepStatus, string>;

/** `"replay"` exists in the type from this story on so invariant 4's own
 * seam (temporal isolation structural rather than instructed) has
 * somewhere to land the day Epic 13 calls it — nothing in this epic
 * produces a `"replay"` investigation. */
export type InvestigationMode = "live" | "replay";

// -------------------------------------------------------------------- ids

/** Opaque, server-minted — never a symbol, never derived from a symbol.
 * ~~`subjectSymbols` is a list even in this story, because a future tool
 * (Story 7.4's peer comparison) can have more than one subject, and an
 * id keyed on the first symbol would already be wrong the day that
 * lands.~~
 *
 * **Corrected 2026-12-02 (Task 7.6.1): the prediction did not come true and
 * the field is now a one-element tuple.** Story 7.4's peer comparison ships
 * with one subject and reads its peers from the graph model; nothing in this
 * epic ever minted a second subject symbol. The **conclusion is unchanged and
 * is the part worth keeping** — an id is opaque and is never derived from a
 * symbol, because the reversal trigger on
 * {@link Investigation.subjectSymbols} can still fire. */
export type InvestigationId = string & { readonly __brand: "InvestigationId" };

export type StepId = string & { readonly __brand: "StepId" };

/** The one place either id is minted from a bare string — every other
 * file receives one, never constructs one from a literal. */
export const toInvestigationId = (value: string): InvestigationId =>
  value as InvestigationId;

export const toStepId = (value: string): StepId => value as StepId;

// --------------------------------------------------------------- the tool

/** The tool vocabulary, closed and shared so the frontend can render a
 * step's own tool name without inventing a second list. Extended by each
 * later tool story, never re-spelled. */
export const TOOL_NAMES = [
  "get_security_snapshot",
  // Story 7.2's price-anomaly step (Task 7.2.2) — `returnPercentileOf` read
  // through the tool contract. Named for the arithmetic it wraps rather than
  // for the checklist sentence it draws (`Measure price anomaly`), which is a
  // separate field for a separate reader.
  "calculate_return_percentile",
  // Story 7.2's volume-anomaly step (Task 7.2.3) — `volumeFactorAnswer()`
  // read through the tool contract. Named for the figure it would carry
  // rather than for the refusal it always answers: the name is the question
  // asked, and the answer is `no-distribution` on every store that exists.
  "calculate_volume_ratio",
  // Story 7.2's peer-comparison step (Task 7.2.4) — `excessMoveFactor` read
  // through the tool contract. Named for the comparison it performs rather
  // than for the checklist sentence it draws (`Compare against sector
  // benchmark`), which is deliberately NOT the epic's own "compare peers":
  // the shipped arithmetic is a comparison against the capitalisation-
  // weighted sector SPDR, and *peers* promises an unweighted peer median
  // this product does not compute (Story 5.6's own Gate 1 rejected it).
  "compare_securities",
  // Story 7.2's market-breadth step (Task 7.2.5) — `marketBreadth` read
  // through the tool contract, from the one retained overview pass rather
  // than from a join of its own. `get_` rather than `calculate_` for the
  // reason `EPIC.md` spells it that way: this tool computes nothing, it reads
  // the answer the one producer already computed over the whole tracked
  // universe. It is also the only tool in this list whose `Input` carries no
  // ticker at all — breadth is a group fact, and AC 5's *never a verdict on
  // the investigated security* is held by that absence.
  "get_market_breadth",
  // Story 8.6's industry-breadth step (Task 8.6.1) — `industryBreadth` read
  // through the tool contract, off the same retained overview pass
  // `get_market_breadth` reads, so the two counts are a subset and a superset
  // of one pass rather than two answers at two instants. **Beside its sibling
  // rather than at the end of this list**: two populations of one quantity
  // read as siblings only when they are adjacent, which is what tells a reader
  // of a seven-row checklist what the difference between the two rows is.
  //
  // `get_` rather than `calculate_` for `get_market_breadth`'s own stated
  // reason, and `industry` rather than `sector` because this product has no
  // `semiconductors` sector: the population is the GICS **industry group**,
  // twenty securities for `NVDA` against technology's seventy-three. It is the
  // only tool in this list whose `Input` carries a ticker while its `Output`
  // declares none — the subject scopes the population and is never graded by
  // it.
  "get_industry_breadth",
  // Story 7.2's compare-market step (Task 7.2.6) — a Pearson correlation
  // between the investigated security and the broad-market proxy, computed
  // **on demand** over the same 60-session grid Story 6.5's nightly pass
  // uses and for a pair that pass structurally cannot form (`SPY` and the
  // other fourteen landmarks are excluded from it by design). `rolling`
  // rather than `pairwise` because the window rolls with the tape's own
  // frontier; `calculate_` rather than `get_` because this one does compute,
  // from two window reads of its own.
  "calculate_rolling_correlation",
] as const;

export type ToolName = (typeof TOOL_NAMES)[number];

/** Why a tool answered "not enough evidence" rather than a figure —
 * invariant 5's first-class outcome, named rather than thrown.
 * `nothing-observed`: the security is tracked but has no current
 * observation (property 3 of `current-market-state.ts`'s own hand-off —
 * CI's permanent state). `not-tracked`: the security is not a member of
 * the curated universe at all (e.g. `PSKY`/`WBD`) — a genuinely different
 * check from the first, and the two must not share one answer.
 *
 * **Widened by Task 7.2.2 with words this product already owns, never with
 * synonyms for them.** `calculate_return_percentile` has two halves that
 * refuse for unrelated reasons — a NUMERATOR (is there a 5-minute move to
 * rank: `five-minute-return.ts`'s `ReturnRefusal`) and a DENOMINATOR (is
 * there a baseline to rank it against: `PERCENTILE_REFUSALS`) — and
 * collapsing them would say one sentence for a silent security and an
 * under-sampled one, which are different facts with different repairs. So
 * this list is the union of the vocabularies the owning modules export, each
 * spelled exactly as they spell it:
 *
 * - `no-earlier-endpoint` / `no-basis` — `ReturnRefusal`'s other two members
 *   (`nothing-observed` it already shared with this list).
 * - `too-few-samples` / `split-discontinuity` — `PERCENTILE_REFUSALS`, whole.
 *
 * {@link PercentileRefusalIsAToolRefusal} is the structural half on the one
 * vocabulary that lives in this package: a third member of
 * `PERCENTILE_REFUSALS` is a compile error here rather than a refusal a tool
 * cannot name. `ReturnRefusal` lives in the backend, so its own assertion
 * lives beside the tool that reads it (`tool-return-percentile.ts`).
 *
 * **Widened again by Task 7.2.3, with one more word this product already
 * owns.** `no-distribution` is `FACTOR_ANSWER_STATES`' own member, reused
 * verbatim by `calculate_volume_ratio` — and it is a third kind of claim
 * rather than a synonym for either word above it: `refused` is *we will not
 * answer, a backfill may change it*, `inapplicable` is *the question does not
 * arise*, and this is *the figure exists and the history to rank it against
 * does not* — a fact about this product's stored aggregates
 * (`0015_volume_baselines.sql` holds a median and a dispersion, never a
 * distribution) rather than about any one security's coverage. The day a
 * distribution is stored, the word leaves this list with the arm that
 * produces it.
 *
 * **Widened again by Task 7.2.4 with `EXCESS_FACTOR_REFUSALS`' own four
 * remaining words, each spelled exactly as `excess-move.ts` spells it** —
 * `compare_securities` reads that vocabulary verbatim rather than collapsing
 * it, and two of the four are the pair that must never merge:
 *
 * - `reference-split-discontinuity` — **the benchmark's** history crosses a
 *   price break. A separate word from `split-discontinuity` (**the
 *   subject's**) because the two refuse different securities and are
 *   repaired in different places: one is about the thing on screen, the
 *   other refuses every constituent of that sector at once.
 * - `mixed-basis` — the two legs were measured over different five minutes.
 * - `no-subject-move` / `no-reference-move` — one leg had no five-minute
 *   return at all, and the second is the one the whole numerator rests on: a
 *   benchmark that printed nothing has **not** been flat.
 *
 * {@link ExcessFactorRefusalIsAToolRefusal} is the structural half, exactly
 * as `PercentileRefusalIsAToolRefusal` is for the price factor's.
 *
 * **Widened again by Task 7.2.5 with one word this product did not already
 * own, which is why it is the only member here minted for a tool.**
 * `no-aggregate-yet` is `get_market_breadth`'s own: *no overview aggregate
 * has been computed in this process yet*. It is deliberately **not**
 * `nothing-observed`, and the two are a pair that must never merge:
 *
 * - `nothing-observed` is *we have an aggregate and it says the market was
 *   quiet* — a count of zero over a stated denominator, which is a real
 *   measurement and the one `/`'s own `Market breadth` region draws on CI.
 * - `no-aggregate-yet` is *we have no aggregate*, with no count and no
 *   denominator to state. It is the permanent condition of a process nobody
 *   has attached to (since Task 4.8.11 the join genuinely does not run then)
 *   and the first seconds of every deployment.
 *
 * A tool that answered the first for the second would be inventing a
 * measurement, which is invariant 1's subject; `refused` rather than
 * `inapplicable` because the aggregate arrives on the next applied batch — a
 * refusal promises something may one day produce a figure, and here something
 * will.
 *
 * **Widened a last time by Task 7.2.6 with `CORRELATION_REFUSALS`' own two
 * words, verbatim** — `calculate_rolling_correlation` reads that vocabulary
 * rather than collapsing it, and the pair is the one place in this list where
 * **both members are facts about a PAIR rather than about a security**
 * (`return-correlation.ts`'s own note):
 *
 * - `too-few-overlapping-samples` — the two securities' 5-minute grids
 *   intersect at fewer than `CORRELATION_MINIMUM_OVERLAP` anchors, so the
 *   statistic is **undefined** rather than imprecise. It is also the word a
 *   store with no bars at all answers with, at an overlap of **zero** — CI's
 *   and every fresh store's permanent state — because *we read two empty
 *   windows* and *we read two windows that barely meet* are the same claim
 *   about the same quantity, and `comparableBaseline`'s own precedent is that
 *   a missing generation shares a word with a short one rather than minting a
 *   second.
 * - `zero-variance` — one leg's returns do not vary, so Pearson's denominator
 *   is zero. Never a coefficient of `0`, which is a **claim** rather than an
 *   arithmetic accident.
 *
 * {@link CorrelationRefusalIsAToolRefusal} is the structural half, exactly as
 * the two assertions above it are for their own vocabularies. */
export const TOOL_REFUSALS = [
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
  "too-few-overlapping-samples",
  "zero-variance",
] as const;

export type ToolRefusal = (typeof TOOL_REFUSALS)[number];

/**
 * **Why a tool's question does not arise at all — a closed vocabulary beside
 * {@link TOOL_REFUSALS} rather than three more members of it** (Task 7.2.4).
 *
 * A refusal promises that something might one day produce a figure: a
 * backfill, a nightly generation, a repair. These do not. No amount of
 * waiting gives a broad-market fund a sector, and no pass will ever compute
 * `XLK`'s move against its own sector's benchmark, because that benchmark is
 * `XLK`. `packages/shared/src/excess-move.ts` chose the word `inapplicable`
 * over four others (*not applicable*, *unavailable*, *exempt*, *undefined*)
 * and the whole argument is there; what is here is the same vocabulary
 * reaching the tool contract.
 *
 * - `no-sector` — an `index_etf` has `sector: null`. **4 of 516** today.
 * - `is-benchmark` — a `sector_etf` **is** the fund its own sector is
 *   measured against. **11 of 516** today.
 * - `is-the-market-proxy` — the subject **is** the proxy a correlation would
 *   be measured against, so `r = 1` is vacuous. Story 7.2's Gate 1 settled
 *   that this is `SPY` **only**: `QQQ`/`DIA`/`IWM` against `SPY` is a real,
 *   if unsurprising, measurement. Minted here rather than in
 *   `excess-move.ts`, because it is not an excess-move word — it belongs to
 *   `calculate_rolling_correlation` (Task 7.2.6), which reuses this union
 *   unchanged rather than deriving its own shape.
 * - `no-industry` — the security carries no GICS **industry group** at all.
 *   **15 of 516** today, and that figure is the whole reason this is a fourth
 *   word rather than a reuse of the first (Task 8.6.1, counted rather than
 *   read off a criterion that said four): `industry` is `null` for the eleven
 *   **sector SPDRs** as well as the four index ETFs, and `XLK` carries
 *   `sector: "technology"` **with** `industry: null`. So `no-sector` would
 *   claim a security has no sector when it demonstrably has one — Task 3.4.9's
 *   *two true halves, one contradiction* met again — and the honest detection
 *   rule is the null itself, never a ticker list and never a `kind` branch.
 */
export const TOOL_INAPPLICABILITIES = [
  "no-sector",
  "is-benchmark",
  "is-the-market-proxy",
  "no-industry",
] as const;

export type ToolInapplicability = (typeof TOOL_INAPPLICABILITIES)[number];

/**
 * Every percentile refusal is a tool refusal. **A type-level assertion rather
 * than a test** — `PercentileRefusalIsASuperset`'s own mechanism, one layer
 * further out: widening `PERCENTILE_REFUSALS` without widening
 * {@link TOOL_REFUSALS} fails `tsc -b`, which is the only thing that cannot
 * be forgotten.
 */
export type PercentileRefusalIsAToolRefusal =
  PercentileRefusal extends ToolRefusal ? true : never;

/** Satisfied only while the assertion above holds. */
export const TOOL_REFUSALS_COVER_THE_PERCENTILE_ONES: PercentileRefusalIsAToolRefusal = true;

/**
 * Every excess-move factor refusal is a tool refusal — the same mechanism
 * one vocabulary over (Task 7.2.4). A seventh member of
 * `EXCESS_FACTOR_REFUSALS` fails `tsc -b` here rather than reaching
 * `compare_securities`' `run` as a word the outcome union cannot carry.
 */
export type ExcessFactorRefusalIsAToolRefusal =
  ExcessFactorRefusal extends ToolRefusal ? true : never;

/** Satisfied only while the assertion above holds. */
export const TOOL_REFUSALS_COVER_THE_EXCESS_ONES: ExcessFactorRefusalIsAToolRefusal = true;

/**
 * Every correlation refusal is a tool refusal — the same mechanism a third
 * vocabulary over (Task 7.2.6). A third member of `CORRELATION_REFUSALS`
 * fails `tsc -b` here rather than reaching
 * `calculate_rolling_correlation`'s `run` as a word the outcome union
 * cannot carry.
 */
export type CorrelationRefusalIsAToolRefusal =
  CorrelationRefusal extends ToolRefusal ? true : never;

/** Satisfied only while the assertion above holds. */
export const TOOL_REFUSALS_COVER_THE_CORRELATION_ONES: CorrelationRefusalIsAToolRefusal = true;

/**
 * Every excess-move inapplicability is a tool inapplicability. **The free
 * half of Task 7.2.4's decision**: a fourth word in
 * `EXCESS_MOVE_INAPPLICABILITIES` is a compile error here rather than a word
 * a tool cannot name — which is the same failure mode, one union over, as
 * the refusal assertions above.
 */
export type ExcessMoveInapplicabilityIsAToolInapplicability =
  ExcessMoveInapplicability extends ToolInapplicability ? true : never;

/** Satisfied only while the assertion above holds. */
export const TOOL_INAPPLICABILITIES_COVER_THE_EXCESS_ONES: ExcessMoveInapplicabilityIsAToolInapplicability = true;

/**
 * **The two vocabularies can never share a word**, which is the assertion
 * that makes the distinction below worth having at all: *we will not answer
 * yet* and *the question does not arise* are different claims, and a word
 * carried by both would let a surface print either sentence for it with
 * nothing saying which is right. The tuple wrapping is deliberate — a naked
 * conditional over a union distributes, and `[X] extends [never]` is the one
 * form that asks the question about the whole intersection.
 */
export type ToolRefusalsAndInapplicabilitiesAreDisjoint = [
  Extract<ToolRefusal, ToolInapplicability>,
] extends [never]
  ? true
  : never;

/** Satisfied only while the assertion above holds. */
export const THE_TWO_TOOL_VOCABULARIES_ARE_DISJOINT: ToolRefusalsAndInapplicabilitiesAreDisjoint = true;

/**
 * A tool's result. **Three members, and no fourth "thrown" path exists in
 * the type** — the shape every later tool's own story is checked against.
 *
 * **`inapplicable` arrived 2026-11-19 (Task 7.2.4), additively**: every
 * existing `kind: "ok" | "refused"` call site stays correct, because nothing
 * was removed and nothing changed shape. Two details of it are decisions
 * rather than style:
 *
 * - **The field is `because`, never `reason`.** It mirrors
 *   `excess-move.ts`'s own `because: ExcessMoveInapplicability` and makes
 *   the distinction type-level rather than a naming convention: a handler
 *   that reads `.reason` off a collapsed outcome does not compile.
 * - **There is no `applies: false` flag.** This union already discriminates
 *   on `kind`, so a second discriminant would be a second home for one
 *   fact. What is mirrored from `excess-move.ts` is its **vocabulary and its
 *   word**, not its record shape — that shape is right for a reference
 *   record with no other discriminant, which is not this.
 *
 * **Reversal trigger, as a condition**: the first tool whose `inapplicable`
 * arm needs to carry a PAYLOAD rather than a bare word from a closed
 * vocabulary. At that point this stops being a vocabulary extension and
 * wants its own ADR.
 */
export type ToolOutcome<T> =
  | { readonly kind: "ok"; readonly value: T }
  | { readonly kind: "refused"; readonly reason: ToolRefusal }
  | { readonly kind: "inapplicable"; readonly because: ToolInapplicability };

// ------------------------------------------------------------------- step

interface StepBase {
  readonly id: StepId;
  /** The human sentence `PRODUCT_SPEC.md` §14 draws — `"Measure move"` —
   * what the checklist shows. The tool's own identifier travels
   * separately and is never the headline. */
  readonly description: string;
  readonly tool: ToolName;
}

export interface QueuedStep extends StepBase {
  readonly status: "queued";
}

export interface RunningStep extends StepBase {
  readonly status: "running";
  readonly startedAt: Date;
}

export interface CompletedStep extends StepBase {
  readonly status: "completed";
  readonly startedAt: Date;
  readonly completedAt: Date;
  /** Server-measured (`completedAt − startedAt`), never a subtraction a
   * reader performs — and never padded. A sub-millisecond read (this
   * tool is a `Map` lookup) is a legitimate `0`. */
  readonly durationMs: number;
}

/**
 * **Why a step failed — a closed vocabulary, never a thrown message** (Task
 * 7.5.1).
 *
 * The same rule as "a 5xx never carries the thrown message": a message written
 * for a developer is internal detail, and a reader-facing sentence is composed
 * in the browser from the step's own `description` (already on the wire since
 * `STEP_STARTED`) rather than sent as prose from here — one home for the
 * sentence, per ADR 0029.
 *
 * ~~**One member today**, and that is the honest arity rather than a
 * placeholder:~~ `tool-threw` ~~is the only way~~ was the only way a step
 * could fail in a pipeline where `ToolOutcome` has no thrown arm and every
 * refusal is already a first-class value. **A second member is the day
 * something other than a thrown tool ends a step** — a cancellation is NOT one
 * of them ~~(that is `CancelledStep`, its own member of {@link Step} with its
 * own status)~~. **Corrected 2026-11-30 (Task 7.5.2): a cancellation ends no
 * step at all.** It halts the loop *between* steps, so a never-started step
 * stays {@link QueuedStep} and {@link CancelledStep} has no producer — see that
 * type's own docblock.
 *
 * **That day arrived on 2026-12-05 (Task 7.7.1), and the clause above fired as
 * worded.** `tool-timed-out` is a step the orchestrator stopped waiting for: a
 * tool whose own call **never settled** — a hung database read, a promise
 * nobody rejects — which neither of the two existing nets could see, because
 * both of them wait for a rejection that never comes. It left the
 * investigation `running` for ever, un-evictable at the store's own cap, with
 * `POST /investigations`' second-press idempotency handing the stuck run back
 * to every later press for that symbol.
 *
 * **Why a second member rather than reusing `tool-threw`.** The two are
 * different facts about the world and only one of them is a fact about the
 * tool: a thrown tool *answered*, with an error, and the work is over; a timed
 * out one has answered nothing and its promise is **still pending** when this
 * word is written. Spelling the second as the first would be this product
 * claiming a tool raised something it did not, in the one field that exists to
 * stop a step's failure being described loosely — and it would make the two
 * indistinguishable to the first surface that wants to tell them apart, which
 * is exactly what {@link FailedStep.reason}'s own narrowing bought.
 *
 * **It costs nothing downstream and that is deliberate**: the browser's own
 * wire record types this field as a plain `string` and reads it nowhere — the
 * reader-facing sentence is composed from the step's own `description` — so a
 * new word is decoded rather than dropped, and a reader meets the same honest
 * `This step failed.` either way. The first surface that wants two sentences
 * has a field to branch on rather than a widening to ask for.
 */
export const STEP_FAILURE_REASONS = ["tool-threw", "tool-timed-out"] as const;

export type StepFailureReason = (typeof STEP_FAILURE_REASONS)[number];

export interface FailedStep extends StepBase {
  readonly status: "failed";
  readonly startedAt: Date;
  readonly completedAt: Date;
  readonly durationMs: number;
  /** Never a thrown message — see {@link STEP_FAILURE_REASONS}.
   *
   * **Narrowed from `string` to that closed vocabulary on 2026-11-30 (Task
   * 7.5.1)**, in the same change that gave this member its first producer. It
   * was typed `string` from Story 7.1 so Story 7.5 would have a shape to
   * produce rather than inventing one under pressure; a free `string` is also
   * exactly the field a next author drops `String(error)` into, which is the
   * defect the narrowing makes a compile error. */
  readonly reason: StepFailureReason;
}

/**
 * **It has no producer, and that is a decision with a reversal trigger** (Task
 * 7.5.2, which is the task that gave `cancel()` a body and did NOT mint one of
 * these).
 *
 * A reader's `Stop` halts the orchestrator **between** steps: a step already
 * running finishes or fails on its own (Story 7.5's AC 1 forbids interrupting
 * one mid-call), and a step that never started stays {@link QueuedStep}. This
 * member requires both `startedAt` and `completedAt`, so a never-started step
 * is **structurally untypeable** as cancelled under
 * `exactOptionalPropertyTypes` — the type system telling the truth rather than
 * a gap to route around. There is no `STEP_CANCELLED` wire event either, for
 * the same reason: nothing for one to describe.
 *
 * **Reversal trigger, as a condition**: the first tool whose own call can be
 * meaningfully aborted mid-flight. Today none can be.
 */
export interface CancelledStep extends StepBase {
  readonly status: "cancelled";
  readonly startedAt: Date;
  readonly completedAt: Date;
}

/** A discriminated union on `status`, never a flat record with optional
 * fields — `exactOptionalPropertyTypes` enforcing structurally that a
 * `queued` step cannot spell a `completedAt` and a `completed` step
 * cannot omit one. */
export type Step =
  QueuedStep | RunningStep | CompletedStep | FailedStep | CancelledStep;

// ------------------------------------------------------------ investigation

/**
 * `PRODUCT_SPEC.md` §13's own fields, minus four deliberately omitted
 * rather than shipped empty (ADR 0029: a fully-formed record about
 * nothing is a false impression). `findings`/`evidence` arrive at Story
 * 7.3; `workspaceState`/`messages` are Epic 10/11's.
 *
 * **Corrected 2026-11-23 (Task 7.3.1): `findings`/`evidence` did NOT arrive
 * at Story 7.3, and the sentence above would otherwise assert a field that
 * does not exist.** Findings travel on the **event stream** —
 * `FINDING_CREATED`, with the evidence inline — which is what makes them
 * visible, streamable and testable. The arrays on *this* type are a property
 * of an investigation that **outlives its own run**, and nothing in this epic
 * re-reads a finished investigation's claims: `investigation-store.ts` is a
 * 200-entry process-lifetime cache, so a field here would be populated,
 * evicted and never read. They arrive with **Epic 12's persistence**, which is
 * the story that gives them a reader.
 */
export interface Investigation {
  readonly id: InvestigationId;
  /** Derived deterministically from the subject — `"Investigate NVDA"` —
   * never free text, or the title becomes a second home for the
   * subject. */
  readonly title: string;
  readonly createdAt: Date;
  readonly mode: InvestigationMode;
  readonly status: InvestigationStatus;
  /**
   * **Exactly one subject, structurally** — narrowed from `readonly Ticker[]`
   * to a one-element tuple on 2026-12-02 (Task 7.6.1), per Story 7.6's own
   * Gate 1 correction to its AC 4.
   *
   * Every investigation this product has ever created carries one subject:
   * `POST /investigations` takes a single `symbol` and mints `[symbol]`, and
   * there is no other producer. So the single-subject fact was a convention
   * held by one call site, and `/`'s `Current investigations` region is the
   * first surface that has to answer *which security does this row open* —
   * a question a list type leaves open and a reader cannot be told *several*.
   *
   * **A one-element tuple rather than a non-empty tuple (`[Ticker,
   * ...Ticker[]]`)**, which was the drafted shape and was rejected at Gate 1
   * for exactly that reason: a non-empty tuple makes *at least one* structural
   * and leaves *which one* unanswered, so the row would still need a rule
   * nothing checks.
   *
   * **Reversal trigger, as a condition**: *the first investigation with more
   * than one subject symbol* — Epic 8's evidence workspace, where a reader
   * compares two securities under one investigation. At that point this widens
   * and every surface drawing a row owes a decision about what it names.
   *
   * It stays a **tuple** rather than becoming a bare `Ticker`, so that
   * widening is a change of arity in one place rather than a change of kind at
   * every reader: `AnalyticalTool.run` already takes `readonly Ticker[]` by
   * design (a pair tool is a real shape), and a tuple is assignable to it.
   */
  readonly subjectSymbols: readonly [Ticker];
  /** The as-of instant. Invariant 4's own hook: every tool receives this
   * and reads no clock of its own, so a replay is structurally isolated
   * rather than told to be. */
  readonly currentTime: Date;
  readonly steps: readonly Step[];
}

// ------------------------------------------------------------------ events

/** All ten names `PRODUCT_SPEC.md` §33 lists, as a closed vocabulary —
 * later stories add a payload for one of the remaining four, never a
 * second list. Story 7.1 ships six; `FINDING_CREATED`/`EVIDENCE_ADDED`
 * wait for Story 7.3's domain types, `WORKSPACE_COMMAND` for a tool that
 * produces one (Story 7.4). **Corrected 2026-11-18 (Task 7.2.1): this
 * used to say `INVESTIGATION_FAILED` waits for Story 7.5 — it ships here,
 * as the terminal event alone, and Story 7.5 still owns what a reader is
 * told about a failed run.**
 *
 * **Amended 2026-11-23 (Task 7.3.1): eight of the ten now carry a payload,
 * and the two that do not are each reserved for a stated condition.**
 * `FINDING_CREATED` ships here, carrying its finding **with the evidence
 * inline**. `EVIDENCE_ADDED` is deliberately **not** given a payload in the
 * same change, which is Story 7.3's Gate 1 decision rather than an
 * omission: `PRODUCT_SPEC.md` §33's literal order (`FINDING_CREATED` then
 * `EVIDENCE_ADDED`) cannot coexist with AC 2's guarantee, because a finding
 * would have to exist before — or reference — evidence not yet sent, and
 * the whole point of the type is that an evidenced finding cannot be
 * constructed without its evidence. §33 carries a dated amendment recording
 * the deviation. The word stays reserved for the story where evidence can
 * be **pinned with no attached finding**, which is Epic 8's workspace.
 * ~~`WORKSPACE_COMMAND` is still Story 7.4's.~~
 *
 * **Amended 2026-11-25 (Task 7.4.1): NINE of the ten carry a payload, and
 * `EVIDENCE_ADDED` is the one that does not.** `WORKSPACE_COMMAND` ships here
 * — invariant 2's own event, carrying a {@link WorkspaceCommandOutcome} rather
 * than a bare command, so the permission stage's refusal is a wire fact rather
 * than a log line. The struck sentence is left standing because it is the
 * condition that fired, exactly as worded: a tool that produces one now
 * exists.
 *
 * **Amended 2026-11-30 (Task 7.5.1): there are ELEVEN names, and the eleventh
 * is the first one this product minted rather than took from
 * `PRODUCT_SPEC.md` §33's own list.** `STEP_FAILED` is one step's own failure
 * — the per-step half of Story 7.5's AC 3, where `INVESTIGATION_FAILED` is the
 * whole-run one. A new name rather than a widening of `STEP_COMPLETED`'s
 * narrow `status: "completed"` literal, decided at Story 7.5's Gate 1: the
 * precedent in this vocabulary is **a name per lifecycle transition** (nothing
 * here uses a status discriminant to do real work), and widening would have
 * needed the identical §33 amendment anyway. §33 carries that amendment,
 * dated. It is deliberately **not** a member of
 * {@link TERMINAL_EVENT_TYPES}: a failed step does not end a run, which is the
 * whole of AC 3.
 *
 * **Amended 2026-11-30 (Task 7.5.2): there are TWELVE names, and the twelfth is
 * the second one this product minted rather than took from `PRODUCT_SPEC.md`
 * §33's own list.** `INVESTIGATION_CANCELLED` is a reader's `Stop` press
 * reaching the wire — the terminal event of a run the orchestrator stopped
 * before its next queued step started. Unlike `STEP_FAILED` it **is** a member
 * of {@link TERMINAL_EVENT_TYPES}, and that is not a detail: `streamEvents`
 * returns only on a terminal event, so a cancelled run with no terminal event
 * of its own leaves the SSE response open for ever, the store never evicts the
 * entry and `POST /investigations`' second-press idempotency hands the dead run
 * back — the exact stuck state Task 7.2.1 closed once already for a thrown
 * tool. */
export const INVESTIGATION_EVENT_TYPES = [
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
] as const;

export type InvestigationEventType = (typeof INVESTIGATION_EVENT_TYPES)[number];

/** The event types that end a stream.
 *
 * **Amended 2026-11-18 (Task 7.2.1): `INVESTIGATION_FAILED` is a member.**
 * The sentence above used to read "not a member yet — Story 7.5's to add,
 * when a run can fail outright rather than merely refuse one step", and
 * its own condition fired one story early: Story 7.2 gives the
 * orchestrator four more tools with real throw paths (a database read, a
 * calendar edge) that Story 7.1's single in-memory `Map` lookup never
 * had, so a run CAN now fail outright. What stays Story 7.5's is the
 * reader-facing half — the honest sentence a checklist draws for a failed
 * run, and the per-step degradation around it. This is the terminal event
 * alone, so a thrown tool cannot leave an investigation `running` for
 * ever (which, through `POST /investigations`' second-press idempotency,
 * permanently disables `Investigate` for that symbol until a restart).
 *
 * **Amended 2026-11-30 (Task 7.5.2): `INVESTIGATION_CANCELLED` is the third
 * member**, for the identical structural reason the second one was added, one
 * story later and for a different producer. A `Stop` press that halted the loop
 * has to end the stream, or the response stays open, the entry is never
 * evicted, and the second press hands back a run that will never emit anything
 * again. Every consumer of this list follows with no change of its own:
 * `streamEvents`' two `return`s, the SSE route's `break`, and
 * `highlightOutlivesChannelEnd` in the browser, which reads
 * {@link isTerminalEventType} rather than a hand-maintained list of names. */
export const TERMINAL_EVENT_TYPES = [
  "INVESTIGATION_COMPLETED",
  "INVESTIGATION_FAILED",
  "INVESTIGATION_CANCELLED",
] as const;

export const isTerminalEventType = (type: InvestigationEventType): boolean =>
  (TERMINAL_EVENT_TYPES as readonly string[]).includes(type);

interface InvestigationEventBase {
  /** 1-based, monotonic per investigation. Without this, the events
   * emitted between a client's start request and its attach to the
   * stream are lost and the checklist draws nothing — not a corner
   * case, the common one. */
  readonly seq: number;
  readonly investigationId: InvestigationId;
}

/** The six events Story 7.1 ships, fully typed. The other four exist as
 * names only in {@link INVESTIGATION_EVENT_TYPES} — their payload shape
 * is each one's own story's to add, as a new member of this union.
 *
 * **Amended 2026-11-18 (Task 7.2.1), again 2026-11-23 (Task 7.3.1) and again
 * 2026-11-25 (Task 7.4.1) and twice again 2026-11-30 (Tasks 7.5.1 and 7.5.2):
 * this union has ELEVEN members.**
 * `INVESTIGATION_FAILED` became the seventh, `FINDING_CREATED` the eighth,
 * `WORKSPACE_COMMAND` the ninth, `STEP_FAILED` the tenth and
 * `INVESTIGATION_CANCELLED` the eleventh — the last two being names this
 * product minted rather than ones §33 already listed;
 * the one name still carrying no payload
 * (`EVIDENCE_ADDED`) has its condition stated at
 * {@link INVESTIGATION_EVENT_TYPES}. The count is corrected rather than the
 * paragraph rewritten, because its subject — *a name in the vocabulary is not
 * yet a shape on the wire* — is unchanged and is the thing a reader needs. */
export type InvestigationEvent =
  | (InvestigationEventBase & {
      readonly type: "INVESTIGATION_STARTED";
      readonly investigation: Investigation;
    })
  | (InvestigationEventBase & {
      readonly type: "STEP_STARTED";
      readonly stepId: StepId;
      readonly description: string;
      readonly tool: ToolName;
      readonly startedAt: Date;
    })
  | (InvestigationEventBase & {
      readonly type: "TOOL_CALL_STARTED";
      readonly stepId: StepId;
      readonly tool: ToolName;
    })
  | (InvestigationEventBase & {
      readonly type: "TOOL_CALL_COMPLETED";
      readonly stepId: StepId;
      readonly tool: ToolName;
      readonly durationMs: number;
      readonly outcome: WireToolOutcome;
    })
  /**
   * **Added 2026-11-23 (Task 7.3.1).** One step's claim, emitted after that
   * step's own `TOOL_CALL_COMPLETED` and **before** its `STEP_COMPLETED`.
   *
   * **The evidence travels INLINE on the finding** — Story 7.3's Gate 1
   * decision, taken over `EVIDENCE_ADDED`-first-and-reference-by-id, because
   * it keeps AC 2 at full strength (an evidenced finding cannot exist without
   * its evidence, so it cannot be sent before it either) and needs only a
   * dated amendment to `PRODUCT_SPEC.md` §33 rather than a rewrite of its
   * sequence.
   *
   * **There is no top-level `stepId`, unlike every sibling event here, and
   * that is deliberate.** `Finding.stepId` is already the one home for *which
   * step produced this*; a second copy on the envelope would be a second
   * answer to one question, and the failure mode is the quiet one — two
   * fields that agree until something writes one of them from the wrong
   * place. A reader keys on `event.finding.stepId`.
   *
   * **No event at all for an `inapplicable` outcome.** That step's row draws
   * the inapplicability Story 7.2 already ships, with no claim and no
   * confidence mark: *the question does not arise* is a different, permanent
   * fact from *not enough evidence*, and collapsing it onto an `UNKNOWN`
   * finding would say the second about the first.
   */
  | (InvestigationEventBase & {
      readonly type: "FINDING_CREATED";
      readonly finding: Finding;
    })
  | (InvestigationEventBase & {
      readonly type: "STEP_COMPLETED";
      readonly stepId: StepId;
      readonly status: "completed";
      readonly durationMs: number;
    })
  /**
   * **Added 2026-11-30 (Task 7.5.1).** One step's own failure — AC 3's
   * per-step half, and the sibling of `STEP_COMPLETED` directly above rather
   * than of `INVESTIGATION_FAILED` below.
   *
   * **Not terminal.** The run carries on to the next tool and reaches
   * `INVESTIGATION_COMPLETED` normally however many steps failed, up to and
   * including all of them (Story 7.5's AC 2 as corrected at Gate 1). Nothing
   * in this epic gives `INVESTIGATION_FAILED` a producer any more.
   *
   * **No `TOOL_CALL_COMPLETED` precedes this one**, unlike every completed
   * step: a thrown tool produced no `ToolOutcome`, and there is no outcome
   * such an event could carry honestly. No `FINDING_CREATED` either — the same
   * treatment an `inapplicable` outcome already gets, no claim and no
   * confidence mark, because a step that threw measured nothing.
   *
   * **`reason` is a closed vocabulary and never a thrown message** — see
   * {@link STEP_FAILURE_REASONS}. There is deliberately no `status: "failed"`
   * literal beside it, unlike `STEP_COMPLETED`'s own redundant one: the event
   * name already carries that fact, and the field there is a historical
   * artefact rather than a shape to mirror.
   */
  | (InvestigationEventBase & {
      readonly type: "STEP_FAILED";
      readonly stepId: StepId;
      readonly durationMs: number;
      readonly reason: StepFailureReason;
    })
  /**
   * **Added 2026-11-25 (Task 7.4.1).** Invariant 2's own event, and the first
   * one in this product carrying a typed instruction to a surface rather than a
   * figure about the market.
   *
   * **It carries a top-level `stepId`, unlike `FINDING_CREATED` two members
   * up, and the asymmetry is deliberate rather than an inconsistency.** A
   * `Finding` has its own `stepId` field, so a second copy on the envelope
   * would be a second answer to one question. A {@link WorkspaceCommand} has no
   * such field and must not gain one: a command is *a thing to do to a
   * surface*, and which step occasioned it is a fact about this run rather than
   * about the command — Epic 10's model-driven producer will mint the identical
   * command object from a different step.
   *
   * **The payload is an OUTCOME, not a bare command, and that is this task's
   * own departure from its draft shape.** Story 7.4's Gate 1 requires that *a
   * refused command is an observable, countable outcome, never a silent drop*
   * (ADR 0029's rule, arriving on the permission stage). A field typed
   * `command: WorkspaceCommand` can only express the permitted half, so the
   * refusal would have had to live in a log — observable to an operator reading
   * stderr and to nobody else. `outcome` mirrors `TOOL_CALL_COMPLETED`'s own
   * field name two members up, which is the established envelope idiom in this
   * very union.
   *
   * **Emitted after the occasioning step's own `STEP_COMPLETED`**, which is the
   * opposite placement from `FINDING_CREATED`'s and for a stated reason: a
   * finding is *what that step measured* and belongs inside the step's own
   * frame, while a command is *what follows from it* and must not appear to a
   * reader before the step it follows has finished.
   *
   * **No event at all where there is nothing to highlight.** A subject with no
   * related securities under any kind (`QQQ`, `DIA`, `IWM` today) and an
   * untracked subject both produce silence here rather than an empty payload —
   * `HighlightNodesCommand.symbols`' non-empty tuple makes the first
   * untypeable, and the second is a refusal the tool answers before a command
   * exists to permit.
   */
  | (InvestigationEventBase & {
      readonly type: "WORKSPACE_COMMAND";
      readonly stepId: StepId;
      readonly outcome: WorkspaceCommandOutcome;
    })
  | (InvestigationEventBase & {
      readonly type: "INVESTIGATION_COMPLETED";
      readonly status: "completed";
      readonly completedAt: Date;
      readonly stepCount: number;
    })
  /**
   * **Added 2026-11-18 (Task 7.2.1).** The terminal event for a run whose
   * tool threw. It carries **no reason, no message and no step id** — a
   * thrown message is internal detail for the same reason "a 5xx never
   * carries the thrown message", and WHICH step failed and what a reader
   * is told about it are Story 7.5's, with `FailedStep.reason` already
   * typed and waiting for it. What this member exists for is narrower and
   * structural: `isTerminalEventType` has to answer `true` for something
   * after a throw, or the SSE response never ends and the investigation
   * sits `running` for ever.
   */
  | (InvestigationEventBase & {
      readonly type: "INVESTIGATION_FAILED";
      readonly status: "failed";
      readonly failedAt: Date;
      readonly stepCount: number;
    })
  /**
   * **Added 2026-11-30 (Task 7.5.2).** The terminal event of a run a reader
   * stopped — `AgentProvider.cancel()`'s own effect reaching the wire, and the
   * first event in this epic whose producer is a human press rather than the
   * pipeline's own progress.
   *
   * **Three counts rather than `INVESTIGATION_COMPLETED`'s one `stepCount`,
   * and that is the whole payload decision.** A cancelled run's steps fall
   * into three sets a reader is told apart at a glance (Story 7.5's AC 8):
   * the ones that completed, the ones that failed, and the ones that **never
   * ran** — which stay `QueuedStep` rather than becoming a `CancelledStep`,
   * because that member requires both `startedAt` and `completedAt` and a step
   * that never started has neither. A browser can derive all three from the
   * rows it already holds, which is exactly why they travel: `CLAUDE.md`'s own
   * rule that *a pass-through proves fidelity, never correctness* — with the
   * counts on the wire there is a server-side answer to check the local
   * derivation against rather than a surface grading its own homework.
   *
   * The three always sum to the run's own step count, because the cancel check
   * sits at the top of a loop iteration: no step is `running` at the instant
   * this is emitted.
   *
   * **No `STEP_CANCELLED` event and no step-level cancellation anywhere**,
   * deliberately — a step already running is allowed to finish or fail on its
   * own (AC 1), so there is nothing for such an event to describe. Reversal
   * trigger, as a condition: *the first tool whose own call can be meaningfully
   * aborted mid-flight*.
   */
  | (InvestigationEventBase & {
      readonly type: "INVESTIGATION_CANCELLED";
      readonly status: "cancelled";
      readonly cancelledAt: Date;
      readonly completedStepCount: number;
      readonly failedStepCount: number;
      /** Steps still `queued` when the loop stopped — never started, never
       * rewritten, and the one count a reader cannot get from a duration. */
      readonly notRunStepCount: number;
    });

// -------------------------------------------------------------- wire shape

/** A tool outcome, as it travels. Mirrors {@link ToolOutcome} with the
 * payload narrowed to JSON — including the `inapplicable` arm since Task
 * 7.2.4, carrying the same `because` word rather than being flattened into a
 * refusal on the way out. */
export type WireToolOutcome =
  | { readonly kind: "ok"; readonly value: Readonly<Record<string, JsonValue>> }
  | { readonly kind: "refused"; readonly reason: ToolRefusal }
  | { readonly kind: "inapplicable"; readonly because: ToolInapplicability };

/**
 * One map per member of {@link Step}, for `WireMarketBreadth`'s own
 * reason: `keyof` a union is the **intersection** of its members' keys, so
 * one map over `Step` would cover only `id`/`description`/`tool`/`status`
 * and wave every status-specific field through unexamined — exactly the
 * leak ADR 0031 describes, arriving through the type system. Every field
 * of each member is required on that member, so there is no `Omit` here;
 * a field added to any member fails to compile, naming itself.
 */
const queuedStepFields: WireFields<QueuedStep> = {
  id: asIs,
  description: asIs,
  tool: asIs,
  status: asIs,
};

const runningStepFields: WireFields<RunningStep> = {
  id: asIs,
  description: asIs,
  tool: asIs,
  status: asIs,
  startedAt: asInstant,
};

const completedStepFields: WireFields<CompletedStep> = {
  id: asIs,
  description: asIs,
  tool: asIs,
  status: asIs,
  startedAt: asInstant,
  completedAt: asInstant,
  durationMs: asIs,
};

const failedStepFields: WireFields<FailedStep> = {
  id: asIs,
  description: asIs,
  tool: asIs,
  status: asIs,
  startedAt: asInstant,
  completedAt: asInstant,
  durationMs: asIs,
  reason: asIs,
};

const cancelledStepFields: WireFields<CancelledStep> = {
  id: asIs,
  description: asIs,
  tool: asIs,
  status: asIs,
  startedAt: asInstant,
  completedAt: asInstant,
};

/** `Step`'s own wire projection — switches on `status` to the matching
 * member's own map, per the module comment above. */
export const toWireStep = (step: Step): Readonly<Record<string, JsonValue>> => {
  switch (step.status) {
    case "queued":
      return toWire(queuedStepFields, step);
    case "running":
      return toWire(runningStepFields, step);
    case "completed":
      return toWire(completedStepFields, step);
    case "failed":
      return toWire(failedStepFields, step);
    case "cancelled":
      return toWire(cancelledStepFields, step);
    default: {
      // Exhaustive: a sixth Step status fails the build here rather than
      // being silently unserialisable.
      const unhandled: never = step;
      return unhandled;
    }
  }
};

const investigationFields: WireFields<Investigation> = {
  id: asIs,
  title: asIs,
  createdAt: asInstant,
  mode: asIs,
  status: asIs,
  subjectSymbols: asIs,
  currentTime: asInstant,
  steps: (steps) => steps.map(toWireStep),
};

export const toWireInvestigation = (
  investigation: Investigation,
): Readonly<Record<string, JsonValue>> =>
  toWire(investigationFields, investigation);

/**
 * **The four fields a cross-security list of investigations needs** (Task
 * 7.6.1) — `GET /investigations`' own row, and a `Pick` of
 * {@link Investigation} rather than a parallel interface beside it.
 *
 * ## Why a narrow summary and not {@link Investigation} itself
 *
 * `/`'s `Current investigations` region draws a ticker, a status word and a
 * link. The full object carries `title`, `mode`, `currentTime` and — the
 * expensive one — `steps`, which at Story 7.2's six-step pipeline is six
 * objects of up to seven fields each: roughly nine times the bytes per row for
 * fields the row never draws, on a response that is read on every entry to
 * this route. ADR 0050's own dated amendment (Story 7.6's Gate 1) is the
 * decision.
 *
 * ## It is a projection, so a field cannot silently stop travelling
 *
 * `Pick` means the member names, their types and their serialisers are the
 * ones {@link Investigation} declares: a rename there is a compile error here,
 * and `WireFields`' own `-?` mapped type means a field added to this `Pick` and
 * not to the map below fails the build naming itself.
 *
 * ## `subjectSymbols` keeps its name and travels as the one-element array it is
 *
 * The honest alternative — a `symbol: string` field projected out of the tuple
 * — would make this a **hand-built parallel object** rather than a projection,
 * because `WireFields` is keyed on the source type's own keys. The one-ness is
 * carried by the type (see {@link Investigation.subjectSymbols}), which is
 * where Gate 1 put it, rather than by a field name on the wire.
 */
export type InvestigationSummary = Pick<
  Investigation,
  "id" | "subjectSymbols" | "status" | "createdAt"
>;

/**
 * {@link InvestigationSummary} as it travels — every field a JSON type, and
 * **no `steps`**.
 *
 * Declared as its own interface rather than derived from the domain type
 * because a route's response schema is checked with `satisfies Record<keyof T,
 * JsonSchemaProperty>` and that guard is only worth having over the shape the
 * wire actually carries: `createdAt` is an instant here and a `Date` there.
 */
export interface WireInvestigationSummary {
  readonly id: string;
  /** Exactly one, for {@link Investigation.subjectSymbols}' reason. */
  readonly subjectSymbols: readonly [string];
  readonly status: InvestigationStatus;
  /** ISO 8601, `asInstant`'s own shape. */
  readonly createdAt: string;
}

/**
 * **`GET /investigations`' body: an ENVELOPE, never a bare array** (Task
 * 7.6.1).
 *
 * A bare array cannot grow a sibling field without breaking every reader, and
 * this body already needs one: {@link InvestigationListResponse.total}, which
 * a browser **cannot** derive from a capped selection. The envelope is what
 * makes the next one — a `truncated` flag, a cap, a pass's own figures —
 * additive rather than a wire break.
 */
export interface InvestigationListResponse {
  /**
   * The selection, in the order it is to be drawn — `selectCurrentInvestigations`'
   * own order, applied server-side for the reason Story 4.5 ranks server-side:
   * an order a browser did not compute is one it can check and must not
   * re-derive.
   */
  readonly investigations: readonly WireInvestigationSummary[];
  /**
   * **How many investigations the selection was made FROM** — the region's own
   * denominator (`Showing 5 of 9`), and the producer's figure rather than a
   * browser's count of the rows it was sent.
   *
   * `investigations.length` answers a different question — *how many are
   * drawn* — and the two are equal exactly when nothing was cut, which is the
   * state the region says nothing in. `Movers`' own rule: *a top-N over a
   * population that is not stated looks exactly as confident as one over all
   * of it.*
   */
  readonly total: number;
}

const investigationSummaryFields: WireFields<InvestigationSummary> = {
  id: asIs,
  subjectSymbols: asIs,
  status: asIs,
  createdAt: asInstant,
};

/**
 * One investigation as the list route sends it — `toWireInvestigation`'s own
 * idiom, over a projection.
 *
 * It takes a whole {@link Investigation} and reads four fields, because
 * {@link toWire} walks **the map's** keys: every other field of the value is
 * never read, so it cannot reach the wire. That is the same property the full
 * serialiser above relies on and the reason this needs no `Pick` at the call
 * site.
 */
export const toWireInvestigationSummary = (
  investigation: InvestigationSummary,
): Readonly<Record<string, JsonValue>> =>
  toWire(investigationSummaryFields, investigation);

/**
 * Is this body `GET /investigations`' own?
 *
 * **The predicate lives beside the type rather than in the browser**, which is
 * `isRelationshipsResponse`'s precedent: both ends depend on the same fact, and
 * a second spelling of *what a well-formed row is* in the one place that reads
 * it is the shape this repository has paid for.
 *
 * **A malformed row refuses the whole body** rather than being dropped. A list
 * with a row missing is a shorter list, which is a **claim about how many
 * investigations exist** — and the region states its own denominator, so a
 * silently dropped row would make that figure disagree with the rows under it.
 *
 * **And the ORDER is checked here, not only the rows** — `readMovers`' own
 * check 5 (`isRankedByMove`) arriving on this body. The order is computed
 * server-side by `selectCurrentInvestigations`, so a browser receives one it did
 * not compute and cannot re-derive without a second copy of the rule; what it
 * can do is **verify** it, which is the only thing that tells a **ranked** body
 * from a furnished one. A misordered body refuses whole, for the identical
 * reason a malformed row does: the rows are drawn in the order they arrive, so
 * a wrong order is a wrong claim about which run is most current rather than a
 * cosmetic slip.
 *
 * The conversion to {@link RankableInvestigation} happens here because the wire
 * carries `createdAt` as an instant **string** and the comparator reads a
 * `Date`; an unparseable instant refuses too, since an order cannot be vouched
 * for over a `NaN`.
 */
export function isInvestigationListResponse(
  value: unknown,
): value is InvestigationListResponse {
  if (typeof value !== "object" || value === null) return false;

  const { investigations, total } = value as {
    investigations?: unknown;
    total?: unknown;
  };

  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) {
    return false;
  }
  if (!Array.isArray(investigations)) return false;

  const rows = investigations as readonly unknown[];
  if (!rows.every(isWireInvestigationSummary)) return false;

  const rankable: RankableInvestigation[] = [];
  for (const row of rows) {
    const createdAt = new Date(row.createdAt);
    if (Number.isNaN(createdAt.getTime())) return false;
    rankable.push({ id: row.id, status: row.status, createdAt });
  }

  return isCurrentInvestigationOrder(rankable);
}

/** One row's own shape. See {@link isInvestigationListResponse}. */
function isWireInvestigationSummary(
  value: unknown,
): value is WireInvestigationSummary {
  if (typeof value !== "object" || value === null) return false;

  const { id, subjectSymbols, status, createdAt } = value as {
    id?: unknown;
    subjectSymbols?: unknown;
    status?: unknown;
    createdAt?: unknown;
  };

  if (typeof id !== "string" || id === "") return false;
  if (typeof createdAt !== "string" || createdAt === "") return false;
  if (
    typeof status !== "string" ||
    !(INVESTIGATION_STATUSES as readonly string[]).includes(status)
  ) {
    return false;
  }

  // **Exactly one**, which is the wire half of the narrowing above: a body
  // carrying two subjects is a producer this reader does not understand, and
  // drawing the first of them would be a guess about which security the row
  // opens.
  if (!Array.isArray(subjectSymbols) || subjectSymbols.length !== 1) {
    return false;
  }

  const [symbol] = subjectSymbols as readonly unknown[];
  return typeof symbol === "string" && isTicker(symbol);
}

// ------------------------------------------------------------ event wire shape

/**
 * One map per member of {@link InvestigationEvent}, for the reason the five
 * {@link Step} maps above exist: `keyof` a union is the members' own
 * **intersection** (`seq`/`investigationId`/`type` here), so one map over
 * the whole union would wave every event-specific field through unexamined —
 * the exact leak this idiom exists to close. This is Task 7.1.3's own reason
 * for existing at all: SSE bypasses `fast-json-stringify`'s stripping
 * entirely, so a frame built any other way (a bare `JSON.stringify`, a
 * spread) has no mechanical protection against carrying something the wire
 * contract does not name.
 */
const investigationStartedFields: WireFields<
  Extract<InvestigationEvent, { type: "INVESTIGATION_STARTED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  investigation: toWireInvestigation,
};

const stepStartedFields: WireFields<
  Extract<InvestigationEvent, { type: "STEP_STARTED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  stepId: asIs,
  description: asIs,
  tool: asIs,
  startedAt: asInstant,
};

const toolCallStartedFields: WireFields<
  Extract<InvestigationEvent, { type: "TOOL_CALL_STARTED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  stepId: asIs,
  tool: asIs,
};

const toolCallCompletedFields: WireFields<
  Extract<InvestigationEvent, { type: "TOOL_CALL_COMPLETED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  stepId: asIs,
  tool: asIs,
  durationMs: asIs,
  // Already the JSON shape {@link WireToolOutcome} names — minted once, in
  // `tool-security-snapshot.ts`'s own `toWireSecuritySnapshot` (or each
  // later tool's equivalent), never recomposed here.
  outcome: asIs,
};

/**
 * `FINDING_CREATED`'s own map (Task 7.3.1). The finding goes through
 * {@link toWireFinding} — a hand-written, field-by-field mapper rather than a
 * `WireFields<Finding>` map, for the reason its own docblock gives at length:
 * `keyof` a union is its members' intersection, and the brand's symbol key
 * would typecheck into such a map while `Object.keys` never reads it.
 */
const findingCreatedFields: WireFields<
  Extract<InvestigationEvent, { type: "FINDING_CREATED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  finding: toWireFinding,
};

const stepCompletedFields: WireFields<
  Extract<InvestigationEvent, { type: "STEP_COMPLETED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  stepId: asIs,
  status: asIs,
  durationMs: asIs,
};

/** `STEP_FAILED`'s own map (Task 7.5.1) — every field `asIs`, because the
 * reason is a closed vocabulary word rather than an instant or a domain
 * object. */
const stepFailedFields: WireFields<
  Extract<InvestigationEvent, { type: "STEP_FAILED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  stepId: asIs,
  durationMs: asIs,
  reason: asIs,
};

/**
 * `WORKSPACE_COMMAND`'s own map (Task 7.4.1). The outcome goes through
 * {@link toWireWorkspaceCommandOutcome} rather than `asIs`, because its
 * `permitted` arm holds a domain object with a type to project — a spread here
 * would be the one thing `wire-serialiser.ts` exists to make impossible.
 */
const workspaceCommandFields: WireFields<
  Extract<InvestigationEvent, { type: "WORKSPACE_COMMAND" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  stepId: asIs,
  outcome: toWireWorkspaceCommandOutcome,
};

const investigationCompletedFields: WireFields<
  Extract<InvestigationEvent, { type: "INVESTIGATION_COMPLETED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  status: asIs,
  completedAt: asInstant,
  stepCount: asIs,
};

const investigationFailedFields: WireFields<
  Extract<InvestigationEvent, { type: "INVESTIGATION_FAILED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  status: asIs,
  failedAt: asInstant,
  stepCount: asIs,
};

/** `INVESTIGATION_CANCELLED`'s own map (Task 7.5.2) — one instant and three
 * counts, so only `cancelledAt` needs projecting. */
const investigationCancelledFields: WireFields<
  Extract<InvestigationEvent, { type: "INVESTIGATION_CANCELLED" }>
> = {
  type: asIs,
  seq: asIs,
  investigationId: asIs,
  status: asIs,
  cancelledAt: asInstant,
  completedStepCount: asIs,
  failedStepCount: asIs,
  notRunStepCount: asIs,
};

/**
 * One `InvestigationEvent`'s own wire projection — switches on `type` to the
 * matching member's own map, exactly `toWireStep`'s own shape. The SSE
 * route's one rule (Task 7.1.3): every frame is built by calling this,
 * never a bare `JSON.stringify` of an orchestration value.
 */
export const toWireInvestigationEvent = (
  event: InvestigationEvent,
): Readonly<Record<string, JsonValue>> => {
  switch (event.type) {
    case "INVESTIGATION_STARTED":
      return toWire(investigationStartedFields, event);
    case "STEP_STARTED":
      return toWire(stepStartedFields, event);
    case "TOOL_CALL_STARTED":
      return toWire(toolCallStartedFields, event);
    case "TOOL_CALL_COMPLETED":
      return toWire(toolCallCompletedFields, event);
    case "FINDING_CREATED":
      return toWire(findingCreatedFields, event);
    case "STEP_COMPLETED":
      return toWire(stepCompletedFields, event);
    case "STEP_FAILED":
      return toWire(stepFailedFields, event);
    case "WORKSPACE_COMMAND":
      return toWire(workspaceCommandFields, event);
    case "INVESTIGATION_COMPLETED":
      return toWire(investigationCompletedFields, event);
    case "INVESTIGATION_FAILED":
      return toWire(investigationFailedFields, event);
    case "INVESTIGATION_CANCELLED":
      return toWire(investigationCancelledFields, event);
    default: {
      // Exhaustive over the eleven members this product emits —
      // `INVESTIGATION_FAILED` became the seventh on 2026-11-18 (Task
      // 7.2.1), `FINDING_CREATED` the eighth on 2026-11-23 (Task 7.3.1),
      // `WORKSPACE_COMMAND` the ninth on 2026-11-25 (Task 7.4.1),
      // `STEP_FAILED` the tenth and `INVESTIGATION_CANCELLED` the eleventh on
      // 2026-11-30 (Tasks 7.5.1 and 7.5.2). The
      // twelfth (`EVIDENCE_ADDED`, whose condition is Epic 8's workspace)
      // fails the build here the day its own story gives it a payload,
      // naming the member rather than leaving it silently unserialisable.
      const unhandled: never = event;
      return unhandled;
    }
  }
};
