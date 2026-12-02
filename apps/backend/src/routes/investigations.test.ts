// `POST /investigations` and `GET /investigations/:id/events`, driven
// through the assembled server (Task 7.1.3) — `diagnostics.test.ts`'s own
// shape: the real HTTP layer through `app.inject()`, with the response
// schema and both error handlers registered, because the whole point of
// this route is a property of the *serialised* wire frames.
//
// What this file cannot reach: a real client disconnecting mid-stream
// (`app.inject()` has no socket to close) and the shutdown ceiling with a
// stream open. Both are `investigations.process.test.ts`'s and
// `index.process.test.ts`'s.

import {
  REQUEST_ID_HEADER,
  excessMoveReference,
  isInvestigationListResponse,
  toInvestigationId,
  toTicker,
} from "@marketpulse/shared";
import type {
  ExcessMoveReference,
  Investigation,
  InvestigationEvent,
  InvestigationListResponse,
} from "@marketpulse/shared";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";

import { toRunnableTool } from "../analytical-tool.js";
import type { RunnableTool } from "../analytical-tool.js";
import { createCurrentMarketState } from "../current-market-state.js";
import { createInvestigationStore } from "../investigation-store.js";
import type { LiveObservation } from "../market-data-stream.js";
import { createScriptedAgentProvider } from "../scripted-agent-provider.js";
import { buildServer } from "../server.js";
import {
  createSecuritySnapshotTool,
  toSecuritySnapshotFinding,
  toWireSecuritySnapshot,
} from "../tool-security-snapshot.js";
import {
  createCompareSecuritiesTool,
  toCompareSecuritiesFinding,
  toWireCompareSecurities,
} from "../tool-compare-securities.js";
import { UNIVERSE } from "../universe.js";
import type { InvestigationStore } from "../investigation-store.js";
import { createInvestigationRoutes } from "./investigations.js";

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

const NVDA = toTicker("NVDA");

/**
 * **Which fund each security is differenced against, from the real resolver
 * over the real curated universe** — so the two inapplicabilities asserted
 * below are facts about this product's own file rather than about literals
 * typed in a test.
 */
const REFERENCES = new Map<string, ExcessMoveReference>(
  UNIVERSE.map((security) => [security.symbol, excessMoveReference(security)]),
);

const READ_AT = Date.parse("2026-11-16T14:00:00.000Z");

const OBSERVATION: LiveObservation = {
  symbol: NVDA,
  bar: {
    startsAt: new Date("2026-11-16T13:59:00.000Z"),
    open: 181.2,
    high: 181.9,
    low: 180.8,
    close: 181.5,
    volume: 1_234_567,
  },
  source: {
    provider: "fixture",
    feed: "iex",
    retrievedAt: "2026-11-16T13:59:30.000Z",
    barCount: 1,
  },
  supersedes: false,
};

function serverWith(options?: {
  readonly universe?: ReadonlySet<string>;
  readonly observe?: boolean;
  readonly tools?: readonly RunnableTool[];
  /** Short enough that a test observes a keepalive instead of waiting 80
   * seconds for one — the whole reason the option exists (Task 7.2.1). */
  readonly keepaliveIntervalMs?: number;
}): { instance: FastifyInstance; store: InvestigationStore } {
  const instance = buildServer({
    logLevel: "silent",
    logFormat: "json",
    corsOrigin: "http://localhost:5173",
  });

  const state = createCurrentMarketState({ now: () => READ_AT });
  if (options?.observe ?? true) state.observe([OBSERVATION]);

  const store = createInvestigationStore();
  const provider = createScriptedAgentProvider({
    store,
    now: () => new Date(READ_AT),
  });
  const tools = options?.tools ?? [
    toRunnableTool(
      createSecuritySnapshotTool(state, options?.universe ?? new Set([NVDA])),
      (subjectSymbols) => {
        const [symbol] = subjectSymbols;
        if (symbol === undefined) throw new Error("test setup");
        return { symbol };
      },
      toWireSecuritySnapshot,
      toSecuritySnapshotFinding,
    ),
  ];

  const routes = createInvestigationRoutes({
    store,
    provider,
    tools,
    corsOrigin: "http://localhost:5173",
    ...(options?.keepaliveIntervalMs === undefined
      ? {}
      : { keepaliveIntervalMs: options.keepaliveIntervalMs }),
  });
  instance.register(routes.plugin);

  app = instance;
  return { instance, store };
}

/** A tool whose `run()` never resolves until the test calls `resolve()` —
 * for pinning the idempotency window, which the real tool's own near-
 * instant `Promise.resolve()` makes otherwise unobservable: by the time a
 * second `inject()` call runs, the first investigation has usually already
 * reached `completed`. */
function stuckTool(): { tool: RunnableTool; resolve: () => void } {
  let resolve!: () => void;
  const gate = new Promise<void>((r) => {
    resolve = r;
  });
  const tool: RunnableTool = {
    name: "get_security_snapshot",
    description: "Measure move",
    async run() {
      await gate;
      return {
        outcome: { kind: "refused", reason: "nothing-observed" },
        // No claim: this stub exists to pin a window, and a finding would be
        // a second thing to assert about in a test that is about timing.
        mintFinding: () => undefined,
      };
    },
  };
  return { tool, resolve };
}

/** A tool that answers at once and counts its own calls — so *the second step
 * never started* is provable from the tool's own side as well as from the
 * absence of a `STEP_STARTED` frame (Task 7.5.2). */
function quickTool(): { tool: RunnableTool; calls: () => number } {
  let calls = 0;
  const tool: RunnableTool = {
    name: "get_security_snapshot",
    description: "Measure move",
    run() {
      calls += 1;
      return Promise.resolve({
        outcome: { kind: "refused", reason: "nothing-observed" },
        mintFinding: () => undefined,
      });
    },
  };
  return { tool, calls: () => calls };
}

/** The tool is a `Map` lookup with no real I/O, so a run reaches
 * `completed` within a handful of microtask ticks — this flushes enough
 * of them that polling `store.get(id)` sees the final state. */
async function settle(): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

describe("POST /investigations", () => {
  it("returns 201 with the created, already-running investigation", async () => {
    const { instance } = serverWith();

    const response = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<Investigation>();
    expect(body.status).toBe("running");
    expect(body.subjectSymbols).toStrictEqual(["NVDA"]);
    expect(body.title).toBe("Investigate NVDA");
    expect(body.steps).toHaveLength(1);
    // Client-optimistic by construction: the synchronous prefix of
    // `runInvestigation` has already queued and started the one step by
    // the time this response is built, before the tool call itself
    // resolves.
    expect(body.steps[0]?.status).toBe("running");
  });

  it("refuses a malformed symbol with 400 BAD_REQUEST", async () => {
    const { instance } = serverWith();

    const response = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "not a ticker" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: "BAD_REQUEST" });
  });

  it("is idempotent: a second press for a running symbol returns the SAME investigation", async () => {
    const { tool } = stuckTool();
    const { instance } = serverWith({ tools: [tool] });

    const first = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });
    expect(first.json<Investigation>().status).toBe("running");

    const second = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });

    expect(second.statusCode).toBe(201);
    expect(second.json<Investigation>().id).toBe(
      first.json<Investigation>().id,
    );
  });

  it("starts a FRESH investigation after a cancel, rather than handing back the dying one", async () => {
    // **The idempotency clause's own exception** (Task 7.5.2). A run whose
    // cancellation has been requested is still `status: "running"` — a cancel
    // is a REQUEST, and the orchestrator writes `cancelled` only when its loop
    // reads the flag — so without the `isCancelRequested` conjunct in that
    // predicate, *Stop* then *Investigate again* would hand back the run the
    // reader just stopped and the second press would appear to do nothing.
    const { tool } = stuckTool();
    const { instance } = serverWith({ tools: [tool] });

    const first = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });
    const firstId = first.json<Investigation>().id;
    expect(first.json<Investigation>().status).toBe("running");

    const cancelled = await instance.inject({
      method: "POST",
      url: `/investigations/${firstId}/cancel`,
    });
    expect(cancelled.statusCode).toBe(202);
    // Still `running` on the wire, which is the honest answer: the flag is
    // recorded and the loop has not read it yet (its one tool is gated).
    expect(cancelled.json<Investigation>().status).toBe("running");

    const second = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });

    expect(second.statusCode).toBe(201);
    expect(second.json<Investigation>().id).not.toBe(firstId);
    expect(second.json<Investigation>().status).toBe("running");
  });

  it("starts a SECOND investigation once the first has completed", async () => {
    const { instance } = serverWith();

    const first = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });
    await settle();

    const second = await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });

    expect(second.json<Investigation>().id).not.toBe(
      first.json<Investigation>().id,
    );
  });
});

describe("POST /investigations/:id/cancel (Task 7.5.2)", () => {
  it("answers 202 with the run's own current state for a running investigation", async () => {
    // **202, not 200 and not 204.** *The request is recorded, not necessarily
    // acted on yet* is literally true here: the orchestrator reads the flag at
    // the top of its next loop iteration, and this run's one tool is gated so
    // it has not reached one. The body is the real current state rather than
    // an optimistic `cancelled`.
    const { tool } = stuckTool();
    const { instance, store } = serverWith({ tools: [tool] });

    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();

    const response = await instance.inject({
      method: "POST",
      url: `/investigations/${created.id}/cancel`,
    });

    expect(response.statusCode).toBe(202);
    const body = response.json<Investigation>();
    expect(body.id).toBe(created.id);
    expect(body.status).toBe("running");
    expect(store.isCancelRequested(toInvestigationId(created.id))).toBe(true);
    // No event appended by the route itself — the terminal event is the
    // ORCHESTRATOR's, emitted when its loop notices, and a route that
    // appended one would be a second producer of the run's own history.
    expect(
      store
        .eventsFrom(toInvestigationId(created.id), 0)
        .map((event) => event.type),
    ).not.toContain("INVESTIGATION_CANCELLED");
  });

  it("404s for an unknown investigation id, in this application's own error envelope", async () => {
    const { instance } = serverWith();

    const response = await instance.inject({
      method: "POST",
      url: "/investigations/not-a-real-id/cancel",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json<{ code: string }>().code).toBe("NOT_FOUND");
  });

  it("is a harmless no-op on an already-terminal run: 200, unchanged state, no new event", async () => {
    // **Never a 409.** Story 7.2 measured the six-step pipeline at p50
    // 32.0 ms, so a `Stop` press racing the run's own completion is the
    // ORDINARY outcome — and the correct answer to *stop the thing that has
    // already stopped* is *it has stopped*, not an error a reader meets.
    const { instance, store } = serverWith();

    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    await settle();
    const before = store
      .eventsFrom(toInvestigationId(created.id), 0)
      .map((event) => event.type);
    expect(before.at(-1)).toBe("INVESTIGATION_COMPLETED");

    const response = await instance.inject({
      method: "POST",
      url: `/investigations/${created.id}/cancel`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<Investigation>().status).toBe("completed");
    expect(
      store
        .eventsFrom(toInvestigationId(created.id), 0)
        .map((event) => event.type),
    ).toStrictEqual(before);
    // **And no flag is recorded**, which matters rather than being tidiness:
    // `POST /investigations`' idempotency clause reads that flag, so a flag
    // on a settled run would be a fact with two readers and one of them
    // answering about a run that no longer exists.
    expect(store.isCancelRequested(toInvestigationId(created.id))).toBe(false);
  });

  it("is idempotent: two presses, one effect, both answered", async () => {
    const { tool } = stuckTool();
    const { instance } = serverWith({ tools: [tool] });

    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();

    const first = await instance.inject({
      method: "POST",
      url: `/investigations/${created.id}/cancel`,
    });
    const second = await instance.inject({
      method: "POST",
      url: `/investigations/${created.id}/cancel`,
    });

    expect(first.statusCode).toBe(202);
    expect(second.statusCode).toBe(202);
    expect(second.json<Investigation>().id).toBe(created.id);
  });

  it("carries the whole run to a terminal INVESTIGATION_CANCELLED on the real SSE wire, with its three counts", async () => {
    // **The full stack**: the route records the flag, the orchestrator's loop
    // reads it, the terminal event is serialised through
    // `toWireInvestigationEvent`, and the HTTP response ENDS — which is the
    // one property that cannot be read from the store, and the whole reason
    // `INVESTIGATION_CANCELLED` is a member of `TERMINAL_EVENT_TYPES`.
    const gate = stuckTool();
    const quick = quickTool();
    const { instance } = serverWith({ tools: [gate.tool, quick.tool] });

    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();

    await instance.inject({
      method: "POST",
      url: `/investigations/${created.id}/cancel`,
    });
    gate.resolve();
    await settle();

    const stream = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });

    expect(stream.statusCode).toBe(200);
    const frames = parseSseFrames(stream.body);
    expect(frames.at(-1)?.event).toBe("INVESTIGATION_CANCELLED");
    expect(
      frames.filter((frame) => frame.event === "INVESTIGATION_CANCELLED"),
    ).toHaveLength(1);
    // The second tool never ran — its own step has no `STEP_STARTED` at all.
    expect(quick.calls()).toBe(0);
    expect(
      frames.filter((frame) => frame.event === "STEP_STARTED"),
    ).toHaveLength(1);

    const terminal = frames.at(-1)?.data as {
      status: string;
      cancelledAt: string;
      completedStepCount: number;
      failedStepCount: number;
      notRunStepCount: number;
    };
    expect(terminal.status).toBe("cancelled");
    // An ISO instant, which is what `asInstant` promises and what a browser's
    // own decoder requires as a non-empty string.
    expect(terminal.cancelledAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u,
    );
    expect(terminal.completedStepCount).toBe(1);
    expect(terminal.failedStepCount).toBe(0);
    expect(terminal.notRunStepCount).toBe(1);
  });
});

describe("GET /investigations/:id/events", () => {
  it("is a real text/event-stream with no gzip Content-Encoding", async () => {
    const { instance } = serverWith();
    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    await settle();

    const response = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });

    expect(response.headers["content-type"]).toBe("text/event-stream");
    expect(response.headers["content-encoding"]).toBeUndefined();
    // `@fastify/cors`'s own hook never runs on a hijacked reply, which is
    // the same mechanism that makes the correlation-id header need
    // writing by hand two lines up in `routes/investigations.ts` — so
    // both halves of the CORS contract are written there too. Without
    // this, a real browser's `fetch()` to this route fails outright
    // (`TypeError: Failed to fetch`) while this very assertion, run
    // through `app.inject()`, would stay green regardless — `inject()`
    // never enforces the policy a header merely states, which is `curl`'s
    // own blind spot restated.
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(response.headers["access-control-expose-headers"]).toBe(
      REQUEST_ID_HEADER,
    );
  });

  it("404s for an unknown investigation id", async () => {
    const { instance } = serverWith();

    const response = await instance.inject({
      method: "GET",
      url: "/investigations/no-such-id/events",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "NOT_FOUND" });
  });

  it("replays the full seven-event sequence, byte-identical to a from-the-start attach", async () => {
    const { instance } = serverWith();
    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    await settle();

    const response = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });

    const frames = parseSseFrames(response.body);
    const events = frames.map((frame) => frame.data as InvestigationEvent);

    // Strictly increasing seq, from 1. **Seven since Task 7.3.1**, not six:
    // the tool's `nothing-observed` refusal now mints a `Finding` and the
    // orchestrator emits `FINDING_CREATED` for it, between that step's
    // `TOOL_CALL_COMPLETED` and its `STEP_COMPLETED`. An `inapplicable`
    // outcome would mint none and this would be six again, which is the one
    // place the arity is a fact about the outcome rather than about the
    // pipeline.
    expect(events.map((event) => event.seq)).toStrictEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);

    // Exactly one INVESTIGATION_STARTED, first; one INVESTIGATION_COMPLETED,
    // last — asserted as pairing predicates over the events present, not as
    // one hard-coded six-item literal (Done-when 6: Story 7.2 adds a second
    // tool and this must still hold).
    const started = events.filter((e) => e.type === "INVESTIGATION_STARTED");
    const completed = events.filter(
      (e) => e.type === "INVESTIGATION_COMPLETED",
    );
    expect(started).toHaveLength(1);
    expect(completed).toHaveLength(1);
    expect(events[0]?.type).toBe("INVESTIGATION_STARTED");
    expect(events.at(-1)?.type).toBe("INVESTIGATION_COMPLETED");

    // Every STEP_STARTED precedes its own step's TOOL_CALL_STARTED,
    // TOOL_CALL_COMPLETED and STEP_COMPLETED — over ids, not positions.
    const byStepId = new Map<string, InvestigationEvent[]>();
    for (const event of events) {
      if (!("stepId" in event)) continue;
      const forStep = byStepId.get(event.stepId) ?? [];
      forStep.push(event);
      byStepId.set(event.stepId, forStep);
    }
    for (const stepEvents of byStepId.values()) {
      expect(stepEvents.map((event) => event.type)).toStrictEqual([
        "STEP_STARTED",
        "TOOL_CALL_STARTED",
        "TOOL_CALL_COMPLETED",
        "STEP_COMPLETED",
      ]);
    }

    // A replay from the beginning is byte-identical to a second one — the
    // store's own log is immutable once an investigation is complete.
    const replay = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });
    expect(replay.body).toBe(response.body);
  });

  it("carries the real tool outcome, with no change field and no internal detail", async () => {
    const { instance } = serverWith();
    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    await settle();

    const response = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });
    const frames = parseSseFrames(response.body);
    const toolCallCompleted = frames.find(
      (frame) => frame.event === "TOOL_CALL_COMPLETED",
    );
    expect(toolCallCompleted).toBeDefined();

    const outcome = (
      toolCallCompleted?.data as {
        outcome: { kind: string; value?: Record<string, unknown> };
      }
    ).outcome;
    expect(outcome.kind).toBe("ok");
    expect(outcome.value?.symbol).toBe("NVDA");
    expect(outcome.value).not.toHaveProperty("change");
    // A hand-audit against SSE's own bypass of `fast-json-stringify`
    // (Done-when 7): the only fields on the wire are the ones
    // `toWireSecuritySnapshot` names.
    expect(Object.keys(outcome.value ?? {}).sort()).toStrictEqual([
      "ageMs",
      "high",
      "low",
      "observedAt",
      "open",
      "price",
      "source",
      "symbol",
      "volume",
    ]);
  });

  // ------------------------------------- the third outcome kind, on the wire
  //
  // **Task 7.2.4's Done-when 2, as the wire-level test it was reworded to
  // ask for.** The checklist itself deliberately discards
  // `TOOL_CALL_COMPLETED`'s outcome today (`investigation-checklist-state.ts`,
  // by Task 7.1.4's own decision — drawing a step's own outcome word is Story
  // 7.3's), so "visibly distinct on screen" is not a property this task can
  // establish. What it CAN establish, and what everything later depends on,
  // is that the third kind survives the whole stack: `excessMoveReference` →
  // `excessMoveFactor` → the tool → `toWireInvestigationEvent` → the SSE
  // frame, carrying `because` and not `reason`.
  //
  // The tool is the real one over the real curated universe, with no bars at
  // all — which is exactly CI's store, and the one state where this answer is
  // reachable on a gated machine, because both inapplicabilities are decided
  // from the universe rather than from any store.

  const inapplicableOutcomeFor = async (symbol: string): Promise<unknown> => {
    const { instance } = serverWith({
      tools: [
        toRunnableTool(
          createCompareSecuritiesTool({
            referenceOf: (ticker) => REFERENCES.get(ticker),
            windowOf: () => [],
            baselineOf: () => undefined,
            grid: { spanMinutes: 5, feed: "sip" },
          }),
          (subjectSymbols) => {
            const [subject] = subjectSymbols;
            if (subject === undefined) throw new Error("test setup");
            return { symbol: subject };
          },
          toWireCompareSecurities,
          toCompareSecuritiesFinding,
        ),
      ],
    });

    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol },
      })
    ).json<Investigation>();
    await settle();

    const response = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });
    const frames = parseSseFrames(response.body);
    const toolCallCompleted = frames.find(
      (frame) => frame.event === "TOOL_CALL_COMPLETED",
    );
    expect(toolCallCompleted).toBeDefined();
    return (toolCallCompleted?.data as { outcome: unknown }).outcome;
  };

  it("carries kind inapplicable with because is-benchmark for a sector ETF", async () => {
    // `XLK` IS the fund technology is measured against; the excess would be
    // exactly `0` for ever and no backfill will change that.
    expect(await inapplicableOutcomeFor("XLK")).toStrictEqual({
      kind: "inapplicable",
      because: "is-benchmark",
    });
  });

  it("carries kind inapplicable with because no-sector for a market proxy", async () => {
    expect(await inapplicableOutcomeFor("SPY")).toStrictEqual({
      kind: "inapplicable",
      because: "no-sector",
    });
  });

  it("refuses rather than answers inapplicable for an equity with no bars", async () => {
    // The pair that makes the distinction worth having: the SAME tool, the
    // SAME empty store, two securities, two different KINDS of answer. An
    // equity's absence is a wait; a sector ETF's is permanent.
    expect(await inapplicableOutcomeFor("NVDA")).toStrictEqual({
      kind: "refused",
      reason: "no-subject-move",
    });
  });

  it("refuses honestly for an untracked security, through the full stack", async () => {
    const { instance } = serverWith({ universe: new Set<string>() });
    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    await settle();

    const response = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });
    const frames = parseSseFrames(response.body);
    const toolCallCompleted = frames.find(
      (frame) => frame.event === "TOOL_CALL_COMPLETED",
    );
    expect(
      (toolCallCompleted?.data as { outcome: unknown }).outcome,
    ).toStrictEqual({ kind: "refused", reason: "not-tracked" });
  });

  // -------------------------------------------------------- the keepalive
  //
  // Azure Container Apps' ingress has a 240 s IDLE timeout (`HOSTING.md`),
  // so a five-step run held open with nothing to say would be cut by the
  // platform. The interval is injectable for exactly this: a test that
  // had to wait 80 s for the real one is a test nobody runs.

  it("writes an SSE keepalive comment on an open stream, on the injected interval", async () => {
    const { tool, resolve } = stuckTool();
    const { instance } = serverWith({ tools: [tool], keepaliveIntervalMs: 5 });
    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();

    // The stream stays open while the tool is gated, so the interval
    // fires several times before anything terminal arrives.
    const pending = instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });
    await new Promise((done) => setTimeout(done, 60));
    resolve();
    const response = await pending;

    const comments = response.body
      .split("\n\n")
      .filter((chunk) => chunk.startsWith(": keepalive"));
    expect(comments.length).toBeGreaterThan(0);
    // And it never becomes an event: `seq` still counts real events only,
    // and the keepalive carries no `id:`, `event:` or `data:` line.
    expect(comments.every((chunk) => chunk === ": keepalive")).toBe(true);
    expect(
      parseSseFrames(response.body).map(
        (frame) => (frame.data as { seq: number }).seq,
      ),
    ).toStrictEqual([1, 2, 3, 4, 5, 6]);
  });

  it("writes NO keepalive on a stream that closes immediately", async () => {
    // The already-complete replay case, which is the common one — the
    // interval is cleared in the same `finally` that ends the response,
    // so a stream that never waits never writes a comment. Asserted
    // against the SAME short interval, so this is the clearing being
    // observed rather than 80 seconds not having elapsed.
    const { instance } = serverWith({ keepaliveIntervalMs: 5 });
    const created = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    await settle();

    const response = await instance.inject({
      method: "GET",
      url: `/investigations/${created.id}/events?from=0`,
    });

    expect(response.body).not.toContain(": keepalive");
  });

  // ------------------------------------------------- the thrown-tool net

  // **Rewritten 2026-11-30 (Task 7.5.1), deliberately rather than deleted.**
  // Both properties this asserted are kept — the stream terminates rather
  // than hanging, and the second press is a new investigation — and the
  // terminal event is `INVESTIGATION_COMPLETED` now, because a thrown tool
  // fails its own step and the run carries on (Story 7.5's AC 2/AC 3).
  it("a thrown tool ends the stream and leaves Investigate pressable again", async () => {
    const throwing: RunnableTool = {
      name: "get_security_snapshot",
      description: "Measure move",
      run: () => {
        throw new Error("the store was unreachable");
      },
    };
    const { instance } = serverWith({ tools: [throwing] });

    const first = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    await settle();

    // The stream terminates rather than hanging — without
    // `INVESTIGATION_FAILED` being terminal this `inject()` never
    // resolves at all, which is the failure mode this asserts away.
    const response = await instance.inject({
      method: "GET",
      url: `/investigations/${first.id}/events?from=0`,
    });
    const frames = parseSseFrames(response.body);
    expect(frames.at(-1)?.event).toBe("INVESTIGATION_COMPLETED");
    // The failure is the STEP's, and it reaches the wire carrying a closed
    // vocabulary word rather than the thrown message — the reader-facing
    // sentence is composed in the browser from the step's own description.
    const failed = frames.find((frame) => frame.event === "STEP_FAILED");
    expect(failed?.data).toStrictEqual({
      type: "STEP_FAILED",
      seq: 4,
      investigationId: first.id,
      stepId: expect.any(String) as unknown,
      durationMs: expect.any(Number) as unknown,
      reason: "tool-threw",
    });
    expect(response.body).not.toContain("the store was unreachable");
    expect(frames.map((frame) => frame.event)).not.toContain(
      "INVESTIGATION_FAILED",
    );

    // And the second press is a NEW investigation — the whole reason this
    // net exists, because the idempotency guard looks for a `running` one.
    const second = (
      await instance.inject({
        method: "POST",
        url: "/investigations",
        payload: { symbol: "NVDA" },
      })
    ).json<Investigation>();
    expect(second.id).not.toBe(first.id);
  });
});

describe("GET /investigations", () => {
  /** One stored investigation, seeded straight into the store — this route is
   * a read, so driving it through `POST` as well would make every assertion
   * about the pipeline's own timing rather than about the selection. */
  const stored = (
    id: string,
    status: Investigation["status"],
    createdAt: string,
    symbol = "NVDA",
  ): Investigation => ({
    id: toInvestigationId(id),
    title: `Investigate ${symbol}`,
    createdAt: new Date(createdAt),
    mode: "live",
    status,
    subjectSymbols: [toTicker(symbol)],
    currentTime: new Date(createdAt),
    steps: [],
  });

  it("answers an empty envelope for a store nobody has pressed Investigate in", async () => {
    // **CI's and every fresh process's permanent state**, and a correct answer
    // rather than a 404: the region draws its held rows and says so.
    const { instance } = serverWith();

    const response = await instance.inject({
      method: "GET",
      url: "/investigations",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toStrictEqual({ investigations: [], total: 0 });
  });

  it("answers one investigation as four fields, with no steps on the wire", async () => {
    const { instance, store } = serverWith();
    store.create(stored("inv-1", "running", "2026-11-16T13:00:00.000Z"));

    const body = (
      await instance.inject({ method: "GET", url: "/investigations" })
    ).json<InvestigationListResponse>();

    expect(body.total).toBe(1);
    expect(body.investigations).toStrictEqual([
      {
        id: "inv-1",
        subjectSymbols: ["NVDA"],
        status: "running",
        createdAt: "2026-11-16T13:00:00.000Z",
      },
    ]);
  });

  it("is readable by the shared predicate the browser uses", async () => {
    // A pass-through proves fidelity and never correctness, so the thing worth
    // asserting here is that the one reader on the other side accepts this
    // body — the contract, not the bytes.
    const { instance, store } = serverWith();
    store.create(stored("inv-1", "completed", "2026-11-16T13:00:00.000Z"));

    const response = await instance.inject({
      method: "GET",
      url: "/investigations",
    });

    expect(isInvestigationListResponse(response.json())).toBe(true);
  });

  it("caps at five rows and states the population they were drawn from", async () => {
    const { instance, store } = serverWith();
    for (let at = 0; at < 9; at += 1) {
      store.create(
        stored(
          `inv-${String(at)}`,
          "completed",
          `2026-11-16T0${String(at)}:00:00.000Z`,
        ),
      );
    }

    const body = (
      await instance.inject({ method: "GET", url: "/investigations" })
    ).json<InvestigationListResponse>();

    expect(body.investigations).toHaveLength(5);
    expect(body.total).toBe(9);
    // The five NEWEST, not the five the store happened to hand over first.
    expect(body.investigations.map((row) => row.id)).toStrictEqual([
      "inv-8",
      "inv-7",
      "inv-6",
      "inv-5",
      "inv-4",
    ]);
  });

  it("puts a running investigation above a newer terminal one", async () => {
    const { instance, store } = serverWith();
    store.create(stored("done", "completed", "2026-11-16T14:00:00.000Z"));
    store.create(stored("live", "running", "2026-11-16T09:00:00.000Z"));

    const body = (
      await instance.inject({ method: "GET", url: "/investigations" })
    ).json<InvestigationListResponse>();

    expect(body.investigations.map((row) => row.id)).toStrictEqual([
      "live",
      "done",
    ]);
  });

  it("keeps two investigations of ONE security as two rows", async () => {
    // Story 7.6's Gate 1: the common Story-7.5 case is a cancelled run
    // immediately followed by a retry. They are different entities and are
    // never deduplicated by ticker.
    const { instance, store } = serverWith();
    store.create(stored("first", "cancelled", "2026-11-16T13:00:00.000Z"));
    store.create(stored("retry", "running", "2026-11-16T13:00:01.000Z"));

    const body = (
      await instance.inject({ method: "GET", url: "/investigations" })
    ).json<InvestigationListResponse>();

    expect(body.investigations.map((row) => row.id)).toStrictEqual([
      "retry",
      "first",
    ]);
    expect(
      body.investigations.map((row) => row.subjectSymbols[0]),
    ).toStrictEqual(["NVDA", "NVDA"]);
  });

  it("sees an investigation a POST created, through the one store", async () => {
    // The end-to-end half: the region's rows are the same state the security
    // page's own press writes, rather than a second copy of it.
    const { instance } = serverWith();
    await instance.inject({
      method: "POST",
      url: "/investigations",
      payload: { symbol: "NVDA" },
    });
    await settle();

    const body = (
      await instance.inject({ method: "GET", url: "/investigations" })
    ).json<InvestigationListResponse>();

    expect(body.total).toBe(1);
    expect(body.investigations[0]?.subjectSymbols).toStrictEqual(["NVDA"]);
  });
});

/** A minimal SSE frame reader for this test's own fixtures — no event this
 * route ever sends spans a blank line, so splitting on `\n\n` is enough.
 *
 * **Comment frames are dropped here rather than thrown on** (Task 7.2.1):
 * the keepalive is a bare `: keepalive`, which carries no `data:` line and
 * is a no-op by the SSE specification. Left throwing, this helper would
 * have turned every keepalive into a `malformed SSE frame` failure in
 * tests that are about something else entirely. */
function parseSseFrames(
  body: string,
): { event: string; id: string; data: unknown }[] {
  return body
    .split("\n\n")
    .filter((chunk) => chunk.trim().length > 0)
    .filter((chunk) =>
      chunk.split("\n").some((line) => line.startsWith("data: ")),
    )
    .map((chunk) => {
      const lines = chunk.split("\n");
      const idLine = lines.find((line) => line.startsWith("id: "));
      const eventLine = lines.find((line) => line.startsWith("event: "));
      const dataLine = lines.find((line) => line.startsWith("data: "));
      if (
        idLine === undefined ||
        eventLine === undefined ||
        dataLine === undefined
      ) {
        throw new Error(`malformed SSE frame: ${chunk}`);
      }
      return {
        id: idLine.slice("id: ".length),
        event: eventLine.slice("event: ".length),
        data: JSON.parse(dataLine.slice("data: ".length)) as unknown,
      };
    });
}
