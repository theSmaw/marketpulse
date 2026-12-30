import { memo } from "react";

import { cx } from "../../cx.js";
import {
  RESERVED_ANOMALY_HISTORY,
  anomalyHistory,
  type AnomalyHistory as AnomalyHistoryView,
  type AnomalyHistorySlot,
} from "../../market/index.js";
import type { AnomalyHistoryView as AnomalyHistoryRequestView } from "../../use-anomaly-history.js";
import { DirectionGlyph } from "../PriceChange/PriceChange.js";
import { useWaited } from "../MarketProxyStrip/use-waited.js";
import styles from "./AnomalyHistory.module.css";

// `Anomaly history` — one security's own score, session by session (Task
// 8.7.2). **The region that fills the security page's last placeholder.**
//
// ## Four bands, each reserving its own room, and the FIRST one is not ours
//
// `RelativePerformance`'s discipline one region up, and for its reason: this
// region sits at the foot of a column of three, so a region that grows when an
// answer arrives moves the lower page under a reader. Every band reserves its
// room band by band and **never with a `min-height` on the region** — which
// would be one figure standing in for four independent reservations, and the
// first band to change would make it a lie.
//
// Band 1 (the population and reach sentences) and band 4 (the footer) are
// **Task 8.7.3's**. Their room is reserved here and their content is
// deliberately absent; see the elements' own comments.
//
// ## No chip, no amber, no claim against today
//
// Gate 1 decisions 6 and 7. The band is a **plain lowercase word** per row:
// `AnomalyBadge`'s `min-width: 6rem` is 23% of this region's 419 px content
// box, four rows deep, which is `/`'s measured `Unusual activity` mistake at a
// worse ratio. The hue redundancy that chip exists for is carried three times
// over without it — the word, the column's height, and its position against the
// printed floor rule. **Nothing in this region's stylesheet reads
// `--anomaly-*` or `--palette-amber`**, which `amber-appears-once-in-the-rail`
// refuses by name: tinting a column, a rule or a score from that ramp is the
// defect the next author writes in good faith.
//
// And nothing here is measured against **today**: today's score rides the live
// socket at an intraday instant and every stored row is keyed on a session's
// close, so comparing them is ADR 0045's *what is each figure a figure of*
// answered wrongly. *Against today* is served by adjacency on one screen.
//
// ## Nothing here is activatable, and that is structural
//
// This product has no per-session route, so there are no destinations in this
// region at all — which is why a held row is not an anchor rendered invisible.
// `visibility: hidden` and `aria-hidden` do nothing whatever to an `href`, and
// Epic 4 needed **two** sites to fix that; here there is no `href` to disable.
//
// ## It takes no prop that changes at feed cadence
//
// `symbol` and its own request state, memoised like `RelativePerformance`.
// This route is measured at 2 renders per applied batch; a prop off `liveFeed`
// would make this region a third.

export interface AnomalyHistoryProps {
  /**
   * The security this page is about — **the one the address bar names**, which
   * is what a drawn record is checked against.
   */
  readonly symbol: string;

  /**
   * What the history request currently knows.
   *
   * A view rather than a hook call, for this product's standing rule: a
   * component that fetches is a component the workshop cannot render, and every
   * state below is reviewable in Storybook with no backend running.
   */
  readonly view: AnomalyHistoryRequestView;
}

export const AnomalyHistory = memo(function AnomalyHistory({
  symbol,
  view,
}: AnomalyHistoryProps) {
  // **A record is refused unless the answer is about the security on screen.**
  // This route re-renders rather than re-mounts between two securities, so for
  // one frame the resolved answer is the previous symbol's — and a record drawn
  // under the wrong name is the one defect on this surface a reader could not
  // detect. The hook deliberately does not blank itself for this; the
  // comparison is here, where the address is known.
  if (view.state !== "scored" || view.symbol !== symbol) {
    return <HeldRoom />;
  }

  return (
    <Drawn view={anomalyHistory(view.sessions, view.policy.elevatedFloor)} />
  );
});

/**
 * **The region with nothing to draw: its own geometry, held and invisible, with
 * one sentence over it.**
 *
 * `RelativePerformance`'s two-box arrangement, and the second box is not a
 * tidiness preference: a one-box version — `visibility: hidden` with a
 * `visible` override on the same element — un-hides every reserved row along
 * with the sentence, because `visibility` is inherited. That was live for ten
 * days one region over.
 *
 * `useWaited` is that region's own floor rather than a second one: the ordinary
 * load never reaches it, and a region still empty after two seconds says so
 * instead of holding a titled empty box indefinitely.
 *
 * **The sentence is deliberately one sentence for every absence here, and the
 * four are told apart in band 1 — Task 8.7.3's.** Three distinct absences get
 * three distinct sentences (AC 6) and a fourth covers the fifteen landmarks;
 * writing one of them now would be writing the other three's copy by omission.
 * **None of them may contain the word `history`** — Gate 1's binding mitigation
 * on keeping this region's name, because `history` already carries three
 * reader-facing senses on this same screen.
 */
function HeldRoom() {
  const waited = useWaited(true);

  return (
    <div className={cx(styles.room)}>
      <div className={cx(styles.reserved)} aria-hidden="true">
        <Drawn view={RESERVED_ANOMALY_HISTORY} />
      </div>
      {waited ? (
        <p className={cx(styles.nothingArrived)}>No scored sessions to show.</p>
      ) : undefined}
    </div>
  );
}

/**
 * **One figure, one home.** The floor is read off `view.elevatedFloor` rather
 * than taken as a second prop beside it: both call sites were passing the same
 * number twice, and two homes for one figure is one home too many whichever of
 * them a future author updates.
 */
function Drawn({ view }: { readonly view: AnomalyHistoryView }) {
  const floor = view.elevatedFloor;

  return (
    <div className={cx(styles.region)}>
      {/*
       * **Band 1 — the population and reach sentences, and they are Task
       * 8.7.3's.** The room is reserved here, at the two lines AC 2's four
       * clauses will need, and it is deliberately empty: writing one of the
       * four absences' copy now would be writing the other three's by
       * omission. `aria-hidden` because there is nothing in it to announce.
       */}
      <div className={cx(styles.population)} aria-hidden="true" />

      {/*
       * **Band 2 — the record strip, and it is `aria-hidden`.** Sixty columns
       * is noise to a listener, and every quantity in it is printed in the
       * rows below or stated by bands 1 and 4. `RankedList` and
       * `RelativePerformance` hide their own plots on the same reading.
       */}
      <div className={cx(styles.plot)} aria-hidden="true">
        {/*
         * The gutter — `100 / 32 / 0`, the printed scale. **A length is a
         * claim about a quantity**, which is the argument the sector bars'
         * ladder was built on; the floor's own figure is the PRODUCER's,
         * off the pass row, because a stored score is a cache of a policy.
         */}
        <div className={cx(styles.gutter)}>
          <div className={cx(styles.gutterField)}>
            <span className={cx(styles.gutterTick)} style={{ bottom: "100%" }}>
              100
            </span>
            <span
              className={cx(styles.gutterTick)}
              style={{ bottom: `${String(floor)}%` }}
            >
              {floor}
            </span>
            <span className={cx(styles.gutterTick)} style={{ bottom: "0%" }}>
              0
            </span>
          </div>
        </div>

        <div className={cx(styles.record)}>
          <div className={cx(styles.strip)}>
            {/*
             * **One hairline rule, not three.** The `high` and `extreme`
             * floors are 10 score points apart, which over a 40 px strip is
             * 4.0 px — two rules with columns behind them make a column
             * ending between them ambiguous at every height this region can
             * afford. The precise band is in the row's own word.
             */}
            <div className={cx(styles.field)}>
              <span
                className={cx(styles.rule)}
                style={{ bottom: `${String(floor)}%` }}
              />
            </div>
            <div className={cx(styles.slots)}>
              {view.slots.map((slot) => (
                <Slot key={slot.key} slot={slot} />
              ))}
            </div>
          </div>

          {/*
           * The ladder — both ends name their own session's date. **Never
           * `today`**: the rightmost column is the newest completed scored
           * session, which on a deployment is last night and on this
           * developer's store is months back, and Gate 1 decision 6 refuses
           * a claim against today.
           */}
          <div className={cx(styles.ladder)}>
            <span
              className={cx(styles.ladderTick)}
              style={{ left: `${String(view.recordBeginsAt)}%` }}
            >
              {view.oldest ?? NBSP}
            </span>
            <span className={cx(styles.ladderTick, styles.ladderEnd)}>
              {view.newest ?? NBSP}
            </span>
          </div>
        </div>
      </div>

      {/*
       * **Band 3 — the four named sessions.**
       *
       * A `<ul>` and deliberately **not an `<ol>`**: a listener hearing "item
       * 1 of 4" beside a page that elsewhere ranks by score would read it as a
       * rank, and this list is newest first. `Unusual activity` already owns
       * ranked-by-score, and a second ranked surface keyed on the same figure
       * is one idiom with two homes.
       *
       * **Exactly four rows in every state**, short lists padded with held
       * ones — `Movers`' own measurement, where 5 → 2 shrank a region by 81 px
       * and stepped the whole lower page.
       */}
      <ul className={cx(styles.rows)}>
        {view.rows.map((row) => (
          <li
            key={row.key}
            className={cx(styles.row, row.held ? styles.held : undefined)}
            aria-hidden={row.held ? true : undefined}
          >
            <span className={cx(styles.glyph)}>
              {row.direction === undefined ? (
                NBSP
              ) : (
                <DirectionGlyph direction={row.direction} />
              )}
            </span>
            <span className={cx(styles.date)}>{row.date ?? NBSP}</span>
            <span className={cx(styles.factor)}>{row.factor ?? NBSP}</span>
            {/*
             * **The score is untinted.** `AbnormalMove`'s own argument: the
             * ramp measures under 2.2:1 as `color:` on both page grounds, and
             * a figure tinted to match a band word beside it is the risk-meter
             * reading this product refuses.
             */}
            <span className={cx(styles.score)}>{row.score ?? NBSP}</span>
            <span className={cx(styles.band)}>{row.band ?? NBSP}</span>
          </li>
        ))}
      </ul>

      {/*
       * **Band 4 — the footer, three lines reserved, and it is Task 8.7.3's.**
       * Three rather than two because AC 2's reach clause, the floor date and
       * the maximum are three claims and the longest of them wraps at 390.
       */}
      <p className={cx(styles.footer)} aria-hidden="true" />
    </div>
  );
}

/**
 * One slot of the strip — **four states, each ≤2 px of ink.**
 *
 * The kind decides the element rather than the height deciding it, which is
 * what keeps *a scored zero* and *the pass ran and did not score this one*
 * structurally different drawings rather than two values of one. A `0` score
 * draws a 1 px bar **at** the baseline because *unchanged is a figure and must
 * be drawn*; a session with no score draws a 2 px descender **below** it, in
 * the disabled ink, in room reserved for exactly that; and a slot before the
 * record begins draws nothing at all.
 */
function Slot({ slot }: { readonly slot: AnomalyHistorySlot }) {
  return (
    <span className={cx(styles.slot)}>
      {slot.kind === "bar" || slot.kind === "zero" ? (
        <span className={cx(styles.above)}>
          <span
            className={cx(
              styles.bar,
              slot.kind === "zero" ? styles.zero : undefined,
            )}
            style={
              slot.kind === "zero"
                ? undefined
                : { height: `${String(slot.height)}%` }
            }
          />
        </span>
      ) : undefined}
      {slot.kind === "unscored" ? (
        <span className={cx(styles.descender)} />
      ) : undefined}
      {slot.named ? <span className={cx(styles.tick)} /> : undefined}
    </span>
  );
}

/** Room and nothing else, where a figure would be. */
const NBSP = " ";
