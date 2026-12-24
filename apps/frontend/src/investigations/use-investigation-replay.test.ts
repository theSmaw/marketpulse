import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { REQUEST_ID_HEADER } from "@marketpulse/shared";

import { stubFetch } from "../fixtures/stub-fetch.js";
import { INVESTIGATION_STEP_COUNT } from "./investigation-checklist-state.js";
import { CONNECTION_LOST_SENTENCE } from "./use-investigation.js";
import { useInvestigationReplay } from "./use-investigation-replay.js";

// The hook drives the **real** transport against a stubbed `fetch` — the SSE
// framing, the decoder and the reducer all run — because every property under
// test here is a property of the LOOP rather than of any one of those: the seed
// taken off the first event, the 160 ms cover threshold, the single-writer live
// region, the connection-lost ending, and the `WORKSPACE_COMMAND` that is
// deliberately read by nothing.
//
// `use-investigation.test.ts`'s own controllable-stream idiom, carried over so
// a test can control exactly how much real time elapses between frames. It is
// the only honest way to exercise a threshold that is a real `setTimeout`
// inside the hook.
//
// **The replay is the subject, so these tests seed from `from=0` frames and
// never from a press.** There is no `POST /investigations` anywhere below: the
// first request this hook makes is the stream, which is what the first test
// asserts.

afterEach(() => {
  vi.unstubAllGlobals();
});

const HELD_ID = "ba6f9f4e-0000-4000-8000-000000000001";

function controllableSseStream(): {
  readonly response: Response;
  readonly push: (event: Record<string, unknown>) => void;
  readonly end: () => void;
} {
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
  });
  const encoder = new TextEncoder();

  return {
    response: new Response(stream, {
      status: 200,
      headers: { "content-type": "text/event-stream" },
    }),
    push(event) {
      const frame = `id: ${String(event.seq)}\nevent: ${String(event.type)}\ndata: ${JSON.stringify(event)}\n\n`;
      controller?.enqueue(encoder.encode(frame));
    },
    end() {
      controller?.close();
    },
  };
}

const INVESTIGATION_STARTED = {
  type: "INVESTIGATION_STARTED",
  seq: 1,
  investigationId: HELD_ID,
  investigation: {
    id: HELD_ID,
    title: "Investigate NVDA",
    subjectSymbols: ["NVDA"],
  },
};

const stepStarted = (seq: number, stepId: string, description: string) => ({
  type: "STEP_STARTED",
  seq,
  investigationId: HELD_ID,
  stepId,
  description,
  tool: "get_security_snapshot",
  startedAt: "2026-12-10T14:00:00.000Z",
});

const findingCreated = (
  seq: number,
  stepId: string,
  claim: string,
  confidence: string,
) => ({
  type: "FINDING_CREATED",
  seq,
  investigationId: HELD_ID,
  // **The arm is part of the shape since Task 8.2.2** — see
  // `use-investigation.test.ts`'s own note: a frame with no `evidenced`
  // discriminant is malformed, and omitting it here made a replayed log's
  // claims disappear.
  finding: {
    // **And a real `id` since Task 8.5.1** — see the sibling note in
    // `use-investigation.test.ts`: the decoder requires one, and a furnished
    // frame without it makes a replayed log's claims disappear in precisely
    // the way the comment above was written about.
    id: `${stepId}-finding`,
    stepId,
    claim,
    confidence,
    evidenced: true,
    evidence: [
      {
        evidenceId: `${stepId}-finding:0`,
        kind: "market_observation",
        source: "alpaca:iex",
        retrievedAt: "2026-12-10T14:00:00.100Z",
        rawData: `current-market-state:${stepId}`,
      },
    ],
  },
});

const stepCompleted = (seq: number, stepId: string, durationMs: number) => ({
  type: "STEP_COMPLETED",
  seq,
  investigationId: HELD_ID,
  stepId,
  status: "completed",
  durationMs,
});

const stepFailed = (seq: number, stepId: string) => ({
  type: "STEP_FAILED",
  seq,
  investigationId: HELD_ID,
  stepId,
  durationMs: 3,
  reason: "tool-threw",
});

const investigationCompleted = (seq: number, stepCount: number) => ({
  type: "INVESTIGATION_COMPLETED",
  seq,
  investigationId: HELD_ID,
  status: "completed",
  completedAt: "2026-12-10T14:00:01.000Z",
  stepCount,
});

/** Invariant 2's own event, permitted — the shipped wire shape. A replayed one
 * is what Done-when 7 plants. */
const workspaceCommand = (seq: number) => ({
  type: "WORKSPACE_COMMAND",
  seq,
  investigationId: HELD_ID,
  stepId: "step-4",
  outcome: {
    kind: "permitted",
    command: {
      type: "highlightNodes",
      symbols: ["AAPL", "MSFT"],
      relations: ["sector_membership"],
      subject: "NVDA",
    },
  },
});

/** The whole of a finished run, in order — the log a `from=0` replay of a
 * completed investigation actually delivers, `INVESTIGATION_STEP_COUNT` steps
 * long. */
function completedRunFrames(): readonly Record<string, unknown>[] {
  const frames: Record<string, unknown>[] = [INVESTIGATION_STARTED];
  let seq = 2;
  for (let step = 1; step <= INVESTIGATION_STEP_COUNT; step += 1) {
    const stepId = `step-${String(step)}`;
    frames.push(stepStarted(seq, stepId, `Step ${String(step)}`));
    seq += 1;
    frames.push(
      findingCreated(seq, stepId, `Claim ${String(step)}`, "SUPPORTED"),
    );
    seq += 1;
    frames.push(stepCompleted(seq, stepId, step));
    seq += 1;
  }
  frames.push(investigationCompleted(seq, INVESTIGATION_STEP_COUNT));
  return frames;
}

/** A finished run whose every step failed — the shortest log for which
 * `describeRunOutcome` has a sentence, so a live region that speaks when it
 * should not is observable. */
function allFailedRunFrames(): readonly Record<string, unknown>[] {
  const frames: Record<string, unknown>[] = [INVESTIGATION_STARTED];
  let seq = 2;
  for (let step = 1; step <= INVESTIGATION_STEP_COUNT; step += 1) {
    const stepId = `step-${String(step)}`;
    frames.push(stepStarted(seq, stepId, `Step ${String(step)}`));
    seq += 1;
    frames.push(stepFailed(seq, stepId));
    seq += 1;
  }
  frames.push(investigationCompleted(seq, INVESTIGATION_STEP_COUNT));
  return frames;
}

/** A whole SSE body in one `Response`, rather than a controllable stream — the
 * shape a slow attach actually delivers: nothing at all, then every frame of a
 * finished run at once. */
function wholeLogResponse(
  frames: readonly Record<string, unknown>[],
): Response {
  const body = frames
    .map(
      (event) =>
        `id: ${String(event.seq)}\nevent: ${String(event.type)}\ndata: ${JSON.stringify(event)}\n\n`,
    )
    .join("");

  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });
}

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

describe("useInvestigationReplay", () => {
  // --- The replay itself (Done when 1 and 3) ---

  it("replays a finished run's whole log from the beginning", async () => {
    const stream = controllableSseStream();
    const stub = stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    await waitFor(() => {
      expect(stub.calls).toHaveLength(1);
    });
    // The replay is from zero — a workspace attaching to a run that finished
    // before the page loaded must receive every event, which is the whole
    // mechanism Story 8.1 rests on.
    expect(stub.calls[0]?.url).toContain(`/investigations/${HELD_ID}/events`);
    expect(stub.calls[0]?.url).toContain("from=0");

    for (const frame of completedRunFrames()) stream.push(frame);

    await waitFor(() => {
      expect(result.current.replay.state).toBe("attached");
    });
    await waitFor(() => {
      const { replay } = result.current;
      expect(
        replay.state === "attached" ? replay.checklist.runState : undefined,
      ).toBe("completed");
    });

    const { replay } = result.current;
    if (replay.state !== "attached") throw new Error("expected attached");
    expect(replay.checklist.steps).toHaveLength(INVESTIGATION_STEP_COUNT);
    // **Derived from the constant rather than listed** (Task 8.6.1): the log
    // above is built from `INVESTIGATION_STEP_COUNT`, so a literal list here
    // is a second copy of the pipeline's length that goes stale on its own.
    expect(replay.checklist.steps.map((step) => step.claim)).toStrictEqual(
      Array.from(
        { length: INVESTIGATION_STEP_COUNT },
        (_unused, index) => `Claim ${String(index + 1)}`,
      ),
    );
    expect(
      replay.checklist.steps.every((step) => step.confidence === "SUPPORTED"),
    ).toBe(true);
    expect(
      replay.checklist.steps.every((step) => step.status === "completed"),
    ).toBe(true);
    expect(replay.checklist.connectionLost).toBe(false);
  });

  it("draws the identical seven claims on a second, independent attach", async () => {
    // **Done when 3 — the replay is idempotent.** A reload is a fresh hook
    // against the same log, so the assertion is that two independent
    // subscriptions over the same frames produce the same state. Asserted by
    // structural equality of the whole checklist rather than of the claims
    // alone, because a difference in any field would be a different page.
    async function attachOnce() {
      const stream = controllableSseStream();
      stubFetch(() => Promise.resolve(stream.response));
      const { result, unmount } = renderHook(() =>
        useInvestigationReplay(HELD_ID),
      );
      for (const frame of completedRunFrames()) stream.push(frame);
      stream.end();
      await waitFor(() => {
        const { replay } = result.current;
        expect(
          replay.state === "attached" ? replay.checklist.runState : undefined,
        ).toBe("completed");
      });
      const { replay } = result.current;
      const checklist =
        replay.state === "attached" ? replay.checklist : undefined;
      unmount();
      vi.unstubAllGlobals();
      return checklist;
    }

    const first = await attachOnce();
    const second = await attachOnce();

    expect(first).toBeDefined();
    expect(second).toStrictEqual(first);
  });

  it("seeds its checklist off the first event's own subject, never off a press", async () => {
    const stream = controllableSseStream();
    stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    await waitFor(() => {
      expect(result.current.replay.state).toBe("attaching");
    });
    // **Nothing before the first event, which is the point.** A press-started
    // checklist paints seven blank placeholder rows in the same frame as the
    // press; this page has no press to license them, so the state is still
    // `attaching` and the route draws nothing at all.
    expect(result.current.subject).toBeUndefined();

    stream.push(INVESTIGATION_STARTED);

    await waitFor(() => {
      expect(result.current.subject).toBe("NVDA");
    });
    const { replay } = result.current;
    if (replay.state !== "attached") throw new Error("expected attached");
    // The subject came off `subjectSymbols[0]`, beside the reducer — whose own
    // `INVESTIGATION_STARTED` arm writes only the id.
    expect(replay.checklist.symbol).toBe("NVDA");
    expect(replay.checklist.investigationId).toBe(HELD_ID);
  });

  // --- A step that completes after the page loaded (Done when 2) ---

  it("draws a step that completes after the page has loaded, with no reload", async () => {
    // Story 7.5's own precedent: the window is produced by controlling the
    // stream, never by a synthetic delay added to production code.
    const stream = controllableSseStream();
    stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    stream.push(INVESTIGATION_STARTED);
    stream.push(stepStarted(2, "step-1", "Measure price anomaly"));

    await waitFor(() => {
      const { replay } = result.current;
      expect(
        replay.state === "attached"
          ? replay.checklist.steps[0]?.status
          : undefined,
      ).toBe("running");
    });
    // Still running, and nothing claims otherwise.
    expect(result.current.announcement).toBe("");

    stream.push(findingCreated(3, "step-1", "A real claim", "POSSIBLE"));
    stream.push(stepCompleted(4, "step-1", 42));

    await waitFor(() => {
      const { replay } = result.current;
      expect(
        replay.state === "attached"
          ? replay.checklist.steps[0]?.claim
          : undefined,
      ).toBe("A real claim");
    });
    const { replay } = result.current;
    if (replay.state !== "attached") throw new Error("expected attached");
    expect(replay.checklist.steps[0]?.status).toBe("completed");
    expect(replay.checklist.steps[0]?.confidence).toBe("POSSIBLE");
    expect(replay.checklist.steps[0]?.durationMs).toBe(42);
  });

  // --- The stream that ends with no terminal event (Done when 4) ---

  it("says the connection was lost when the stream ends with no terminal event", async () => {
    const stream = controllableSseStream();
    stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    stream.push(INVESTIGATION_STARTED);
    stream.push(stepStarted(2, "step-1", "Measure price anomaly"));
    await waitFor(() => {
      expect(result.current.subject).toBe("NVDA");
    });

    stream.end();

    await waitFor(() => {
      const { replay } = result.current;
      expect(
        replay.state === "attached"
          ? replay.checklist.connectionLost
          : undefined,
      ).toBe(true);
    });
    // **Still `attached`, never `failed`.** A reader with claims on screen must
    // not have them replaced by a sentence about whether this run exists — and
    // the run's own status is untouched, because *the stream ended* is a fact
    // about this browser rather than about the investigation
    // (`PRODUCT_SPEC.md` §13).
    const { replay } = result.current;
    if (replay.state !== "attached") throw new Error("expected attached");
    expect(replay.checklist.runState).toBe("running");
  });

  it("tells a 404 from a dropped stream by reading the status, not a sentence", async () => {
    stubFetch(() => Promise.resolve(notFoundResponse()));

    const { result } = renderHook(() => useInvestigationReplay("made-up-id"));

    await waitFor(() => {
      expect(result.current.replay.state).toBe("failed");
    });
    const { replay } = result.current;
    if (replay.state !== "failed") throw new Error("expected failed");
    // `attachmentCauseOf(404)` → `not-held`, which is the one cause with no
    // retry: a 404 from a 200-entry, process-lifetime store will never become a
    // 200.
    expect(replay.failure.retryable).toBe(false);
    expect(replay.failure.requestId).toBe("req-not-held");
    // And the two endings never share wording.
    expect(replay.failure.sentence).not.toContain(CONNECTION_LOST_SENTENCE);
    expect(result.current.announcement).toBe("");
  });

  it("asks again, keeping the failure on screen, where the failure is retryable", async () => {
    // Task 8.1.1's own review repair, carried over: a retry must not drop the
    // state back to `attaching`, because that unmounts the control a reader has
    // just pressed and drops focus to `<body>`.
    let first = true;
    const stub = stubFetch(() => {
      if (first) {
        first = false;
        return Promise.resolve(new Response("", { status: 503 }));
      }
      return new Promise<Response>(() => undefined);
    });

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    await waitFor(() => {
      expect(result.current.replay.state).toBe("failed");
    });
    expect(
      result.current.replay.state === "failed" &&
        result.current.replay.failure.retryable,
    ).toBe(true);

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(stub.calls).toHaveLength(2);
    });
    const { replay } = result.current;
    expect(replay.state).toBe("failed");
    expect(replay.state === "failed" && replay.retrying).toBe(true);
    expect(result.current.pastCoverThreshold).toBe(false);
  });

  it("refuses a retry for a failure that is not retryable", async () => {
    // **The handler's own refusal, asserted where no control can reach it** —
    // inherited verbatim from the deleted `use-investigation-attachment.test.ts`,
    // because the route renders no control at all in this state, so calling the
    // handler directly is the only way to prove the guard exists rather than
    // being described.
    const stub = stubFetch(() => Promise.resolve(notFoundResponse()));

    const { result } = renderHook(() => useInvestigationReplay("made-up-id"));

    await waitFor(() => {
      expect(result.current.replay.state).toBe("failed");
    });
    expect(stub.calls).toHaveLength(1);
    const before = result.current.replay;

    act(() => {
      result.current.retry();
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(stub.calls).toHaveLength(1);
    expect(result.current.replay).toStrictEqual(before);
  });

  it("answers a stream that opened and named no run at all with a retryable failure", async () => {
    // Reachable only as a service fault — `GET /investigations/:id/events`
    // replays a held run's log, whose first entry is always
    // `INVESTIGATION_STARTED`. It is answered rather than left covered for
    // ever, which is the state Task 8.1.1's shell deliberately had no sentence
    // for; `service` is `attachmentCauseOf`'s own documented *an ok response
    // carrying no body at all*, and it must NOT read as *this run was evicted*.
    const stream = controllableSseStream();
    stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));
    await waitFor(() => {
      expect(result.current.replay.state).toBe("attaching");
    });
    stream.end();

    await waitFor(() => {
      expect(result.current.replay.state).toBe("failed");
    });
    const { replay } = result.current;
    if (replay.state !== "failed") throw new Error("expected failed");
    expect(replay.failure.retryable).toBe(true);
    expect(replay.failure.requestId).toBeNull();
  });

  // --- The one live region (Done when 6) ---

  it("speaks the run's own outcome once, and never per step", async () => {
    vi.useFakeTimers();
    try {
      const stream = controllableSseStream();
      stubFetch(() => Promise.resolve(stream.response));

      const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

      // **This run is one a reader has demonstrably watched RUNNING**, which is
      // what licenses the one sentence at the end of it — and it is the run's
      // own observed state rather than the subscription's age, so the first
      // step is started and then 200 ms elapse with it still in flight. The
      // cover flag is `true` either way and gates none of this.
      stream.push(INVESTIGATION_STARTED);
      stream.push(stepStarted(10, "step-1", "Step 1"));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      // A second `act`, deliberately: the latch's timer is started by an
      // effect, and effects flush when `act` returns — advancing the clock in
      // the same block would advance it past a timer nothing had armed yet.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(200);
      });
      expect(result.current.pastCoverThreshold).toBe(true);
      // Nothing yet: this page speaks one sentence class and a running step is
      // not it.
      expect(result.current.announcement).toBe("");

      for (let step = 1; step <= INVESTIGATION_STEP_COUNT; step += 1) {
        const stepId = `step-${String(step)}`;
        // Step 1's own start is already on the wire, above.
        if (step > 1) {
          stream.push(stepStarted(step * 10, stepId, `Step ${String(step)}`));
        }
        if (step === INVESTIGATION_STEP_COUNT) {
          stream.push(stepFailed(step * 10 + 1, stepId));
        } else {
          stream.push(
            findingCreated(
              step * 10 + 1,
              stepId,
              `Claim ${String(step)}`,
              "SUPPORTED",
            ),
          );
          stream.push(stepCompleted(step * 10 + 2, stepId, step));
        }
      }
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      // **Nothing per step.** Every row has landed, all but the last with a
      // real claim, and the region has said nothing at all — the structural
      // argument Task 7.3.3 already made one surface over.
      expect(result.current.announcement).toBe("");

      stream.push(investigationCompleted(999, INVESTIGATION_STEP_COUNT));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      // One sentence, and it is `describeRunOutcome`'s own — the same string
      // the checklist draws beneath the rows, so the drawn sentence and its
      // spoken twin are one string with two renderings.
      expect(result.current.announcement).toBe(
        `${String(INVESTIGATION_STEP_COUNT - 1)} of ` +
          `${String(INVESTIGATION_STEP_COUNT)} steps completed, 1 failed.`,
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("says nothing on the replay's own arrival of an already-finished run", async () => {
    // A bookmark to a completed investigation delivers its terminal event in
    // the same handful of milliseconds as everything else. Announcing on it
    // would speak on the replay rather than on anything that happened while a
    // reader was looking — `use-investigation.ts`' own sub-160 ms latch, read
    // the same way.
    //
    // **This is the fast path only, and it cannot see the real gating**: the
    // stub resolves synchronously, so the whole replay lands inside the 160 ms
    // window. The test below it is the one that proves the rule, with an attach
    // slow enough that the cover threshold has already passed.
    const stream = controllableSseStream();
    stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    for (const frame of completedRunFrames()) stream.push(frame);

    await waitFor(() => {
      const { replay } = result.current;
      expect(
        replay.state === "attached" ? replay.checklist.runState : undefined,
      ).toBe("completed");
    });
    expect(result.current.pastCoverThreshold).toBe(false);
    expect(result.current.announcement).toBe("");
  });

  it("says nothing on a finished run's arrival even when the attach took longer than the cover threshold", async () => {
    // **The regression the test above cannot see.** It resolves its stub
    // synchronously, so the whole replay lands inside the 160 ms window and
    // `pastCoverThreshold` is still `false` — the assertion is green whatever
    // gates the region. A real attach over a public network routinely takes
    // longer than 160 ms (Story 7.1's 52.8 ms p50 is a loopback figure), and
    // with the live region gated on the *subscription's* age that made a
    // bookmark to a finished run speak its outcome the instant its first frame
    // was decoded.
    //
    // Real timers and a `fetch` that answers after 400 ms, carrying the whole
    // log of an already-terminal run in one body: the cover flag is `true`
    // before anything arrives, and the region must still be silent.
    stubFetch(
      () =>
        new Promise<Response>((resolve) => {
          setTimeout(() => {
            resolve(wholeLogResponse(allFailedRunFrames()));
          }, 400);
        }),
    );

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    await waitFor(
      () => {
        const { replay } = result.current;
        expect(
          replay.state === "attached" ? replay.checklist.runState : undefined,
        ).toBe("completed");
      },
      { timeout: 3000 },
    );

    // The attach was slow, so the page did draw a cover — which is that flag's
    // own job and is unchanged.
    expect(result.current.pastCoverThreshold).toBe(true);
    // And the run was never observed in flight by this page, so there is no
    // transition to report. Without the fix this reads "None of the N steps
    // could answer."
    expect(result.current.announcement).toBe("");

    // A latch, not a race: it stays silent once the 160 ms running threshold
    // would have elapsed had anything armed it.
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(result.current.announcement).toBe("");
  });

  it("speaks the connection-lost sentence when the stream dies under a reader", async () => {
    vi.useFakeTimers();
    try {
      const stream = controllableSseStream();
      stubFetch(() => Promise.resolve(stream.response));

      const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

      await act(async () => {
        vi.advanceTimersByTime(200);
        await vi.advanceTimersByTimeAsync(0);
      });

      stream.push(INVESTIGATION_STARTED);
      stream.push(stepStarted(2, "step-1", "Measure price anomaly"));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(result.current.announcement).toBe("");

      stream.end();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(result.current.announcement).toBe(CONNECTION_LOST_SENTENCE);
    } finally {
      vi.useRealTimers();
    }
  });

  // --- The cover (reused, not re-derived) ---

  it("is past the cover threshold only after 160 ms", () => {
    vi.useFakeTimers();
    try {
      stubFetch(() => new Promise<Response>(() => undefined));

      const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

      expect(result.current.pastCoverThreshold).toBe(false);
      act(() => {
        vi.advanceTimersByTime(159);
      });
      expect(result.current.pastCoverThreshold).toBe(false);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current.pastCoverThreshold).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  // --- The command this page reads nothing from (Done when 7) ---

  it("reads nothing at all off a replayed WORKSPACE_COMMAND", async () => {
    // A `from=0` replay re-delivers every command a finished run ever emitted.
    // Processing one here would place a highlight on `/`'s topology from merely
    // opening a bookmark — Story 7.4's *a reading nobody pointed at*, one
    // surface over.
    //
    // **What this test can and cannot prove, stated rather than implied.** The
    // `continue` in the hook is NOT observable from here: the reducer already
    // has a case for this type that returns its input unchanged, so deleting
    // the `continue` changes nothing a caller can see today. What IS observable
    // — and what the defect would actually look like — is a hook that grew a
    // command channel for a route to carry upward, which the key assertion at
    // the end of this test makes red. The `continue` is the reason the channel
    // is never needed, and its own argument is in the hook's header.
    const stream = controllableSseStream();
    stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    stream.push(INVESTIGATION_STARTED);
    stream.push(stepStarted(2, "step-1", "Compare against sector peers"));
    stream.push(findingCreated(3, "step-1", "A real claim", "SUPPORTED"));
    stream.push(stepCompleted(4, "step-1", 7));

    await waitFor(() => {
      const { replay } = result.current;
      expect(
        replay.state === "attached"
          ? replay.checklist.steps[0]?.claim
          : undefined,
      ).toBe("A real claim");
    });
    const before = result.current.replay;

    stream.push(workspaceCommand(5));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(result.current.replay).toStrictEqual(before);
    // And the hook exposes no command channel for anything to read one from.
    expect(Object.keys(result.current).sort()).toStrictEqual([
      "announcement",
      "pastCoverThreshold",
      "replay",
      "retry",
      "subject",
    ]);
  });

  // --- The subject the route links to (Done when 5) ---

  it("answers the subject as a value, so the route resolves the link at render", async () => {
    const stream = controllableSseStream();
    stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    expect(result.current.subject).toBeUndefined();
    stream.push(INVESTIGATION_STARTED);

    await waitFor(() => {
      expect(result.current.subject).toBe("NVDA");
    });
  });

  // --- One subscription, not two ---

  it("opens exactly one stream for one id", async () => {
    const stream = controllableSseStream();
    const stub = stubFetch(() => Promise.resolve(stream.response));

    const { result } = renderHook(() => useInvestigationReplay(HELD_ID));

    stream.push(INVESTIGATION_STARTED);
    await waitFor(() => {
      expect(result.current.subject).toBe("NVDA");
    });
    // Every state this page draws comes off one subscription — the mechanical
    // half is `one-home-for-the-investigation-stream`, which holds the
    // transport singular; this is the half that holds the SUBSCRIPTION singular,
    // which that check cannot see.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(stub.calls).toHaveLength(1);
  });
});
