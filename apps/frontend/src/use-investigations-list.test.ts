// The investigations-list collapse (Task 7.6.1) and the self-terminating poll
// over it (Task 7.6.2).
//
// `toInvestigationsListView` is a pure `(state, result) => state` — a reducer
// that has not been told it is one, which is `FRONTEND-STATE.md` §1's own shape
// and is what makes a later move to a store a re-wiring. So the three states
// are driven from the client's seven outcomes, with no hook, no effect and no
// network.
//
// **The poll is the other half and it is the hook's own loop**, so it is driven
// here against a stubbed `fetch` — `use-backend-health.test.ts`' arrangement,
// adopted verbatim including its reason for **real timers with a small
// interval**: `AbortSignal.timeout` is native and `vi.useFakeTimers()` does not
// fake it, so a suite that faked the clock would still wait five real seconds
// for `apiRequest`'s own deadline. That is why the hook takes `intervalMs` at
// all.
//
// What is still **not** here is the `AbortController` teardown, which
// `use-relationships.test.ts` records as the one part of these modules a unit
// test can only re-describe.

import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  InvestigationListResponse,
  InvestigationStatus,
} from "@marketpulse/shared";

import { API_TIMEOUT_MS } from "./api-client.js";
import type { ApiResult } from "./api-client.js";
import { stubFetch } from "./fixtures/stub-fetch.js";
import type { StubbedFetchCall } from "./fixtures/stub-fetch.js";
import { HEALTH_POLL_INTERVAL_MS } from "./use-backend-health.js";
import {
  INVESTIGATIONS_POLL_INTERVAL_MS,
  somethingIsRunning,
  toInvestigationsListView,
  toRetryingInvestigationsListView,
  useInvestigationsList,
} from "./use-investigations-list.js";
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

  // **Corrected 2026-12-02 by Task 7.6.2.** This test used to assert that
  // every failure collapsed onto `unknown`, which Task 7.6.1 recorded as a
  // limitation with a named owner. The owner is this task: a failure is its
  // own state, and the region draws a sentence, a `Try again` where retrying
  // is worth offering, and a correlation id.
  it("reads every failure as the FAILED state, not as the unsettled one", () => {
    for (const outcome of [
      "unreadable-body",
      "http-error",
      "api-error",
    ] as const) {
      const result = {
        outcome,
        status: 500,
        requestId: "0199c0de-1234-7000-8000-0123456789ab",
        error: {
          code: "INTERNAL_ERROR",
          message: "Something went wrong.",
          requestId: "0199c0de-1234-7000-8000-0123456789ab",
        },
      } as ApiResult<InvestigationListResponse>;

      expect(
        toInvestigationsListView(
          { state: "loaded", rows: [ROW], total: 1 },
          result,
        ),
      ).toStrictEqual({
        state: "failed",
        failure: "answered-badly",
        requestId: "0199c0de-1234-7000-8000-0123456789ab",
        // `INTERNAL_ERROR` is not retryable, and the two branches that carry
        // no contract at all understate rather than guess.
        retryable: false,
        retrying: false,
      });
    }
  });

  it("reads an answer that never arrived as unreachable and retryable", () => {
    // Nothing arrived, so there is no response to have carried an id — and
    // this is the one failure whose repair is a control rather than an
    // operator with a correlation id.
    for (const result of [
      { outcome: "timeout", timeoutMs: API_TIMEOUT_MS },
      { outcome: "unreachable", cause: new TypeError("Failed to fetch") },
    ] as ApiResult<InvestigationListResponse>[]) {
      expect(toInvestigationsListView(UNKNOWN, result)).toStrictEqual({
        state: "failed",
        failure: "unreachable",
        requestId: null,
        retryable: true,
        retrying: false,
      });
    }
  });

  it("reads a retryable code off the contract rather than off the status line", () => {
    expect(
      toInvestigationsListView(UNKNOWN, {
        outcome: "api-error",
        status: 503,
        requestId: "0199c0de-1234-7000-8000-0123456789ab",
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Market data is temporarily unavailable. Try again shortly.",
          requestId: "0199c0de-1234-7000-8000-0123456789ab",
        },
      }),
    ).toMatchObject({ state: "failed", retryable: true });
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

describe("toRetryingInvestigationsListView", () => {
  it("marks a retryable failure as retrying, and leaves everything else alone", () => {
    const failed = toInvestigationsListView(UNKNOWN, {
      outcome: "unreachable",
      cause: new TypeError("Failed to fetch"),
    });
    expect(toRetryingInvestigationsListView(failed)).toMatchObject({
      state: "failed",
      retrying: true,
    });

    // A failure with nothing to repair offers no control, so nothing can ask.
    const unrepairable = toInvestigationsListView(UNKNOWN, {
      outcome: "unreadable-body",
      status: 200,
      requestId: null,
    });
    expect(toRetryingInvestigationsListView(unrepairable)).toBe(unrepairable);

    const loaded: InvestigationsListView = {
      state: "loaded",
      rows: [ROW],
      total: 1,
    };
    expect(toRetryingInvestigationsListView(loaded)).toBe(loaded);
    expect(toRetryingInvestigationsListView(UNKNOWN)).toBe(UNKNOWN);
  });
});

describe("somethingIsRunning", () => {
  // The poll's whole condition, asserted on the predicate rather than only
  // through the loop below: a list with one running row among four terminal
  // ones is still in flight, and `failed`/`unknown` are both on the
  // not-polling side for the reasons that function's own docblock states.
  it("is the presence of a running ROW, and nothing else", () => {
    expect(somethingIsRunning(UNKNOWN)).toBe(false);
    expect(somethingIsRunning({ state: "loaded", rows: [], total: 0 })).toBe(
      false,
    );
    expect(
      somethingIsRunning({
        state: "loaded",
        rows: [
          { ...ROW, status: "completed" },
          { ...ROW, id: "b", status: "cancelled" },
        ],
        total: 2,
      }),
    ).toBe(false);
    expect(
      somethingIsRunning({
        state: "loaded",
        rows: [
          { ...ROW, status: "failed" },
          { ...ROW, id: "b" },
        ],
        total: 2,
      }),
    ).toBe(true);
    expect(
      somethingIsRunning(
        toInvestigationsListView(UNKNOWN, {
          outcome: "unreachable",
          cause: new TypeError("Failed to fetch"),
        }),
      ),
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// The self-terminating poll (Task 7.6.2)
// ---------------------------------------------------------------------------

/** Real, and small enough to watch — see this file's header. */
const FAST = { intervalMs: 40 } as const;

/** Long enough for several ticks of {@link FAST} to have been missed. */
const SEVERAL_INTERVALS_MS = FAST.intervalMs * 6;

const body = (statuses: readonly InvestigationStatus[]) => ({
  investigations: statuses.map((status, index) => ({
    ...ROW,
    id: `inv-${String(index)}`,
    status,
  })),
  total: statuses.length,
});

let calls: readonly StubbedFetchCall[] = [];

/** Install a stub and remember what it sees — `use-backend-health.test.ts`' own
 * shape, including the live array per stub. */
function stub(handler: (call: StubbedFetchCall) => Promise<Response>): void {
  ({ calls } = stubFetch(handler));
}

const json = (value: unknown): Promise<Response> =>
  Promise.resolve(new Response(JSON.stringify(value), { status: 200 }));

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the poll interval", () => {
  // The ordering `API_TIMEOUT_MS`' own docblock states and nothing enforces —
  // *it has to sit strictly below the poll interval, or a hung request is
  // still outstanding when the next poll starts and the two overlap forever*.
  // `use-backend-health.test.ts` holds the same claim for the other poll; this
  // is its second inheritor.
  it("sits strictly above the request deadline", () => {
    expect(INVESTIGATIONS_POLL_INTERVAL_MS).toBeGreaterThan(API_TIMEOUT_MS);
  });

  // The other bound: the only other poll this application runs is about
  // whether the backend is up at all, which moves less often than an
  // investigation's status does.
  it("sits below the slowest poll this application already runs, and is derived from it", () => {
    expect(INVESTIGATIONS_POLL_INTERVAL_MS).toBeLessThan(
      HEALTH_POLL_INTERVAL_MS,
    );
    expect(INVESTIGATIONS_POLL_INTERVAL_MS * 3).toBe(HEALTH_POLL_INTERVAL_MS);
  });
});

describe("useInvestigationsList", () => {
  it("asks again while the list holds a running row", async () => {
    stub(() => json(body(["running"])));

    const { result } = renderHook(() => useInvestigationsList(FAST));

    await waitFor(() => {
      expect(result.current.view.state).toBe("loaded");
    });
    await waitFor(() => {
      expect(calls.length).toBeGreaterThan(2);
    });
  });

  it("does NOT ask again when every row is terminal", async () => {
    stub(() => json(body(["completed", "failed", "cancelled"])));

    const { result } = renderHook(() => useInvestigationsList(FAST));

    await waitFor(() => {
      expect(result.current.view.state).toBe("loaded");
    });

    // **Waited rather than asserted immediately**, which is the whole claim:
    // an all-terminal list has nothing left to wait on, so six intervals have
    // to pass with nothing happening for this to mean anything.
    await sleep(SEVERAL_INTERVALS_MS);
    expect(calls).toHaveLength(1);
  });

  it("stops asking the moment a re-fetch comes back terminal", async () => {
    // The direction AC 8 is about, at the level that can see the LOOP: the
    // first answer holds a running row and the poll starts; the second says
    // that run completed and the poll stops itself.
    stub((call) => json(body(call.index === 0 ? ["running"] : ["completed"])));

    const { result } = renderHook(() => useInvestigationsList(FAST));

    await waitFor(() => {
      expect(result.current.view).toMatchObject({
        state: "loaded",
        rows: [{ status: "completed" }],
      });
    });

    // Exactly two: the mount's own read, and the one tick that learned the run
    // had finished. A third would mean the poll outlived its own subject.
    const settled = calls.length;
    await sleep(SEVERAL_INTERVALS_MS);
    expect(calls).toHaveLength(settled);
    expect(settled).toBe(2);
  });

  it("stops asking when a request fails, and asks again when a reader does", async () => {
    // No automatic retry and no backoff — `use-securities.ts`' recorded
    // refusal: a page that re-asks on a timer makes one request per open tab
    // against a service that is already unwell, and a reader looking at a
    // failure should not have it replaced under them.
    let answer: "running" | "down" = "running";
    stub(() =>
      answer === "running"
        ? json(body(["running"]))
        : Promise.reject(new TypeError("Failed to fetch")),
    );

    const { result } = renderHook(() => useInvestigationsList(FAST));
    await waitFor(() => {
      expect(result.current.view.state).toBe("loaded");
    });

    answer = "down";
    await waitFor(() => {
      expect(result.current.view.state).toBe("failed");
    });

    const settled = calls.length;
    await sleep(SEVERAL_INTERVALS_MS);
    expect(calls).toHaveLength(settled);

    // And the one action there is: the reader's own `Try again`.
    answer = "running";
    result.current.retry();
    await waitFor(() => {
      expect(result.current.view.state).toBe("loaded");
    });
    expect(calls.length).toBeGreaterThan(settled);
  });
});
