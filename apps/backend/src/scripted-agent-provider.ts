// The deterministic `AgentProvider` (`PRODUCT_SPEC.md` §32, invariant 7) —
// "scripted" because nothing here calls a model. It runs a fixed list of
// tools in order and narrates the run as the same six events a real agent
// will eventually produce, so Task 7.1.3's route and Task 7.1.4's UI are
// built against the real shape of a run rather than a stub that happens to
// look similar.
//
// `runInvestigation(context, tools)` rather than `runInvestigation(tools)`:
// the investigation's id, subject and `asOf` are minted by the CALLER
// (Task 7.1.3's route) and threaded in, because this story's own
// `investigation-store.ts` holds more than one investigation at once
// (`Current investigations` is a list) — an id-addressed design from the
// start, rather than the parameterless `streamEvents()`/`cancel()` §32's own
// pseudocode sketches, which assumes exactly one run exists to talk about.

import { randomUUID } from "node:crypto";

import {
  isTerminalEventType,
  toFindingId,
  toStepId,
} from "@marketpulse/shared";

import type {
  CompletedStep,
  FailedStep,
  Finding,
  Investigation,
  InvestigationEvent,
  InvestigationId,
  InvestigationMode,
  QueuedStep,
  RunningStep,
  Step,
  StepFailureReason,
  Ticker,
  WorkspaceCommandOutcome,
} from "@marketpulse/shared";
import type { RunnableTool, ToolContext } from "./analytical-tool.js";
import type { FindingSynthesiser } from "./finding-synthesiser.js";
import type { InvestigationStore } from "./investigation-store.js";
import type { WorkspaceCommandProducer } from "./workspace-command-pipeline.js";

export interface RunInvestigationContext {
  readonly id: InvestigationId;
  readonly title: string;
  /**
   * **Exactly one, because the `Investigation` this becomes carries exactly
   * one** — narrowed with {@link Investigation.subjectSymbols} on 2026-12-02
   * (Task 7.6.1), which is where the decision and its reversal trigger are
   * argued.
   *
   * It is narrowed here rather than widened at the construction below so that
   * the one producer (`POST /investigations`, which already mints `[symbol]`)
   * is where the arity is decided. What a **tool** takes is unchanged and
   * deliberately wider — `AnalyticalTool.run` accepts `readonly Ticker[]`,
   * because a pair tool is a real shape and a tuple is assignable to it.
   */
  readonly subjectSymbols: readonly [Ticker];
  readonly mode: InvestigationMode;
  /** Invariant 4's own hook — threaded to every tool call this run makes,
   * never read from a clock inside this module. */
  readonly asOf: Date;
}

export interface AgentProvider {
  runInvestigation: (
    context: RunInvestigationContext,
    tools: readonly RunnableTool[],
  ) => Promise<Investigation>;
  /** Replays `eventsFrom(id, fromSeq)` and then live-follows until a
   * terminal event — "replay from the beginning is not a corner case, it
   * is the common one" (a client attaching after the run started). */
  streamEvents: (
    id: InvestigationId,
    fromSeq: number,
  ) => AsyncIterable<InvestigationEvent>;
  /**
   * **Asks a run to stop before its next queued step starts** (Task 7.5.2 —
   * ~~a documented no-op~~, which it was from Story 7.1 until this task gave
   * it a body).
   *
   * It **records a request** rather than performing a stop: the orchestrator
   * reads the flag once per loop iteration, so a step already running is
   * allowed to finish or fail on its own (Story 7.5's AC 1 forbids
   * interrupting one mid-call). Returns `void` and throws nothing — an
   * unknown id, an already-terminal run and a second press are each a no-op,
   * because a `Stop` press races the run's own completion by construction
   * (Story 7.2 measured the whole six-step pipeline at p50 32.0 ms).
   *
   * Kept at `void` rather than widened to report whether it took effect:
   * the route that calls this reads the store for existence itself (it
   * already does for the events route), and widening the interface would
   * widen what Epic 10's real provider has to implement for a fact its
   * caller can already see.
   */
  cancel: (id: InvestigationId) => void;
}

export interface ScriptedAgentProviderOptions {
  readonly store: InvestigationStore;
  /** The clock, seamed as a required dependency rather than read inside
   * this module — the one way to measure a step's own duration without
   * this file itself calling `Date.now()` or a zero-argument `new
   * Date()`. */
  readonly now: () => Date;
  /**
   * **Invariant 2's producers** (Task 7.4.1) — asked after the step whose tool
   * each one names, and defaulting to none.
   *
   * A list rather than one, and a seam rather than a call, because this module
   * is the orchestrator Epic 10 replaces and it must know nothing about
   * topology, sectors or correlations. What it knows is *after this tool's
   * step completes, ask this producer whether there is a command*, which is
   * the whole of its part in the pipeline.
   *
   * Defaulted to `[]` rather than required, so every existing construction of
   * this provider — including every test — stays correct and a run with no
   * producers emits no `WORKSPACE_COMMAND` at all rather than an empty one.
   */
  readonly workspaceCommands?: readonly WorkspaceCommandProducer[];
  /**
   * **Where a workspace-command producer's own failure goes** —
   * `live-bar-writer.ts`'s own `warn` seam, same signature, for the same
   * reason: this process must log that something degraded without the logger
   * being a thing this module reaches for.
   *
   * Optional with a no-op default, because the alternative is editing twenty
   * existing provider constructions in tests that have no producer and
   * therefore no failure to report. The one real construction site
   * (`index.ts`) passes Fastify's own logger, which is where this matters.
   */
  readonly warn?: (fields: object, message: string) => void;
  /**
   * How long one step's own tool call may take before the orchestrator stops
   * waiting for it. Defaults to {@link STEP_DEADLINE_MS}.
   *
   * **Injectable so a test can assert the behaviour in milliseconds rather
   * than waiting thirty seconds**, which is `routes/investigations.ts`'
   * `keepaliveIntervalMs`' own reason stated in that file: a timing guarantee
   * nothing asserts is a guarantee that expires quietly, and an assertion that
   * takes a real interval to make is one nobody runs. It is an injected period
   * rather than a fake clock because the subject is a real `setTimeout` racing
   * a real pending promise — the one shape a fake clock cannot drive without
   * also owning the promise it is racing.
   */
  readonly stepDeadlineMs?: number;
  /**
   * **The one producer of a claim composed from claims** (Task 8.6.3), asked
   * once after the pipeline rather than after a step.
   *
   * A seam rather than a call, and optional with no default, for
   * {@link workspaceCommands}' own two reasons: this module is the
   * orchestrator Epic 10 replaces and must know nothing about industries or
   * breadth, and every existing construction of this provider — including
   * twenty in tests — stays correct, with a run that has no synthesiser
   * emitting no composed finding at all rather than an empty one.
   *
   * **Singular rather than a list**, which is the one place this diverges from
   * `workspaceCommands`' shape: Story 8.6's own *Out of scope* says this story
   * ships the one sentence the exit criterion names and not a general synthesis
   * framework, and a list would be scaffolding for a second producer nobody has
   * asked for. The reversal trigger is the first composed claim this product
   * wants beside the one below.
   */
  readonly synthesis?: FindingSynthesiser;
}

/**
 * **How long one step may take before the orchestrator stops waiting for it**
 * (Task 7.7.1) — a backstop against a tool call that never settles, which is
 * neither of the two failures the nets below already catch.
 *
 * ## Why a per-step boundary rather than one tool's own database read
 *
 * `calculate_rolling_correlation` is the tool that prompted this —
 * `market_bars` is read with no `statement_timeout` or `query_timeout`
 * configured anywhere in this backend (`database.ts` sets
 * `connectionTimeoutMillis`, which bounds *acquiring* a connection and not
 * running a query) — but a deadline inside that tool would be a guarantee one
 * file holds and the next tool's author never learns about. This loop is the
 * one place every tool call in this product passes through, and it already
 * owns the per-step failure boundary, so the deadline is the same shape as the
 * `try` it sits inside: **a property of a step, not of a tool**. It is also
 * what keeps `AnalyticalTool`'s own signature untouched — the contract stays
 * *run and answer a `ToolOutcome`*, with no timeout parameter a tool could
 * get wrong.
 *
 * ## Where the number comes from, which is two measured bounds and not a taste
 *
 * **A floor, from this repository's own worst measured legitimate wait.** Task
 * 3.7.6 rehearsed a migration on the populated store and measured an ordinary
 * chart read — whose own lock conflicts with nothing that was granted —
 * waiting **16.16 s** behind a queued `ACCESS EXCLUSIVE` request, against a
 * 0.09 s baseline. A deadline below that would fail healthy steps during an
 * ordinary deploy, which is a self-inflicted outage in place of a backstop.
 *
 * **A ceiling, from the transport.** `routes/investigations.ts`'
 * `INGRESS_IDLE_TIMEOUT_MS` is 240 s, and a reader watching the stream must
 * meet the honest `STEP_FAILED` row well inside it rather than after the
 * platform has given up on the response.
 *
 * 30 s sits between the two — 1.86× the measured worst legitimate wait, an
 * eighth of the transport's ceiling — and it is **three orders of magnitude**
 * above anything this pipeline has ever actually taken (Story 7.2 measured the
 * whole six-step run at p50 32.0 ms). It is a backstop and not a performance
 * budget: a step that reaches it is a step that was never going to answer.
 *
 * **What is still not measured, and is named rather than implied**: no tool in
 * this pipeline has ever been run against a vendor or a database under real
 * failure conditions, so this is a bound derived from two figures taken
 * elsewhere rather than from a distribution of hung reads. `docs/GAPS.md`
 * carries the residual.
 */
export const STEP_DEADLINE_MS = 30_000;

/** The deadline elapsed before the tool answered. A distinct class rather than
 * a flag on the error, so the one `catch` below can tell *this tool answered
 * with an error* from *this tool answered nothing* without reading a message —
 * the same rule that keeps `String(error)` out of `StepFailureReason`. */
class StepDeadlineExceeded extends Error {}

/** The race's own winner marker. A `Symbol` rather than a sentinel value,
 * because `ToolRun` is an arbitrary object and any value chosen from its own
 * domain could in principle be one a tool returns. */
const DEADLINE: unique symbol = Symbol("the step deadline elapsed");

/**
 * `work`, or a {@link StepDeadlineExceeded} throw once `limitMs` has elapsed.
 *
 * **The hung promise is abandoned rather than cancelled**, because there is
 * nothing to cancel: a `Promise` has no abort, and `AnalyticalTool.run` takes
 * no signal (adding one would put a timeout in every tool's signature, which
 * is the design this boundary exists to avoid). A later rejection from the
 * abandoned work is *handled* — `Promise.race` subscribed to it — so it cannot
 * surface as an unhandled rejection and kill the process after the fact.
 *
 * The timer is cleared on every exit, so a step that answers normally does not
 * leave a 30-second timer holding the event loop open behind it.
 */
async function withDeadline<T>(work: Promise<T>, limitMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const elapsed = new Promise<typeof DEADLINE>((settle) => {
      timer = setTimeout(() => {
        settle(DEADLINE);
      }, limitMs);
    });

    const settled = await Promise.race([work, elapsed]);

    if (settled === DEADLINE) {
      throw new StepDeadlineExceeded(
        `a tool did not answer within ${String(limitMs)} ms`,
      );
    }

    return settled;
  } finally {
    clearTimeout(timer);
  }
}

function withStep(investigation: Investigation, step: Step): Investigation {
  return {
    ...investigation,
    steps: investigation.steps.map((existing) =>
      existing.id === step.id ? step : existing,
    ),
  };
}

export function createScriptedAgentProvider(
  options: ScriptedAgentProviderOptions,
): AgentProvider {
  const {
    store,
    now,
    workspaceCommands = [],
    synthesis,
    stepDeadlineMs = STEP_DEADLINE_MS,
    warn = () => {
      // See `ScriptedAgentProviderOptions.warn`. A no-op is correct for a
      // provider with no producers, which is every construction in a test.
    },
  } = options;

  async function runInvestigation(
    context: RunInvestigationContext,
    tools: readonly RunnableTool[],
  ): Promise<Investigation> {
    const { id, title, subjectSymbols, mode, asOf } = context;

    let seq = 0;
    const nextSeq = (): number => {
      seq += 1;
      return seq;
    };

    /** **`true` when `runSteps` stopped early rather than ran out of tools**
     * (Task 7.5.2) — the one bit that tells the two endings apart, so the
     * terminal event below is `INVESTIGATION_CANCELLED` rather than
     * `INVESTIGATION_COMPLETED`.
     *
     * **`runSteps`' own return value rather than a mutable local it writes**,
     * which was this task's first draft and which `tsc` rightly narrowed to
     * `false` for ever: a `let` assigned only inside a nested function is
     * invisible to control-flow analysis at the read, so
     * `@typescript-eslint/no-unnecessary-condition` reported the branch below
     * as dead. A return value is both honest to the compiler and the smaller
     * shape.
     *
     * It is deliberately **not** a re-read of `store.isCancelRequested(id)`
     * after the loop: the two disagree in the case that matters most, a press
     * landing in the gap between the last step completing and the loop
     * exiting. The loop's own reading is what decides whether any step was
     * actually skipped, and a run that ran every step is `completed` however
     * late a request arrives. */
    let stoppedEarly: boolean;

    /** **Every finding this run actually minted, in the order the steps
     * produced them** (Task 8.6.3) — the whole of what the synthesiser below
     * receives.
     *
     * It is a record of emissions rather than a second home for them: each
     * entry is pushed in the same block that appends that step's own
     * `FINDING_CREATED`, so a step whose outcome was `inapplicable` (which
     * mints nothing) or which failed (which emits nothing) is absent here for
     * the same reason it is absent from the log. Nothing reads it but the
     * synthesiser, and nothing writes to it afterwards. */
    const findings: Finding[] = [];

    const queuedSteps: QueuedStep[] = tools.map((tool) => ({
      id: toStepId(randomUUID()),
      description: tool.description,
      tool: tool.name,
      status: "queued",
    }));

    let investigation: Investigation = {
      id,
      title,
      createdAt: now(),
      mode,
      status: "running",
      subjectSymbols,
      currentTime: asOf,
      steps: queuedSteps,
    };

    store.create(investigation);
    store.appendEvent(id, {
      type: "INVESTIGATION_STARTED",
      seq: nextSeq(),
      investigationId: id,
      investigation,
    });

    // **The thrown-tool net is PER STEP since Task 7.5.1, and this paragraph
    // is why it used to be per run.**
    //
    // `AnalyticalTool.run`'s own docblock says a tool never throws —
    // invariant 5's "not enough evidence" is a first-class `ToolOutcome`
    // and the type has no third, thrown member. That is a contract, and a
    // contract nothing enforces expires quietly: Story 7.2's four new
    // tools read a database and a trading calendar where Story 7.1's one
    // tool read an in-memory `Map`. Before Task 7.2.1, a throw left the loop
    // with **no terminal event at all** — the investigation sat `running`
    // for ever, the SSE response never ended (its reader waits on
    // `isTerminalEventType`), the store never evicted the entry, and
    // `POST /investigations`' second-press idempotency handed the stuck
    // run back, so `Investigate` was permanently dead for that symbol
    // until a backend restart. Task 7.2.1's answer was one `try`/`catch`
    // around this whole loop, emitting `INVESTIGATION_FAILED` and
    // re-throwing.
    //
    // **That net was correct about the stuck state and wrong about the
    // blast radius**, which is Story 7.5's AC 3: one tool failing must
    // degrade only its own step. The per-tool `try` inside `runSteps` (see
    // below) now owns that case, so the loop reaches every remaining tool
    // and this run reaches `INVESTIGATION_COMPLETED` however many steps
    // failed — up to and including all of them (AC 2, as corrected at Gate
    // 1).
    //
    // **The outer `try` below is a second, narrower net — not a
    // duplicate of the one just described.** It cannot fire from a tool
    // throwing; the per-tool `try` inside `runSteps` already owns every
    // `await tool.run(...)` on its own. What it catches is everything
    // else in this function's own machinery — a store write, `withStep`,
    // the injected clock, an event append — the same class of failure
    // Task 7.2.1 originally wrote this net against, before Story 7.5
    // narrowed its scope to exclude a tool's own throw. Found on review
    // (Task 7.5.1): removing the whole-run net to fix AC 3's blast radius
    // would have silently removed Task 7.2.1's own guarantee for this
    // residual case too, reopening the exact stuck-investigation defect
    // that task closed. `INVESTIGATION_FAILED`'s producer is this path
    // alone — never a tool's own throw, which is `STEP_FAILED`'s case.
    try {
      stoppedEarly = await runSteps();
    } catch (error) {
      const failedAt = now();
      investigation = { ...investigation, status: "failed" };
      store.update(id, investigation);
      store.appendEvent(id, {
        type: "INVESTIGATION_FAILED",
        seq: nextSeq(),
        investigationId: id,
        status: "failed",
        failedAt,
        stepCount: investigation.steps.filter(
          (step) => step.status === "completed" || step.status === "failed",
        ).length,
      });
      // Re-thrown, not swallowed — the route's own `run.catch(...)` logs
      // it, and a provider that answered a resolved `Investigation` after
      // a genuine failure would be a second, quieter lie than the stuck
      // state this net exists to prevent.
      throw error;
    }

    // **The composed claim, after the pipeline rather than after a step** (Task
    // 8.6.3) — this product's first `Finding` that no tool produced.
    //
    // **Before either terminal event and inside no step's own `try`.** A
    // synthesis is a claim about the run rather than about a step, so it
    // belongs after the last step has settled and before the event that says
    // the run is over — a reader must not meet `INVESTIGATION_COMPLETED` and
    // then grow an eighth claim underneath it.
    //
    // **Its own local `try`/`catch`**, which is `get_related_securities`'
    // precedent and the same reasoning: this path is purely additive, it runs
    // after every step has already been reported, and an unwrapped throw here
    // would reach Task 7.5.1's outer net and terminate a fully-successful
    // seven-step run `failed` over a sentence nobody asked for.
    //
    // **Attempted on a cancelled run too**, deliberately: if both sources
    // settled before the reader pressed `Stop`, the composition is as true as
    // it would have been, and if either did not the function answers
    // `undefined` on its own. There is nothing here that needs to know which
    // way the loop exited.
    if (synthesis !== undefined) {
      try {
        const composed = synthesis.compose(subjectSymbols, findings, {
          // **The whole stamp this mint takes** — `Pick<FindingStamp,
          // "findingId">`, so there is no `stepId` to borrow here even by
          // accident. `a-finding-names-a-step-that-was-started` holds the
          // other half: `toStepId` has exactly one call site in this backend,
          // and it is the queued-steps construction above.
          findingId: toFindingId(randomUUID()),
        });
        if (composed !== undefined) {
          store.appendEvent(id, {
            type: "FINDING_CREATED",
            seq: nextSeq(),
            investigationId: id,
            finding: composed,
          });
        }
      } catch (error) {
        warn(
          { investigationId: id, err: error },
          "the finding synthesiser failed; the investigation continues",
        );
      }
    }

    // **A cancelled run's own terminal event** (Task 7.5.2), and it is a
    // terminal event rather than merely a status write for a structural
    // reason: `streamEvents` returns only on one, so a run that stopped with
    // nothing terminal on its log would hold every attached SSE response open
    // for ever, never be evicted, and be handed back by `POST
    // /investigations`' second-press idempotency — the stuck state Task 7.2.1
    // closed once already for a thrown tool.
    //
    // The three counts are read off the investigation's own steps at this
    // instant rather than tallied as the loop ran, for the same reason Task
    // 7.5.1's outer catch counts its `stepCount` here: a counter maintained
    // alongside is a second home for a fact the steps already hold. No step
    // is `running` — the cancel check sits at the top of an iteration — so the
    // three sum to `tools.length`.
    if (stoppedEarly) {
      const cancelledAt = now();
      investigation = { ...investigation, status: "cancelled" };
      store.update(id, investigation);
      store.appendEvent(id, {
        type: "INVESTIGATION_CANCELLED",
        seq: nextSeq(),
        investigationId: id,
        status: "cancelled",
        cancelledAt,
        completedStepCount: investigation.steps.filter(
          (step) => step.status === "completed",
        ).length,
        failedStepCount: investigation.steps.filter(
          (step) => step.status === "failed",
        ).length,
        // **`queued`, which is what a never-started step STAYS** — never a
        // `CancelledStep`, whose type requires both `startedAt` and
        // `completedAt` and is therefore untypeable for a step that never ran
        // (`exactOptionalPropertyTypes`). That is the type system telling the
        // truth rather than a gap to work around.
        notRunStepCount: investigation.steps.filter(
          (step) => step.status === "queued",
        ).length,
      });

      return investigation;
    }

    const completedAt = now();
    investigation = { ...investigation, status: "completed" };
    store.update(id, investigation);
    store.appendEvent(id, {
      type: "INVESTIGATION_COMPLETED",
      seq: nextSeq(),
      investigationId: id,
      status: "completed",
      completedAt,
      stepCount: tools.length,
    });

    return investigation;

    /** The per-tool loop. Reads and writes `investigation` and `seq` from the
     * enclosing run.
     *
     * **It no longer exists to carry one guarantee around all of it** — that
     * was Task 7.2.1's reason for naming it, and Task 7.5.1 moved the
     * `try`/`catch` inside. Kept as a named function because the early
     * `continue` below reads as a loop guard rather than as an early return
     * from the whole run.
     *
     * **Answers whether it stopped early** (Task 7.5.2) — `true` when the
     * cancel check broke the loop, `false` when it ran out of tools. See
     * `stoppedEarly` above for why this is a return value rather than a
     * mutable local. */
    async function runSteps(): Promise<boolean> {
      for (const [index, tool] of tools.entries()) {
        const queuedStep = queuedSteps[index];
        // `queuedSteps` was built by mapping over this same `tools` array,
        // so the two are always the same length.
        if (queuedStep === undefined) continue;

        // **The cancellation check, and there is exactly ONE of it** (Task
        // 7.5.2) — here, before the `RunningStep` is minted and before
        // `STEP_STARTED` is emitted, so a step a reader stopped short of
        // never appears to have begun.
        //
        // **There is deliberately no second check after `await tool.run(...)`
        // returns.** AC 1 allows a running step to finish or fail on its own,
        // and a post-await check would have nothing correct to do with a
        // finding already in hand: discarding it would contradict AC 6
        // (nothing already gathered disappears), and keeping it while
        // relabelling the step would be a lie about which of the two it was.
        // So the running step completes through its own path and this check
        // catches the run one iteration later.
        //
        // `return true` rather than a `break` plus a flag: the loop's two
        // exits are *a reader stopped it* and *it ran out of tools*, and
        // answering them as two returns is what makes the distinction
        // visible to the caller — and to `tsc` — rather than carried in a
        // variable whose write the compiler cannot see.
        if (store.isCancelRequested(id)) return true;

        const startedAt = now();
        const runningStep: RunningStep = {
          ...queuedStep,
          status: "running",
          startedAt,
        };
        investigation = withStep(investigation, runningStep);
        store.update(id, investigation);
        store.appendEvent(id, {
          type: "STEP_STARTED",
          seq: nextSeq(),
          investigationId: id,
          stepId: queuedStep.id,
          description: queuedStep.description,
          tool: queuedStep.tool,
          startedAt,
        });

        store.appendEvent(id, {
          type: "TOOL_CALL_STARTED",
          seq: nextSeq(),
          investigationId: id,
          stepId: queuedStep.id,
          tool: queuedStep.tool,
        });

        const toolContext: ToolContext = {
          investigationId: id,
          asOf,
          mode,
        };
        // **The catch boundary, and its scope is the whole of Task 7.5.1.**
        //
        // It wraps one tool's own call, that tool's finding mint and that
        // step's `STEP_COMPLETED` — and **nothing after them**. The
        // workspace-command producer loop below sits outside it deliberately:
        // it is already gated to run *regardless of this step's own outcome*
        // (Story 7.4's own AC 3), `compare_securities` is step 4 of 7, and a
        // catch widened to the end of this iteration would silently take the
        // topology highlight out whenever that tool threw — a cosmetic path
        // losing its answer over a failure it has nothing to do with, which is
        // the same mistake in the opposite direction from the one this task
        // repairs. Held by a test (`scripted-agent-provider.test.ts`, "a
        // THROWING peer step still reaches its workspace-command producer").
        //
        // **There is no `continue` in the catch**, for that same reason: the
        // next tool is reached by this iteration ending, not by skipping the
        // rest of it.
        try {
          // **Under a deadline since Task 7.7.1** — see {@link
          // STEP_DEADLINE_MS}. The third of the three ways a step can fail to
          // produce an outcome, and the only one neither net below this line
          // could see: a tool that throws is caught here, a tool that refuses
          // answers a first-class `ToolOutcome`, and a tool whose promise
          // never settles used to leave this `await` pending for the life of
          // the process.
          const run = await withDeadline(
            tool.run(subjectSymbols, toolContext),
            stepDeadlineMs,
          );

          const completedAt = now();
          const durationMs = completedAt.getTime() - startedAt.getTime();

          store.appendEvent(id, {
            type: "TOOL_CALL_COMPLETED",
            seq: nextSeq(),
            investigationId: id,
            stepId: queuedStep.id,
            tool: queuedStep.tool,
            durationMs,
            outcome: run.outcome,
          });

          // **The claim (Task 7.3.1), and this is where
          // `Evidence.retrievedAt` comes from.**
          //
          // The stamp is filled here rather than inside the tool because the
          // instant does not exist when `run` returns: Story 7.3's Gate 1
          // settled that `retrievedAt` means *when this process recorded the
          // claim*, read from the orchestrator's own injected `now` — the one
          // seam in this product that legitimately reads the real clock —
          // which leaves `a-tool-reads-no-clock` at full strength and every
          // tool signature untouched. `completedAt` is reused rather than
          // taken again, so the field is bounded by the step's own
          // already-published `durationMs` and the two cannot disagree.
          //
          // **`undefined` is the `inapplicable` answer and no event is
          // emitted at all.** AC 3's one exception: *the question does not
          // arise* is a different, permanent fact from *not enough evidence*,
          // so that row draws the inapplicability Story 7.2 already ships
          // with no claim and no confidence mark, rather than an `UNKNOWN`
          // finding inviting a reader to come back later.
          //
          // **Before `STEP_COMPLETED`**, deliberately: a reader's row learns
          // what was measured in the same frame it learns the step finished,
          // rather than completing first and growing a line afterwards.
          const finding = run.mintFinding({
            findingId: toFindingId(randomUUID()),
            stepId: queuedStep.id,
            retrievedAt: completedAt,
          });

          if (finding !== undefined) {
            // Pushed in the same block that appends the event, so the list and
            // the log cannot disagree about which claims this run made.
            findings.push(finding);
            store.appendEvent(id, {
              type: "FINDING_CREATED",
              seq: nextSeq(),
              investigationId: id,
              // No top-level `stepId` — `Finding.stepId` is the one home for
              // that fact, and the envelope carries no second copy.
              finding,
            });
          }

          const completedStep: CompletedStep = {
            ...runningStep,
            status: "completed",
            completedAt,
            durationMs,
          };
          investigation = withStep(investigation, completedStep);
          store.update(id, investigation);
          store.appendEvent(id, {
            type: "STEP_COMPLETED",
            seq: nextSeq(),
            investigationId: id,
            stepId: queuedStep.id,
            status: "completed",
            durationMs,
          });
        } catch (error) {
          const failedAt = now();
          const durationMs = failedAt.getTime() - startedAt.getTime();

          // **Which of the two ways this step failed** (Task 7.7.1), read off
          // the error's own CLASS rather than its message — a thrown tool
          // answered, with an error; a timed-out one has answered nothing and
          // its own promise is still pending. The two are different facts and
          // `STEP_FAILURE_REASONS` carries a word for each.
          const reason: StepFailureReason =
            error instanceof StepDeadlineExceeded
              ? "tool-timed-out"
              : "tool-threw";

          // **No `TOOL_CALL_COMPLETED`**: a tool that threw produced no
          // `ToolOutcome`, and there is no outcome such an event could carry
          // honestly. **No `FINDING_CREATED`** either — the same treatment an
          // `inapplicable` outcome already gets, no claim and no confidence
          // mark, because a step that threw measured nothing.
          const failedStep: FailedStep = {
            ...runningStep,
            status: "failed",
            completedAt: failedAt,
            durationMs,
            // A closed vocabulary word, never `String(error)` — the same rule
            // as "a 5xx never carries the thrown message", and the
            // reader-facing sentence is composed in the browser from the
            // step's own `description`.
            reason,
          };
          investigation = withStep(investigation, failedStep);
          store.update(id, investigation);
          store.appendEvent(id, {
            type: "STEP_FAILED",
            seq: nextSeq(),
            investigationId: id,
            stepId: queuedStep.id,
            durationMs,
            reason,
          });

          // **Reported rather than swallowed**, through the same seam a
          // throwing producer already uses. The route's own `run.catch(...)`
          // used to log this, and no longer sees it at all now that the run
          // resolves — so without this line a thrown tool would leave no
          // diagnostic anywhere in the process, only a closed vocabulary word
          // on the wire. `err` carries the real error, which is the one place
          // a thrown message legitimately goes.
          warn(
            {
              investigationId: id,
              stepId: queuedStep.id,
              tool: queuedStep.tool,
              err: error,
              reason,
            },
            reason === "tool-timed-out"
              ? "an analytical tool did not answer within its deadline; the step failed and the investigation continues"
              : "an analytical tool threw; the step failed and the investigation continues",
          );
        }

        // **Invariant 2's own event, after the step it follows** (Task 7.4.1).
        //
        // **After `STEP_COMPLETED` rather than before it, which is the
        // opposite of `FINDING_CREATED`'s placement a few lines up.** A
        // finding is *what that step measured* and belongs inside the step's
        // own frame; a command is *what follows from it*, and a reader must
        // not meet the consequence of a step before the step has finished.
        //
        // **Asked regardless of this step's own outcome**, which is Story
        // 7.4's AC 3 in as many words and the reason this feature is reachable
        // at all on CI: the peer-comparison step refuses there for ever (zero
        // bars, no provider), and a highlight derived from the subject's
        // curated sector is correct anyway. There is deliberately no read of
        // `run.outcome` here — `a-tool-takes-no-channel-to-another-step`'s own
        // spirit, one layer out: a producer that branched on a step's measured
        // result would make the command a function of the market rather than
        // of the universe.
        //
        // `undefined` is *nothing to say* and emits no event: an untracked
        // subject, or one with no related securities under any kind. An empty
        // `highlightNodes` payload is never produced — ADR 0029, and
        // structurally impossible besides, because `symbols` is a non-empty
        // tuple.
        //
        // **A producer that THROWS degrades locally and the run continues**
        // (added on Story 7.4's review, before merge). `propose` reaches a
        // real database read — `RelationshipsCache.generationAsOf` throws
        // rather than swallowing, deliberately, so a reader of
        // `/market-data/relationships` meets a 503 instead of a body claiming
        // there are no relationships. Here that obligation inverts: this path
        // is **purely cosmetic**, and `compare_securities` is step 4 of 7, so
        // an unwrapped throw took out market breadth, industry breadth and the
        // rolling correlation too, terminating the whole investigation `failed` over a
        // highlight nobody asked for. `CLAUDE.md`'s own rule —
        // *degrade incrementally and locally; a failed analytical tool must
        // leave the rest of the workspace intact* — applied to the one path in
        // this loop that is not a finding.
        //
        // The throw is **not** turned into a refusal: `refused` means *we
        // declined to execute that*, a statement about the command, and a
        // database that could not be read is a statement about us. There is no
        // third wire arm for it because there is no reader for one — Task
        // 7.4.2 draws nothing for a command that never arrived, which is
        // exactly the same picture as a subject with no related securities.
        for (const producer of workspaceCommands) {
          if (producer.afterTool !== queuedStep.tool) continue;

          let outcome: WorkspaceCommandOutcome | undefined;
          try {
            outcome = await producer.propose(subjectSymbols, asOf);
          } catch (error) {
            warn(
              {
                investigationId: id,
                stepId: queuedStep.id,
                tool: queuedStep.tool,
                err: error,
              },
              "a workspace-command producer failed; the investigation continues",
            );
            continue;
          }
          if (outcome === undefined) continue;

          store.appendEvent(id, {
            type: "WORKSPACE_COMMAND",
            seq: nextSeq(),
            investigationId: id,
            // The envelope carries `stepId`, unlike `FINDING_CREATED` —
            // a `WorkspaceCommand` has no such field of its own and must not
            // gain one. See the event's own docblock.
            stepId: queuedStep.id,
            outcome,
          });
        }
      }

      // Ran out of tools: every step this run has was started.
      return false;
    }
  }

  function streamEvents(
    id: InvestigationId,
    fromSeq: number,
  ): AsyncIterable<InvestigationEvent> {
    return (async function* stream() {
      const seen = new Set<number>();

      for (const event of store.eventsFrom(id, fromSeq)) {
        seen.add(event.seq);
        yield event;
        if (isTerminalEventType(event.type)) return;
      }

      const pending: InvestigationEvent[] = [];
      let wake: (() => void) | undefined;

      const unsubscribe = store.onEvent(id, (event) => {
        if (seen.has(event.seq)) return;
        pending.push(event);
        wake?.();
      });

      try {
        for (;;) {
          const event = pending.shift();
          if (event === undefined) {
            await new Promise<void>((resolve) => {
              wake = resolve;
            });
            continue;
          }
          seen.add(event.seq);
          yield event;
          if (isTerminalEventType(event.type)) return;
        }
      } finally {
        unsubscribe();
      }
    })();
  }

  function cancel(id: InvestigationId): void {
    // **The whole of it** (Task 7.5.2) — see `AgentProvider.cancel`'s own
    // docblock. The flag is the store's rather than this closure's, so it is
    // cleaned up by the same eviction that already reclaims `logs` and
    // `emitters`; a `Set` held here would outlive its investigation for the
    // life of the process.
    //
    // No existence check, no status check and no return value: the store
    // ignores an id it does not hold, and the loop reading the flag is the one
    // thing that can know whether a step was actually skipped. A run that has
    // already finished keeps a flag nothing will ever read, until eviction —
    // which is the correct no-op for a press that raced its own run's
    // completion.
    store.requestCancel(id);
  }

  return { runInvestigation, streamEvents, cancel };
}
