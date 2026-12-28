import { describe, expect, it } from "vitest";

import { CONFIDENCE_LEVELS } from "./finding.js";
import { PRICE_DIRECTIONS } from "./price-direction.js";
import {
  SYNTHESIS_CLAUSES,
  SYNTHESIS_RELATIONS,
  SYNTHESIS_RELATION_FOR,
  composedConfidence,
  synthesisClaim,
} from "./synthesis-claim.js";

import type { SynthesisSide } from "./synthesis-claim.js";

const SIDES: readonly SynthesisSide[] = [...PRICE_DIRECTIONS, "unmeasured"];

describe("synthesisClaim", () => {
  it("names the industry and asserts the relation, with no terminal stop", () => {
    expect(
      synthesisClaim("Semiconductors & Semiconductor Equipment", "with"),
    ).toBe(
      "Semiconductors & Semiconductor Equipment — " +
        "the five-minute move ran with its day",
    );
    expect(
      synthesisClaim("Semiconductors & Semiconductor Equipment", "against"),
    ).toBe(
      "Semiconductors & Semiconductor Equipment — " +
        "the five-minute move ran against its day",
    );
    for (const relation of SYNTHESIS_RELATIONS)
      expect(synthesisClaim("Capital Goods", relation)).not.toMatch(/[.!?]$/u);
  });

  it("names BOTH spans on every relation — Task 8.6.6's own defect", () => {
    // **The defect this is written against is the shipped sentence**, not a
    // hypothetical one: `… the price move ran with it` compared a five-minute
    // return against a change-from-the-previous-close lean and named neither
    // span, which made it literally false and invisible from the two rows AC 5
    // navigates to — both of those read *5 min*, meaning different things.
    //
    // A clause that drops either half is the regression, and it reads as a
    // tightening in review, which is why it is asserted on all four rather
    // than left to the strings above.
    for (const clause of Object.values(SYNTHESIS_CLAUSES)) {
      expect(clause).toContain("five-minute");
      expect(clause).toContain("its day");
    }
  });

  it("states NO FIGURE on any relation — AC 3's second correction", () => {
    // The weaker half of the guarantee by design: `pnpm invariants`'
    // `the-synthesis-claim-states-no-figure` holds the half this cannot see,
    // including the call site, because a test over today's strings is green the
    // moment somebody concatenates a figure onto one.
    for (const relation of SYNTHESIS_RELATIONS)
      expect(
        synthesisClaim(
          "Pharmaceuticals, Biotechnology & Life Sciences",
          relation,
        ),
      ).not.toMatch(/\d/u);
  });

  it("carries no verdict adjective this epic's own exit criterion reaches for", () => {
    // *Broader* and *concentrated* are the two words `EPIC.md` uses and neither
    // ships: neither has a derived threshold anywhere in this product. *With*
    // and *against* are directions — exact comparisons of two signs — not
    // verdicts, which is the whole of why a sign needs no baseline.
    for (const clause of Object.values(SYNTHESIS_CLAUSES))
      for (const verdict of [
        "broad",
        "concentrated",
        "high",
        "unusual",
        "significant",
      ])
        expect(clause).not.toContain(verdict);
  });

  it("draws four DISTINCT clauses, so no two relations read alike", () => {
    const clauses = Object.values(SYNTHESIS_CLAUSES);
    expect(new Set(clauses).size).toBe(clauses.length);
    expect(clauses).toHaveLength(SYNTHESIS_RELATIONS.length);
  });

  it("maps every pair of sides, symmetrically and totally", () => {
    for (const subject of SIDES) {
      expect(Object.keys(SYNTHESIS_RELATION_FOR[subject]).sort()).toStrictEqual(
        [...SIDES].sort(),
      );
      for (const group of SIDES) {
        const relation = SYNTHESIS_RELATION_FOR[subject][group];
        expect(SYNTHESIS_RELATIONS).toContain(relation);
        // Symmetric: which side is read first cannot change the answer.
        expect(SYNTHESIS_RELATION_FOR[group][subject]).toBe(relation);
      }
    }
  });

  it("never says `with` or `against` unless BOTH sides have a measured direction", () => {
    // The clause the whole fourth member exists for: an absent direction is
    // *no measured direction at all*, never *it pointed no way*, so a refused
    // source — CI's permanent state — can never produce a directional claim.
    for (const subject of SIDES)
      for (const group of SIDES) {
        const relation = SYNTHESIS_RELATION_FOR[subject][group];
        if (relation === "with" || relation === "against") {
          expect(subject).not.toBe("unmeasured");
          expect(group).not.toBe("unmeasured");
          expect(subject).not.toBe("unchanged");
          expect(group).not.toBe("unchanged");
        }
        if (subject === "unmeasured" || group === "unmeasured")
          expect(relation).toBe("unmeasured");
      }
  });

  it("grades an unmeasured comparison `UNKNOWN` whatever the pair was worth", () => {
    // **The fifth clause, and it is a statement about the SENTENCE** (Task
    // 8.6.6). `SYNTHESIS_CONFIDENCE` is correct about the pair and unchanged;
    // what it cannot see is that the `unmeasured` claim's content is an
    // absence, which `POSSIBLE` would grade as *some evidence for this*.
    for (const paired of CONFIDENCE_LEVELS)
      expect(composedConfidence("unmeasured", paired)).toBe("UNKNOWN");

    // And it changes nothing on the three relations that are a real
    // comparison — the pair's own answer passes straight through, including
    // `UNKNOWN` where both sources refused and the comparison still happened.
    for (const relation of SYNTHESIS_RELATIONS) {
      if (relation === "unmeasured") continue;
      for (const paired of CONFIDENCE_LEVELS)
        expect(composedConfidence(relation, paired)).toBe(paired);
    }
  });

  // **The length bound is enumerated over the real curated file**, which lives
  // in the backend's own `universe.ts` — so that assertion is in
  // `apps/backend/src/finding-synthesiser.test.ts`, beside the only producer
  // that can reach every label.
});
