import { describe, expect, it } from "vitest";

import {
  ANOMALY_BAND_FLOORS,
  FACTOR_WEIGHTS,
  SECTOR_ETFS,
  toTicker,
  type AnomalyHistoryPolicyPayload,
  type AnomalyHistorySessionPayload,
  type EquitySecurity,
  type IndexEtfSecurity,
  type SectorEtfSecurity,
} from "@marketpulse/shared";

import { BAND_WORD_ABSENCES } from "./anomaly-score.js";
import {
  NOTHING_SCORED_YET,
  NO_SCORED_SESSIONS,
  ONE_SET_OF_FIGURES,
  THE_FIGURES_CHANGED,
  landmarkNotScored,
  scoredSessions,
} from "./scored-sessions.js";

// What `Anomaly history` holds and what it does not (Task 8.7.3) — AC 2's four
// denominator clauses and AC 6's three distinct absences.
//
// **The securities in here are read off `SECTOR_ETFS` rather than typed**,
// which is `relative-performance.test.ts`' own rule: a hand-typed landmark is a
// second copy of the curated set, and a test that types one asserts the pairing
// it is supposed to be checking.

/**
 * The weights and floors this product has ever applied — one tuple has ever
 * existed, and the maximum clause reads the three weights rather than a `100`.
 */
const POLICY: AnomalyHistoryPolicyPayload = {
  priceWeight: FACTOR_WEIGHTS.price,
  excessWeight: FACTOR_WEIGHTS.excess,
  volumeWeight: FACTOR_WEIGHTS.volume,
  elevatedFloor: ANOMALY_BAND_FLOORS.elevated,
  highFloor: ANOMALY_BAND_FLOORS.high,
  extremeFloor: ANOMALY_BAND_FLOORS.extreme,
};

/**
 * {@link scoredSessions} with the shipped policy, which every test but the
 * maximum clause's own is indifferent to.
 *
 * It is a wrapper rather than a default parameter on the builder itself: the
 * policy is a fact the **producer** sends, and a default would let a call site
 * that forgot it draw a sentence about weights nobody published.
 */
const sentencesFor = (
  symbol: string,
  sessions: readonly AnomalyHistorySessionPayload[],
  sessionCap: number,
  landmark: string | undefined,
  policy: AnomalyHistoryPolicyPayload | undefined = POLICY,
) => scoredSessions(symbol, sessions, sessionCap, landmark, policy);

/** A session's close, counted back from 2026-09-11 in whole days. */
const sessionAt = (daysBack: number): string =>
  new Date(
    Date.UTC(2026, 8, 11, 20, 0, 0) - daysBack * 24 * 60 * 60 * 1000,
  ).toISOString();

/**
 * A scored session.
 *
 * `max: 75` because that is every row this product has ever written — two
 * factors, the volume group `no-distribution` on all of them — and because the
 * wire predicate refuses a score above its own max, so a larger figure here
 * would be a body this component only ever meets as `failed`.
 */
const scored = (
  daysBack: number,
  score: number,
  max = 75,
): AnomalyHistorySessionPayload => ({
  observedAt: sessionAt(daysBack),
  score,
  band: score >= 73 ? "extreme" : score >= 32 ? "elevated" : "normal",
  max,
  dominant: "price",
});

/** The pass ran and this security got no score — no entry members but the date. */
const unscored = (daysBack: number): AnomalyHistorySessionPayload => ({
  observedAt: sessionAt(daysBack),
});

const equity = (): EquitySecurity => ({
  symbol: toTicker("NVDA"),
  name: "NVIDIA Corporation",
  exchange: "NASDAQ",
  kind: "equity",
  sector: "technology",
  industry: "Semiconductors",
  status: "active",
  cik: null,
});

const sectorFund = (): SectorEtfSecurity => ({
  symbol: toTicker(SECTOR_ETFS.technology),
  name: "The Technology Select Sector SPDR Fund",
  exchange: "ARCA",
  kind: "sector_etf",
  sector: "technology",
  industry: null,
  status: "active",
  cik: null,
});

const indexFund = (): IndexEtfSecurity => ({
  symbol: toTicker("SPY"),
  name: "SPDR S&P 500 ETF Trust",
  exchange: "ARCA",
  kind: "index_etf",
  sector: null,
  industry: null,
  status: "active",
  cik: null,
});

describe("scoredSessions", () => {
  // AC 2's first clause: counted, never a constant. The cap is the depth asked
  // for and the count is the depth answered.
  it("counts the depth and states this security's own count separately", () => {
    const account = sentencesFor(
      "NVDA",
      [scored(0, 61), scored(1, 74), unscored(2)],
      60,
      undefined,
    );

    expect(account.holds).toContain("Our nightly pass covers 3 sessions");
    expect(account.holds).toContain("NVDA has a score in 2 of them");
  });

  // The gap between the two counts is not provably one cause, so a sentence
  // inviting a reader to derive it would assert an exhaustiveness nothing
  // holds. `1` rather than `3 − 2`.
  it("never performs the subtraction and never states a percentage", () => {
    const account = sentencesFor(
      "NVDA",
      [scored(0, 61), scored(1, 74), unscored(2)],
      60,
      undefined,
    );

    const sentences = [account.holds, ...account.withheld].join(" ");

    expect(sentences).not.toContain("%");
    expect(sentences).not.toContain("percent");
    // The one figure a subtraction would produce, which nothing here states.
    expect(sentences).not.toContain("1 of them was not");
  });

  it("says `none` rather than `0` where this security has no score at all", () => {
    const account = sentencesFor(
      "NVDA",
      [unscored(0), unscored(1)],
      60,
      undefined,
    );

    expect(account.holds).toContain("NVDA has a score in none of them.");
  });

  it("agrees with its own count at one session", () => {
    const account = sentencesFor("NVDA", [scored(0, 61)], 60, undefined);

    expect(account.holds).toContain("Our nightly pass covers 1 session,");
    expect(account.holds).not.toContain("1 sessions");
  });

  // **Never the same date twice** — the ladder's own suppression rule in
  // prose, found by looking at the one-session story rather than by reading:
  // it drew `the newest 2026-09-11.` over
  // `Our nightly pass has not run before 2026-09-11.`, one date at both ends
  // of the region.
  it("withholds the floor date where the record is one session", () => {
    const account = sentencesFor("NVDA", [scored(0, 61)], 60, undefined);

    expect(account.holds).toContain("the newest 2026-09-11.");
    expect(account.withheld.join(" ")).not.toContain("2026-09-11");
  });

  // **The reach is read off the PASS rows and not the score rows.** Reading
  // the newest scored row would make a security the split guard refused last
  // night claim the product is a week behind the market.
  it("reaches the newest pass, scored or not", () => {
    const account = sentencesFor(
      "NVDA",
      [unscored(0), scored(7, 61)],
      60,
      undefined,
    );

    expect(account.holds).toContain("the newest 2026-09-11.");
  });

  // The only place a reader learns where the record begins: the strip's
  // left-hand ladder label is withheld on every store that exists.
  it("states the floor date, with the year the ladder cannot afford", () => {
    const account = sentencesFor(
      "NVDA",
      [scored(0, 61), scored(28, 44)],
      60,
      undefined,
    );

    expect(account.withheld).toContain(
      "Our nightly pass has not run before 2026-08-14.",
    );
  });

  // *This is all there is* against *this is all we asked for* — AC 2's own
  // distinction, keyed on the producer's cap rather than on a constant.
  it("says `older than` rather than `before` where the answer hit its own cap", () => {
    const sessions = Array.from({ length: 4 }, (_, index) =>
      scored(index, 40 + index),
    );

    expect(sentencesFor("NVDA", sessions, 4, undefined).withheld).toContain(
      "Nothing older than 2026-09-08 is drawn.",
    );
    expect(sentencesFor("NVDA", sessions, 60, undefined).withheld).toContain(
      "Our nightly pass has not run before 2026-09-08.",
    );
  });

  // **The maximum clause says what 75 IS, not what it is called.** The first
  // draft read `All scored to a maximum of 75.`, and the Product Owner could
  // not tell what 75 was, why there was a maximum, or why it was not 100 —
  // beside a strip that prints `100` on its own scale a hundred pixels up.
  it("says the score is out of 75 rather than 100, and why", () => {
    expect(
      sentencesFor("NVDA", [scored(0, 61), scored(1, 74)], 60, undefined)
        .withheld,
    ).toContain(
      "Scored out of 75, not 100 — one of the three factors had no data.",
    );
  });

  // **`100` is the sum of the pass's own weights, never a literal.** A
  // rollback that changed them moves this sentence with them.
  it("reads the whole scale off the policy's own weights", () => {
    const halved: AnomalyHistoryPolicyPayload = {
      ...POLICY,
      priceWeight: 20,
      excessWeight: 20,
      volumeWeight: 10,
    };

    expect(
      sentencesFor("NVDA", [scored(0, 30, 40)], 60, undefined, halved).withheld,
    ).toContain(
      "Scored out of 40, not 50 — one of the three factors had no data.",
    );
  });

  // **The count is derived from the weights and withheld where they do not
  // determine it.** `30 + 20` and `50` are both a shortfall of 50 against
  // `50 · 30 · 20`, which are two different counts — so the sentence states
  // the rule and prints no figure it cannot justify.
  it("withholds the count where two different subsets fit the shortfall", () => {
    const ambiguous: AnomalyHistoryPolicyPayload = {
      ...POLICY,
      priceWeight: 50,
      excessWeight: 30,
      volumeWeight: 20,
    };

    expect(
      sentencesFor("NVDA", [scored(0, 30, 50)], 60, undefined, ambiguous)
        .withheld,
    ).toContain(
      "Scored out of 50, not 100 — a factor with no data is left out.",
    );
  });

  // **The clause explains why a maximum is BELOW the whole scale, so where it
  // is not below it there is nothing to explain.** Found by review on
  // 2026-12-31: `absentCount` answers `0` both for *the weights do not
  // determine a count* and for *there was no shortfall*, and the clause read
  // the second as the first — printing
  // `Scored out of 100, not 100 — a factor with no data is left out.`,
  // self-refuting, beside a gutter printing `100`.
  //
  // Unreachable while the volume factor is a permanent absence, and `max` is
  // on the wire precisely so a three-factor score can exist.
  it("states no maximum clause at all where every factor contributed", () => {
    const account = sentencesFor("NVDA", [scored(0, 88, 100)], 60, undefined);

    expect(account.withheld.join(" ")).not.toContain("Scored out of");
    expect(account.withheld.join(" ")).not.toContain("left out");
  });

  // The ceiling is named only where every drawn maximum is under it: with one
  // session at 100 and one at 75, `not 100` is false of the first.
  it("names no ceiling where one session reached the whole scale", () => {
    expect(
      sentencesFor("NVDA", [scored(0, 88, 100), scored(1, 61)], 60, undefined)
        .withheld,
    ).toContain("Scored out of 75 to 100 — a factor with no data is left out.");
  });

  // A pass whose maximum exceeds its own weights is a rollback rather than a
  // figure, and `not 90` beside a 95 would be arithmetic that did not happen.
  it("says nothing where a maximum exceeds the pass's own weights", () => {
    const short: AnomalyHistoryPolicyPayload = {
      ...POLICY,
      priceWeight: 40,
      excessWeight: 30,
      volumeWeight: 20,
    };

    expect(
      sentencesFor(
        "NVDA",
        [scored(0, 80, 95)],
        60,
        undefined,
        short,
      ).withheld.join(" "),
    ).not.toContain("Scored out of");
  });

  // Two scores on different maxima are not comparable (ADR 0046 §2), and
  // `2 of 3` has three maxima depending on which two — so the maximum is the
  // fact and the count alone is not.
  it("names the span where the maxima differ, and gives no count", () => {
    expect(
      sentencesFor("NVDA", [scored(0, 61), scored(1, 28, 35)], 60, undefined)
        .withheld,
    ).toContain(
      "Scored out of 35 to 75, not 100 — a factor with no data is left out.",
    );
  });

  // A maximum over no scores is a fully-formed clause about nothing, which is
  // ADR 0029's false impression in one sentence.
  it("states no maximum where nothing is scored", () => {
    const account = sentencesFor("NVDA", [unscored(0)], 60, undefined);

    expect(account.withheld.join(" ")).not.toContain("Scored out of");
  });

  // **The landmark sentence is withheld where the record disagrees with it.**
  // `landmarkNotScored` branches on `Security.kind` and knows nothing about
  // this security's own rows; the universe file does get edited, and a ticker
  // reclassified to `sector_etf` with its stored rows surviving would draw
  // real scored columns under *Not scored · it is the benchmark* — and put
  // 141 characters in a band reserved for three lines.
  it("withholds the landmark sentence where the record has scores", () => {
    const account = sentencesFor(
      "XLK",
      [scored(0, 61), scored(1, 74)],
      60,
      landmarkNotScored(sectorFund()),
    );

    expect(account.withheld.join(" ")).not.toContain("Not scored");
    expect(account.holds).toContain("XLK has a score in 2 of them.");
  });

  it("carries the landmark's own reason first, ahead of the floor date", () => {
    const account = sentencesFor(
      "SPY",
      [unscored(0), unscored(1)],
      60,
      landmarkNotScored(indexFund()),
    );

    expect(account.withheld[0]).toBe("Not scored · no sector to compare.");
  });

  // An instant this bundle cannot read draws no clause at all: `Date.parse`
  // answers `NaN` and `new Date(NaN)` formats without complaining, which is how
  // `Invalid Date` reaches a screen.
  it("draws no date at all for an instant it cannot read", () => {
    const account = sentencesFor(
      "NVDA",
      [{ observedAt: "the day before yesterday" }],
      60,
      undefined,
    );

    expect(account.holds).toBe(
      "Our nightly pass covers 1 session. NVDA has a score in none of them.",
    );
    expect(account.withheld).toEqual([]);
  });

  // --- The policy bound (Task 8.7.4, ADR 0052) -----------------------------
  //
  // The agreement arm is the state of every store that exists; the break arm
  // has never been drawn on any machine, which is why it is asserted here
  // rather than observed.

  it("states that the weights and band floors held still across the record", () => {
    const account = sentencesFor(
      "NVDA",
      [scored(0, 61), scored(1, 74), unscored(2)],
      60,
      undefined,
    );

    expect(account.withheld).toContain(ONE_SET_OF_FIGURES);
    expect(account.withheld).not.toContain(THE_FIGURES_CHANGED);
  });

  it("states a break where any drawn session's pass disagreed with the newest", () => {
    const account = sentencesFor(
      "NVDA",
      [
        scored(0, 61),
        scored(1, 74),
        { ...scored(2, 44), policyBreak: true as const },
      ],
      60,
      undefined,
    );

    expect(account.withheld).toContain(THE_FIGURES_CHANGED);
    expect(account.withheld).not.toContain(ONE_SET_OF_FIGURES);
  });

  // **Conservative on purpose**: a pass this security got no score in still
  // draws a column, and the clause may understate comparability but must never
  // overstate it.
  it("counts a break on a session with no score of its own", () => {
    const account = sentencesFor(
      "NVDA",
      [scored(0, 61), { ...unscored(1), policyBreak: true as const }],
      60,
      undefined,
    );

    expect(account.withheld).toContain(THE_FIGURES_CHANGED);
  });

  // A comparability claim over no scores is a fully-formed sentence about
  // nothing — `maximumClause`'s own rule, and the state every gated machine and
  // every landmark is permanently in.
  it("says nothing about weights or floors where nothing is scored", () => {
    const account = sentencesFor(
      "SPY",
      [unscored(0), { ...unscored(1), policyBreak: true as const }],
      60,
      landmarkNotScored(indexFund()),
    );

    expect(account.withheld.join(" ")).not.toContain("band floors");
  });

  // **Gate 1's binding wording, asserted rather than trusted to review.** A
  // factor's own derivation is recorded nowhere, so a clause saying *policy*
  // would vouch for more than the six figures it can see — which is exactly the
  // change that fired in this product's history and moved no column.
  it("says `weights and band floors` and never `policy`", () => {
    for (const clause of [ONE_SET_OF_FIGURES, THE_FIGURES_CHANGED]) {
      expect(clause.toLowerCase()).not.toContain("policy");
      expect(clause).toContain("band floors");
      expect(clause.toLowerCase()).toContain("weights");
    }
  });

  // The break arm must not be the longer of the two: band 4 reserves three
  // lines, the two clauses already in it take all three at 390, and a break
  // state a line taller than the agreement state would make the region two
  // heights. The real figure is the probe's; this is the cheap guard that keeps
  // an edit from inverting it.
  it("keeps the break arm no longer than the agreement arm", () => {
    expect(THE_FIGURES_CHANGED.length).toBeLessThanOrEqual(
      ONE_SET_OF_FIGURES.length,
    );
  });
});

describe("landmarkNotScored", () => {
  // Story 8.3's precedent: read off the universe answer's own discriminant,
  // never a hard-coded ticker list. `excessMoveReference` is the one producer
  // the nightly pass and the factor ledger both ask.
  it("answers the fifteen funds and no equity", () => {
    expect(landmarkNotScored(sectorFund())).toBe(
      "Not scored · it is the benchmark.",
    );
    expect(landmarkNotScored(indexFund())).toBe(
      "Not scored · no sector to compare.",
    );
    expect(landmarkNotScored(equity())).toBeUndefined();
  });

  // **The terminal stop is this region's and the words are the header's**, and
  // the probe is what settled it: without a stop, `/securities/SPY` drew
  // `Not scored · no sector to compare Nothing has been scored before
  // 2026-08-14.` at all four widths — two claims reading as one sentence. The
  // header's own string is unchanged and carries no stop, because it is a
  // labelled fragment with nothing after it.
  it("reuses the header's words and adds only this region's own stop", () => {
    for (const absence of BAND_WORD_ABSENCES.filter((sentence) =>
      sentence.startsWith("Not scored"),
    )) {
      expect([
        landmarkNotScored(sectorFund()),
        landmarkNotScored(indexFund()),
      ]).toContain(`${absence}.`);
    }
  });

  // Before the universe answer has arrived nothing is claimed — a region that
  // guessed would call an equity a benchmark for one frame.
  it("claims nothing before the universe answer arrives", () => {
    expect(landmarkNotScored(undefined)).toBeUndefined();
  });

  // **The reason is `INAPPLICABLE_REASONS`' word verbatim**, which is what
  // keeps this region and the factor ledger ~400 px above it from holding two
  // wordings for one fact. `refused` appears in neither: it is already spent as
  // a per-factor word with eleven payloads and a database state, and it implies
  // a judgement about the security where the fact is that the factors had
  // nothing to work with.
  it("never says `refused`", () => {
    for (const security of [sectorFund(), indexFund()]) {
      expect(landmarkNotScored(security)?.toLowerCase()).not.toContain("refus");
    }
  });
});

describe("the absences this region draws", () => {
  // **AC 6, and Story 5.1 shipped two of these as ONE sentence for a day.**
  // Three distinct absences get three distinct sentences, and a fourth covers
  // the fifteen landmarks.
  it("are four distinct strings", () => {
    const floor = sentencesFor("NVDA", [scored(0, 61)], 60, undefined)
      .withheld[0];
    const none = sentencesFor("NVDA", [unscored(0)], 60, undefined).holds;

    const sentences = [
      NOTHING_SCORED_YET,
      none,
      floor,
      landmarkNotScored(indexFund()),
    ];

    expect(sentences.every((sentence) => sentence !== undefined)).toBe(true);
    expect(new Set(sentences).size).toBe(sentences.length);
  });

  // **Gate 1's binding mitigation on keeping the region's name.** `history`
  // already carries three reader-facing senses on this same screen — stored
  // bars, how deep our IEX listening goes, and the 60-session baseline sample —
  // so a fourth here would put two of them 500 px apart.
  //
  // The mechanical half is `the-anomaly-record-never-says-history`, which reads
  // the region's own source rather than its output; this is the value half, and
  // the two catch different authors.
  it("contain the word `history` nowhere", () => {
    const account = sentencesFor(
      "NVDA",
      [scored(0, 61), unscored(1), scored(30, 44, 35)],
      60,
      undefined,
    );

    const sentences = [
      NOTHING_SCORED_YET,
      NO_SCORED_SESSIONS,
      landmarkNotScored(sectorFund()) ?? "",
      landmarkNotScored(indexFund()) ?? "",
      account.holds,
      ...account.withheld,
    ];

    // **Every sentence is on screen — otherwise this asserts nothing**, which
    // is the defect Task 8.7.2's own version of this test shipped: it was
    // driven through a state that draws no prose at all, so it would have
    // stayed green with the sentence rewritten to anything.
    //
    // **Eight since Task 8.7.4**, the eighth being the span clause's agreement
    // arm. Its break arm is not reachable from one account — the two are
    // exclusive — and is covered beside it.
    expect(sentences.filter((sentence) => sentence !== "")).toHaveLength(8);
    expect(sentences).toContain(ONE_SET_OF_FIGURES);
    expect(THE_FIGURES_CHANGED.toLowerCase()).not.toContain("history");

    for (const sentence of sentences) {
      expect(sentence.toLowerCase()).not.toContain("history");
    }
  });
});
