// `get_industry_breadth` — the industry-breadth step (Task 8.6.1), and the
// seventh tool this product has.
//
// ## It READS rather than computes, exactly as its sibling does
//
// `tool-market-breadth.ts`'s own header argues the whole of this and it is
// inherited rather than restated: `one-producer-of-the-overview-aggregate`
// permits exactly one call site of `buildMarketOverview`, so this tool reads
// the latest pass that producer computed and asks it for a tally. **Zero
// `market_bars` reads, no second join, no second `asOf`, no second
// eligibility predicate, no migration.** The figure it reports is a subset of
// the figure the market-breadth row above it reports, because both are
// computed from one `EligibleMoves` on one frame.
//
// ## Why this tool's `Input` DOES carry a ticker, where `get_market_breadth`'s
// ## does not
//
// Because the subject **scopes the population**: the question is *how broad is
// the move inside this security's own industry group*, and nothing but the
// subject can answer which group that is. The guarantee Story 7.2's AC 5 holds
// by an absent input is held here by the absent **output** instead —
// {@link IndustryBreadthReading} declares no symbol, no score, no rank and no
// band, held as a `@ts-expect-error` in this file's own suite the way
// `tool-market-breadth.test.ts` holds its own. The subject scopes the count
// and is never graded by it.
//
// ## The population is an INDUSTRY GROUP, never a sector
//
// Story 8.6's Gate 1, counted rather than assumed: this product has eleven
// sectors (smallest 21 members, `NVDA`'s `technology` at 73) and twenty-five
// GICS industry groups (`NVDA`'s `Semiconductors & Semiconductor Equipment` at
// 20). `PRODUCT_SPEC.md` §11's semiconductor claim is reachable only at the
// industry grain; a sector-scoped tool would ship *"concentrated within
// technology"*.
//
// ## The three answers, and the word that is new
//
//  - `not-tracked` — the subject is outside the curated universe (`PSKY`,
//    `WBD`), answered through the one home every tool shares.
//  - `no-industry` — **inapplicable**, not a refusal: the subject carries no
//    industry group at all, which no backfill will ever change. **15 of 516**,
//    and eleven of them are sector SPDRs that carry a sector WITH a null
//    industry — which is why `no-sector` is the wrong word and a new one was
//    minted. Keyed on the membership lookup answering `undefined`, never on a
//    ticker list: a list would send `XLK` down the counting path over a group
//    of zero.
//  - `no-aggregate-yet` — no overview aggregate has been computed in this
//    process yet. `get_market_breadth`'s own word, for its own reason, and
//    deliberately not `nothing-observed`: *we have an aggregate and it counted
//    nothing* is an `ok` with three zeroes over a stated denominator, which is
//    the answer every gated machine meets for ever.
//
// **No thinness refusal ships here, and since 2026-12-27 that is settled
// rather than deferred.** Task 8.6.2's own Gate struck it on a measurement:
// breadth is a **complete count of a group, not a sample estimate**, so no
// standard error grows as the group shrinks and there is nothing to derive a
// floor from. `1 up, 1 down, 0 flat of 2 measured` is exactly as true as the
// same sentence over two hundred, and the denominator is stated — which is
// precisely why §9's own amendment ships counts rather than percentages. The
// taxonomy is therefore complete at the three arms above.
//
// ## What every machine sees, and what none does
//
// On CI (zero bars, no provider) and on an unbackfilled developer store this
// step answers `ok` with `Semiconductors & Semiconductor Equipment — 0 up, 0
// down, 0 flat of 20 measured` — an honest
// count over an honest denominator. What no gated machine will ever see is a
// NON-ZERO count: that needs stored bars and a live feed, so only the
// deployment in session can draw one.

import {
  FINDING_TYPE_FOR_TOOL,
  createEvidencedFinding,
  createUnevidencedFinding,
  industryBreadthClaim,
  refusalClaim,
} from "@marketpulse/shared";

import { untrackedRefusal } from "./tool-universe.js";
import { trackedSymbols } from "./universe.js";

import type { AnalyticalTool } from "./analytical-tool.js";
import type { OverviewPass } from "./market-overview.js";
import type { IndustryMembership } from "./universe.js";
import type {
  StepFinding,
  FindingStamp,
  JsonValue,
  PriceDirection,
  Ticker,
  ToolOutcome,
  WireMarketBreadth,
} from "@marketpulse/shared";

/**
 * The mint-site brand — `tool-market-breadth.ts`'s pattern and its reason: the
 * symbol is declared and never exported, so the only way to produce one of
 * these is through {@link createIndustryBreadthTool}'s own `run`, which can
 * only build one from a pass the single producer computed.
 */
const brand = Symbol("industry-breadth-reading");

/**
 * **A group fact about one industry group, and nothing about any one security
 * in it.**
 *
 * `counts` is `WireMarketBreadth` **verbatim**, for the reason
 * {@link MarketBreadthReading} gives: it is the type `/`'s own region already
 * draws, so the two surfaces cannot disagree about what the figure means, and
 * it carries **no symbol and no score**, so this reading structurally cannot
 * grade the investigated security.
 *
 * `industry` is the **population's own curated name**, which is the one field
 * this reading has that its sibling does not — and it is a group's name rather
 * than a security's, so it grades nothing either.
 */
export interface IndustryBreadthReading {
  readonly industry: string;
  readonly counts: WireMarketBreadth;
  /**
   * **When the aggregate these counts came from was true** — the frame's own
   * `observedAt`, absent where it contains no observation (ADR 0038's
   * decision 3: say nothing rather than say now). Never `computedAt`, which
   * advances whenever somebody opens a tab.
   */
  readonly observedAt?: string;
  readonly [brand]: true;
}

/** The subject, which scopes the population — see this module's header. */
export interface IndustryBreadthInput {
  readonly symbol: Ticker;
}

/**
 * Builds the industry-breadth tool over one read of the retained pass and the
 * curated membership map.
 *
 * A **function** rather than the holder, for `createMarketBreadthTool`'s
 * reason: a tool may read what the producer computed and may never write it
 * (`one-writer-of-the-latest-overview-pass`), and a parameter that cannot
 * write is the cheapest way to say so. The membership lookup arrives the same
 * way so a test runs it against a furnished two-group universe.
 */
export function createIndustryBreadthTool(
  latestOverviewPass: () => OverviewPass | undefined,
  membershipOf: (symbol: string) => IndustryMembership | undefined,
  universe: ReadonlySet<string> = trackedSymbols(),
): AnalyticalTool<IndustryBreadthInput, IndustryBreadthReading> {
  return {
    name: "get_industry_breadth",
    // The checklist's own sentence for this step — never the tool's
    // identifier, which is a separate field for a separate reader. The verb
    // need not match the `get_` prefix: `get_market_breadth` already draws
    // `Calculate market breadth`.
    description: "Calculate industry breadth",
    // Never `async`: two map reads and a filtered tally, with nothing to
    // await. `asOf` is deliberately unread — the instant this answer is about
    // travels **on the pass**, as `observedAt`, and reading the context's
    // clock here would date a retained aggregate by when it was asked for.
    run({ symbol }): Promise<ToolOutcome<IndustryBreadthReading>> {
      // **The membership question first**, through the one home every tool in
      // this pipeline shares.
      const untracked = untrackedRefusal(symbol, universe);
      if (untracked !== undefined) return Promise.resolve(untracked);

      // **The question does not arise**, keyed on the null the curated file
      // carries rather than on a kind or a ticker list — see this module's
      // header for why `no-sector` would be a contradiction here.
      const membership = membershipOf(symbol);
      if (membership === undefined) {
        return Promise.resolve({
          kind: "inapplicable",
          because: "no-industry",
        });
      }

      // **The honest absence, and it is a state rather than a failure** —
      // `undefined` is a process that has computed no aggregate. Refusing
      // here rather than computing one is the decision.
      const pass = latestOverviewPass();
      if (pass === undefined) {
        return Promise.resolve({ kind: "refused", reason: "no-aggregate-yet" });
      }

      return Promise.resolve({
        kind: "ok",
        value: {
          industry: membership.industry,
          // **The pass's own tally**, memoised on the industry's name for the
          // pass's lifetime, so two reads of one group in one pass cannot
          // disagree. No `pass.frame.breadth` guard beside it: that field is
          // the market-wide section and this count does not read it.
          counts: pass.industryBreadthOf(
            membership.industry,
            membership.members,
          ),
          // Two branches rather than one spread of a possibly-`undefined`
          // value: `exactOptionalPropertyTypes` is on, and *absent* is what an
          // aggregate containing no observation means.
          ...(pass.frame.observedAt === undefined
            ? {}
            : { observedAt: pass.frame.observedAt }),
          [brand]: true,
        },
      });
    },
  };
}

/**
 * The wire projection for a `TOOL_CALL_COMPLETED` event's `outcome.value` —
 * named fields rather than a spread, for `toWireSecuritySnapshot`'s reason: a
 * field added to {@link IndustryBreadthReading} without being added here is
 * never read, so it cannot reach the wire unexamined.
 *
 * The counts are spread from `WireMarketBreadth`, which is already a wire type
 * with its own encoder and its own cross-field checks —
 * `toWireMarketBreadthReading`'s own exception, inherited.
 */
export function toWireIndustryBreadthReading(
  reading: IndustryBreadthReading,
): Readonly<Record<string, JsonValue>> {
  return {
    industry: reading.industry,
    ...reading.counts,
    ...(reading.observedAt === undefined
      ? {}
      : { observedAt: reading.observedAt }),
  };
}

/** This step's claim kind, read from the one home rather than spelled. */
const TYPE = FINDING_TYPE_FOR_TOOL.get_industry_breadth;

/**
 * **How many members must have been heard from before a LEAN is inferred at
 * all: three** (Task 8.6.6, from Story 8.6's Phase 3 pass).
 *
 * ## The two facts that combine badly, neither of them recorded until now
 *
 * **The subject is counted inside its own group.** `industryMemberships`
 * (`universe.ts`) puts every member of the curated group in the set the count
 * is taken over, the investigated security included — one of twenty for `NVDA`.
 * And **`Real Estate Management & Development` is two members**, `{CBRE,
 * CSGP}`. So at `/securities/CBRE`, with `CBRE` the only member heard from
 * inside the observation window, the group's lean **is** `CBRE`'s own sign, and
 * the composed claim would compare a security with itself across two time
 * spans while naming a group.
 *
 * ## Why three rather than two
 *
 * **Two is the minimum that can *disagree*; three is the minimum at which the
 * subject's own vote is not decisive.** At `measured === 2` the only reachable
 * answers are *with* (the other member agrees) and *neither* (they tie) —
 * `against` is **structurally unreachable**, so the sentence would be drawn
 * from a comparison that could never have come out the other way. At three the
 * other two members can outvote the subject and every one of the four forms is
 * reachable. The floor is therefore derived from *which claims the arithmetic
 * can produce*, not chosen from a sample-size argument.
 *
 * ## What it does NOT do, which is what keeps AC 2's strike intact
 *
 * **It refuses an inference, never a figure.** The counts and the denominator
 * are a **census** and are published unchanged at every `measured` — AC 2's own
 * strike established that there is nothing to derive a membership floor from,
 * because breadth is a complete count rather than a sample estimate, and `1 up,
 * 1 down, 0 flat of 2 measured` is exactly as true as the same sentence over
 * two hundred. That strike is about the **count**; this is a conceptual floor
 * on the **lean**, which is a different quantity with a different reader: the
 * synthesiser, and nothing else.
 *
 * Below the floor the finding carries no `direction`, the relation is
 * `unmeasured`, and the composed claim degrades to its honest fourth form.
 */
const LEAN_MINIMUM_MEASURED = 3;

/**
 * **Which way the group's measured members leaned, or nothing at all** (Task
 * 8.6.3).
 *
 * `PriceDirection`, never a fourth spelling — `price-direction.ts`'s own
 * founding note is that the next author writes `percent > 0 ? … : …` and that
 * the second rule is the one that drifts. This is that vocabulary one level up:
 * each member's own bucket was already decided by `directionOf` inside the
 * eligibility pass, and this is the sign of how many fell either side.
 *
 * **No rounding and no threshold on the SIGN** — these are exact integer
 * counts, so a tie is an exact tie. There is a floor on *how many members were
 * heard from before a lean is inferred at all*, which is a different thing:
 * {@link LEAN_MINIMUM_MEASURED}, and `undefined` below it. See that constant
 * and the call site.
 */
function industryLean(counts: WireMarketBreadth): PriceDirection | undefined {
  if (counts.measured < LEAN_MINIMUM_MEASURED) return undefined;
  if (counts.advancing > counts.declining) return "positive";
  if (counts.advancing < counts.declining) return "negative";
  return "unchanged";
}

/**
 * **This step's claim** — `Semiconductors & Semiconductor Equipment — 12 up, 6
 * down, 2 flat of 20 measured in the last 5 min`, in `industryBreadthClaim`'s
 * grammar (Task 8.6.2).
 *
 * ## It names the group, which is the whole of what 8.6.2 changed here
 *
 * Task 8.6.1 shipped this row drawing `breadthClaim` unlabelled, deliberately,
 * with the wording left to 8.6.2 — so on a store whose counts are all zero,
 * which is CI's and every fresh laptop's permanent state, this row and the
 * market-breadth row two above it were **byte-identical**. They no longer can
 * be in any state: the population is named, and `industryBreadthClaim`
 * delegates its figures to `breadthClaim` so the two rows still read as
 * siblings rather than as two grammars for one quantity.
 *
 * The claim is **104 characters at its longest**, enumerated over the real
 * curated file in this module's own suite rather than estimated, against a
 * `CLAIM_CEILING` this task moved to 104 on a probe of the drawn line.
 *
 * **Both figures corrected 2026-12-27 by Task 8.6.3, the same day they were
 * written**, and they were wrong in opposite directions: this file's own suite
 * asserts `longest.length === 104` (the enumeration refuted the hand
 * arithmetic's 105), and the ceiling shipped at **104** rather than the 112 a
 * draft of the probe had proposed. Neither is a measurement that moved — both
 * were stale quotations of a superseded draft.
 *
 * ## Confidence: `POSSIBLE` at `measured === 0`
 *
 * `get_market_breadth`'s own derived floor, inherited rather than re-decided:
 * a count over nothing is three zeroes and a true measurement, which is why it
 * is `ok` rather than a refusal, and it licenses no claim about how broad the
 * group's move was. It is also every gated machine's permanent state.
 *
 * The instant is the aggregate's, parsed from an argument rather than read
 * from a clock — `a-tool-reads-no-clock` forbids `Date.now()` and a
 * zero-argument `new Date()`, and this is neither.
 */
export function toIndustryBreadthFinding(
  outcome: ToolOutcome<IndustryBreadthReading>,
  stamp: FindingStamp,
): StepFinding | undefined {
  if (outcome.kind === "inapplicable") return undefined;

  if (outcome.kind === "refused") {
    return createUnevidencedFinding(
      {
        type: TYPE,
        claim: refusalClaim(TYPE, outcome.reason),
        because: outcome.reason,
      },
      stamp,
    );
  }

  const reading = outcome.value;
  const lean = industryLean(reading.counts);
  const observedAt =
    reading.observedAt === undefined ? undefined : new Date(reading.observedAt);

  return createEvidencedFinding(
    {
      type: TYPE,
      claim: industryBreadthClaim(reading.industry, reading.counts),
      confidence: reading.counts.measured === 0 ? "POSSIBLE" : "SUPPORTED",
      // **Which way the group's MEASURED members leaned** (Task 8.6.3) — the
      // machine-readable half the finding synthesiser reads to say whether the
      // subject's own move ran with it or against it, and its only reader.
      //
      // **Absent below {@link LEAN_MINIMUM_MEASURED}** — which includes
      // `measured === 0`, CI's and every fresh store's permanent state. A lean
      // over a group nobody was heard from is a fully-formed claim about
      // nothing (ADR 0029) — and `0 up, 0 down` would otherwise bucket as
      // `unchanged`, which says *we measured it and it pointed no way*. That is
      // the same `nothing-observed`-against-`no-aggregate-yet` distinction this
      // file's own header already keeps, one field over, and it is the reason
      // the floor is on `measured` rather than on the counts themselves.
      //
      // **At one and two members heard from the floor is about the SUBJECT'S
      // OWN VOTE** rather than about absence — see that constant. The counts
      // and the denominator above are published unchanged in every one of
      // those states.
      ...(lean === undefined ? {} : { direction: lean }),
      evidence: [
        {
          kind: "market_observation",
          // The one producer, named — this is a read of what it computed
          // rather than a join of its own.
          source: "market-overview-pass",
          ...(observedAt === undefined ? {} : { observedAt }),
          // **No `security`.** A group fact names no security, and the
          // absence is the mechanism — `tool-market-breadth.ts`'s own rule.
          // The reference names the group instead, which is the population
          // the count was taken over.
          rawData: `market-overview-pass:industry-breadth:${reading.industry}`,
        },
      ],
    },
    stamp,
  );
}
