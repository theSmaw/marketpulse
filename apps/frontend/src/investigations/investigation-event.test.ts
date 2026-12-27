import { describe, expect, it } from "vitest";

import { readInvestigationEvent } from "./investigation-event.js";

import type { WireInvestigationEvent } from "./investigation-event.js";

// Every one of the six shapes this story emits, plus the two "never throw"
// paths: `unreadable` for something malformed, `unsupported` for a type
// this bundle has never heard of — `market-stream-protocol.ts`'s own
// `DecodedMessage` precedent, carried over rather than re-argued.

describe("readInvestigationEvent", () => {
  it("decodes INVESTIGATION_STARTED", () => {
    const decoded = readInvestigationEvent({
      type: "INVESTIGATION_STARTED",
      seq: 1,
      investigationId: "inv-1",
      investigation: {
        id: "inv-1",
        title: "Investigate NVDA",
        subjectSymbols: ["NVDA"],
      },
    });

    expect(decoded).toStrictEqual({
      kind: "event",
      event: {
        type: "INVESTIGATION_STARTED",
        seq: 1,
        investigationId: "inv-1",
        investigation: {
          id: "inv-1",
          title: "Investigate NVDA",
          subjectSymbols: ["NVDA"],
        },
      },
    });
  });

  it("decodes STEP_STARTED", () => {
    const decoded = readInvestigationEvent({
      type: "STEP_STARTED",
      seq: 2,
      investigationId: "inv-1",
      stepId: "step-1",
      description: "Measure move",
      tool: "get_security_snapshot",
      startedAt: "2026-11-16T14:00:00.000Z",
    });

    expect(decoded.kind).toBe("event");
  });

  it("decodes TOOL_CALL_STARTED", () => {
    const decoded = readInvestigationEvent({
      type: "TOOL_CALL_STARTED",
      seq: 3,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "get_security_snapshot",
    });

    expect(decoded.kind).toBe("event");
  });

  it("decodes TOOL_CALL_COMPLETED with an ok outcome", () => {
    const decoded = readInvestigationEvent({
      type: "TOOL_CALL_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "get_security_snapshot",
      durationMs: 12,
      outcome: { kind: "ok", value: { symbol: "NVDA" } },
    });

    expect(decoded).toStrictEqual({
      kind: "event",
      event: {
        type: "TOOL_CALL_COMPLETED",
        seq: 4,
        investigationId: "inv-1",
        stepId: "step-1",
        tool: "get_security_snapshot",
        durationMs: 12,
        outcome: { kind: "ok", value: { symbol: "NVDA" } },
      },
    });
  });

  it("decodes TOOL_CALL_COMPLETED with a refused outcome", () => {
    const decoded = readInvestigationEvent({
      type: "TOOL_CALL_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "get_security_snapshot",
      durationMs: 0,
      outcome: { kind: "refused", reason: "nothing-observed" },
    });

    expect(decoded.kind).toBe("event");
  });

  it("decodes TOOL_CALL_COMPLETED with an inapplicable outcome, carrying `because`", () => {
    // **Task 7.2.4, and the defect this test exists for.** `readToolOutcome`
    // is a closed whitelist and an unhandled `kind` makes the WHOLE event
    // `unreadable`, which `use-investigation.ts` then silently ignores — so
    // before the branch existed, the first `inapplicable` outcome this
    // product ever produced was dropped on the floor with every other test
    // still green. `compare_securities` answers this for all fifteen
    // landmark securities, on every store including CI's.
    const decoded = readInvestigationEvent({
      type: "TOOL_CALL_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 0,
      outcome: { kind: "inapplicable", because: "is-benchmark" },
    });

    expect(decoded).toStrictEqual({
      kind: "event",
      event: {
        type: "TOOL_CALL_COMPLETED",
        seq: 4,
        investigationId: "inv-1",
        stepId: "step-1",
        tool: "compare_securities",
        durationMs: 0,
        outcome: { kind: "inapplicable", because: "is-benchmark" },
      },
    });
  });

  it("refuses an inapplicable outcome that spells `reason` instead of `because`", () => {
    // The field name is the decision (`packages/shared/src/investigation.ts`'s
    // own `ToolOutcome` docblock): a frame that flattened the third kind onto
    // a refusal's own field fails to decode here rather than reaching a
    // reader as *unavailable*, which would invite them to wait for something
    // that will never arrive.
    const decoded = readInvestigationEvent({
      type: "TOOL_CALL_COMPLETED",
      seq: 4,
      investigationId: "inv-1",
      stepId: "step-1",
      tool: "compare_securities",
      durationMs: 0,
      outcome: { kind: "inapplicable", reason: "is-benchmark" },
    });

    expect(decoded).toStrictEqual({
      kind: "unreadable",
      reason: "malformed TOOL_CALL_COMPLETED",
    });
  });

  it("decodes STEP_COMPLETED", () => {
    const decoded = readInvestigationEvent({
      type: "STEP_COMPLETED",
      seq: 5,
      investigationId: "inv-1",
      stepId: "step-1",
      status: "completed",
      durationMs: 12,
    });

    expect(decoded.kind).toBe("event");
  });

  it("decodes INVESTIGATION_COMPLETED", () => {
    const decoded = readInvestigationEvent({
      type: "INVESTIGATION_COMPLETED",
      seq: 6,
      investigationId: "inv-1",
      status: "completed",
      completedAt: "2026-11-16T14:00:00.012Z",
      stepCount: 1,
    });

    expect(decoded.kind).toBe("event");
  });

  it("answers unsupported for a type this bundle does not know, never throwing", () => {
    // **`FINDING_CREATED` until Task 7.3.1, when this bundle learnt it.** The
    // subject of the test is the `unsupported` ARM, not that one particular
    // name is unknown — so the furnished type is a name no story has ever
    // shipped, which is the state a tab left open across a deploy is really
    // in. `EVIDENCE_ADDED` is the honest choice: it is in the shared
    // `INVESTIGATION_EVENT_TYPES` vocabulary and deliberately carries no
    // payload until the story where evidence can be pinned with no attached
    // finding.
    expect(
      readInvestigationEvent({
        type: "EVIDENCE_ADDED",
        seq: 7,
        investigationId: "inv-1",
      }),
    ).toStrictEqual({ kind: "unsupported", type: "EVIDENCE_ADDED" });
  });

  it("answers unreadable for something that is not an object, never throwing", () => {
    expect(readInvestigationEvent("not an object")).toMatchObject({
      kind: "unreadable",
    });
    expect(readInvestigationEvent(null)).toMatchObject({
      kind: "unreadable",
    });
    expect(readInvestigationEvent(undefined)).toMatchObject({
      kind: "unreadable",
    });
  });

  it("answers unreadable for a known type missing a required field", () => {
    expect(
      readInvestigationEvent({
        type: "STEP_STARTED",
        seq: 2,
        investigationId: "inv-1",
        // `stepId` missing.
        description: "Measure move",
        tool: "get_security_snapshot",
        startedAt: "2026-11-16T14:00:00.000Z",
      }),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("answers unreadable for a non-finite seq", () => {
    expect(
      readInvestigationEvent({
        type: "TOOL_CALL_STARTED",
        seq: Number.NaN,
        investigationId: "inv-1",
        stepId: "step-1",
        tool: "get_security_snapshot",
      }),
    ).toMatchObject({ kind: "unreadable" });
  });
});

describe("readInvestigationEvent — FINDING_CREATED (Task 7.3.1)", () => {
  const frame = (finding: unknown) => ({
    type: "FINDING_CREATED",
    seq: 5,
    investigationId: "inv-1",
    finding,
  });

  // **This block was "decodes only the three fields the browser reads" until
  // 2026-12-15 (Task 8.2.2), and that assertion is now wrong BY DESIGN** — the
  // evidence it asserted was thrown away is the whole subject of Story 8.2. It
  // is rewritten rather than deleted, because what it was really holding is
  // still true and still worth holding: the finding's own `stepId` is the one
  // home for *which row*, and `id`/`type` stay undeclared because nothing in
  // this bundle reads either.
  it("decodes an evidenced finding with every field an item can carry", () => {
    const decoded = readInvestigationEvent(
      frame({
        evidenced: true,
        id: "finding-1",
        stepId: "step-1",
        type: "PRICE_MOVE",
        claim: "−4.20% over 5 min — 94th of 4,620",
        confidence: "SUPPORTED",
        evidence: [
          {
            evidenceId: "finding-1:0",
            kind: "market_observation",
            source: "alpaca:iex",
            observedAt: "2026-11-23T14:01:00.000Z",
            retrievedAt: "2026-11-23T14:01:00.500Z",
            method: "pearsonCorrelation",
            security: "NVDA",
            rawData: "trailing-window:NVDA",
          },
        ],
      }),
    );

    // **`id` and `type` are DECLARED and kept since 2026-12-21 (Task 8.5.1)**,
    // where this comment used to say they were on the wire and read by
    // nothing — the condition it named (a reader) fired, and Story 8.5's chart
    // is it. `comparedWith` is absent here because a `PRICE_MOVE` compares
    // nothing, which is asserted on its own below rather than only implied by
    // this `toStrictEqual`.
    expect(decoded).toStrictEqual({
      kind: "event",
      event: {
        type: "FINDING_CREATED",
        seq: 5,
        investigationId: "inv-1",
        finding: {
          id: "finding-1",
          type: "PRICE_MOVE",
          stepId: "step-1",
          claim: "−4.20% over 5 min — 94th of 4,620",
          confidence: "SUPPORTED",
          evidenced: true,
          evidence: [
            {
              evidenceId: "finding-1:0",
              kind: "market_observation",
              source: "alpaca:iex",
              observedAt: "2026-11-23T14:01:00.000Z",
              retrievedAt: "2026-11-23T14:01:00.500Z",
              method: "pearsonCorrelation",
              security: "NVDA",
              rawData: "trailing-window:NVDA",
            },
          ],
        },
      },
    });
  });

  it("keeps an absent observedAt, method and security ABSENT, never present-as-undefined", () => {
    // **The real breadth item from this machine's own run** (Task 8.2.1's
    // verbatim transcript): `market-overview-pass`, three absent optionals,
    // and it is the only evidenced finding any machine here can produce. The
    // assertion is `in`, never `=== undefined`: under
    // `exactOptionalPropertyTypes` those are different types, and a surface
    // drawing a dash for a fabricated instant is exactly what ADR 0029
    // forbids.
    const decoded = readInvestigationEvent(
      frame({
        evidenced: true,
        id: "finding-5",
        stepId: "step-5",
        type: "MARKET_BREADTH",
        claim: "334 up, 165 down, 2 flat of 501 measured on 2026-09-11",
        confidence: "SUPPORTED",
        evidence: [
          {
            evidenceId: "finding-5:0",
            kind: "market_observation",
            source: "market-overview-pass",
            retrievedAt: "2026-12-15T06:39:08.174Z",
            rawData: "market-overview-pass:breadth",
          },
        ],
      }),
    );

    expect(decoded.kind).toBe("event");
    if (decoded.kind !== "event") return;
    const { finding } = decoded.event as Extract<
      WireInvestigationEvent,
      { type: "FINDING_CREATED" }
    >;
    if ("composed" in finding) throw new Error("a composed finding");
    expect(finding.evidenced).toBe(true);
    if (!finding.evidenced) return;

    const [item] = finding.evidence;
    expect(item).toStrictEqual({
      evidenceId: "finding-5:0",
      kind: "market_observation",
      source: "market-overview-pass",
      retrievedAt: "2026-12-15T06:39:08.174Z",
      rawData: "market-overview-pass:breadth",
    });
    expect("observedAt" in item).toBe(false);
    expect("method" in item).toBe(false);
    expect("security" in item).toBe(false);
  });

  it("decodes an unevidenced finding's because word, with no evidence member at all", () => {
    const decoded = readInvestigationEvent(
      frame({
        evidenced: false,
        id: "finding-1",
        stepId: "step-1",
        type: "PRICE_OBSERVATION",
        claim: "Last price — nothing observed to measure",
        confidence: "UNKNOWN",
        because: "nothing-observed",
      }),
    );

    expect(decoded).toStrictEqual({
      kind: "event",
      event: {
        type: "FINDING_CREATED",
        seq: 5,
        investigationId: "inv-1",
        finding: {
          id: "finding-1",
          type: "PRICE_OBSERVATION",
          stepId: "step-1",
          claim: "Last price — nothing observed to measure",
          confidence: "UNKNOWN",
          evidenced: false,
          because: "nothing-observed",
        },
      },
    });
  });

  it("REFUSES an empty evidence array rather than reading it as nothing gathered", () => {
    // `readWorkspaceCommandOutcome`'s own rule, one type over: an empty tuple
    // is a malformed frame from a server this product wrote, and *gathered
    // nothing* is the `because` arm's sentence by name. The frame is otherwise
    // completely well-formed, so the empty array is the only thing under test.
    expect(
      readInvestigationEvent(
        frame({
          evidenced: true,
          id: "finding-1",
          stepId: "step-1",
          claim: "−4.20% over 5 min — 94th of 4,620",
          confidence: "SUPPORTED",
          evidence: [],
        }),
      ),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("REFUSES an evidenced arm whose item has no provenance in it", () => {
    // A malformed ITEM takes the whole arm down where an unrecognised `kind`
    // takes only the field — the asymmetry `readFindingEvidence` states: an
    // item with no `source`, `retrievedAt` or `rawData` is a provenance record
    // with no provenance in it, which is the fully-formed-record-about-nothing
    // shape ADR 0029 refuses.
    expect(
      readInvestigationEvent(
        frame({
          evidenced: true,
          id: "finding-1",
          stepId: "step-1",
          claim: "−4.20% over 5 min — 94th of 4,620",
          evidence: [{ evidenceId: "finding-1:0", kind: "market_observation" }],
        }),
      ),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("DROPS an evidence kind it does not recognise and keeps the item", () => {
    // The shipped confidence rule, one vocabulary over: an evidence row with a
    // real source, a real instant and a real reference is worth drawing with
    // no kind label, and discarding it would delete a figure's provenance over
    // a word a newer backend knows and this bundle does not.
    const decoded = readInvestigationEvent(
      frame({
        evidenced: true,
        id: "finding-1",
        stepId: "step-1",
        claim: "−4.20% over 5 min — 94th of 4,620",
        confidence: "SUPPORTED",
        evidence: [
          {
            evidenceId: "finding-1:0",
            kind: "sec_filing",
            source: "alpaca:sip",
            retrievedAt: "2026-11-23T14:01:00.500Z",
            rawData: "market_bars:NVDA",
          },
        ],
      }),
    );

    expect(decoded.kind).toBe("event");
    if (decoded.kind !== "event") return;
    const { finding } = decoded.event as Extract<
      WireInvestigationEvent,
      { type: "FINDING_CREATED" }
    >;
    if ("composed" in finding) throw new Error("a composed finding");
    if (!finding.evidenced) throw new Error("expected the evidenced arm");
    const [item] = finding.evidence;
    expect("kind" in item).toBe(false);
    expect(item.source).toBe("alpaca:sip");
    expect(item.rawData).toBe("market_bars:NVDA");
  });

  it("DROPS a confidence level it does not recognise and keeps the claim", () => {
    // `readReturnPercentile`'s own rule, one vocabulary over: a level a newer
    // backend knows and this bundle does not must not refuse a frame the
    // producer is being honest in — and must not take the claim down with
    // it. A row with a measured figure and no confidence mark is the same
    // honest-absence shape an `inapplicable` step already draws.
    // **The frame carries a real arm since Task 8.2.2** — it carried neither
    // before, which decoded fine while the finding was three fields and is a
    // malformed frame now that the discriminant is read. The subject of this
    // test is the confidence drop, so the rest of the frame is the honest
    // shape `toWireFinding` actually sends.
    const decoded = readInvestigationEvent(
      frame({
        id: "finding-1",
        stepId: "step-1",
        type: "PRICE_MOVE",
        claim: "−4.20% over 5 min — 94th of 4,620",
        confidence: "COROBORATED",
        evidenced: false,
        because: "too-few-samples",
      }),
    );

    expect(decoded).toStrictEqual({
      kind: "event",
      event: {
        type: "FINDING_CREATED",
        seq: 5,
        investigationId: "inv-1",
        finding: {
          id: "finding-1",
          type: "PRICE_MOVE",
          stepId: "step-1",
          claim: "−4.20% over 5 min — 94th of 4,620",
          evidenced: false,
          because: "too-few-samples",
        },
      },
    });
  });

  it("keeps the comparator a comparison finding names, as a plain string", () => {
    // **The whole point of Task 8.5.1** — until it landed, which security a
    // `RETURN_CORRELATION` claim was measured against existed only inside the
    // claim's own prose and inside an `Evidence.rawData` reference, and
    // parsing either is refused by name. A plain `string`, never a `Ticker`:
    // this layer compares the value and never constructs one, so importing the
    // branded type would claim a guarantee this bundle cannot make.
    const decoded = readInvestigationEvent(
      frame({
        evidenced: true,
        id: "finding-6",
        stepId: "step-6",
        type: "RETURN_CORRELATION",
        comparedWith: "SPY",
        claim: "Positive co-movement with SPY — 48 anchors, 60 sessions",
        confidence: "SUPPORTED",
        evidence: [
          {
            evidenceId: "finding-6:0",
            kind: "calculated_metric",
            source: "alpaca:sip",
            retrievedAt: "2026-12-15T06:39:08.174Z",
            method: "pearsonCorrelation",
            security: "NVDA",
            rawData: "market_bars:NVDA+SPY",
          },
        ],
      }),
    );

    expect(decoded.kind).toBe("event");
    if (decoded.kind !== "event") return;
    const { finding } = decoded.event as Extract<
      WireInvestigationEvent,
      { type: "FINDING_CREATED" }
    >;
    if ("composed" in finding) throw new Error("a composed finding");
    expect(finding.comparedWith).toBe("SPY");
    expect(finding.type).toBe("RETURN_CORRELATION");
    expect(finding.id).toBe("finding-6");
  });

  it("keeps an absent comparedWith ABSENT for a kind that compares nothing", () => {
    // Five of the seven kinds compare nothing, and the backend omits the key
    // rather than sending `null` — so a reader asks `"comparedWith" in
    // finding`. The assertion is `in`, never `=== undefined`: under
    // `exactOptionalPropertyTypes` those are different types, which is the
    // same rule the three absent evidence optionals above are asserted under.
    const decoded = readInvestigationEvent(
      frame({
        evidenced: false,
        id: "finding-4",
        stepId: "step-4",
        type: "MARKET_BREADTH",
        claim: "Market breadth — nothing observed to count",
        confidence: "UNKNOWN",
        because: "nothing-observed",
      }),
    );

    expect(decoded.kind).toBe("event");
    if (decoded.kind !== "event") return;
    const { finding } = decoded.event as Extract<
      WireInvestigationEvent,
      { type: "FINDING_CREATED" }
    >;
    expect("comparedWith" in finding).toBe(false);
  });

  it("DROPS a finding type it does not recognise and keeps the claim", () => {
    // **Drop the field, keep the row** — `isConfidence`'s own shipped rule,
    // and deliberately NOT `readFindingEvidence`'s neighbouring
    // refuse-the-arm treatment, which looks identical in that file and is not.
    // A claim kind a newer backend knows and this bundle does not leaves a
    // measured figure, a real confidence level and a real claim entirely
    // intact; refusing the frame would delete all of that over a label whose
    // only consequence here is a chart stating an absence.
    const decoded = readInvestigationEvent(
      frame({
        evidenced: false,
        id: "finding-7",
        stepId: "step-7",
        type: "SECTOR_BREADTH",
        comparedWith: "XLK",
        claim: "Sector comparison — no five-minute move to compare",
        confidence: "UNKNOWN",
        because: "no-subject-move",
      }),
    );

    expect(decoded.kind).toBe("event");
    if (decoded.kind !== "event") return;
    const { finding } = decoded.event as Extract<
      WireInvestigationEvent,
      { type: "FINDING_CREATED" }
    >;
    expect("type" in finding).toBe(false);
    expect(finding.claim).toBe(
      "Sector comparison — no five-minute move to compare",
    );
    expect(finding.confidence).toBe("UNKNOWN");
    // The comparator survives the unrecognised kind, which is what makes the
    // drop narrow rather than cascading: it is a different field, honestly
    // sent, and a surface that cannot classify the claim can still name what
    // it was measured against.
    if ("composed" in finding) throw new Error("a composed finding");
    expect(finding.comparedWith).toBe("XLK");
  });

  it("decodes the composed arm, which carries no stepId and no type at all (Task 8.6.3)", () => {
    const decoded = readInvestigationEvent(
      frame({
        composed: true,
        id: "finding-8",
        claim:
          "Semiconductors & Semiconductor Equipment — the price move set" +
          " against its breadth",
        confidence: "POSSIBLE",
        sourceFindingIds: ["finding-2", "finding-6"],
      }),
    );

    expect(decoded.kind).toBe("event");
    if (decoded.kind !== "event") return;
    const { finding } = decoded.event as Extract<
      WireInvestigationEvent,
      { type: "FINDING_CREATED" }
    >;
    if (!("composed" in finding)) throw new Error("not the composed arm");
    expect(finding.sourceFindingIds).toStrictEqual(["finding-2", "finding-6"]);
    expect(finding.confidence).toBe("POSSIBLE");
    // **Absent, never present-as-undefined**, which is the whole reason the
    // step-bound facts are a separate interface: the required-field check for
    // `stepId` would otherwise refuse a well-formed composed frame.
    expect("stepId" in finding).toBe(false);
    expect("type" in finding).toBe(false);
    expect("evidenced" in finding).toBe(false);
  });

  it("refuses a composed frame with an empty or unreadable source list", () => {
    // An empty array is a malformed frame from a server this product wrote —
    // the domain tuple makes *a synthesis with no sources* untypeable — not a
    // block saying it rests on nothing, which is ADR 0029's fully-formed claim
    // about nothing.
    for (const sourceFindingIds of [[], ["finding-2", ""], ["finding-2", 7]]) {
      expect(
        readInvestigationEvent(
          frame({
            composed: true,
            id: "finding-8",
            claim: "A composed claim",
            confidence: "POSSIBLE",
            sourceFindingIds,
          }),
        ),
      ).toMatchObject({ kind: "unreadable" });
    }
  });

  it("answers unreadable for a missing finding, a missing id, a missing stepId, an empty claim or no arm at all", () => {
    expect(readInvestigationEvent(frame(undefined))).toMatchObject({
      kind: "unreadable",
    });
    expect(readInvestigationEvent(frame({ claim: "something" }))).toMatchObject(
      { kind: "unreadable" },
    );
    // **A missing `id`, on an otherwise complete frame** (Task 8.5.1) — the
    // field is required rather than dropped, unlike `type` beside it, because
    // the backend has sent one on every finding it has ever minted and a
    // surface addressing a selected finding cannot fall back to a position in
    // a list that re-orders. Every other clause below now carries an `id` for
    // the reason this repository states about breaks: an assertion that goes
    // red for a second reason proves nothing about the first.
    expect(
      readInvestigationEvent(
        frame({
          evidenced: false,
          stepId: "step-1",
          claim: "A claim",
          because: "nothing-observed",
        }),
      ),
    ).toMatchObject({ kind: "unreadable" });
    expect(
      readInvestigationEvent(frame({ id: "finding-1", claim: "something" })),
    ).toMatchObject({ kind: "unreadable" });
    expect(
      readInvestigationEvent(
        frame({ id: "finding-1", stepId: "step-1", claim: "" }),
      ),
    ).toMatchObject({ kind: "unreadable" });
    // **No `evidenced` discriminant at all** (Task 8.2.2) — `toWireFinding`
    // sends one on both arms precisely so a browser need not infer the arm
    // from which field is present, so a frame without one is malformed rather
    // than a third "we do not know" state for every surface to branch on.
    expect(
      readInvestigationEvent(
        frame({
          id: "finding-1",
          stepId: "step-1",
          claim: "A claim",
          confidence: "SUPPORTED",
        }),
      ),
    ).toMatchObject({ kind: "unreadable" });
    // And an unevidenced arm with no word in it.
    expect(
      readInvestigationEvent(
        frame({
          id: "finding-1",
          stepId: "step-1",
          claim: "A claim",
          evidenced: false,
        }),
      ),
    ).toMatchObject({ kind: "unreadable" });
  });
});

describe("readInvestigationEvent — STEP_FAILED (Task 7.5.1)", () => {
  it("decodes one step's own failure, in the same change as the serialiser case", () => {
    // `every-serialised-event-type-has-a-decoder-case` is what makes this a
    // rule rather than a habit: a type the backend serialises and this bundle
    // has no case for decodes as `unsupported` and is dropped without a word,
    // and the drop LOOKS correct (it is the arm written for a frame from a
    // type this bundle predates).
    expect(
      readInvestigationEvent({
        type: "STEP_FAILED",
        seq: 4,
        investigationId: "inv-1",
        stepId: "step-4",
        durationMs: 12,
        reason: "tool-threw",
      }),
    ).toStrictEqual({
      kind: "event",
      event: {
        type: "STEP_FAILED",
        seq: 4,
        investigationId: "inv-1",
        stepId: "step-4",
        durationMs: 12,
        reason: "tool-threw",
      },
    });
  });

  it("answers unreadable for a malformed one rather than throwing", () => {
    expect(
      readInvestigationEvent({
        type: "STEP_FAILED",
        seq: 4,
        investigationId: "inv-1",
        stepId: "step-4",
        // `durationMs` missing.
        reason: "tool-threw",
      }),
    ).toMatchObject({ kind: "unreadable" });
    expect(
      readInvestigationEvent({
        type: "STEP_FAILED",
        seq: 4,
        investigationId: "inv-1",
        stepId: "step-4",
        durationMs: 12,
        reason: "",
      }),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("keeps a reason word this bundle does not recognise rather than dropping the event", () => {
    // The reason is a closed vocabulary on the backend and a plain `string`
    // here, and nothing in this bundle reads it — the row's sentence is
    // composed from the step's own `description`. A newer backend's second
    // word must therefore not cost a reader the failed row itself, which is
    // `readInvestigationEvent`'s own confidence-level rule one field over.
    const decoded = readInvestigationEvent({
      type: "STEP_FAILED",
      seq: 4,
      investigationId: "inv-1",
      stepId: "step-4",
      durationMs: 12,
      reason: "a-word-from-a-later-story",
    });
    expect(decoded.kind).toBe("event");
  });
});

describe("readInvestigationEvent — INVESTIGATION_FAILED (the B2 repair)", () => {
  it("decodes the terminal failure event this bundle used to DROP", () => {
    // **A pre-existing defect, shipped since Task 7.2.1 and found while
    // shaping this story's event-type/decoder-parity invariant.** With no
    // case here, a thrown tool decoded as `unsupported`, the stream then
    // ended with no terminal event the reducer had seen, and the row drew
    // the dropped-connection sentence — a run that failed reported as a
    // network fault.
    expect(
      readInvestigationEvent({
        type: "INVESTIGATION_FAILED",
        seq: 7,
        investigationId: "inv-1",
        status: "failed",
        failedAt: "2026-11-23T14:01:00.012Z",
        stepCount: 2,
      }),
    ).toStrictEqual({
      kind: "event",
      event: {
        type: "INVESTIGATION_FAILED",
        seq: 7,
        investigationId: "inv-1",
        status: "failed",
        failedAt: "2026-11-23T14:01:00.012Z",
        stepCount: 2,
      },
    });
  });

  it("answers unreadable for a malformed one rather than throwing", () => {
    expect(
      readInvestigationEvent({
        type: "INVESTIGATION_FAILED",
        seq: 7,
        investigationId: "inv-1",
        status: "failed",
        // `failedAt` missing.
        stepCount: 2,
      }),
    ).toMatchObject({ kind: "unreadable" });
  });
});

// --------------------------------------------------------------------------
// Task 7.4.1 — invariant 2's own event
// --------------------------------------------------------------------------

describe("readInvestigationEvent — WORKSPACE_COMMAND", () => {
  const frame = (outcome: unknown) => ({
    type: "WORKSPACE_COMMAND",
    seq: 9,
    investigationId: "inv-1",
    stepId: "step-4",
    outcome,
  });

  const PERMITTED = {
    kind: "permitted",
    command: {
      type: "highlightNodes",
      symbols: ["AMD", "XLK"],
      relations: ["sector_membership", "return_correlation"],
      subject: "NVDA",
    },
  };

  it("decodes a permitted highlight", () => {
    expect(readInvestigationEvent(frame(PERMITTED))).toStrictEqual({
      kind: "event",
      event: {
        type: "WORKSPACE_COMMAND",
        seq: 9,
        investigationId: "inv-1",
        stepId: "step-4",
        outcome: PERMITTED,
      },
    });
  });

  it("decodes the REFUSED arm rather than dropping it", () => {
    // A refusal is ADR 0029's first-class, countable outcome; a decoder that
    // dropped it would make the one thing the permission stage exists to
    // produce invisible above the server's own stderr.
    expect(
      readInvestigationEvent(
        frame({ kind: "refused", because: "symbol-has-no-placement" }),
      ),
    ).toMatchObject({
      kind: "event",
      event: {
        outcome: { kind: "refused", because: "symbol-has-no-placement" },
      },
    });
  });

  it("refuses a refusal spelled `reason` rather than `because`", () => {
    expect(
      readInvestigationEvent(
        frame({ kind: "refused", reason: "symbol-has-no-placement" }),
      ),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("refuses an EMPTY highlight — a fully-formed claim about zero nodes", () => {
    expect(
      readInvestigationEvent(
        frame({ ...PERMITTED, command: { ...PERMITTED.command, symbols: [] } }),
      ),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("refuses a highlight with no relations — one the note cannot explain", () => {
    expect(
      readInvestigationEvent(
        frame({
          ...PERMITTED,
          command: { ...PERMITTED.command, relations: [] },
        }),
      ),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("refuses an unknown command type inside a permitted outcome", () => {
    expect(
      readInvestigationEvent(
        frame({
          ...PERMITTED,
          command: { ...PERMITTED.command, type: "openPriceChart" },
        }),
      ),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("refuses an outcome kind it does not know", () => {
    expect(readInvestigationEvent(frame({ kind: "deferred" }))).toMatchObject({
      kind: "unreadable",
    });
  });

  it("never throws on anything in the outcome slot", () => {
    for (const outcome of [undefined, null, 7, "permitted", [], {}]) {
      expect(() => readInvestigationEvent(frame(outcome))).not.toThrow();
    }
  });
});

// --------------------------------------------------------------------------
// Task 7.5.2 — a reader's Stop, as the third terminal event
// --------------------------------------------------------------------------

describe("readInvestigationEvent — INVESTIGATION_CANCELLED (Task 7.5.2)", () => {
  const CANCELLED = {
    type: "INVESTIGATION_CANCELLED",
    seq: 9,
    investigationId: "inv-1",
    status: "cancelled",
    cancelledAt: "2026-11-30T14:01:00.024Z",
    completedStepCount: 2,
    failedStepCount: 1,
    notRunStepCount: 3,
  };

  it("decodes the whole frame, counts included", () => {
    // **Added in the same change as the backend's serialiser case**, which is
    // the lesson `INVESTIGATION_FAILED` above cost once already — and with one
    // consequence of its own: this type IS terminal, so a bundle with no case
    // for it would decode the one frame that ends the stream as `unsupported`,
    // see no terminal event at all, and draw the dropped-connection sentence
    // over a run the reader stopped on purpose.
    expect(readInvestigationEvent(CANCELLED)).toStrictEqual({
      kind: "event",
      event: CANCELLED,
    });
  });

  it("answers unreadable rather than throwing when a count is missing", () => {
    const withoutCount: Record<string, unknown> = { ...CANCELLED };
    delete withoutCount.notRunStepCount;
    expect(readInvestigationEvent(withoutCount)).toMatchObject({
      kind: "unreadable",
    });
  });

  it("answers unreadable for a status literal it does not recognise", () => {
    expect(
      readInvestigationEvent({ ...CANCELLED, status: "stopped" }),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("answers unreadable for a missing instant", () => {
    expect(
      readInvestigationEvent({ ...CANCELLED, cancelledAt: "" }),
    ).toMatchObject({ kind: "unreadable" });
  });

  it("never throws on anything in a count slot", () => {
    for (const value of [undefined, null, "2", NaN, [], {}]) {
      expect(() =>
        readInvestigationEvent({ ...CANCELLED, completedStepCount: value }),
      ).not.toThrow();
    }
  });
});
