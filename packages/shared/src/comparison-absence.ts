import { FINDING_TYPES } from "./finding.js";

import type { FindingType } from "./finding.js";

/**
 * **What a reader is told when the comparison region cannot draw a chart**
 * (Task 8.5.2) — `describeEvidenceAbsence`'s own sibling, one level up: that
 * module describes a read that did not happen, this one describes a **picture**
 * that cannot be drawn, for a claim whose read happened perfectly well.
 *
 * ## A sibling module rather than a clause in `finding.ts`
 *
 * Task 8.2.1's own stated test, applied a second time: `finding.ts` already
 * carries four vocabularies and both mint sites at 723 lines, and this file
 * answers a question that belongs to a **drawn surface** rather than to the
 * domain object — which is also why nothing in `finding.ts` imports it and the
 * dependency runs the one way.
 *
 * ## Two different absences, never one generic sentence
 *
 * Story 8.5's AC 2 asks for the difference to be **said**, which is the whole
 * reason this is a record rather than one string:
 *
 * - **`MARKET_BREADTH` has no subject at all.** It is a count over the tracked
 *   equities — `Evidence.security` is absent for it by design, as that field's
 *   own docblock says — so there is nothing to put on an axis. A group fact
 *   correctly has no chart, and that is not a shortfall of this product.
 * - **`VOLUME_RATE` has a subject and no comparable series.** The figure is a
 *   rate against the median of one minute of the same five-minute bucket
 *   (ADR 0045), so the thing it is measured against is a **stored statistic**
 *   rather than a second series a reader could see beside it.
 *
 * Collapsing those into *no chart for this claim* would tell a reader the
 * product cannot draw something, where the truth in the first case is that
 * there is nothing to draw and in the second that the comparison is against a
 * number rather than a line.
 *
 * ## The register is `NO_COMPARISON`'s, and no population literal appears
 *
 * `market/relative-performance.ts`' `No comparison yet.` is the voice: plain,
 * short, no connection word, no threshold, no verdict adjective. Story 8.5's
 * design work names it explicitly over AC 2's own draft wording, which spelled
 * a population count — a figure this product takes off the frame and never off
 * prose, because a literal in a sentence drifts the day the universe changes
 * and nothing fails. **There is no number anywhere in this file**, which is a
 * property a test asserts rather than a convention.
 *
 * ## A total record, so an eighth claim kind is a compile error
 *
 * `satisfies Record<FindingType, string | undefined>` — `FINDING_TYPE_FOR_TOOL`'s
 * own guard pointed at the same vocabulary. An eighth tool's claim kind fails
 * `tsc -b` here naming the missing member rather than reaching a reader's
 * region as an `undefined` that silently reads as *a chart applies*.
 */

/**
 * **Why no chart represents this claim kind, one clause per kind — and
 * `undefined` for the four kinds a chart does represent.**
 *
 * Sentence case with no terminal stop: each is the second clause of
 * {@link describeComparisonAbsence}'s own sentence, which supplies the first.
 *
 * The four `undefined` members are not a gap. They are the statement that a
 * chart **is** the right answer for that kind — `PRICE_OBSERVATION` and
 * `PRICE_MOVE` draw the subject alone, `RELATIVE_MOVE` the subject against its
 * sector benchmark, `RETURN_CORRELATION` the correlated pair (Story 8.5's
 * AC 1) — and writing them out rather than omitting them is what makes the
 * record total.
 */
export const COMPARISON_NO_CHART_REASONS = {
  PRICE_OBSERVATION: undefined,
  PRICE_MOVE: undefined,
  RELATIVE_MOVE: undefined,
  RETURN_CORRELATION: undefined,
  MARKET_BREADTH:
    "market breadth counts the tracked equities and has no subject security" +
    " to draw",
  // **A NON-`undefined` reason, which is this entry's whole subject** (Task
  // 8.6.1). `satisfies Record<FindingType, string | undefined>` makes an entry
  // mandatory and makes `undefined` **compile** — after which
  // `isSingleSeriesFindingType` answers `true` and this region draws the
  // subject's own price line captioned as a claim about an industry group, a
  // false impression ADR 0029 forbids with nothing failing. The reason is the
  // line above's, one population in: a group fact has no subject to draw.
  INDUSTRY_BREADTH:
    "industry breadth counts one industry group's members and has no subject" +
    " security to draw",
  VOLUME_RATE:
    "this security’s volume rate is measured against a stored typical minute," +
    " not against a second series",
} satisfies Record<FindingType, string | undefined>;

/**
 * **The no-chart sentence's own first clause** — exported so a test and a
 * surface assert it by identity rather than re-typing it, which is
 * {@link NO_EVIDENCE_RECORDED}'s own reason one module over and this
 * repository's standing idiom for a drawn string.
 */
export const NO_CHART_FOR_THIS_CLAIM = "No chart represents this claim";

/**
 * **What a reader is told when the comparison itself was refused** (Story 8.5's
 * AC 4) — Story 5.1's rule arriving at a second surface: two moves are
 * comparable only if they are the same kind of move measured from the same
 * close, and where that is not true the honest answer is the refusal rather
 * than a line.
 *
 * ## It echoes the refusal register this product already ships
 *
 * `finding-claim.ts`' `TOOL_REFUSAL_CLAIMS` says *the two legs cover different
 * minutes* and *history crosses an unadjusted price break*; `relative-
 * performance.ts`' own `MIXED_BASIS` says *Measured from different closes*.
 * This is the same voice one level out — it names the comparison rather than
 * the read, because what the region cannot draw is the **pair**.
 *
 * ## It deliberately does NOT restate the step's own refusal word
 *
 * The claim a centimetre away already says which read refused, in
 * `TOOL_REFUSAL_CLAIMS`' own words, and the evidence ledger beneath it says
 * *therefore nothing was gathered*. A third spelling of the same word here
 * would be one fact with three homes on one screen — ADR 0029's rule, and
 * `evidence-absence.ts`' own header makes the identical argument about the
 * second of them.
 */
export const COMPARISON_REFUSED =
  "The comparison was refused, so there is no comparable pair to draw —" +
  " the step’s own claim says which read refused.";

/**
 * **Which claim kinds name another security at all** — the two whose tools
 * compare the subject against something (`compare_securities`' sector
 * benchmark, `calculate_rolling_correlation`'s pair), and the only two for
 * which *no comparator* means *the comparison was refused*.
 *
 * Read with {@link FindingFacts.comparedWith}'s own absence rule: a refusal
 * mints no comparator, because the comparison was refused before a benchmark
 * or a pair was ever differenced (`finding.ts`' `createUnevidencedFinding`
 * states it). So on these two kinds, and **only** these two, an absent
 * comparator is a refusal rather than a kind that never had one — which is why
 * this is a named set rather than a condition spelled at the call site.
 */
export const COMPARING_FINDING_TYPES = [
  "RELATIVE_MOVE",
  "RETURN_CORRELATION",
] as const satisfies readonly FindingType[];

/** Is this a claim kind whose tool names another security? */
export const isComparingFindingType = (type: FindingType): boolean =>
  (COMPARING_FINDING_TYPES as readonly FindingType[]).includes(type);

/**
 * **Is this a claim kind a chart draws as the SUBJECT ALONE?** (Task 8.5.3.)
 *
 * `PRICE_OBSERVATION` and `PRICE_MOVE` today — the two kinds whose tools read
 * one security and compare it with nothing (Story 8.5's AC 1).
 *
 * **Derived from the two records above rather than listed a third time**, and
 * that is the whole reason it is here instead of spelled at the one call site:
 * an eighth claim kind has to be added to `COMPARISON_NO_CHART_REASONS` (the
 * `satisfies` is what forces it) and may or may not be added to
 * {@link COMPARING_FINDING_TYPES}, and either way this answer follows without
 * anybody remembering to come back. A literal pair of names at the call site
 * would silently keep answering `false` for it, which on a drawn surface means
 * a kind a chart *does* represent reaching a reader as a sentence saying it
 * does not.
 */
export const isSingleSeriesFindingType = (type: FindingType): boolean =>
  COMPARISON_NO_CHART_REASONS[type] === undefined &&
  !isComparingFindingType(type);

/**
 * Why this claim cannot be drawn as a chart, or `undefined` where one applies.
 *
 * **Two arms rather than one sentence**, because the surface treats them
 * differently in one respect Story 8.5's AC 4 settled: a `refused` arm is a
 * fact about the comparison the reader has just selected, so the region must
 * **blank** to it rather than hold an older, unrelated picture under it. A
 * `no-chart` arm is a permanent property of the claim kind. Both draw a
 * sentence today; a surface that one day treats them alike still has to say
 * which it is doing.
 */
export type ComparisonAbsence =
  | { readonly kind: "no-chart"; readonly sentence: string }
  | { readonly kind: "refused"; readonly sentence: string };

/**
 * **Why the comparison region is drawing a sentence rather than a chart, or
 * `undefined` where a chart applies.**
 *
 * The comparator is taken as a **separate argument** rather than read off a
 * finding, because the one caller holds a decoded wire view rather than a
 * domain `Finding` — `ChecklistStepView.comparedWith` is a plain `string` by
 * that layer's own rule — and because *this row's kind is a comparison* and
 * *this row has a comparator* are different questions that must not be derived
 * from one another (that field's own docblock says so in as many words).
 *
 * The order of the two tests is load-bearing: the no-chart reason is a property
 * of the **kind** and is checked first, so a kind that could never have a
 * comparator is never reported as a refused comparison.
 */
export function describeComparisonAbsence(
  type: FindingType,
  comparedWith: string | undefined,
): ComparisonAbsence | undefined {
  const reason = COMPARISON_NO_CHART_REASONS[type];
  if (reason !== undefined) {
    return {
      kind: "no-chart",
      sentence: `${NO_CHART_FOR_THIS_CLAIM} — ${reason}.`,
    };
  }

  if (isComparingFindingType(type) && comparedWith === undefined) {
    return { kind: "refused", sentence: COMPARISON_REFUSED };
  }

  return undefined;
}

/**
 * **Every claim kind this builder answers with a no-chart sentence** — derived
 * from the record above rather than listed a second time, so the two cannot
 * disagree. Exported for this module's own test and for a surface that wants
 * the set rather than one answer.
 */
export const NO_CHART_FINDING_TYPES: readonly FindingType[] =
  FINDING_TYPES.filter(
    (type) => COMPARISON_NO_CHART_REASONS[type] !== undefined,
  );
