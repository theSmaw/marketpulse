import { describe, expect, it } from "vitest";

import {
  COMPOSITE_DOMINANCE,
  isAnomalyHistoryResponse,
} from "./anomaly-history-response.js";
import type {
  AnomalyHistoryPolicyPayload,
  AnomalyHistoryResponse,
  AnomalyHistorySessionPayload,
} from "./anomaly-history-response.js";
import { ANOMALY_BAND_FLOORS, FACTOR_WEIGHTS } from "./composite-score.js";

const POLICY: AnomalyHistoryPolicyPayload = {
  priceWeight: FACTOR_WEIGHTS.price,
  excessWeight: FACTOR_WEIGHTS.excess,
  volumeWeight: FACTOR_WEIGHTS.volume,
  elevatedFloor: ANOMALY_BAND_FLOORS.elevated,
  highFloor: ANOMALY_BAND_FLOORS.high,
  extremeFloor: ANOMALY_BAND_FLOORS.extreme,
};

const SCORED: AnomalyHistorySessionPayload = {
  observedAt: "2026-09-11T20:00:00.000Z",
  score: 61,
  band: "elevated",
  max: 75,
  dominant: "price",
  direction: "negative",
};

const UNSCORED: AnomalyHistorySessionPayload = {
  observedAt: "2026-09-10T20:00:00.000Z",
};

const BODY: AnomalyHistoryResponse = {
  symbol: "NVDA",
  sessions: [SCORED, UNSCORED],
  policy: POLICY,
  disagreed: 0,
  sessionCap: 60,
};

describe("COMPOSITE_DOMINANCE", () => {
  it("is the three factors plus the honest answer for a tie", () => {
    expect([...COMPOSITE_DOMINANCE]).toEqual([
      "price",
      "excess",
      "volume",
      "tied",
    ]);
  });
});

describe("isAnomalyHistoryResponse", () => {
  it("accepts a body with scored and unscored sessions", () => {
    expect(isAnomalyHistoryResponse(BODY)).toBe(true);
  });

  it("accepts the no-pass-has-ever-run body, which is CI's for ever", () => {
    expect(
      isAnomalyHistoryResponse({
        symbol: "NVDA",
        sessions: [],
        disagreed: 0,
        sessionCap: 60,
      }),
    ).toBe(true);
  });

  it("accepts a key explicitly set to undefined as an absent one", () => {
    expect(isAnomalyHistoryResponse({ ...BODY, policy: undefined })).toBe(true);
  });

  it("accepts an unknown extra field, because a newer server may grow one", () => {
    expect(isAnomalyHistoryResponse({ ...BODY, tomorrow: 1 })).toBe(true);
  });

  it("refuses a non-object, which is the string body a static host returns", () => {
    expect(isAnomalyHistoryResponse("<!doctype html>")).toBe(false);
    expect(isAnomalyHistoryResponse(null)).toBe(false);
  });

  it("refuses a missing or non-array sessions", () => {
    expect(isAnomalyHistoryResponse({ ...BODY, sessions: undefined })).toBe(
      false,
    );
    expect(isAnomalyHistoryResponse({ ...BODY, sessions: {} })).toBe(false);
  });

  it("refuses a session with no instant", () => {
    expect(
      isAnomalyHistoryResponse({ ...BODY, sessions: [{ score: 61 }] }),
    ).toBe(false);
  });

  // **The four figures travel together.** A score with no band would draw a
  // column height with no word under it in the list.
  it.each(["score", "band", "max", "dominant"] as const)(
    "refuses a scored session missing its %s",
    (field) => {
      const partial = Object.fromEntries(
        Object.entries(SCORED).filter(([key]) => key !== field),
      );
      expect(isAnomalyHistoryResponse({ ...BODY, sessions: [partial] })).toBe(
        false,
      );
    },
  );

  it("refuses a score outside 0–100 or above its own max", () => {
    for (const score of [-1, 140, 76]) {
      expect(
        isAnomalyHistoryResponse({
          ...BODY,
          sessions: [{ ...SCORED, score }],
        }),
      ).toBe(false);
    }
  });

  it("refuses a band or a dominance word this bundle has no words for", () => {
    expect(
      isAnomalyHistoryResponse({
        ...BODY,
        sessions: [{ ...SCORED, band: "severe" }],
      }),
    ).toBe(false);
    expect(
      isAnomalyHistoryResponse({
        ...BODY,
        sessions: [{ ...SCORED, dominant: "liquidity" }],
      }),
    ).toBe(false);
  });

  it("refuses a direction word it has no words for", () => {
    expect(
      isAnomalyHistoryResponse({
        ...BODY,
        sessions: [{ ...SCORED, direction: "sideways" }],
      }),
    ).toBe(false);
  });

  // A `false` would be a producer spelling *they agree* twice; agreement is the
  // absence of the flag.
  it("refuses policyBreak: false", () => {
    expect(
      isAnomalyHistoryResponse({
        ...BODY,
        sessions: [{ ...SCORED, policyBreak: false }],
      }),
    ).toBe(false);
  });

  // The exhaustiveness `satisfies` cannot give: the fixture is typed as the
  // payload, so a field added to the interface and absent here is a type error
  // in this file.
  it("refuses a policy missing any one of its six figures", () => {
    for (const name of Object.keys(POLICY)) {
      const partial = Object.fromEntries(
        Object.entries(POLICY).filter(([key]) => key !== name),
      );
      expect(isAnomalyHistoryResponse({ ...BODY, policy: partial })).toBe(
        false,
      );
    }
  });

  it("refuses a non-count disagreed or sessionCap", () => {
    expect(isAnomalyHistoryResponse({ ...BODY, disagreed: -1 })).toBe(false);
    expect(isAnomalyHistoryResponse({ ...BODY, sessionCap: 1.5 })).toBe(false);
    expect(isAnomalyHistoryResponse({ ...BODY, disagreed: undefined })).toBe(
      false,
    );
  });

  it("refuses an empty symbol", () => {
    expect(isAnomalyHistoryResponse({ ...BODY, symbol: "" })).toBe(false);
  });
});
