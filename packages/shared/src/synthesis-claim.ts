/**
 * **The composed claim's one sentence** (Task 8.6.3) — Story 8.6's own exit
 * criterion, in the register `finding-claim.ts` already ships.
 *
 * `Semiconductors & Semiconductor Equipment — the five-minute move ran with
 * its day`
 *
 * ## It NAMES THE TWO SPANS, and until 2026-12-28 it did not — which made the
 * ## sentence literally false
 *
 * Story 8.6's Phase 3 acceptance pass found that the two signs this claim
 * compares are **not the same quantity over the same span**: the subject's is a
 * **five-minute return** (`directionOf(reading.percent)` in
 * `tool-return-percentile.ts`, whose own span is `RETURN_SPAN_MINUTES`), and
 * the industry's is the sign of how many members' **change from the previous
 * close** ran either way (`entry.change.percent`, i.e. `changeFromClose`, in
 * `market-breadth.ts`). `… the price move ran with it` says neither, so a
 * reader meets one comparison where there are two spans.
 *
 * **It is ADR 0043's own trap, arriving by a door that ADR did not anticipate.**
 * `market-breadth.ts`' header forbids reusing the eligibility cutoff as a
 * measurement span, and this claim does not reuse the constant — it **prints
 * one comparison across both**. And the mismatch is invisible from the two
 * rows AC 5 navigates to: the price row reads `… over 5 min` and the breadth
 * row `… of 20 measured in the last 5 min`, so **both say "5 min" and they
 * mean different things** — one a measurement span, one an observation window.
 * Story 5.6's own found defect exactly: *nothing compared the numerator's span
 * to the baseline's*.
 *
 * So each clause names both: **the five-minute move** against **its day**, the
 * possessive carrying the industry group printed in front of it. *Its day* is
 * the group's own move on the day — each measured member's change from the
 * previous close — and it is seven characters where every spelled-out
 * alternative (*its move on the day*, *the day's breadth*, *the group on the
 * day*) breaches the ceiling on at least one of the four forms. See
 * {@link SYNTHESIS_CLAUSES} for the budget that decided the grammar.
 *
 * ## It ASSERTS something, which the first version of it did not
 *
 * ~~`… — the price move set against its breadth`~~ shipped for one commit and
 * was struck at the Product Owner's own review. It **asserted nothing about the
 * world**: it named an operation that was performed, which the block's own
 * existence already told a reader. And *set against* carried no direction at
 * all — reverse the two nouns and nothing in the sentence detects it; what
 * looked like direction was only *which noun is printed first*, which is the
 * antecedent-before-pronoun rule and is worth keeping for its own reason.
 *
 * **The path out is free, and it is that a SIGN NEEDS NO BASELINE.** AC 3's
 * chain is *no figure* (one fact, one home) → *no verdict adjective* (nothing
 * in this product derives a threshold for *broad* or *concentrated*). That
 * chain is sound for a **graded** claim. But whether more of the industry's
 * measured members advanced than declined, and whether the subject moved the
 * same way, needs **no threshold, no percentage, no digit and no adjective** —
 * it survives every one of AC 3's prohibitions and yields a real claim.
 *
 * ## There is no number anywhere in this file, and three checks assert it
 *
 * `comparison-absence.ts`'s own header sentence, inherited. `pnpm invariants`'
 * `the-synthesis-claim-states-no-figure` holds that this module imports no
 * **value** (a formatter is a value; a `import type` is erased and can carry
 * nothing), that its code holds no digit, that {@link synthesisClaim} receives
 * only a name and a closed word — never a reading — and that its one call site
 * assigns `claim:` from this function alone rather than concatenating a figure
 * onto it. The fourth clause exists because the first three were green on
 * exactly that: `claim: ${synthesisClaim(industry)} · ${formatCount(n)}`.
 *
 * The defect all four are written against is the next author widening the claim
 * to carry `-4.2%` and the breadth counts *so the headline reads well*,
 * reinstating a second home for facts the two source rows draw a hundred pixels
 * below, where two copies read at different instants can disagree.
 *
 * ## And no verdict adjective
 *
 * This epic's exit criterion says *"broader than NVDA but concentrated within
 * semiconductors"*, and **neither adjective ships**: `finding-claim.ts`'s
 * register forbids a verdict word, and neither has a derived threshold
 * anywhere in this product. *With* and *against* are directions, not verdicts
 * — they are exact comparisons of two signs, and a reader can check either
 * against the source row it came from.
 *
 * ## What it names, and what it deliberately does not
 *
 * The **industry group**, outright and in front — `finding-claim.ts`'s own rule
 * that a claim names a reference entity (`XLK`, `SPY`, a population) and never
 * the investigated ticker, which the route, the identity block and the
 * investigation's own `subjectSymbols` already say three times. Naming it first
 * is also what gives `it` an antecedent **before** the pronoun rather than
 * after it, which is Story 7.4's own repaired defect.
 *
 * The em dash is the one `refusalClaim`, `inapplicableClaim` and
 * `industryBreadthClaim` all spend: *subject — what about it*. One clause, past
 * tense, no terminal stop.
 */

import type { Confidence } from "./finding.js";
import type { PriceDirection } from "./price-direction.js";

/**
 * **What a composed claim can say about the two signs**, and the fourth member
 * is the one that keeps the other three honest.
 *
 * - `with` / `against` — both sides have a measured direction and they agree or
 *   differ. The real claim, and the whole reason this module was rewritten.
 * - `neither` — both sides are measured and at least one of them pointed **no
 *   way**: an exactly even industry, or a subject whose own move rounds to
 *   nothing. A comparison was made and came out indecisive.
 * - `unmeasured` — at least one side has **no measured direction at all**. A
 *   comparison was not made. This is a different fact from `neither` and must
 *   not collapse onto it — `nothing-observed` against `no-aggregate-yet`, one
 *   vocabulary over — and it is **the answer every gated machine gives**,
 *   permanently: CI has zero bars, so the price step refuses and the industry's
 *   own `measured` is zero.
 */
export const SYNTHESIS_RELATIONS = [
  "with",
  "against",
  "neither",
  "unmeasured",
] as const;

/** One of {@link SYNTHESIS_RELATIONS}. */
export type SynthesisRelation = (typeof SYNTHESIS_RELATIONS)[number];

/**
 * **One side of the comparison**: a measured direction, or none at all.
 *
 * `unmeasured` is a fourth word rather than `undefined` so the mapping below
 * can be a **total record** over both positions, which is what makes a missing
 * case a compile error naming the member instead of an `undefined` reaching a
 * reader's block.
 */
export type SynthesisSide = PriceDirection | "unmeasured";

/**
 * **Which relation one pair of sides is, as a stated TOTAL RECORD — never a
 * branch.**
 *
 * Read it as *the subject's own direction, then the industry's*. It is
 * symmetric, so which side is read first cannot change the answer, and it is
 * total over {@link SynthesisSide} in both positions.
 *
 * `unchanged` on either side answers `neither` rather than `unmeasured`,
 * because *we measured it and it pointed no way* is a measurement. A tie is
 * reachable for real on both sides: an industry whose measured advancers and
 * decliners are equal, and a subject whose five-minute move rounds to `0.00%`
 * — `price-direction.ts`' own rounding rule, which is why that bucket exists
 * at all.
 */
export const SYNTHESIS_RELATION_FOR = {
  positive: {
    positive: "with",
    negative: "against",
    unchanged: "neither",
    unmeasured: "unmeasured",
  },
  negative: {
    positive: "against",
    negative: "with",
    unchanged: "neither",
    unmeasured: "unmeasured",
  },
  unchanged: {
    positive: "neither",
    negative: "neither",
    unchanged: "neither",
    unmeasured: "unmeasured",
  },
  unmeasured: {
    positive: "unmeasured",
    negative: "unmeasured",
    unchanged: "unmeasured",
    unmeasured: "unmeasured",
  },
} satisfies Record<SynthesisSide, Record<SynthesisSide, SynthesisRelation>>;

/**
 * **The clause each relation draws**, and the possessive's antecedent is the
 * industry group {@link synthesisClaim} prints in front of it.
 *
 * ## The budget, which is what designed this grammar rather than taste
 *
 * The longest curated industry label is **46 characters**
 * (`Pharmaceuticals, Biotechnology & Life Sciences`) and the em-dash joint is
 * three, so a clause has **55 characters** inside `CLAIM_CEILING = 104`. That
 * ceiling went 72 → 104 once already in this story, which **loosened the bound
 * for all seven producers at once** — six of which still top out at 66 — so it
 * is designed to rather than moved a second time.
 *
 * Naming the spans costs the `with`/`against` pair nothing and breaks the
 * `neither` clause: `the five-minute move ran neither with nor against its day`
 * is **57 against 55**, and the fully spelled version the repair was first
 * drafted as (`… neither with nor against the group on the day`) is **119
 * against 104**. The four-clause family below is the tightest one measured that
 * names both spans, and the two longest forms are **53** — two inside the
 * budget, with the longest producible claim at **102**, enumerated over the
 * real curated file in `finding-synthesiser.test.ts` as an equality.
 *
 * `its day` rather than `its move on the day` buys the twelve characters that
 * make the family fit; the module header says what it means.
 */
export const SYNTHESIS_CLAUSES = {
  with: "the five-minute move ran with its day",
  against: "the five-minute move ran against its day",
  // **`either … or …` rather than `ran neither with nor against …`**, which is
  // the clause the budget above refused by two characters once the spans were
  // named. It is also the more exact of the two: this relation is reached when
  // **at least one** side was measured and bucketed `unchanged`, which is
  // precisely what the `either`/`or` says and what *ran neither way* only
  // implies.
  //
  // **Still not *did not move*.** The subject alone did not necessarily stand
  // still — an exactly even industry reaches this relation too — so naming both
  // candidates is what keeps it a claim about the measurement rather than a
  // claim about the market.
  neither: "either the five-minute move or its day pointed no way",
  // **Not *was not measured*** on its own, which would be false of the half
  // that was: the comparison is what did not happen.
  unmeasured: "the five-minute move was not measured against its day",
} satisfies Record<SynthesisRelation, string>;

/**
 * **One composed claim.**
 *
 * `industry` is the population's own curated name, taken from the same map
 * `get_industry_breadth` counts over, so the two cannot disagree about which
 * group this is. `relation` is a closed word from the record above — never a
 * figure, and nothing this function could take a figure from.
 */
export const synthesisClaim = (
  industry: string,
  relation: SynthesisRelation,
): string => `${industry} — ${SYNTHESIS_CLAUSES[relation]}`;

/**
 * **The level the composed SENTENCE carries, which is not always the level the
 * two sources' PAIR grades** (2026-12-28, Story 8.6's Phase 3 pass).
 *
 * ## Two questions, two answers, and saying which is which is the whole point
 *
 * `SYNTHESIS_CONFIDENCE` is a total, symmetric record over the two sources'
 * own levels and it is **correct about the pair**: a refused price step and an
 * `ok` breadth count really are *one settled with a figure*, which that table
 * grades `POSSIBLE`. What it cannot see is **what the sentence then says**. At
 * `unmeasured` the claim's content is *the comparison was not made* — an
 * **absence** — and `POSSIBLE` reads as *there is some evidence for this*,
 * which is a grade on a statement that asserts nothing about the world.
 * `UNKNOWN` is this product's own reserved word for exactly that, and §5.3's
 * rule is that *not enough evidence* is a first-class successful outcome
 * rather than a failure to dress up.
 *
 * So this is a **fifth clause over the relation** rather than an edit to that
 * 4×4 table. Editing the table would have been wrong twice: it would make a
 * true statement about pairs false, and it cannot be expressed there at all —
 * `unmeasured` is a fact about a missing **direction**, and two sources can be
 * `SUPPORTED`/`SUPPORTED` with one of them carrying no direction (a breadth
 * count below the lean floor), which is the same cell as a fully-measured run.
 *
 * `paired` is the pair table's own answer, passed in rather than read, because
 * this module imports no value at all — `the-synthesis-claim-states-no-figure`
 * holds that, and a figure formatter is a value.
 *
 * **This is the permanent answer on every gated machine and on the deployment
 * out of hours**: CI has zero bars, so the price step refuses, the relation is
 * `unmeasured`, and `UNKNOWN` is what nearly every reader of this block will
 * ever see.
 */
export const composedConfidence = (
  relation: SynthesisRelation,
  paired: Confidence,
): Confidence => (relation === "unmeasured" ? "UNKNOWN" : paired);
