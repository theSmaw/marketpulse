import { BASELINE_LOOKBACK_SESSIONS, marketDateAt } from "@marketpulse/shared";
import type {
  AnomalyBand,
  AnomalyHistorySessionPayload,
  CompositeDominance,
  PriceDirection,
} from "@marketpulse/shared";

import { formatSessionDate } from "./chart-time-axis.js";

// `Anomaly history` — one security's own score, session by session, as the
// region draws it (Task 8.7.2).
//
// **The pure half, and the whole of the geometry.** `RelativePerformance`'s
// arrangement one region up: the component is markup over this answer, so the
// four per-column states, the fixed arity of the named list and the scale are
// each a value a test can read rather than a branch a browser has to be driven
// through.
//
// ## The frame is 60 SLOTS and the record fills the right-hand end of it
//
// Not sized to what exists, and the choice is deliberate — the orchestrator
// asked for it to be stated rather than assumed. Two reasons.
//
// **The slot count is DERIVED**: `BASELINE_LOOKBACK_SESSIONS`, the 60 trading
// sessions every factor in a composite is ranked against. The strip says how
// unusual each session was *against that window*, so the window is the frame it
// belongs in.
//
// **Empty room to the left of the record is the fourth per-column state, and it
// is a claim worth drawing.** A store holding 17 sessions, sized to 17 columns,
// looks exactly like a store holding 60 — the picture would be full either way,
// and a reader returning a week later would see the same full picture with every
// column narrower. At a fixed frame the record visibly **grows into** it, and
// *we have no record here* is drawn rather than hidden. This developer's store
// holds 17 of 60 today; CI's holds 0, for ever.
//
// ## The ladder names two real sessions and never `today`
//
// The design spec asked for the oldest session's date at the left and `today`
// at the right. **`today` is refused**, for Gate 1 decision 6: the rightmost
// column is the newest **completed scored session**, which on this developer's
// store is 2026-09-11 and on the deployment is last night — never today, and
// labelling it `today` would be the arithmetic-against-today claim this story
// does not make. Both ends name their own session's date instead.

/**
 * How many slots the strip reserves — the baseline window every factor in a
 * composite is ranked against. See the header.
 */
export const ANOMALY_HISTORY_SLOTS = BASELINE_LOOKBACK_SESSIONS;

/**
 * How many sessions the named list draws, **in every state**.
 *
 * Fixed arity is how a variable account is reserved (`AbnormalMove`'s ledger,
 * `Movers`' held rows): a security with one scored session and one with forty
 * draw the same height, so filling the region cannot step the lower page.
 */
export const ANOMALY_HISTORY_ROWS = 4;

/**
 * What one slot of the strip draws. **Four states, each ≤2 px of ink.**
 *
 * - `bar` — a scored session, the column's height being the score.
 * - `zero` — a scored session whose score is `0`: a 1 px bar **at** the
 *   baseline, because *unchanged is a figure and must be drawn* while *absent*
 *   draws no mark (`RelativePerformance`'s `.flat`, one region up).
 * - `unscored` — the pass ran and this security got no score: a 2 px descender
 *   **below** the baseline, in the disabled ink, so it is structurally
 *   unconfusable with a short bar above it.
 * - `absent` — before the record begins. Nothing at all. See the header.
 */
export type AnomalyHistorySlotKind = "bar" | "zero" | "unscored" | "absent";

/** One slot of the record strip. */
export interface AnomalyHistorySlot {
  /** Stable across re-renders: the session's own instant, or the slot index. */
  readonly key: string;
  readonly kind: AnomalyHistorySlotKind;
  /**
   * The column's height as a percentage of the strip, `0`–`100`.
   *
   * **Linear in the score against a printed `0`–`100` scale**, which is what
   * makes the printed floor rule mean what it says: a column ending above the
   * rule is at or past the `elevated` floor, and there is no second mapping to
   * disagree with the one on screen. `0` on every kind but `bar`.
   */
  readonly height: number;
  /**
   * Whether one of the named rows below is about this session — drawn as a
   * 1 px tick under the baseline, so the strip and the list read as one record
   * rather than the score drawn twice.
   */
  readonly named: boolean;
}

/** One named row. Four of these, always. */
export interface AnomalyHistoryRow {
  /** Stable across re-renders. */
  readonly key: string;
  /**
   * **Room and nothing else** — in the list, off the screen, and `aria-hidden`
   * from the component. It carries no date, no figure and, critically, nothing
   * activatable: this region has no destinations at all, so there is no `href`
   * for `visibility: hidden` to fail to disable.
   */
  readonly held: boolean;
  /** `Dec 22` — no year, which is what ~48 px has room for. */
  readonly date?: string;
  /**
   * The direction of the move the score ranks, where this product stored one.
   *
   * Absent where the excess factor alone carried the score and no percentile
   * row exists. The glyph is simply not drawn — never `unchanged`, which is a
   * **figure** and would claim the security did not move.
   */
  readonly direction?: PriceDirection;
  /** `price` / `excess` / `volume` / `both`. See {@link DOMINANCE_WORD}. */
  readonly factor?: string;
  /** The composite score, as the figure is printed. */
  readonly score?: string;
  /** The band, as a lowercase word. Never a chip and never the amber ramp. */
  readonly band?: AnomalyBand;
}

/** Everything the region draws. */
export interface AnomalyHistory {
  /** Exactly {@link ANOMALY_HISTORY_SLOTS} of them, oldest left. */
  readonly slots: readonly AnomalyHistorySlot[];
  /** Exactly {@link ANOMALY_HISTORY_ROWS} of them, newest first. */
  readonly rows: readonly AnomalyHistoryRow[];
  /**
   * Where the record begins, as a percentage of the strip's width — the left
   * edge of the oldest drawn column, which is what the ladder's left label
   * hangs off. `0` where the record fills the frame.
   */
  readonly recordBeginsAt: number;
  /**
   * The oldest drawn session's own date — **absent wherever printing it would
   * put it against its twin**, which is {@link LADDER_LEFT_LABEL_MAX}.
   *
   * See that constant: this is the half of a shipped defect that lived in the
   * **data** rather than in the stylesheet, and it is absent here rather than
   * hidden there so that the one rule has one home and a test can read it.
   */
  readonly oldest?: string;
  /** The newest drawn session's own date. Never the word `today`. */
  readonly newest?: string;
  /**
   * The `elevated` floor, as a percentage — where the one hairline rule sits.
   *
   * **The PRODUCER's figure**, read off the pass row rather than this bundle's
   * `ANOMALY_BAND_FLOORS`: a stored score is a cache of a policy, and the rule
   * a reader measures a column against must be the one the pass applied.
   */
  readonly elevatedFloor: number;
  /** Nothing to draw: the geometry is held and a sentence sits over it. */
  readonly nothing: boolean;
}

/**
 * **One rule, not three.** The `high` (63) and `extreme` (73) floors are 10
 * score points apart, which over a 40 px strip is **4.0 px** — two rules with
 * columns behind them make a column ending between them ambiguous at every
 * height this region can afford, and the precise band is in the row's own
 * **word**. The `elevated` floor is the one that separates *ordinary* from
 * *worth a look*, which is the only reading a drawn height supports.
 */
export const ANOMALY_HISTORY_RULES = 1;

/**
 * **How far right the record may begin before its left ladder label is
 * withheld**, as a percentage of the strip's width.
 *
 * ## The defect this exists to make unwritable
 *
 * The left label is positioned at {@link AnomalyHistory.recordBeginsAt} and its
 * twin is anchored to the right edge; both are `nowrap` and neither has a width
 * budget. So **the emptier the store, the further right the left label is
 * pushed** — which is exactly backwards, because the emptiest store is the one
 * every reviewer and all of CI meets. Measured on review before this constant
 * existed: at 17 of 60 sessions the two labels overlapped by **8 px at 768 and
 * 11 px at 390** (`Aug 21Sep 11`, the `1` under the `S`), and at **one** session
 * the left label sat at `left: 98.3%`, printed **the same date twice**, and ran
 * 38 px outside the region — `scrollWidth 473` against `clientWidth 451`, which
 * would have made this the first horizontally-scrolling region on
 * `/securities/:symbol` against a property that screen has carried since Epic 4.
 *
 * **It is the same shape as the `Sep 11xcess` defect one band below** — a
 * `nowrap` cell with no width budget — in the element immediately above the one
 * that was repaired. Finding it once did not make anybody look for the second
 * instance; only a person probing the one-session state did.
 *
 * ## Why 50 rather than a measured label width
 *
 * A tuned threshold would be `100 × (W − 2L) / W` for a frame `W` and a label
 * `L` — **68.3% at the narrowest frame this region has** (278 px at 390, a
 * six-glyph micro date at ~44 px) and 77.4% at 1440. That is a number derived
 * from a font, and it goes stale the day the typeface or the date format moves.
 *
 * **50 is structural instead**: two labels of equal width can never meet if one
 * begins at or before the midpoint and the other ends at the right edge, for any
 * label narrower than half the frame — a ~44 px date against a 139 px half has
 * better than 3× of margin at the worst width this product draws. The cost is
 * stated rather than hidden: a store holding fewer than thirty sessions prints
 * only the right-hand end, and *where the record begins* is still legible from
 * where the columns begin. The floor date is AC 2's clause in band 1, which is
 * Task 8.7.3's, and is the surface that owes it in words.
 */
export const LADDER_LEFT_LABEL_MAX = 50;

/**
 * The word a dominant factor draws.
 *
 * `both` for `tied`, which is exact while at most two factors can ever
 * contribute: `0017` says the volume group is `no-distribution` on every row
 * ever written. **Reversal trigger:** the first pass that stores a volume
 * distribution, at which point a three-way tie becomes producible and `both`
 * becomes a word that can be wrong.
 */
const DOMINANCE_WORD: Readonly<Record<CompositeDominance, string>> = {
  price: "price",
  excess: "excess",
  volume: "volume",
  tied: "both",
};

/** Room and nothing else, where a figure would be. */
const NBSP = " ";

/** A held row: in the list, off the screen, out of the accessibility tree. */
function heldRow(index: number): AnomalyHistoryRow {
  return { key: `held-${String(index)}`, held: true, date: NBSP };
}

/** The strip's own empty frame — {@link ANOMALY_HISTORY_SLOTS} of nothing. */
function emptySlots(): readonly AnomalyHistorySlot[] {
  return Array.from({ length: ANOMALY_HISTORY_SLOTS }, (_, index) => ({
    key: `slot-${String(index)}`,
    kind: "absent" as const,
    height: 0,
    named: false,
  }));
}

/**
 * **The region's whole geometry, with nothing in it** — the reservation every
 * absence state draws, held and invisible, with one sentence over it.
 *
 * `RESERVED_RELATIVE`'s precedent one region up: a constant rather than a
 * branch, so *loading*, *never scored*, *untracked* and *failed* are
 * byte-identical in height by construction rather than by four components
 * agreeing.
 *
 * `elevatedFloor` is this bundle's own only here, because there is no pass row
 * to read one off. ~~And nothing is drawn against it, since no column is.~~ —
 * **false since 2026-12-30, and swept here by Task 8.7.3 rather than left for
 * somebody to find.** That half was true while the empty state hid its whole
 * geometry behind `visibility: hidden`; the Product Owner's call that the
 * empty state must draw the **instrument** made the floor rule and its printed
 * figure visible, so this constant is now **on screen** in the one state every
 * gated machine is permanently in.
 *
 * It stays this bundle's own, which is the right answer and is now a decision
 * rather than a technicality: there is no pass row, so there is no producer's
 * figure to prefer, and `ANOMALY_BAND_FLOORS.elevated` is the floor this
 * bundle **would** apply. It is a claim about our policy rather than about
 * data, which is why ADR 0029's defer rule does not bite — and if the shipped
 * floors and a future pass's ever diverge, the drawn state has no pass to
 * disagree with. **Condition for revisiting: the first absence state that can
 * reach a pass row at all**, which would be a body carrying a `policy` and no
 * sessions, a shape the wire contract does not currently allow.
 */
export const RESERVED_ANOMALY_HISTORY: AnomalyHistory = {
  slots: emptySlots(),
  rows: Array.from({ length: ANOMALY_HISTORY_ROWS }, (_, index) =>
    heldRow(index),
  ),
  recordBeginsAt: 0,
  elevatedFloor: 32,
  nothing: true,
};

/**
 * **One security's scored past, as the region draws it.**
 *
 * @param sessions the wire's own entries, **newest first**, one per pass. An
 * entry with no `score` is *the pass ran and this security got no score*, which
 * draws a descender rather than nothing.
 * @param elevatedFloor the producer's own `elevated` floor; see
 * {@link AnomalyHistory.elevatedFloor}.
 *
 * The named rows are the four newest sessions **that carry a score**, and a
 * score-less session is deliberately not among them: every column of a named
 * row — the glyph, the factor, the figure and the word — is derived from the
 * score, so a score-less row would be a date beside four blanks, which is a
 * held row with a date on it. How many sessions were not scored is a
 * **sentence** rather than a row, and it belongs to the region's own population
 * clause.
 */
export function anomalyHistory(
  sessions: readonly AnomalyHistorySessionPayload[],
  elevatedFloor: number,
): AnomalyHistory {
  // The strip draws oldest-left, and the wire is newest-first. Reversed once,
  // here, rather than at two call sites.
  const oldestFirst = [...sessions].reverse();
  const drawn = oldestFirst.slice(-ANOMALY_HISTORY_SLOTS);

  if (drawn.length === 0) return RESERVED_ANOMALY_HISTORY;

  // The four the list names, as instants, so the strip's tick and the row's
  // own figure cannot come to disagree about which session each is about.
  const named = new Set(
    sessions
      .filter((session) => session.score !== undefined)
      .slice(0, ANOMALY_HISTORY_ROWS)
      .map((session) => session.observedAt),
  );

  const empty = ANOMALY_HISTORY_SLOTS - drawn.length;

  const slots: AnomalyHistorySlot[] = [
    ...Array.from({ length: empty }, (_, index) => ({
      key: `slot-${String(index)}`,
      kind: "absent" as const,
      height: 0,
      named: false,
    })),
    ...drawn.map((session) => ({
      key: session.observedAt,
      ...markOf(session),
      named: named.has(session.observedAt),
    })),
  ];

  const rows = sessions
    .filter((session) => session.score !== undefined)
    .slice(0, ANOMALY_HISTORY_ROWS)
    .map((session) => rowOf(session));

  const recordBeginsAt = (empty / ANOMALY_HISTORY_SLOTS) * 100;
  const oldest = dateOf(drawn[0]);
  const newest = dateOf(drawn[drawn.length - 1]);

  return {
    slots,
    rows: [
      ...rows,
      ...Array.from(
        { length: ANOMALY_HISTORY_ROWS - rows.length },
        (_, index) => heldRow(index),
      ),
    ],
    recordBeginsAt,
    // **Two rules, and the first is subsumed by the second at today's slot
    // count** — stated separately anyway, because they answer different
    // questions and only one of them survives a change to the frame.
    //
    // *Never the same date twice.* One drawn session has one date, and a
    // ladder naming both of its ends would print it at both ends.
    //
    // *Never two labels that touch.* See {@link LADDER_LEFT_LABEL_MAX}. At 60
    // slots a single session already begins at 98.3%, so the second rule
    // catches the first; at a smaller frame it would not.
    ...(oldest === undefined ||
    oldest === newest ||
    recordBeginsAt > LADDER_LEFT_LABEL_MAX
      ? {}
      : { oldest }),
    ...(newest === undefined ? {} : { newest }),
    elevatedFloor,
    nothing: false,
  };
}

/**
 * **Which of the three drawn states one session's column is in, and how long
 * it is** — one function, because they are one decision.
 *
 * Written as three explicit returns rather than a kind beside
 * `session.score ?? 0`, and the invariant that refuses the shorter form is
 * right about why: `?? 0` on a figure is ADR 0029's false impression as
 * arithmetic, and a reader of the shorter form cannot tell *this session scored
 * nothing* from *this session was not scored*. Here the `0` is the **true**
 * figure in both absent arms — a descender and a baseline mark each draw no
 * length at all, and the kind is what the stylesheet reads.
 */
function markOf(session: AnomalyHistorySessionPayload): {
  readonly kind: AnomalyHistorySlotKind;
  readonly height: number;
} {
  if (session.score === undefined) return { kind: "unscored", height: 0 };
  if (session.score === 0) return { kind: "zero", height: 0 };
  return { kind: "bar", height: session.score };
}

/**
 * One named row.
 *
 * Every optional member is **spread conditionally** rather than assigned
 * `undefined`, because `exactOptionalPropertyTypes` makes *absent* and *present
 * as `undefined`* different types — and because *absent* is the claim: a
 * direction this product did not store draws no glyph at all, never the
 * `unchanged` dash, which is a figure.
 */
function rowOf(session: AnomalyHistorySessionPayload): AnomalyHistoryRow {
  return {
    key: session.observedAt,
    held: false,
    date: formatSessionDate(marketDateAt(new Date(session.observedAt))),
    ...(session.direction === undefined
      ? {}
      : { direction: session.direction }),
    ...(session.dominant === undefined
      ? {}
      : { factor: DOMINANCE_WORD[session.dominant] }),
    ...(session.score === undefined ? {} : { score: String(session.score) }),
    ...(session.band === undefined ? {} : { band: session.band }),
  };
}

/**
 * A ladder end's own date, or nothing where there is no session at that end.
 *
 * **A plain value rather than a keyed partial since the ladder gained its
 * suppression rules**: the caller has to COMPARE the two ends (*never the same
 * date twice*), and a function that hands back `{ oldest: … }` makes the one
 * comparison the ladder depends on unwritable without unpacking it again.
 *
 * **`formatSessionDate` prints no year**, which is a stated limit rather than
 * an omission: `Dec 30` and `Jan 5` draw with nothing saying which is older, so
 * a record spanning a New Year reads ambiguously at its ends. It is left as it
 * is because the strip's own left-to-right order already answers *which is
 * older* for every column, and a year on a 6.5ch-equivalent ladder label would
 * cost more width than this region has at 390 — where the two labels are
 * already why {@link LADDER_LEFT_LABEL_MAX} exists. **Condition for revisiting
 * it: the first store whose drawn record spans a calendar year boundary**,
 * which needs ~60 consecutive scored sessions across a December and is
 * reachable on the deployment rather than here.
 */
function dateOf(
  session: AnomalyHistorySessionPayload | undefined,
): string | undefined {
  if (session === undefined) return undefined;
  return formatSessionDate(marketDateAt(new Date(session.observedAt)));
}
