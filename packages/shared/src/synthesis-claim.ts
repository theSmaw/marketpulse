/**
 * **The composed claim's one sentence** (Task 8.6.3) — Story 8.6's own exit
 * criterion, in the register `finding-claim.ts` already ships.
 *
 * `Semiconductors & Semiconductor Equipment — the price move set against its
 * breadth`
 *
 * ## There is no number anywhere in this file, and that is a property a check
 * ## and a test both assert rather than a convention
 *
 * `comparison-absence.ts`'s own header sentence, inherited for a stronger
 * reason. AC 3 was corrected twice and settled on **no figure at all**: §15's
 * own claim line is figure-free, its three figures sit in the evidence list
 * beneath it, and the two findings this sentence rests on are drawn a hundred
 * pixels below with their figures on them. Restating the move and the counts
 * here would put three facts a **second** time on one screen, where two copies
 * read at different instants can disagree — ADR 0029's *one fact has one home*,
 * and this repository's most-repeated defect class.
 *
 * So this module imports no number formatter, spells its own small quantities
 * as words, and `pnpm invariants`' `the-synthesis-claim-states-no-figure`
 * fails the build on either. The defect it is written against is the next
 * author widening the claim to carry `-4.2%` and the counts *so the headline
 * reads well*, which reads as an improvement in review.
 *
 * ## And no verdict adjective
 *
 * This epic's exit criterion says *"broader than NVDA but concentrated within
 * semiconductors"*, and **neither adjective ships**. `finding-claim.ts`'s
 * register forbids a verdict word, and — the harder half — **neither has a
 * derived threshold**: §9's own amendment and Story 5.6's refusals mean this
 * product cannot say how broad is broad, and deriving a floor would be a
 * nightly baseline pass of its own, which Gate 1 already refused on invariant
 * 4. So the sentence names **what was compared and in which direction** and
 * stops. The criterion is met in substance while diverging from its own two
 * adjectives, which is the Product Owner's call at Gate 2 rather than this
 * module's to smooth over.
 *
 * ## What it names, and what it deliberately does not
 *
 * The **industry group**, outright and in front — `finding-claim.ts`'s own rule
 * that a claim names a reference entity (`XLK`, `SPY`, a population) and never
 * the investigated ticker, which the route, the identity block and the
 * investigation's own `subjectSymbols` already say three times. The group is
 * the thing a reader cannot otherwise know, exactly as `industryBreadthClaim`
 * argues one module over, and naming it is also what gives *its* an antecedent
 * before the pronoun rather than after it (Story 7.4's own repaired defect).
 *
 * The em dash is the one `refusalClaim`, `inapplicableClaim` and
 * `industryBreadthClaim` all spend: *subject — what about it*. One clause, past
 * tense, no terminal stop.
 *
 * ## Length
 *
 * The group's name is curated, so the bound is enumerable rather than
 * estimated: the longest of the twenty-five labels is
 * `Pharmaceuticals, Biotechnology & Life Sciences`, and this module's own suite
 * enumerates the real file rather than arguing from it. The longest producible
 * claim sits well inside `CLAIM_CEILING` — which it must, because that ceiling
 * was measured against a **drawn** line at 390 and this sentence is drawn in a
 * block rather than in a checklist row, so it has never been probed at all.
 */

/**
 * **The relation, as words** — the two sources' own subjects and the direction
 * the comparison runs, with no quantity in it.
 *
 * It is the subject's own price move **set against** its industry group's
 * breadth, in that order, which is the direction AC 3 asks the claim to name:
 * one security read against the group it belongs to, never the reverse. A
 * reader who wants either figure reaches the source finding it came from, which
 * is what AC 5's navigation is for.
 *
 * Kept as an exported constant rather than inlined below so a test and a
 * surface assert it by identity rather than by re-typing it —
 * `NO_CHART_FOR_THIS_CLAIM`'s own reason and this repository's standing idiom
 * for a drawn string.
 */
export const SYNTHESIS_RELATION = "the price move set against its breadth";

/**
 * **One composed claim.** `industry` is the population's own curated name,
 * taken from the same map `get_industry_breadth` counts over, so the two
 * cannot disagree about which group this is.
 */
export const synthesisClaim = (industry: string): string =>
  `${industry} — ${SYNTHESIS_RELATION}`;
