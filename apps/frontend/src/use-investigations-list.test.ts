// The investigations-list collapse (Task 7.6.1).
//
// `toInvestigationsListView` is a pure `(state, result) => state` — a reducer
// that has not been told it is one, which is `FRONTEND-STATE.md` §1's own shape
// and is what makes a later move to a store a re-wiring. So the two states are
// driven here from the client's seven outcomes, with no hook, no effect and no
// network.
//
// What is **not** here is the hook's own effect: `use-relationships.test.ts`
// records the same division, for the same reason — a `useEffect` with an
// `AbortController` is the one part of this module a unit test can only
// re-describe.

import { describe, expect, it } from "vitest";

import type { InvestigationListResponse } from "@marketpulse/shared";

import type { ApiResult } from "./api-client.js";
import { toInvestigationsListView } from "./use-investigations-list.js";
import type { InvestigationsListView } from "./use-investigations-list.js";

const UNKNOWN: InvestigationsListView = { state: "unknown" };

const ROW = {
  id: "inv-1",
  subjectSymbols: ["NVDA"] as readonly [string],
  status: "running" as const,
  createdAt: "2026-12-02T14:00:00.000Z",
};

const ok = (
  body: InvestigationListResponse,
): ApiResult<InvestigationListResponse> => ({
  outcome: "ok",
  status: 200,
  requestId: null,
  data: body,
});

describe("toInvestigationsListView", () => {
  it("reads an empty answer as LOADED, which is every fresh process", () => {
    // Not an absence: the region draws its held rows and says `No
    // investigations yet.` rather than reserving itself invisibly for ever.
    expect(
      toInvestigationsListView(UNKNOWN, ok({ investigations: [], total: 0 })),
    ).toStrictEqual({ state: "loaded", rows: [], total: 0 });
  });

  it("carries the producer's own total rather than a count of the rows drawn", () => {
    expect(
      toInvestigationsListView(
        UNKNOWN,
        ok({ investigations: [ROW], total: 9 }),
      ),
    ).toStrictEqual({ state: "loaded", rows: [ROW], total: 9 });
  });

  it("collapses every failure onto the unsettled state, for now", () => {
    // The region's own failure sentence — a `Try again` and a correlation id —
    // is named in Story 7.6's Gate 1 and is not this task's. What this state
    // gets a reader is the reserved geometry and no claim, which is the honest
    // half.
    for (const outcome of [
      "unreadable-body",
      "api-error",
      "http-error",
      "timeout",
      "unreachable",
    ] as const) {
      expect(
        toInvestigationsListView({ state: "loaded", rows: [ROW], total: 1 }, {
          outcome,
          status: 500,
          requestId: null,
        } as ApiResult<InvestigationListResponse>),
      ).toStrictEqual({ state: "unknown" });
    }
  });

  it("leaves the previous state alone when the request was aborted", () => {
    // A torn-down effect is not a fact about the service — and under
    // `StrictMode` the development double-invoke produces exactly this on
    // every mount.
    const previous: InvestigationsListView = {
      state: "loaded",
      rows: [ROW],
      total: 1,
    };

    expect(toInvestigationsListView(previous, { outcome: "aborted" })).toBe(
      previous,
    );
  });
});
