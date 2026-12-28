import { describe, expect, it } from "vitest";

import {
  CLAIM_CEILING,
  CONFIDENCE_LEVELS,
  EVIDENCE_KINDS,
  FINDING_TYPES,
  FINDING_TYPE_FOR_TOOL,
  SYNTHESIS_CONFIDENCE,
  createEvidencedFinding,
  createSynthesisFinding,
  createUnevidencedFinding,
  synthesisConfidence,
  toFindingId,
  toWireFinding,
} from "./finding.js";
import { TOOL_NAMES, toStepId } from "./investigation.js";
import { toTicker } from "./ticker.js";

import type {
  Confidence,
  EvidenceFacts,
  Finding,
  FindingStamp,
} from "./finding.js";

const STAMP: FindingStamp = {
  findingId: toFindingId("finding-1"),
  stepId: toStepId("step-1"),
  retrievedAt: new Date("2026-11-23T14:01:00.500Z"),
};

const OBSERVATION: EvidenceFacts = {
  kind: "market_observation",
  source: "alpaca:iex",
  observedAt: new Date("2026-11-23T14:00:00.000Z"),
  security: toTicker("NVDA"),
  rawData: "current-market-state:NVDA",
};

/** Three items on one finding — the shape the id derivation is read off. */
const mintThree = (stamp: FindingStamp) =>
  createEvidencedFinding(
    {
      type: "PRICE_MOVE",
      claim: "−4.20% over 5 min — 94th of 4,620",
      confidence: "SUPPORTED",
      evidence: [
        OBSERVATION,
        {
          kind: "calculated_metric",
          source: "alpaca:sip",
          method: "returnPercentileOf",
          rawData: "return_baselines:NVDA",
        },
        {
          kind: "market_observation",
          source: "market-overview-pass",
          rawData: "market-overview-pass:breadth",
        },
      ],
    },
    stamp,
  );

describe("the finding vocabulary", () => {
  it("names seven claim kinds, one per step, with no duplicates", () => {
    // Six until Task 8.6.1 added `INDUSTRY_BREADTH`.
    expect(FINDING_TYPES).toHaveLength(7);
    expect(new Set(FINDING_TYPES).size).toBe(FINDING_TYPES.length);
  });

  it("maps every tool to a claim kind, and uses every claim kind — both directions", () => {
    // **Both directions, because each catches a different author.** A tool
    // with no entry is already a compile error (`satisfies Record<ToolName,
    // …>`); a claim kind no tool produces is NOT, and would be ADR 0029's
    // fully-formed vocabulary about nothing — a surface switching on it would
    // have a branch nobody has ever seen render.
    expect(Object.keys(FINDING_TYPE_FOR_TOOL).sort()).toStrictEqual(
      [...TOOL_NAMES].sort(),
    );
    expect(new Set(Object.values(FINDING_TYPE_FOR_TOOL))).toStrictEqual(
      new Set(FINDING_TYPES),
    );
  });

  it("ships all four confidence levels, strongest first", () => {
    // `CONFIRMED` has no producer in this epic and is reserved for Epic 9's
    // filings — shipped now so the epic that produces one widens no union.
    expect([...CONFIDENCE_LEVELS]).toStrictEqual([
      "CONFIRMED",
      "SUPPORTED",
      "POSSIBLE",
      "UNKNOWN",
    ]);
  });

  it("declares only the two evidence kinds this story can produce", () => {
    // The other six `PRODUCT_SPEC.md` §16 names stay undeclared with their
    // own condition in the type's docblock. A declared member with no
    // producer is a record about nothing.
    expect([...EVIDENCE_KINDS]).toStrictEqual([
      "market_observation",
      "calculated_metric",
    ]);
  });
});

describe("createEvidencedFinding", () => {
  it("carries the claim, the confidence and the evidence, stamped with one retrieval instant", () => {
    const finding = createEvidencedFinding(
      {
        type: "PRICE_OBSERVATION",
        claim: "Traded at 184.52 on 12,480 shares in the latest bar",
        confidence: "SUPPORTED",
        evidence: [
          OBSERVATION,
          {
            kind: "calculated_metric",
            source: "alpaca:sip",
            method: "returnPercentileOf",
            security: toTicker("NVDA"),
            rawData: "return_baselines:NVDA",
          },
        ],
      },
      STAMP,
    );

    expect(finding.evidenced).toBe(true);
    expect(finding.id).toBe("finding-1");
    expect(finding.stepId).toBe("step-1");
    expect(finding.confidence).toBe("SUPPORTED");
    expect(finding.evidence).toHaveLength(2);

    // **One instant across every item**, from the one stamp — so a finding's
    // items cannot disagree about when this process recorded the claim.
    for (const item of finding.evidence) {
      expect(item.retrievedAt).toStrictEqual(STAMP.retrievedAt);
    }
  });

  it("keeps an absent observedAt ABSENT rather than present as undefined", () => {
    // `exactOptionalPropertyTypes` makes those different types, and the
    // difference is ADR 0029's at the field level: a `null`/`undefined`
    // `observedAt` is a fully-formed answer to a question nobody could
    // answer. A 60-session baseline has no single instant at which it was
    // true.
    const finding = createEvidencedFinding(
      {
        type: "RETURN_CORRELATION",
        claim: "Positive co-movement with SPY — 48 anchors, 60 sessions",
        confidence: "SUPPORTED",
        evidence: [
          {
            kind: "calculated_metric",
            source: "alpaca:sip",
            method: "pearsonCorrelation",
            rawData: "market_bars:NVDA+SPY",
          },
        ],
      },
      STAMP,
    );

    const [item] = finding.evidence;
    expect("observedAt" in item).toBe(false);
    expect("method" in item).toBe(true);
    expect("security" in item).toBe(false);
  });

  it("does NOT typecheck with an empty evidence tuple", () => {
    // **Declared and never called.** The assertion is the `@ts-expect-error`
    // — `tsc -b` fails if the line it marks compiles — and calling it would
    // only exercise what an impossible value does at run time, which is not
    // the guarantee. `composite-score.test.ts`' own proofs are calls because
    // its subject is a consumer that reads a field; this subject is a
    // constructor that walks a tuple.
    const mintWithNothing = () =>
      createEvidencedFinding(
        {
          type: "PRICE_MOVE",
          claim: "−4.20% over 5 min — 94th of 4,620",
          confidence: "SUPPORTED",
          // @ts-expect-error an evidence-less evidenced finding is
          // untypeable — AC 2, as a compile error rather than a runtime
          // check. This is the assertion that cannot be forgotten: a test
          // over a value would still pass with the tuple widened to an array.
          evidence: [],
        },
        STAMP,
      );

    expect(typeof mintWithNothing).toBe("function");
  });

  it("mints one evidenceId per item, derived from the finding and the position", () => {
    const finding = mintThree(STAMP);

    expect(finding.evidence.map((item) => item.evidenceId)).toStrictEqual([
      "finding-1:0",
      "finding-1:1",
      "finding-1:2",
    ]);
  });

  it("mints the SAME ids for the same inputs on a second call — replay-stable", () => {
    // The reason the id is derived rather than generated: a page that reloads
    // and replays `?from=0` re-decodes the same frames, so a reader's selected
    // item has to survive a second mint of the same answer. `randomUUID` or a
    // clock would hand back different ids here, and nothing on screen would
    // say why the selection vanished.
    expect(
      mintThree(STAMP).evidence.map((item) => item.evidenceId),
    ).toStrictEqual(mintThree(STAMP).evidence.map((item) => item.evidenceId));
  });

  it("mints ids distinct across items AND across findings", () => {
    // Two clauses that catch two different authors. Within one finding the
    // index separates them — and the head is destructured out before `rest` is
    // walked, so an off-by-one there would mint item 1 as `:0` twice with
    // nothing visibly wrong. Across findings the `findingId` separates them,
    // which is what lets a surface holding several findings key on this field
    // alone.
    const ids = [
      ...mintThree(STAMP).evidence,
      ...mintThree({ ...STAMP, findingId: toFindingId("finding-2") }).evidence,
    ].map((item) => item.evidenceId);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("does NOT typecheck an unbranded, structurally complete finding", () => {
    // The brand is not exported, so no module but `finding.ts` can mint one.
    // A structurally complete object — every field right, the brand the only
    // thing missing — is a type error wherever a `Finding` is wanted, which
    // is what makes `two-mint-sites-for-a-finding` a guard over the one
    // remaining route in (a cast) rather than over the whole shape.
    const takesAFinding = (finding: Finding) => finding.claim;

    // @ts-expect-error — the brand cannot be supplied from outside.
    takesAFinding({
      evidenced: false,
      id: toFindingId("finding-2"),
      stepId: toStepId("step-2"),
      type: "VOLUME_RATE",
      claim: "Volume rate — no stored distribution to rank against",
      confidence: "UNKNOWN",
      because: "no-distribution",
    });

    expect(
      takesAFinding(
        createUnevidencedFinding(
          {
            type: "VOLUME_RATE",
            claim: "Volume rate — no stored distribution to rank against",
            because: "no-distribution",
          },
          STAMP,
        ),
      ),
    ).toBe("Volume rate — no stored distribution to rank against");
  });
});

describe("createUnevidencedFinding", () => {
  it("carries the refusal word, UNKNOWN, and no evidence member at all", () => {
    const finding = createUnevidencedFinding(
      {
        type: "VOLUME_RATE",
        claim: "Volume rate — no stored distribution to rank against",
        because: "no-distribution",
      },
      STAMP,
    );

    expect(finding.evidenced).toBe(false);
    expect(finding.confidence).toBe("UNKNOWN");
    expect(finding.because).toBe("no-distribution");

    // **Never `evidence: []`.** An empty array is a constant and a branch
    // away from the defect the evidenced type exists to forbid, and a surface
    // reading `.length` off one would draw *no evidence gathered* for a step
    // that gathered nothing because there was nothing to gather. AC 9's own
    // *carries nothing it did not actually read*, at the type level.
    expect("evidence" in finding).toBe(false);
  });

  it("does NOT accept a confidence other than UNKNOWN", () => {
    createUnevidencedFinding(
      {
        type: "VOLUME_RATE",
        claim: "Volume rate — no stored distribution to rank against",
        because: "no-distribution",
        // @ts-expect-error AC 3's rule lives in the type: a refused outcome
        // cannot be minted as anything but `UNKNOWN`, so this mint takes no
        // confidence argument at all.
        confidence: "SUPPORTED",
      },
      STAMP,
    );
  });
});

describe("what the brand does NOT prove", () => {
  it("permits a claim that contradicts its own evidence — the guarantee is about the MODULE, not the value", () => {
    // **`composite-score.test.ts`' own precedent, copied in wording as well
    // as in shape, and it is here so the type guarantee is never
    // over-trusted.**
    //
    // The brand is a compile error about which module minted the value.
    // TypeScript cannot prove that the sentence in `claim` states the figure
    // the evidence was read from — that is a TEST, which each tool's own
    // `toFinding` suite holds, and nothing more. Two halves, and they are not
    // the same half.
    //
    // Demonstrated rather than asserted in prose: a mint with a claim about
    // one security and evidence about another succeeds, and the type system
    // is silent.
    const lying = createEvidencedFinding(
      {
        type: "PRICE_OBSERVATION",
        claim: "Traded at 1.00 on 1 share in the latest bar",
        confidence: "CONFIRMED",
        evidence: [{ ...OBSERVATION, security: toTicker("AAPL") }],
      },
      STAMP,
    );

    expect(lying.claim).toContain("1.00");
    expect(lying.evidence[0].security).toBe("AAPL");
    // And `CONFIRMED` — a level this epic has no producer for — is accepted
    // by the mint too. The rule that keeps it off the wire is each tool's
    // own confidence mapping, which is a test.
    expect(lying.confidence).toBe("CONFIRMED");
  });

  it("does not enforce the claim ceiling at the mint, and that is deliberate", () => {
    // The mint is reached from inside the orchestrator's own `try`, so a
    // thrown `RangeError` here would kill a whole run because a refusal
    // sentence was one character too long. The ceiling is asserted in each
    // tool's own unit tests instead — against the producers, which is where a
    // long claim is actually written.
    const long = createUnevidencedFinding(
      {
        type: "PRICE_MOVE",
        claim: "x".repeat(CLAIM_CEILING + 1),
        because: "nothing-observed",
      },
      STAMP,
    );

    expect(long.claim.length).toBeGreaterThan(CLAIM_CEILING);
  });
});

describe("toWireFinding", () => {
  it("encodes an evidenced finding with its evidence inline and its instants as strings", () => {
    const wire = toWireFinding(
      createEvidencedFinding(
        {
          type: "PRICE_OBSERVATION",
          claim: "Traded at 184.52 on 12,480 shares in the latest bar",
          confidence: "SUPPORTED",
          evidence: [OBSERVATION],
        },
        STAMP,
      ),
    );

    expect(wire).toStrictEqual({
      evidenced: true,
      id: "finding-1",
      stepId: "step-1",
      type: "PRICE_OBSERVATION",
      claim: "Traded at 184.52 on 12,480 shares in the latest bar",
      confidence: "SUPPORTED",
      evidence: [
        {
          evidenceId: "finding-1:0",
          kind: "market_observation",
          source: "alpaca:iex",
          observedAt: "2026-11-23T14:00:00.000Z",
          retrievedAt: "2026-11-23T14:01:00.500Z",
          security: "NVDA",
          rawData: "current-market-state:NVDA",
        },
      ],
    });
  });

  it("encodes a refusal with `because` and no `evidence` key on the wire", () => {
    const wire = toWireFinding(
      createUnevidencedFinding(
        {
          type: "VOLUME_RATE",
          claim: "Volume rate — no stored distribution to rank against",
          because: "no-distribution",
        },
        STAMP,
      ),
    );

    expect(wire).toStrictEqual({
      evidenced: false,
      id: "finding-1",
      stepId: "step-1",
      type: "VOLUME_RATE",
      claim: "Volume rate — no stored distribution to rank against",
      confidence: "UNKNOWN",
      because: "no-distribution",
    });
  });

  it("carries a comparator across both arms, and omits the key entirely where there is none", () => {
    // **Task 8.5.1.** `comparedWith` is sent field by field on both arms
    // rather than only the one with a producer: this mapper describes the
    // type, and an arm that silently could not express a field is where the
    // next producer's value goes missing with nothing on the wire saying so.
    const compared = toWireFinding(
      createEvidencedFinding(
        {
          type: "RETURN_CORRELATION",
          claim: "Positive co-movement with SPY — 48 anchors, 60 sessions",
          confidence: "SUPPORTED",
          comparedWith: toTicker("SPY"),
          evidence: [OBSERVATION],
        },
        STAMP,
      ),
    );

    expect(compared.comparedWith).toBe("SPY");

    // And the four kinds that compare nothing: the key is ABSENT, never
    // `null` and never `undefined`-as-present — ADR 0029 at the field level,
    // exactly as `observedAt` is handled one type over, and different types
    // under `exactOptionalPropertyTypes`.
    const plain = toWireFinding(
      createEvidencedFinding(
        {
          type: "PRICE_OBSERVATION",
          claim: "Traded at 184.52 on 12,480 shares in the latest bar",
          confidence: "SUPPORTED",
          evidence: [OBSERVATION],
        },
        STAMP,
      ),
    );

    expect("comparedWith" in plain).toBe(false);

    // The refusal arm, which has no producer today and must still not invent
    // one — `createUnevidencedFinding` takes no comparator at all, so this is
    // the mint's own guarantee read off the wire.
    const refusal = toWireFinding(
      createUnevidencedFinding(
        {
          type: "RELATIVE_MOVE",
          claim: "Sector comparison — no five-minute move to compare",
          because: "no-subject-move",
        },
        STAMP,
      ),
    );

    expect("comparedWith" in refusal).toBe(false);
  });

  it("carries no symbol-keyed brand through JSON, which is why there is no reader", () => {
    // The brand dies at `JSON.parse` and is never restored — unlike
    // `AnomalyScore`, which has `readAnomalyScore`. The browser declares its
    // own wire shape and reads three fields; AC 2's guarantee is a BACKEND
    // guarantee. Asserted rather than left in a docblock.
    const wire = toWireFinding(
      createEvidencedFinding(
        {
          type: "PRICE_OBSERVATION",
          claim: "Traded at 184.52 on 12,480 shares in the latest bar",
          confidence: "SUPPORTED",
          evidence: [OBSERVATION],
        },
        STAMP,
      ),
    );

    const round = JSON.parse(JSON.stringify(wire)) as Record<string, unknown>;
    expect(Object.getOwnPropertySymbols(round)).toHaveLength(0);
    expect(Object.keys(round).sort()).toStrictEqual([
      "claim",
      "confidence",
      "evidence",
      "evidenced",
      "id",
      "stepId",
      "type",
    ]);
  });
});

describe("createSynthesisFinding", () => {
  const SOURCES = [
    toFindingId("finding-price"),
    toFindingId("finding-group"),
  ] as const;

  it("carries the claim, a real confidence and its sources — with no stepId and no evidence", () => {
    const finding = createSynthesisFinding(
      {
        claim:
          "Semiconductors & Semiconductor Equipment — " +
          "the five-minute move ran with its day",
        confidence: "POSSIBLE",
        sourceFindingIds: SOURCES,
      },
      { findingId: toFindingId("finding-8") },
    );

    expect(finding.composed).toBe(true);
    expect(finding.id).toBe("finding-8");
    expect(finding.confidence).toBe("POSSIBLE");
    expect(finding.sourceFindingIds).toStrictEqual([
      "finding-price",
      "finding-group",
    ]);
    // **No step and no evidence, as ABSENCES rather than as empty values** —
    // the two facts that make this arm a different shape rather than the
    // others with fields blanked.
    expect("stepId" in finding).toBe(false);
    expect("evidence" in finding).toBe(false);
    expect("evidenced" in finding).toBe(false);
    expect("because" in finding).toBe(false);
    expect("type" in finding).toBe(false);
  });

  it("does NOT typecheck with an empty source tuple", () => {
    createSynthesisFinding(
      {
        claim: "a claim",
        confidence: "UNKNOWN",
        // @ts-expect-error — a sourceless synthesis is untypeable, which is
        // the branded convention's own rule 2 and the whole reason the field
        // is `[FindingId, ...FindingId[]]` rather than an array.
        sourceFindingIds: [],
      },
      { findingId: toFindingId("finding-9") },
    );

    expect(true).toBe(true);
  });

  it("refuses a stepId written at the call site, and CANNOT READ one handed in", () => {
    // **Two halves, and the second is the load-bearing one.**
    //
    // A `stepId` spelled in the stamp literal is an excess-property error —
    // that is the defect Story 8.6's Gate 1 named, written the obvious way.
    createSynthesisFinding(
      {
        claim: "a claim",
        confidence: "UNKNOWN",
        sourceFindingIds: SOURCES,
      },
      // @ts-expect-error — `Pick<FindingStamp, "findingId">` has no `stepId`.
      { findingId: toFindingId("finding-9"), stepId: toStepId("step-1") },
    );

    // **But a whole `FindingStamp` held in a VARIABLE is assignable to the
    // narrowed type** — structural typing, since the excess-property check
    // fires only on a fresh literal. So the narrowing is not a wall at the
    // boundary; what it buys is that the mint's own body cannot **read** a
    // `stepId` at all, and therefore cannot write one onto the finding
    // whatever a caller passes. `pnpm invariants`'
    // `a-finding-names-a-step-that-was-started` is what keeps that narrowing
    // in place, and its second clause (one `StepId` mint in the whole shipped
    // backend) is what closes the route this line leaves open.
    const composed = createSynthesisFinding(
      {
        claim: "a claim",
        confidence: "UNKNOWN",
        sourceFindingIds: SOURCES,
      },
      STAMP,
    );

    expect("stepId" in composed).toBe(false);
  });
});

describe("the composed confidence", () => {
  it("is NEVER stronger than its weakest input on the rung that matters", () => {
    // **The named test Done-when 3 asks for, and it asserts the two clauses
    // that are exactly true rather than the loose sentence.**
    //
    // `CONFIDENCE_LEVELS` is ordered strongest first, so a lower index is a
    // stronger claim. Two things hold over the whole 4×4 table: nothing
    // reaches `CONFIRMED` (reserved for Epic 9's primary sources), and
    // `SUPPORTED` requires BOTH sources at `SUPPORTED` or better — a
    // composition cannot manufacture evidence neither source had.
    //
    // The one cell where AC 4's enumeration and its own *never stronger than
    // its weakest input* sentence differ is asserted below rather than
    // smoothed over.
    const rank = (level: Confidence) => CONFIDENCE_LEVELS.indexOf(level);

    for (const first of CONFIDENCE_LEVELS) {
      for (const second of CONFIDENCE_LEVELS) {
        const composed = synthesisConfidence(first, second);
        expect(composed).not.toBe("CONFIRMED");
        if (composed === "SUPPORTED") {
          expect(rank(first)).toBeLessThanOrEqual(rank("SUPPORTED"));
          expect(rank(second)).toBeLessThanOrEqual(rank("SUPPORTED"));
        }
      }
    }
  });

  it("answers AC 4's three enumerated cases", () => {
    expect(synthesisConfidence("SUPPORTED", "SUPPORTED")).toBe("SUPPORTED");
    // Exactly one settled with a figure — the other refused.
    expect(synthesisConfidence("SUPPORTED", "UNKNOWN")).toBe("POSSIBLE");
    expect(synthesisConfidence("UNKNOWN", "SUPPORTED")).toBe("POSSIBLE");
    // Both refused, which is CI's and every zero-bar store's state for the
    // price source and therefore the common one on a gated machine.
    expect(synthesisConfidence("UNKNOWN", "UNKNOWN")).toBe("UNKNOWN");
  });

  it("is SYMMETRIC, so which source is read first cannot change the answer", () => {
    for (const first of CONFIDENCE_LEVELS) {
      for (const second of CONFIDENCE_LEVELS) {
        expect(synthesisConfidence(first, second)).toBe(
          synthesisConfidence(second, first),
        );
      }
    }
  });

  it("is total over the vocabulary in both positions", () => {
    // A fifth level is already a compile error (`satisfies Record<Confidence,
    // Record<Confidence, Confidence>>`); this is the runtime half, which
    // catches a member declared and then deleted from one inner record.
    expect(Object.keys(SYNTHESIS_CONFIDENCE).sort()).toStrictEqual(
      [...CONFIDENCE_LEVELS].sort(),
    );
    for (const row of Object.values(SYNTHESIS_CONFIDENCE)) {
      expect(Object.keys(row).sort()).toStrictEqual(
        [...CONFIDENCE_LEVELS].sort(),
      );
    }
  });
});

const SOURCE_IDS = [
  toFindingId("finding-price"),
  toFindingId("finding-group"),
] as const;

describe("toWireFinding, the composed arm", () => {
  it("sends `composed` and the sources, and no step-bound field at all", () => {
    const wire = toWireFinding(
      createSynthesisFinding(
        {
          claim: "Capital Goods — the five-minute move ran with its day",
          confidence: "POSSIBLE",
          sourceFindingIds: SOURCE_IDS,
        },
        { findingId: toFindingId("finding-8") },
      ),
    );

    const round = JSON.parse(JSON.stringify(wire)) as Record<string, unknown>;
    expect(Object.getOwnPropertySymbols(round)).toHaveLength(0);
    // **No `evidenced` key**, which is the point of the discriminant: a third
    // truthy value would have had the four shipped `!finding.evidenced` reading
    // sites answer *this one is evidenced* for a finding carrying none. (A
    // deploy-window argument stood here for one commit and was struck — see
    // `toWireFinding`'s own docblock for why both halves of it were false.)
    expect(Object.keys(round).sort()).toStrictEqual([
      "claim",
      "composed",
      "confidence",
      "id",
      "sourceFindingIds",
    ]);
    expect(round.sourceFindingIds).toStrictEqual([
      "finding-price",
      "finding-group",
    ]);
  });
});
