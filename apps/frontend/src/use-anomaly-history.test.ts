// The anomaly-history collapse (Task 8.7.2).
//
// `toAnomalyHistoryView` is a pure `(state, result) => state` — a reducer that
// has not been told it is one, which is `FRONTEND-STATE.md` §1's own shape and
// is what makes a later move to a store a re-wiring. So the five states are
// driven here from the client's seven outcomes, with no hook, no effect and no
// network.
//
// What is **not** here is the hook's own effect: `use-relationships.test.ts`
// records the same division, and the reason is that a `useEffect` with an
// `AbortController` is the one part of this module a unit test can only
// re-describe. What this hook's effect adds over that one — **it is keyed on
// the symbol** — is asserted where it is observable, in
// `SecurityExplorer.test.tsx`.

import { describe, expect, it } from "vitest";

import {
  ANOMALY_BAND_FLOORS,
  FACTOR_WEIGHTS,
  type AnomalyHistoryPolicyPayload,
  type AnomalyHistoryResponse,
} from "@marketpulse/shared";

import type { ApiResult } from "./api-client.js";
import { toAnomalyHistoryView } from "./use-anomaly-history.js";
import type { AnomalyHistoryView } from "./use-anomaly-history.js";

const LOADING: AnomalyHistoryView = { state: "loading" };

const POLICY: AnomalyHistoryPolicyPayload = {
  priceWeight: FACTOR_WEIGHTS.price,
  excessWeight: FACTOR_WEIGHTS.excess,
  volumeWeight: FACTOR_WEIGHTS.volume,
  elevatedFloor: ANOMALY_BAND_FLOORS.elevated,
  highFloor: ANOMALY_BAND_FLOORS.high,
  extremeFloor: ANOMALY_BAND_FLOORS.extreme,
};

function ok(data: AnomalyHistoryResponse): ApiResult<AnomalyHistoryResponse> {
  return { outcome: "ok", status: 200, requestId: null, data };
}

const EMPTY: AnomalyHistoryResponse = {
  symbol: "NVDA",
  sessions: [],
  disagreed: 0,
  sessionCap: 60,
};

describe("toAnomalyHistoryView", () => {
  it("reads an absent policy as never scored, which is CI for ever", () => {
    expect(toAnomalyHistoryView(LOADING, ok(EMPTY))).toEqual({
      state: "never-scored",
    });
  });

  // The division this union exists for: *no pass has ever run* and *passes ran
  // and never scored this one* are different facts with different sentences.
  it("reads a present policy with score-less sessions as scored", () => {
    const view = toAnomalyHistoryView(
      LOADING,
      ok({
        ...EMPTY,
        policy: POLICY,
        sessions: [{ observedAt: "2026-09-11T20:00:00.000Z" }],
      }),
    );

    expect(view).toEqual({
      state: "scored",
      symbol: "NVDA",
      sessions: [{ observedAt: "2026-09-11T20:00:00.000Z" }],
      policy: POLICY,
      disagreed: 0,
      sessionCap: 60,
    });
  });

  it("carries the symbol the ANSWER is about, not the one asked for", () => {
    const view = toAnomalyHistoryView(
      LOADING,
      ok({ ...EMPTY, symbol: "AMD", policy: POLICY }),
    );

    expect(view).toMatchObject({ state: "scored", symbol: "AMD" });
  });

  it("carries the disagreement count through", () => {
    expect(
      toAnomalyHistoryView(
        LOADING,
        ok({ ...EMPTY, policy: POLICY, disagreed: 2 }),
      ),
    ).toMatchObject({ disagreed: 2 });
  });

  // A 404 is a fact about the SECURITY rather than about the service, so it is
  // a state rather than a failure — and the region offers no `Try again` for a
  // symbol that will never exist.
  it("reads a 404 as untracked and any other api error as failed", () => {
    expect(
      toAnomalyHistoryView(LOADING, {
        outcome: "api-error",
        status: 404,
        requestId: "r",
        error: { code: "NOT_FOUND", message: "no", requestId: "r" },
      }),
    ).toEqual({ state: "untracked" });

    expect(
      toAnomalyHistoryView(LOADING, {
        outcome: "api-error",
        status: 400,
        requestId: "r",
        error: { code: "BAD_REQUEST", message: "no", requestId: "r" },
      }),
    ).toEqual({ state: "failed" });
  });

  it("collapses every other non-answer onto one state", () => {
    const outcomes: ApiResult<AnomalyHistoryResponse>[] = [
      { outcome: "unreadable-body", status: 200, requestId: null },
      { outcome: "http-error", status: 502, requestId: null },
      { outcome: "timeout", timeoutMs: 5000 },
      { outcome: "unreachable", cause: new TypeError("Failed to fetch") },
    ];

    for (const result of outcomes) {
      expect(toAnomalyHistoryView(LOADING, result)).toEqual({
        state: "failed",
      });
    }
  });

  // A torn-down effect is not a fact about the service.
  it("leaves the previous state alone when the caller aborted", () => {
    const previous: AnomalyHistoryView = { state: "never-scored" };
    expect(toAnomalyHistoryView(previous, { outcome: "aborted" })).toBe(
      previous,
    );
  });
});
