import { describe, expect, it } from "vitest";

import {
  COMPARING_FINDING_TYPES,
  COMPARISON_NO_CHART_REASONS,
  COMPARISON_REFUSED,
  NO_CHART_FINDING_TYPES,
  NO_CHART_FOR_THIS_CLAIM,
  describeComparisonAbsence,
  isComparingFindingType,
  isSingleSeriesFindingType,
} from "./comparison-absence.js";
import { FINDING_TYPES } from "./finding.js";

// The comparison region's own vocabulary (Task 8.5.2). What is under test is
// not the wording — that is a decision — but the three things the wording is
// *required* to be: two distinct sentences rather than one generic one, a
// register with no figure in it, and a refusal that is reachable only for the
// kinds that can actually have one.

describe("describeComparisonAbsence", () => {
  it("says MARKET_BREADTH has no subject at all", () => {
    const absence = describeComparisonAbsence("MARKET_BREADTH", undefined);

    expect(absence).toMatchObject({ kind: "no-chart" });
    expect(absence?.sentence).toContain("no subject security");
  });

  it("says VOLUME_RATE has a subject and no second series", () => {
    const absence = describeComparisonAbsence("VOLUME_RATE", undefined);

    expect(absence).toMatchObject({ kind: "no-chart" });
    expect(absence?.sentence).toContain("not against a second series");
  });

  // **AC 2's own requirement, as an assertion.** One generic sentence for both
  // would satisfy every other test in this file; this is the one that refuses
  // it.
  it("gives the two no-chart kinds different sentences", () => {
    const breadth = describeComparisonAbsence("MARKET_BREADTH", undefined);
    const volume = describeComparisonAbsence("VOLUME_RATE", undefined);

    expect(breadth?.sentence).not.toBe(volume?.sentence);
  });

  it("draws no absence at all where a chart applies", () => {
    expect(
      describeComparisonAbsence("PRICE_OBSERVATION", undefined),
    ).toBeUndefined();
    expect(describeComparisonAbsence("PRICE_MOVE", undefined)).toBeUndefined();
    expect(describeComparisonAbsence("RELATIVE_MOVE", "XLK")).toBeUndefined();
    expect(
      describeComparisonAbsence("RETURN_CORRELATION", "SPY"),
    ).toBeUndefined();
  });

  // **A refused comparison mints no comparator** (`createUnevidencedFinding`'s
  // own docblock), so an absent one on a comparing kind IS the refusal — which
  // is the whole signal AC 4's sentence is keyed on.
  it("reads an absent comparator on a comparing kind as the refusal", () => {
    for (const type of COMPARING_FINDING_TYPES) {
      expect(describeComparisonAbsence(type, undefined)).toEqual({
        kind: "refused",
        sentence: COMPARISON_REFUSED,
      });
    }
  });

  // The order of the two tests inside the builder, asserted rather than left to
  // reading: a kind that could never have had a comparator must never be
  // reported as one whose comparison was refused.
  it("never reports a no-chart kind as a refusal", () => {
    for (const type of NO_CHART_FINDING_TYPES) {
      expect(describeComparisonAbsence(type, undefined)?.kind).toBe("no-chart");
    }
  });

  it("is total over the claim vocabulary", () => {
    for (const type of FINDING_TYPES) {
      // Every kind answers, with a sentence or with a stated absence of one —
      // never an `undefined` member read as *a chart applies* by accident.
      expect(type in COMPARISON_NO_CHART_REASONS).toBe(true);
    }
  });
});

describe("the register", () => {
  // **No population literal anywhere** — Story 8.5's design note, which refused
  // AC 2's own draft wording for exactly this: a count in prose drifts the day
  // the universe changes and nothing fails.
  it("spells no figure in any sentence", () => {
    const sentences = [
      NO_CHART_FOR_THIS_CLAIM,
      COMPARISON_REFUSED,
      ...FINDING_TYPES.map((type) => COMPARISON_NO_CHART_REASONS[type] ?? ""),
    ];

    for (const sentence of sentences) {
      expect(sentence).not.toMatch(/\d/u);
    }
  });

  // `NO_COMPARISON`'s own register, asserted the way that constant's own test
  // asserts it: this region never says anything about the feed.
  it("spends no connection word and no threshold", () => {
    const sentences = [
      COMPARISON_REFUSED,
      ...FINDING_TYPES.map((type) => COMPARISON_NO_CHART_REASONS[type] ?? ""),
    ];

    for (const sentence of sentences) {
      expect(sentence).not.toMatch(/live|stale|disconnect|feed/iu);
    }
  });
});

// **Which kinds a chart draws as the subject alone** (Task 8.5.3) — the
// predicate `/investigations/:id`'s comparison region keys its chart on.
describe("the single-series kinds", () => {
  it("is the two whose tools compare nothing", () => {
    expect(FINDING_TYPES.filter(isSingleSeriesFindingType)).toEqual([
      "PRICE_OBSERVATION",
      "PRICE_MOVE",
    ]);
  });

  it("partitions the vocabulary with the other two answers, exactly", () => {
    // **The property, rather than the list.** Every claim kind is in exactly one
    // of three sets — no chart, a comparison, or the subject alone — and it is
    // the *exactly* that matters: an eighth kind absent from all three would
    // reach a reader as a region drawing nothing with nothing said, and one in
    // two of them would draw a chart under a sentence saying it cannot.
    for (const type of FINDING_TYPES) {
      const answers = [
        COMPARISON_NO_CHART_REASONS[type] !== undefined,
        isComparingFindingType(type),
        isSingleSeriesFindingType(type),
      ].filter(Boolean);

      expect(answers).toHaveLength(1);
    }
  });
});
