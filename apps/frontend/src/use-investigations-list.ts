import { useCallback, useEffect, useRef, useState } from "react";

import { isRetryableApiErrorCode } from "@marketpulse/shared";

import type { InvestigationListResponse } from "@marketpulse/shared";

import { getInvestigations } from "./api-client.js";
import type { ApiResult } from "./api-client.js";
import { HEALTH_POLL_INTERVAL_MS } from "./use-backend-health.js";

// What investigations this backend process holds, fetched on mount and polled
// while something is in flight (Tasks 7.6.1 and 7.6.2) — `/`'s `Current
// investigations` region's own data.
//
// The **sixth** hook, and it borrows `use-relationships.ts`' shape rather than
// `use-investigation.ts`' : state and one effect here, rendering nowhere, the
// client's seven outcomes collapsed onto a small named vocabulary, and an
// `AbortController` for the teardown.
//
// ## `use-investigation.ts` is the WRONG model here, deliberately
//
// That hook **starts a run** and owns an SSE channel for its whole lifetime.
// This region starts nothing: it is a read of a list, on a screen that is a
// place a reader leaves from. Reusing it would open a stream per row and give
// this region a producer, which `STORY.md`'s own "Out of scope" refuses by
// name.
//
// ## It does not ride the market-feed frame, and that is Gate 1's decision
//
// Three independent shaping passes found that hanging this region's rows off
// the overview aggregate would make it **silent out of hours** and
// **permanently silent on CI** — the aggregate's cadence is a fact about the
// market, and an investigation is a fact about this process. So this is an
// independent fetch, and the states below are kept deliberately distinct from
// the aggregate's own `undefined`-keyed ones.
//
// ## Polled only while something is in flight, which is Gate 1's decision
//
// Task 7.6.1's scope ended at a correct snapshot on mount, and this is the
// other half: while the answer holds at least one `running` row the hook asks
// again on {@link INVESTIGATIONS_POLL_INTERVAL_MS}, and the moment it does
// not it **stops**. An all-terminal list has nothing left to wait on, so a
// poll over one is standing traffic per open tab to re-learn a set of facts
// that cannot move — `use-securities.ts`' and `use-relationships.ts`' own
// argument against polling at all, applied to the state rather than to the
// endpoint.
//
// **What that costs a reader, stated rather than implied**: a run started on
// another surface after this list settled all-terminal does **not** appear
// until the next page load. AC 8's one buildable direction is the other one —
// a `running` row this region is already drawing reaching its terminal state
// — and that is what the poll exists for. `docs/GAPS.md` carries the rest.

/**
 * **How long between asks, while something is in flight** — derived, not
 * picked, which is this repository's own rule for a timing constant.
 *
 * Two bounds hold it, and both are figures that already exist exactly once in
 * this package:
 *
 *   - **A floor: `API_TIMEOUT_MS`.** That constant's own docblock states the
 *     ordering — *it has to sit strictly below the poll interval, or a hung
 *     request is still outstanding when the next poll starts and the two
 *     overlap forever*. `use-backend-health.ts` inherited that obligation and
 *     this is its second inheritor, so the ordering is asserted in a test the
 *     same way that hook's is.
 *   - **A ceiling: `HEALTH_POLL_INTERVAL_MS`.** The only other poll this
 *     application runs, about whether the backend is up at all — a fact that
 *     moves less often than an investigation's status does. A poll about the
 *     faster-moving subject must not be the slower of the two.
 *
 * Written as **the ceiling divided by three**, which is `market-gateway.ts`'
 * own `KEEPALIVE_INTERVAL_MS = DISCONNECTED_AFTER_MS / 3` and the SSE
 * keepalive's `INGRESS_IDLE_TIMEOUT_MS / 3` — the same shape at a third
 * transport, so three of this product's shortest-lived ask fit inside its
 * longest-lived one, and the relation cannot decay if either figure is ever
 * re-measured.
 *
 * **What is NOT in the derivation, deliberately.** The pipeline's own speed:
 * Story 7.2 measured the whole six-step run at **p50 32.0 ms**, so a run is
 * terminal long before the first tick whatever this number is — the interval
 * is not throughput, it is the one bounded wait a reader pays, once, per run
 * they are watching. And **not the market feed's cadence**, which Gate 1
 * rejected by name: 6.8–16.1 batches a minute is a fact about the market, and
 * an investigation is a fact about this process.
 */
export const INVESTIGATIONS_POLL_INTERVAL_MS = HEALTH_POLL_INTERVAL_MS / 3;

/**
 * Why the list could not be read.
 *
 * **Two members, which is the collapse `SECURITIES_FAILURES` makes** — the
 * client distinguishes seven outcomes because they are genuinely different
 * events at the transport; a person looking at a region with no rows in it can
 * act on exactly two facts. Its own vocabulary rather than an import of that
 * one, for the reason `RelationshipsView` gives for being narrower still: the
 * collapse is a judgement about *what this region's reader can do*, and a type
 * named for the securities route reaching into this one would make one route's
 * failure vocabulary another's contract.
 *
 * - `unreachable` — nothing arrived. A refused connection, a name that did not
 *   resolve, the browser-side CORS rejection, or the deadline expiring.
 * - `answered-badly` — something arrived and it was not a readable list. A 500
 *   from the service, a proxy's own 502, or a 200 carrying `index.html`.
 */
export const INVESTIGATIONS_LIST_FAILURES = [
  "unreachable",
  "answered-badly",
] as const;
export type InvestigationsListFailure =
  (typeof INVESTIGATIONS_LIST_FAILURES)[number];

/**
 * What this page currently knows about the investigations in flight.
 *
 * **Three states since Task 7.6.2**, the third being the one Task 7.6.1
 * recorded as owed: *the list could not be read*. Before it, a failure landed
 * on `unknown` and a reader met the region's reserved geometry and no claim —
 * honest about what it knew and silent about why, which is the half ADR 0029's
 * fourth rule refuses.
 *
 * **Two states, three renderings**, which is `MarketMovers`' own shape rather
 * than `SecuritiesView`'s four: the region draws held rows in every state, so
 * what a reader meets is *nothing has settled yet* (geometry, no sentence),
 * *the process holds none* (geometry and a sentence) and *here are the rows* —
 * and the last two differ by `rows.length` on one loaded answer rather than by
 * a third member. A `loaded` answer with no rows is **not** an absence: it is
 * the permanent state of every fresh process and of CI, and `marketMovers`'
 * own departure is the precedent for drawing it rather than reserving for ever.
 */
export type InvestigationsListView =
  /**
   * No request has settled yet.
   *
   * **And nothing else, since Task 7.6.2.** A failed request used to land here
   * too; it now has the `failed` member below, so this state means exactly
   * what its name says and the region's reserved geometry is drawn for exactly
   * as long as a request is genuinely outstanding.
   */
  | { readonly state: "unknown" }
  /**
   * The process answered. `rows` may be **empty**, and `total` is the
   * population the selection was made from — see
   * `InvestigationListResponse.total`, which is why the denominator is the
   * producer's figure rather than a count of the rows drawn.
   */
  | {
      readonly state: "loaded";
      readonly rows: InvestigationListResponse["investigations"];
      readonly total: number;
    }
  /**
   * The list could not be read (Task 7.6.2).
   *
   * `retryable`, `retrying` and `requestId` are **flags and a reference on
   * this one state rather than three further members**, which is
   * `SecuritiesView`'s own decision and its recorded reasoning: what they
   * change on screen is the sentence, whether there is a button, and whether
   * there is an id to quote — the shape is the same either way, so three
   * members would grow every consumer's branch for one sentence and one
   * control.
   *
   * `requestId` is `null` whenever nothing arrived to carry one, which is
   * every `unreachable` case. `api-client.ts` owns the rule that it may only
   * ever appear as a labelled reference beside a failure the reader is already
   * being told about.
   */
  | {
      readonly state: "failed";
      readonly failure: InvestigationsListFailure;
      readonly requestId: string | null;
      readonly retryable: boolean;
      readonly retrying: boolean;
    };

/**
 * Collapse one of the client's seven outcomes onto the two states.
 *
 * **Exported for the fixture module and for no other reason**
 * (`toRelationshipsView`'s own rule): a story holding a state the application
 * can actually reach is worth more than one somebody typed. Nothing in
 * `src/components/` or `src/routes/` may call it — a component that transitions
 * its own state is a component that fetches.
 *
 * `aborted` maps to **no state at all**: a torn-down effect is not a fact about
 * the service, so it leaves the previous state where it was. The caller filters
 * it too; this branch exists so the union stays exhaustively handled and a new
 * outcome cannot be added silently.
 */
export function toInvestigationsListView(
  previous: InvestigationsListView,
  result: ApiResult<InvestigationListResponse>,
): InvestigationsListView {
  switch (result.outcome) {
    case "ok":
      return {
        state: "loaded",
        rows: result.data.investigations,
        total: result.data.total,
      };

    case "api-error":
      // The one branch that has a contract to read. Everything else below
      // decides retryability from the *absence* of one — `toSecuritiesView`'s
      // own division, and `isRetryableApiErrorCode` lives in
      // `packages/shared` because the meaning of a code is part of the
      // contract rather than this client's opinion.
      return {
        state: "failed",
        failure: "answered-badly",
        requestId: result.requestId,
        retryable: isRetryableApiErrorCode(result.error.code),
        retrying: false,
      };

    // **`unreadable-body` is `answered-badly` and NOT retryable**, and it is
    // the branch worth reading twice here: the shared predicate refuses a row
    // with two subjects, a status outside the vocabulary, or an order that is
    // not `selectCurrentInvestigations`' own — so this arm is reachable from a
    // version skew between a bundle and a gateway, which waiting does not
    // mend.
    //
    // **`http-error` joins it** for the reason `toSecuritiesView` records at
    // the same branch: a non-2xx whose body is not an `ApiError` carries no
    // `code`, and this client promises on the code, so it understates rather
    // than guesses.
    case "unreadable-body":
    case "http-error":
      return {
        state: "failed",
        failure: "answered-badly",
        requestId: result.requestId,
        retryable: false,
        retrying: false,
      };

    case "timeout":
    case "unreachable":
      // Nothing arrived, so there is no response to have carried an id and no
      // code to read. Retryable on the client's own judgement rather than the
      // contract's: a refused connection, a name that did not resolve or a
      // deadline that expired are statements about this moment.
      return {
        state: "failed",
        failure: "unreachable",
        requestId: null,
        retryable: true,
        retrying: false,
      };

    case "aborted":
      return previous;
  }
}

/**
 * The pure transition into a retry that has just been asked for.
 *
 * Separate from {@link toInvestigationsListView} because it is a transition on
 * an **action** rather than on a result, and pure for the same reason that one
 * is: a `(state, event) => state` is a reducer that has not been told it is
 * one (`FRONTEND-STATE.md` §1). `toRetryingView`'s shape, one region across.
 *
 * A retry asked for from any other state leaves it alone. Nothing offers one
 * outside the `failed` state, and a state that quietly changed shape because a
 * caller pressed something it should not have is a worse answer than nothing.
 *
 * **Exported for the fixture module and for no other reason**, which is
 * `toRetryingView`'s own rule: `retrying` is the one state in this union no
 * recorded body can produce, because it is a fact about an **action** rather
 * than about a response. Nothing in `src/components/` or `src/routes/` may
 * call it.
 */
export function toRetryingInvestigationsListView(
  previous: InvestigationsListView,
): InvestigationsListView {
  return previous.state === "failed" && previous.retryable
    ? { ...previous, retrying: true }
    : previous;
}

/**
 * **Is anything still in flight?** — the whole of the poll's own condition.
 *
 * A function rather than an expression inside the hook, for two reasons that
 * are both about what it must *not* be keyed on. It reads the row's own
 * `status` and nothing else: never a count, never an instant, never the
 * `total` the selection reported, because a poll that restarted whenever any
 * of those moved would reset its own interval on every answer and a list that
 * keeps changing would never tick.
 *
 * **`failed` and `unknown` are both `false`.** A failure stops the poll — this
 * region offers a reader a `Try again` rather than re-asking on a timer, which
 * is `use-securities.ts`' recorded refusal of an automatic retry: a page that
 * re-asks forever makes one request per open tab against a service that is
 * already unwell. And an outstanding first request needs no second one beside
 * it.
 */
export function somethingIsRunning(view: InvestigationsListView): boolean {
  return (
    view.state === "loaded" &&
    view.rows.some((investigation) => investigation.status === "running")
  );
}

/**
 * What a consumer of this hook gets: the state, and the one action there is.
 *
 * Two values rather than a callback hung off the `failed` member, which is
 * `SecuritiesSource`'s own decision and its reasoning holds here unchanged: a
 * function on a union member makes the union un-comparable, un-serialisable
 * and awkward to write in a story or a test — and this region's stories
 * construct the union as data.
 */
export interface InvestigationsListSource {
  readonly view: InvestigationsListView;

  /**
   * Ask again.
   *
   * Safe to call at any time, including while a request is in flight: the
   * second call supersedes the first and the superseded answer is discarded
   * rather than rendered. See the hook for the mechanism.
   */
  readonly retry: () => void;
}

/**
 * **How often the poll asks**, which is {@link INVESTIGATIONS_POLL_INTERVAL_MS}
 * at every shipped call site.
 *
 * **A parameter for the test's sake and for nothing else**, which is
 * `useBackendHealth`'s own arrangement and its recorded reason: the interval is
 * a real `setInterval`, `vi.useFakeTimers()` does not fake `AbortSignal.timeout`
 * inside `apiRequest`, so a suite that faked the clock would still wait five
 * real seconds on the transport's own deadline. A small real interval is what
 * makes the loop watchable.
 */
export interface InvestigationsListOptions {
  readonly intervalMs?: number;
}

/**
 * Read the investigations this process holds — on mount, again whenever
 * somebody asks, and on a self-terminating interval while something is
 * running.
 *
 * No `try`/`catch`, for the reason its absence is deliberate in every sibling
 * hook: `getInvestigations` never throws in any branch, so a rejection here
 * would be a bug in the client rather than a service that is down — and it is
 * what keeps a failure out of `ErrorBoundary` entirely, which is why *the rest
 * of the page stays usable* is structural rather than something the boundaries
 * happen to allow.
 *
 * ## How a superseded answer is kept off the screen
 *
 * `useSecurities`' mechanism, needed here for a second reason: one ref holds
 * the controller of the request that *should* win, starting a request aborts
 * the previous one and takes ownership of that ref, and a result arriving from
 * a request that no longer owns it is dropped. With a retry that is one race;
 * with a poll whose interval is twice the transport's own deadline it is the
 * ordinary consequence of one slow answer, so the ref is load-bearing rather
 * than defensive.
 */
export function useInvestigationsList(
  options: InvestigationsListOptions = {},
): InvestigationsListSource {
  const { intervalMs = INVESTIGATIONS_POLL_INTERVAL_MS } = options;

  const [view, setView] = useState<InvestigationsListView>({
    state: "unknown",
  });

  // `null` between requests, and set to the controller of the one whose answer
  // this hook will accept.
  const current = useRef<AbortController | null>(null);

  const request = useCallback(() => {
    // Supersession, first: whatever was in flight is no longer the answer this
    // hook is waiting for.
    current.current?.abort();

    const controller = new AbortController();
    current.current = controller;

    const read = async (): Promise<void> => {
      const result = await getInvestigations({ signal: controller.signal });

      // The teardown case. Under `StrictMode` the development double-invoke
      // aborts the first mount's request immediately and it comes back
      // `aborted`, leaving the state alone — designed behaviour rather than
      // something to suppress.
      if (result.outcome === "aborted") return;

      // The race the abort above cannot win: a request that had already
      // resolved before it was superseded.
      if (current.current !== controller) return;

      setView((previous) => toInvestigationsListView(previous, result));
    };

    void read();
  }, []);

  useEffect(() => {
    request();

    return () => {
      current.current?.abort();
      // Cleared as well as aborted, so a request that had already resolved
      // cannot set state after this component has gone.
      current.current = null;
    };
  }, [request]);

  /*
   * **The poll, and its whole subject is the dependency list.**
   *
   * The effect depends on a **boolean** rather than on `view`, which is what
   * makes this a poll rather than a timer that restarts on every answer: a
   * re-fetch that comes back still-running leaves `running` `true`, the effect
   * does not re-run, and the interval keeps its own phase. If `view` were the
   * dependency, every tick would clear and re-arm the timer and the real
   * cadence would be *the interval plus one round trip*, drifting further the
   * slower the service got.
   *
   * **It self-terminates by the same mechanism it starts by.** The moment an
   * answer holds no `running` row the boolean goes false, the effect's cleanup
   * clears the interval, and nothing re-arms it — `somethingIsRunning`'s own
   * docblock carries what that costs a reader and why a failure is on the same
   * side of it as an all-terminal list.
   */
  const running = somethingIsRunning(view);

  useEffect(() => {
    if (!running) return undefined;

    const timer = setInterval(request, intervalMs);
    return () => {
      clearInterval(timer);
    };
  }, [running, request, intervalMs]);

  const retry = useCallback(() => {
    setView(toRetryingInvestigationsListView);
    request();
  }, [request]);

  return { view, retry };
}
