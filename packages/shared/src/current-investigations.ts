/**
 * **Which investigations `/`'s `Current investigations` region draws, and in
 * what order** (Task 7.6.1) — the selection rule as a pure function, on
 * `sector-ranking.ts`' own precedent (`moveRankingKey` / `compareByMove` /
 * `selectMovers`).
 *
 * ## Why it is here and not in the browser that draws the list
 *
 * `selectMovers`' recorded argument, one epic over: the order is computed
 * **server-side**, so a browser receives an order it did not compute. If the
 * rule lived in the browser there would be two of it the day anything else
 * needs the same list — and the thing that would need it first is the route
 * that answers it, which is not a browser. `isRankedByMove`'s own lesson is
 * the other half: an order and the check that it holds are one fact, so
 * {@link isCurrentInvestigationOrder} sits beside the rule rather than being
 * re-expressed by whoever verifies it.
 *
 * ## There is no time window, and that is a decision rather than an omission
 *
 * Story 7.6's Gate 1 settled *"recently completed"* as **cap and recency
 * only**. `Investigation` has no settled timestamp today —
 * `completedAt`/`failedAt`/`cancelledAt` exist on the transient events and are
 * never stored on the object — so a window would need a new shared field and
 * an **invented** duration. ADR 0040's five-minute observation window was
 * considered and rejected as a borrowed constant: that number measures IEX's
 * own reach, not a reader's attention span, and reusing it would silently
 * re-time this region the day that constant moves.
 *
 * So a finished run falls off the list as newer ones arrive, deterministically,
 * **with no clock read anywhere** — which is the second reason this function
 * takes {@link CurrentInvestigationsOptions.asOf} as an argument rather than
 * reading one (`packages/shared/src`'s lint rules forbid `Date.now()` and a
 * zero-argument `new Date()` outright).
 *
 * ## The order is TOTAL, and that is what makes it stable across renders
 *
 * Running before terminal, then newest first, then by id. The last clause is
 * the one worth stating: two investigations created in the same millisecond are
 * routine — `POST /investigations` is answered in single-digit milliseconds and
 * Story 7.2 measured the whole pipeline at p50 32.0 ms — and a comparator
 * returning `0` for them would leave their relative order to whatever
 * `store.list()` happened to yield, so a region that re-fetches would swap two
 * rows under a reader's hands for no reason they could see. `compareByMove`
 * deliberately returns `0` for a display-equal pair because *the order it was
 * given* is a meaningful tie-break there (the producer's declared order); here
 * there is no declared order to fall back on, so the tie-break is the id.
 */

import type { InvestigationStatus } from "./investigation.js";

/**
 * **How many rows the region holds — five, and it is a HEIGHT rather than a
 * taste**, exactly as `MOVERS_PER_SIDE` is.
 *
 * It lives beside the selection because the bound the selection is made to and
 * the number of rows the region reserves room for are **one fact**: the
 * producer caps to it and the drawing pads to it, and the two cannot be allowed
 * to be two numbers.
 *
 * Gate 1's own figure: `Movers`' halved geometry. Five rows fit a grid-row-3
 * region without the scrolling risk ten would carry at the measured 1440×500
 * pair — the one width/height pair at which `Unusual activity` was already
 * found to scroll.
 */
export const CURRENT_INVESTIGATION_ROWS = 5;

/**
 * **The statuses that mean *this is still going*.**
 *
 * `awaiting_user` is here rather than with the terminal three, and it is a
 * decision: it has **no producer anywhere in this epic** (Story 7.1's stated
 * boundary — nothing in a deterministic pipeline asks a reader a mid-run
 * question), but it is not terminal, and grouping it with the finished ones
 * would bury the one state a reader has to act on at the bottom of the list the
 * day something produces it.
 *
 * Derived nowhere and stated here, because `TERMINAL_EVENT_TYPES` is a list of
 * **event** names rather than of statuses — `Investigation` and `Step` are two
 * separate vocabularies and the events are a third, so an inverse computed
 * across them would be a coincidence rather than a definition.
 */
export const IN_FLIGHT_INVESTIGATION_STATUSES = [
  "running",
  "awaiting_user",
] as const;

/** Satisfied only while every member above is a real investigation status. */
export type InFlightStatusesAreInvestigationStatuses =
  (typeof IN_FLIGHT_INVESTIGATION_STATUSES)[number] extends InvestigationStatus
    ? true
    : never;

/** See {@link InFlightStatusesAreInvestigationStatuses}. */
export const IN_FLIGHT_STATUSES_ARE_INVESTIGATION_STATUSES: InFlightStatusesAreInvestigationStatuses = true;

/** Is this investigation still going? See {@link IN_FLIGHT_INVESTIGATION_STATUSES}. */
export function isInFlightInvestigation(status: InvestigationStatus): boolean {
  return (IN_FLIGHT_INVESTIGATION_STATUSES as readonly string[]).includes(
    status,
  );
}

/**
 * The three fields the selection reads — **a structural minimum rather than
 * `Investigation` itself**, so the rule applies to the domain object the store
 * holds and to a row read off the wire alike. Neither side gets its own copy of
 * the comparator.
 *
 * The wire row is **not** one of these: `WireInvestigationSummary.createdAt` is
 * an instant string, so `isInvestigationListResponse` converts each validated
 * row into one of these before calling {@link isCurrentInvestigationOrder} —
 * which is where that check's one production consumer is.
 */
export interface RankableInvestigation {
  readonly id: string;
  readonly status: InvestigationStatus;
  readonly createdAt: Date;
}

export interface CurrentInvestigationsOptions {
  /**
   * **The as-of instant, taken as an argument and never read from a clock.**
   *
   * Invariant 4's own hook at the grain of this read: an investigation created
   * **after** the as-of instant is not selected, so a replayed read cannot
   * return a run that had not been started yet at the moment it claims to
   * describe. Nothing in this epic replays anything; the parameter is what
   * makes that structural rather than instructed the day Epic 13 does, and it
   * is the same argument `Investigation.currentTime` already carries.
   */
  readonly asOf: Date;
  /** At most this many rows. {@link CURRENT_INVESTIGATION_ROWS} is the one
   * the shipped region asks for; it is a parameter so a test can state a
   * smaller one without the constant having a second meaning. */
  readonly limit: number;
}

/**
 * The rows to draw, and **what they were selected from**.
 *
 * The total is returned rather than left to the caller for the reason the
 * region states its own denominator at all: it is a count over the population
 * **after** the as-of filter and **before** the cap, which no caller holding
 * only the capped rows can reconstruct — and a second filter at the call site
 * is a second home for the one rule that decides what *current* means.
 */
export interface CurrentInvestigations<T> {
  /** At most `limit`, in draw order. */
  readonly rows: readonly T[];
  /** How many were eligible at all. `rows.length` when nothing was cut. */
  readonly total: number;
}

/** `a` sorts before `b` — the only two sign values {@link compareCurrent} has. */
const FIRST = -1;

/** `a` sorts after `b`. */
const LAST = 1;

/**
 * Running before terminal, then newest first, then by id — see this module's
 * header for why the last clause is not optional.
 *
 * Exported for {@link isCurrentInvestigationOrder} and for tests, never for a
 * caller that wants to sort its own list: the selection below is the one entry
 * point, because the cap and the order are one answer.
 */
function compareCurrent(
  a: RankableInvestigation,
  b: RankableInvestigation,
): number {
  const aInFlight = isInFlightInvestigation(a.status);
  const bInFlight = isInFlightInvestigation(b.status);
  if (aInFlight !== bInFlight) return aInFlight ? FIRST : LAST;

  const aAt = a.createdAt.getTime();
  const bAt = b.createdAt.getTime();
  if (aAt !== bAt) return aAt > bAt ? FIRST : LAST;

  if (a.id === b.id) return 0;
  return a.id < b.id ? FIRST : LAST;
}

/**
 * **Is this list already in the order {@link selectCurrentInvestigations} puts
 * it in?** — `isRankedByMove`'s own shape and its recorded reason: the order is
 * computed server-side, so a browser receives one it did not compute and
 * nothing else on the wire can say an array is sorted.
 *
 * Its one production consumer is `isInvestigationListResponse`, which refuses
 * the whole body on a `false` — `readMovers`' own treatment of
 * `isRankedByMove`, one route over. It takes {@link RankableInvestigation}
 * rather than the wire row, so that reader performs the instant conversion; see
 * that interface.
 */
export function isCurrentInvestigationOrder(
  rows: readonly RankableInvestigation[],
): boolean {
  for (let at = 1; at < rows.length; at += 1) {
    const earlier = rows[at - 1];
    const later = rows[at];

    // `noUncheckedIndexedAccess`: a hole in the array is not an order this
    // function can vouch for.
    if (earlier === undefined || later === undefined) return false;
    if (compareCurrent(earlier, later) === LAST) return false;
  }

  return true;
}

/**
 * The investigations to draw, in draw order, capped — and the population they
 * were drawn from.
 *
 * A **new array**, because the caller's own order (`InvestigationStore.list()`
 * is oldest-first insertion order) is not this one and must not be disturbed:
 * that read has an existing caller, `POST /investigations`' second-press
 * idempotency scan.
 */
export function selectCurrentInvestigations<T extends RankableInvestigation>(
  investigations: readonly T[],
  { asOf, limit }: CurrentInvestigationsOptions,
): CurrentInvestigations<T> {
  const eligible = investigations.filter(
    (investigation) => investigation.createdAt.getTime() <= asOf.getTime(),
  );

  const ordered = [...eligible].sort(compareCurrent);

  return {
    rows: limit >= ordered.length ? ordered : ordered.slice(0, limit),
    total: eligible.length,
  };
}
