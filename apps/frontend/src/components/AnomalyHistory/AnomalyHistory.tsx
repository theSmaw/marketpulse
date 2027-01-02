import { memo } from "react";

import type { Security } from "@marketpulse/shared";

import { cx } from "../../cx.js";
import {
  NOTHING_SCORED_YET,
  NO_SCORED_SESSIONS,
  RESERVED_ANOMALY_HISTORY,
  anomalyHistory,
  landmarkNotScored,
  scoredSessions,
  scoredSessionsBound,
  type AnomalyHistory as AnomalyHistoryView,
  type AnomalyHistorySlot,
  type ScoredSessionsAccount,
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
   * **The resolved universe row, for the landmark sentence alone** (Task
   * 8.7.3) — `RelativePerformance`'s own `security={found}` prop, one region
   * up, read from the answer this route already holds rather than a second
   * request.
   *
   * The fifteen landmarks have no stored composite at all and never will
   * (`0017` §7), so they get their own sentence rather than reading as forty
   * refusals — and whether a security is one is `excessMoveReference`'s answer
   * about `Security.kind`, never a hard-coded ticker list. `undefined` before
   * the universe answer has arrived, in which case nothing is claimed.
   *
   * **`?: Security | undefined` rather than either half of it.**
   * `exactOptionalPropertyTypes` makes *absent* and *present as `undefined`*
   * different types, and this prop has to be both: the route passes
   * `found`, which is `Security | undefined`, and every story and test that
   * does not care about the landmark arm omits it entirely.
   */
  readonly security?: Security | undefined;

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
  security,
  view,
}: AnomalyHistoryProps) {
  // **A record is refused unless the answer is about the security on screen.**
  // This route re-renders rather than re-mounts between two securities, so for
  // one frame the resolved answer is the previous symbol's — and a record drawn
  // under the wrong name is the one defect on this surface a reader could not
  // detect. The hook deliberately does not blank itself for this; the
  // comparison is here, where the address is known.
  if (view.state !== "scored" || view.symbol !== symbol) {
    return <Empty state={view.state} />;
  }

  return (
    <Drawn
      view={anomalyHistory(view.sessions, view.policy.elevatedFloor)}
      account={scoredSessions(
        symbol,
        view.sessions,
        view.sessionCap,
        landmarkNotScored(security),
        view.policy,
      )}
    />
  );
});

/**
 * **What the named list is a selection of**, for `Region`'s `meta` slot —
 * `UnusualMeta`'s own shape, because the Product Owner asked for this to match
 * the sibling rather than merely resemble it.
 *
 * A reader was told `17 sessions` and shown four rows with nothing saying
 * which four. `Movers` draws `Top 5 each way` and `Unusual activity` draws
 * `Top 10`, both through `Panel`'s `meta`; this draws `Newest 4` through the
 * same prop, and the words are built in `scored-sessions.ts` with the rest of
 * this region's prose.
 *
 * It is a **separate export taken by the route** rather than something
 * `AnomalyHistory` renders, for the reason the siblings are: the head and the
 * body are two of `Panel`'s slots, and only the route holds both. The symbol
 * is compared here for the same reason it is compared there — a bound drawn
 * over the previous security's record is a claim about the wrong one.
 */
export const AnomalyHistoryMeta = memo(function AnomalyHistoryMeta({
  symbol,
  view,
}: AnomalyHistoryProps) {
  if (view.state !== "scored" || view.symbol !== symbol) return undefined;

  const bound = scoredSessionsBound(
    view.sessions.filter((session) => session.score !== undefined).length,
  );

  if (bound === undefined) return undefined;

  return (
    <span className={cx(styles.headSlot)}>
      <span className={cx(styles.bound)}>{bound}</span>
    </span>
  );
});

/**
 * **Which sentence stands over the held geometry** — and the `switch` is here
 * rather than in the module because the union is this application's, not the
 * market module's.
 *
 * `never-scored` is the first of AC 6's three distinct absences and the one
 * every gated machine is permanently in: *no pass has ever run against this
 * store*, which is a fact about **us** and which tonight's pass would change.
 *
 * The other three — `loading` past `useWaited`'s two-second floor, `untracked`,
 * and `failed` — are facts about the **request** rather than about the record,
 * and they keep Task 8.7.2's one sentence between them. That is a stated
 * narrowing rather than an oversight: AC 6 asks for three absences and names
 * them, and three more sentences nobody asked for would be three more strings
 * in a region whose naming mitigation is that it says as little as possible.
 *
 * A record about a **different security** reaches this with `view.state ===
 * "scored"`, which is the one case the parameter cannot express — it draws the
 * shared sentence, which is correct: this page knows nothing about this symbol
 * yet.
 */
function heldSentence(state: AnomalyHistoryRequestView["state"]): string {
  return state === "never-scored" ? NOTHING_SCORED_YET : NO_SCORED_SESSIONS;
}

/**
 * **The region with nothing to draw — and it draws the INSTRUMENT, not a blank
 * box** (the Product Owner's call, 2026-12-30, against what Task 8.7.2 shipped
 * and what this task first left alone).
 *
 * The scale renders for real: the printed `100` and the floor, the floor rule,
 * the strip's own frame. What does not render is the **record** — every slot is
 * `absent` and draws nothing, both ladder ends are blank, every row is held.
 * So a reader meets a correctly labelled, empty scale, which can be read
 * exactly one way: **the instrument is here and there is nothing in it yet.**
 *
 * ## Why the blank box had to go
 *
 * `RelativePerformance`'s treatment one region up — the whole geometry hidden
 * behind `visibility: hidden`, one sentence centred over it — reads as *a
 * region nobody has finished*, which is Task 4.7.11's routed finding and is
 * still live on this route. This is the state **CI is permanently in** and the
 * one every reviewer of this story meets, so it is the single most-seen
 * drawing in the region and the one least able to afford reading as unbuilt.
 *
 * ## It is a visibility rule and not new drawing, which is what keeps 268 px
 *
 * Nothing moves: the slots, the ladder and the four held rows occupy exactly
 * the room they occupied while hidden, because `visibility` never affected
 * layout. The one structural change is that the sentence is now positioned
 * against the **named-rows box** rather than the whole region — it would
 * otherwise print across the scale it is standing beside.
 *
 * ## `visibility` is inherited, and that trap is now unreachable rather than
 * ## avoided
 *
 * The two-box arrangement existed because a `visible` override on a hidden
 * ancestor un-hides every descendant with it — live for ten days one region
 * over. There is no hidden ancestor here any more: the held rows carry their
 * own `.held`, which is where that rule belongs.
 *
 * `useWaited` is `RelativePerformance`'s own floor rather than a second one:
 * the ordinary load never reaches it, and a region still empty after two
 * seconds says so instead of holding a titled empty box indefinitely. Before
 * it elapses the scale is drawn and silent, which is honest — we are still
 * asking.
 */
function Empty({
  state,
}: {
  readonly state: AnomalyHistoryRequestView["state"];
}) {
  const waited = useWaited(true);

  return (
    <Drawn
      view={RESERVED_ANOMALY_HISTORY}
      {...(waited ? { absence: heldSentence(state) } : {})}
    />
  );
}

/**
 * **One figure, one home.** The floor is read off `view.elevatedFloor` rather
 * than taken as a second prop beside it: both call sites were passing the same
 * number twice, and two homes for one figure is one home too many whichever of
 * them a future author updates.
 */
function Drawn({
  view,
  account,
  absence,
}: {
  readonly view: AnomalyHistoryView;
  /**
   * **Absent in the empty arm, where there is nothing to state** — the
   * reservation renders the same geometry with no sentences in it, so the
   * region is one height whether or not a record arrived.
   */
  readonly account?: ScoredSessionsAccount;
  /**
   * **The one sentence standing in the named-rows box**, where there is no
   * record at all — and it stands THERE rather than over the whole region
   * because the scale beside it is now drawn for real and a centred sentence
   * would print across it.
   */
  readonly absence?: string;
}) {
  const floor = view.elevatedFloor;

  return (
    <div className={cx(styles.region)}>
      {/*
       * **Band 1 — the depth, this security's own count, and the reach** (Task
       * 8.7.3, AC 2). Two micro lines of reserved room, filled rather than
       * grown: the clauses are built in `scored-sessions.ts` and the
       * reservation above them is 8.7.2's, so filling this band stepped the
       * lower page by nothing.
       *
       * It is **not** `aria-hidden` any more. It was, while it was empty —
       * there was nothing to announce — and it is the region's own denominator,
       * which is the one thing a listener needs most here: the strip is sixty
       * columns of hidden ink and the rows name four sessions of up to sixty,
       * so without this a listener is handed four rows and no idea what they
       * are four of.
       */}
      <p className={cx(styles.population)}>{account?.holds ?? NBSP}</p>

      {/*
       * **Band 2 — the record strip, and it is `aria-hidden`.** Sixty columns
       * is noise to a listener, and every quantity in it is printed in the
       * rows below or stated by bands 1 and 4. `RankedList` and
       * `RelativePerformance` hide their own plots on the same reading.
       */}
      <div className={cx(styles.plot)} aria-hidden="true">
        {/*
         * The gutter — **`100` and the floor, and no `0`**. A length is a
         * claim about a quantity, which is the argument the sector bars'
         * ladder was built on; the floor's own figure is the PRODUCER's, off
         * the pass row, because a stored score is a cache of a policy.
         *
         * **The `0` was dropped on 2026-12-30, and it is arithmetic rather
         * than taste.** Three 16 px line boxes cannot be placed on a 40 px
         * band at their own values without two of them meeting: measured in
         * Chromium, `100` occupied `[132, 148]`, the floor `[159, 175]` and
         * `0` `[172, 188]` — **3 px of overlap**, with the two glyph centres
         * 13 px apart at 11 px type, which is ~2 px of white and reads as one
         * stacked blob. Drawing the empty instrument made that the most
         * visible thing in the state CI is permanently in.
         *
         * **Why the `0` rather than a nudge.** The floor is the producer's
         * own figure, so its label sits `0.4 × floor` px above the baseline —
         * 12.8 px today, and any offset tuned to that is tuned to **data**: a
         * pass with an `elevated` floor of 20 would put the two labels 8 px
         * apart and a nudge sized for 32 would collide again. Dropping the
         * label removes the class of defect rather than this instance of it.
         *
         * **And it is the honest one to drop.** This region draws no baseline
         * rule, so `0` labelled no ink at all, while `100` states the scale a
         * column's height is read against and the floor labels the one rule
         * that is drawn. A reader meets the ceiling and the reference line;
         * the bottom of a column strip being zero is what a bottom is.
         * `anomaly-history.ts`' own `zero` slot — a 1 px bar AT the baseline
         * — is unaffected: it is a mark, and its figure is printed in the
         * row below it.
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
      <div className={cx(styles.list)}>
        {/*
         * **The list leaves the accessibility tree wherever no row in it is
         * reachable**, which on a landmark security is every row. Its four
         * held rows are already `aria-hidden` — they are spacing rather than
         * content — but the `<ul>` itself still announced, so a listener met
         * `list, 0 items`: a structure promising content, immediately after
         * a sentence saying there is none. Found by Task 8.7.5's aria
         * snapshot and repaired here rather than there, because a repair made
         * mid-measurement invalidates the measurement.
         *
         * **Two alternatives were rejected.** Not rendering the `<ul>` at all
         * collapses the region — the held rows' room IS part of the 268 px,
         * four `<li>` plus three gaps — at the foot of a column of three,
         * which is `Movers`' 81 px again; buying it back with a reserving
         * `<div>` would be a second geometry to keep in step with the first.
         * And un-hiding the held rows with something honest in them replaces
         * one empty structure with FOUR empty items: more for a listener to
         * walk, no more informative, and it reverses a decision that is right
         * on its own terms, since spacing does not belong in the tree.
         *
         * **The condition reads the rows, deliberately not `view.nothing`.**
         * That boolean is true in every state this covers and would work
         * today, but it is the same fact with a second home, settable
         * independently of the rows it describes. *Some row is not held* is
         * the clause a re-implementer cannot avoid writing.
         *
         * `aria-hidden` changes no layout, no paint and no hit-testing, which
         * is why this is an attribute rather than a restructuring — and why
         * the 268 px survived it unchanged across 78 re-measured readings.
         */}
        <ul
          className={cx(styles.rows)}
          aria-hidden={view.rows.some((row) => !row.held) ? undefined : true}
        >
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
               * ramp measures under 2.2:1 as `color:` on both page grounds,
               * and a figure tinted to match a band word beside it is the
               * risk-meter reading this product refuses.
               */}
              <span className={cx(styles.score)}>{row.score ?? NBSP}</span>
              <span className={cx(styles.band)}>{row.band ?? NBSP}</span>
            </li>
          ))}
        </ul>

        {/*
         * **The empty state's one sentence, in the room the four rows hold.**
         * It is a sibling of the `<ul>` rather than a child, because a `<p>`
         * inside a `<ul>` is not markup this product writes — and it is
         * positioned against this box rather than against the whole region,
         * which is what lets the scale above it draw for real.
         */}
        {absence === undefined ? undefined : (
          <p className={cx(styles.nothingArrived)}>{absence}</p>
        )}
      </div>

      {/*
       * **Band 4 — what the record does not hold** (Task 8.7.3). Three lines
       * reserved by 8.7.2 and filled here: the landmark's own reason where
       * there is one, the floor date, and the maximum every scored session
       * shares.
       *
       * **The floor date is the most consequential string in this region**,
       * because the strip's left-hand ladder label is withheld while the
       * record begins past the midpoint of the frame — which is every store
       * that exists — so this is the only place a reader learns where the
       * record begins at all.
       *
       * One `<p>` with the sentences joined rather than three elements: three
       * blocks would each take a line whether or not they had content, and the
       * maximum clause is absent wherever nothing is scored.
       */}
      <p className={cx(styles.footer)}>
        {account === undefined || account.withheld.length === 0
          ? NBSP
          : account.withheld.join(" ")}
      </p>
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
