import { excessMoveReference, marketDateAt } from "@marketpulse/shared";
import type {
  AnomalyHistoryPolicyPayload,
  AnomalyHistorySessionPayload,
  Security,
} from "@marketpulse/shared";

import { ANOMALY_HISTORY_ROWS } from "./anomaly-history.js";
import { INAPPLICABLE_REASONS, notScoredBecause } from "./anomaly-score.js";
import { countInWords } from "./measured-set.js";

// **What `Anomaly history` holds, and what it does not** (Task 8.7.3; the span
// clause 8.7.4) — AC 2's four denominator clauses, AC 6's three distinct
// absences and AC 3's policy bound, in one place because they are one
// vocabulary: every sentence here is about **us** rather than about the
// security or the market.
//
// ## Why this is a new module rather than a third reader of `measured-set.ts`
//
// Checked at Gate 1, and the mismatch is **structural rather than stylistic**.
// Three things, each of which would be wrong rather than merely awkward:
//
// **The population is a different set.** That module counts *securities at one
// instant* — `Of the 516 companies we track, 455 were heard from in the last 5
// minutes`. This one counts *sessions for one security*, which is a denominator
// about how deep our own record goes.
//
// **Both of its grammars are keyed on a live-versus-shut basis this region does
// not have.** `MeasuredQualifier` is `observed` or `session`, and neither
// member can render the other's — by construction, which is the point. A stored
// composite is keyed on a session's close in every state, so there is no second
// basis to key on and a third member on that union would be a basis nothing
// sends.
//
// **Its reach clause adds `OBSERVATION_INTERVAL_MS`, and here that would be a
// minute of fiction.** A bar's `startsAt` is the **start** of the minute it
// describes, so *nothing newer than 14:01* is false about a feed that has just
// delivered the 14:01 bar and the interval is the correction. `observed_at` on
// a pass row is a session's **close** — already an end — so adding anything to
// it would push every date in this region past its own bell.
//
// What is imported verbatim is `countInWords`, for its own recorded reason:
// `none` rather than `0`, because a clause reading *0 sessions* is a figure
// where a word belongs. **Not `formatBarInstant`** — the grain here is a
// session, and this product already spells a session one way (see
// {@link sessionOf}).
//
// ## The word `history` appears in no sentence this module builds
//
// Gate 1 kept the region's name and made the mitigation binding: `history`
// already carries **three** reader-facing senses on this same screen — stored
// bars, how deep our IEX listening goes, and the 60-session baseline sample — so
// a sentence here using it for a fourth would put two of them 500 px apart.
// `the-anomaly-record-never-says-history` holds it, with a break.

/**
 * **How a session is spelled, and it is this product's own spelling** — the
 * market date, `2026-09-11`, exactly as `describeMeasuredSet` prints
 * `qualifier.session` for the one other region that names a session in prose.
 *
 * **The year is deliberately carried here where the ladder drops it.** The
 * strip's two labels print `Sep 11` because a ~44 px micro cell is what they
 * have (`LADDER_LEFT_LABEL_MAX`'s own note), and the floor date is the one
 * clause in this region whose whole job is to say *when the record begins* —
 * `Aug 14` with no year, under a region called `Anomaly history`, says nothing
 * a reader can act on.
 *
 * `undefined` for an instant this bundle cannot read: `Date.parse` answers
 * `NaN` for what it cannot parse and `new Date(NaN)` formats without
 * complaining, which is how `Invalid Date` reaches a screen.
 */
function sessionOf(observedAt: string | undefined): string | undefined {
  if (observedAt === undefined) return undefined;

  const instant = Date.parse(observedAt);
  if (Number.isNaN(instant)) return undefined;

  return marketDateAt(new Date(instant));
}

/**
 * **No pass has ever run against this store** — CI's and `marketpulse_bare`'s
 * permanent state, 516 securities and zero bars for ever, and every laptop's
 * before the first `pnpm baselines`.
 *
 * The first of AC 6's three distinct absences, and it is a fact about **us**
 * rather than about the security on screen: tonight's pass would change it,
 * and nothing whatever is implied about the ticker in the address bar.
 *
 * **Two words have been taken out of this sentence on two consecutive
 * reviews, and both for the same reason: a reader could not tell what it was
 * about.**
 *
 * It read `No session has been scored here yet.` and the Product Owner could
 * not tell whether `here` meant this screen, this security or this product —
 * in a region where three sentences used the word for two of those three. It
 * then read `We have not scored any session yet.`, which fixed the subject
 * and left the **verb** overloaded: see {@link scoredSessions} for why
 * *scored* could not keep doing three jobs.
 */
export const NOTHING_SCORED_YET = "Our nightly pass has never run.";

/**
 * **The sentence every other absence shares**, unchanged from Task 8.7.2.
 *
 * `loading` (past `useWaited`'s two-second floor), `untracked` and `failed` are
 * each a fact about the request rather than about the record, and none of them
 * is one of AC 6's three. It is left as one string on purpose rather than
 * widened into three more sentences this task was not asked for — see the task
 * file's own note to the Product Owner.
 */
export const NO_SCORED_SESSIONS = "No scored sessions to show.";

/**
 * **What the named list is a selection of, for the region's own head slot** —
 * `Top 10` and `Top 5 each way` one screen over, through the same mechanism.
 *
 * A reader is told `17 sessions` and shown **four rows**, with nothing between
 * them saying which four. Every other ranked list in this product names its
 * cut in `Panel`'s `meta` slot, and this one did not.
 *
 * ## It states the BOUND, never the count
 *
 * `UnusualMeta`'s rule, inherited with its reason: four is the height budget
 * ({@link ANOMALY_HISTORY_ROWS}, read rather than typed), and a shorter list
 * is short because the record is short rather than because this slot said
 * something false. A second `N of M` here would also be a second denominator
 * beside band 1's own two counts, which is the badge that region's own note
 * refuses by name.
 *
 * ## And it falls silent where nothing is drawn
 *
 * `UnusualMeta`'s and `MoversMeta`'s precedent exactly: a bound stated over an
 * empty list reads as a claim about a selection that selected nothing, and the
 * sentence standing in that room already says what is true there. A **short**
 * list keeps it — one scored session out of a budget of four is a thin record
 * rather than an absent one.
 *
 * `Newest` rather than `Top`, because this list is **not ranked**: it is the
 * newest four that carry a score, and `Top 4` would promise an order by score
 * that the rows do not draw. `Unusual activity` already owns ranked-by-score
 * on the other screen.
 */
export const scoredSessionsBound = (scored: number): string | undefined =>
  scored === 0 ? undefined : `Newest ${String(ANOMALY_HISTORY_ROWS)}`;

/**
 * **What the region holds and what it does not, as the two prose bands draw
 * them.**
 *
 * Two members rather than one list, because the bands are two reservations in
 * two places: band 1 is two micro lines above the strip and band 4 is three
 * below the named rows, and a single array would let a clause migrate between
 * them without anybody measuring the region again.
 */
export interface ScoredSessionsAccount {
  /**
   * **Band 1 — the depth, this security's own count, and the reach.**
   *
   * One string with the sentences already joined: the band is a paragraph, and
   * a caller assembling its own separator would be the second builder.
   */
  readonly holds: string;
  /**
   * **Band 4 — what qualifies the figures above**, in order: the reason a
   * landmark has no scores at all, the floor date, the maximum its scores were
   * computed to, and whether the weights and band floors held still across the
   * drawn record ({@link spanClause}, Task 8.7.4).
   *
   * **Each of the four is conditional and the band may be empty**, which is
   * the reservation earning its place: a one-session record withholds the floor
   * date (the depth clause already names that date) and a record with no scores
   * withholds both the maximum and the span, so the band draws three sentences,
   * two, one, or none — at one height, because the room is held by the
   * stylesheet rather than by the content.
   *
   * **The name is `withheld` and the band holds qualifications rather than
   * absences**, which was already true of the maximum before this task added a
   * fourth clause to it. Renaming it was declined deliberately: it would touch
   * the component, its stories and its tests to move a reader-invisible word,
   * and the band's own name in the stylesheet (*what the record does not hold*)
   * would then disagree with it. Read it as *the qualifications*.
   */
  readonly withheld: readonly string[];
}

/**
 * **The fifteen landmarks' own sentence, and it is NOT a refusal** — read off
 * the universe answer rather than a list of tickers.
 *
 * `0017` §7 is explicit: the pass scores the 501 equities alone, so a sector
 * SPDR and a market proxy are **out of population** rather than refused. The
 * words are `anomaly-score.ts`' own, verbatim — `Not scored · it is the
 * benchmark` is the string Story 8.3 already draws in `/investigations/:id`'s
 * subject header, through the same composition rather than a second wording.
 *
 * **`refused` is the wrong reader word twice over.** It is already spent as a
 * **per-factor** word with eleven payloads and a database state, and it implies
 * a judgement about the security where the fact is that the factors had nothing
 * to work with. Hence `NOT_SCORED`.
 *
 * Story 8.3's precedent, and the producer is the same one the nightly pass and
 * the factor ledger both ask: `excessMoveReference` branches on `Security`'s
 * own discriminant and on nothing else, so an `index_etf` answers `no-sector`,
 * a `sector_etf` answers `is-benchmark` and **every** equity applies. The
 * fifteen landmarks are therefore exactly the securities this answers a reason
 * for, published by the one producer that holds the curated set.
 *
 * A hard-coded ticker list here would be a second, drifting copy of the
 * universe — and it would be wrong the day a sixteenth fund is curated.
 *
 * @param security the resolved row from `GET /securities`, or `undefined`
 *   before the universe answer has arrived — in which case nothing is claimed.
 */
export function landmarkNotScored(
  security: Security | undefined,
): string | undefined {
  if (security === undefined) return undefined;

  const reference = excessMoveReference(security);
  if (reference.applies) return undefined;

  // **The terminal stop is this region's and the words are the header's.**
  // `notScoredBecause` has none, because `/investigations/:id` draws its answer
  // as a labelled fragment with nothing after it. Here it is the first of up to
  // three sentences in one paragraph, and the probe is what settled it: without
  // the stop, `/securities/SPY` drew
  // `Not scored · no sector to compare Nothing has been scored here before
  // 2026-08-14.` at all four widths — two claims read as one sentence, with the
  // floor date's own subject lost. One character, and the reuse the task
  // required is intact: the WORDS are `INAPPLICABLE_REASONS`' verbatim and the
  // composition is `anomaly-score.ts`'.
  return `${notScoredBecause(INAPPLICABLE_REASONS[reference.because])}.`;
}

/**
 * **One security's scored past stated as a denominator** — AC 2's four clauses,
 * and the denominator is a fact about **us**.
 *
 * ## The two counts are stated separately and the subtraction is never done
 *
 * *Sessions scored here* and *sessions this security has a score in* are two
 * figures, and the gap between them is **not provably one cause**: a session a
 * security got no score in may be ADR 0047's split guard, a baseline below the
 * 2,500-sample floor, a missing percentile row, or a security the pass does not
 * score at all. A sentence inviting a reader to derive one figure from the
 * others would assert an exhaustiveness nothing holds — `theCut`'s own recorded
 * rule, one region over.
 *
 * **Counts, never a percentage.** `PRODUCT_SPEC.md` §9's own dated amendment:
 * a percentage hides its denominator, and the denominator is the whole subject
 * of this sentence.
 *
 * ## The reach is read off the PASS rows and not the score rows
 *
 * `sessions[0]` is the newest pass at or before the instant asked about,
 * whether or not it scored this security. Reading the newest **scored** row
 * instead would make a security the split guard refused last night claim the
 * product is a week behind the market, which is a sentence about us being wrong
 * about us.
 *
 * ## No threshold, no status word, no connection word
 *
 * This is an **age** and the reader does the subtraction — the proxy strip's
 * third row and the universe table's `Live price from 12:07` already took this
 * decision, and `live`/`stale`/`disconnected` have one home in the status bar.
 * Note the region's reach may legitimately disagree with that bar: a `LIVE`
 * feed over a pass that last ran three nights ago is a **true pair**.
 *
 * @param symbol the security on screen — compared by the caller, named here.
 * @param sessions the wire's own entries, newest first, one per pass. Never
 *   empty in this arm: a body with no pass carries no `policy`, which the hook
 *   collapses to `never-scored` before this is reached.
 * @param sessionCap the depth the answer was taken under — the producer's
 *   figure, so the floor clause can say *this is all there is* rather than
 *   *this is all we asked for*.
 * @param landmark {@link landmarkNotScored}'s answer, or `undefined`.
 * @param policy the weights the newest carried pass applied — read for the
 *   maximum clause alone, and read rather than assumed: `100` is the scale the
 *   gutter prints, and the figure this sentence compares a maximum against is
 *   the **sum of the producer's own weights**, which the database constrains to
 *   100 and a rollback could not quietly change without this sentence moving
 *   with it.
 */
export function scoredSessions(
  symbol: string,
  sessions: readonly AnomalyHistorySessionPayload[],
  sessionCap: number,
  landmark: string | undefined,
  policy: AnomalyHistoryPolicyPayload | undefined,
): ScoredSessionsAccount {
  // **Counted, never a constant** — AC 2's first clause. `sessionCap` is the
  // depth asked for and `sessions.length` is the depth answered, and the two
  // are different facts: the first is this product's policy and the second is
  // what the store had.
  const depth = sessions.length;
  const scored = sessions.filter(
    (session) => session.score !== undefined,
  ).length;

  const newest = sessionOf(sessions[0]?.observedAt);
  const oldest = sessionOf(sessions[depth - 1]?.observedAt);

  // **`Our nightly pass` does to a session what a `score` is to a security,
  // and they are different words now because one word was doing both.**
  //
  // Two reviews took two words out of these sentences. The first was `here`
  // (`17 sessions scored here`), which a reader could read as this screen,
  // this security or this product. The second is **`scored` itself**: it
  // meant *we ran a pass over a session*, *this security has a figure*, and
  // *the ceiling those figures were measured against*, all in one region —
  // so `We have scored 17 sessions … SPY has a score in none of them.` read
  // as a contradiction unless you already knew that scoring a session means
  // running the pass over the whole market.
  //
  // **`measure` was the obvious replacement and is the wrong one.** It is the
  // Product Owner's own first suggestion and it fails on this screen
  // specifically: `Abnormal-move indicators`, ~400 px up, draws
  // `How unusual · not a risk measure` and `A measure of how unusual, not of
  // risk or opportunity` — where a *measure* **is** a score. `We have
  // measured 17 sessions` would have restated the overload in a second word.
  //
  // So the sentence names the **pass**, which is the concept a reader was
  // missing rather than a synonym for one they already had: it is the thing
  // that runs over the whole market once a night and leaves a figure for some
  // securities and not others. `session_composite_score_passes` is the
  // schema's own noun for it and ADR 0044's title is *computed nightly*, so
  // the words are this product's rather than new ones. `score` now means
  // exactly one thing in this region: the figure a security has.
  const held =
    "Our nightly pass covers " +
    `${String(depth)} ${depth === 1 ? "session" : "sessions"}`;

  const holds = [
    newest === undefined ? `${held}.` : `${held}, the newest ${newest}.`,
    `${symbol} has a score in ${countInWords(scored)} of them.`,
  ].join(" ");

  return {
    holds,
    withheld: [
      // The reason first, because it is the one clause that explains the
      // figure above rather than qualifying it.
      //
      // **And only where there is nothing to explain away** (added on review,
      // 2026-12-31). `landmarkNotScored` branches on `Security.kind` and
      // nothing else, which is right — it is the same producer the nightly
      // pass asks — but it knows nothing about this security's own record.
      // The universe file **is** edited, and a ticker reclassified to
      // `sector_etf` while its stored rows survive would draw real scored
      // columns under *Not scored · it is the benchmark*: a sentence
      // contradicted by the picture directly above it. It would also put all
      // three clauses in band 4 — 141 characters, a fourth line at 390, and
      // the 268 px this region is built around.
      //
      // The count beside it is what makes the guard exact: `scored` is this
      // security's own figure from this answer, so the sentence is withheld
      // exactly when the record disagrees with it.
      ...(landmark === undefined || scored > 0 ? [] : [landmark]),
      // **Never the same date twice**, which is the ladder's own rule
      // (`anomaly-history.ts`' two suppression clauses) arriving in prose,
      // measured rather than argued: at one scored session the story read
      // `We have scored 1 session, the newest 2026-09-11.` over
      // `We have scored nothing before 2026-09-11.` — one date at both ends of
      // the region, and the second clause carrying nothing the first had not
      // already settled. A record with one session has one date, and *the
      // newest is X* over a depth of one already says there is nothing before
      // it.
      ...(oldest === undefined || oldest === newest
        ? []
        : [floorClause(oldest, depth, sessionCap)]),
      ...maximumClause(sessions, policy),
      ...spanClause(sessions, scored),
    ],
  };
}

/**
 * **Whether the yardstick held still, which is the one thing a column of scores
 * from different nights cannot say for itself** (Task 8.7.4, ADR 0052).
 *
 * A stored score is a **cache of a policy**, not a record of an observation
 * (`0017` §1). Two scores minted under different weights are two different
 * quantities with the same name, and two minted under different band floors
 * carry two different words for the same figure — so a strip of sixty columns
 * read against one printed scale is a comparison that is only sound while the
 * six figures on the pass row stayed the same. The wire says which sessions
 * disagree with the newest pass
 * ({@link AnomalyHistorySessionPayload.policyBreak}); this is the only reader of
 * that flag anywhere, and before this task it had one.
 *
 * ## It says "weights and band floors" and never "policy"
 *
 * Gate 1's binding wording, and it is the most important sentence in this
 * module. **A factor's own derivation is recorded nowhere**, and that is the
 * change that actually fired in this product's history: Epic 5's excess-span
 * defect ranked a session-to-date move against a five-minute distribution, 485
 * rows wrong — and **moved no column on any pass row**, because `price_rank =
 * 97` under the old definition and the new one is the same byte. So this clause
 * can vouch for exactly the six figures that are written down and must not
 * imply it vouches for the derivation behind them. Saying *policy* would. ADR
 * 0052 carries the three dimensions and which two are detectable.
 *
 * ## Two grammars, both measured to fit the band rather than argued into it
 *
 * `Unusual activity`'s `all extreme` / `led by extreme` shape. Band 4 reserves
 * three lines and the two clauses already in it take **all three** at 768 and
 * 390 — measured, against this region's own rendered footer, not counted in
 * characters — so the budget for a third clause is about **39 characters** and
 * word-wrap decides the rest: `Earlier weights or band floors differ.` (38)
 * fits where `Comparable back to 2026-08-20 only.` (35) does not. Both arms
 * below hold at 48 px against the **widest producible** head at all four
 * widths and at 1440×680 and 1440×500.
 *
 * **What that budget cost is the date.** Every wording that named the session
 * the parameters changed at — the one thing a reader could act on — ran to four
 * lines and 64 px, which would make the region two heights and step the lower
 * page the one time it matters. A reader therefore learns *that* the yardstick
 * moved inside this record and not *where*, which is recorded in `docs/GAPS.md`
 * and in ADR 0052 rather than smoothed over.
 *
 * ## It counts over EVERY carried session, deliberately conservatively
 *
 * Not only the scored ones. A pass this security got no score in still draws a
 * column — a descender — and still contributes to the record this band is
 * about, so a disagreement there breaks the claim even where no drawn *score*
 * is affected. That is the safe direction: the clause can understate
 * comparability and must never overstate it.
 *
 * ## Silent where nothing is scored
 *
 * A comparability claim over no scores is a fully-formed sentence about
 * nothing, which is ADR 0029's false impression — `maximumClause`'s own rule,
 * and the state every gated machine and every landmark is permanently in.
 */
function spanClause(
  sessions: readonly AnomalyHistorySessionPayload[],
  scored: number,
): readonly string[] {
  if (scored === 0) return [];

  // **A count rather than a predicate**, which is `a-broken-session-is-counted-
  // never-dropped`'s own positive half: the shape that must never appear is one
  // that *removes* a disagreeing session from the drawn record, and the way to
  // make that unwritable here is for the flag to reach a number and nothing
  // else. A `filter` on it is red in `pnpm invariants` by name.
  let broken = 0;
  for (const session of sessions) if (session.policyBreak === true) broken += 1;

  return [broken === 0 ? ONE_SET_OF_FIGURES : THE_FIGURES_CHANGED];
}

/**
 * **Every drawn session's pass applied the same six figures**, so the columns
 * are comparable with each other and with the printed scale beside them.
 *
 * This is the state of every store that exists: one policy tuple has ever been
 * written (`40 · 35 · 25` and `32 · 63 · 73`), so this is the string a reader
 * meets, and the one below has never been drawn anywhere.
 */
export const ONE_SET_OF_FIGURES = "Weights and band floors unchanged.";

/**
 * **At least one drawn session was scored under different weights or band
 * floors**, which makes some pair of columns in the strip two different
 * quantities.
 *
 * `or` rather than `and`: the flag fires when **any** of the six figures
 * differs, and a weight change and a floor change are different failures — a
 * weight moves what a score *is*, a floor moves what its *word* is.
 *
 * It is deliberately the shorter of the two, so the band that fits the
 * agreement arm cannot fail to fit this one.
 */
export const THE_FIGURES_CHANGED = "Weights or band floors changed.";

/**
 * **When the record begins — the most consequential string in this story.**
 *
 * A product running since 2026-09, under a region called `Anomaly history`,
 * looks like it holds the year and holds eight weeks. Nothing else on this
 * screen says otherwise: the strip's left-hand ladder label is **withheld**
 * while the record begins past the midpoint of the frame
 * (`LADDER_LEFT_LABEL_MAX`, Task 8.7.2's own repair for two overprinting
 * labels), so on every store under ~30 of 60 sessions — which is every store
 * that exists — this clause is the **only** place a reader learns about the
 * left edge at all.
 *
 * **Two grammars, keyed on whether the answer hit its own cap**, which is what
 * lets a reader tell *this is all there is* from *this is all we asked for*.
 * At the cap the region is drawing a window rather than the whole record, and
 * saying *nothing has been scored before* then would be a claim about the
 * store that the answer cannot support.
 */
function floorClause(
  oldest: string,
  depth: number,
  sessionCap: number,
): string {
  return depth >= sessionCap
    ? `Nothing older than ${oldest} is drawn.`
    : `Our nightly pass has not run before ${oldest}.`;
}

/**
 * **The maximum, stated once where every scored session shares one — and it
 * says what the figure IS rather than naming it.**
 *
 * Two scores computed to different maxima are **not comparable** (ADR 0046 §2),
 * and `2 of 3` has three different maxima depending on **which** two — so the
 * count alone is not the fact and the maximum is what a reader needs to read
 * one column against another. `Unusual activity`'s own `all extreme` /
 * `led by extreme` shape: one builder, two grammars.
 *
 * ## `All scored to a maximum of 75.` was the first draft and it meant nothing
 *
 * The Product Owner read it and could not tell **what 75 is, why there is a
 * maximum, or why it is not 100** — and the strip a hundred pixels above
 * prints `100` on its own scale, so the two read as a contradiction. The
 * sentence now answers all three in its own words: the score is **out of 75,
 * not 100**, because a factor with no data is **left out** rather than
 * estimated, which is ADR 0046's no-imputation rule stated to a reader instead
 * of only to an implementer.
 *
 * ## Both figures are READ, and the count is derived rather than asserted
 *
 * `100` is the sum of the pass's own three weights, not a literal — the
 * database constrains them to sum to 100 and a rollback that changed them
 * would move this sentence with them. The **count** of factors that had no
 * data is recovered by asking which subset of those weights sums to the
 * shortfall: with `40 · 35 · 25` and a maximum of 75 the answer is `{volume}`
 * and the count is one. Where more than one subset fits, the count is
 * **withheld** and the sentence states the rule without it — a figure produced
 * by argument is the one thing this region must not print.
 *
 * It is computed over **every scored session**, not over the four named rows:
 * the strip draws a column for each of them against one printed `0`–`100`
 * scale, so the comparability claim is about the columns.
 *
 * Empty where nothing is scored — a maximum over no scores is a fully-formed
 * clause about nothing, which is ADR 0029's false impression in one sentence.
 */
function maximumClause(
  sessions: readonly AnomalyHistorySessionPayload[],
  policy: AnomalyHistoryPolicyPayload | undefined,
): readonly string[] {
  const maxima = new Set<number>();
  for (const session of sessions)
    if (session.max !== undefined) maxima.add(session.max);

  if (maxima.size === 0) return [];

  const figures = [...maxima].sort((left, right) => left - right);
  const lowest = figures[0];
  const highest = figures[figures.length - 1];

  if (lowest === undefined || highest === undefined) return [];

  // No policy on the wire means no scale to compare a maximum against, so the
  // sentence states the maximum alone rather than naming a `100` it did not
  // read. Unreachable while a scored session implies a carried pass.
  if (policy === undefined) {
    return [
      lowest === highest
        ? `All scored to a maximum of ${String(lowest)}.`
        : `Scored to maxima between ${String(lowest)} and ${String(highest)}.`,
    ];
  }

  const weights = [
    policy.priceWeight,
    policy.excessWeight,
    policy.volumeWeight,
  ];
  const whole = weights.reduce((total, weight) => total + weight, 0);

  // **Nothing was left out, so there is nothing to explain** — and this arm is
  // the one the first draft got wrong, found by review on 2026-12-31.
  //
  // `absentCount` answers `0` for two opposite facts — *the weights do not
  // determine a count* and *there was no shortfall at all* — and the clause
  // read the second as the first, so a three-factor score printed
  // `Scored out of 100, not 100 — a factor with no data is left out.`:
  // self-refuting, beside a gutter printing `100`. The maximum clause exists
  // to explain **why a maximum is below the whole scale**, so where the lowest
  // one is not below it the clause has no subject and is withheld entirely.
  //
  // It is unreachable while the volume factor is a permanent absence
  // (`0015` stores a median and a dispersion, not a distribution) — and `max`
  // is on the wire precisely so a three-factor score can exist, which is what
  // makes this a defect rather than a hypothetical.
  //
  // `>=` rather than `===`, which also swallows an incoherent pass whose
  // maximum exceeds its own weights: that is a rollback rather than a figure,
  // and saying nothing about it is ADR 0029's rule rather than printing
  // `not 90` beside a 95.
  if (lowest >= whole) return [];

  // **At least one session reached the whole scale, so `not 100` is false of
  // it.** The ceiling is named only where every drawn maximum is under it.
  const under = highest < whole ? `, not ${String(whole)}` : "";

  const scale =
    lowest === highest
      ? `Scored out of ${String(lowest)}${under}`
      : `Scored out of ${String(lowest)} to ${String(highest)}${under}`;

  // The count is derived only where one maximum is drawn: with two, *how many
  // factors had no data* has two different answers and the sentence would have
  // to pick one.
  const missing = lowest === highest ? absentCount(weights, whole - lowest) : 0;

  return [
    missing === 0
      ? `${scale} — a factor with no data is left out.`
      : `${scale} — ${inWords(missing)} of the ${inWords(weights.length)} ` +
        "factors had no data.",
  ];
}

/**
 * **Small counts as words**, because a digit in a sentence reads as a figure
 * and this clause already carries two real ones — `countInWords`' own rule,
 * one module over, applied to the numerator and the denominator together so
 * `one of the 3 factors` cannot happen.
 */
const inWords = (count: number): string =>
  ({ 1: "one", 2: "two", 3: "three" })[count] ?? String(count);

/**
 * **How many factors had no data, where the weights say so unambiguously** —
 * `0` meaning *the weights do not determine it*, never *none were missing*.
 *
 * **That overloading is why the caller checks the shortfall first**, and it
 * cost a defect: a `0` returned for *there was no shortfall* read as *the
 * weights are ambiguous* and printed `not 100` against a maximum of 100. The
 * caller now returns before asking, so the only `0` reaching it is the
 * ambiguous one. Left as a sentinel rather than a union because the guard
 * above it is one comparison and a second shape here would be two.
 *
 * Subset sum over three weights is eight comparisons, and the honesty is in
 * the tie: `40 · 35 · 25` against a shortfall of 25 admits only `{25}`, so the
 * count is one; a policy of `50 · 25 · 25` against a shortfall of 25 would
 * admit two different single factors — still a count of one — while
 * `50 · 30 · 20` against 50 would admit `{50}` and `{30, 20}`, which are
 * **different counts** and therefore no count at all.
 */
function absentCount(weights: readonly number[], shortfall: number): number {
  if (shortfall <= 0) return 0;

  const counts = new Set<number>();

  for (let mask = 1; mask < 1 << weights.length; mask += 1) {
    let sum = 0;
    let members = 0;

    for (const [index, weight] of weights.entries())
      if ((mask & (1 << index)) !== 0) {
        sum += weight;
        members += 1;
      }

    if (sum === shortfall) counts.add(members);
  }

  const [only] = [...counts];
  return counts.size === 1 && only !== undefined ? only : 0;
}
