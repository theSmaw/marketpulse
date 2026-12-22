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
  stroke: ComparisonSeries["stroke"] = "solid",
  change: number | null = 1.5,
): ComparisonSeries => ({ symbol, stroke, path: "M0 0 L1 1", change });

describe("the comparison picture, in a sentence", () => {
  it("names the subject, its stroke and where its line finishes", () => {
    const sentence = comparisonAlternative(
      [drawn("NVDA", "solid", 2.5)],
      "NVDA",
    );

    expect(sentence).toContain("One series is drawn");
    expect(sentence).toContain("NVDA, the subject");
    expect(sentence).toContain("drawn solid");
    // The figure is this product's one spelling of a percentage, sign included:
    // a listener told `2.50%` cannot tell a rise from a fall.
    expect(sentence).toContain("+2.50%");
    // And the basis, because a percentage with no stated datum is not a figure.
    expect(sentence).toContain("first close");
  });

  // --- Task 8.5.4: two series, and the sentence names BOTH ---

  // `dashed` is a relative-move claim's sector benchmark and `dotted` is a
  // correlation claim's pair — the two shapes a reader can actually reach.
  it.each(["dashed", "dotted"] as const)(
    "names both series and each one's own stroke (%s)",
    (stroke) => {
      const sentence =
        comparisonAlternative(
          [drawn("NVDA", "solid", 2.5), drawn("XLK", stroke, -1.25)],
          "NVDA",
        ) ?? "";

      expect(sentence).toContain("Two series are drawn");
      // **Both named, with their own figures** — the half of Story 8.5's
      // accessibility repair that a listener actually gets: the stroke channel
      // this picture spends is invisible to them, so the words are the picture.
      expect(sentence).toContain("NVDA, the subject, drawn solid");
      expect(sentence).toContain(`XLK, drawn ${stroke}`);
      expect(sentence).toContain("+2.50%");
      expect(sentence).toContain("−1.25%");

      // Subject first, and only the subject is called the subject.
      expect(sentence.indexOf("NVDA")).toBeLessThan(sentence.indexOf("XLK"));
      expect(sentence.match(/the subject/gu)).toHaveLength(1);
    },
  );

  it("reads the stroke off the series rather than off its position", () => {
    // The defect this catches is the one the previous spelling could not: a
    // builder that named strokes by index would call the comparator `dashed`
    // whatever it was drawn with, and nothing on screen could contradict a
    // sentence about a pattern a listener cannot see.
    const sentence =
      comparisonAlternative(
        [drawn("NVDA", "solid"), drawn("AMD", "dotted")],
        "NVDA",
      ) ?? "";

    expect(sentence).toContain("AMD, drawn dotted");
    expect(sentence).not.toContain("drawn dashed");
  });

  it("calls the zero rule horizontal rather than dashed", () => {
    // With a `10 4` comparator in the picture, *the dashed rule* names two
    // different marks in one sentence — one of which the same sentence has just
    // called `drawn dashed`. Found by reading the sentence back with two series
    // in it (Task 8.5.4) rather than by any check.
    const sentence =
      comparisonAlternative(
        [drawn("NVDA", "solid"), drawn("XLK", "dashed")],
        "NVDA",
      ) ?? "";

    expect(sentence).toContain("the horizontal rule across the plot");
    expect(sentence).not.toContain("the dashed rule");
  });

  it("says nothing at all where no line was drawn", () => {
    // ADR 0029's defer rule: an account of a chart that drew nothing is a
    // fully-formed description of an absence, and the surface that owns *why
    // there is no picture* is `ChartVacancy`, on the frame itself.
    expect(
      comparisonAlternative(
        [{ symbol: "NVDA", stroke: "solid", path: null, change: null }],
        "NVDA",
      ),
    ).toBeNull();
    expect(comparisonAlternative([], "NVDA")).toBeNull();
  });

  it("describes only the series that reached the picture", () => {
    // The state a real pair reaches when one security's stored history is
    // shorter than the other's within the same covered window: the frame draws,
    // the legend keeps both names, and the sentence claims a line only for the
    // one there is a line for.
    const sentence =
      comparisonAlternative(
        [
          drawn("NVDA", "solid"),
          { symbol: "XLK", stroke: "dashed", path: null, change: null },
        ],
        "NVDA",
      ) ?? "";

    expect(sentence).toContain("One series is drawn");
    expect(sentence).not.toContain("XLK");
  });

  it("states no figure for a series whose line was drawn with no change known", () => {
    const sentence =
      comparisonAlternative([drawn("NVDA", "solid", null)], "NVDA") ?? "";

    expect(sentence).toContain("NVDA, the subject, drawn solid");
    expect(sentence).not.toContain("%");
  });

  it("has a word for every count the ceiling allows, and no more", () => {
    // **The spoken count and the typed ceiling, asserted against each other**
    // (Task 8.5.4). `COUNTS` is private and spelled rather than formatted — a
    // numeral at the head of a spoken sentence reads as a figure — so the
    // failure it is exposed to is a widened ceiling leaving the sentence
    // opening with a bare `3`. Every count up to the limit has a word; one past
    // it is a state `ComparisonSeriesList` refuses at compile time.
    for (let count = 1; count <= COMPARISON_SERIES_LIMIT; count += 1) {
      const sentence =
        comparisonAlternative(
          Array.from({ length: count }, (_, at) =>
            drawn(`S${String(at)}`, at === 0 ? "solid" : "dashed"),
          ),
          "S0",
        ) ?? "";

      expect(sentence).toMatch(/^(One|Two) series (is|are) drawn/u);
    }
  });
});
