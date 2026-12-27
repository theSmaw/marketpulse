import { describe, expect, it } from "vitest";

import {
  CLAIM_CEILING,
  SYNTHESIS_RELATIONS,
  createEvidencedFinding,
  createSynthesisFinding,
  createUnevidencedFinding,
  synthesisClaim,
  toFindingId,
  toStepId,
  toTicker,
} from "@marketpulse/shared";

import { createIndustryMoveSynthesiser } from "./finding-synthesiser.js";
import { industryMemberships } from "./universe.js";

import type {
  Confidence,
  Finding,
  FindingStamp,
  FindingType,
  PriceDirection,
  ToolRefusal,
} from "@marketpulse/shared";

const SUBJECT = toTicker("NVDA");
const INDUSTRY = "Semiconductors & Semiconductor Equipment";
const STAMP = { findingId: toFindingId("finding-8") };

const industryOf = (symbol: string) =>
  symbol === "NVDA" ? INDUSTRY : undefined;

/** A step's own claim of one kind, at one confidence — the only two fields the
 * synthesiser reads off a source. */
function answered(
  type: FindingType,
  confidence: Confidence,
  id: string,
  direction?: PriceDirection,
): Finding {
  const stamp: FindingStamp = {
    findingId: toFindingId(id),
    stepId: toStepId(`step-${id}`),
    retrievedAt: new Date("2026-12-27T14:01:00.000Z"),
  };

  return createEvidencedFinding(
    {
      type,
      claim: "a measured claim",
      confidence,
      ...(direction === undefined ? {} : { direction }),
      evidence: [
        {
          kind: "market_observation",
          source: "market-overview-pass",
          rawData: `market-overview-pass:${type}`,
        },
      ],
    },
    stamp,
  );
}

function refused(type: FindingType, because: ToolRefusal, id: string): Finding {
  return createUnevidencedFinding(
    { type, claim: "a refused claim", because },
    {
      findingId: toFindingId(id),
      stepId: toStepId(`step-${id}`),
      retrievedAt: new Date("2026-12-27T14:01:00.000Z"),
    },
  );
}

describe("createIndustryMoveSynthesiser", () => {
  const synthesiser = createIndustryMoveSynthesiser(industryOf);

  it("composes the two claims, names the industry, and carries both source ids in pipeline order", () => {
    const composed = synthesiser.compose(
      [SUBJECT],
      [
        answered("PRICE_MOVE", "SUPPORTED", "price"),
        answered("MARKET_BREADTH", "SUPPORTED", "market"),
        answered("INDUSTRY_BREADTH", "SUPPORTED", "group"),
      ],
      STAMP,
    );

    expect(composed?.claim).toBe(synthesisClaim(INDUSTRY, "unmeasured"));
    expect(composed?.confidence).toBe("SUPPORTED");
    // **Price first, group second** — the order the reader's eye runs down the
    // checklist and the order Story 8.4 made the keyboard walk, never the
    // order this function happened to read them in. The market-wide breadth
    // claim between them is ignored: the sources are found by kind, never by
    // position.
    expect(composed?.sourceFindingIds).toStrictEqual(["price", "group"]);
    expect(composed === undefined ? true : "stepId" in composed).toBe(false);
  });

  it("says the move ran WITH its industry when both signs agree", () => {
    for (const direction of ["positive", "negative"] as const) {
      const composed = synthesiser.compose(
        [SUBJECT],
        [
          answered("PRICE_MOVE", "SUPPORTED", "price", direction),
          answered("INDUSTRY_BREADTH", "SUPPORTED", "group", direction),
        ],
        STAMP,
      );

      expect(composed?.claim).toBe(synthesisClaim(INDUSTRY, "with"));
    }
  });

  it("says the move ran AGAINST its industry when the two signs differ", () => {
    const composed = synthesiser.compose(
      [SUBJECT],
      [
        answered("PRICE_MOVE", "SUPPORTED", "price", "negative"),
        answered("INDUSTRY_BREADTH", "SUPPORTED", "group", "positive"),
      ],
      STAMP,
    );

    expect(composed?.claim).toBe(synthesisClaim(INDUSTRY, "against"));
  });

  it("says NEITHER where a measured side pointed no way, and UNMEASURED where one has no direction at all", () => {
    // The distinction the fourth relation exists for, and it is the one a
    // reader of a gated machine meets: *we measured it and it pointed no way*
    // against *we could not measure it*.
    const evenly = synthesiser.compose(
      [SUBJECT],
      [
        answered("PRICE_MOVE", "SUPPORTED", "price", "positive"),
        answered("INDUSTRY_BREADTH", "SUPPORTED", "group", "unchanged"),
      ],
      STAMP,
    );
    expect(evenly?.claim).toBe(synthesisClaim(INDUSTRY, "neither"));

    const silent = synthesiser.compose(
      [SUBJECT],
      [
        answered("PRICE_MOVE", "SUPPORTED", "price", "positive"),
        answered("INDUSTRY_BREADTH", "POSSIBLE", "group"),
      ],
      STAMP,
    );
    expect(silent?.claim).toBe(synthesisClaim(INDUSTRY, "unmeasured"));
    expect(evenly?.claim).not.toBe(silent?.claim);
  });

  it("composes a REFUSED source rather than suppressing it — the state every gated machine is in", () => {
    // CI has zero bars, so the price step refuses there for ever. AC 4
    // requires the card in that state, with the honest level rather than none.
    const composed = synthesiser.compose(
      [SUBJECT],
      [
        refused("PRICE_MOVE", "nothing-observed", "price"),
        answered("INDUSTRY_BREADTH", "POSSIBLE", "group"),
      ],
      STAMP,
    );

    expect(composed?.confidence).toBe("POSSIBLE");
    expect(composed?.claim).toBe(synthesisClaim(INDUSTRY, "unmeasured"));
    // **No refusal word travels.** A composition is not a refusal — it has no
    // `because` member at all — so two sources refusing for different reasons
    // cannot produce two words here.
    expect(composed === undefined ? true : "because" in composed).toBe(false);
  });

  it("answers UNKNOWN when both sources refused", () => {
    const composed = synthesiser.compose(
      [SUBJECT],
      [
        refused("PRICE_MOVE", "nothing-observed", "price"),
        refused("INDUSTRY_BREADTH", "no-aggregate-yet", "group"),
      ],
      STAMP,
    );

    expect(composed?.confidence).toBe("UNKNOWN");
  });

  it("composes NOTHING where either source minted no finding — a failed or inapplicable step", () => {
    // **The decision this task owes a record of.** A failed step emits no
    // `FINDING_CREATED` and an `inapplicable` one mints nothing, so both reach
    // this function as an absent source and both answer `undefined`. See this
    // module's header for the four reasons; the short one is that a claim
    // about two claims cannot be made when one of them does not exist, and
    // Story 7.5's run-level sentence already says a step failed, once.
    expect(
      synthesiser.compose(
        [SUBJECT],
        [answered("PRICE_MOVE", "SUPPORTED", "price")],
        STAMP,
      ),
    ).toBeUndefined();

    expect(
      synthesiser.compose(
        [SUBJECT],
        [answered("INDUSTRY_BREADTH", "SUPPORTED", "group")],
        STAMP,
      ),
    ).toBeUndefined();

    expect(synthesiser.compose([SUBJECT], [], STAMP)).toBeUndefined();
  });

  it("composes nothing for a subject with no industry group at all", () => {
    // The fifteen securities `get_industry_breadth` answers `inapplicable`
    // for — the eleven sector SPDRs and the four proxies. `XLK` carries a
    // sector and no industry, which is why this is keyed on the membership
    // lookup rather than on a ticker list.
    expect(
      synthesiser.compose(
        [toTicker("XLK")],
        [
          answered("PRICE_MOVE", "SUPPORTED", "price"),
          answered("INDUSTRY_BREADTH", "SUPPORTED", "group"),
        ],
        STAMP,
      ),
    ).toBeUndefined();
  });

  it("never composes a synthesis from a synthesis", () => {
    // The `in` guard inside `claimOfKind`: a composed finding has no `type`,
    // so it cannot be mistaken for either source. Live rather than dead code
    // because the seam takes the wide `Finding`, which is what a second
    // producer (or Epic 10's provider) would hand it.
    const prior = createSynthesisFinding(
      {
        claim: synthesisClaim(INDUSTRY, "with"),
        confidence: "SUPPORTED",
        sourceFindingIds: [toFindingId("a"), toFindingId("b")],
      },
      { findingId: toFindingId("finding-prior") },
    );

    expect(synthesiser.compose([SUBJECT], [prior], STAMP)).toBeUndefined();
  });

  it("keeps every producible claim well inside the claim ceiling, enumerated over the real curated file", () => {
    // **Enumerated rather than argued from the longest label**, which is Task
    // 8.6.2's own lesson: its hand arithmetic said 105 and the enumeration
    // over this same file said 104.
    const labels = [
      ...new Set(
        [...industryMemberships().values()].map(
          (membership) => membership.industry,
        ),
      ),
    ];
    expect(labels.length).toBeGreaterThan(20);

    const longest = Math.max(
      ...labels.flatMap((industry) =>
        SYNTHESIS_RELATIONS.map(
          (relation) => synthesisClaim(industry, relation).length,
        ),
      ),
    );

    expect(longest).toBeLessThanOrEqual(CLAIM_CEILING);
    // **The figure itself, so a change to it is deliberate rather than
    // incidental** — `tool-industry-breadth.test.ts`' own idiom. 95 is
    // `Pharmaceuticals, Biotechnology & Life Sciences` with the `neither`
    // clause, nine inside the ceiling; `it` rather than `its industry` is what
    // buys those nine, because spelled out that clause reaches exactly 104 and
    // the ceiling was measured against a line drawn in a CHECKLIST ROW at 390
    // while this sentence is drawn in a block nobody has probed. Task 8.6.4
    // owns that measurement.
    expect(longest).toBe(95);
  });
});
