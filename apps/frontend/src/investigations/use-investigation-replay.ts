// **One investigation, addressed by id, rebuilt from its own event log** (Task
// 8.1.2) — the hook `/investigations/:id` is drawn from, and the page's **only**
// caller of `streamInvestigationEvents`.
//
// ## A sibling of `use-investigation.ts`, not a widening of it
//
// It reuses that hook's reducer unchanged — `applyInvestigationEvent`,
// `isTerminalRun`, `withConnectionLost`, `optimisticChecklist`,
// `describeRunOutcome` — and none of its press machinery. There is no
// `startInvestigation`, no `cancelInvestigation`, no `resetForNewRun`, no
// `withInvestigationId` and no `investigate`/`stop`/`stopping` control triad:
// this page never presses anything, so a run started elsewhere is stopped from
// where it was started, and a second press has no meaning on an address that
// names one run.
//
// ## It absorbed `useInvestigationAttachment` rather than sitting beside it
//
// That hook (Task 8.1.1) was scaffolding and said so in its own header: a page
// with two hooks each opening the same stream is two subscriptions for one page.
// Its three states are this hook's three states, its 160 ms cover threshold is
// this hook's, and its `retrying`-rather-than-unmount repair — an independent
// review's finding, a pressed control dropping focus to `<body>` — is carried
// over verbatim rather than re-derived. What is **new** here is the third state
// having real content: a checklist built from events.
//
// `attachmentCauseOf`/`investigationAttachmentFailure`
// (`investigation-attachment.ts`) stay where they are and are called from here:
// they are pure, they are tested, and the coupling between *which cause* and *is
// there a button* is a product rule with one home.
//
// ## `WORKSPACE_COMMAND` is deliberately IGNORED here
//
// `use-investigation.ts` reads a permitted `highlightNodes` command off the
// stream and carries it up to `App.tsx`'s holder, which places a highlight on
// `/`'s topology. **This hook reads none of them, on purpose.** Its stream is a
// `from=0` replay, so every command a finished run ever emitted arrives again
// every time somebody opens the page — a reader following a bookmark would place
// a highlight on a different route that they never asked for and cannot account
// for, which is Story 7.4's *a reading nobody pointed at* problem arriving on a
// new surface. A command is an instruction a reader's own gesture produced; a
// replay is a record of one that already happened.
//
// The reducer has a case for the type that returns its input unchanged, so
// nothing on the checklist depends on this: the omission is a `continue` with a
// reason, not a missing branch.

import { useCallback, useEffect, useState } from "react";

import {
  applyInvestigationEvent,
  isTerminalRun,
  optimisticChecklist,
  withConnectionLost,
  type ChecklistState,
} from "./investigation-checklist-state.js";
import {
  attachmentCauseOf,
  investigationAttachmentFailure,
  type InvestigationAttachmentFailure,
} from "./investigation-attachment.js";
import { streamInvestigationEvents } from "./investigation-stream.js";
import { describeRunOutcome } from "./run-outcome.js";
import { CONNECTION_LOST_SENTENCE } from "./use-investigation.js";

/**
 * How long a subscription must be outstanding before the page draws a cover —
 * ADR 0028's own threshold, and the same number `use-pending-panel.ts`'s
 * `SHOW_AFTER_MS` and `use-investigation.ts`' `ANNOUNCE_RUNNING_AFTER_MS` are.
 *
 * **Restated rather than imported**, which is the precedent both of those set
 * and the reason is unchanged: `SHOW_AFTER_MS` is `market/`'s own internal,
 * never re-exported through its barrel, and `eslint.config.mjs`'s
 * feature-module boundary forbids reaching past one. The number is re-cited,
 * never re-measured.
 *
 * **There is no `HOLD_FOR_MS` half**, and that is Task 8.1.1's own figure-backed
 * decision carried over: an attach is a stream **open**, which Story 7.1
 * measured at a p50 of 52.8 ms press→stream-confirmed — a third of this
 * threshold — so the ordinary case never covers at all, and a case still
 * outstanding at 160 ms is not one that lands at 165. Reversal trigger, as a
 * condition: the first measurement of this route's own attach that lands within
 * 100 ms of this threshold, at which point the repair is lifting
 * `usePendingPanel` out of `market/` rather than copying its second half here.
 */
const COVER_AFTER_MS = 160;

/**
 * **What the workspace route knows about the run at its own address**, as three
 * states and nothing else — `InvestigationAttachment`'s own three, with the
 * third one carrying real content for the first time.
 */
export type InvestigationReplay =
  /**
   * The stream has been asked for and nothing has come back that names a run
   * yet.
   *
   * **This is also the window between the stream opening and its first
   * `INVESTIGATION_STARTED`**, deliberately: the page draws nothing (then a
   * cover) rather than `optimisticChecklist`'s seven blank placeholder rows. Those
   * rows are a client-optimistic paint for a reader who has just **pressed**
   * something and whose press is the warrant for them; drawn here they would be
   * a fully-formed claim about the shape of a run this page has not yet read —
   * ADR 0029's rule that a surface may make the confident claim only once the
   * thing that would license it has actually been read.
   */
  | { readonly state: "attaching" }
  /** The stream never opened, or opened and never named a run. See
   * {@link InvestigationAttachmentFailure}. */
  | {
      readonly state: "failed";
      readonly failure: InvestigationAttachmentFailure;
      /**
       * **A press has asked again and the new attach has not answered yet.**
       *
       * A fact about an **action** rather than about a response, which is why it
       * sits on this arm rather than on the failure record —
       * `toRetryingInvestigationsListView`'s own rule, one surface over.
       *
       * It keeps this state on screen **through** a retry rather than dropping
       * back to `attaching`, which is a defect repair rather than a flourish:
       * the earlier shape unmounted the control a reader had just pressed,
       * dropping focus to `<body>` with nothing recovering it (Story 6.4's class
       * of defect), and re-showed a cover under a panel headed `Findings` over
       * an empty body. Found by Task 8.1.1's own independent review and carried
       * over here unchanged.
       */
      readonly retrying: boolean;
    }
  /**
   * The stream opened and has named a run: the checklist is this page's whole
   * subject.
   *
   * **Absorbing.** Once a checklist exists this arm is never left — a stream
   * that then ends without a terminal event becomes `connectionLost` on the
   * checklist itself (`withConnectionLost`), which is a fact about this
   * browser's own knowledge and never a claim about the run's real status
   * (`PRODUCT_SPEC.md` §13). A reader who has seven claims on screen must not
   * have them replaced by a failure sentence because the connection dropped
   * afterwards.
   */
  | { readonly state: "attached"; readonly checklist: ChecklistState };

export interface UseInvestigationReplayResult {
  readonly replay: InvestigationReplay;
  /**
   * Has the subscription been outstanding longer than {@link COVER_AFTER_MS}?
   * The route draws its cover on this rather than on `state === "attaching"`,
   * which is what keeps a 50 ms attach from drawing a panel nobody can read.
   *
   * **It does NOT gate {@link UseInvestigationReplayResult.announcement}**, and
   * that it once did was a reproduced defect — see there. This is a fact about
   * how long a *subscription* has been outstanding; the live region needs a fact
   * about the *run*.
   */
  readonly pastCoverThreshold: boolean;
  /**
   * **What this page's one live region should currently hold.** Empty before
   * there is anything worth saying, which is almost always.
   *
   * ## Exactly one sentence class, and that is a decision Story 8.4 inherits
   *
   * `describeRunOutcome`'s own sentence, or {@link CONNECTION_LOST_SENTENCE} —
   * never a per-step sentence, never a confidence count. This page draws seven
   * claims at once from a replay; a transcript of the rows as they land would be
   * seven polite writes no listener can parse, which is the structural argument
   * Task 7.3.3 already made one surface over for replacing a transcript with a
   * summary. Story 8.4 adds the timeline to this page and inherits **one owned,
   * single-writer region** rather than discovering it needs one after a second
   * writer already exists.
   *
   * **A run where every step completed says nothing at all**, which is
   * `run-outcome.ts`'s own `undefined` and its own recorded argument: seven ticks
   * already say it on screen, and a line counting them is a second home for a
   * fact a reader can count. It is deliberately **not**
   * `use-investigation.ts`' confidence-count summary — that region belongs to a
   * reader who pressed a control and is waiting for an answer, where this one
   * belongs to a reader who arrived at a run that has already finished.
   *
   * ## What gates it is the RUN's own observed state, never the subscription's age
   *
   * The replay delivers a finished run's whole log, terminal event included, in
   * one burst — so *the run became terminal* is true of every page load of
   * every completed investigation, and announcing on it would speak on the
   * replay's own arrival rather than on anything that happened while a reader
   * was looking.
   *
   * **Gating that on the 160 ms cover flag was a real, reproduced defect**,
   * found by this task's own independent review. That flag is armed by a timer
   * started when the *subscription opens*, so any attach slower than 160 ms —
   * ordinary on a real network, where Story 7.1's 52.8 ms p50 is a loopback
   * figure — had it already `true` when the first frame landed, and a bookmark
   * to a finished run spoke its outcome the instant the replay arrived: exactly
   * the thing the paragraph above promises never happens.
   *
   * What gates the terminal branches instead is this hook's own
   * `pastRunningThreshold` latch, which is `use-investigation.ts`'
   * `runningAnnounced` ported rather than re-derived: its timer starts only
   * once this page holds a checklist that is genuinely **in flight** — not
   * terminal, not `connectionLost`, with at least one step actually `running` —
   * so a run already terminal by the time its first event is decoded never arms
   * it at all, and the terminal branches stay silent for that page's whole life.
   *
   * {@link CONNECTION_LOST_SENTENCE} keeps the cover threshold it always had,
   * deliberately and unchanged: it is a fact about this browser's knowledge
   * going stale under the reader rather than a report of a transition in the
   * run, and the defect never reached it in any case — `withConnectionLost` is
   * a no-op once a terminal event has been seen, so an already-finished
   * replay's arrival cannot produce it.
   */
  readonly announcement: string;
  /**
   * **The subject security's ticker, once an event has named it** — AC 9's
   * *names the subject* half, which the route draws as a `<Link>` resolved at
   * render.
   *
   * Read off the checklist rather than held separately: the reducer's
   * `ChecklistState.symbol` is already the one home for *which security this run
   * is about*, and a second copy here would be a second answer able to disagree
   * with the rows beneath it.
   */
  readonly subject: string | undefined;
  /** Ask again. A **guarded** no-op where the failure is not retryable — see
   * the handler below — so the control's absence and the handler's refusal are
   * the same rule read twice rather than a button whose press depends on being
   * hidden. */
  readonly retry: () => void;
}

/** An answer, tagged with the subscription it answers — see
 * {@link useInvestigationReplay} for why both pieces of state are keyed rather
 * than reset. */
interface KeyedReplay {
  readonly key: string;
  readonly replay: InvestigationReplay;
}

const ATTACHING: InvestigationReplay = { state: "attaching" };

export function useInvestigationReplay(
  investigationId: string,
): UseInvestigationReplayResult {
  /** Bumped by {@link retry}. Part of the subscription key below, so asking
   * again is *the same subscription declared afresh* rather than a second
   * imperative path that has to abort the first itself. */
  const [attempt, setAttempt] = useState(0);

  /**
   * **Which subscription any held answer belongs to.**
   *
   * Both pieces of state below are keyed on this rather than reset by the
   * effect, which is the React Compiler's `set-state-in-effect` rule honoured
   * rather than routed around (Task 8.1.1's own first lint, and the repair is
   * simpler than the code it replaced). A held answer for a subscription that is
   * no longer the current one is not *this* subscription's answer, so it is
   * `attaching` by derivation — and keying also closes the narrower bug a reset
   * only mostly closed: between a changed `investigationId` and the effect
   * running, the previous id's answer was still being returned for one render.
   */
  const key = `${String(attempt)}\u0000${investigationId}`;

  const [answer, setAnswer] = useState<KeyedReplay | undefined>(undefined);
  /** The key whose cover threshold has elapsed, or `undefined`. A key rather
   * than a boolean for the reason above: a stale `true` would cover a fresh
   * attach from its first frame, and would let a fresh subscription's first
   * terminal event speak as though a reader had watched it arrive. */
  const [coveredKey, setCoveredKey] = useState<string | undefined>(undefined);
  /**
   * **The key whose run has been observed in flight for longer than
   * {@link COVER_AFTER_MS}, or `undefined`** — what gates the live region's
   * terminal sentences, and it is emphatically not {@link coveredKey}.
   *
   * Keyed for the same reason, and a *latch*: once armed for a key it stays
   * armed, so a run a reader watched running and then saw settle does speak its
   * outcome. See {@link UseInvestigationReplayResult.announcement} for the
   * defect this exists to close.
   */
  const [runningKey, setRunningKey] = useState<string | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const cover = setTimeout(() => {
      setCoveredKey(key);
    }, COVER_AFTER_MS);

    /**
     * The one writer. Held answers are tagged, so a late write from an aborted
     * subscription cannot be read as the current one even if `cancelled` has
     * not been checked since the last `await` — and the transition is given the
     * **previous** state for this same key, which is what lets the event loop
     * below be a fold over the reducer rather than a second copy of it.
     */
    function settle(
      next: (previous: InvestigationReplay) => InvestigationReplay,
    ): void {
      if (cancelled) return;
      setAnswer((held) => ({
        key,
        replay: next(held?.key === key ? held.replay : ATTACHING),
      }));
    }

    async function attach(): Promise<void> {
      /** Did the response open at all? `unopened` is the only arm that says
       * otherwise, so anything else yielded — including a frame this bundle
       * cannot read — means the service answered with a readable body. */
      let opened = false;

      try {
        for await (const decoded of streamInvestigationEvents(
          investigationId,
          0,
          controller.signal,
        )) {
          if (cancelled) return;

          if (decoded.kind === "unopened") {
            settle(() => ({
              state: "failed",
              failure: investigationAttachmentFailure(
                // **Read off the status, never off a sentence** — the whole
                // point of the `unopened` arm carrying the number. A 404 is an
                // id this 200-entry, process-lifetime store does not hold and
                // never will; a 503 is a service that is briefly away and must
                // never read as *this run was evicted*.
                attachmentCauseOf(decoded.status),
                decoded.requestId,
              ),
              retrying: false,
            }));
            return;
          }

          opened = true;

          // `unreadable`/`unsupported` are dropped rather than drawn —
          // `readInvestigationEvent`'s whole reason for existing, and
          // `use-investigation.ts`' own established handling: a frame from a
          // newer backend this bundle has no case for must not fail a page.
          if (decoded.kind !== "event") continue;

          // See this module's header. A replayed command is a record of a
          // gesture that already happened, never a new one.
          if (decoded.event.type === "WORKSPACE_COMMAND") continue;

          const { event } = decoded;

          settle((previous) => {
            if (previous.state === "attached") {
              return {
                state: "attached",
                checklist: applyInvestigationEvent(previous.checklist, event),
              };
            }

            // **The seed, off the first event rather than off a press.**
            // `ChecklistState.symbol` is non-optional and the reducer's
            // `INVESTIGATION_STARTED` arm writes only `investigationId`, so the
            // subject is read beside the reducer, here, from the event's own
            // `subjectSymbols`.
            if (event.type !== "INVESTIGATION_STARTED") {
              // An event for a run nothing has named yet. Unreachable on a
              // `from=0` replay — the log's first entry is always
              // `INVESTIGATION_STARTED` — and dropped rather than guessed at,
              // because the alternative is inventing a subject for a checklist
              // whose whole purpose is to name one.
              return previous;
            }

            const symbol = event.investigation.subjectSymbols[0];
            if (symbol === undefined) return previous;

            return {
              state: "attached",
              checklist: applyInvestigationEvent(
                optimisticChecklist(symbol),
                event,
              ),
            };
          });
        }
      } catch {
        // A thrown `fetch` or a stream that died mid-body. Caught rather than
        // left to float, for `use-investigation.ts`' recorded reason: an
        // uncaught throw here leaves a `Promise` rejecting with nobody to report
        // it and the page covered for ever. Both endings fall through to the
        // same two clauses below, because from this browser's point of view a
        // thrown stream and one that simply stopped are one fact: nothing more
        // is coming.
      }

      if (cancelled) return;

      settle((previous) => {
        if (previous.state === "attached") {
          // **AC 5, and it is told apart from a 404 by construction**: this
          // path is only ever reached with a checklist already built, which
          // means the stream opened and was replayed. `withConnectionLost` is a
          // no-op once a terminal event has genuinely been seen, so a stream
          // that ends cleanly right after its own `INVESTIGATION_COMPLETED`
          // never says this.
          return {
            state: "attached",
            checklist: withConnectionLost(previous.checklist),
          };
        }

        // The stream ended having named no run at all.
        //
        // `opened` is what tells the two causes apart, and neither of them is
        // `not-held`: a 404 took the branch above and returned. A `fetch` that
        // threw before any yield is `unreachable` (*nothing answered at the
        // address*), and a readable body that carried no event is `service`,
        // which is the case `attachmentCauseOf`'s own `service` member already
        // documents in as many words — *an ok response carrying no body at
        // all*. Both are retryable, which is right: unlike a 404, asking again
        // can genuinely help.
        //
        // Deliberately **not** the connection-lost sentence. That sentence is
        // drawn as the last row of a checklist a reader is already reading; with
        // no checklist there is nothing for it to qualify, and a page whose only
        // content is *connection lost* says nothing about whether this run
        // exists.
        return {
          state: "failed",
          failure: investigationAttachmentFailure(
            opened ? "service" : "unreachable",
            null,
          ),
          retrying: false,
        };
      });
    }

    void attach();

    return () => {
      cancelled = true;
      clearTimeout(cover);
      // Detaches THIS subscriber and nothing else — the run keeps going on the
      // server, exactly as the route's own `request.raw.on("close")` promises.
      controller.abort();
    };
  }, [investigationId, key]);

  const replay: InvestigationReplay =
    answer?.key === key ? answer.replay : ATTACHING;
  const pastCoverThreshold = coveredKey === key;
  const pastRunningThreshold = runningKey === key;

  /**
   * **Is this page holding a run that is genuinely in flight right now?** —
   * `use-investigation.ts`' own four conditions, in one place: a checklist
   * exists, it is not terminal, the connection has not been lost, and **any**
   * step is `running` (never `steps[0]`, which on a seven-step pipeline is the
   * row that finished first).
   */
  const runInFlight =
    replay.state === "attached" &&
    !replay.checklist.connectionLost &&
    !isTerminalRun(replay.checklist) &&
    replay.checklist.steps.some((step) => step.status === "running");

  // The SECOND timer this hook owns, and the one the live region reads. A run
  // that settles before it fires never arms the latch — `clearTimeout` below —
  // which is what keeps a replay's own arrival silent however long the attach
  // took.
  useEffect(() => {
    if (!runInFlight || pastRunningThreshold) return undefined;

    const timer = setTimeout(() => {
      setRunningKey(key);
    }, COVER_AFTER_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [runInFlight, pastRunningThreshold, key]);

  /**
   * **Ask again — and refuse where asking cannot help.**
   *
   * Carried over from `use-investigation-attachment.ts` with both of the
   * repairs an independent review made there. It **reads** `retryable` rather
   * than describing it, so the control's absence and the handler's refusal are
   * one rule read twice rather than a guard that is unreachable because no
   * control renders for it. And it **carries the failure forward into the new
   * subscription's key**, which is what keeps the pressed element mounted —
   * focus never goes to `<body>`, and the panel never loses its failure body to
   * a cover under a `Findings` title. The word on the button changes instead,
   * `CurrentInvestigationsFailed`'s own shape.
   */
  const retry = useCallback(() => {
    // Reads the held answer rather than the derived `replay` above: a
    // conditional expression is a fresh value every render, so depending on it
    // here makes this callback's identity change on every one.
    const held = answer?.key === key ? answer.replay : undefined;
    if (held?.state !== "failed" || !held.failure.retryable) return;

    const nextKey = `${String(attempt + 1)}\u0000${investigationId}`;
    setAnswer({ key: nextKey, replay: { ...held, retrying: true } });
    // The new subscription has its own 160 ms timer; a `true` held from the
    // previous one must not cover its first frame, nor let its first terminal
    // event speak.
    setCoveredKey(undefined);
    setAttempt((previous) => previous + 1);
  }, [answer, key, attempt, investigationId]);

  return {
    replay,
    pastCoverThreshold,
    announcement: announcementFor(
      replay,
      pastCoverThreshold,
      pastRunningThreshold,
    ),
    subject: replay.state === "attached" ? replay.checklist.symbol : undefined,
    retry,
  };
}

/**
 * What the page's live region should hold — a plain derivation of its two
 * arguments, computed at render time rather than through an effect, because
 * none of it needs a clock. Only `pastRunningThreshold` itself does, which is
 * why that is a piece of state a timer owns.
 *
 * See {@link UseInvestigationReplayResult.announcement} for the full argument
 * for each of the three answers below — including why the connection-lost
 * sentence is reached before the gate and the outcome sentence after it.
 */
function announcementFor(
  replay: InvestigationReplay,
  pastCoverThreshold: boolean,
  pastRunningThreshold: boolean,
): string {
  if (replay.state !== "attached") return "";

  const { checklist } = replay;
  // **Still the subscription's own threshold, unchanged.** This sentence is a
  // fact about this browser's knowledge going stale rather than a report of a
  // transition in the run, and it is unreachable on an already-finished replay
  // either way — `withConnectionLost` is a no-op once a terminal event has been
  // seen — so the defect below never reached it.
  if (checklist.connectionLost) {
    return pastCoverThreshold ? CONNECTION_LOST_SENTENCE : "";
  }
  if (!isTerminalRun(checklist)) return "";
  if (!pastRunningThreshold) return "";
  return describeRunOutcome(checklist) ?? "";
}
