import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { REQUEST_ID_HEADER } from "@marketpulse/shared";

import { stubFetch } from "../fixtures/stub-fetch.js";
import { useInvestigationAttachment } from "./use-investigation-attachment.js";

// **The handler's own refusal, asserted where no control can reach it** (Task
// 8.1.1's review repair).
//
// `InvestigationRun.test.tsx` covers every state a reader meets. What it
// cannot cover is `retry()` called while the failure is `not-held`, because the
// route renders no control in that state at all — so the only way to prove the
// guard exists rather than being described is to call it directly.

afterEach(() => {
  vi.unstubAllGlobals();
});

function notFoundResponse(): Response {
  return new Response(
    JSON.stringify({
      code: "NOT_FOUND",
      message: "No investigation with this id.",
      requestId: "req-not-held",
    }),
    {
      status: 404,
      headers: {
        "content-type": "application/json",
        [REQUEST_ID_HEADER]: "req-not-held",
      },
    },
  );
}

describe("useInvestigationAttachment", () => {
  it("refuses a retry for a failure that is not retryable", async () => {
    // The defect this closes: the handler unconditionally bumped the
    // subscription key while its own docblock claimed to be a no-op here —
    // *a claim about a mechanism reads identically whether the mechanism is
    // there or not*, and unreachable today is not the same as guarded.
    const stub = stubFetch(() => Promise.resolve(notFoundResponse()));

    const { result } = renderHook(() =>
      useInvestigationAttachment("made-up-id"),
    );

    await waitFor(() => {
      expect(result.current.attachment.state).toBe("failed");
    });
    expect(stub.calls).toHaveLength(1);
    const before = result.current.attachment;

    result.current.retry();

    // No second subscription — `attempt` did not advance, so the effect never
    // re-ran. Asserted on the transport rather than on the counter, because
    // the counter is private and the request is the observable consequence.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(stub.calls).toHaveLength(1);
    // And nothing on screen changed: the state is the same answer, not a
    // `retrying` one for an attach that was never started.
    expect(result.current.attachment).toStrictEqual(before);
  });

  it("asks again, carrying the failure forward, where the failure IS retryable", async () => {
    let first = true;
    const stub = stubFetch(() => {
      if (first) {
        first = false;
        return Promise.resolve(new Response("", { status: 503 }));
      }
      return new Promise<Response>(() => undefined);
    });

    const { result } = renderHook(() =>
      useInvestigationAttachment("ba6f9f4e-0000-4000-8000-000000000001"),
    );

    await waitFor(() => {
      expect(result.current.attachment.state).toBe("failed");
    });

    result.current.retry();

    await waitFor(() => {
      expect(stub.calls).toHaveLength(2);
    });
    // **Still `failed`, never back to `attaching`** — which is what keeps the
    // pressed control mounted and the reader's focus where they left it.
    const after = result.current.attachment;
    expect(after.state).toBe("failed");
    expect(after.state === "failed" && after.retrying).toBe(true);
    expect(result.current.pastCoverThreshold).toBe(false);
  });
});
