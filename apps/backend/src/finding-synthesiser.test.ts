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
    // **`UNKNOWN` rather than the pair's own `SUPPORTED`** (Task 8.6.6).
    // Neither source here carries a direction, so no comparison was made and
    // the sentence's content is an absence — `composedConfidence`'s fifth
    // clause over the relation, which `SYNTHESIS_CONFIDENCE`'s pair table
    // structurally cannot express: these two are `SUPPORTED`/`SUPPORTED`.
    expect(composed?.confidence).toBe("UNKNOWN");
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

    // **`UNKNOWN`, not the pair's `POSSIBLE`** (Task 8.6.6) — the breadth
    // source is a real `ok` with a real population, so the *pair* is worth
    // `POSSIBLE`, and the *sentence* says the comparison was not made. The card
    // is still drawn in this state, which is all AC 4 requires.
    expect(composed?.confidence).toBe("UNKNOWN");
    expect(composed?.claim).toBe(synthesisClaim(INDUSTRY, "unmeasured"));
    // **No refusal word travels.** A composition is not a refusal — it has no
    // `because` member at all — so two sources refusing for different reasons
    // cannot produce two words here.
    expect(composed === undefined ? true : "because" in composed).toBe(false);
  });

  it("keeps the pair's own level wherever a comparison WAS made", () => {
    // The other side of Task 8.6.6's fifth clause: it must not flatten every
    // composition to `UNKNOWN`. With both directions present the relation is a
    // real comparison and `SYNTHESIS_CONFIDENCE`'s answer passes through
    // untouched, on all three of the non-`unmeasured` relations.
    for (const [subject, group, relation] of [
      ["positive", "positive", "with"],
      ["positive", "negative", "against"],
      ["positive", "unchanged", "neither"],
    ] as const) {
      const composed = synthesiser.compose(
        [SUBJECT],
        [
          answered("PRICE_MOVE", "SUPPORTED", "price", subject),
          answered("INDUSTRY_BREADTH", "SUPPORTED", "group", group),
        ],
        STAMP,
      );

      expect(composed?.claim).toBe(synthesisClaim(INDUSTRY, relation));
      expect(composed?.confidence).toBe("SUPPORTED");
    }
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
    // incidental** — `tool-industry-breadth.test.ts`' own idiom.
    //
    // **102 since 2026-12-28 (Task 8.6.6), was 95.** Naming the two spans cost
    // seven characters and the ceiling was NOT moved to pay for them: 104 went
    // up once already in this story, which loosened the bound for all seven
    // producers at once, six of which still top out at 66. The longest claim is
    // `Pharmaceuticals, Biotechnology & Life Sciences` with either of the two
    // 53-character clauses — the `neither` and `unmeasured` forms, a tie, which
    // is why this asserts the length rather than one winning string. The
    // frame-preserving version of `neither` (`… ran neither with nor against
    // its day`) is 57 against a 55-character clause budget and was refused on
    // that measurement.
    expect(longest).toBe(102);
  });
});
