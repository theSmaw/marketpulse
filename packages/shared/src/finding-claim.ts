import { formatCount } from "./price-format.js";

import type { FindingType } from "./finding.js";
import type { ToolInapplicability, ToolRefusal } from "./investigation.js";
import type { WireMarketBreadth } from "./market-stream-protocol.js";

/**
 * **The claim's own short grammar** (Task 7.3.1) — the strings a
 * `Finding.claim` is built from, and the one home for each of them.
 *
 * ## Why this module exists rather than the claims reusing a drawn sentence
 *
 * Story 7.3's Gate 1 (B1) settled a **per-string test**: a formatter moves
 * into `packages/shared` only if the backend prints it **verbatim**, and a
 * different *grammar* for the same fact gets its own home. Three formatters
 * passed that test and moved (`formatChangePercent`, `formatPrice`,
 * `percentileOrdinal`, now in `price-format.ts` and `percentile-ranking.ts`).
 * What lives here is the half that failed it: the breadth region's own footer
 * is a multi-clause sentence over a counted population, and a `Finding.claim`
 * is **one line under a 72-character ceiling** with no heading to hang a word
 * in. Relocating that footer's file would have moved a sentence neither
 * surface could use.
 *
 * So the claims get a short grammar built from the **same counted figures** —
 * never a re-derivation, never a second rounding, never a second spelling of a
 * figure the security page already draws a few centimetres above the
 * checklist.
 *
 * ## It carries no intensity adjective, and that is a reserved word rather
 * ## than a style preference
 *
 * `measured-set.ts`'s existing reservation, inherited: `high` is one of the
 * four `ANOMALY_BANDS`, and `anomaly.ts` carries a reversal trigger naming
 * *the first surface that needs to say `high` about something other than an
 * anomaly score on the same screen*. From Epic 8 a confidence mark and a band
 * chip sit on one row, so a claim reading *volume is high* would put a band
 * word beside a band chip meaning something else. Stated here rather than
 * discovered then.
 *
 * ## And no claim names the investigated ticker
 *
 * Gate 1's decision: the subject is already named by the route, the identity
 * block and the investigation's own `subjectSymbols`. A **reference** security
 * is named — `XLK`, `SPY` — because *which benchmark* is the whole meaning of
 * a comparison and nothing else on the row says it.
 */

/**
 * **The subject noun each claim kind leads with when there is no figure.**
 *
 * ## Read the division of labour before copying the shape
 *
 * An `ok` claim **leads with its figure** and carries no subject noun at all:
 * `−4.20% over 5 min — 94th of 4,620` identifies itself, and a noun in front
 * of it would be the row's own `description` said twice (the checklist already
 * draws `Measure price anomaly` on the line above). A **refusal** has no
 * figure to lead with, so it needs to say what question went unanswered.
 *
 * **These are keyed on {@link FindingType} and never on a tool's `name` or
 * `description`, which is a decision rather than a convenience.** A claim
 * templated from the tool's name is exactly the defect Done-when 2's
 * pairwise-distinctness test exists to catch: it would produce the same
 * sentence for every outcome that tool can reach, and on a zero-bar store —
 * CI's permanent state, where every step refuses — seven rows would read as seven
 * labels with nothing measured and nothing said about why. A finding type
 * names the **question**; the refusal word beside it names **why it does not
 * have an answer**, and that half varies with the outcome.
 *
 * Short, because the ceiling is 72 and the refusal phrases below run to 48.
 */
export const FINDING_SUBJECTS = {
  PRICE_OBSERVATION: "Last price",
  PRICE_MOVE: "5-minute move",
  VOLUME_RATE: "Volume rate",
  RELATIVE_MOVE: "Sector comparison",
  MARKET_BREADTH: "Market breadth",
  // **One word apart from the line above, which is the whole point** (Task
  // 8.6.1): the same quantity over one GICS industry group rather than over
  // all 501 equities, and the two rows sit adjacent on the checklist so the
  // difference a reader meets is exactly the difference between the two nouns.
  INDUSTRY_BREADTH: "Industry breadth",
  RETURN_CORRELATION: "Market correlation",
} satisfies Record<FindingType, string>;

/**
 * **Why a step has no figure, in the claim's own register — one phrase per
 * word in `TOOL_REFUSALS`, total over it.**
 *
 * A **total record**, so a fifteenth refusal word is a compile error naming
 * the missing member rather than an `undefined` reaching a reader's row.
 * `MARKET_FEED_DESCRIPTIONS`' guard, pointed at the vocabulary a tool answers
 * with.
 *
 * ## The register, inherited rather than invented
 *
 * Lower case, no terminal stop, no connection word and no status word — these
 * are clauses that follow an em dash after {@link FINDING_SUBJECTS}' own noun,
 * which is `percentileRefusal`'s shape one surface over. Each says *what we
 * did not have*, never *we failed*: invariant 5's own sentence is that "not
 * enough evidence" is a correct, first-class outcome.
 *
 * ## Two pairs that must never merge, and they are the reason this is a record
 * ## rather than a prettifier over the word
 *
 * - **`split-discontinuity` against `reference-split-discontinuity`** — the
 *   SUBJECT's history against the BENCHMARK's. They refuse different
 *   securities and are repaired in different places, and a benchmark's break
 *   refuses every constituent of that sector at once.
 * - **`nothing-observed` against `no-aggregate-yet`** — *we have an aggregate
 *   and it counted nothing* against *we have no aggregate*. The first is a
 *   real measurement over a stated denominator; the second has no denominator
 *   to state.
 *
 * ## `no-distribution` deliberately does NOT reuse the ledger's own wording
 *
 * `apps/frontend/src/market/anomaly-score.ts` draws `no history to rank it` in
 * the composite ledger's ~34-character reason cell, and
 * `tool-volume-ratio.ts`'s own header says in terms that the honest sentence
 * has one home and it is not in the backend. That stands: this phrase is a
 * **different grammar for the same fact**, which is B1's per-string test
 * answering *do not move it* — the cell is a fragment inside a fixed column
 * and this is a clause inside a one-line claim with 72 characters to spend, so
 * it says what the ledger's budget could not (*stored*, which is the whole
 * point: the absence is a fact about this product's aggregates rather than
 * about this security's coverage).
 */
export const TOOL_REFUSAL_CLAIMS = {
  "nothing-observed": "nothing observed to measure",
  "not-tracked": "not a security we track",
  "no-earlier-endpoint": "no bar five minutes back",
  "no-basis": "no basis to measure a percentage against",
  "too-few-samples": "too little history to rank it",
  "split-discontinuity": "history crosses an unadjusted price break",
  "no-distribution": "no stored distribution to rank against",
  "reference-split-discontinuity":
    "the benchmark’s history crosses a price break",
  "mixed-basis": "the two legs cover different minutes",
  "no-subject-move": "no five-minute move to compare",
  "no-reference-move": "the benchmark printed nothing to compare with",
  "no-aggregate-yet": "no aggregate computed in this process yet",
  "too-few-overlapping-samples": "too little shared history",
  "zero-variance": "one side’s returns did not vary",
} satisfies Record<ToolRefusal, string>;

/**
 * **A refusal's whole claim** — the question that went unanswered, an em dash,
 * and the reason.
 *
 * `Volume rate — no stored distribution to rank against`. One clause, no
 * terminal stop, and **nothing it did not read**: no instant, no figure, no
 * raw-data reference (AC 9). The refusal word travels separately on
 * `UnevidencedFinding.because`, so a later surface can treat two refusals
 * differently without parsing this string.
 */
export const refusalClaim = (type: FindingType, refusal: ToolRefusal): string =>
  `${FINDING_SUBJECTS[type]} — ${TOOL_REFUSAL_CLAIMS[refusal]}`;

/**
 * **Why a comparison tool mints no `Finding` at all, in the claim's own
 * register** (Task 7.3.5, closing a gap Phase 3's own integrated check
 * found: Gate 1 settled "the row draws the inapplicability's own sentence
 * with no confidence mark at all," and nothing had actually built it).
 *
 * A **total record over the same closed union** `TOOL_INAPPLICABILITIES`
 * already is, so a fourth word is a compile error naming the missing
 * member rather than an `undefined` reaching a reader's row — the same
 * guard {@link TOOL_REFUSAL_CLAIMS} holds one layer over.
 *
 * ## Why this is NOT a `Finding`, and the sentence is not a claim in the
 * ## domain sense either
 *
 * `compare_securities` and `calculate_rolling_correlation` answer
 * `inapplicable` for the eleven sector SPDRs, the four market proxies and
 * SPY itself — *the question does not arise*, which is a permanent,
 * structural fact rather than evidence of anything, and Story 7.3's own
 * Gate 1 refused to let it collapse onto `confidence: "UNKNOWN"` (that
 * means *not enough evidence*, a different claim). So this sentence never
 * reaches `createEvidencedFinding`/`createUnevidencedFinding` — it is a
 * plain string the checklist draws in the claim's own slot with no
 * confidence mark, never a `Finding`.
 */
export const TOOL_INAPPLICABILITY_CLAIMS = {
  "no-sector": "no sector to compare against",
  "is-benchmark": "it is the sector benchmark itself",
  "is-the-market-proxy": "it is the market benchmark itself",
  // **Never *no sector to count over*** (Task 8.6.1) — eleven of the fifteen
  // securities this word is reachable for are sector SPDRs, which carry a
  // sector and no industry group. The phrase says which of the two is missing.
  "no-industry": "no industry group to count over",
} satisfies Record<ToolInapplicability, string>;

/**
 * **An inapplicable step's whole sentence** — the question that does not
 * arise, an em dash, and why not. `Sector comparison — it is the sector
 * benchmark itself`. Never a terminal stop, matching {@link refusalClaim}'s
 * own register exactly, because a reader meeting the two side by side
 * (a refused row above an inapplicable one) should read one voice.
 */
export const inapplicableClaim = (
  type: FindingType,
  because: ToolInapplicability,
): string =>
  `${FINDING_SUBJECTS[type]} — ${TOOL_INAPPLICABILITY_CLAIMS[because]}`;

/**
 * **The breadth claim's own short grammar, built from the counted figures the
 * wire already carries.**
 *
 * `218 up, 236 down, 12 flat of 466 measured in the last 5 min`.
 *
 * ## It opens with the POPULATION and never with a ticker (AC 8)
 *
 * Breadth is a group fact — identical for every member of a group — and
 * `MarketBreadthReading` structurally cannot carry a security. The claim says
 * so by its grammar as well as by its type: a reader meets three counts and a
 * denominator, with nothing in the sentence that could be read as a verdict on
 * the security whose page this is.
 *
 * ## Counts, and the denominator is what the figure IS
 *
 * `WireBreadthCounts`' own rule, carried over: three independently-rounded
 * percentages do not sum to 100 and a percentage hides its denominator, which
 * here is *the part of the market we heard from in the last five minutes* — a
 * fact about our reach on IEX. So the claim states `measured` rather than a
 * share, and `0 up, 0 down, 0 flat of 0 measured…` is the **true** sentence on
 * CI's zero-bar store rather than a degraded one.
 *
 * ## The span is read off the frame, never spelled here
 *
 * `windowMinutes` is the producer's own figure and the session is the
 * producer's own `YYYY-MM-DD` — both for `spanMinutes`' recorded reason, that
 * a rollback can put a gateway and a bundle two values apart. The two bases
 * get two tails because they answer different questions with different
 * denominators, which is `WireMarketBreadth`'s own two-member argument
 * arriving in prose.
 *
 * `tracked` is deliberately **not** in the claim: `measured` is the
 * denominator the three counts partition, `tracked − measured` is *not heard
 * from*, and a 72-character line cannot carry two scales without a rule
 * between them. It travels on the event's own `TOOL_CALL_COMPLETED` outcome,
 * where a later surface can read it.
 */
export function breadthClaim(counts: WireMarketBreadth): string {
  const figures =
    `${formatCount(counts.advancing)} up, ` +
    `${formatCount(counts.declining)} down, ` +
    `${formatCount(counts.unchanged)} flat of ` +
    `${formatCount(counts.measured)} measured`;

  return counts.basis === "observed"
    ? `${figures} in the last ${String(counts.windowMinutes)} min`
    : `${figures} on ${counts.session}`;
}

/**
 * **The industry-breadth claim: {@link breadthClaim}'s own sentence with the
 * group it was counted over named in front of it** (Task 8.6.2).
 *
 * `Semiconductors & Semiconductor Equipment — 12 up, 6 down, 2 flat of 20
 * measured in the last 5 min`.
 *
 * ## It DELEGATES rather than restating, which is the whole design
 *
 * The two breadth rows sit two apart on one checklist and must read as
 * siblings, so the figures are built by the function the market row already
 * uses — one home for the grammar, both tails for the two bases for free, and
 * a change to either row's wording is structurally a change to both. What this
 * function adds is exactly one fact the market claim has no need of: **which
 * population**. Before it, the two rows were byte-identical on every store
 * whose counts are all zero, which is CI's and every fresh laptop's permanent
 * state — a reader met the same sentence twice and nothing on the row said the
 * denominators were different populations.
 *
 * ## The population leads, and the em dash is the one this file already spends
 *
 * `refusalClaim` and `inapplicableClaim` both read *subject — what about it*,
 * and this is the same shape with a group's name as the subject. It also keeps
 * {@link breadthClaim}'s own stated rule — *it opens with the POPULATION and
 * never with a ticker* — which that claim could only honour implicitly, by
 * having no ticker to open with. Here the population is named outright.
 *
 * ## No counted noun is introduced, deliberately
 *
 * `57 up, 57 down, 57 flat of 57 measured` carries no noun to pluralise, so
 * there is no `1 are high` to ship wrong a third time — the smallest real group
 * here is **two** members and `measured` can be **one**, both of which this
 * function's own suite asserts as *distinct sentences* rather than against a
 * table of expected strings. A noun would have cost characters and bought a
 * verb-agreement bug.
 *
 * ## Length
 *
 * The group's name is curated, so the bound is enumerable rather than
 * estimated: 25 labels, longest 46 characters, against a `measured` the
 * universe caps at 57. The worst producible claim is **104 characters**,
 * enumerated in `tool-industry-breadth.test.ts` over the real file rather than
 * argued, and {@link CLAIM_CEILING} was moved to cover it — see that constant's
 * own 2026-12-27 amendment for the probe behind the new figure.
 *
 * **Corrected 2026-12-27 by Task 8.6.3, the same day it was written: this
 * paragraph said 105 and the enumeration it cites says 104.** 105 is the hand
 * arithmetic the enumeration was run to check, and which it refuted — the
 * 46-character label holds 23 members while the 57-member group's label is 13
 * characters, so the two maxima are in different rows of the curated file and
 * never meet. `CLAIM_CEILING`'s own amendment records that at length; this
 * line had been left quoting the refuted figure.
 */
export const industryBreadthClaim = (
  industry: string,
  counts: WireMarketBreadth,
): string => `${industry} — ${breadthClaim(counts)}`;
