import { formatChangePercent } from "../../market/index.js";
import type { ComparisonSeries } from "./chart-geometry.js";

// **What a listener is handed where the comparison picture is** (Task 8.5.3).
//
// `chart-alternative.ts`' sibling, and it exists for a reason that file does
// not have: the comparison chart's whole second channel is **stroke pattern** —
// subject solid, comparators dashed and dotted (`VISUAL-LANGUAGE.md`'s own
// reserved spec) — and a stroke pattern has no textual equivalent anywhere on
// the page it is drawn on. Story 8.5's design work names that as a real
// accessibility gap this story owes a fix for, and this is the content half of
// it; the mechanism half — *this region follows the timeline's focus* — is the
// route's own `COMPARISON_STRUCTURE`, and the two deliberately say different
// things rather than one of them restating the other.
//
// ## Static, and not a live region
//
// Rendered in the picture's own place in reading order and announced by
// nothing. This page has exactly one live region, `useInvestigationReplay`'s,
// and it stays single-writer — a second one here would speak on every arrow
// press, which at a platform auto-repeat rate is the cadence question
// `docs/GAPS.md`' standing screen-reader section already carries at its extreme
// for the topology's own cluster walk.
//
// ## What is NOT in it
//
// The window, the dates and the tape. Those are facts about the series this
// region did not fetch an account of, and the findings column beside it carries
// the claim and its evidence for the very step this chart is drawn for. What a
// listener is missing here is the **picture**, which is: how many lines, which
// of them is the subject, what the value axis measures, and where each line
// finishes.

/**
 * **The number of series this plot can draw** — the subject and one comparator
 * (Task 8.5.4).
 *
 * `VISUAL-LANGUAGE.md`'s reserved spec names exactly two comparator patterns,
 * dashed and dotted, and this product's two comparing claim kinds take one each
 * rather than stacking — so the third position has no rhythm left and is a
 * **compile error** on `ComparisonSeriesList` rather than a number checked
 * here. This constant is what a test asserts that ceiling against, so the type
 * and the sentence cannot come to disagree about how many lines there can be.
 *
 * > Narrowed from three by Task 8.5.4. Task 8.5.3 wrote it as the length of a
 * > three-word stroke list on the reading that a *position* chose the pattern;
 * > the kind does, which leaves two.
 */
export const COMPARISON_SERIES_LIMIT = 2;

/**
 * **The comparison picture, in a sentence** — or `null` where there is no
 * picture to describe.
 *
 * `null` rather than a sentence about an empty plot, which is ADR 0029's defer
 * rule: an account of a chart that drew no line is a fully-formed description
 * of nothing, and the surface that owns *why there is no picture* is
 * `ChartVacancy`, which says it on the frame itself.
 *
 * The finishing figure is stated **only where a line was drawn** (`change` is
 * `null` otherwise), for the same rule one clause down: a series whose bars the
 * axis had no room for has no figure, and `0.00%` would be a claim rather than
 * an absence.
 */
export function comparisonAlternative(
  series: readonly ComparisonSeries[],
  subject: string,
): string | null {
  const drawn = series.filter((one) => one.path !== null);
  if (drawn.length === 0) return null;

  const lines = drawn.map((one) => {
    // **Read off the series' own `stroke` field**, which is the frame's own
    // answer and the same one the drawn path and the legend's specimen take —
    // never a parallel list indexed alongside this one, which is the shape in
    // which the word a listener is told and the pattern a reader sees come to
    // name different lines.
    const role = one.symbol === subject ? ", the subject" : "";
    const word = `, drawn ${one.stroke}`;
    const figure =
      one.change === null
        ? ""
        : `, finishing at ${formatChangePercent(one.change)}`;

    return `${one.symbol}${role}${word}${figure}`;
  });

  const count = COUNTS[drawn.length] ?? String(drawn.length);
  const verb = drawn.length === 1 ? "series is" : "series are";

  // **`the horizontal rule`, not `the dashed rule`** — changed by Task 8.5.4,
  // and found by reading this sentence back with a comparator in it rather than
  // by any check. The zero rule is drawn `2 4` and a `RELATIVE_MOVE`
  // comparator is drawn `10 4`, so with two series in the picture *the dashed
  // rule* names two different marks in one sentence, one of which the same
  // sentence has just called `drawn dashed`. The same shape Story 7.4's own
  // close repaired on the topology, where two de-emphasis treatments shared one
  // verb phrase.
  return (
    `${count} ${verb} drawn: ${lines.join("; ")}.` +
    ` Each line is that security’s percent change from its first close in the` +
    ` window, so the horizontal rule across the plot is no change at all.`
  );
}

/**
 * The counts this sentence can ever open with, as words.
 *
 * Spelled rather than formatted because a numeral at the head of a spoken
 * sentence reads as a figure, and this is the one number in it that is not a
 * measurement. Bounded by {@link COMPARISON_SERIES_LIMIT} for the same reason
 * the stroke words are.
 */
const COUNTS: Record<number, string> = { 1: "One", 2: "Two" };
