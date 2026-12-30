import { useEffect, useState } from "react";

import type {
  AnomalyHistoryPolicyPayload,
  AnomalyHistoryResponse,
  AnomalyHistorySessionPayload,
} from "@marketpulse/shared";

import { getAnomalyHistory } from "./api-client.js";
import type { ApiResult } from "./api-client.js";

// One security's own composite score, session by session, fetched once per
// security (Task 8.7.2).
//
// The **seventh** hook, and it borrows `use-relationships.ts`' shape rather
// than `use-securities.ts`' : state and effect here, rendering nowhere, the
// client's seven outcomes collapsed onto a small named vocabulary with a reason
// per branch, and **no retry** — because this is a measurement that changes
// once a night, so there is nothing a second request a moment later could
// learn.
//
// ## It is keyed on the symbol, which `useRelationships` is not
//
// That one asks a question about the whole market and fetches on mount. This
// route **re-renders rather than re-mounts** when a reader moves between two
// securities (measured in Chromium, Task 2.11.5), so an effect with an empty
// dependency list would leave `NVDA`'s record drawn under `AMD`'s name — the
// `useRatchetedRung` trap one region up, with a worse symptom.
//
// ## Not polled, and not a market-stream frame
//
// The nightly pass is the only writer. A poll would be standing traffic per
// open tab to re-learn a figure that moves at one instant a night, and pushing
// it on the market socket would make the region silent out of hours and
// **permanently silent on CI** — Story 7.6's own rejected coupling, by name.
// A page reload is the refresh.

/**
 * What this page currently knows about one security's scored past.
 *
 * **Five states as a discriminated union**, `RelationshipsView`'s precedent and
 * its stated reason — the impossible combinations must not be constructible —
 * and the division between the middle three is the one this union exists for.
 *
 * `never-scored` and `scored` are **not** one state with a count in it: *no
 * nightly pass has ever run here* and *passes ran and this security got a score
 * in none of them* are different facts with different sentences, and AC 2
 * requires the region to tell *this security has fewer sessions than the
 * product does* from *the product has only N*. One count collapses two
 * different reader repairs.
 */
export type AnomalyHistoryView =
  /** The request is in flight, and no request has settled yet. */
  | { readonly state: "loading" }
  /**
   * No nightly pass has ever run against this store.
   *
   * **CI's and `marketpulse_bare`'s permanent state** — 516 securities, zero
   * bars, no provider, no composite generation, for ever — and every laptop's
   * before the first `pnpm baselines`.
   */
  | { readonly state: "never-scored" }
  /**
   * Passes ran. `sessions` is one entry per pass, newest first, and an entry
   * may carry no score.
   *
   * `policy` travels whole rather than reduced to the figures one sentence
   * happens to need: a surface stating what a score was computed under must
   * state the **producer's** figures, and the band floors are what a drawn
   * column's position against the printed rule means.
   */
  | {
      readonly state: "scored";
      readonly symbol: string;
      readonly sessions: readonly AnomalyHistorySessionPayload[];
      readonly policy: AnomalyHistoryPolicyPayload;
      readonly disagreed: number;
      readonly sessionCap: number;
    }
  /**
   * This product does not track the security on screen.
   *
   * A state of its own rather than a failure, because it is the route's **404**
   * and a 404 here is a fact about the security rather than about the service —
   * `/securities/ZZZZ` is an address this application serves, and the region
   * must not offer a `Try again` for a symbol that will never exist.
   */
  | { readonly state: "untracked" }
  /**
   * The record could not be read.
   *
   * One member for every producible cause, which is the collapse
   * `RelationshipsView` makes and for its reason: there is nothing to act on
   * differently and nothing on screen to repair. The rest of the page is drawn
   * from other requests, so this state costs a reader one sentence rather than
   * a region — which is why there is no `retryable`, no `requestId` and no
   * `Try again`.
   */
  | { readonly state: "failed" };

/**
 * Collapse one of the client's seven outcomes onto the five states.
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
export function toAnomalyHistoryView(
  previous: AnomalyHistoryView,
  result: ApiResult<AnomalyHistoryResponse>,
): AnomalyHistoryView {
  switch (result.outcome) {
    case "ok": {
      const { policy } = result.data;

      // **An absent `policy` is the contract's own spelling of *no pass has
      // ever run***, and the only thing that distinguishes it from passes that
      // never scored this security. The predicate has already refused a
      // malformed one.
      if (policy === undefined) return { state: "never-scored" };

      return {
        state: "scored",
        symbol: result.data.symbol,
        sessions: result.data.sessions,
        policy,
        disagreed: result.data.disagreed,
        sessionCap: result.data.sessionCap,
      };
    }

    // **The 404 is its own state**, read off the status rather than off the
    // error code: `NOT_FOUND` is the contract's word and 404 is the contract's
    // status, and keying on the status is what keeps this working if a future
    // route answers the same fact under a narrower code.
    case "api-error":
      return result.status === 404
        ? { state: "untracked" }
        : { state: "failed" };

    // Everything else that is not an answer is one state. The case worth
    // knowing about is `unreadable-body`: a score outside `0`–`100`, a score
    // above its own `max`, or a band word this bundle has no words for all
    // arrive here, because the shared predicate refuses the body rather than
    // letting an invented figure reach a drawn column.
    case "unreadable-body":
    case "http-error":
    case "timeout":
    case "unreachable":
      return { state: "failed" };

    case "aborted":
      return previous;
  }
}

/**
 * Read one security's scored past, once per security.
 *
 * No `try`/`catch`, for the reason its absence is deliberate in every sibling
 * hook: `getAnomalyHistory` never throws in any branch, so a rejection here
 * would be a bug in the client rather than a service that is down — and it is
 * what keeps a failure out of `ErrorBoundary` entirely, which is why *the rest
 * of the page stays usable* is structural rather than something the boundaries
 * happen to allow.
 */
export function useAnomalyHistory(symbol: string): AnomalyHistoryView {
  const [view, setView] = useState<AnomalyHistoryView>({ state: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    const read = async (): Promise<void> => {
      const result = await getAnomalyHistory(symbol, {
        signal: controller.signal,
      });

      // The teardown case. Under `StrictMode` the development double-invoke
      // aborts the first mount's request immediately and it comes back
      // `aborted`, leaving the state alone — designed behaviour rather than
      // something to suppress.
      if (result.outcome === "aborted") return;

      setView((previous) => toAnomalyHistoryView(previous, result));
    };

    void read();

    return () => {
      controller.abort();
    };
  }, [symbol]);

  // **Not reset to `loading` on a symbol change**, deliberately: the region
  // draws its own geometry held and invisible until an answer arrives, and the
  // symbol a drawn answer is about travels **on the answer** (`symbol` above)
  // rather than being assumed to be the one asked for. So the component can
  // refuse a stale record by comparison rather than this hook having to blank
  // the screen between two securities — `AbnormalMove`'s own arrangement for
  // the same hazard.
  return view;
}
