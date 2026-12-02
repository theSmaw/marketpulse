import { useEffect, useState } from "react";

import type { InvestigationListResponse } from "@marketpulse/shared";

import { getInvestigations } from "./api-client.js";
import type { ApiResult } from "./api-client.js";

// What investigations this backend process holds, fetched once on mount (Task
// 7.6.1) — `/`'s `Current investigations` region's own data.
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
// ## Fetched once, not polled — and the poll is Task 7.6.2's
//
// This task's scope ends at a correct snapshot on mount. The self-terminating
// poll Gate 1 decided on — short interval, running only while the list holds a
// `running` row — is the next task's, and it arrives as a change to this hook
// rather than as a second one.

/**
 * What this page currently knows about the investigations in flight.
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
   * **A failed request lands here too, for now**, which is a limitation rather
   * than a decision: the region's own failure surface — a sentence, a `Try
   * again` and a correlation id, matching `Market topology`'s precedent as the
   * only other region on this screen that fetches its own data — is named in
   * Story 7.6's Gate 1 and is not in this task's work list. What this state
   * gets a reader today is the region's reserved geometry and no claim, which
   * is the honest half: nothing is said about a list nothing could read.
   * **Owner: the task that gives this region its failure sentence.**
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

    // Everything that is not an answer is one state — see
    // {@link InvestigationsListView}'s `unknown` member for what that costs a
    // reader and who owns it. `unreadable-body` is in here on purpose: the
    // shared predicate refuses a row with two subjects or a status outside the
    // vocabulary rather than letting a guess reach a drawn link.
    case "unreadable-body":
    case "api-error":
    case "http-error":
    case "timeout":
    case "unreachable":
      return { state: "unknown" };

    case "aborted":
      return previous;
  }
}

/**
 * Read the investigations this process holds, once, on mount.
 *
 * No `try`/`catch`, for the reason its absence is deliberate in every sibling
 * hook: `getInvestigations` never throws in any branch, so a rejection here
 * would be a bug in the client rather than a service that is down — and it is
 * what keeps a failure out of `ErrorBoundary` entirely, which is why *the rest
 * of the page stays usable* is structural rather than something the boundaries
 * happen to allow.
 */
export function useInvestigationsList(): InvestigationsListView {
  const [view, setView] = useState<InvestigationsListView>({
    state: "unknown",
  });

  useEffect(() => {
    const controller = new AbortController();

    const read = async (): Promise<void> => {
      const result = await getInvestigations({ signal: controller.signal });

      // The teardown case. Under `StrictMode` the development double-invoke
      // aborts the first mount's request immediately and it comes back
      // `aborted`, leaving the state alone — designed behaviour rather than
      // something to suppress.
      if (result.outcome === "aborted") return;

      setView((previous) => toInvestigationsListView(previous, result));
    };

    void read();

    return () => {
      controller.abort();
    };
  }, []);

  return view;
}
