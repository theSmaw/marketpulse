import { describe, expect, it } from "vitest";

import type { ComparisonSeries } from "./chart-geometry.js";
import {
  COMPARISON_SERIES_LIMIT,
  comparisonAlternative,
} from "./comparison-alternative.js";

// **What a listener is handed where the comparison picture is** (Task 8.5.3).
//
// The one thing this sentence exists for is the channel that has no textual
// equivalent anywhere on the page: the comparison chart's series are told apart
// by **stroke pattern** and by nothing else, and a stroke pattern is not in a
// DOM, an axe pass or a screenshot. What a real screen reader makes of the
// result is `docs/GAPS.md`' standing section's question and is not answerable
// here.

const drawn = (
  symbol: string,
  change: number | null = 1.5,
): ComparisonSeries => ({ symbol, path: "M0 0 L1 1", change });

describe("the comparison picture, in a sentence", () => {
  it("names the subject, its stroke and where its line finishes", () => {
    const sentence = comparisonAlternative([drawn("NVDA", 2.5)], "NVDA");

    expect(sentence).toContain("One series is drawn");
    expect(sentence).toContain("NVDA, the subject");
    expect(sentence).toContain("drawn solid");
    // The figure is this product's one spelling of a percentage, sign included:
    // a listener told `2.50%` cannot tell a rise from a fall.
    expect(sentence).toContain("+2.50%");
    // And the basis, because a percentage with no stated datum is not a figure.
    expect(sentence).toContain("first close");
  });

  it("gives each series its own stroke word, in the order it was handed over", () => {
    const sentence =
      comparisonAlternative(
        [drawn("NVDA"), drawn("XLK"), drawn("SPY")],
        "NVDA",
      ) ?? "";

    expect(sentence).toContain("Three series are drawn");
    // Subject-first order decides both the drawn stroke and the spoken word, so
    // they are read off one list — the thing that would otherwise go wrong is
    // the sentence calling the dotted line dashed, which nothing on screen
    // could contradict.
    expect(sentence.indexOf("NVDA, the subject, drawn solid")).toBeLessThan(
      sentence.indexOf("XLK, drawn dashed"),
    );
    expect(sentence.indexOf("XLK, drawn dashed")).toBeLessThan(
      sentence.indexOf("SPY, drawn dotted"),
    );
    // Only the subject is called the subject.
    expect(sentence.match(/the subject/gu)).toHaveLength(1);
  });

  it("says nothing at all where no line was drawn", () => {
    // ADR 0029's defer rule: an account of a chart that drew nothing is a
    // fully-formed description of an absence, and the surface that owns *why
    // there is no picture* is `ChartVacancy`, on the frame itself.
    expect(
      comparisonAlternative(
        [{ symbol: "NVDA", path: null, change: null }],
        "NVDA",
      ),
    ).toBeNull();
    expect(comparisonAlternative([], "NVDA")).toBeNull();
  });

  it("states no figure for a series whose line was drawn with no change known", () => {
    const sentence = comparisonAlternative([drawn("NVDA", null)], "NVDA") ?? "";

    expect(sentence).toContain("NVDA, the subject, drawn solid");
    expect(sentence).not.toContain("%");
  });

  it("claims no stroke beyond the patterns that exist", () => {
    // A fourth series has nothing left to draw it with, which Story 8.5's design
    // work makes a compile error at the component rather than a silently reused
    // pattern. If one ever reaches this builder anyway, it is named plainly
    // rather than described with a stroke it was not given.
    const many = Array.from({ length: COMPARISON_SERIES_LIMIT + 1 }, (_, at) =>
      drawn(`S${String(at)}`),
    );
    const sentence = comparisonAlternative(many, "S0") ?? "";

    expect(sentence).toContain(`S${String(COMPARISON_SERIES_LIMIT)}`);
    expect(sentence).not.toContain(
      `S${String(COMPARISON_SERIES_LIMIT)}, drawn`,
    );
  });
});
