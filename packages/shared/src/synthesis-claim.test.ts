import { describe, expect, it } from "vitest";

import { PRICE_DIRECTIONS } from "./price-direction.js";
import {
  SYNTHESIS_CLAUSES,
  SYNTHESIS_RELATIONS,
  SYNTHESIS_RELATION_FOR,
  synthesisClaim,
} from "./synthesis-claim.js";

import type { SynthesisSide } from "./synthesis-claim.js";

const SIDES: readonly SynthesisSide[] = [...PRICE_DIRECTIONS, "unmeasured"];

describe("synthesisClaim", () => {
  it("names the industry and asserts the relation, with no terminal stop", () => {
    expect(
      synthesisClaim("Semiconductors & Semiconductor Equipment", "with"),
    ).toBe(
      "Semiconductors & Semiconductor Equipment — the price move ran with it",
    );
    expect(
      synthesisClaim("Semiconductors & Semiconductor Equipment", "against"),
    ).toBe(
      "Semiconductors & Semiconductor Equipment — the price move ran against it",
    );
    for (const relation of SYNTHESIS_RELATIONS)
      expect(synthesisClaim("Capital Goods", relation)).not.toMatch(/[.!?]$/u);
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

  // **The length bound is enumerated over the real curated file**, which lives
  // in the backend's own `universe.ts` — so that assertion is in
  // `apps/backend/src/finding-synthesiser.test.ts`, beside the only producer
  // that can reach every label.
});
