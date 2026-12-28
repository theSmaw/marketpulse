import { asInstant } from "./wire-serialiser.js";

import type { StepId, ToolName, ToolRefusal } from "./investigation.js";
import type { PriceDirection } from "./price-direction.js";
import type { Ticker } from "./ticker.js";
import type { JsonValue } from "./wire-serialiser.js";

/**
 * **A finding and its evidence** (`PRODUCT_SPEC.md` §15/§16, invariant 5) —
 * Story 7.3, Task 7.3.1.
 *
 * Every tool in Story 7.2 already produces a value. This module is what turns
 * a value into the object invariant 5 names: a **claim** with a **confidence
 * level**, carrying the **evidence** that licenses it — *"confidence and
 * provenance are part of the domain model, not prose"*.
 *
 * ## Why it is here and not in `investigation.ts`
 *
 * That module already holds three closed vocabularies, the step and
 * investigation lifecycles, the event union and the whole wire projection, at
 * ~850 lines. A fourth vocabulary with its own brand, its own three mint
 * sites and its own mapper is a module.
 *
 * ## Why it is in `packages/shared/src` — the purity argument, inherited
 *
 * `composite-score.ts`'s, verbatim in its consequences: `eslint.config.mjs`
 * scopes **four** clock rules to this directory and permits nothing at all
 * there. A `Finding` carries two instants — an observation's and a retrieval's
 * — and **both arrive as arguments**, the second on a {@link FindingStamp} the
 * orchestrator fills from its own injected clock. So there is no store, no
 * cache, no socket and no instant in this file, and Epic 13's replay mints the
 * same finding for the same answers with no second code path.
 *
 * ## Two arms that differ in SHAPE, never in a nullable field
 *
 * {@link EvidencedFinding} carries `evidence: readonly [Evidence,
 * ...Evidence[]]`, so **an evidence-less evidenced finding is untypeable** —
 * AC 2's *cannot be constructed without at least one evidence item*, as a
 * compile error rather than a test. {@link UnevidencedFinding} has **no
 * `evidence` member at all**, never `evidence: []`: an empty array is a
 * constant and a branch away from the defect this type exists to forbid, and a
 * surface that read `.length` off it would draw *no evidence gathered* for a
 * refusal that gathered nothing because there was nothing to gather. Its
 * `confidence` is the **literal** `"UNKNOWN"` rather than {@link Confidence},
 * which makes AC 3's rule — *a refused outcome always produces
 * `UNKNOWN`* — a type-level statement.
 *
 * `AnomalyScore`/`UnscoredAnomaly`'s shape exactly, including the real-symbol
 * brand and exactly ~~two~~ **three** exported mint sites, held by
 * `pnpm invariants`' `two-mint-sites-for-a-finding` with the break
 * `a-third-mint-site-for-a-finding`.
 *
 * ## Amended 2026-12-27 (Task 8.6.3) — THREE arms and three mints, and the
 * ## third is the first claim in this product no tool produced
 *
 * {@link SynthesisFinding} is a claim composed from claims rather than from a
 * read: it carries `sourceFindingIds` as a non-empty tuple, **no `stepId`**,
 * **no `Evidence`** and a real {@link Confidence}. Everything above this
 * amendment is the 2026-11-23 record and is left standing.
 *
 * Three consequences worth stating here rather than discovering:
 *
 * - **`stepId` and `type` moved off the shared facts** onto
 *   {@link StepFindingFacts}, which only the two step-bound arms extend. A
 *   `FindingType` is *one per step* by {@link FINDING_TYPES}' own first
 *   sentence, so a finding with no step has no step-kind — which is why no
 *   eighth `FINDING_TYPES` member was minted for the synthesis and why three
 *   total records keyed on that vocabulary gained no dead entry.
 * - **The mint count in the check's own prose is now THREE.** A third mint
 *   *inside this module* is green under `two-mint-sites-for-a-finding` with
 *   no edit at all — it counts `[brand]:` lines only as an anchor and then
 *   forbids type assertions elsewhere — so the check gained a clause
 *   asserting the three **named** mints exist, and its `BRANDED` list gained
 *   `SynthesisFinding`, without which a cast to the one new shape escapes it
 *   entirely.
 * - **The brand still dies at `JSON.parse` and is still never restored**, for
 *   the reason three paragraphs down, and the new arm adds no reader.
 *
 * ## There is no `security` field on either arm
 *
 * Settled at Story 7.3's Gate 1: the subject is already named by the
 * investigation's own `subjectSymbols`, by the route and by the identity block
 * a few centimetres up the page, so a claim omits the investigated ticker.
 * {@link Evidence.security} is the one per-security home, **absent** for
 * breadth — which is AC 8 (*the breadth finding carries no `security` field at
 * all*) held more strongly than its own wording asks: a four-arm union
 * discriminated on `type` is not needed, because no finding anywhere carries
 * one.
 *
 * ## The brand dies at `JSON.parse` and is NEVER restored, and this is the one
 * ## place the `composite-score.ts` analogy breaks
 *
 * `JSON.stringify` drops symbol keys, so a finding that has crossed a socket
 * carries no brand. `composite-score.ts` answers that with `readAnomalyScore`,
 * a second mint site that re-adds the published contributions and refuses an
 * explanation that does not sum to its own score. **There is no `readFinding`
 * here and there must not be one.** The browser declares its own wire shape
 * (`apps/frontend/src/investigations/investigation-event.ts`, which describes
 * JSON rather than the domain) and reads three fields off it — `stepId`,
 * `claim`, `confidence` — never reconstituting a domain `Finding`. So AC 2's
 * guarantee is a **backend** guarantee, and it is stated plainly here so
 * nobody over-trusts it: nothing in this type system stops a browser drawing a
 * claim whose evidence never arrived. What stops that is the wire carrying the
 * evidence **inline** on the same event (Gate 1's decision) rather than a
 * reference to an `EVIDENCE_ADDED` that may not have been sent.
 *
 * ## What the brand does NOT prove
 *
 * `composite-score.ts`'s own sentence, because a claimed mechanism that is
 * really prose is this repository's most-recorded failure mode. TypeScript
 * cannot prove that a claim **matches** the evidence beside it. The brand is a
 * compile error about **which module minted the value**; that the claim states
 * the figure the evidence was read from is a **test** — each tool's own
 * `toFinding` suite, and the pairwise-distinctness assertion AC 10 asks for —
 * and nothing more. Two halves, and they are not the same half.
 * `finding.test.ts` holds that as a named test rather than a comment.
 */

/**
 * **The seven kinds of claim this pipeline can make, one per step — named for
 * the QUESTION ASKED rather than for the tool that answers it.** (Six until
 * Task 8.6.1 added `INDUSTRY_BREADTH`.)
 *
 * The distinction is not cosmetic and the docblock says so because the map
 * below invites the opposite reading: {@link FINDING_TYPE_FOR_TOOL} is 1:1
 * today and is **not** a permanent property. Epic 10's model-driven
 * orchestration can ask one question with two tools, or one tool twice with
 * different inputs, and the claim's kind is a fact about the question either
 * way.
 *
 * Five of the seven are this product's own shipped words:
 *
 * - `PRICE_MOVE` — the five-minute return and where it sits in its own
 *   history.
 * - `VOLUME_RATE` — a **rate**, `Σvolume / spanMinutes`, which is ADR 0045's
 *   own decision about what that quantity is; never `VOLUME_RATIO`, which
 *   would name the arithmetic rather than the quantity.
 * - `RELATIVE_MOVE` — `PRODUCT_SPEC.md` §15's own value, verbatim, rather
 *   than a synonym for it.
 * - `MARKET_BREADTH` — the counts, over the tracked equities.
 * - `RETURN_CORRELATION` — this product's shipped word for that arithmetic
 *   (the topology edge kind, the `return_correlations` table), never a new
 *   spelling.
 *
 * **`PRICE_OBSERVATION` is the sixth and was settled over `LATEST_PRICE`**
 * (Task 7.3.1). The other five above name a **quantity** with no freshness
 * adjective, and freshness in this product has exactly one home — the status
 * bar's `LIVE`/`STALE`/`DISCONNECTED` cell, which `pnpm invariants` refuses a
 * second of. `LATEST_` would be a claim kind whose name asserts a currency the
 * claim itself does not state and the step cannot guarantee.
 *
 * **`INDUSTRY_BREADTH` is the seventh** (Task 8.6.1); its own naming argument
 * sits beside the member in the array below, where the comparison it has to
 * make is with `MARKET_BREADTH` rather than with anything up here.
 */
export const FINDING_TYPES = [
  "PRICE_OBSERVATION",
  "PRICE_MOVE",
  "VOLUME_RATE",
  "RELATIVE_MOVE",
  "MARKET_BREADTH",
  // **The same counts over a narrower population** (Task 8.6.1) — one GICS
  // industry group's members rather than all 501 equities. One word over
  // `MARKET_BREADTH` deliberately: it is the same quantity asked of a
  // different set, and a name that said anything else (`SECTOR_BREADTH`,
  // `PEER_BREADTH`) would promise either a population this product does not
  // group by or a comparison this tool does not make.
  "INDUSTRY_BREADTH",
  "RETURN_CORRELATION",
] as const;

/** One of {@link FINDING_TYPES}. */
export type FindingType = (typeof FINDING_TYPES)[number];

/**
 * **Which claim kind each tool's step produces** — `satisfies Record<ToolName,
 * FindingType>`, so an **eighth tool is a compile error here** until it
 * declares its own claim kind.
 *
 * Task 7.2.7's own guard going blind at the fifth tool is the precedent this
 * is written against: a check keyed on a count, or a map with an index
 * signature, is green on the tool nobody added it for. A total record over the
 * shared vocabulary is the one shape that cannot be forgotten.
 *
 * It is **not** read to build a claim. Each tool's own `toFinding` names its
 * type at the mint, from its own typed `Output`; this map exists so the
 * totality is checkable and so a reader can see the seven questions in one
 * place.
 */
export const FINDING_TYPE_FOR_TOOL = {
  get_security_snapshot: "PRICE_OBSERVATION",
  calculate_return_percentile: "PRICE_MOVE",
  calculate_volume_ratio: "VOLUME_RATE",
  compare_securities: "RELATIVE_MOVE",
  get_market_breadth: "MARKET_BREADTH",
  get_industry_breadth: "INDUSTRY_BREADTH",
  calculate_rolling_correlation: "RETURN_CORRELATION",
} satisfies Record<ToolName, FindingType>;

/**
 * **How well evidenced a claim is — invariant 5's own four words, all four
 * shipped now.**
 *
 * `CONFIRMED` has **no producer anywhere in this epic** and that is a
 * decision rather than an omission, taken at Story 7.3's Gate 1 and
 * documented here exactly as `INVESTIGATION_STATUSES`' `awaiting_user`
 * already is: it is reserved for a finding corroborated against a
 * **primary source**, which is Epic 9's SEC filings. Shipping the word now
 * keeps the vocabulary whole on the wire and in the type, so the epic that
 * produces one widens no union.
 *
 * The other three are a **stated function of the reading's own counted
 * evidence**, never a per-tool judgement — see each tool's own `toFinding`:
 * `refused` → `UNKNOWN` always; `ok` below the tool's own shipped sufficiency
 * floor → `POSSIBLE`; `ok` above it → `SUPPORTED`. An `inapplicable` outcome
 * produces **no finding at all**, because *the question does not arise* is a
 * different, permanent fact from *not enough evidence* and the two must not
 * collapse onto one word.
 *
 * **Ordered strongest first**, which is the order a surface may rely on.
 */
export const CONFIDENCE_LEVELS = [
  "CONFIRMED",
  "SUPPORTED",
  "POSSIBLE",
  "UNKNOWN",
] as const;

/** One of {@link CONFIDENCE_LEVELS}. */
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

/**
 * **The two kinds of evidence this story can actually produce, and the other
 * six §16 names stay undeclared.**
 *
 * ADR 0029's rule arriving at a vocabulary: a declared member with no producer
 * is a fully-formed record about nothing, and a surface switching on it would
 * have a branch nobody has ever seen render. So the condition for each absent
 * word is named here rather than the word being shipped empty:
 *
 * - `sec_filing` — the first tool that reads EDGAR (Epic 9).
 * - `news_item` — never in V1; news aggregation is out of scope by name.
 * - `price_series` — the first evidence item whose raw-data reference is a
 *   **window** of bars rather than a single read. Today's observations are
 *   one bar or one aggregate.
 * - `peer_comparison` — the first evidence item about a **pair** that is not
 *   already a calculated metric over one. `compare_securities`' excess is a
 *   metric, and the pair it was taken over is in its own `rawData`.
 * - `insider_transaction` / `institutional_holding` — the first filings tool
 *   that reads a Form 4 or a 13F (Epic 9), and each needs the other's
 *   absence to stay meaningful.
 *
 * **`market_observation`** is something we READ — a bar, an aggregate — and
 * carries an `observedAt`. **`calculated_metric`** is something we COMPUTED
 * from reads, and carries a `method`. The two differ in which optional field
 * is present, and that is a property of the producer rather than of this type,
 * because `exactOptionalPropertyTypes` cannot express *present exactly when
 * the kind is this* without splitting the union — which would be a second
 * discriminant for one fact.
 */
export const EVIDENCE_KINDS = [
  "market_observation",
  "calculated_metric",
] as const;

/** One of {@link EVIDENCE_KINDS}. */
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

/**
 * **One item of evidence** — `PRODUCT_SPEC.md` §16's own required fields, as a
 * type rather than as prose.
 *
 * `observedAt` is **absent** rather than `undefined` where there is no
 * observation, which under `exactOptionalPropertyTypes` are different types:
 * ADR 0029's *a claim about data requires data* at the field level, and AC 1's
 * own wording. A refusal's finding has no `Evidence` at all, so the absence
 * here is for the narrower case — a metric computed over stored rows, where
 * the thing we hold is a window rather than an instant.
 */
export interface Evidence {
  /**
   * **Stable identity for this one item** — minted by {@link withStamp} from
   * the finding's own id and the item's position, never supplied by a tool.
   *
   * See {@link EvidenceId} for why it is derived rather than generated.
   */
  readonly evidenceId: EvidenceId;
  readonly kind: EvidenceKind;
  /**
   * **Where it came from** — invariant 6's field, and the feed is named rather
   * than implied. `"alpaca:iex"` for a live observation, `"alpaca:sip"` for a
   * stored one, `"market-overview-pass"` for the one retained aggregate.
   */
  readonly source: string;
  /** **When it was true in the market.** Absent where there is no single
   * instant to name — never `undefined`, and never fabricated. */
  readonly observedAt?: Date;
  /**
   * **When this process recorded the claim** — stamped by the orchestrator at
   * the moment it emits `FINDING_CREATED`, never supplied by a tool and never
   * read inside this package.
   *
   * Story 7.3's Gate 1 rejected `retrievedAt = asOf`, which **lies in
   * replay**: it would claim a past figure was retrieved on the day it
   * happened. What this field means is bounded by the step's own already-
   * published `durationMs` — honest and checkable rather than falsely
   * precise.
   */
  readonly retrievedAt: Date;
  /** The named calculation, where there was one — `"pearsonCorrelation"`.
   * Absent for a plain read. */
  readonly method?: string;
  /** The security this item concerns. **Absent for a group fact** — breadth is
   * a count over the tracked equities and has no subject. */
  readonly security?: Ticker;
  /**
   * **A REFERENCE to the read, never a copy of the figure** — `"current-
   * market-state:NVDA"`, `"return_baselines:NVDA"`.
   *
   * §16 asks for a raw-data reference and this is the whole of it. A copy of
   * the value would be a second home for a figure the claim already states,
   * and the two could disagree with nothing on screen saying which is right.
   */
  readonly rawData: string;
}

/**
 * **What a tool supplies for one evidence item: everything but the stamp.**
 *
 * `retrievedAt` is deliberately not in here. It does not exist when a tool's
 * `run` returns — it is the instant the orchestrator later stamps, at emission
 * — so a tool that could supply one would have to read a clock, which
 * `a-tool-reads-no-clock` forbids and which is the whole reason the mint takes
 * a {@link FindingStamp}.
 *
 * An `Omit` rather than a parallel interface, so a field added to
 * {@link Evidence} is carried here without a second declaration to keep in
 * step — and under `exactOptionalPropertyTypes` the optionality survives the
 * `Omit`, which is what keeps *absent* and *present as `undefined`* different
 * types on the way in as well as out.
 */
export type EvidenceFacts = Omit<Evidence, "retrievedAt" | "evidenceId">;

/** Opaque, server-minted — `InvestigationId`/`StepId`'s own shape. */
export type FindingId = string & { readonly __brand: "FindingId" };

/**
 * **An evidence item's identity** (Task 8.2.1) — a **string-literal brand**,
 * `FindingId`/`StepId`/`InvestigationId`'s own shape and deliberately **not**
 * the real-`Symbol` branded-object convention {@link Finding} itself uses.
 *
 * `CLAUDE.md`'s own stated distinction, applied rather than re-derived: the
 * four real-`Symbol` rules exist to stop a **constructed value** — a figure
 * with an explanation beside it — reaching a reader unchecked. This is an
 * **opaque identifier with no explanation to protect**: it is never computed
 * from a market figure, never compared against anything it must agree with,
 * and is only ever round-tripped through a wire frame and read back as a key.
 * So it is forgeable by assertion, exactly as `InvestigationId` is, and that is
 * accepted in the same words. **No new `pnpm invariants` entry is owed**, for
 * the same reason `FindingId` owes none: there is no mint site a check could
 * anchor on that the brand does not already close.
 *
 * ## Derived from the finding, never generated
 *
 * `` `${findingId}:${index}` `` — no clock, no `randomUUID`, nothing this
 * package is forbidden from reading. Two consequences that are the reason for
 * the shape rather than side effects of it:
 *
 * - **Replay-stable.** A page that reloads and replays `?from=0` re-decodes the
 *   same `FINDING_CREATED` frames; the ids on them are a property of the frame
 *   rather than of the decode, so a reader's selected or pinned item survives.
 *   A generated id would change on every re-emission of the same answer.
 * - **Unique by construction within a finding**, because the index is the
 *   item's position in a tuple the compiler already guarantees is ordered — and
 *   unique across findings, because `findingId` is.
 */
export type EvidenceId = string & { readonly __brand: "EvidenceId" };

/** The one place a {@link FindingId} is minted from a bare string. */
export const toFindingId = (value: string): FindingId => value as FindingId;

/**
 * **What the orchestrator supplies at the mint, and the whole of it.**
 *
 * Three fields, and the absences are as deliberate as the members.
 *
 * **There is no `evidenceId` generator**, which Task 7.3.1's own shaping
 * corrected: nothing in this story addresses an evidence item by id, because
 * `EVIDENCE_ADDED` is not emitted and the items travel inline on their
 * finding. A field with no reader is ADR 0029's own subject, and Epic 8 adds
 * one beside the pinning that needs it.
 *
 * **Amended 2026-12-15 by Task 8.2.1, and the prediction held in its own
 * terms.** There is still no *generator* — {@link EvidenceId} is **derived**
 * from this stamp's own `findingId` and the item's index, so this interface
 * gains no fourth field and nothing here reads a clock or a random source. The
 * reader that licenses it is Story 8.2's evidence ledger: a card addresses one
 * item rather than the finding that carries it, and Stories 8.4 and 8.5 build a
 * focus model and a chart link on the same handle.
 *
 * **`retrievedAt` is the orchestrator's own injected clock** — the one line in
 * this product that legitimately reads the real one
 * (`scripted-agent-provider.ts`'s `now`) — read at the instant
 * `FINDING_CREATED` is appended, which is after the step's `completedAt` is
 * known. That ordering is why the tool contract hands back a **thunk**
 * (`ToolRun.mintFinding`) rather than a finished finding: the stamp does not
 * exist when `run` returns.
 */
export interface FindingStamp {
  readonly findingId: FindingId;
  readonly stepId: StepId;
  readonly retrievedAt: Date;
}

/**
 * **A real symbol rather than a `declare const`, and the difference is
 * load-bearing** — `composite-score.ts`'s own argument, produced there rather
 * than reasoned about.
 *
 * A branded **object** has to be *constructed*, and a `declare`d symbol has no
 * runtime value — so `[brand]: …` would be a `ReferenceError` and the only way
 * to mint would be `as unknown as`, a type assertion that **checks none of the
 * fields beside it**. With a real symbol the mint is an ordinary **checked**
 * object construction — a missing or mistyped field is a compile error naming
 * it — and the brand is still unforgeable outside this module, because the
 * symbol is not exported.
 */
const brand = Symbol("finding");

/** What all three arms carry. Never minted on its own — see the arms. */
interface FindingFacts {
  readonly id: FindingId;
  /**
   * **One clause, past tense, the figure and its denominator stated, no
   * verdict adjective and no terminal stop** — the claim voice Story 7.3's
   * Gate 1 settled, and the investigated ticker is omitted.
   *
   * Bounded by {@link CLAIM_CEILING}, enforced in each producer's own unit
   * tests rather than thrown here — see that constant.
   *
   * **The synthesis arm states no figure at all** and that is a narrower rule
   * rather than this one relaxed — see {@link SynthesisFinding}.
   */
  readonly claim: string;
}

/**
 * **What a finding a STEP produced carries, and the other arm does not**
 * (Task 8.6.3).
 *
 * `stepId` and `type` live here rather than on {@link FindingFacts} because
 * {@link SynthesisFinding} has neither and must not be able to acquire one:
 * the reducer's `updateStep` falls back to *the earliest row still holding
 * room*, so a synthesis carrying a borrowed or minted `stepId` would paint its
 * claim onto an unrelated queued row with nothing on screen saying so, on a
 * collision CI can never produce. The absence is the mechanism.
 */
interface StepFindingFacts extends FindingFacts {
  /**
   * Which step produced it. **The one home for that fact** — the
   * `FINDING_CREATED` envelope deliberately carries no second copy.
   *
   * **Corrected 2026-12-27 (Task 8.6.3):** *the one home* is still exact, and
   * *both arms* is not. This field is required on the two **step-bound** arms
   * and does not exist on {@link SynthesisFinding}, which no step produced.
   * The sentence was true of a two-arm union and was written before a third
   * existed; it is narrowed here rather than deleted, because *one home* is
   * the part later readers rely on.
   */
  readonly stepId: StepId;
  readonly type: FindingType;
  /**
   * **Which OTHER security this claim compared the subject against** (Task
   * 8.5.1) — a typed home for a ticker that until now existed only inside
   * `claim` prose and inside an {@link Evidence.rawData} reference.
   *
   * **Absent, never `undefined`-as-present**, for the four claim kinds that
   * compare nothing — which under `exactOptionalPropertyTypes` are different
   * types, and is the same shape rule {@link Evidence.observedAt} already
   * follows: *no comparator* is a difference in shape rather than a sentinel
   * value a reader has to know to test for.
   *
   * Two producers, both on their own **evidenced** arm, which is where the
   * value exists at all: `compare_securities`' sector benchmark and
   * `calculate_rolling_correlation`'s pair. A **refusal** mints none — those
   * `toFinding` functions see a `ToolOutcome` carrying a word rather than a
   * reading, so there is no comparator in hand to name and inventing one from
   * the input would be a claim about a comparison that was never made.
   *
   * It is **not** a second home for the ticker the claim already prints: the
   * claim is a sentence for a reader and this is the machine-readable half,
   * exactly as {@link UnevidencedFinding.because} is the machine-readable half
   * of a refusal's own claim. Nothing in this package reads it; Story 8.5's
   * comparison chart is the first reader.
   */
  readonly comparedWith?: Ticker;
  /**
   * **Which way this claim's own figure pointed** (Task 8.6.3) — the
   * machine-readable half of a direction that until now existed only inside
   * `claim` prose, exactly as {@link comparedWith} is the machine-readable half
   * of a comparator. That precedent is the whole argument for the shape and is
   * inherited rather than re-made.
   *
   * **`PriceDirection`, never a fourth spelling.** `price-direction.ts`'s own
   * founding note is that the next author writes `percent > 0 ? … : …` and that
   * the second rule is the one that drifts; and its classification is keyed on
   * the **displayed** figure rather than the raw sign, so a claim reading
   * *ran with it* cannot contradict a `0.00%` printed beside it.
   *
   * **Absent, never `undefined`-as-present**, and absent means *this claim has
   * no measured direction* rather than *it did not move* — which is a different
   * fact and is `unchanged`'s. Two producers set it, both on the evidenced arm:
   * `calculate_return_percentile` (the sign of its own five-minute return,
   * through `directionOf`, so a non-finite figure is absent rather than
   * bucketed) and `get_industry_breadth` (whether more of the group's MEASURED
   * members advanced than declined — absent at `measured === 0`, which is CI's
   * permanent state and where a lean would be a claim about a group nobody
   * heard from). A **refusal** sets none and cannot: `createUnevidencedFinding`
   * takes no `direction`, for `comparedWith`'s own stated reason.
   *
   * ## It is deliberately NOT on the wire
   *
   * `toWireFinding` sends no `direction`, because nothing in a browser reads
   * one: its only consumer is the finding synthesiser, in this process, which
   * is what lets the composed claim say *ran with it* rather than naming an
   * operation. A declared wire field with no reader is ADR 0029's own subject.
   * The condition for putting it there is the first surface that draws a
   * direction it cannot already derive from a figure it is drawing.
   */
  readonly direction?: PriceDirection;
}

/**
 * **A claim with the evidence that licenses it.**
 *
 * `evidence` is `[Evidence, ...Evidence[]]`, so this type **cannot be
 * constructed with no evidence** — AC 2 as a compile error. A step that
 * gathered nothing is {@link UnevidencedFinding}, which is a different type
 * with no `evidence` member at all.
 */
export interface EvidencedFinding extends StepFindingFacts {
  readonly evidenced: true;
  readonly confidence: Confidence;
  readonly evidence: readonly [Evidence, ...Evidence[]];
  readonly [brand]: "EvidencedFinding";
}

/**
 * **A refusal's finding: the word it answered with, and no evidence member at
 * all.**
 *
 * Never `evidence: []`. An empty array is a constant and a branch away from
 * the defect the type above exists to forbid, and a surface reading `.length`
 * off one would draw *no evidence gathered* — which is true and useless — for
 * a step that gathered nothing because there was nothing to gather.
 *
 * `confidence` is the **literal** `"UNKNOWN"` rather than {@link Confidence},
 * which is AC 3's rule stated in the type: a refused outcome cannot be minted
 * as anything else.
 */
export interface UnevidencedFinding extends StepFindingFacts {
  readonly evidenced: false;
  readonly confidence: "UNKNOWN";
  /**
   * **The refusal word, verbatim from the tool's own vocabulary** — never a
   * sentence and never a thrown message. The sentence is the `claim` above,
   * built once in `finding-claim.ts`; this is the machine-readable half, so a
   * later surface can treat `too-few-samples` differently from
   * `split-discontinuity` without parsing prose.
   */
  readonly because: ToolRefusal;
  readonly [brand]: "UnevidencedFinding";
}

/**
 * **A claim composed from other claims — the first finding in this product
 * that no tool produced** (Task 8.6.3, Story 8.6's own exit criterion).
 *
 * ## What it is, and the three absences that make it honest
 *
 * **`sourceFindingIds` is a non-empty tuple**, so a synthesis with no sources
 * is **untypeable** rather than merely untested — the branded convention's own
 * rule 2, and the same shape {@link EvidencedFinding.evidence} already uses for
 * the same reason. It is the machine-readable half of *what this claim rests
 * on*, which is what lets a reader reach the two sources by pointer and by
 * keyboard (AC 5) rather than meeting them restated in prose.
 *
 * **No `stepId`** — see {@link StepFindingFacts}. **No `type`**: a
 * {@link FindingType} is *one per step* by {@link FINDING_TYPES}' own first
 * sentence, so a finding no step produced has no step-kind, and minting an
 * eighth member would have put a dead entry in each of the three total records
 * keyed on that vocabulary (`FINDING_SUBJECTS`,
 * `COMPARISON_NO_CHART_REASONS`, `COMPARATOR_STROKES`) — a declared member with
 * no producer, which is ADR 0029's own subject.
 *
 * **No `Evidence` and no new `EVIDENCE_KINDS` member.** A composition has no
 * honest `source` (invariant 6 names a **feed**, and *an investigation* is not
 * one), no honest `observedAt` and no honest `rawData` — §16's remaining
 * undeclared members keep their conditions intact. What licenses this claim is
 * two findings, and those are named by id above rather than copied into an
 * evidence record that would have had to invent three fields to hold them.
 *
 * ## `composed: true` is the discriminant, and it is read with `in`
 *
 * The two step-bound arms are discriminated on `evidenced: true | false`, and
 * widening that boolean to a third value would have made `!finding.evidenced`
 * — shipped at four reading sites including a browser spec — silently answer
 * *this one is evidenced* for a finding carrying no evidence at all. So the
 * third arm declares its own marker instead and every reader narrows with
 * `"composed" in finding` before touching `evidenced`, which is the idiom this
 * wire already uses for `comparedWith`.
 *
 * ## The claim states no figure, which is a NARROWER rule than the claim voice
 *
 * Settled with the Product Owner on 2026-12-27 (AC 3's second correction):
 * `PRODUCT_SPEC.md` §15's own claim line is figure-free and its three figures
 * sit in the evidence list beneath it. Restating the subject's move and the
 * group's counts would put them a **second** time on a screen that already
 * draws them a hundred pixels below, where two copies read at different
 * instants can disagree — ADR 0029's *one fact has one home*. The claim names
 * **what was compared and in which direction**, and nothing more; it is built
 * in `synthesis-claim.ts`, a module with no digit in it and no import of any
 * number formatter, held by `pnpm invariants`'
 * `the-synthesis-claim-states-no-figure`.
 */
export interface SynthesisFinding extends FindingFacts {
  readonly composed: true;
  readonly confidence: Confidence;
  readonly sourceFindingIds: readonly [FindingId, ...FindingId[]];
  readonly [brand]: "SynthesisFinding";
}

/**
 * **A finding a STEP produced** (Task 8.6.3) — the two arms a tool's own
 * `toFinding` can return, and the type every one of them declares.
 *
 * It is the analytical-tool contract's half of
 * `pnpm invariants`' `the-synthesiser-is-not-a-tool`: a tool structurally
 * cannot mint a composed claim, because `ToolRun.mintFinding` answers this type
 * rather than {@link Finding} and {@link SynthesisFinding} is not assignable to
 * it. The seam the orchestrator hands the synthesiser takes the wider
 * {@link Finding} instead, which is also what keeps that producer's own
 * *a synthesis is never composed from a synthesis* guard live rather than dead
 * code.
 */
export type StepFinding = EvidencedFinding | UnevidencedFinding;

/** A claim with its evidence, a claim with the refusal it answered, or a claim
 * composed from other claims. */
export type Finding = StepFinding | SynthesisFinding;

/**
 * **How well evidenced a composed claim is, as a stated TOTAL RECORD over its
 * two sources' own levels — never a judgement** (Task 8.6.3, AC 4).
 *
 * Read it as *first source, then second*. It is symmetric, so the order of the
 * two lookups cannot change the answer, and it is total over
 * {@link Confidence} in both positions, so a fifth level is a compile error
 * naming the missing member rather than an `undefined` reaching a reader's
 * card. `TOOL_REFUSAL_CLAIMS`' own guard, nested once.
 *
 * ## The four reasons it is never stronger than `SUPPORTED`
 *
 * 1. **It is a conjunction.** The claim says two things were compared, so it
 *    is no better evidenced than its weakest conjunct; a composition cannot
 *    manufacture evidence neither source had.
 * 2. **`CONFIRMED` is reserved by name.** §5.3's ladder grades evidence
 *    *quality*, and its one rung above `SUPPORTED` means *corroborated against
 *    a primary source* — Epic 9's filings. A synthesis reads no source at all,
 *    so the `CONFIRMED` rows below collapse to `SUPPORTED` rather than passing
 *    it through.
 * 3. **ADR 0046's governing rule**: a reduced account *"can only understate,
 *    never overstate"*. The composite score's own refusal to renormalise is
 *    the same decision one surface over.
 * 4. **The marks sit on one screen, one keyboard walk apart.** The synthesis
 *    block is first in the `Findings` panel and its sources are rows a few
 *    centimetres below with their own {@link CONFIDENCE_LEVELS} marks, so a
 *    `SUPPORTED` above two `POSSIBLE`s is a visible contradiction rather than
 *    an abstract one.
 *
 * ## Where AC 4's two sentences meet, stated rather than smoothed over
 *
 * AC 4 enumerates three cases *and* states the principle *never stronger than
 * its weakest input*, and the two are not identical at one cell: **one source
 * `SUPPORTED` and the other `UNKNOWN` answers `POSSIBLE`**, which is one rung
 * above the weaker input. The enumeration governs, and the reason it is right
 * is that a refused source is *an absence*, not a contradicting measurement —
 * one real figure beside one absence is some evidence for the comparison, and
 * `UNKNOWN` there would say *we know nothing*, which would be false of the
 * half we do know. The principle holds on the rung it is about: nothing above
 * `SUPPORTED` is reachable, and `SUPPORTED` needs **both** sources at
 * `SUPPORTED` or better.
 *
 * ## The tie-break the acceptance criteria do not mention
 *
 * Two sources refusing for different reasons do not produce two words: the
 * synthesis carries no refusal word at all (it has no `because` — it is not a
 * refusal, it is a weakly-evidenced composition). Where a producer does need
 * to name one of two refusing sources, it names **the earliest refusing step in
 * pipeline order** — the order a reader's eye runs down the checklist and the
 * order Story 8.4 made the keyboard walk.
 *
 * ## Amended 2026-12-28 (Task 8.6.6) — this table is NOT the last word, and
 * ## nothing in it changed
 *
 * Story 8.6's Phase 3 pass found that the composed sentence can be an
 * **absence** while this record correctly grades its pair `POSSIBLE`. The
 * repair is `composedConfidence` in `synthesis-claim.ts`, a fifth clause over
 * the **relation** which answers `UNKNOWN` wherever the comparison was not
 * made. Read the division as: **this record answers *what are these two
 * sources worth together*; that one answers *what is this sentence worth*.**
 * It is deliberately not expressible here — `unmeasured` is a fact about a
 * missing `direction`, and two `SUPPORTED` sources can reach it.
 */
export const SYNTHESIS_CONFIDENCE = {
  CONFIRMED: {
    CONFIRMED: "SUPPORTED",
    SUPPORTED: "SUPPORTED",
    POSSIBLE: "POSSIBLE",
    UNKNOWN: "POSSIBLE",
  },
  SUPPORTED: {
    CONFIRMED: "SUPPORTED",
    SUPPORTED: "SUPPORTED",
    POSSIBLE: "POSSIBLE",
    UNKNOWN: "POSSIBLE",
  },
  POSSIBLE: {
    CONFIRMED: "POSSIBLE",
    SUPPORTED: "POSSIBLE",
    POSSIBLE: "POSSIBLE",
    UNKNOWN: "POSSIBLE",
  },
  UNKNOWN: {
    CONFIRMED: "POSSIBLE",
    SUPPORTED: "POSSIBLE",
    POSSIBLE: "POSSIBLE",
    UNKNOWN: "UNKNOWN",
  },
} satisfies Record<Confidence, Record<Confidence, Confidence>>;

/**
 * **The composed level for one pair of sources** — a lookup, never a branch,
 * so there is nothing here to get wrong that {@link SYNTHESIS_CONFIDENCE}'s own
 * totality does not already catch.
 */
export const synthesisConfidence = (
  first: Confidence,
  second: Confidence,
): Confidence => SYNTHESIS_CONFIDENCE[first][second];

/**
 * **How long a claim may be: 104 characters** (72 until 2026-12-27 — see the
 * amendment at the foot of this block, which carries the new figure and the
 * measurement behind it. Everything above that amendment is the 2026-11-23
 * record and is left standing rather than rewritten).
 *
 * ## Why a ceiling at all
 *
 * AC 6: the claim is a second line inside a checklist row, drawn at every
 * width down to 390 with **no truncation and no narrow-width hiding** — so the
 * bound has to be fixed at the mint rather than enforced by CSS, which is the
 * composite ledger's own ≤24-character absence reason one surface over.
 *
 * ## Where 72 comes from, and the part that is NOT measured
 *
 * It is the **longest claim the seven shipped `toFinding` functions can
 * produce**, rounded up to the next multiple of eight — `MARKET_BREADTH`'s
 * session grammar at a four-digit population (`1,048 up, 1,048 down, 1,048
 * flat of 3,144 measured on 2026-09-11` is longer than the universe can reach;
 * at this product's own 501 equities it is 51). The seventh producer moved
 * nothing here: `INDUSTRY_BREADTH` (Task 8.6.1) spends the **same**
 * `breadthClaim` over a strictly smaller population. Each tool's own suite asserts
 * its claims against this constant, on every arm it can reach, which is what
 * makes the bound a measurement of the producers rather than a guess.
 *
 * **It is NOT the probe measurement AC 6 asks for, and that is recorded rather
 * than quietly substituted.** That criterion wants the ceiling taken from
 * `pnpm probe` against a **zero-bar store** at all four widths — refusal
 * claims are the longest sentences this product draws, so the empty store is
 * the worst case rather than an edge case — and the surface that can be probed
 * is Task 7.3.2's real two-line grid rather than this task's deliberately
 * unstyled `<p>`. Task 7.3.1's record and `docs/GAPS.md` carry it as owed.
 *
 * **Reversal trigger, a condition:** the first probe of a drawn claim at 390
 * that wraps to a third line, or the first claim a tool wants to mint that
 * this constant refuses — at which point the figure comes from that
 * measurement rather than from the producers.
 *
 * ## Amended 2026-12-27 (Task 8.6.2) — the trigger FIRED, and the probe above
 * ## was finally taken. 72 → 104.
 *
 * The second half of the trigger fired exactly as worded: `get_industry_breadth`
 * wants to name the group it counted over, and **every** grammar that does
 * breaches 72, because the curated industry labels run to 46 characters
 * (`Pharmaceuticals, Biotechnology & Life Sciences`) where a sector's run to 22.
 *
 * **The longest producible claim is 104 characters**, enumerated by computation
 * in `tool-industry-breadth.test.ts` over the real curated file — all 25 labels
 * × both bases × every reachable partition of every reachable `measured` —
 * rather than estimated. 104 is **itself** the next multiple of eight — the
 * rounding rule the original figure already used lands exactly on the
 * measurement here, so this ceiling is the longest producible claim and not a
 * character more.
 *
 * **The enumeration was worth running, because the hand arithmetic beside it
 * said 105 and was wrong.** A worst case built from the longest label and the
 * largest group describes a claim this product cannot produce: the 46-character
 * `Pharmaceuticals, Biotechnology & Life Sciences` holds **23** members, while
 * the 57-member group is `Capital Goods` at **13** characters. The two maxima
 * are in different rows of the curated file and never meet, and the long
 * label binds: three two-digit counts cannot sum to 23, so its figures reach
 * only 2+2+1+2 digits rather than 2+2+2+2.
 *
 * **And the probe the paragraph above records as owed is now taken, so this
 * constant is for the first time a measurement of a DRAWN LINE rather than of
 * the producers alone.** `pnpm probe --story …--claims-at-the-ceiling`, at 390
 * (the binding width — at 768 and above every one of these claims is a single
 * line), reading each row's resolved grid tracks in a 280px claim column:
 *
 * ```
 * 105 chars   rows 18 35   two lines
 * 112 chars   rows 18 35   two lines
 * 114 chars   rows 18 36   two lines
 * 116 chars   rows 18 36   two lines
 * 117 chars   rows 18 52   THREE lines
 * 120 chars   rows 18 52   THREE lines
 * ```
 *
 * So the drawn budget at 390 is **116 characters in two lines**, this ceiling
 * sits twelve inside it, and so does the longest claim the mint can actually
 * emit, the two being the same number. The seven rows are **65–66 px** with a 105-character
 * claim on every one of them, unchanged from the figure they were before this
 * task — naming the industry costs **no height at all**, at any of the four
 * widths. A character count is a **proxy for a pixel budget** and the figures
 * above were taken against real prose; a claim of unusually wide glyphs could
 * break one character earlier, which is part of why the ceiling sits twelve
 * short of the boundary rather than at it.
 *
 * **Two things that measurement refuted, both worth more than the number.**
 * The prediction it was taken against — *72 characters drew two lines, so ~36
 * characters a line, so a 103-character claim is three lines* — was wrong by
 * roughly a factor of three, because the confidence mark is drawn **inline at
 * the head of the first line**: a 72-character claim was never filling two
 * lines, it was ~30 on a mark-shortened first line and the rest on a full-width
 * second. And the earlier attempt at this probe reported byte-identical output
 * at a raised ceiling and diagnosed a **stale build of this package**; the
 * build was stale on the first try (plain `tsc -b` would not re-emit under a
 * running `tsc -b --watch`; `--force` did) but that was **not** the cause. The
 * cause is that `atTheCeiling`'s `·c·c·c…` padding is **one unbreakable token**
 * with no wrap opportunity in it, so it overflows the column instead of adding
 * a line and the row height cannot move however long it gets. That story's own
 * padding is amended in the same change, and the figures above were taken
 * against real prose rather than against it.
 *
 * **What this costs, stated rather than passed over:** each tool's suite bounds
 * its claims with `toBeLessThanOrEqual(CLAIM_CEILING)`, so moving the constant
 * **loosens that bound for all seven producers at once** — six of which did not
 * need it and whose longest claim remains 66. The compensation is a new
 * assertion beside the enumeration: the longest producible claim must also be
 * **greater than `CLAIM_CEILING - 8`**, which fails the build if this constant
 * is ever raised further than a real producer needs, and keeps it a measurement
 * rather than a headroom allowance.
 */
export const CLAIM_CEILING = 104;

/**
 * **The first of exactly three mint sites** (two until 2026-12-27, when
 * {@link createSynthesisFinding} joined them).
 *
 * `scoreAnomaly`'s shape: one argument carrying the facts, one carrying the
 * stamp, and the brand written as a key so the construction is **checked** by
 * the compiler rather than asserted past it.
 *
 * The evidence tuple's non-emptiness is the caller's to satisfy and the
 * compiler's to enforce — this function cannot widen it, which is the point.
 * `retrievedAt` is written onto every item from the one stamp, so a finding's
 * items cannot disagree about when this process recorded the claim.
 *
 * **Nothing here validates that the claim matches the evidence**, and the
 * module header says why in full: the brand is a compile error about which
 * module minted the value, and the match is a test.
 *
 * **`comparedWith` is optional here and absent unless supplied** (Task 8.5.1),
 * which is {@link withStamp}'s own two-branch idiom one level up rather than a
 * spread of a possibly-`undefined` value: under `exactOptionalPropertyTypes`
 * *absent* and *present as `undefined`* are different types, and the whole
 * point of the field is the first one.
 */
export function createEvidencedFinding(
  facts: {
    readonly type: FindingType;
    readonly claim: string;
    readonly confidence: Confidence;
    readonly comparedWith?: Ticker;
    readonly direction?: PriceDirection;
    readonly evidence: readonly [EvidenceFacts, ...EvidenceFacts[]];
  },
  stamp: FindingStamp,
): EvidencedFinding {
  const [head, ...rest] = facts.evidence;

  return {
    evidenced: true,
    id: stamp.findingId,
    stepId: stamp.stepId,
    type: facts.type,
    ...(facts.comparedWith === undefined
      ? {}
      : { comparedWith: facts.comparedWith }),
    // Two branches rather than a spread of a possibly-`undefined` value, for
    // the field's own stated reason: *absent* and *present as `undefined`* are
    // different types here, and the whole point of the field is the first one.
    ...(facts.direction === undefined ? {} : { direction: facts.direction }),
    claim: facts.claim,
    confidence: facts.confidence,
    // The index is the item's own position in the tuple, head first — which is
    // why `rest`'s callback adds one rather than using its own index: the
    // destructuring above took the head out, and an off-by-one here would mint
    // two items with the same id and nothing on screen would say so.
    evidence: [
      withStamp(head, stamp, 0),
      ...rest.map((item, index) => withStamp(item, stamp, index + 1)),
    ],
    // **The mint.** `brand` is in scope only in this module, so this is a
    // checked object construction rather than a type assertion — every field
    // is validated by the compiler, which a cast would have skipped.
    [brand]: "EvidencedFinding",
  };
}

/**
 * **The second of three mint sites** — a refusal's finding.
 *
 * ~~The second and LAST~~, which it was from 2026-11-23 until 2026-12-27.
 * **Corrected in the same change that added the third** (Task 8.6.3), and the
 * correction is worth a line because the first attempt at that change left
 * this sentence and the two above it saying *two* while
 * {@link createSynthesisFinding} forty lines below said *third and last* — the
 * exact defect that task was commissioned to close, landing inside it. Nothing
 * mechanical reads prose; `two-mint-sites-for-a-finding` counts the mints and
 * names them, and a reader has to keep the words in step by hand.
 *
 * It takes no `confidence`, because there is only one it could be: AC 3's rule
 * lives in {@link UnevidencedFinding}'s own literal type, and a parameter here
 * would be a second place to decide a thing that is not a decision.
 *
 * It takes no evidence either, and cannot: the type has no member for it. A
 * refusal's claim **names the read that refused and carries nothing it did not
 * actually read** (AC 9) — no fabricated `observedAt`, no invented figure, no
 * `rawData` reference to something nobody looked at.
 *
 * **It takes no `comparedWith` and no `direction` either, and that is the same
 * rule rather than an omission** (Task 8.5.1; `direction` 2026-12-27). Both producers reach this function holding a
 * {@link ToolRefusal} and no reading, so there is no comparator in hand: the
 * comparison was refused before a benchmark or a pair was ever differenced.
 * Naming one from the tool's own input would be a fully-formed statement about
 * a comparison nobody made, which is the shape the rule above forbids. The
 * consequence is deliberate and is the chart's to state: a refused comparison
 * finding carries no comparator, so the surface draws the refusal rather than
 * a pair of lines with nothing behind one of them.
 */
export function createUnevidencedFinding(
  facts: {
    readonly type: FindingType;
    readonly claim: string;
    readonly because: ToolRefusal;
  },
  stamp: FindingStamp,
): UnevidencedFinding {
  return {
    evidenced: false,
    id: stamp.findingId,
    stepId: stamp.stepId,
    type: facts.type,
    claim: facts.claim,
    confidence: "UNKNOWN",
    because: facts.because,
    [brand]: "UnevidencedFinding",
  };
}

/**
 * **The third and last mint site** (Task 8.6.3) — a claim composed from claims.
 *
 * ## It takes a NARROWED stamp, and what that buys is stated precisely
 *
 * `Pick<FindingStamp, "findingId">`. A `stepId` **spelled in the stamp literal
 * at the call site** is an excess-property error, which is the one defect
 * Story 8.6's Gate 1 named — a synthesis carrying a borrowed or minted step id
 * *so it has somewhere to land* — written the obvious way.
 *
 * **It is not a wall, and the test beside it says so rather than implying
 * one.** A whole `FindingStamp` held in a variable is structurally assignable
 * to this parameter, because the excess-property check fires only on a fresh
 * literal. What the narrowing really buys is that **this function's own body
 * cannot read a `stepId`**, so it cannot write one onto the finding whatever a
 * caller passes — and `pnpm invariants`'
 * `a-finding-names-a-step-that-was-started` keeps the narrowing in place and
 * closes the remaining route with a second clause (one `StepId` mint in the
 * whole shipped backend, assigned to a `Step`'s own `id`).
 *
 * `retrievedAt` is excluded for a different reason: it exists to stamp
 * evidence items, this arm has none, and a field nothing reads is ADR 0029's
 * own subject.
 *
 * ## It takes no `type` and no `because`
 *
 * See {@link SynthesisFinding} for both. There is no `confidence` default
 * either — it is a required argument, because the one honest value is
 * {@link synthesisConfidence} over the two sources' own levels and a default
 * here would be a second place to decide a thing that is not a decision.
 *
 * **Nothing here validates that the claim matches its sources**, exactly as
 * neither mint above validates a claim against its evidence: the brand is a
 * compile error about which module minted the value, and the match is a test.
 */
export function createSynthesisFinding(
  facts: {
    readonly claim: string;
    readonly confidence: Confidence;
    readonly sourceFindingIds: readonly [FindingId, ...FindingId[]];
  },
  stamp: Pick<FindingStamp, "findingId">,
): SynthesisFinding {
  return {
    composed: true,
    id: stamp.findingId,
    claim: facts.claim,
    confidence: facts.confidence,
    sourceFindingIds: facts.sourceFindingIds,
    // **The mint.** A checked object construction rather than a type
    // assertion — see `createEvidencedFinding`'s own note.
    [brand]: "SynthesisFinding",
  };
}

/** One item with the orchestrator's instant and its own derived id written onto
 * it. Two branches rather than a spread of a possibly-`undefined` value,
 * because `exactOptionalPropertyTypes` makes *absent* and *present as
 * `undefined`* different types and the whole point of `observedAt?` is the
 * first one.
 *
 * It takes the whole {@link FindingStamp} rather than only `retrievedAt`
 * (Task 8.2.1) because the id is derived from `findingId`; `index` is the
 * item's position and the caller owns it, since only the caller can see the
 * tuple. */
function withStamp(
  facts: EvidenceFacts,
  stamp: FindingStamp,
  index: number,
): Evidence {
  return {
    evidenceId: `${stamp.findingId}:${String(index)}` as EvidenceId,
    kind: facts.kind,
    source: facts.source,
    ...(facts.observedAt === undefined ? {} : { observedAt: facts.observedAt }),
    retrievedAt: stamp.retrievedAt,
    ...(facts.method === undefined ? {} : { method: facts.method }),
    ...(facts.security === undefined ? {} : { security: facts.security }),
    rawData: facts.rawData,
  };
}

/**
 * **One evidence item as it crosses the wire** — field by field, never a
 * spread.
 *
 * An absent optional stays absent rather than becoming a `null`, which is ADR
 * 0029 at the field level: a `null` `observedAt` is a fully-formed answer to a
 * question nobody could answer.
 */
function evidenceToWire(item: Evidence): Readonly<Record<string, JsonValue>> {
  return {
    evidenceId: item.evidenceId,
    kind: item.kind,
    source: item.source,
    ...(item.observedAt === undefined
      ? {}
      : { observedAt: asInstant(item.observedAt) }),
    retrievedAt: asInstant(item.retrievedAt),
    ...(item.method === undefined ? {} : { method: item.method }),
    ...(item.security === undefined ? {} : { security: item.security }),
    rawData: item.rawData,
  };
}

/**
 * **The finding as it crosses the wire — a HAND-WRITTEN, field-by-field
 * mapper, and neither of the two obvious alternatives.**
 *
 * **Not a named `WireFinding` interface.** `WireFields<T>` constrains its
 * subject to something with an index signature; an interface has none, so the
 * map would not typecheck against it and the next reader's repair is a cast.
 *
 * **And emphatically not `WireFields<Finding>`.** That is a mapped type over
 * `keyof` a **union**, which is its members' *intersection* — so
 * `evidence`/`because` would pass through unexamined, which is the leak this
 * idiom exists to close (`toWireStep`'s own five-map argument). Worse, the
 * brand's symbol key is part of `keyof EvidencedFinding`: the map would
 * **require** an entry for it, the entry would typecheck, and `toWire`'s
 * `Object.keys` walk would **never read it** — so nothing would be wrong on
 * the type and the finding would silently never encode at all. That is
 * `composite-score.ts`'s `toWireAnomalyScore` finding, met one type over.
 *
 * `evidenced` travels as the discriminant so a browser that decodes only part
 * of this shape can still tell the two arms apart without inferring it from
 * which field is present.
 *
 * **A third branch since 2026-12-27 (Task 8.6.3), and `composed` rather than a
 * third value of `evidenced` for one reason, which is enough on its own.**
 * `!finding.evidenced` is read at four shipped sites, one of them a browser
 * spec, and every one of them means *refused*; a third truthy value would have
 * had all four answer *this one is evidenced* for a finding carrying no
 * evidence at all.
 *
 * **A deploy-window argument stood here for one commit and is STRUCK** (Task
 * 8.6.3's own review). It said an older bundle meets this frame and answers
 * `unreadable` from the missing `evidenced` key, and that an `evidenced: false`
 * alternative would have had such a bundle draw a composed claim as a refusal.
 * Both halves are false: that decoder refuses on `!isNonEmptyString(stepId)`
 * twenty-five lines before it reads `evidenced` at all, so the drop comes from
 * the absent `stepId`; and the refusal path it imagined needs a `because` this
 * design forbids minting. The window is real and is the one
 * `every-serialised-event-type-has-a-decoder-case` already describes; it is not
 * an argument for this discriminant.
 */
export function toWireFinding(
  finding: Finding,
): Readonly<Record<string, JsonValue>> {
  // **Narrowed with `in` rather than on a discriminant property**, because
  // `evidenced` does not exist on this arm at all — see
  // {@link SynthesisFinding}. First, so the two reads below stay exactly the
  // code they were.
  if ("composed" in finding) {
    return {
      composed: true,
      id: finding.id,
      claim: finding.claim,
      confidence: finding.confidence,
      // A plain array on the wire; the non-emptiness is a property of the
      // domain tuple here and is enforced **on the read** in the browser, which
      // is `evidence`'s own shipped arrangement one field over.
      sourceFindingIds: [...finding.sourceFindingIds],
    };
  }

  if (!finding.evidenced) {
    return {
      evidenced: false,
      id: finding.id,
      stepId: finding.stepId,
      type: finding.type,
      // Carried on BOTH arms rather than only the one with a producer (Task
      // 8.5.1), for `evidenced`'s own reason: this mapper describes the type,
      // and an arm that silently could not express a field is where the next
      // producer's value goes missing with nothing on the wire saying so.
      // `createUnevidencedFinding` mints none today, so the key is simply
      // absent — never `null`, which would be a fully-formed answer about a
      // comparison nobody made.
      ...(finding.comparedWith === undefined
        ? {}
        : { comparedWith: finding.comparedWith }),
      claim: finding.claim,
      confidence: finding.confidence,
      because: finding.because,
    };
  }

  return {
    evidenced: true,
    id: finding.id,
    stepId: finding.stepId,
    type: finding.type,
    ...(finding.comparedWith === undefined
      ? {}
      : { comparedWith: finding.comparedWith }),
    claim: finding.claim,
    confidence: finding.confidence,
    evidence: finding.evidence.map(evidenceToWire),
  };
}
