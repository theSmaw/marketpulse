import {
  SECTORS,
  SECTOR_LABELS,
  basisOf,
  sectorOfEtf,
  moveRankingKey,
  type Bar,
  type SectorLadderStep,
  type WireMarketOverview,
  type WireOverviewFigure,
} from "@marketpulse/shared";

import type { LifecycleState } from "../components/LifecycleGlyph/LifecycleGlyph.js";
import { arrivalKey } from "./arrival.js";
import {
  directionOf,
  formatChangePercent,
  type PriceDirection,
} from "./price-format.js";

// What the eleven sector rows read as, from the overview frame alone
// (Task 4.3.5).
//
// ## Nothing here ranks, rounds or scales
//
// Three facts arrive already decided and this module reads them rather than
// reproducing them, because each one has a checkable invariant hanging off it:
//
//   - **The order** is `rankSectorFigures`' in `packages/shared`, computed
//     server-side. The array is mapped in place, and **nothing here compares
//     two figures** — *two figures equal at displayed precision never swap* is a
//     property of that comparator and must stay one.
//
//     {@link rowsInPinnedOrder} added the file's only `sort` on 2026-09-27
//     (Task 4.3.6) and it does not weaken that: it sorts by a **position a
//     reader pinned**, reads no figure and can produce no order the comparator
//     did not already produce — it reproduces an order the comparator produced
//     one frame earlier. A comparison of `move.percent` anywhere in this file
//     would be the defect the sentence above is about.
//   - **Which field a move lives in** is `moveRankingKey`'s. An `observed`
//     figure's move is `changePercent` and a `stored` figure's is
//     `sessionChangePercent` — different bases, deliberately different names —
//     and a renderer reaching for the wrong one finds nothing. This file asks
//     the shared function and never names either field.
//   - **The rung** is `overview.sectorLadderStep`, ratcheted server-side with a
//     session lifetime. A `Math.max` here would be the frame-max normalisation
//     `The ranked list.dc.html` §03 rejected on two grounds.
//
// The one arithmetic this file does is the **rank**, and it is a count rather
// than a comparison: the first keyed figure is 1, and a keyless figure gets no
// number at all. `sector-ranking.ts`'s absent-key rule is what makes that
// sound — every keyless figure already sorts after every keyed one, so a
// running count cannot hand a number to a figure that has no key.
//
// ## Why a rank is absent rather than defaulted
//
// ADR 0029's false impression, expressed as a position. A sector we have heard
// nothing about and hold no close for has not moved 0%: a number would place it
// among the genuinely flat ones and claim exactly the thing that is missing. So
// the rank is `undefined` and the row says what it has instead of a figure.
//
// **The absence words are three rather than one, because three different
// things are missing.** Task 4.3.7 owns the honest states and may reword any of
// them; what this file fixes is that they are produced in one place and are
// told apart by what the store actually holds.
//
// ## It names no feed, no venue and no connection word
//
// `LIVE` / `STALE` / `DISCONNECTED` have one home and it is the status bar
// (Story 3.10), and `one-home-for-the-feed-words` covers this route. What a
// sector row may state is an instant, an age, a basis, a session and a tape;
// what it states today is a **session**, through {@link SectorRow.absent}, in
// the spelling `MarketProxyStrip` already uses for a stored close.

/**
 * **The weighting clause on its own, because a second region states it too.**
 *
 * Exported for `relative-performance.ts` (Task 5.1.3), whose footer covers two
 * benchmark ETFs rather than eleven and therefore needs a different sentence
 * around the same invariant: *a benchmark fund is capitalisation-weighted, so
 * its move is not the average of its members’ moves.* Splitting the constant
 * rather than writing the clause twice is the whole reason this exists —
 * `one-home-for-the-cap-weighting-clause` fails the build on a second copy, and
 * a second copy of exactly this clause is the defect `BarSeriesPanel` shipped
 * for two years.
 */
export const CAP_WEIGHTED_CLAUSE =
  "capitalisation-weighted, not the average of its members";

/**
 * **The region's footer, in two clauses — the benchmark claim and the bar's
 * scale.**
 *
 * ## What the claim says, and the sentence it replaces
 *
 * It states the **weighting**, not the membership, and the difference is a
 * falsification rather than a preference. This region was specified to draw
 * `Each row is the sector's benchmark ETF — S&P 500 constituents only`, and the
 * second clause stopped being true on **2026-09-08**, when the universe was
 * defined **as** the S&P 500: the equity that clause warns about — one with a
 * sector and a benchmark it is not in — **does not exist**. `UNIVERSE.md` §5 has
 * carried the dated amendment ever since, and the claim came within one task of
 * being drawn on the landing page as shipped copy.
 *
 * **A membership claim is not written here even in corrected form.** It would be
 * true and it would be noise: the universe being the index is why the mapping is
 * total by construction, which is a fact about our curation rather than about
 * the figure on the row.
 *
 * What survives, and it is the more interesting claim — **the story's own
 * subtitle**: a sector SPDR is capitalisation-weighted, so **its move is not the
 * average of its members' moves**. Two securities in one sector contribute
 * unequally to the benchmark they are compared against, and a reader who takes
 * the figure as *what the average stock in this sector did* is wrong for that
 * reason and for no other.
 *
 * **It must not imply the eleven sum to the market.** They partition the S&P 500
 * exactly, which is a narrower thing than *the market*, and `Market proxies` two
 * hundred pixels above is what speaks for the broad indices. So the sentence
 * says nothing about coverage at all.
 *
 * ## What it must not restate
 *
 * The change basis, the instant, the feed and the adjustment, all of which the
 * screen's one source note or the chrome already own — and no connection word,
 * which has one home and is guarded by name. One clause, so the region cannot
 * grow a second sentence.
 *
 * ## Why the scale clause is separate
 *
 * ADR 0029: the scale clause renders only when the bar does, and **whether the
 * bar is drawn is a decision the stylesheet takes** (there is none below 37rem,
 * where 25 px each side of zero is a tick). So it is its own string for the
 * stylesheet to hide, rather than a width the arithmetic here has to know about.
 */
export const SECTOR_CLAIM = `Each row is the sector’s benchmark ETF — ${CAP_WEIGHTED_CLAUSE}`;

/** The figure on a row, or the words that stand where one would be. */
export interface SectorRow {
  /**
   * The benchmark ETF's symbol — printed on the row, and the React key.
   *
   * **Keyed by symbol rather than by position**, which is Task 4.3.6's
   * requirement rather than a convention: a row that keeps its identity across
   * a re-order is what lets the travel be measured, and a row keyed by index is
   * a row that is recycled into somebody else's place.
   *
   * It is printed because the owner's whole argument for the ETF row is that it
   * is checkable by eye against a public quote, and it is the only thing on the
   * row that can contradict a **permutation** — eleven correct figures against
   * eleven wrong labels satisfies every arithmetic guard and is invisible in
   * greyscale.
   */
  readonly symbol: string;
  /**
   * The full `SECTOR_LABELS` string, never abbreviated and never derived by
   * transform — `Health Care` and `Healthcare` are the same slug and different
   * words.
   *
   * A symbol the shared inverse does not know is **labelled with itself**
   * rather than with a guess. The producer sends the eleven, so this cannot
   * happen from our own gateway; inventing a name for an unrecognised fund
   * would be the one thing a fixed 144 px label column cannot survive being
   * wrong about.
   *
   * **The movers use of this field decides it the other way, and the two are
   * not in conflict — amended 2026-10-11 by Task 4.7.5.** A sector's label
   * comes from `SECTOR_LABELS`, a checked-in table that is present in the
   * bundle, so *labelled with itself* there is unreachable rather than
   * routine. A mover's comes from `GET /securities`, a request that is
   * genuinely in flight on every cold load and genuinely absent when it fails
   * — and the mover anatomy draws the ticker in the track immediately to the
   * left of this one, so standing the symbol in prints it twice. See
   * `movers.ts`' `NAME_NOT_ARRIVED`.
   */
  readonly label: string;
  /** `1`-based among the figures that have a move, or `undefined`. */
  readonly rank: number | undefined;
  /**
   * The move, the way it will be read — **one object, so the bar's length and
   * the printed figure cannot disagree**.
   *
   * `The ranked list.dc.html` §05's inherited gap is two speakers in one box
   * contradicting each other, and a `percent` held beside a formatted string is
   * exactly that shape. The direction is `directionOf`'s, which decides on the
   * **rounded** figure, so a +0.001% move cannot draw an up arrow beside
   * `0.00%` — nor a bar beside it, since the same value decides both.
   */
  readonly move: SectorMove | undefined;
  /**
   * What the figure column says when {@link SectorRow.move} is absent — words
   * rather than digits, which is what tells it apart from a figure.
   */
  readonly absent: string | undefined;
  /** `arrivalKey`'s, unchanged. A snapshot is not an arrival. */
  readonly arrival: string | undefined;
  /**
   * **What this row's rank was measured against** — the identity of the basis,
   * not a number and never drawn.
   *
   * It exists for one rule, and the rule is `arrivalKey`'s with one word
   * changed: **a row moves only if it had a previous rank under the same
   * basis.** So the first order a browser draws is drawn flat, and the opening
   * bell — where all eleven figures stop being *that session's close-to-close
   * move* and start being *today against yesterday's close* — is a **new list**
   * rather than eleven simultaneous re-orders, which is the one moment the whole
   * list legitimately does change position at once.
   *
   * **Per row rather than per list**, which is the more precise rule and the
   * cheaper one: a single sector crossing from `stored` to `observed` mid-morning
   * arrives at its new place without travelling, while the rows it displaced
   * travel, because their own ranks are comparable either side of that frame. A
   * digest over all eleven would have frozen the whole gesture on that frame.
   *
   * The value pairs the member with the session it measured from, because those
   * are the two things that can change: `moveRankingKey` reads
   * `changePercent` on an `observed` figure and `sessionChangePercent` on a
   * `stored` one, and those are different claims in the same units (see
   * `WireStoredFigure.sessionChangePercent`). A row with no move has no basis
   * and no rank.
   */
  readonly basis: string | undefined;
  /**
   * **The price, already formatted, or absent — and the absence is a fact
   * about the row rather than about the layout** (Task 4.5.5).
   *
   * ## Why it is on this type rather than on a movers-only row
   *
   * `RankedList` is drawn once for two uses and the sector row simply has no
   * price cell: its geometry is four tracks and its subject is a benchmark's
   * move, not a share price. So this is optional for {@link SectorRow.held}'s
   * reason — *the eleven sector rows, which can never carry one, say nothing
   * about it* — and the mover layout is the only anatomy that renders it. A
   * second row interface with six shared members would be the thing
   * `movers.ts`' header already refuses on its own behalf.
   *
   * ## Which field it is read from is the FIGURE'S state, never the section's
   *
   * `price` on an observed figure and `close` on a stored one, through
   * `moveOf`'s own discipline one function along: the state decides which
   * field carries the number, and a renderer that reached for `price` on a
   * stored figure would find nothing. Out of hours **every** mover row is a
   * stored close, which is most of the week.
   *
   * ## And it carries no session, no instant and no noun
   *
   * That is the decision Task 4.5.5 took, and it is a **labelling** decision
   * rather than a plumbing one. Three reasons, in order of weight:
   *
   *   - **The basis is uniform over the whole section by construction.** The
   *     producer takes one `MoveQualifier` for both lists
   *     (`WireMarketMovers`), so *what these ten figures are measured from* is
   *     one claim about the region and not ten claims about rows — and a claim
   *     about the region has one home, which is the region's footer (Task
   *     4.5.6's denominator sentence, whose room is reserved and empty today).
   *   - **The row has nowhere to put it.** The track is 80 px; `2026-10-07
   *     close` measures 82, which is the measurement `.quiet .figure` was
   *     widened for after an honest sentence ellipsised into `2026-09-25 cl…`.
   *   - **The change beside it already works this way**, and so does the
   *     region two hundred pixels above: `Sector performance` has drawn eleven
   *     session-basis moves with no per-row session since Story 4.3, and the
   *     proxy strip states the closing session once beneath four cells rather
   *     than in each of them.
   *
   * **Reversal trigger**, as a condition: the first frame whose movers rows do
   * **not** share one basis — a mixed section, or a per-row basis on the wire.
   * At that point *what this figure is measured from* stops being statable once
   * per region and the clause has to move onto the row, where the 80 px track
   * cannot hold it and the geometry is owed a re-take.
   *
   * ## THE TRIGGER FIRED AND WAS THEN CLOSED — 2026-10-08, Tasks 4.5.6 and
   * 4.5.8
   *
   * **Read the amendment at the end of this section first: the mixture it
   * describes no longer reaches a browser.** The account is left standing
   * because it is why the repair was taken, and because the *sector* region
   * can still produce a mixed section — its rows are a roster rather than a
   * selection, and nothing filters them through an eligibility pass.
   *
   * The first reason above is **false**, and it was false when it was written.
   * The `MoveQualifier` is uniform; the **rows** are not. On the `session`
   * basis `eligibleMoves` reads a close off the `live` member too — explicitly
   * and deliberately, because the process holds the session's observations for
   * hours after the bell, and a count over `stored` entries alone would be a
   * count over whatever happened to go quiet — and `figureOf` maps a `live`
   * entry to an **`observed`** figure. So an evening frame is a **mixture**:
   * some rows draw `price` (the last trade) and some draw `close` (the
   * session's), their `basis` strings differ (`observed:…` beside
   * `stored:2026-10-07`), and the two were never one claim.
   *
   * What follows is **not** that the clause moves onto the row today. The
   * geometry argument is unchanged, and the sentence Task 4.5.6 wrote does not
   * make the claim that would have been false: it names the **set and the
   * question** — *of the 503 companies we track, 468 had a close-to-close move
   * on 2026-10-07* — which is true of every row on either basis, rather than
   * *every price here is that session's close*, which is not. So the region is
   * honest and the **labelling** of the price cell is still open: a reader out
   * of hours cannot tell which of the two a given row's figure is.
   *
   * It is re-raised rather than closed, with a narrower owner: **the first
   * surface that needs a reader to know which of the two a row's price is.**
   * The repair is a fact about the row and the track is 80 px, so it is a
   * geometry question and not a sentence.
   *
   * ## Amended 2026-10-08 (Task 4.5.8): the MOVERS section is no longer mixed
   *
   * The mixture was the visible half of a defect in the producer rather than a
   * state the product meant to draw: the section's rows were **ranked** on the
   * close-to-close move the eligibility pass measured and **drew** the live
   * price's change against that close, so the drawn order could contradict the
   * drawn figures. `market-overview.ts`' movers encoder now builds a
   * session-basis row from the close the pass read, which makes every row on
   * that basis `stored` — one `basis` string for the section, and every price
   * that session's close.
   *
   * So for `Movers` the question *which of the two is this row's price* has
   * one answer per basis and the basis is stated in the region's footer. The
   * item stays open for **`Sector performance`**, whose eleven rows are a
   * roster and can still arrive as a mixture, with the same owner: the first
   * surface that needs a reader to know which of the two a row's price is.
   */
  readonly price?: string;
  /**
   * **A row that holds its own room and nothing else** — present in the list,
   * absent from the screen and from the accessibility tree (Task 4.5.3).
   *
   * It exists for `Movers`, where each list holds only the rows whose direction
   * matches it: a one-sided day draws one full list and one short one, and at
   * 768 and 390 the grid row is content-sized, so 5 → 2 would shrink the region
   * by 81 px and step the whole lower page. Padding each list to
   * `MOVERS_PER_SIDE` with held rows means **the pitch comes from `.row`
   * itself** and no arithmetic gets a second home — which a `min-height` on the
   * list would have been.
   *
   * **It is a real `<li>` in the `<ol>`, deliberately**, and that is a
   * correctness requirement rather than a convenience: `useSettle` indexes into
   * `element.children`, so a row drawn in the list and missing from the array
   * handed to the FLIP makes every `to` position read off the wrong row.
   *
   * **It is also the one predicate for *is this row a place a reader can go*,
   * since Task 4.6.4 — a held row is handed no destination at all**, rather
   * than an inert one, so *no stop*, *no arrow* and *not `End`'s target* hold
   * by absence instead of by three CSS properties a later edit could change.
   *
   * Optional rather than `boolean | undefined` so that a row which is simply a
   * row says nothing about it. **Amended 2026-10-09 by Task 4.6.5**: the
   * sentence here used to read *so that the eleven sector rows, which can never
   * be held, say nothing about it*, and {@link RESERVED_SECTORS} falsified it —
   * eleven sector rows that are held room and whose `symbol` is a sector slug.
   * The live eleven, from {@link sectorPerformance}, still never are.
   */
  readonly held?: boolean;
  /**
   * **The ordinal cell, for the `unusual` anatomy only** — drawn short, spoken
   * whole, with its direction as a glyph beside it (Task 5.4.3).
   *
   * ## Why it is on this type rather than on a row of its own
   *
   * {@link SectorRow.price}' reason, unchanged and now applied a third time:
   * `RankedList` is drawn once for three uses, and a fourth interface with
   * seven shared members is the thing `movers.ts`' header refuses on its own
   * behalf. The sector and mover anatomies render it nowhere, exactly as this
   * one renders no price and no bar.
   *
   * ## It is NOT {@link SectorRow.move}, and the difference is a tint
   *
   * A `move` is a signed percentage against a close, drawn by `PriceChange`,
   * tinted — the quantity `Movers` ranks. This is an **ordinal**: a position
   * in one security's own 60-session history, with no `%`, no sign and no
   * direction of its own, because the percentile ranks `Math.abs(percent)`.
   * Putting it in `move` would have been one line and would have tinted it,
   * which is `AbnormalMove.module.css`' own argument — decoration standing
   * where meaning normally is, on a figure that has no direction to encode.
   *
   * The direction is carried **separately and as a glyph** for the reason the
   * ordinal is untinted: without it a −9% crash and a +9% spike draw the
   * identical row, and colour is never the sole encoding of anything, so the
   * glyph and not the hue is what says which.
   */
  readonly reading?: RankedReading | undefined;
  /**
   * **This row's identity in its own list, where the ticker is not one** (Task
   * 7.6.1).
   *
   * ## Why it exists at all
   *
   * `RankedList` keyed three things on {@link SectorRow.symbol} — the React
   * key, the FLIP's previous position, and the roving `tabIndex` — and for
   * sectors, movers and unusual activity that is exactly right: a ranking of
   * securities holds each one at most once, so the symbol *is* the row.
   *
   * `/`'s `Current investigations` region breaks that, by design rather than by
   * accident: **two investigations of one security both show**, keyed on the
   * investigation's own id and never deduplicated by ticker (Story 7.6's own
   * Gate 1 — the common Story-7.5 case is a cancelled run immediately followed
   * by a retry). Keyed on the symbol, those two rows would share a React key,
   * share a roving stop and have the FLIP read one's previous position off the
   * other.
   *
   * ## Optional, so the three existing uses say nothing about it
   *
   * {@link SectorRow.held}'s rule: absent means *the symbol is the identity*,
   * which is what every ranking of securities means. The list reads
   * `rowKey ?? symbol`, so the three symbol-keyed call sites are unchanged in
   * behaviour and in markup.
   *
   * It is **never drawn and never spoken** — the link's accessible name is the
   * bare ticker, which is what `data-ticker` still carries for the browser
   * specs that read it. This travels in `data-row-key`, which only the key
   * handler reads.
   */
  readonly rowKey?: string | undefined;
  /**
   * **A lifecycle state and the word for it, for the `investigation` anatomy
   * only** — the row's last track (Task 7.6.1).
   *
   * ## Why it is on this type rather than on a row of its own
   *
   * {@link SectorRow.price}' and {@link SectorRow.reading}' reason, now applied
   * a fourth time: `RankedList` is drawn once for four uses, and a fifth
   * interface with eight shared members is the thing `movers.ts`' header
   * refuses on its own behalf. The other three anatomies render it nowhere,
   * exactly as this one renders no price, no bar and no reading.
   *
   * ## It is NOT a figure, and that is why it is neither `move` nor `reading`
   *
   * A move is a signed percentage and a reading is a 0–100 score; this is a
   * **state**, drawn as a word with a silhouette beside it and no digits
   * anywhere. The word comes from `INVESTIGATION_STATUS_LABEL` — one home for
   * the five spellings, never a synonym composed in a region's own files — and
   * the glyph is `LifecycleGlyph`'s, shared with the checklist so the two
   * granularities cannot diverge.
   */
  readonly status?: RankedStatus | undefined;
}

/**
 * **A lifecycle state as a row draws it** — the silhouette and the word
 * together, because neither is sufficient alone (Task 7.6.1).
 *
 * One object rather than two fields for {@link SectorMove}'s reason: a glyph
 * and a word that can be set independently are two speakers in one cell, and
 * this product's standing rule is that shape and word carry a state **together**
 * — colour never carries it at all.
 */
export interface RankedStatus {
  /**
   * Which silhouette — **`LifecycleGlyph`'s own vocabulary, type-imported**, so
   * a region cannot invent a shape for a state and the five spellings have one
   * home.
   *
   * It is the one import in this module that points at `src/components/`, which
   * is the opposite of this application's usual direction and is a judgement
   * rather than an oversight. Two things make it the lesser evil: the import is
   * **type-only**, so it is erased at build and adds no edge to the bundle; and
   * this interface is already a **presentational** row shape living in this
   * module beside {@link RankedReading} and {@link SectorMove}, so the
   * alternative is a second spelling of the five states — which is the defect
   * this field exists to make impossible.
   */
  readonly glyph: LifecycleState;
  /** `INVESTIGATION_STATUS_LABEL`'s own string, verbatim. */
  readonly word: string;
}

/**
 * **A figure drawn short and spoken whole** (Task 5.4.3) — one fact, two
 * renderings, which is ADR 0029's rule rather than a concession.
 *
 * `>99th percentile` is sixteen glyphs and 143.6 px in the cold-load face, on
 * a row whose content box is **308 px at 1440** — so a row drawing it whole
 * leaves the company name about six characters. The word moves to the list
 * heading, once; the row draws {@link RankedReading.drawn}; and a listener is
 * handed {@link RankedReading.spoken} from a visually-hidden sibling, which is
 * `MoversClaim`'s shipped shape at the grain of a cell.
 *
 * **The pair is built in one place and derived short-from-long**, so the two
 * cannot drift — see `return-percentile.ts`' `percentileOrdinal`.
 */
export interface RankedReading {
  /** What is on the row — `99th`, or `>99th` at the ceiling. */
  readonly drawn: string;
  /** What a listener is handed — `99th percentile`. */
  readonly spoken: string;
  /**
   * Which way the move went, as a tinted glyph beside an untinted figure —
   * **absent where this basis holds no move for the security**.
   *
   * It is on the reading rather than beside it because the two are one cell:
   * a direction with no figure is a glyph standing alone, and a figure with no
   * direction is the identical row for a crash and a spike.
   *
   * ## Why it became optional at Task 5.6.7, which is a real state and not a
   * ## relaxation
   *
   * The figure in this cell is now the composite score, and the move beside it
   * is a **second** fact that can be absent on its own:
   * `session_composite_scores` stores the three factor answers and no signed
   * move, so the session arm reads the move from `session_return_percentiles`
   * beside the score — and a security scored on its excess factor alone has a
   * composite row and no percentile row. `0` of 485 measured, and
   * representable.
   *
   * **The absence may not be defaulted to `"unchanged"`.** That draws the em
   * dash, which is the claim *this security did not move* rather than *we do
   * not hold its move* — `?? 0`'s failure mode wearing a glyph.
   */
  readonly direction?: PriceDirection | undefined;
}

/** A move, formatted, with the direction and the raw percentage together. */
export interface SectorMove {
  /** The signed percentage as the screen shows it — `+1.84%`, `−0.44%`. */
  readonly change: string;
  readonly direction: PriceDirection;
  /**
   * The same number, unformatted, for the bar's length.
   *
   * It is the **bar's** input and never the figure's: the figure is
   * {@link SectorMove.change}, already rounded through
   * `PERCENT_DISPLAY_DECIMALS`. Both come from this one value, which is the
   * whole reason they travel together.
   */
  readonly percent: number;
}

/** Eleven rows and the rung they are drawn against. */
export interface SectorPerformance {
  readonly rows: readonly SectorRow[];
  readonly step: SectorLadderStep;
}

/** Nothing observed and nothing stored — `MarketProxyStrip`'s own words. */
const NONE_STORED = "None stored";

/**
 * A live price with nothing to measure it from.
 *
 * Distinct from {@link NONE_STORED} because something **is** stored — we have
 * just heard from this fund — and the thing that is missing is the basis. The
 * proxy strip's answer to the same state is to draw the price and no change,
 * which this region cannot do: its one column is a move.
 */
const NO_BASIS = "No stored close";

/**
 * Read the overview frame's sector section as rows.
 *
 * `undefined` is **the absence of the section**, which a renderer draws as the
 * region's reserved state rather than as eleven unknowns. Three ways to reach
 * it and they are one state on screen:
 *
 *   - no frame has arrived at all (first paint);
 *   - the frame carries no `sectors` — *this gateway does not send sectors*,
 *     which is a **rollback pinning a previous image** rather than a fault, so
 *     the read side keeps both fields optional on purpose;
 *   - the frame carries sectors and no readable rung. The wire only ever sends
 *     the two together, so this is a frame we cannot draw a bar for — and
 *     choosing a rung here would be inventing the scale the server holds
 *     precisely so that every reader shares one.
 *
 * An empty array is the absence too. `MarketProxyStrip` learned that one the
 * expensive way: *a frame arrived and is about nothing* fell through to the
 * ordinary path and rendered a grid of height 0 that said nothing at all.
 */
export function sectorPerformance(
  overview: WireMarketOverview | undefined,
  observations: ReadonlyMap<string, Bar>,
  fromSnapshot: ReadonlySet<string>,
): SectorPerformance | undefined {
  const figures = overview?.sectors;
  const step = overview?.sectorLadderStep;
  if (figures === undefined || figures.length === 0 || step === undefined) {
    return undefined;
  }

  let ranked = 0;

  return {
    step,
    rows: figures.map((figure) => {
      const move = moveOf(figure);
      if (move !== undefined) ranked += 1;

      return {
        symbol: figure.symbol,
        label: labelOf(figure.symbol),
        rank: move === undefined ? undefined : ranked,
        move,
        absent: move === undefined ? absenceOf(figure) : undefined,
        basis: move === undefined ? undefined : basisOf(figure),
        arrival: arrivalKey(
          observations.get(figure.symbol),
          fromSnapshot.has(figure.symbol),
        ),
      };
    }),
  };
}

/**
 * **Eleven rows of held room, for the paint before the first frame** (Task
 * 4.3.7, `The ranked list.dc.html` §05 state 6).
 *
 * ## Why a reservation exists at all, measured rather than assumed
 *
 * The region draws its reserved panel until an `overview` frame lands, which on
 * a warm page is a few hundred milliseconds. At 1440 and 1024 that costs
 * nothing, because the region's height is the grid's `1fr` share and a reserved
 * panel and a filled one are both 461 px. At **768 and 390 the row is
 * content-sized**: measured 2026-09-27, a reserved region is **103 px** at 768
 * and **121 px** at 390 against **461** and **437** filled — so the landing page
 * stepped **~316 px** on a phone a moment after it painted, taking the two
 * regions below it and the source note with it. `MarketProxyStrip`'s
 * `NoFigures` is the same repair for the same reason one region above, and the
 * 70 px version of it there was invisible at three of the four widths too.
 *
 * ## It names eleven SECTORS and not one ticker
 *
 * The set is known from the universe and does not depend on any observation,
 * which is this region's sharpest difference from a movers list — so unlike the
 * proxy strip's reservation this one can hold the real labels. What it must not
 * hold is a **benchmark**: naming two of the eleven funds here would be a second
 * pairing of a sector with its ETF, and `pnpm invariants` refuses one by name.
 * `symbol` therefore carries the sector's own slug, which is the React key and
 * is never read: the whole subtree is `visibility: hidden` and `aria-hidden`.
 * **Amended 2026-10-09: it WAS read, by `RankedList`, to build an `href` — see
 * the section below. The sentence is left standing because it is why the
 * defect was invisible: `never read` was a claim about the screen and the
 * accessibility tree, and an `href` is in neither.**
 *
 * ## And since Task 4.6.5 every one of them is `held`, because the slug is not
 * a security
 *
 * `RankedList` builds a row's destination with `securityPath(row.symbol)` at
 * render (Task 4.6.4). A slug in that position builds
 * **`/securities/technology` × 11, on every first paint** — eleven live
 * `<a href>`s to eleven addresses that are not securities, in the markup of the
 * state every load passes through. `visibility: hidden` and `aria-hidden` kept
 * them off the screen and out of the accessibility tree and did **nothing** to
 * the hrefs, which is the distinction that made it invisible for a fortnight.
 *
 * The repair is a **producer-side fact rather than a prop**: {@link
 * SectorRow.held} already means *room and nothing else*, and these eleven rows
 * are exactly that — the same sentence `withHeldRows`' pads are built on, and
 * the same reason they are handed no destination. So there is one predicate for
 * *is this row a place a reader can go*, read in one place, and a second region
 * reserving itself this way inherits the refusal instead of re-deriving it.
 *
 * Nothing about the geometry moves: `.held` is one declaration,
 * `visibility: hidden`, inside a subtree that is already hidden, and the
 * separator rule beside it keeps the 1 px in the box so the pitch is the pitch.
 *
 * `step` is the narrowest rung, and nothing is drawn against it — no row has a
 * move, so no bar, no axis and no printed ladder, which is ADR 0029 in the state
 * where it matters most.
 */
export const RESERVED_SECTORS: SectorPerformance = {
  step: 1,
  rows: SECTORS.map((sector) => ({
    symbol: sector,
    label: SECTOR_LABELS[sector],
    rank: undefined,
    move: undefined,
    absent: undefined,
    arrival: undefined,
    basis: undefined,
    // **Room, which is what a reservation is** — and what keeps the slug out
    // of an `href`. See the header above.
    held: true,
  })),
};

/** The label, or the symbol standing in for one it does not have. */
function labelOf(symbol: string): string {
  const sector = sectorOfEtf(symbol);
  return sector === undefined ? symbol : SECTOR_LABELS[sector];
}

/**
 * The move, read through the **shared** key rather than off a field name.
 *
 * This is the one line in the frontend that would have reached for
 * `changePercent` on a stored figure and found nothing.
 *
 * **Exported for `movers.ts` on 2026-10-08 (Task 4.5.5), and exported from
 * this file rather than lifted out of it.** A mover row's move is the same
 * claim read off the same union through the same shared key, so a second
 * reader would be a second answer to *which field this state's move lives in*
 * — the one question `moveRankingKey` exists to answer once. It stays out of
 * `index.ts`: the module's barrel is its API, and nothing outside `src/market/`
 * reads a wire figure.
 */
export function moveOf(figure: WireOverviewFigure): SectorMove | undefined {
  const percent = moveRankingKey(figure);
  if (percent === undefined) return undefined;

  return {
    change: formatChangePercent(percent),
    direction: directionOf(percent) ?? "unchanged",
    percent,
  };
}

/**
 * The identity of the basis a row's rank was measured against — see
 * {@link SectorRow.basis}.
 *
 * Exported beside {@link moveOf} for Task 4.5.5's reason, and the pairing is
 * the point: a mover row's rank is held against the same basis identity as a
 * sector row's, so the hold at two lists (Task 4.5.7) inherits the rule rather
 * than re-deciding it.
 *
 * **Re-exported rather than declared, since Task 5.6.2.** The implementation
 * moved to `packages/shared/src/move-basis.ts` the day a **scored** factor had
 * to inherit the same rule — ADR 0038 decision 2's *one implementation, two
 * processes*, which is also why this line is a re-export and not a second
 * function: every reader in `src/market/` goes on importing it from here, and
 * the backend and the browser cannot end up with two answers to *what was this
 * measured from*.
 */
export { basisOf };

/**
 * The rows in a **held** order: the one the list already had, with the figures
 * and the ranks that arrived since.
 *
 * ## The hold gates the movement, not the ranking
 *
 * `The order that changes.dc.html` §07's finding, and it is why this is four
 * lines rather than a second mode: every row keeps the `rank` the comparator
 * gave it and only its **position in this array** is pinned, so the printed
 * ordinals go on updating while the list stands still. The disagreement between
 * the ordinals and the order of the rows **is** the pending re-order — the same
 * disagreement every other reader sees for 240 ms and does not notice.
 *
 * ## Why it is here and not in `RankedList`
 *
 * Because `RankedList` never sorts, and that is a property worth keeping: the
 * order it is handed is the order it draws, so *two figures equal at displayed
 * precision never swap* stays a property of one comparator in
 * `packages/shared`. The hold is an order the **caller** chooses, and the
 * movement follows from it with no code in the list at all — the FLIP sees a
 * props order that did not change, so no row travels, and on release it sees
 * every pending move in one frame.
 *
 * ## A MEMBER THE PIN HAS NOT SEEN — the decision, taken 2026-10-08 (Task 4.5.7)
 *
 * Eleven sectors are a fixed roster, so a held sector list could only
 * **permute**: every row the pin knows, every frame, for ever. A held **movers**
 * list can have a member **replaced** — measured at 0.22–0.45 membership
 * changes a minute over three real sessions (Task 4.5.7's instrument, 4.5.5's
 * shape) — so this function's answer for an unknown symbol stopped being
 * unreachable and became a thing a reader sees.
 *
 * **Decided: the hold pins ORDER ONLY, and a member the pin has not seen is
 * drawn in its ranked position among the rows it outranks.** A new #1 gainer is
 * drawn at #1, above every row it beats, and the rows either side of it do not
 * move relative to each other. The badge's claim stays true as stated — *the
 * order is held* — and the thing that was never claimed is that the membership
 * is.
 *
 * **What this replaced**, and it would have been a visible defect the first
 * time a reader held this region: `?? pinned.length + index` put every unknown
 * row **after the whole pinned block**, so a new #1 gainer landed at #5 with
 * `1` printed beside it, under four rows printing `2`–`5`. The printed ordinals
 * and the vertical order are *meant* to disagree under a hold — that
 * disagreement **is** the pending re-order — but they are meant to disagree by
 * a permutation, not by a row sitting four places below its own number with no
 * re-order pending for it at all.
 *
 * **Alternative: pin the membership too.** The badge becomes a stronger claim —
 * *nothing in this region is moving* rather than *nothing is moving* — and a
 * reader's row cannot be substituted under their pointer. It was rejected
 * because the region would then show a name that **is no longer a mover** while
 * every figure on the row kept updating: a row reading `-0.4%` in a list headed
 * `Losers`, ranked `3`, which is a stronger and false claim in place of a weaker
 * true one. ADR 0029's rule — a surface may make the confident claim only when
 * the thing that would license it has been read — and the licence here expired
 * the moment the producer stopped selecting that name.
 *
 * **Rejected also: hold the order and drop the newcomer until release.** It
 * makes the lists short rather than wrong, and `withHeldRows` would pad the gap
 * — so a reader holding the region watches it shrink to four rows and a blank,
 * which is the movement three tasks of Story 4.3 were spent designing out.
 *
 * **Reversal trigger, as a condition**: the first surface that holds an order
 * whose membership a reader has to be able to **trust** across the hold — a
 * pinned comparison set, a basket, an investigation's evidence list. Those are
 * memberships a reader chose; this one is an answer the producer computed, and
 * the two are not the same kind of fact.
 */
export function rowsInPinnedOrder(
  rows: readonly SectorRow[],
  pinned: readonly string[] | undefined,
): readonly SectorRow[] {
  if (pinned === undefined) return rows;

  const positions = new Map(pinned.map((symbol, index) => [symbol, index]));

  /*
   * **The highest pinned position held by any row this one outranks** — which
   * is the decision above expressed as arithmetic rather than as a special
   * case.
   *
   * `rows` arrives in the comparator's order, so *the rows it outranks* are
   * exactly the rows after it. The newcomer takes a key half a step **above**
   * the first of those the pin can place, so it lands immediately before that
   * row and after everything the pin put earlier. A newcomer that outranks
   * nothing the pin knows — the tail of the list, or a run of newcomers at the
   * end — keeps the old behaviour and sorts past the pinned block.
   */
  const insertionPoint = (from: number): number => {
    for (let at = from + 1; at < rows.length; at += 1) {
      const row = rows[at];
      if (row === undefined) continue;
      const position = positions.get(row.symbol);
      if (position !== undefined) return position - HALF_A_STEP;
    }
    return pinned.length + from;
  };

  const held = rows.map((row, index) => ({
    row,
    index,
    at: positions.get(row.symbol) ?? insertionPoint(index),
  }));

  /*
   * **The tie-break is the ranked index**, and it is load-bearing rather than
   * tidy: two newcomers that outrank the same pinned row get the same key, and
   * without this they would keep `sort`'s input order — which is the ranked
   * order here, so the two agree today. Stated rather than inherited, because
   * *stable sort over the ranked order* is a property of the array this
   * function is handed and not of the rule.
   */
  held.sort((left, right) =>
    left.at === right.at ? left.index - right.index : left.at - right.at,
  );
  return held.map(({ row }) => row);
}

/**
 * Half a pinned position — the gap a newcomer is inserted into.
 *
 * A pinned position is an integer, so half a step cannot collide with one: a
 * newcomer's key is never equal to a pinned row's, and the comparison never
 * depends on floating-point equality of two computed values.
 */
const HALF_A_STEP = 0.5;

/**
 * What is missing, in the store's own terms.
 *
 * A `stored` figure with no move names its **session**, in the spelling
 * `MarketProxyStrip` uses for the same fact (`2026-09-11 close`): we hold that
 * session's close and hold nothing before it to measure against. It is a
 * session rather than a verdict, which is the rule every surface in this
 * product follows about a figure that is behind.
 */
function absenceOf(figure: WireOverviewFigure): string {
  if (figure.state === "stored") return `${figure.session} close`;
  return figure.state === "observed" ? NO_BASIS : NONE_STORED;
}
