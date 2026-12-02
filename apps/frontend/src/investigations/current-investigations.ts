import {
  CURRENT_INVESTIGATION_ROWS,
  INVESTIGATION_STATUS_LABEL,
} from "@marketpulse/shared";

import type { InvestigationStatus } from "@marketpulse/shared";

import type { LifecycleState } from "../components/LifecycleGlyph/LifecycleGlyph.js";
import { NAME_NOT_ARRIVED, type SectorRow } from "../market/index.js";
import type {
  InvestigationsListFailure,
  InvestigationsListView,
} from "../use-investigations-list.js";

// **What `/`'s `Current investigations` region reads as** (Task 7.6.1) — the
// rows it draws, the padding that keeps it one height, and the sentence it says
// when there are none.
//
// `unusual-activity.ts`' shape one region over, and the same two refusals:
//
// ## Nothing here orders and nothing here caps
//
// The order and the cap are `selectCurrentInvestigations`' in
// `packages/shared`, applied server-side — so the rank below is the position in
// the array the route sent, counted, and a comparison of two investigations
// anywhere in this file would be the second copy of a rule that has one home.
// That claim is checked rather than re-derived, and it is checked before this
// file ever sees the rows: `isInvestigationListResponse` runs
// `isCurrentInvestigationOrder` over the body and refuses it whole if the order
// does not hold, so a misordered answer never reaches `rank`.
//
// ## The row type is `SectorRow`, and the name is residue
//
// `movers.ts`' recorded argument, now at the fourth use: the row is a symbol, a
// label, a rank, an identity and — new here — a status. A fifth interface with
// eight shared members is what that module refuses on its own behalf, and
// `SectorRow.rowKey` and `SectorRow.status` are the two fields this use added
// to it rather than declaring a parallel shape.
//
// ## It states a denominator and never a clock
//
// The region says `Showing 5 of 9` when the selection cut something and says
// nothing when it did not. Both halves matter: a capped list looks exactly as
// complete as an uncapped one (`Movers`' own rule, at a different grain), and a
// denominator stated over a list that is whole is noise beside it.
//
// There is **no age, no instant and no connection word** anywhere in this
// region. `live`/`stale`/`disconnected` have one home and it is the status bar
// (`one-home-for-the-feed-words` covers this route by name), and an
// investigation's own instants are the security page's checklist's. What this
// region draws is a destination list.

/**
 * **What the region says when this process holds no investigations.**
 *
 * ## The noun is this region's own
 *
 * `MarketProxyStrip` says `No prices yet.`, `SectorPerformance` says `No sector
 * moves yet.`, `BreadthLedger` says `No count yet.`, `Movers` says `No moves to
 * rank yet.` and `Unusual` says `Nothing ranked yet.` Six regions, six nouns,
 * one per region — which is what tells a reader **which** region went quiet
 * when two of them do at once.
 *
 * ## And it points at no other surface's control
 *
 * Story 7.6's Gate 1 settled the wording, and the refusal is the load-bearing
 * half: *press Investigate on a security page* would be a sentence inviting a
 * reader to use a control that is not on this screen — the defect the defaulted
 * search note shipped once already, whose own reversal trigger (*the second
 * sentence in the product pointing at another surface's control*) this would
 * have fired.
 *
 * It also claims nothing about the market or about the backend: *none have been
 * started* is a fact about this process, and the honest absence rather than a
 * fault.
 */
export const NO_INVESTIGATIONS = "No investigations yet.";

/** Room and nothing else — see {@link withHeldInvestigationRows}. */
const NBSP = " ";

/**
 * **A status, as the row draws it** — the silhouette for each of the five
 * investigation statuses.
 *
 * A **total map** rather than a `switch`, so a sixth `InvestigationStatus` is a
 * compile error naming the missing member rather than a row drawn with whatever
 * the fallback happened to be. It is `STEP_STATUS_LABEL`'s own
 * `satisfies Record<…>` idiom, applied to a shape instead of a word.
 *
 * **`awaiting_user` draws the `queued` silhouette**, which is the one
 * judgement in this map. It has no producer anywhere in this epic (Story 7.1's
 * stated boundary — nothing in a deterministic pipeline asks a reader a mid-run
 * question), and *not yet* is `Marker`'s own existing meaning for the dashed
 * ring, so it is the honest shape for *this run is waiting on something*. The
 * word beside it is `Awaiting input`, which is what actually tells a reader
 * which of the two states they are looking at — the silhouette never carries a
 * state on its own.
 *
 * The `LifecycleState` import is type-only and points at `src/components/`,
 * which is this application's unusual direction and is argued at
 * {@link SectorRow.status}: the alternative is a second spelling of the five
 * silhouette names.
 */
const STATUS_GLYPH = {
  running: "running",
  awaiting_user: "queued",
  completed: "completed",
  failed: "failed",
  cancelled: "cancelled",
} satisfies Record<InvestigationStatus, LifecycleState>;

/**
 * **The rows the region draws, the sentence it says when there are none, and
 * the denominator when the list was cut.**
 *
 * A record rather than a bare array, for `MarketMovers`' reason: the region's
 * own claims land **here** rather than in a second shape beside this one, and a
 * component that derived its own sentence from `rows.length === 0` would put
 * this region's words on the page twice in the one state where neither is yet
 * true — the reservation renders the real component inside a `visibility:
 * hidden` box, and **a hidden string is still in `textContent`**.
 */
export interface CurrentInvestigationsView {
  /** In the order the route sent them. At most {@link CURRENT_INVESTIGATION_ROWS}. */
  readonly rows: readonly SectorRow[];
  /**
   * `Showing 5 of 9`, or **`undefined` when nothing was cut** — and
   * `undefined` for the reservation too, which must say nothing at all.
   */
  readonly claim: string | undefined;
  /** {@link NO_INVESTIGATIONS}, or `undefined` when there is something to draw. */
  readonly nothing: string | undefined;
  /**
   * **What the region owns when it could not read its own list** (Task
   * 7.6.2), and `undefined` in every other state.
   *
   * A field on the one record rather than a second shape beside it, for the
   * reason this record exists at all: the region's claims land here, and a
   * component deciding between two view types is a component holding half of
   * this module's own branch.
   */
  readonly failure: CurrentInvestigationsFailure | undefined;
}

/**
 * **The three things a failed region says, and no more** — the sentence, the
 * control, the reference.
 *
 * `MarketTopology`'s own `failed` treatment, which is this screen's only other
 * region that fetches its own data rather than reading the shared overview
 * frame. It is deliberately **not** `UniverseTable`'s five-element `FailedState`
 * (a marker, a lowercase status word, a headline, a cause and a prospect): that
 * surface *is* the tracked universe and a reader looking at it has nothing else
 * on screen, where this is one region of seven.
 */
export interface CurrentInvestigationsFailure {
  /** One of {@link investigationsFailureSentence}'s three. */
  readonly sentence: string;
  /** Whether asking again is worth offering — so whether there is a button. */
  readonly retryable: boolean;
  /** Whether a retry this reader asked for is in flight. The word changes; the
   * control stays where they left it. */
  readonly retrying: boolean;
  /** The whole correlation id, or `null` where nothing arrived to carry one. */
  readonly requestId: string | null;
}

/**
 * Read the list route's answer as the rows the region draws.
 *
 * `undefined` is **nothing has settled yet** — the route draws the region's
 * reserved geometry and no sentence, which is `marketMovers`' own
 * discriminator unchanged.
 *
 * **An empty `rows` is NOT that absence**, which is `marketMovers`' departure
 * inherited rather than re-decided: a loaded answer with no rows means *this
 * process holds none*, which is CI's permanent state, every fresh deployment's,
 * and every session before a reader's first press. It is drawn — five held rows
 * with the region's own sentence over them — rather than reserved invisibly for
 * ever.
 *
 * `names` is the universe map the route already holds for the movers' own name
 * track; a name that has not arrived is **blank room** rather than the ticker
 * twice (`NAME_NOT_ARRIVED`, Task 4.7.5's measured defect in the adjacent
 * track).
 */
export function currentInvestigations(
  view: InvestigationsListView,
  names: ReadonlyMap<string, string>,
): CurrentInvestigationsView | undefined {
  if (view.state === "unknown") return undefined;

  if (view.state === "failed") {
    // **No rows, no sentence and no denominator** — a region that could not
    // read its list must not also claim it holds none, which is the two states
    // Task 7.6.1 already had to keep apart (*nothing has settled yet* against
    // *the process holds none*) meeting a third that would otherwise borrow
    // the second's words.
    return {
      rows: [],
      claim: undefined,
      nothing: undefined,
      failure: {
        sentence: investigationsFailureSentence(view.failure, view.retryable),
        retryable: view.retryable,
        retrying: view.retrying,
        requestId: view.requestId,
      },
    };
  }

  const rows = view.rows.map((investigation, index): SectorRow => {
    const symbol = investigation.subjectSymbols[0];

    return {
      symbol,
      // **The investigation's own id, never the ticker** — two investigations
      // of one security both show (Story 7.6's Gate 1), so the symbol is not
      // this row's identity. See {@link SectorRow.rowKey}.
      rowKey: investigation.id,
      label: names.get(symbol) ?? NAME_NOT_ARRIVED,
      // Counted, never compared: the order is the route's.
      rank: index + 1,
      status: {
        glyph: STATUS_GLYPH[investigation.status],
        word: INVESTIGATION_STATUS_LABEL[investigation.status],
      },
      move: undefined,
      absent: undefined,
      // **No arrival mark on this row, ever.** The disc fires when a bar
      // arrives for a security, and this row's subject is a run rather than a
      // quote — a second meaning for one mark is this product's most-repeated
      // defect.
      arrival: undefined,
      // No basis, so `useSettle` never travels one of these rows. The region
      // re-fetches rather than re-ranking under a reader (Task 7.6.2 owns the
      // poll), and a 240 ms slide on a list that changed because a reader
      // pressed something elsewhere would be motion with nothing behind it.
      basis: undefined,
    };
  });

  return {
    rows,
    claim: claimOf(rows.length, view.total),
    nothing: rows.length === 0 ? NO_INVESTIGATIONS : undefined,
    failure: undefined,
  };
}

/**
 * **What this region says when its own list could not be read** (Task 7.6.2).
 *
 * One function so the three sentences sit together and the component renders
 * one rather than deciding it — `topologyFailureSentence`'s shape, which is
 * `UniverseTable.failedCopy`'s before it, and the reason is the same: a single
 * *something went wrong* sends two thirds of its readers somewhere useless.
 *
 * **Its own nouns, never a copy of the topology's three.** *There is no market
 * to draw* and *we cannot say what is being investigated* are different
 * sentences about different subjects, and the two regions can be on one screen
 * at one moment — a wholly unreachable backend puts both failures on `/`
 * together, which is also why each `Try again` carries its own subject in its
 * accessible name.
 *
 * **The raw `code` is nowhere near this screen and must not arrive here.** It
 * is an internal discriminator; `requestId` is the only internal identifier
 * this product shows.
 */
export function investigationsFailureSentence(
  failure: InvestigationsListFailure,
  retryable: boolean,
): string {
  if (failure === "unreachable") {
    return "Nothing answered at the service’s address, so we cannot say what is being investigated. A service that is starting up looks exactly like this.";
  }

  if (retryable) {
    return "The service answered and could not reach the list of investigations. This is usually brief.";
  }

  // The honest half of the same sentence, and the half that is easy to leave
  // out: with no control on screen, a reader who is not told that waiting will
  // not help waits for a region that never comes good.
  return "Something answered at the service’s address and it was not this service, so there is no list to draw. Trying again now would produce the same answer.";
}

/**
 * **The denominator, and it is silent when the list is whole.**
 *
 * `Showing 5 of 9` rather than `5 of 9` on its own: this region prints no other
 * figure, so a bare pair of numbers under a column of words is a count of
 * nothing in particular. The verb is what makes it a statement about the list.
 *
 * One string rather than a drawn/spoken pair — `BreadthLedger`'s and `Movers`'
 * own branch at the same element: there is nothing abbreviated here to defer
 * to, so splitting an identical string across an `aria-hidden` span and a
 * visually-hidden one would put it in `textContent` twice for a listener to
 * meet twice.
 *
 * **Both figures are interpolated, never typed** —
 * `the-population-is-never-a-literal`'s rule one scale down: a sentence saying
 * five over six rows is a lie with no symptom.
 */
function claimOf(drawn: number, total: number): string | undefined {
  if (drawn >= total) return undefined;
  return `Showing ${String(drawn)} of ${String(total)}`;
}

/**
 * **Pad the list to {@link CURRENT_INVESTIGATION_ROWS} with rows that hold
 * their own room and nothing else** — `withHeldRows`' mechanism, a fourth copy
 * rather than a fourth idea.
 *
 * The region sits on grid row 3, which at 768 and 390 is content-sized, so a
 * region whose height depends on how many investigations exist would step the
 * whole lower page the first time a reader started one. The pitch comes from
 * `.row` itself, which is what keeps the arithmetic in one place — a
 * `min-height` here would be a second home for it.
 *
 * The rank is the slot's own ordinal and the key is a run of non-breaking
 * spaces, one per slot, so no two pads collide: a pad reaches neither the
 * screen nor a listener (the `<li>` is `visibility: hidden` **and**
 * `aria-hidden`), carries **no status**, and is handed no destination at all —
 * which is what keeps it out of the tab order, out of the arrows' reach and out
 * of `End`'s by absence rather than by three CSS properties a later edit could
 * change.
 */
export function withHeldInvestigationRows(
  rows: readonly SectorRow[],
): readonly SectorRow[] {
  if (rows.length >= CURRENT_INVESTIGATION_ROWS) return rows;

  const held: SectorRow[] = [];
  for (let slot = rows.length; slot < CURRENT_INVESTIGATION_ROWS; slot += 1) {
    held.push({
      symbol: NBSP.repeat(slot + 1),
      label: NBSP,
      rank: slot + 1,
      status: undefined,
      move: undefined,
      absent: undefined,
      arrival: undefined,
      basis: undefined,
      held: true,
    });
  }

  return [...rows, ...held];
}

/**
 * **The paint before anything has settled: no rows, so the region is five held
 * pads** — `RESERVED_UNUSUAL`'s shape and its recorded reason.
 *
 * It is deliberately **not** the same value as *the list arrived and held
 * nothing*: this one says nothing at all, where that one carries
 * {@link NO_INVESTIGATIONS}. The two differ in what the region claims rather
 * than in what the list holds, and `CurrentInvestigationsReservation` is what
 * wraps this in a `visibility: hidden` box so the geometry is held and the
 * words are not.
 */
export const RESERVED_CURRENT_INVESTIGATIONS: CurrentInvestigationsView = {
  rows: [],
  claim: undefined,
  nothing: undefined,
  failure: undefined,
};
