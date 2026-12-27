/**
 * **The composed claim's one sentence** (Task 8.6.3) — Story 8.6's own exit
 * criterion, in the register `finding-claim.ts` already ships.
 *
 * `Semiconductors & Semiconductor Equipment — the price move ran with it`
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
 * **The clause each relation draws**, and the pronoun's antecedent is the
 * industry group {@link synthesisClaim} prints in front of it.
 *
 * `it` rather than `its industry` is a measured choice rather than a terse one:
 * spelled out, the `neither` clause reaches **104 characters** against the
 * longest curated label — exactly `CLAIM_CEILING`, with no margin at all, on a
 * ceiling that was measured against a line drawn in a **checklist row** at 390
 * while this sentence is drawn in a block nobody has probed.
 */
export const SYNTHESIS_CLAUSES = {
  with: "the price move ran with it",
  against: "the price move ran against it",
  // **Not *did not move*.** That would be a claim about the market; this is a
  // claim about the comparison, which is the only one the two signs license.
  neither: "the price move ran neither with nor against it",
  // **Not *was not measured*** either, which would be false of the half that
  // was: the comparison is what did not happen.
  unmeasured: "the price move was not measured against it",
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
