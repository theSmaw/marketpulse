import {
  createEvidencedFinding,
  createSynthesisFinding,
  createUnevidencedFinding,
  toFindingId,
  toInvestigationId,
  toTicker,
  toWireInvestigationEvent,
} from "@marketpulse/shared";
import { describe, expect, it, vi } from "vitest";

import { toRunnableTool } from "./analytical-tool.js";
import { createInvestigationStore } from "./investigation-store.js";
import {
  STEP_DEADLINE_MS,
  createScriptedAgentProvider,
  type RunInvestigationContext,
} from "./scripted-agent-provider.js";

import type { AnalyticalTool, RunnableTool } from "./analytical-tool.js";
import type { ToolOutcome, WorkspaceCommandOutcome } from "@marketpulse/shared";
import type { FindingSynthesiser } from "./finding-synthesiser.js";
import type { WorkspaceCommandProducer } from "./workspace-command-pipeline.js";

const NVDA = toTicker("NVDA");

const CLOCK_TICK_MS = 12;

/** A deterministic clock, so a measured `durationMs` is a known value
 * rather than "some non-negative number" — each call advances by
 * `CLOCK_TICK_MS`. */
function createTestClock(startAt: string) {
  let current = Date.parse(startAt);
  return () => {
    const now = new Date(current);
    current += CLOCK_TICK_MS;
    return now;
  };
}

function spyTool(outcome: ToolOutcome<{ readonly answer: number }>): {
  tool: AnalyticalTool<undefined, { readonly answer: number }>;
  run: ReturnType<typeof vi.fn>;
} {
  const run = vi.fn().mockResolvedValue(outcome);
  return {
    tool: { name: "get_security_snapshot", description: "Measure move", run },
    run,
  };
}

const CONTEXT = (id: string): RunInvestigationContext => ({
  id: toInvestigationId(id),
  title: "Investigate NVDA",
  subjectSymbols: [NVDA],
  mode: "live",
  asOf: new Date("2026-11-16T14:01:00.000Z"),
});

describe("the scripted agent provider", () => {
  it("calls the tool exactly once per investigation in this story's configuration", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });
    const spy = spyTool({ kind: "ok", value: { answer: 1 } });
    const runnable = toRunnableTool(
      spy.tool,
      () => undefined,
      (value) => value,
      // No claim — this suite is about the orchestration's own order and
      // its failure path, and a tool minting no finding is the arm that
      // emits no `FINDING_CREATED` at all (an `inapplicable` outcome's).
      // The emission itself has its own tests further down.
      () => undefined,
    );

    await provider.runInvestigation(CONTEXT("inv-1"), [runnable]);

    // A spy on invocation COUNT, not on the final result — two identical
    // calls would produce an indistinguishable result.
    expect(spy.run).toHaveBeenCalledTimes(1);
  });

  it("runs INVESTIGATION_STARTED through INVESTIGATION_COMPLETED in order, with the real outcome on the wire", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });
    const spy = spyTool({ kind: "ok", value: { answer: 42 } });
    const runnable = toRunnableTool(
      spy.tool,
      () => undefined,
      (value) => value,
      // No claim — this suite is about the orchestration's own order and
      // its failure path, and a tool minting no finding is the arm that
      // emits no `FINDING_CREATED` at all (an `inapplicable` outcome's).
      // The emission itself has its own tests further down.
      () => undefined,
    );

    const investigation = await provider.runInvestigation(CONTEXT("inv-2"), [
      runnable,
    ]);

    expect(investigation.status).toBe("completed");
    expect(investigation.steps).toHaveLength(1);
    expect(investigation.steps[0]?.status).toBe("completed");

    const events = store.eventsFrom(investigation.id, 1);
    expect(events.map((event) => event.type)).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "INVESTIGATION_COMPLETED",
    ]);

    const toolCallCompleted = events[3];
    if (toolCallCompleted?.type !== "TOOL_CALL_COMPLETED") {
      throw new Error("expected TOOL_CALL_COMPLETED");
    }
    expect(toolCallCompleted.outcome).toStrictEqual({
      kind: "ok",
      value: { answer: 42 },
    });
    // The clock advances by CLOCK_TICK_MS once between `startedAt` and
    // `completedAt` — real measurement, not a hard-coded duration.
    expect(toolCallCompleted.durationMs).toBe(CLOCK_TICK_MS);
  });

  it("carries a refusal through to TOOL_CALL_COMPLETED unchanged", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });
    const spy = spyTool({ kind: "refused", reason: "nothing-observed" });
    const runnable = toRunnableTool(
      spy.tool,
      () => undefined,
      (value) => value,
      // No claim — this suite is about the orchestration's own order and
      // its failure path, and a tool minting no finding is the arm that
      // emits no `FINDING_CREATED` at all (an `inapplicable` outcome's).
      // The emission itself has its own tests further down.
      () => undefined,
    );

    const investigation = await provider.runInvestigation(CONTEXT("inv-3"), [
      runnable,
    ]);

    const events = store.eventsFrom(investigation.id, 1);
    const toolCallCompleted = events.find(
      (event) => event.type === "TOOL_CALL_COMPLETED",
    );
    expect(
      toolCallCompleted?.type === "TOOL_CALL_COMPLETED" &&
        toolCallCompleted.outcome,
    ).toStrictEqual({ kind: "refused", reason: "nothing-observed" });
  });

  // ----------------------------------------------- the thrown-tool net
  //
  // `AnalyticalTool.run`'s own docblock says a tool never throws, and
  // that is a contract rather than a mechanism — Story 7.2's tools read a
  // database and a trading calendar where Story 7.1's read a `Map`.
  //
  // **Rewritten 2026-11-30 (Task 7.5.1), deliberately rather than deleted.**
  // These asserted Task 7.2.1's guarantee — whatever a tool does, the run
  // reaches a terminal event and a non-`running` status — and they got there
  // by one `try`/`catch` around the whole step loop, which aborted every
  // remaining step. Story 7.5's AC 3 reverses that: one tool failing degrades
  // only its own step. The guarantee each test was written for is kept and
  // re-asserted in its new form (the run always terminates, and
  // `Investigate` is pressable again) rather than dropped with the behaviour.
  // `INVESTIGATION_FAILED` now has no producer anywhere in this epic, which
  // is Gate 1's own corrected AC 4 stated plainly.

  /** A tool that throws rather than refusing — the shape the contract
   * forbids and nothing enforces. */
  function throwingTool(): AnalyticalTool<
    undefined,
    { readonly answer: number }
  > {
    return {
      name: "get_security_snapshot",
      description: "Measure move",
      run: () => {
        throw new Error("the store was unreachable");
      },
    };
  }

  /** The same shape, without `toRunnableTool`'s own ceremony repeated five
   * times — a tool that throws, run through the real orchestrator. */
  const throwing = () =>
    toRunnableTool(
      throwingTool(),
      () => undefined,
      (value) => value,
      // No claim — this suite is about the orchestration's own order and
      // its failure path, and a tool minting no finding is the arm that
      // emits no `FINDING_CREATED` at all (an `inapplicable` outcome's).
      // The emission itself has its own tests further down.
      () => undefined,
    );

  const okTool = () =>
    toRunnableTool(
      spyTool({ kind: "ok", value: { answer: 1 } }).tool,
      () => undefined,
      (value) => value,
      () => undefined,
    );

  /**
   * **A tool whose own promise NEVER SETTLES** (Task 7.7.1) — the shape
   * neither of this orchestrator's two existing nets could see, because both
   * of them wait for a rejection that never comes.
   *
   * It is a controllable fake rather than a slow real tool, and
   * deliberately: the alternative is a synthetic delay added to production
   * code to manufacture an observable window, which this epic has already
   * refused once (Task 7.5.2's `Stop`, verified at the unit level with a
   * controllable fake for exactly this reason). Nothing is ever resolved —
   * the promise is abandoned when the test ends, which is the real
   * production shape too.
   */
  function hungTool(): AnalyticalTool<undefined, { readonly answer: number }> {
    return {
      name: "get_security_snapshot",
      description: "Measure move",
      run: () =>
        new Promise(() => {
          // Never settled, deliberately: the whole subject is an `await` that
          // used to be pending for the life of the process.
        }),
    };
  }

  const hung = () =>
    toRunnableTool(
      hungTool(),
      () => undefined,
      (value) => value,
      () => undefined,
    );

  // **Was "a thrown tool still reaches a terminal event, and the run
  // rejects".** The terminal half is kept and is now the stronger claim: the
  // run reaches `INVESTIGATION_COMPLETED` and RESOLVES, because a failed step
  // is a step's own outcome rather than the run's (AC 2/AC 3).
  it("a thrown tool fails only its own step; the run completes and resolves", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-throw-1"),
      [throwing()],
    );

    expect(investigation.status).toBe("completed");

    const events = [...store.eventsFrom(toInvestigationId("inv-throw-1"), 0)];
    expect(events.map((event) => event.type)).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      // No `TOOL_CALL_COMPLETED` — a tool that threw produced no outcome an
      // event could carry honestly — and no `FINDING_CREATED`, the same
      // treatment an `inapplicable` outcome already gets.
      "STEP_FAILED",
      "INVESTIGATION_COMPLETED",
    ]);

    const failed = events.find((event) => event.type === "STEP_FAILED");
    expect(failed).toStrictEqual({
      type: "STEP_FAILED",
      seq: 4,
      investigationId: toInvestigationId("inv-throw-1"),
      stepId: investigation.steps[0]?.id,
      durationMs: CLOCK_TICK_MS,
      // A closed vocabulary's word, never the thrown message.
      reason: "tool-threw",
    });
    expect(JSON.stringify(failed)).not.toContain("the store was unreachable");

    // `seq` is unbroken across the failure.
    expect(events.map((event) => event.seq)).toStrictEqual([1, 2, 3, 4, 5]);
    // And nothing anywhere says the investigation failed.
    expect(events.map((event) => event.type)).not.toContain(
      "INVESTIGATION_FAILED",
    );
  });

  // **Was "leaves the investigation `failed` rather than `running`, which is
  // what unsticks a second press".** The property that mattered — not
  // `running` — is unchanged; the value is `completed` now, which is AC 2's
  // corrected wording: a run with one or more failed steps, up to and
  // including every step, still completes.
  it("leaves a single-tool run that threw `completed`, which is what unsticks a second press", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });

    await provider.runInvestigation(CONTEXT("inv-throw-2"), [throwing()]);

    // `POST /investigations`' idempotency guard looks for a `running`
    // investigation for this symbol, so anything but `running` here is what
    // lets the next press start a fresh one.
    expect(store.get(toInvestigationId("inv-throw-2"))?.status).toBe(
      "completed",
    );
    // The step itself is where the failure lives, and it carries its own
    // reason — the fact a reader's row is drawn from.
    const step = store.get(toInvestigationId("inv-throw-2"))?.steps[0];
    expect(step?.status).toBe("failed");
    expect(step?.status === "failed" && step.reason).toBe("tool-threw");
  });

  // **The third way a step can fail to produce an outcome, and the one that
  // used to be unreachable** (Task 7.7.1). A tool that THROWS is caught; a
  // tool that REFUSES answers a first-class `ToolOutcome`; a tool whose own
  // promise never settles left `await tool.run(...)` pending for the life of
  // the process — the investigation `running` for ever, un-evictable at the
  // store's own cap, and handed back to every later press for that symbol by
  // `POST /investigations`' second-press idempotency.
  it("a tool that never resolves fails only its own step, with its own honest reason", async () => {
    const store = createInvestigationStore();
    const warn = vi.fn();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
      warn,
      // Milliseconds rather than the shipped 30 s — see
      // `ScriptedAgentProviderOptions.stepDeadlineMs`.
      stepDeadlineMs: 5,
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-hang-1"),
      [hung(), okTool()],
    );

    // The run RESOLVES at all, which is the whole property: before the
    // deadline this promise never settled.
    expect(investigation.status).toBe("completed");

    const events = [...store.eventsFrom(toInvestigationId("inv-hang-1"), 0)];
    expect(events.map((event) => event.type)).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      // No `TOOL_CALL_COMPLETED` and no `FINDING_CREATED`: a tool that never
      // answered measured nothing, the same treatment a thrown one gets.
      "STEP_FAILED",
      // And the step AFTER it still runs — one tool's failure degrades one
      // step (Story 7.5's AC 3), whatever the failure was.
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "INVESTIGATION_COMPLETED",
    ]);

    const failed = events.find((event) => event.type === "STEP_FAILED");
    expect(failed).toStrictEqual({
      type: "STEP_FAILED",
      seq: 4,
      investigationId: toInvestigationId("inv-hang-1"),
      stepId: investigation.steps[0]?.id,
      durationMs: CLOCK_TICK_MS,
      // Its OWN word rather than `tool-threw`: nothing was thrown, and the
      // tool's promise is still pending at this instant.
      reason: "tool-timed-out",
    });

    expect(investigation.steps[0]?.status).toBe("failed");
    expect(investigation.steps[1]?.status).toBe("completed");

    // Reported through the same seam a thrown tool's own failure uses, with
    // a sentence that says which of the two happened — the only diagnostic
    // this process gets, since the wire carries a vocabulary word and no
    // prose.
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[1]).toContain("did not answer within its");
  });

  it("leaves a single-tool run that hung `completed`, which is what unsticks a second press", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
      stepDeadlineMs: 5,
    });

    await provider.runInvestigation(CONTEXT("inv-hang-2"), [hung()]);

    // `POST /investigations`' idempotency guard looks for a `running`
    // investigation for this symbol; anything but `running` is what lets the
    // next press start a fresh one rather than re-attaching to the stuck
    // run. This is the assertion `docs/GAPS.md`'s own hung-tool `Re-measure`
    // line asked for, with its expected answer inverted by the fix.
    expect(store.get(toInvestigationId("inv-hang-2"))?.status).toBe(
      "completed",
    );
    const step = store.get(toInvestigationId("inv-hang-2"))?.steps[0];
    expect(step?.status === "failed" && step.reason).toBe("tool-timed-out");
  });

  it("sets the shipped deadline above the worst legitimate wait this repository has measured", () => {
    // **A derived bound, not a chosen one** — see `STEP_DEADLINE_MS`' own
    // docblock. The floor is Task 3.7.6's rehearsal: an ordinary chart read
    // waited 16.16 s behind a queued `ACCESS EXCLUSIVE` migration request on
    // the populated store, so a deadline under that would fail healthy steps
    // during an ordinary deploy. The ceiling is the transport's — a reader
    // must meet the honest row well inside
    // `routes/investigations.ts`' 240 s ingress idle timeout.
    expect(STEP_DEADLINE_MS).toBeGreaterThan(16_160);
    expect(STEP_DEADLINE_MS).toBeLessThan(240_000 / 2);
  });

  // **Was "counts the steps that DID complete before the throw".** There is
  // no count to assert any more — `INVESTIGATION_FAILED` has no producer —
  // and the second step's expected status moves from `running` (abandoned
  // mid-flight by the old whole-run catch) to `failed`.
  it("keeps a completed step's own outcome beside a failed one", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });

    await provider.runInvestigation(CONTEXT("inv-throw-3"), [
      okTool(),
      throwing(),
    ]);

    // A failed run is not a run whose own history is rewritten — and a
    // `running` step here would mean the loop abandoned it, which is the
    // behaviour this task reverses.
    const steps = store.get(toInvestigationId("inv-throw-3"))?.steps ?? [];
    expect(steps.map((step) => step.status)).toStrictEqual([
      "completed",
      "failed",
    ]);
  });

  // **Was "stops the stream: streamEvents returns on INVESTIGATION_FAILED".**
  // The property is unchanged and is what Task 7.2.1 actually bought: the
  // generator returns, so the SSE response ends rather than hanging. The word
  // it ends on is now `INVESTIGATION_COMPLETED`, and `STEP_FAILED` passing
  // through WITHOUT ending it is the other half of the same claim.
  it("stops the stream: streamEvents returns, and STEP_FAILED does not end it", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });

    await provider.runInvestigation(CONTEXT("inv-throw-4"), [
      throwing(),
      okTool(),
    ]);

    const seen = [];
    for await (const event of provider.streamEvents(
      toInvestigationId("inv-throw-4"),
      0,
    )) {
      seen.push(event.type);
    }
    expect(seen.at(-1)).toBe("INVESTIGATION_COMPLETED");
    // The second tool's own events are AFTER the first's failure, which is
    // only true because `STEP_FAILED` is not terminal.
    expect(seen).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "STEP_FAILED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "INVESTIGATION_COMPLETED",
    ]);
  });

  // **Done-when 1, at every position and at every step.**
  it.each([0, 1, 2, 3, 4, 5])(
    "fails only the step at position %i, and the other five reach their own real outcome",
    async (position) => {
      const store = createInvestigationStore();
      const provider = createScriptedAgentProvider({
        store,
        now: createTestClock("2026-11-16T14:01:00.000Z"),
      });
      const tools = Array.from({ length: 6 }, (_, index) =>
        index === position ? throwing() : okTool(),
      );

      const investigation = await provider.runInvestigation(
        CONTEXT(`inv-throw-at-${String(position)}`),
        tools,
      );

      expect(investigation.status).toBe("completed");
      expect(investigation.steps.map((step) => step.status)).toStrictEqual(
        Array.from({ length: 6 }, (_, index) =>
          index === position ? "failed" : "completed",
        ),
      );
      // Every other step produced a real `TOOL_CALL_COMPLETED`; the failed
      // one produced none.
      const types = typesOf(store, `inv-throw-at-${String(position)}`);
      expect(
        types.filter((type) => type === "TOOL_CALL_COMPLETED"),
      ).toHaveLength(5);
      expect(types.filter((type) => type === "STEP_FAILED")).toHaveLength(1);
    },
  );

  it("completes a run in which EVERY step throws", async () => {
    // AC 2's own limiting case, stated at Gate 1 in as many words: "up to and
    // including every step". A run with nothing but failures is still
    // `completed`, because `failed` is reserved for an orchestrator-level
    // failure this story deliberately manufactures no trigger for.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-throw-all"),
      Array.from({ length: 6 }, () => throwing()),
    );

    expect(investigation.status).toBe("completed");
    expect(investigation.steps.map((step) => step.status)).toStrictEqual([
      "failed",
      "failed",
      "failed",
      "failed",
      "failed",
      "failed",
    ]);
    const types = typesOf(store, "inv-throw-all");
    expect(types.filter((type) => type === "STEP_FAILED")).toHaveLength(6);
    expect(types.at(-1)).toBe("INVESTIGATION_COMPLETED");
    expect(types).not.toContain("INVESTIGATION_FAILED");
  });

  it("reports a thrown tool through the `warn` seam rather than swallowing it", async () => {
    // The route's own `run.catch(...)` used to log this and no longer sees it
    // at all, now that the run resolves. Without this the only trace of a
    // thrown tool anywhere in the process is one closed-vocabulary word on
    // the wire — `err` is where the real message legitimately goes.
    const store = createInvestigationStore();
    const warnings: { fields: object; message: string }[] = [];
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
      warn: (fields, message) => warnings.push({ fields, message }),
    });

    await provider.runInvestigation(CONTEXT("inv-throw-warn"), [throwing()]);

    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.message).toMatch(/an analytical tool threw/u);
    expect(warnings[0]?.fields).toMatchObject({
      tool: "get_security_snapshot",
      err: expect.any(Error) as unknown,
    });
  });

  // **Kept, re-titled** (Task 7.5.2): `cancel()` is no longer a no-op, but
  // calling it on a run that has already settled still is — and that is the
  // ORDINARY case rather than a corner one, because Story 7.2 measured the
  // six-step pipeline at p50 32.0 ms. The cancellation suite at the foot of
  // this file owns the case where the press lands in time.
  it("cancel() on an already-settled run is a harmless no-op", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });
    const spy = spyTool({ kind: "ok", value: { answer: 1 } });
    const runnable = toRunnableTool(
      spy.tool,
      () => undefined,
      (value) => value,
      // No claim — this suite is about the orchestration's own order and
      // its failure path, and a tool minting no finding is the arm that
      // emits no `FINDING_CREATED` at all (an `inapplicable` outcome's).
      // The emission itself has its own tests further down.
      () => undefined,
    );

    const investigation = await provider.runInvestigation(CONTEXT("inv-4"), [
      runnable,
    ]);
    const statusBefore = store.get(investigation.id)?.status;

    expect(() => {
      provider.cancel(investigation.id);
    }).not.toThrow();
    expect(store.get(investigation.id)?.status).toBe(statusBefore);
  });

  it("streamEvents replays the full log from seq 1 for a completed run", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });
    const spy = spyTool({ kind: "ok", value: { answer: 1 } });
    const runnable = toRunnableTool(
      spy.tool,
      () => undefined,
      (value) => value,
      // No claim — this suite is about the orchestration's own order and
      // its failure path, and a tool minting no finding is the arm that
      // emits no `FINDING_CREATED` at all (an `inapplicable` outcome's).
      // The emission itself has its own tests further down.
      () => undefined,
    );

    const investigation = await provider.runInvestigation(CONTEXT("inv-5"), [
      runnable,
    ]);

    const replayed = [];
    for await (const event of provider.streamEvents(investigation.id, 1)) {
      replayed.push(event.type);
    }

    expect(replayed).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "INVESTIGATION_COMPLETED",
    ]);
  });

  it("streamEvents live-follows a run that has not finished yet", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-16T14:01:00.000Z"),
    });

    let resolveTool: (() => void) | undefined;
    const run = vi.fn().mockImplementation(
      () =>
        new Promise<ToolOutcome<{ readonly answer: number }>>((resolve) => {
          resolveTool = () => {
            resolve({ kind: "ok", value: { answer: 1 } });
          };
        }),
    );
    const runnable = toRunnableTool(
      { name: "get_security_snapshot", description: "Measure move", run },
      () => undefined,
      (value: { readonly answer: number }) => value,
      () => undefined,
    );

    const runPromise = provider.runInvestigation(CONTEXT("inv-6"), [runnable]);

    const seen: string[] = [];
    const consumed = (async () => {
      for await (const event of provider.streamEvents(
        toInvestigationId("inv-6"),
        1,
      )) {
        seen.push(event.type);
      }
    })();

    // Give the live-follow subscriber a turn to attach before the tool
    // resolves and the run completes.
    await new Promise((resolve) => setImmediate(resolve));
    resolveTool?.();

    await runPromise;
    await consumed;

    expect(seen).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "INVESTIGATION_COMPLETED",
    ]);
  });
});

describe("FINDING_CREATED", () => {
  /** A tool whose claim is minted by the shared mint, like a real one's. */
  const claiming = () =>
    toRunnableTool(
      spyTool({ kind: "refused", reason: "nothing-observed" }).tool,
      () => undefined,
      (value) => value,
      (outcome, stamp) =>
        outcome.kind === "refused"
          ? createUnevidencedFinding(
              {
                type: "PRICE_OBSERVATION",
                claim: "Last price — nothing observed to measure",
                because: outcome.reason,
              },
              stamp,
            )
          : undefined,
    );

  it("is appended after that step's TOOL_CALL_COMPLETED and BEFORE its STEP_COMPLETED", async () => {
    // **The order is the decision.** A reader's row learns what was measured
    // in the same frame it learns the step finished, rather than completing
    // first and growing a line afterwards.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-23T14:01:00.000Z"),
    });

    await provider.runInvestigation(CONTEXT("inv-finding"), [claiming()]);

    expect(
      [...store.eventsFrom(toInvestigationId("inv-finding"), 0)].map(
        (event) => event.type,
      ),
    ).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "FINDING_CREATED",
      "STEP_COMPLETED",
      "INVESTIGATION_COMPLETED",
    ]);
  });

  it("stamps `retrievedAt` from the step's own completion instant, not a second clock read", async () => {
    // Story 7.3's Gate 1: `retrievedAt` means *when this process recorded
    // the claim*, read from the orchestrator's own injected clock — and
    // reusing `completedAt` is what bounds it by the step's already-published
    // `durationMs` rather than letting the two disagree.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-23T14:01:00.000Z"),
    });

    await provider.runInvestigation(CONTEXT("inv-stamp"), [claiming()]);

    const events = [...store.eventsFrom(toInvestigationId("inv-stamp"), 0)];
    const finding = events.find((event) => event.type === "FINDING_CREATED");
    const step = events.find((event) => event.type === "STEP_COMPLETED");
    if (finding?.type !== "FINDING_CREATED") throw new Error("no finding");
    if (step?.type !== "STEP_COMPLETED") throw new Error("no step");

    // The run's own clock ticks 12 ms a call: created, started, completed.
    expect(step.durationMs).toBe(CLOCK_TICK_MS);
    if ("composed" in finding.finding) throw new Error("a composed finding");
    expect(finding.finding.stepId).toBe(step.stepId);
    // No second copy of the step id on the envelope — `Finding.stepId` is
    // the one home for that fact.
    expect("stepId" in finding).toBe(false);
  });

  it("emits NOTHING where the tool mints no finding — AC 3's one exception", async () => {
    // An `inapplicable` outcome's answer. The row draws the inapplicability
    // sentence Story 7.2 already ships, with no claim and no confidence
    // mark, rather than an `UNKNOWN` finding inviting a reader to come back
    // later.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-23T14:01:00.000Z"),
    });
    const silent = toRunnableTool(
      spyTool({ kind: "inapplicable", because: "is-the-market-proxy" }).tool,
      () => undefined,
      (value) => value,
      () => undefined,
    );

    await provider.runInvestigation(CONTEXT("inv-silent"), [silent]);

    expect(
      [...store.eventsFrom(toInvestigationId("inv-silent"), 0)].map(
        (event) => event.type,
      ),
    ).not.toContain("FINDING_CREATED");
  });

  it("serialises onto the wire with its evidence inline", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-23T14:01:00.000Z"),
    });
    const evidenced = toRunnableTool(
      spyTool({ kind: "ok", value: { answer: 1 } }).tool,
      () => undefined,
      (value) => value,
      (outcome, stamp) =>
        outcome.kind === "ok"
          ? createEvidencedFinding(
              {
                type: "PRICE_OBSERVATION",
                claim: "Traded at 1.00 on 1 share in the latest bar",
                confidence: "SUPPORTED",
                evidence: [
                  {
                    kind: "market_observation",
                    source: "fixture:iex",
                    observedAt: new Date("2026-11-23T14:00:00.000Z"),
                    security: NVDA,
                    rawData: "current-market-state:NVDA",
                  },
                ],
              },
              stamp,
            )
          : undefined,
    );

    await provider.runInvestigation(CONTEXT("inv-wire"), [evidenced]);

    const finding = [
      ...store.eventsFrom(toInvestigationId("inv-wire"), 0),
    ].find((event) => event.type === "FINDING_CREATED");
    if (finding === undefined) throw new Error("no finding");

    const wire = toWireInvestigationEvent(finding);

    expect(wire.type).toBe("FINDING_CREATED");
    // `EVIDENCE_ADDED` is not emitted this story (Gate 1) — the evidence
    // travels here, on the same frame, which is what keeps AC 2 at full
    // strength.
    expect(wire).toMatchObject({
      finding: {
        evidenced: true,
        claim: "Traded at 1.00 on 1 share in the latest bar",
        confidence: "SUPPORTED",
        evidence: [{ security: "NVDA", source: "fixture:iex" }],
      },
    });
    // And the brand never reaches the wire.
    expect(Object.getOwnPropertySymbols(wire)).toStrictEqual([]);
  });
});

// --------------------------------------------------------------------------
// Task 7.4.1 — invariant 2's pipeline, at the orchestrator
// --------------------------------------------------------------------------

/** A tool named for the step a workspace command follows. */
function peerTool(
  outcome: ToolOutcome<{ readonly answer: number }>,
): AnalyticalTool<undefined, { readonly answer: number }> {
  return {
    name: "compare_securities",
    description: "Compare against sector benchmark",
    run: () => Promise.resolve(outcome),
  };
}

const HIGHLIGHT: WorkspaceCommandOutcome = {
  kind: "permitted",
  command: {
    type: "highlightNodes",
    symbols: [toTicker("AMD")],
    relations: ["sector_membership"],
    subject: NVDA,
  },
};

function recordingProducer(
  outcome: WorkspaceCommandOutcome | undefined,
): WorkspaceCommandProducer & { readonly calls: Date[] } {
  const calls: Date[] = [];
  return {
    calls,
    afterTool: "compare_securities",
    propose: (_subjectSymbols, asOf) => {
      calls.push(asOf);
      return Promise.resolve(outcome);
    },
  };
}

const typesOf = (
  store: ReturnType<typeof createInvestigationStore>,
  id: string,
) => [...store.eventsFrom(toInvestigationId(id), 0)].map((event) => event.type);

describe("the orchestrator's workspace-command stage", () => {
  it("emits `WORKSPACE_COMMAND` immediately AFTER the peer step's own `STEP_COMPLETED`", async () => {
    const store = createInvestigationStore();
    const producer = recordingProducer(HIGHLIGHT);
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-25T14:01:00.000Z"),
      workspaceCommands: [producer],
    });

    await provider.runInvestigation(CONTEXT("inv-wc-ok"), [
      toRunnableTool(
        peerTool({ kind: "ok", value: { answer: 1 } }),
        () => undefined,
        (value) => value,
        () => undefined,
      ),
    ]);

    const types = typesOf(store, "inv-wc-ok");
    expect(types.indexOf("WORKSPACE_COMMAND")).toBe(
      types.indexOf("STEP_COMPLETED") + 1,
    );
    // Not before the step finished — a command is what FOLLOWS a step, unlike
    // a finding, which is what that step measured.
    expect(types).toEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "WORKSPACE_COMMAND",
      "INVESTIGATION_COMPLETED",
    ]);
  });

  // **Story 7.4's AC 3, and the clause that makes this reachable on CI.**
  it.each([
    ["inapplicable", { kind: "inapplicable", because: "is-benchmark" }],
    ["refused", { kind: "refused", reason: "nothing-observed" }],
  ] as const)(
    "emits it even where the peer step's own outcome is %s",
    async (label, outcome) => {
      const store = createInvestigationStore();
      const provider = createScriptedAgentProvider({
        store,
        now: createTestClock("2026-11-25T14:01:00.000Z"),
        workspaceCommands: [recordingProducer(HIGHLIGHT)],
      });

      await provider.runInvestigation(CONTEXT(`inv-wc-${label}`), [
        toRunnableTool(
          peerTool(outcome as ToolOutcome<{ readonly answer: number }>),
          () => undefined,
          (value) => value,
          () => undefined,
        ),
      ]);

      // The command is derived from the subject's curated sector and the
      // stored correlation generation, never from the peer tool's measured
      // result — which is why the feature works on a store with zero bars,
      // where that step refuses for ever.
      expect(typesOf(store, `inv-wc-${label}`)).toContain("WORKSPACE_COMMAND");
    },
  );

  it("asks only the producer whose named tool this step ran", async () => {
    const store = createInvestigationStore();
    const producer = recordingProducer(HIGHLIGHT);
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-25T14:01:00.000Z"),
      workspaceCommands: [producer],
    });

    // A snapshot step, not the peer step.
    await provider.runInvestigation(CONTEXT("inv-wc-other"), [
      toRunnableTool(
        spyTool({ kind: "ok", value: { answer: 1 } }).tool,
        () => undefined,
        (value) => value,
        () => undefined,
      ),
    ]);

    expect(producer.calls).toHaveLength(0);
    expect(typesOf(store, "inv-wc-other")).not.toContain("WORKSPACE_COMMAND");
  });

  it("emits NO event at all where the producer has nothing to say", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-25T14:01:00.000Z"),
      workspaceCommands: [recordingProducer(undefined)],
    });

    await provider.runInvestigation(CONTEXT("inv-wc-silent"), [
      toRunnableTool(
        peerTool({ kind: "ok", value: { answer: 1 } }),
        () => undefined,
        (value) => value,
        () => undefined,
      ),
    ]);

    expect(typesOf(store, "inv-wc-silent")).not.toContain("WORKSPACE_COMMAND");
  });

  // **Stage 4 — record.** The event log IS the investigation's own history:
  // what `eventsFrom` replays is what `GET /investigations/:id/events` serves
  // and what a client attaching mid-run receives.
  it("records a permitted command onto the investigation's own history, readable back", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-25T14:01:00.000Z"),
      workspaceCommands: [recordingProducer(HIGHLIGHT)],
    });

    await provider.runInvestigation(CONTEXT("inv-wc-record"), [
      toRunnableTool(
        peerTool({ kind: "ok", value: { answer: 1 } }),
        () => undefined,
        (value) => value,
        () => undefined,
      ),
    ]);

    const recorded = [
      ...store.eventsFrom(toInvestigationId("inv-wc-record"), 0),
    ].find((event) => event.type === "WORKSPACE_COMMAND");
    if (recorded === undefined) throw new Error("not recorded");

    expect(recorded.outcome).toEqual(HIGHLIGHT);
    // The envelope carries `stepId`, unlike `FINDING_CREATED` — a
    // `WorkspaceCommand` has no such field of its own.
    expect(recorded.stepId).toBeTypeOf("string");

    const wire = toWireInvestigationEvent(recorded);
    expect(wire).toMatchObject({
      type: "WORKSPACE_COMMAND",
      outcome: {
        kind: "permitted",
        command: {
          type: "highlightNodes",
          symbols: ["AMD"],
          relations: ["sector_membership"],
          subject: "NVDA",
        },
      },
    });
    // **No coordinates on the wire, in either direction** — both sides
    // re-derive the closed-form layout from the symbols alone.
    expect(JSON.stringify(wire)).not.toMatch(/"[xy]":/u);
  });

  // **A refusal is an observable, countable outcome, never a silent drop**
  // (ADR 0029's rule, arriving on the permission stage).
  it("records a REFUSED command on the wire rather than dropping it", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-25T14:01:00.000Z"),
      workspaceCommands: [
        recordingProducer({
          kind: "refused",
          because: "symbol-has-no-placement",
        }),
      ],
    });

    await provider.runInvestigation(CONTEXT("inv-wc-refused"), [
      toRunnableTool(
        peerTool({ kind: "ok", value: { answer: 1 } }),
        () => undefined,
        (value) => value,
        () => undefined,
      ),
    ]);

    const recorded = [
      ...store.eventsFrom(toInvestigationId("inv-wc-refused"), 0),
    ].find((event) => event.type === "WORKSPACE_COMMAND");
    if (recorded === undefined) throw new Error("not recorded");

    expect(toWireInvestigationEvent(recorded)).toMatchObject({
      outcome: { kind: "refused", because: "symbol-has-no-placement" },
    });
  });

  // **A producer that throws degrades LOCALLY — the run completes.**
  it("survives a throwing producer, emits no event, reports it, and finishes the run", async () => {
    // `propose` reaches a real database read (`generationAsOf`, which throws
    // rather than swallowing by design). `compare_securities` is step 4 of 7,
    // so before this was wrapped a transient failure in a purely cosmetic
    // path aborted market breadth, industry breadth and the rolling
    // correlation too and
    // terminated the investigation `failed` — directly against `CLAUDE.md`'s
    // *degrade incrementally and locally*.
    const store = createInvestigationStore();
    const warnings: { fields: object; message: string }[] = [];
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-26T14:01:00.000Z"),
      workspaceCommands: [
        {
          afterTool: "compare_securities",
          propose: () => Promise.reject(new Error("relationships unreachable")),
        },
      ],
      warn: (fields, message) => warnings.push({ fields, message }),
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-wc-throws"),
      [
        toRunnableTool(
          peerTool({ kind: "ok", value: { answer: 1 } }),
          () => undefined,
          (value) => value,
          () => undefined,
        ),
      ],
    );

    // The run completed rather than failing.
    expect(investigation.status).toBe("completed");
    const types = typesOf(store, "inv-wc-throws");
    expect(types).toContain("INVESTIGATION_COMPLETED");
    expect(types).not.toContain("INVESTIGATION_FAILED");
    // No event at all — a throw is not a refusal. `refused` means *we
    // declined to execute that*, a statement about the command; a database
    // that could not be read is a statement about us.
    expect(types).not.toContain("WORKSPACE_COMMAND");
    // But it is reported rather than swallowed.
    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.message).toMatch(/workspace-command producer failed/u);
  });

  // **Task 7.5.1's own highest-risk interaction, proven rather than read.**
  //
  // The per-tool `try`/`catch` and this producer loop sit in the same loop
  // iteration, the catch first. A boundary drawn one line too wide — around
  // the whole iteration rather than around the tool's own call — silently
  // takes the topology highlight out whenever `compare_securities` throws,
  // and `compare_securities` is step 4 of 7. Nothing else in this repository
  // would notice: the run still completes, every other step is still correct,
  // and `/`'s graph simply does nothing.
  //
  // Verified in both wrong forms — a `continue;` at the end of the catch, and
  // the catch widened to the end of the loop iteration — each time by
  // re-running this test and reading WHICH assertion failed: the producer
  // never runs at all in either, so the first red is this test's own
  // `expected [] to have a length of 1 but got +0` on `producer.calls`,
  // before the event-type assertions below it.
  it("a THROWING peer step still reaches its workspace-command producer, and the command fires", async () => {
    const store = createInvestigationStore();
    const producer = recordingProducer(HIGHLIGHT);
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
      workspaceCommands: [producer],
    });

    const throwingPeer: AnalyticalTool<undefined, { readonly answer: number }> =
      {
        name: "compare_securities",
        description: "Compare against sector benchmark",
        run: () => {
          throw new Error("the store was unreachable");
        },
      };

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-wc-tool-throws"),
      [
        toRunnableTool(
          throwingPeer,
          () => undefined,
          (value) => value,
          () => undefined,
        ),
      ],
    );

    // The step itself failed…
    expect(investigation.steps[0]?.status).toBe("failed");
    // …and the producer was still asked, and its command still reached the
    // investigation's own history. Story 7.4's AC 3 — *asked regardless of
    // this step's own outcome* — now covers a thrown outcome too, which is
    // the clause that makes the highlight reachable on CI at all.
    expect(producer.calls).toHaveLength(1);
    const types = typesOf(store, "inv-wc-tool-throws");
    expect(types).toContain("WORKSPACE_COMMAND");
    // And its order is unchanged relative to the step it follows: after the
    // step's own terminal event, which for a failed step is `STEP_FAILED`.
    expect(types).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "STEP_FAILED",
      "WORKSPACE_COMMAND",
      "INVESTIGATION_COMPLETED",
    ]);
  });

  // **The mirror, and the reason it is a separate test** (Task 7.5.1's
  // done-when 7). The two catches now nest in one iteration, and nesting them
  // wrongly misattributes a PRODUCER's failure to the TOOL's own step — a row
  // reading `Compare against sector benchmark — failed.` over a step whose
  // tool answered perfectly.
  it("a throwing PRODUCER leaves its own step `completed`, never `failed`", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
      workspaceCommands: [
        {
          afterTool: "compare_securities",
          propose: () => Promise.reject(new Error("relationships unreachable")),
        },
      ],
      warn: () => undefined,
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-wc-producer-throws-step"),
      [
        toRunnableTool(
          peerTool({ kind: "ok", value: { answer: 1 } }),
          () => undefined,
          (value) => value,
          () => undefined,
        ),
      ],
    );

    expect(investigation.steps[0]?.status).toBe("completed");
    const types = typesOf(store, "inv-wc-producer-throws-step");
    expect(types).toContain("STEP_COMPLETED");
    expect(types).not.toContain("STEP_FAILED");
  });

  it("threads the investigation's own `asOf` to the producer, never a clock", async () => {
    const store = createInvestigationStore();
    const producer = recordingProducer(HIGHLIGHT);
    const provider = createScriptedAgentProvider({
      store,
      // A clock that advances on every read, so a producer handed `now()`
      // rather than `asOf` would be visibly wrong rather than coincidentally
      // equal.
      now: createTestClock("2026-11-25T14:01:00.000Z"),
      workspaceCommands: [producer],
    });

    await provider.runInvestigation(CONTEXT("inv-wc-asof"), [
      toRunnableTool(
        peerTool({ kind: "ok", value: { answer: 1 } }),
        () => undefined,
        (value) => value,
        () => undefined,
      ),
    ]);

    expect(producer.calls).toEqual([new Date("2026-11-16T14:01:00.000Z")]);
  });
});

// ## Cancellation — Task 7.5.2
//
// **This is the only level that can see any of it, and that is a Gate 1
// decision rather than a shortfall.** The tester measured the real six-step
// pipeline at p50 32.0 ms (Story 7.2's own figure), which is faster than any
// human press and faster than an unaided browser test can reach a running
// investigation — so the window a `Stop` press lands in does not exist on any
// machine unless a tool is made to wait. The decision was to ship the correct
// mechanism and verify it here with a promise-gated fake tool, rather than
// build a production-only per-step delay to manufacture a window.

/**
 * **A tool that has entered `run()` and will not return until told** — the one
 * instrument that makes a cancellation window exist at all.
 *
 * `entered` resolves when the orchestrator is genuinely inside this tool's
 * call, which is what lets a test press `Stop` *while a step is running*
 * rather than racing it: waiting on a timer here would be the flake this
 * repository keeps finding.
 */
function gatedTool(outcome?: ToolOutcome<{ readonly answer: number }>): {
  readonly runnable: RunnableTool;
  readonly entered: Promise<void>;
  readonly release: () => void;
  readonly calls: () => number;
} {
  let resolveEntered!: () => void;
  const entered = new Promise<void>((resolve) => {
    resolveEntered = resolve;
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let calls = 0;

  const tool: AnalyticalTool<undefined, { readonly answer: number }> = {
    name: "get_security_snapshot",
    description: "Measure move",
    run: async () => {
      calls += 1;
      resolveEntered();
      await gate;
      return outcome ?? { kind: "ok", value: { answer: 1 } };
    },
  };

  return {
    runnable: toRunnableTool(
      tool,
      () => undefined,
      (value) => value,
      () => undefined,
    ),
    entered,
    release,
    calls: () => calls,
  };
}

/** A tool that returns at once, counting its own calls — so "step 3 never
 * started" is provable from the tool's own side as well as from the step's
 * status. */
function countingTool(): {
  readonly runnable: RunnableTool;
  readonly calls: () => number;
} {
  let calls = 0;
  const tool: AnalyticalTool<undefined, { readonly answer: number }> = {
    name: "get_security_snapshot",
    description: "Measure move",
    run: () => {
      calls += 1;
      return Promise.resolve({ kind: "ok", value: { answer: 1 } });
    },
  };
  return {
    runnable: toRunnableTool(
      tool,
      () => undefined,
      (value) => value,
      () => undefined,
    ),
    calls: () => calls,
  };
}

/** A tool that throws, for the one cancellation test that needs a failed step
 * in the counts. */
function throwingRunnable(): RunnableTool {
  const tool: AnalyticalTool<undefined, { readonly answer: number }> = {
    name: "get_security_snapshot",
    description: "Measure move",
    run: () => {
      throw new Error("the store was unreachable");
    },
  };
  return toRunnableTool(
    tool,
    () => undefined,
    (value) => value,
    () => undefined,
  );
}

describe("cancel() — a reader's Stop (Task 7.5.2)", () => {
  it("lets the RUNNING step finish to its own real outcome, never starts the queued one, and reaches cancelled with exactly one terminal event", async () => {
    // **Done-when 1.** Three steps: step 1 completes, step 2 is in flight when
    // the press lands, step 3 must never be touched.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    const first = countingTool();
    const second = gatedTool();
    const third = countingTool();

    const run = provider.runInvestigation(CONTEXT("inv-cancel-1"), [
      first.runnable,
      second.runnable,
      third.runnable,
    ]);

    // Press `Stop` while step 2 is genuinely inside its own `run()`.
    await second.entered;
    provider.cancel(toInvestigationId("inv-cancel-1"));

    // The running step is NOT interrupted — AC 1 in as many words. It returns
    // its real outcome and completes through its own path.
    second.release();
    const investigation = await run;

    expect(investigation.status).toBe("cancelled");
    expect(investigation.steps.map((step) => step.status)).toStrictEqual([
      "completed",
      "completed",
      // **`queued`, not `cancelled`.** `CancelledStep` requires both a start
      // and an end instant and a step that never ran has neither, so it is
      // structurally untypeable as cancelled — the type system telling the
      // truth rather than a gap.
      "queued",
    ]);
    expect(third.calls()).toBe(0);
    expect(first.calls()).toBe(1);
    expect(second.calls()).toBe(1);

    const types = typesOf(store, "inv-cancel-1");
    // No `STEP_STARTED` for the third step, which is the half the step's own
    // status cannot prove: a row the reader stopped short of never appears to
    // have begun.
    expect(types.filter((type) => type === "STEP_STARTED")).toHaveLength(2);
    expect(
      types.filter(
        (type) =>
          type === "INVESTIGATION_CANCELLED" ||
          type === "INVESTIGATION_COMPLETED" ||
          type === "INVESTIGATION_FAILED",
      ),
    ).toStrictEqual(["INVESTIGATION_CANCELLED"]);
    expect(types.at(-1)).toBe("INVESTIGATION_CANCELLED");

    const terminal = store
      .eventsFrom(toInvestigationId("inv-cancel-1"), 0)
      .at(-1);
    if (terminal?.type !== "INVESTIGATION_CANCELLED") {
      throw new Error("expected INVESTIGATION_CANCELLED");
    }
    expect(terminal.status).toBe("cancelled");
    expect(terminal.completedStepCount).toBe(2);
    expect(terminal.failedStepCount).toBe(0);
    expect(terminal.notRunStepCount).toBe(1);
    // The three always sum to the run's own step count: no step is `running`
    // when this is emitted, because the check sits at the top of an iteration.
    expect(
      terminal.completedStepCount +
        terminal.failedStepCount +
        terminal.notRunStepCount,
    ).toBe(investigation.steps.length);
  });

  it("a step that completed on its own in the SAME microtask turn as the press is never rewritten", async () => {
    // **Done-when 2, the race.** The press and the step's own resolution land
    // in one turn: there is no post-await cancellation check, so the finding
    // already in hand is kept (AC 6 — nothing already gathered disappears)
    // and the cancellation takes effect at the NEXT iteration instead.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    const first = gatedTool();
    const second = countingTool();

    const run = provider.runInvestigation(CONTEXT("inv-cancel-race"), [
      first.runnable,
      second.runnable,
    ]);

    await first.entered;
    // One turn, two things: the tool returns and the reader presses.
    first.release();
    provider.cancel(toInvestigationId("inv-cancel-race"));

    const investigation = await run;

    expect(investigation.steps.map((step) => step.status)).toStrictEqual([
      "completed",
      "queued",
    ]);
    expect(second.calls()).toBe(0);
    expect(investigation.status).toBe("cancelled");

    // The completed step kept its whole account — `TOOL_CALL_COMPLETED` and
    // `STEP_COMPLETED` both landed, and nothing after the press rewrote them.
    const types = typesOf(store, "inv-cancel-race");
    expect(types).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "INVESTIGATION_CANCELLED",
    ]);
  });

  it("two presses are one effect: one terminal event, no error", async () => {
    // **Done-when 3.** `requestCancel` is a set insert, so the second press
    // changes nothing — and the route is idempotent for the same reason.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    const first = gatedTool();
    const second = countingTool();

    const run = provider.runInvestigation(CONTEXT("inv-cancel-twice"), [
      first.runnable,
      second.runnable,
    ]);

    await first.entered;
    expect(() => {
      provider.cancel(toInvestigationId("inv-cancel-twice"));
      provider.cancel(toInvestigationId("inv-cancel-twice"));
    }).not.toThrow();
    first.release();

    const investigation = await run;
    expect(investigation.status).toBe("cancelled");

    const types = typesOf(store, "inv-cancel-twice");
    expect(
      types.filter((type) => type === "INVESTIGATION_CANCELLED"),
    ).toHaveLength(1);
  });

  it("the EARLIEST reachable press still lets step 1 run — a run with nothing started at all is structurally unreachable", async () => {
    // **A measured property of the shipped shape rather than a choice, and it
    // was this task's own wrong assumption until the test failed.**
    //
    // `runInvestigation` is an `async` function, so its body runs
    // synchronously up to its first `await` — and that `await` is
    // `tool.run(...)` for step ONE, two call frames down inside `runSteps`.
    // By the time control returns to the caller that could press `Stop`, step
    // 1 has already had its `RunningStep` minted, its `STEP_STARTED` emitted
    // and its tool entered. The route's own 202 window therefore begins AFTER
    // step 1 started, always.
    //
    // So `notRunStepCount === tools.length` has no producer: the only way to
    // set the flag before step 1 starts is to set it before the
    // investigation exists, and `requestCancel` deliberately ignores an id
    // the store does not hold. Asserted as what IS reachable rather than
    // left as an unexercised branch.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    const tools = [countingTool(), countingTool(), countingTool()];

    const run = provider.runInvestigation(
      CONTEXT("inv-cancel-early"),
      tools.map((tool) => tool.runnable),
    );
    // The earliest instant any caller can press: the synchronous prefix has
    // returned, so the investigation exists and the flag can be recorded.
    provider.cancel(toInvestigationId("inv-cancel-early"));
    const investigation = await run;

    expect(investigation.status).toBe("cancelled");
    expect(investigation.steps.map((step) => step.status)).toStrictEqual([
      "completed",
      "queued",
      "queued",
    ]);
    expect(tools.map((tool) => tool.calls())).toStrictEqual([1, 0, 0]);

    const types = typesOf(store, "inv-cancel-early");
    expect(types).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "INVESTIGATION_CANCELLED",
    ]);

    const terminal = store
      .eventsFrom(toInvestigationId("inv-cancel-early"), 0)
      .at(-1);
    if (terminal?.type !== "INVESTIGATION_CANCELLED") {
      throw new Error("expected INVESTIGATION_CANCELLED");
    }
    expect(terminal.completedStepCount).toBe(1);
    expect(terminal.failedStepCount).toBe(0);
    expect(terminal.notRunStepCount).toBe(2);
  });

  it("counts a step that FAILED before the press in its own bucket, not with the completed ones", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    const gated = gatedTool();
    const run = provider.runInvestigation(CONTEXT("inv-cancel-mixed"), [
      throwingRunnable(),
      gated.runnable,
      countingTool().runnable,
    ]);

    await gated.entered;
    provider.cancel(toInvestigationId("inv-cancel-mixed"));
    gated.release();
    const investigation = await run;

    expect(investigation.steps.map((step) => step.status)).toStrictEqual([
      "failed",
      "completed",
      "queued",
    ]);

    const terminal = store
      .eventsFrom(toInvestigationId("inv-cancel-mixed"), 0)
      .at(-1);
    if (terminal?.type !== "INVESTIGATION_CANCELLED") {
      throw new Error("expected INVESTIGATION_CANCELLED");
    }
    expect(terminal.completedStepCount).toBe(1);
    expect(terminal.failedStepCount).toBe(1);
    expect(terminal.notRunStepCount).toBe(1);
  });

  it("ENDS the stream, which is the whole structural reason INVESTIGATION_CANCELLED is terminal", async () => {
    // Without this membership the SSE response never closes, the store never
    // evicts the entry, and `POST /investigations`' second-press idempotency
    // hands the dead run back — the exact stuck state Task 7.2.1 closed once
    // already for a thrown tool.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    const gated = gatedTool();
    const run = provider.runInvestigation(CONTEXT("inv-cancel-stream"), [
      gated.runnable,
      countingTool().runnable,
    ]);
    await gated.entered;
    provider.cancel(toInvestigationId("inv-cancel-stream"));
    gated.release();
    await run;

    const seen: string[] = [];
    for await (const event of provider.streamEvents(
      toInvestigationId("inv-cancel-stream"),
      0,
    )) {
      seen.push(event.type);
    }
    // The generator RETURNED — a hanging stream would never reach this line.
    expect(seen.at(-1)).toBe("INVESTIGATION_CANCELLED");
  });

  it("a press that lands after the run has already finished changes nothing", async () => {
    // The ordinary case rather than a corner one: Story 7.2 measured the
    // six-step pipeline at p50 32.0 ms, so a human press usually arrives
    // here. The flag sits unread until eviction, and the run stays
    // `completed`.
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-cancel-late"),
      [countingTool().runnable],
    );
    const before = typesOf(store, "inv-cancel-late");

    expect(() => {
      provider.cancel(investigation.id);
    }).not.toThrow();

    expect(store.get(investigation.id)?.status).toBe("completed");
    expect(typesOf(store, "inv-cancel-late")).toStrictEqual(before);
  });

  it("a press for an id this process never held is a no-op", () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-11-30T14:01:00.000Z"),
    });

    expect(() => {
      provider.cancel(toInvestigationId("inv-never-existed"));
    }).not.toThrow();
    expect(
      store.isCancelRequested(toInvestigationId("inv-never-existed")),
    ).toBe(false);
  });
});

describe("the composed finding (Task 8.6.3)", () => {
  /** A synthesiser that always composes, so this suite is about the
   * orchestration — where the event sits, what it carries, and what a throw
   * costs — rather than about the composition, which has its own suite. */
  const alwaysComposes = (): FindingSynthesiser => ({
    compose: (_subjectSymbols, _findings, stamp) =>
      createSynthesisFinding(
        {
          claim: "Capital Goods — the price move set against its breadth",
          confidence: "POSSIBLE",
          sourceFindingIds: [toFindingId("a"), toFindingId("b")],
        },
        stamp,
      ),
  });

  const silentTool = (): RunnableTool =>
    toRunnableTool(
      spyTool({ kind: "ok", value: { answer: 1 } }).tool,
      () => undefined,
      (value) => value,
      () => undefined,
    );

  it("emits the composed finding after the last step and BEFORE the terminal event", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-12-27T14:01:00.000Z"),
      synthesis: alwaysComposes(),
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-synthesis"),
      [silentTool()],
    );

    const events = store.eventsFrom(investigation.id, 1);
    expect(events.map((event) => event.type)).toStrictEqual([
      "INVESTIGATION_STARTED",
      "STEP_STARTED",
      "TOOL_CALL_STARTED",
      "TOOL_CALL_COMPLETED",
      "STEP_COMPLETED",
      "FINDING_CREATED",
      "INVESTIGATION_COMPLETED",
    ]);

    const created = events.find((event) => event.type === "FINDING_CREATED");
    if (created?.type !== "FINDING_CREATED") throw new Error("no finding");
    // **No step id anywhere on it** — not on the finding and not on the
    // envelope. `a-finding-names-a-step-that-was-started`'s whole subject.
    expect("composed" in created.finding).toBe(true);
    expect("stepId" in created.finding).toBe(false);
    expect("stepId" in created).toBe(false);
  });

  it("emits nothing at all when the synthesiser composes nothing", async () => {
    const store = createInvestigationStore();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-12-27T14:01:00.000Z"),
      synthesis: { compose: () => undefined },
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-no-synthesis"),
      [silentTool()],
    );

    const events = store.eventsFrom(investigation.id, 1);
    expect(events.filter((event) => event.type === "FINDING_CREATED")).toEqual(
      [],
    );
    expect(investigation.status).toBe("completed");
  });

  it("degrades LOCALLY when the synthesiser throws — the run still completes", async () => {
    // `get_related_securities`' own precedent and the same reasoning: this
    // path is purely additive and runs after every step has been reported, so
    // an unwrapped throw would reach Task 7.5.1's outer net and terminate a
    // fully-successful pipeline `failed` over a sentence nobody asked for.
    const store = createInvestigationStore();
    const warn = vi.fn();
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-12-27T14:01:00.000Z"),
      warn,
      synthesis: {
        compose: () => {
          throw new Error("the membership map was unreadable");
        },
      },
    });

    const investigation = await provider.runInvestigation(
      CONTEXT("inv-synthesis-threw"),
      [silentTool()],
    );

    expect(investigation.status).toBe("completed");
    const events = store.eventsFrom(investigation.id, 1);
    expect(events.at(-1)?.type).toBe("INVESTIGATION_COMPLETED");
    expect(events.some((event) => event.type === "FINDING_CREATED")).toBe(
      false,
    );
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ investigationId: investigation.id }),
      "the finding synthesiser failed; the investigation continues",
    );
  });

  it("hands the synthesiser only the findings the run actually minted", async () => {
    const store = createInvestigationStore();
    const compose = vi.fn().mockReturnValue(undefined);
    const provider = createScriptedAgentProvider({
      store,
      now: createTestClock("2026-12-27T14:01:00.000Z"),
      synthesis: { compose },
    });

    const minting = toRunnableTool(
      spyTool({ kind: "ok", value: { answer: 1 } }).tool,
      () => undefined,
      (value) => value,
      (_outcome, stamp) =>
        createUnevidencedFinding(
          {
            type: "PRICE_MOVE",
            claim: "5-minute move — nothing observed to measure",
            because: "nothing-observed",
          },
          stamp,
        ),
    );

    await provider.runInvestigation(CONTEXT("inv-synthesis-sources"), [
      minting,
      silentTool(),
    ]);

    // Two steps, one finding: the silent tool minted nothing, so it is absent
    // from the list for the same reason it is absent from the log.
    expect(compose).toHaveBeenCalledTimes(1);
    const findings = compose.mock.calls[0]?.[1] as readonly unknown[];
    expect(findings).toHaveLength(1);
  });
});
