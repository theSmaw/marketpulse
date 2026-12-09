// **Does this service hold the investigation at this address?** (Task 8.1.1)
//
// ## This is deliberately NOT the replay hook, and it is scaffolding
//
// Story 8.1's sibling hook — keyed on an investigation id, attaching to
// `GET /investigations/:id/events?from=0` and building a whole checklist from
// events alone — is **Task 8.1.2's**, and that task is written. What this one
// does is the narrow thing Task 8.1.1 needs and nothing more: open the stream
// far enough to learn whether the id is held, so the route has two real states
// to draw before any state machine exists to interpret the frames.
//
// It is expected to be **absorbed** by Task 8.1.2 rather than kept beside it:
// a page with two hooks each opening the same stream would be two
// subscriptions for one page, which is exactly what
// `one-home-for-the-investigation-stream` exists to prevent one level down.
// Nothing here is designed to be a second permanent consumer.
//
// ## Why a hook in this module rather than an effect in the route
//
// `streamInvestigationEvents` is private to this feature module on purpose —
// `index.ts` says so: *nothing outside this module should be able to open a
// stream directly, every subscription comes with the state that interprets
// it*. So the subscription lives here and the route reads a value, which is
// also what `one-home-for-the-investigation-stream` already enforces by
// keeping the path and the `getReader()` in one file.

import { useCallback, useEffect, useState } from "react";

import {
  attachmentCauseOf,
  investigationAttachmentFailure,
  type InvestigationAttachmentFailure,
} from "./investigation-attachment.js";
import { streamInvestigationEvents } from "./investigation-stream.js";

/**
 * How long an attach must be outstanding before the page draws a cover —
 * ADR 0028's own threshold, and the same number `use-pending-panel.ts`'s
 * `SHOW_AFTER_MS` is.
 *
 * **Restated rather than imported**, which is the precedent
 * `use-investigation.ts`'s own `ANNOUNCE_RUNNING_AFTER_MS` set and the reason
 * is unchanged: that constant is `market/`'s own internal, never re-exported
 * through its barrel, and `eslint.config.mjs`'s feature-module boundary
 * forbids reaching past one. Two homes for one number is the cost of two
 * feature modules wanting the same threshold; the number is re-cited, never
 * re-measured.
 *
 * **There is no `HOLD_FOR_MS` half here, and that is a decision with a figure
 * behind it.** `usePendingPanel` holds its panel up for 400 ms once shown,
 * because a window change costs 2–68 ms and an answer landing just after the
 * cover appears would flash. An attach is a stream **open**, which Story 7.1
 * measured at a p50 of 52.8 ms press→stream-confirmed — a third of this
 * threshold — so the ordinary case never covers at all, and a case that is
 * still outstanding at 160 ms is not one that lands at 165. **Reversal
 * trigger, as a condition:** the first measurement of this route's own attach
 * that lands within 100 ms of this threshold — at which point the repair is
 * lifting `usePendingPanel` out of `market/`, not copying its second half
 * here.
 */
const COVER_AFTER_MS = 160;

/**
 * **What the workspace route knows about its own id**, as three states and
 * nothing else.
 *
 * `attached` carries no investigation and no steps, deliberately: *the stream
 * opened, so this service holds this id* is the whole of what this task needs,
 * and inventing a read model here would be Task 8.1.2's design decision taken
 * in a task that has not read a frame.
 */
export type InvestigationAttachment =
  /** The stream has been asked for and has not answered. */
  | { readonly state: "attaching" }
  /** The stream opened — this service holds this id. */
  | { readonly state: "attached" }
  /** The stream never opened. See {@link InvestigationAttachmentFailure}. */
  | {
      readonly state: "failed";
      readonly failure: InvestigationAttachmentFailure;
      /**
       * **A press has asked again and the new attach has not answered yet.**
       *
       * A fact about an **action** rather than about a response, which is why
       * it sits on this arm and not on
       * {@link InvestigationAttachmentFailure} — `toRetryingInvestigationsListView`'s
       * own rule, one surface over.
       *
       * It is what keeps this state on screen **through** a retry rather than
       * dropping back to `attaching`, and that is a defect repair rather than a
       * flourish: the earlier shape unmounted the control a reader had just
       * pressed — dropping focus to `<body>` with nothing recovering it, the
       * class of defect Story 6.4 built `Region`'s own recovery path for — and
       * re-showed the covered `attaching` state under a panel headed
       * `Findings` over an empty body. `CurrentInvestigationsFailed`'s
       * precedent is the cure: the same button stays mounted, not disabled,
       * and changes its own word.
       */
      readonly retrying: boolean;
    };

export interface UseInvestigationAttachmentResult {
  readonly attachment: InvestigationAttachment;
  /**
   * Has the attach been outstanding longer than {@link COVER_AFTER_MS}? The
   * route draws its cover on this rather than on `state === "attaching"`,
   * which is what keeps a 50 ms attach from drawing a panel nobody can read —
   * `usePendingPanel`'s whole recorded argument, and the same shape
   * `useInvestigation.pastCoverThreshold` already returns.
   */
  readonly pastCoverThreshold: boolean;
  /** Ask again. A **guarded** no-op where the failure is not retryable — see
   * the handler below — so the control's absence and the handler's refusal are
   * the same rule read twice rather than a button whose press depends on being
   * hidden. */
  readonly retry: () => void;
}

/** An answer, tagged with the subscription it answers — see
 * {@link useInvestigationAttachment} for why both pieces of state are keyed
 * rather than reset. */
interface KeyedAnswer {
  readonly key: string;
  readonly attachment: InvestigationAttachment;
}

export function useInvestigationAttachment(
  investigationId: string,
): UseInvestigationAttachmentResult {
  /** Bumped by {@link retry}. Part of the subscription key below, so asking
   * again is *the same subscription declared afresh* rather than a second
   * imperative path that has to abort the first itself. */
  const [attempt, setAttempt] = useState(0);

  /**
   * **Which subscription any held answer belongs to.**
   *
   * Both pieces of state below are keyed on this rather than reset by the
   * effect, and that is the React Compiler's `set-state-in-effect` rule being
   * honoured rather than routed around — flagged on this file's first lint and
   * the repair is simpler than the code it replaced, which is what
   * `CLAUDE.md` records about both of this product's earlier firings.
   *
   * The resets were `setAttachment({state: "attaching"})` and
   * `setPastCoverThreshold(false)` in the effect body, which bought a
   * cascading render for a value that is **derivable**: a held answer for a
   * subscription that is no longer the current one is not *this* subscription's
   * answer, so it is `attaching` by derivation. Keying it also closes a
   * narrower bug the resets only mostly closed — between a changed
   * `investigationId` and the effect running, the previous id's answer was
   * still being returned for one render.
   */
  const key = `${String(attempt)}\u0000${investigationId}`;

  const [answer, setAnswer] = useState<KeyedAnswer | undefined>(undefined);
  /** The key whose cover threshold has elapsed, or `undefined`. A key rather
   * than a boolean for the reason above: a stale `true` would cover a fresh
   * attach from its first frame. */
  const [coveredKey, setCoveredKey] = useState<string | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const cover = setTimeout(() => {
      setCoveredKey(key);
    }, COVER_AFTER_MS);

    /** Held answers are tagged, so a late write from an aborted subscription
     * cannot be read as the current one even if `cancelled` has not been
     * checked since the last `await`. */
    function settle(attachment: InvestigationAttachment): void {
      if (cancelled) return;
      setAnswer({ key, attachment });
    }

    async function attach(): Promise<void> {
      try {
        for await (const decoded of streamInvestigationEvents(
          investigationId,
          0,
          controller.signal,
        )) {
          if (cancelled) return;

          if (decoded.kind === "unopened") {
            settle({
              state: "failed",
              failure: investigationAttachmentFailure(
                attachmentCauseOf(decoded.status),
                decoded.requestId,
              ),
              retrying: false,
            });
            return;
          }

          // Anything else means the response was a 200 with a readable body,
          // which is the whole question this hook asks. The frames themselves
          // are Task 8.1.2's; this one deliberately reads none of them.
          settle({ state: "attached" });
          return;
        }

        // The generator finished having yielded nothing at all. The stream
        // still **opened** — `unopened` is the only arm that says otherwise —
        // so the id is held and this is a run whose log is empty or whose
        // connection closed immediately. *Nothing more is arriving here* is
        // Story 8.1's AC 5 and Task 8.1.2's to draw; this task's shell has no
        // sentence for it and must not borrow the 404's.
        settle({ state: "attached" });
      } catch {
        // A thrown `fetch` — nothing answered at the address. Caught rather
        // than left to float, for `use-investigation.ts`'s recorded reason:
        // an uncaught throw here leaves a `Promise` rejecting with nobody to
        // report it and the page covered for ever.
        settle({
          state: "failed",
          failure: investigationAttachmentFailure("unreachable", null),
          retrying: false,
        });
      }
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

  const attachment: InvestigationAttachment =
    answer?.key === key ? answer.attachment : { state: "attaching" };

  /**
   * **Ask again — and refuse where asking cannot help.**
   *
   * Two things, and both are repairs of a defect an independent review found.
   *
   * **It reads `retryable` rather than describing it.** The docblock on
   * {@link UseInvestigationAttachmentResult.retry} has always claimed this
   * handler was a no-op for a non-retryable failure and it unconditionally
   * bumped `attempt` — unreachable only because no control renders for
   * `not-held`, which is `CLAUDE.md`'s *a claim about a mechanism reads
   * identically whether the mechanism is there or not* exactly. The guard is
   * now the mechanism, so the control's absence and the handler's refusal are
   * the same rule read twice for real.
   *
   * **It carries the failure forward into the new subscription's key**, rather
   * than letting the keyed derivation above answer `attaching` for the
   * in-flight attempt. That is what keeps the pressed control mounted: the
   * element is the same element throughout, so focus never goes to `<body>`,
   * and the panel never loses its failure body to a cover under a `Findings`
   * title. The word on the button changes instead —
   * `CurrentInvestigationsFailed`'s own shape, not disabled while in flight,
   * for the reason `UniverseTable` recorded (a disabled button loses focus in
   * every browser) and because the effect below supersedes its own
   * subscription anyway.
   */
  const retry = useCallback(() => {
    // Read the held answer rather than the derived `attachment` above: a
    // conditional expression is a fresh value every render, so depending on it
    // here makes this callback's identity change on every one — which
    // `react-hooks/exhaustive-deps` says in as many words, and `useMemo`ing a
    // two-arm ternary to satisfy it would be the worse of the two repairs.
    const held = answer?.key === key ? answer.attachment : undefined;
    if (held?.state !== "failed" || !held.failure.retryable) return;

    const nextKey = `${String(attempt + 1)}\u0000${investigationId}`;
    setAnswer({
      key: nextKey,
      attachment: { ...held, retrying: true },
    });
    // The new subscription has its own 160 ms timer; a `true` held from the
    // previous one must not cover its first frame. Nothing is covered while
    // `failed` is on screen either way — this keeps the two pieces of state
    // honest rather than relying on the route's branch order.
    setCoveredKey(undefined);
    setAttempt((previous) => previous + 1);
  }, [answer, key, attempt, investigationId]);

  return {
    attachment,
    pastCoverThreshold: coveredKey === key,
    retry,
  };
}
