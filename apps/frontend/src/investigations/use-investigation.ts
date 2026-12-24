// The one hook `SecurityExplorer.tsx` calls — starts an investigation,
// subscribes to its stream, and holds the checklist a reader sees (Task
// 7.1.4).
//
// **Subject-pinned by construction.** The checklist this returns is
// `undefined` whenever the page's current `symbol` does not match the
// investigation this hook is holding — Story 7.1's own Gate 1 rule: if a
// reader changes the ticker in the search field, the old investigation's
// checklist does not follow the new page. The investigation itself keeps
// running on the backend regardless; only this browser's rendering of it
// stops.

import { useCallback, useEffect, useRef, useState } from "react";

import {
  applyInvestigationEvent,
  isTerminalRun,
  optimisticChecklist,
  resetForNewRun,
  withConnectionLost,
  withInvestigationId,
  type ChecklistState,
  type ChecklistStepView,
} from "./investigation-checklist-state.js";
import {
  cancelInvestigation,
  startInvestigation,
  streamInvestigationEvents,
} from "./investigation-stream.js";
import { describeRunOutcome } from "./run-outcome.js";
import { highlightOutlivesChannelEnd } from "./workspace-highlight.js";
import type { WorkspaceHighlightState } from "./workspace-highlight.js";
import {
  CONFIDENCE_LEVELS,
  type Confidence,
  type InvestigationEventType,
} from "@marketpulse/shared";

/**
 * How long a step must be `running` before the live region says so — the
 * same number `use-pending-panel.ts`'s `SHOW_AFTER_MS` is (ADR 0028's cover
 * threshold), restated here rather than imported: that constant is
 * `market/`'s own internal, never re-exported through its barrel, and
 * `eslint.config.mjs`'s feature-module boundary forbids reaching past one.
 * Two homes for one number is the cost of two feature modules wanting the
 * same threshold; the number itself is not re-measured, only re-cited.
 */
const ANNOUNCE_RUNNING_AFTER_MS = 160;

export const CONNECTION_LOST_SENTENCE =
  "Connection lost — investigation state unknown";

/**
 * **The terminal announcement — a count by confidence level, not a
 * transcript** (Task 7.3.3, AC 12). Six claims landing in one sub-second run
 * used to coalesce onto the LAST-completed step's own sentence alone — five
 * of six findings never announced to anyone not reading the screen. A
 * listener now hears what the run actually found: `4 findings supported, 2
 * unknown`.
 *
 * Counts only steps that minted a finding — `confidence !== undefined` — the
 * exact set with something to report; an `inapplicable` step contributes
 * nothing here for the same reason it draws no claim on screen. Ordered by
 * `CONFIDENCE_LEVELS`, so `CONFIRMED` (no producer in this epic) is silently
 * absent rather than printed at zero, and the word "findings" appears once,
 * in the first clause, rather than once per level.
 */
function confidenceCountSummary(steps: readonly ChecklistStepView[]): string {
  return (
    findingCountClause(steps) ?? "Investigation complete — no findings produced"
  );
}

/**
 * **The same count, as a clause that can be absent** (Task 7.5.3) — the half
 * of {@link confidenceCountSummary} the two new terminal arms need.
 *
 * `undefined` where no step minted a finding, so an outcome sentence that
 * already says why (`None of the 6 steps could answer.`) is not followed by
 * *Investigation complete — no findings produced*, which would be the same
 * fact a second time in the same breath. The plain-completed arm keeps the
 * full sentence it has had since Task 7.3.3, unchanged: that arm has no
 * outcome sentence in front of it, so the fallback is the whole utterance.
 */
function findingCountClause(
  steps: readonly ChecklistStepView[],
): string | undefined {
  const counts = new Map<Confidence, number>();
  for (const step of steps) {
    if (step.confidence === undefined) continue;
    counts.set(step.confidence, (counts.get(step.confidence) ?? 0) + 1);
  }
  if (counts.size === 0) return undefined;

  const clauses: string[] = [];
  for (const level of CONFIDENCE_LEVELS) {
    const count = counts.get(level);
    if (count === undefined) continue;
    const word = level.toLowerCase();
    clauses.push(
      clauses.length === 0
        ? `${String(count)} finding${count === 1 ? "" : "s"} ${word}`
        : `${String(count)} ${word}`,
    );
  }
  return clauses.join(", ");
}

function startedAnnouncement(step: ChecklistStepView): string {
  return `${step.description ?? "The step"} running`;
}

/**
 * What the live region should say RIGHT NOW, given the checklist and
 * whether the 160 ms "running" announcement has already fired for this run
 * — everything here is a plain derivation of its arguments, computed at
 * render time rather than through an effect, because none of it needs a
 * clock. Only `runningAnnounced` itself does, which is why it is the one
 * piece of state `useInvestigation` manages with a timer.
 *
 * **Reads the step the run is actually AT, not `steps[0]` (Task 7.2.7).**
 * With one step those were the same row and the distinction did not exist;
 * with seven (six until Task 8.6.1), `steps[0]` is the row that finished
 * first, so a terminal investigation would have announced the completion of a
 * step that ended six steps ago. What a listener gets instead is the pipeline's own
 * progress: the sentence of whichever step is `running` while it runs, and
 * the last COMPLETED step's own once the run is terminal.
 *
 * **The terminal branch is a SUMMARY, not the last completed step's own
 * sentence** (Task 7.3.3) — `confidenceCountSummary` above carries the full
 * argument. The pre-terminal, running-step branch below is unchanged.
 *
 * **And since Task 7.5.3 that branch has two more arms**, for the two terminal
 * shapes a confidence count cannot describe: a run a reader stopped, and one
 * that completed with steps that failed. Both lead with `describeRunOutcome`'s
 * own sentence — the same string the checklist draws — and still speak **once**
 * per terminal event.
 */
function liveRegionText(
  checklist: ChecklistState | undefined,
  runningAnnounced: boolean,
): string {
  if (checklist === undefined) return "";
  if (checklist.connectionLost) return CONNECTION_LOST_SENTENCE;

  if (isTerminalRun(checklist)) {
    // **Two new arms beside the confidence count, in ONE write** (Task
    // 7.5.3). `describeRunOutcome` answers `undefined` for a run where every
    // step completed, which is this branch exactly as Task 7.3.3 left it; a
    // stopped run, a partly-failed one and an all-failed one each get the
    // outcome sentence FIRST and the count after it, because *what happened
    // to the run* is what a listener needs before *what it found*.
    //
    // **One region, one write, and deliberately no per-step announcement.**
    // Seven steps failing independently inside one ~32 ms run (Story 7.2's own
    // measured p50, taken over six) would queue seven polite writes no
    // listener could parse —
    // the same structural argument Task 7.3.3 made for replacing a transcript
    // with a summary, arriving at a failure rather than at a finding.
    const outcome = describeRunOutcome(checklist);
    if (outcome === undefined) return confidenceCountSummary(checklist.steps);

    const findings = findingCountClause(checklist.steps);
    return findings === undefined ? outcome : `${outcome} ${findings}`;
  }
  const runningStep = checklist.steps.find((step) => step.status === "running");
  if (runningAnnounced && runningStep !== undefined) {
    return startedAnnouncement(runningStep);
  }
  return "";
}

interface InvestigationRecord {
  readonly symbol: string;
  readonly checklist: ChecklistState;
}

/**
 * **What the ONE control above the checklist currently is** (Task 7.5.2) —
 * three states on one element, never a second button beside it.
 *
 * `investigate` → `stop` → `stopping` → `investigate`. The cycle is a single
 * control for two reasons Story 7.5's AC 7 names between them: a control that
 * unmounts while focused drops a keyboard reader to `<body>` (`Region`'s known
 * gap, Story 6.4), and this region's 390px tab-stop budget is already tight
 * enough that Task 7.1.4 had to move the button into `Panel`'s `meta` slot to
 * fit it at all.
 *
 * **`stopping` is `aria-disabled`, never natively `disabled`.** A natively
 * disabled control is not focusable, so it drops focus mid-press and anything
 * `aria-describedby` hangs off it becomes unreachable — this product's own
 * documented, once-shipped defect, which is why `TextField` renders
 * `aria-disabled` plus `readOnly` product-wide. The handler is a no-op rather
 * than absent, so the element stays one tab stop with one role throughout.
 */
export const INVESTIGATION_CONTROLS = [
  "investigate",
  "stop",
  "stopping",
] as const;

export type InvestigationControl = (typeof INVESTIGATION_CONTROLS)[number];

export interface UseInvestigationResult {
  /** `undefined` whenever there is nothing to show for the CURRENT
   * `symbol` — before any press, or after the reader has navigated to a
   * different security. */
  readonly checklist: ChecklistState | undefined;
  /** What the checklist's own live region should currently hold. Empty
   * before anything is worth saying. */
  readonly announcement: string;
  /**
   * Has the active run been `running` for more than `ANNOUNCE_RUNNING_AFTER_MS`
   * (ADR 0028's own 160 ms cover threshold)? The SAME flag that gates the
   * live region's "started" announcement, reused rather than duplicated —
   * `InvestigationChecklist`'s own breathing-ground treatment is keyed on
   * this, not on `status === "running"` alone, which is what keeps a run
   * that finishes in a handful of milliseconds from ever breathing at all.
   */
  readonly pastCoverThreshold: boolean;
  /**
   * **The latest permitted `highlightNodes` command this hook has seen, or
   * `undefined`** (Task 7.4.2) — a side channel, not part of the checklist.
   *
   * ## It is NOT subject-pinned, unlike {@link checklist}
   *
   * The checklist is `undefined` the moment the page's symbol stops matching
   * the run it belongs to (Story 7.1's own rule: a reader who changes ticker
   * does not keep the old security's rows). This is the opposite, by Story
   * 7.4's AC 7: *the highlight arrives when the peer-comparison step completes
   * and persists on whichever browser session is watching `/` by then*. A
   * command withdrawn because the reader navigated would be a feature with no
   * reachable state at all — navigating is how a reader gets to the screen
   * that draws it.
   *
   * ## A returned value rather than a callback prop on the hook
   *
   * `onLiveSymbols`/`onLiveFocus`' established shape, which is the route's:
   * the hook answers a value and `SecurityExplorer` reports it upward from an
   * effect.
   *
   * **A callback parameter here would be captured STALE, which is a different
   * mechanism from the one this comment first claimed and is worth stating
   * correctly** (corrected at this task's own review). There is no
   * subscription effect in this hook to re-run — the stream is started
   * imperatively from `start()`, through a `runInvestigation` whose
   * `useCallback` deps are genuinely `[]` — so an unstable callback would not
   * re-subscribe anything; it would be closed over on the first render and
   * never updated, and making it correct would mean this hook owning a ref to
   * keep it fresh. Same conclusion, and a better one: a value needs no ref at
   * all, and the route already has the effect to report it from.
   *
   * ## It is a two-arm STATE since Task 7.4.3, not the command alone
   *
   * ~~It is never set back to `undefined`.~~ A run can now also tell this
   * browser that it can no longer account for the command it placed — the
   * stream threw, or ended with no terminal event — and that is the
   * `withdrawn` arm, carrying the investigation id so `App.tsx`'s holder can
   * clear **only what that run placed** (`applyWorkspaceHighlight`).
   *
   * It is still never `undefined` after the first arrival, which is the half
   * of the original sentence that matters: `undefined` here means *this hook
   * has nothing to report*, and a route must not read it as *clear whatever
   * you are holding* — the reader reaching the screen that draws a highlight
   * is exactly the gesture that unmounts this hook.
   */
  readonly highlight: WorkspaceHighlightState | undefined;
  /** Starts an investigation for `symbol`. A no-op if one is already
   * showing for this symbol and has not reached a terminal state — the
   * client-side mirror of the backend's own idempotent `POST`. */
  readonly start: () => void;
  /**
   * **Asks the running investigation to stop** (Task 7.5.2) — a `POST` to the
   * run's own cancel route, and nothing else. It does **not** abort this
   * browser's stream: a reader stopping an investigation and a reader walking
   * away from one are different facts, and the stream is how the `Stop` press
   * gets its answer (the run's own `INVESTIGATION_CANCELLED`).
   *
   * A no-op when there is no run to stop, and — deliberately — when the run's
   * own id has not arrived yet. That window is the `POST /investigations`
   * round trip, which resolves before any step has finished; entering
   * `stopping` for a press that cannot reach a server would be the control
   * saying it had done something it had not.
   */
  readonly stop: () => void;
  /** Which of the three the single control currently is — see
   * {@link InvestigationControl}. */
  readonly control: InvestigationControl;
}

export function useInvestigation(symbol: string): UseInvestigationResult {
  const [record, setRecord] = useState<InvestigationRecord | undefined>(
    undefined,
  );
  // The ONE thing about the announcement that is not derivable from
  // `record` alone — whether 160 ms of `running` have elapsed. Reset to
  // `false` by every fresh `start()`.
  const [runningAnnounced, setRunningAnnounced] = useState(false);
  /**
   * **Has the reader pressed `Stop` for the run currently showing?** (Task
   * 7.5.2) — the one piece of the control's state that is not derivable from
   * the checklist, because *the request has been sent* is a fact about this
   * browser and nothing on the wire reports it back. Reset to `false` by every
   * fresh `start()`, so a second press's control starts at `Stop` rather than
   * inheriting the previous run's `Stopping…`.
   */
  const [stopRequested, setStopRequested] = useState(false);
  /**
   * **The latest permitted command, held beside the checklist rather than in
   * it** (Task 7.4.2) — see {@link UseInvestigationResult.highlight}.
   *
   * Its own `useState` and not a field on `record`, for two reasons that both
   * matter. It is **not subject-pinned**: `record` is replaced wholesale by
   * `start()` and read through a `symbol` equality guard, and a command living
   * there would be withdrawn by the very navigation that makes it visible. And
   * a `WORKSPACE_COMMAND` changes **nothing about the checklist** — the
   * reducer has a case for it that returns its input unchanged, deliberately,
   * because this event is a side channel rather than a step's progress.
   *
   * It is deliberately **not** reset by `start()`: a second press supersedes
   * the command by producing a new one, and blanking it in between would take
   * a correct highlight off `/` for however long the run takes.
   */
  const [highlight, setHighlight] = useState<
    WorkspaceHighlightState | undefined
  >(undefined);

  const controllerRef = useRef<AbortController | undefined>(undefined);
  const runIdRef = useRef(0);
  const runningTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  const checklist = record?.symbol === symbol ? record.checklist : undefined;

  // Ends whatever run is in flight when this component goes away. It does
  // not touch the investigation itself — aborting the fetch only detaches
  // THIS subscriber, exactly as the backend's own `request.raw.on("close")`
  // promises; the run keeps going on the server regardless.
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      if (runningTimerRef.current !== undefined) {
        clearTimeout(runningTimerRef.current);
      }
    },
    [],
  );

  // The ONE timer this hook owns. Elapsed time since a step started
  // running is not derivable from anything React re-renders on — the same
  // honest use of a timer-in-an-effect `use-pending-panel.ts` argues for.
  // A step that finishes before the timer fires never sets it: `clearTimeout`
  // in the branches above mean `runningAnnounced` stays `false` for the
  // whole run, which is what keeps a sub-160ms run's live region silent
  // until the one, final write.
  useEffect(() => {
    if (checklist === undefined || runningAnnounced) {
      return undefined;
    }
    if (checklist.connectionLost || isTerminalRun(checklist)) {
      return undefined;
    }
    // ANY step running, not `steps[0]` — the latch fires once per run and
    // the run is "running" for as long as any of its seven rows is (Task
    // 7.2.7; six until Task 8.6.1).
    if (!checklist.steps.some((step) => step.status === "running")) {
      return undefined;
    }
    if (runningTimerRef.current !== undefined) {
      return undefined;
    }

    const timer = setTimeout(() => {
      runningTimerRef.current = undefined;
      setRunningAnnounced(true);
    }, ANNOUNCE_RUNNING_AFTER_MS);
    runningTimerRef.current = timer;

    return () => {
      clearTimeout(timer);
      runningTimerRef.current = undefined;
    };
  }, [checklist, runningAnnounced]);

  const announcement = liveRegionText(checklist, runningAnnounced);

  // Still current, i.e. nothing newer has started for this symbol since —
  // what stops a stale run's events from being applied after a second
  // press superseded it. Reads the ref rather than closing over anything
  // that changes between renders, so it never needs to be in a dependency
  // list.
  function current(runId: number): boolean {
    return runId === runIdRef.current;
  }

  // **Wrapped so `start` below can depend on it honestly.** This function
  // closes over nothing but `setRecord` (stable, from `useState`) and
  // `current` (stable, reads only a ref) — `[]` is therefore its real
  // dependency list, not a suppressed one, and `start`'s own `useCallback`
  // can name it without being invalidated every render.
  const runInvestigation = useCallback(
    async (
      forSymbol: string,
      signal: AbortSignal,
      runId: number,
    ): Promise<void> => {
      const started = await startInvestigation(forSymbol, signal);
      if (!current(runId)) return;

      if (started === undefined) {
        setRecord((previous) =>
          previous?.symbol === forSymbol
            ? {
                symbol: forSymbol,
                checklist: withConnectionLost(previous.checklist),
              }
            : previous,
        );
        return;
      }

      setRecord((previous) =>
        previous?.symbol === forSymbol
          ? {
              symbol: forSymbol,
              checklist: withInvestigationId(previous.checklist, started.id),
            }
          : previous,
      );

      // **Caught, not left to float.** `streamInvestigationEvents` can throw
      // — a network drop mid-stream, same as the one `startInvestigation`
      // above already answers as an absence rather than a rejection — and
      // an uncaught throw here would do two things at once: leave this
      // `Promise` (never awaited by `start()`) rejecting with nobody to
      // report it, and leave the checklist frozen on whatever status it
      // last reached, non-terminal, for ever — which the second-press guard
      // would then read as "still running" and silently refuse every later
      // press for this symbol. Found exactly this way: a transient failure
      // during this task's own manual verification left the control
      // permanently unresponsive until the next full page reload.
      /**
       * **The last word this stream carried, which is what decides whether
       * the highlight outlives it** (Task 7.4.3) — see
       * `highlightOutlivesChannelEnd`. A terminal event is always last (the
       * SSE route ends the response after it), so this one local tells *the
       * run finished* from *the run is unaccounted for* without a second
       * flag to keep in step.
       */
      let lastEventType: InvestigationEventType | undefined = undefined;

      try {
        for await (const decoded of streamInvestigationEvents(
          started.id,
          0,
          signal,
        )) {
          if (!current(runId)) return;
          // `unreadable`/`unsupported` are ignored rather than thrown — Done
          // when 5's own requirement, and `readInvestigationEvent`'s whole
          // reason for existing.
          if (decoded.kind !== "event") continue;

          lastEventType = decoded.event.type;

          // **Invariant 2's own event, read beside the reducer rather than
          // through it** (Task 7.4.2). The checklist is unaffected by a
          // command — `applyInvestigationEvent` has a case for this type that
          // returns its input unchanged — so the one thing to do with it is
          // hold the permitted arm and let the route carry it to the surface
          // that executes it. **A refused outcome leaves this alone**, which
          // is the whole of the degraded behaviour Gate 1 settled: no
          // highlight, and no error anywhere a reader did not ask a question.
          if (
            decoded.event.type === "WORKSPACE_COMMAND" &&
            decoded.event.outcome.kind === "permitted"
          ) {
            const { command } = decoded.event.outcome;
            // **The one place in this bundle a `WorkspaceHighlightCommand` is
            // constructed** (Task 7.4.3) — a field map rather than a spread,
            // so a field the wire grows cannot ride along into the holder
            // unnoticed, and held by
            // `a-highlight-command-is-minted-only-where-the-wire-is-decoded`.
            // The id is the event's own, never `started.id`: a replayed
            // stream (`from=0`) legitimately carries another run's frames if
            // the route is ever asked for one, and the command's author is
            // whichever run emitted the event.
            //
            // **The WITHDRAWAL below reads `started.id` instead, and the
            // asymmetry is deliberate rather than an oversight.** What ends
            // there is *this subscription*, which is a fact about the run
            // this browser asked for — and at that point there may be no
            // event to read an id off at all (a stream that opened and closed
            // carrying nothing is one of the two endings it exists for). The
            // two are equal on every frame any run has ever emitted, and the
            // direction a divergence would break in is the safe one:
            // `applyWorkspaceHighlight` clears only on an id MATCH, so a
            // mismatch leaves a highlight standing rather than clearing
            // somebody else's.
            setHighlight({
              kind: "commanded",
              command: {
                investigationId: decoded.event.investigationId,
                subject: command.subject,
                symbols: command.symbols,
                relations: command.relations,
              },
            });
          }

          setRecord((previous) =>
            previous?.symbol === forSymbol
              ? {
                  symbol: forSymbol,
                  checklist: applyInvestigationEvent(
                    previous.checklist,
                    decoded.event,
                  ),
                }
              : previous,
          );
        }
      } catch {
        // Falls through to the same `withConnectionLost` below a clean
        // stream end reaches — a thrown stream and one that simply ended
        // with no terminal event are the same fact from this browser's own
        // point of view: nothing more is coming.
      }

      if (!current(runId)) return;

      // **The channel has ended, so the highlight's own backing is settled
      // one way or the other** (Task 7.4.3, AC 8's third and fourth clauses).
      // A finished run's command survives; an unaccounted-for run's is
      // withdrawn, keyed on the id so it clears only what this run placed.
      // The interval is **the stream's own end**: no timer, no threshold —
      // the same instant the checklist starts saying *investigation state
      // unknown*, which is the earliest moment this browser knows.
      if (!highlightOutlivesChannelEnd(lastEventType)) {
        setHighlight({ kind: "withdrawn", investigationId: started.id });
      }

      // The stream ended — cleanly or by the `catch` above. If its own
      // terminal event already arrived this is a no-op; if not, this is the
      // dropped-stream case the named sentence exists for.
      setRecord((previous) =>
        previous?.symbol === forSymbol
          ? {
              symbol: forSymbol,
              checklist: withConnectionLost(previous.checklist),
            }
          : previous,
      );
    },
    [],
  );

  const start = useCallback(() => {
    // The second-press guard (client-side mirror; the backend's own
    // idempotent `POST` is what actually makes this safe). A checklist
    // already showing a non-terminal state for THIS symbol absorbs the
    // press.
    if (
      record?.symbol === symbol &&
      !isTerminalRun(record.checklist) &&
      !record.checklist.connectionLost
    ) {
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    runIdRef.current += 1;
    const runId = runIdRef.current;
    setRunningAnnounced(false);
    setStopRequested(false);

    // The client-optimistic paint: a queued row, in this same commit,
    // before the `POST` below has even been sent. **A second press for the
    // SAME symbol keeps the prior run's claims, dimmed, rather than
    // blanking them** (AC 11) — reaching here with `record.symbol ===
    // symbol` only happens once the guard above has already confirmed the
    // prior run is terminal or connection-lost, so `resetForNewRun` always
    // has a finished run to carry forward. A fresh symbol has nothing of
    // its own to keep, so it gets the plain blank seven.
    setRecord({
      symbol,
      checklist:
        record?.symbol === symbol
          ? resetForNewRun(record.checklist)
          : optimisticChecklist(symbol),
    });

    void runInvestigation(symbol, controller.signal, runId);
  }, [record, symbol, runInvestigation]);

  const stop = useCallback(() => {
    const investigationId = checklist?.investigationId;
    // Nothing to stop: no run for this symbol, a run that has already
    // settled, or a run whose own id has not come back yet. See the prop's
    // docblock for why the third is a no-op rather than a deferred request.
    if (
      checklist === undefined ||
      investigationId === undefined ||
      isTerminalRun(checklist) ||
      checklist.connectionLost
    ) {
      return;
    }

    setStopRequested(true);
    // **Not awaited, and its answer is not what moves the control.** The run's
    // own `INVESTIGATION_CANCELLED` is what tells this browser the stop took
    // effect, arriving on the stream that is already open — so a second
    // reader of the same fact here would be a second home for it. The
    // `void` is the same shape `start()` uses for `runInvestigation`.
    void cancelInvestigation(investigationId);
  }, [checklist]);

  /**
   * **The control's own state, derived rather than held** — the three arms
   * are a function of the checklist plus the one flag above, and a fourth
   * piece of state saying which would be a second answer able to disagree.
   *
   * A run is *in flight* from this browser's point of view while it has not
   * reached a terminal event and its stream has not died; `connectionLost` is
   * read here for the same reason `start()`'s own guard reads it — a reader
   * whose stream dropped must be able to press `Investigate` again, and
   * offering them `Stop` for a run nothing can report on would be the one
   * state in this cycle with no way out.
   */
  const inFlight =
    checklist !== undefined &&
    !isTerminalRun(checklist) &&
    !checklist.connectionLost;
  const control: InvestigationControl = !inFlight
    ? "investigate"
    : stopRequested
      ? "stopping"
      : "stop";

  return {
    checklist,
    announcement,
    pastCoverThreshold: runningAnnounced,
    highlight,
    start,
    stop,
    control,
  };
}
