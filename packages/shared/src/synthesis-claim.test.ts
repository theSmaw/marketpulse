import { describe, expect, it } from "vitest";

import { SYNTHESIS_RELATION, synthesisClaim } from "./synthesis-claim.js";

describe("synthesisClaim", () => {
  it("names the industry and the relation, with no terminal stop", () => {
    expect(synthesisClaim("Semiconductors & Semiconductor Equipment")).toBe(
      "Semiconductors & Semiconductor Equipment — the price move set against its breadth",
    );
    expect(synthesisClaim("Capital Goods")).not.toMatch(/[.!?]$/u);
  });

  it("states NO FIGURE — AC 3's second correction", () => {
    // `comparison-absence.test.ts`'s own assertion, and it is the weaker half
    // of the guarantee by design: `pnpm invariants`'
    // `the-synthesis-claim-states-no-figure` holds the half this cannot see,
    // because a test over today's string is green the moment somebody gives
    // the builder a reading to interpolate.
    expect(SYNTHESIS_RELATION).not.toMatch(/\d/u);
    expect(
      synthesisClaim("Pharmaceuticals, Biotechnology & Life Sciences"),
    ).not.toMatch(/\d/u);
  });

  it("carries no verdict adjective this epic's own exit criterion reaches for", () => {
    // *Broader* and *concentrated* are the two words `EPIC.md` uses and
    // neither ships: `finding-claim.ts`' register forbids a verdict word, and
    // — the harder half — neither has a derived threshold anywhere in this
    // product. Asserted on the relation rather than on a rendered claim,
    // because the industry's own curated name is not this module's to police.
    for (const verdict of [
      "broad",
      "concentrated",
      "high",
      "unusual",
      "significant",
    ]) {
      expect(SYNTHESIS_RELATION).not.toContain(verdict);
    }
  });

  // **The length bound is enumerated over the real curated file**, which lives
  // in the backend's own `universe.ts` — so that assertion is in
  // `apps/backend/src/finding-synthesiser.test.ts`, beside the only producer
  // that can reach every label. Task 8.6.2's own lesson applies there rather
  // than here: its hand arithmetic said 105 and the enumeration said 104.
});
