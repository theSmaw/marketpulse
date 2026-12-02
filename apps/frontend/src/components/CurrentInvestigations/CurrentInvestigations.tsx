import { memo } from "react";

import { cx } from "../../cx.js";
import {
  NO_INVESTIGATIONS,
  RESERVED_CURRENT_INVESTIGATIONS,
  withHeldInvestigationRows,
  type CurrentInvestigationsFailure,
  type CurrentInvestigationsView,
} from "../../investigations/index.js";
import { Button } from "../Button/Button.js";
import { useWaited } from "../MarketProxyStrip/use-waited.js";
import { RankedList, type RankedListBar } from "../RankedList/RankedList.js";
import styles from "./CurrentInvestigations.module.css";

// **The landing page's last reserved region, filled** (Task 7.6.1) — one list
// of the investigations this backend process holds, each row naming its
// security and its status and opening that security's own page.
//
// ## The fourth use of `RankedList`, and the first whose last track is a WORD
//
// The nearest relative is `Unusual`: same component, no bar, ticker leading, a
// capped list in the narrow column, four tracks. It differs in exactly one
// respect and everything else follows from it — **the last track holds a
// status rather than a figure**. So this region has no ladder, no scale, no
// percentage and no digits anywhere outside the rank column, and its track
// list is its own (`.investigations`, in `RankedList.module.css`, where the
// arithmetic is).
//
// ## It is a DESTINATION LIST, not a second checklist
//
// `STORY.md`'s own framing, and it is what decides what is absent here. Each
// row names the security under investigation and that run's status; the
// step-by-step checklist, the findings and the confidence marks are the
// security page's, which every row's ticker opens. Nothing here re-implements
// what Stories 7.1–7.5 already built, and nothing here starts, stops or
// cancels anything — a control would duplicate the surface Story 7.1
// deliberately kept on the security page only.
//
// ## What this region has none of
//
//   - **No bar and no figure.** There is no quantity on the row: a status is a
//     state, and the five of them are not a scale a length could express.
//   - **No instant and no age.** An investigation's own timings are on its
//     checklist; what this region could state — *created at* — is a fact a
//     reader cannot act on, and the ordering already carries recency.
//     `Market breadth` and `Movers` state an age because their figures are
//     measured over a window; this region measures nothing.
//   - **No connection word and no clock.** Both have one home —
//     `one-home-for-the-feed-words` and `one-caller-of-the-market-clock` cover
//     this route by name — and the rows here are a fact about this process
//     rather than about the market's feed.
//   - **No quiet group and not even its reserve.** The list's set is the
//     selection's output and every row it sends carries a position, so the
//     group has zero members in every state there is, and its 25 px heading
//     would cost a row.
//   - **No `ORDER HELD` badge, and no hold.** `Movers` and `Unusual` hold their
//     order because their rows re-rank under a **live feed**, up to sixteen
//     times a minute, under a reader's stationary hands. This region's rows
//     change when somebody presses `Investigate` — on this reader's own
//     machine or on another visitor's — which is Task 7.6.2's subject. The
//     hold is not refused for ever; it is refused **here**, because there is
//     nothing yet that can re-order the list while a reader reads it.
//   - **No visible list heading.** One list in a named panel, so `RankedList`'s
//     `name` takes the **string** form — its own rule: the reference form is
//     for a region drawing two lists with two visible `h3`s, and a heading
//     invented here would be a second spelling of the region's own name 16 px
//     below it.
//
// ## And no arrival mark, which is the one inheritance worth refusing out loud
//
// The disc fires when **a bar arrives for that security**, and on nothing else
// (`arrival.ts`' rule, unchanged since Story 3.4). This row's subject is a run
// rather than a quote, so a disc here would say *the market moved* about a row
// whose whole subject is something a person started. A second meaning for one
// mark is this product's most-repeated defect; `currentInvestigations` sends
// no arrival key at all.

/**
 * **Hoisted so the prop identity is stable**, and `figure: "status"` is the
 * decision rather than a default — see `RankedListBar`, where the 92 px of dead
 * track an inherited anatomy costs is measured, and where each of the three
 * members is argued.
 */
const STATUS_AND_NO_BAR: RankedListBar = { kind: "none", figure: "status" };

/**
 * **The list's accessible name.**
 *
 * The region's own name, verbatim — which is not a second home for it but the
 * same words reaching a listener through the one attribute `RankedList`'s
 * `name` prop writes. The alternative, `aria-labelledby` pointed at the
 * region's heading, is `Panel`'s own id and is not this component's to reach
 * for; the string form is what that prop's docblock prescribes where there is
 * no visible list heading to point at.
 */
const LIST_NAME = "Current investigations";

export interface CurrentInvestigationsProps {
  /** The rows, the two sentences and the failure, from `currentInvestigations`. */
  readonly view: CurrentInvestigationsView;

  /**
   * Ask for the list again. `useInvestigationsList().retry`, at every call
   * site.
   *
   * **Required rather than optional** (Task 7.6.2), which is
   * `MarketTopology.onRetry`'s own precedent and is the stronger contract by
   * one failure mode: an optional handler a caller forgets to pass takes the
   * `Try again` control off a failed region *silently*, and an absent control
   * is exactly what this product uses to say **trying again will not help**. A
   * caller with no retry to offer has a decision to make, not a prop to omit.
   *
   * It is called only from the failure state and only when that state is
   * `retryable`; see {@link CurrentInvestigationsFailed}.
   */
  readonly onRetry: () => void;
}

export const CurrentInvestigations = memo(function CurrentInvestigations({
  view,
  onRetry,
}: CurrentInvestigationsProps) {
  /*
   * **The failure is a whole treatment rather than a sentence over the rows**,
   * which is the one thing this state does not share with *the process holds
   * none*. That sentence is laid over held rows because the rows are the
   * honest picture and there is simply nothing in them; this one replaces
   * them, because five empty rows under *we could not read the list* is a
   * claim that the list is empty sitting beside a claim that it is unknown.
   */
  if (view.failure !== undefined) {
    return (
      <CurrentInvestigationsFailed failure={view.failure} onRetry={onRetry} />
    );
  }

  return <InvestigationRows view={view} />;
});

/**
 * **The list and its footer** — every state but the failure, and the geometry
 * all four of them share.
 *
 * Internal, and it exists so the room this region holds has exactly one
 * home: the reservation and the failure treatment each render it behind their
 * own `visibility: hidden` box, so *five rows and a one-line claim* is
 * measured from the real component in every state rather than restated as a
 * `min-height` that is wrong the first time either number changes — and wrong
 * *silently*, because nothing below `pnpm e2e` computes a layout.
 */
const InvestigationRows = memo(function InvestigationRows({
  view,
}: {
  readonly view: CurrentInvestigationsView;
}) {
  return (
    <>
      {/*
       * **The sentence is laid OVER the held rows rather than above them** —
       * `Movers`' `EmptySide` and `Unusual`'s `.body`, for their measured
       * reason. The list keeps its five rows in every state because
       * `withHeldInvestigationRows` pads it, so the room is the row pitch
       * times five and the pitch has exactly one home, in `.row`. A sentence
       * placed above the `<ol>` would add a line to this region's content, and
       * at 768 and 390 the grid row is content-sized, so the whole lower page
       * would step the first time a reader started an investigation.
       *
       * The wrapper is unconditional, because a `position: relative` that
       * comes and goes is a containing block that comes and goes.
       */}
      <div className={cx(styles.body)}>
        <RankedList
          rows={withHeldInvestigationRows(view.rows)}
          bar={STATUS_AND_NO_BAR}
          name={LIST_NAME}
          quietGroup="impossible"
        />
        {/*
         * **The sentence is the VIEW's, not a derivation from `rows.length`**
         * — which is why the reservation can render this component and say
         * nothing at all. `undefined` draws no element.
         */}
        {view.nothing === undefined ? undefined : (
          <p className={cx(styles.empty)}>{view.nothing}</p>
        )}
      </div>

      {/*
       * **The denominator's room, held in every state and filled only when
       * the list was cut** (`claimOf`).
       *
       * The room is reserved unconditionally for the reason every other
       * region on this screen reserves its footer: the sentence appears the
       * moment a sixth investigation exists, and at 768 and 390 the grid row
       * is content-sized, so a line arriving would step the whole lower page
       * — in a region whose own rows are deliberately capped to keep it from
       * scrolling at the measured 1440×500 pair.
       */}
      <p className={cx(styles.claim)}>{view.claim}</p>
    </>
  );
});

/**
 * **Three things and no more: the sentence, the control, the reference** —
 * `MarketTopology`'s own `failed` treatment, which is this screen's only other
 * region that reads its own request.
 *
 * **The held geometry sits behind it**, in the reservation's own two-box shape
 * and for that shape's recorded reason: the region is on grid row 3, which is
 * content-sized at 768 and 390, so a failure state shorter or taller than the
 * drawn list would step the whole lower page the moment the service wobbled.
 * The hidden box keeps `visibility: hidden` **and** `aria-hidden` of its own —
 * a single box turned visible again would un-hide its children too, because
 * `visibility` is inherited by anything that never sets it, which was a live
 * defect for ten days on the sector region.
 */
const CurrentInvestigationsFailed = memo(function CurrentInvestigationsFailed({
  failure,
  onRetry,
}: {
  readonly failure: CurrentInvestigationsFailure;
  readonly onRetry: () => void;
}) {
  return (
    <div className={cx(styles.reservedRoom)}>
      <div className={cx(styles.reserved)} aria-hidden="true">
        <InvestigationRows view={RESERVED_CURRENT_INVESTIGATIONS} />
      </div>
      <div className={cx(styles.state)}>
        <p className={cx(styles.sentence)}>{failure.sentence}</p>
        {failure.retryable && (
          <p className={cx(styles.action)}>
            {/*
             * **The subject is in the accessible name**, which is Task
             * 2.14.7's finding and is load-bearing here rather than a
             * flourish: a wholly unreachable backend puts this control on the
             * same screen as `Market topology`'s own `Try again`, and two
             * controls reading *Try again, button* are two different
             * questions a reader cannot tell apart.
             *
             * **Not disabled while a retry is in flight**, for the reason
             * `UniverseTable` records and `MarketTopology` inherited: a
             * disabled button loses focus in every browser, and the hook
             * supersedes its own request anyway. The word changes; the
             * control stays where the reader left it.
             */}
            <Button
              aria-label={`${failure.retrying ? "Trying again…" : "Try again"} — current investigations`}
              variant="secondary"
              icon="refresh"
              onClick={onRetry}
            >
              {failure.retrying ? "Trying again…" : "Try again"}
            </Button>
          </p>
        )}
        {failure.requestId !== null && (
          /*
           * The whole correlation id and never a prefix — `api-client.ts`
           * owns that rule — labelled, and only ever beside a failure the
           * reader is already being told about. `null` whenever nothing
           * arrived to carry one, which is every `unreachable` case.
           */
          <p className={cx(styles.reference)}>
            Reference{" "}
            <span className={cx(styles.command)}>{failure.requestId}</span>
          </p>
        )}
      </div>
    </div>
  );
});

/**
 * **The paint before anything has settled: the region's geometry, held and
 * invisible** — `UnusualReservation`'s shape, one region across, and a fifth
 * copy of it rather than a fifth idea.
 *
 * It is the real component from {@link RESERVED_CURRENT_INVESTIGATIONS} rather
 * than a measured box, for that component's recorded reason: the height it
 * holds is five rows and a one-line claim, and **both of those numbers already
 * exist exactly once**. A `min-height` here would be a second home for them,
 * wrong the first time either changes and wrong *silently*, because nothing
 * below `pnpm e2e` computes a layout.
 *
 * **Two boxes rather than one, and the nesting is the decision.** The held
 * geometry keeps `visibility: hidden` and `aria-hidden` of its own, in every
 * state; the sentence is a **sibling** in the room that box is holding. The
 * one-box version — `visibility: visible` back on the same element once the
 * floor elapses — **un-hides the geometry with it**, because `visibility` is
 * inherited by children that never set it. It was a live defect for ten days on
 * the sector region and it leaked internal slugs into the accessibility tree.
 */
export const CurrentInvestigationsReservation = memo(
  function CurrentInvestigationsReservation() {
    // **The floor is the proxy strip's own and not a sixth one.** The
    // reservation is right for the case it was written against — a list request
    // answered in a few hundred milliseconds, so the hold is a flash nobody
    // sees. It is wrong for the case a reader actually meets: an unreachable
    // backend, a half-rolled deploy, a proxy holding the request open.
    const waited = useWaited(true);

    return (
      <div className={cx(styles.reservedRoom)}>
        <div className={cx(styles.reserved)} aria-hidden="true">
          {/*
           * **`InvestigationRows` rather than `CurrentInvestigations`** since
           * Task 7.6.2, and the difference is a prop: the outer component now
           * requires an `onRetry` it would never call from this view, and a
           * no-op handed in here to satisfy a type is exactly the shape that
           * prop was made required to prevent. The height still comes from the
           * real component rather than a measured box, which is this
           * reservation's own argument unchanged.
           */}
          <InvestigationRows view={RESERVED_CURRENT_INVESTIGATIONS} />
        </div>
        {/*
         * **The same noun the view uses, from the same home** —
         * `NO_INVESTIGATIONS`, imported rather than re-spelled. The two states
         * differ (*nothing has settled* against *the process holds none*) and
         * the sentence does not, because from the reader's side there is
         * nothing to show either way — and this is the one state where the
         * region cannot tell them apart, because it has no answer to read.
         */}
        {waited ? (
          <p className={cx(styles.nothingArrived)}>{NO_INVESTIGATIONS}</p>
        ) : undefined}
      </div>
    );
  },
);
