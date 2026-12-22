import { describe, expect, it } from "vitest";

import { FINDING_TYPES } from "@marketpulse/shared";

import { comparisonSubjectFor } from "./comparison-subject.js";

// The value the comparison region is driven by (Task 8.5.5). Four tests, one
// per state the region has a different picture or sentence for, and one for the
// shape rule that keeps *there is none* a difference in shape rather than a
// sentinel.

describe("comparisonSubjectFor", () => {
  it("is null while no row is focused, which is every first paint", () => {
    expect(
      comparisonSubjectFor({
        focused: false,
        kind: "PRICE_MOVE",
        symbol: "NVDA",
      }),
    ).toBeNull();
  });

  it("carries the kind, the subject and the comparator of a comparing claim", () => {
    expect(
      comparisonSubjectFor({
        focused: true,
        kind: "RETURN_CORRELATION",
        comparedWith: "SPY",
        symbol: "NVDA",
      }),
    ).toStrictEqual({
      kind: "RETURN_CORRELATION",
      comparedWith: "SPY",
      symbol: "NVDA",
    });
  });

  it("leaves a missing comparator ABSENT rather than present as undefined", () => {
    const value = comparisonSubjectFor({
      focused: true,
      kind: "PRICE_MOVE",
      symbol: "NVDA",
    });

    // `exactOptionalPropertyTypes` makes these two different types, and the
    // region reads *a comparing kind with no comparator* as the refusal it is —
    // so a key present with `undefined` behind it would pass every equality
    // assertion above and still be the wrong value.
    expect(value).not.toBeNull();
    expect(Object.hasOwn(value ?? {}, "comparedWith")).toBe(false);
    expect(Object.keys(value ?? {})).toStrictEqual(["symbol", "kind"]);
  });

  it("carries a focused row that has reported no claim, with no kind at all", () => {
    // Queued, running, `failed`, or a carried-forward row whose stale claim was
    // dropped: a fact about the RUN, which the region says in different words
    // from *this claim has no chart*.
    expect(
      comparisonSubjectFor({ focused: true, symbol: "NVDA" }),
    ).toStrictEqual({ symbol: "NVDA" });
  });

  it("accepts every claim kind the product has, so a seventh is a compile error rather than a silent drop", () => {
    for (const kind of FINDING_TYPES) {
      expect(
        comparisonSubjectFor({ focused: true, kind, symbol: "NVDA" })?.kind,
      ).toBe(kind);
    }
  });
});
