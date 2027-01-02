// `security-anomaly-history-store.ts` against a real PostgreSQL server
// (Task 8.7.2; the two-policy seeding 8.7.4).
//
// ## What this file is the only level that can see
//
// Four of this store's five decisions are invisible to `pnpm verify`, which has
// no database by design:
//
// **The `left join` on `session_return_percentiles`.** `0017` §7 states that
// the populations are **not nested** — a security scored on the excess factor
// alone has no percentile row — so an inner join would silently drop exactly
// those sessions and produce a shorter list that looks correct. Only a real
// table with one such row can tell the two joins apart.
//
// **The absent `securities.status` filter.** `UNIVERSE.md` §12.2's second side:
// this is a read of something we **stored**, and `PSKY` and `WBD` are
// `untracked` with their rows and their scores intact. A filter would be green
// in every unit test in this repository, because no fixture has an untracked
// security with stored scores.
//
// **The clock bound as an argument.** AC 7. A read that ignored `atOrBefore`
// answers identically on a store whose newest session is the one asked about,
// which is every store a unit test would build.
//
// **The disagreement drop.** `0017` §5's argument is that storing the minted
// figures beside the answers they were minted from makes a rollback
// detectable — and showing it needs a row whose stored score does not
// reproduce, which no shipped writer can produce. The only way to one is an
// `update` against a real table, which is `session-composite-scores.database.test.ts`'
// own arrangement.
//
// **Two differing policy tuples** (Task 8.7.4). `writePass` reads the weights
// and the floors out of the bundle and takes no policy argument, so the state
// the region's break clause is about cannot be produced by any shipped writer
// and has never existed on any machine — one tuple has ever been written. An
// `update` against a real pass row is the only route to it, and the assertion
// runs the whole path: each pass's own six figures off the read, and the
// route's own derivation turning the difference into the flag.
//
// It has its own database, which is that file's precedent. There is no
// `skipIf` — with no database it fails loudly in `beforeAll` naming `pnpm db`,
// because a skipped test reports green.

import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  ANOMALY_BAND_FLOORS,
  FACTOR_WEIGHTS,
  scoreAnomaly,
  toTicker,
} from "@marketpulse/shared";
import type { CompositeFactor, FactorAnswer } from "@marketpulse/shared";

import { loadConfig, loadEnvFile } from "./config.js";
import { runMigrations } from "./migrate.js";
import { toAnomalyHistoryResponse } from "./routes/market-data.js";
import type { BaselineSubject } from "./return-baseline-store.js";
import { createSecurityAnomalyHistoryStore } from "./security-anomaly-history-store.js";
import type { SecurityAnomalyHistoryStore } from "./security-anomaly-history-store.js";
import { createSessionCompositeStore } from "./session-composite-store.js";
import type { SessionCompositeStore } from "./session-composite-store.js";
import { createSessionPercentileStore } from "./session-percentile-store.js";
import type { SessionPercentileStore } from "./session-percentile-store.js";

const TEST_DATABASE_NAME = "marketpulse_vitest_anomaly_history";

/** Three consecutive sessions, oldest first. */
const SESSIONS = [
  new Date("2026-09-09T20:00:00.000Z"),
  new Date("2026-09-10T20:00:00.000Z"),
  new Date("2026-09-11T20:00:00.000Z"),
] as const;

const CAP = 60;

/** The shipped shape on every machine that exists: price and excess ranked. */
function twoFactorAnswers(
  priceRank: number,
  excessRank: number,
): Record<CompositeFactor, FactorAnswer> {
  return {
    price: {
      state: "ranked",
      rank: priceRank,
      aboveSample: false,
      sampleCount: 4620,
    },
    excess: {
      state: "ranked",
      rank: excessRank,
      aboveSample: false,
      sampleCount: 4281,
    },
    volume: { state: "no-distribution" },
  };
}

/** The excess factor alone — the shape that has NO percentile row. */
function excessOnlyAnswers(
  excessRank: number,
): Record<CompositeFactor, FactorAnswer> {
  return {
    price: {
      state: "refused",
      refusal: "too-few-samples",
      sampleCount: 12,
      minimumSampleCount: 2500,
    },
    excess: {
      state: "ranked",
      rank: excessRank,
      aboveSample: false,
      sampleCount: 4281,
    },
    volume: { state: "no-distribution" },
  };
}

let adminPool: pg.Pool | undefined;
let testPool: pg.Pool | undefined;
let composites: SessionCompositeStore | undefined;
let percentiles: SessionPercentileStore | undefined;
let history: SecurityAnomalyHistoryStore | undefined;
let tracked: BaselineSubject | undefined;
let untracked: BaselineSubject | undefined;

function db(): pg.Pool {
  if (testPool === undefined) {
    throw new Error("beforeAll did not create the test database.");
  }
  return testPool;
}

function reader(): SecurityAnomalyHistoryStore {
  if (history === undefined) {
    throw new Error("beforeAll did not create the store.");
  }
  return history;
}

function subject(): BaselineSubject {
  if (tracked === undefined) {
    throw new Error("beforeAll did not insert the probe security.");
  }
  return tracked;
}

function retired(): BaselineSubject {
  if (untracked === undefined) {
    throw new Error("beforeAll did not insert the untracked security.");
  }
  return untracked;
}

async function insertSecurity(
  symbol: string,
  status: string,
): Promise<BaselineSubject> {
  const inserted = await db().query<{ id: string }>(
    `insert into securities
       (symbol, name, exchange, kind, sector, industry, status, cik,
        profile_source, profile_retrieved_at,
        classification_source, classification_retrieved_at)
     values ($1, 'Probe', 'PROBE', 'equity', 'technology', null,
             $2, null, 'test', now(), 'test', now())
     returning id::text as id`,
    [symbol, status],
  );

  return { id: inserted.rows[0]?.id ?? "", symbol: toTicker(symbol) };
}

async function writeScore(
  who: BaselineSubject,
  observedAt: Date,
  answers: Record<CompositeFactor, FactorAnswer>,
): Promise<void> {
  if (composites === undefined) throw new Error("no composite store");
  await composites.writeScore(who, observedAt, {
    outcome: scoreAnomaly(answers),
    answers,
  });
}

async function writePercentile(
  who: BaselineSubject,
  observedAt: Date,
  percent: number,
): Promise<void> {
  if (percentiles === undefined) throw new Error("no percentile store");
  await percentiles.writeScore(who, observedAt, {
    rank: 99,
    aboveSample: false,
    sampleCount: 4620,
    percent,
    from: {
      at: new Date(observedAt.getTime() - 5 * 60_000),
      price: 100,
      feed: "sip",
    },
    to: { at: observedAt, price: 101, feed: "sip" },
    observed: 5,
  });
}

beforeAll(async () => {
  loadEnvFile();
  const config = loadConfig();

  // Deliberately not `createDatabasePool`, for `migrate.database.test.ts`'s
  // reason: that resolves an Entra token under `DATABASE_AUTH=entra`, and this
  // suite issues `CREATE DATABASE`.
  const connection = {
    host: config.database.host,
    port: config.database.port,
    user: config.database.user,
    ...(config.database.password === undefined
      ? {}
      : { password: config.database.password }),
    ssl: false as const,
  };

  adminPool = new pg.Pool({ ...connection, database: config.database.name });

  try {
    await adminPool.query("select 1");
  } catch (error) {
    throw new Error(
      `This suite needs a running database and could not reach ${config.database.host}:${String(config.database.port)}.\n` +
        "Start one with `pnpm db`, then run `pnpm test:database` again.",
      { cause: error },
    );
  }

  await adminPool.query(`drop database if exists ${TEST_DATABASE_NAME}`);
  await adminPool.query(`create database ${TEST_DATABASE_NAME}`);

  process.env.DATABASE_NAME = TEST_DATABASE_NAME;
  testPool = new pg.Pool({ ...connection, database: TEST_DATABASE_NAME });

  const migration = await runMigrations();
  if (migration.exitCode !== 0) {
    throw new Error(`could not migrate: ${migration.errors.join("")}`);
  }

  tracked = await insertSecurity("ZZZZ", "active");
  untracked = await insertSecurity("YYYY", "untracked");

  composites = createSessionCompositeStore(testPool);
  percentiles = createSessionPercentileStore(testPool);
  history = createSecurityAnomalyHistoryStore(testPool);

  // Three passes, and the probe security scored in two of them. The middle
  // session is deliberately the one it was NOT scored in, so an off-by-one in
  // the join shows up as a misplaced absence rather than a shorter list.
  for (const observedAt of SESSIONS) {
    await composites.writePass(observedAt, {
      tracked: 501,
      scored: 485,
      unscored: 16,
    });
  }

  const [oldest, middle, newest] = SESSIONS;

  await writeScore(subject(), oldest, twoFactorAnswers(99, 10));
  await writePercentile(subject(), oldest, -9.2);

  // Not scored in `middle` at all — AC 1's second state, from real rows.
  void middle;

  // Scored on the excess factor alone, so there is deliberately NO percentile
  // row for this session: the `left join`'s whole subject.
  await writeScore(subject(), newest, excessOnlyAnswers(80));

  // The untracked security has a score in the newest session, which is what the
  // absent `status` filter is asserted against.
  await writeScore(retired(), newest, twoFactorAnswers(50, 50));
});

afterAll(async () => {
  delete process.env.DATABASE_NAME;
  await testPool?.end();

  if (adminPool !== undefined) {
    await adminPool.query(`drop database if exists ${TEST_DATABASE_NAME}`);
    await adminPool.end();
  }
});

describe("readHistory", () => {
  it("answers one entry per pass, newest first", async () => {
    const answer = await reader().readHistory(
      subject().symbol,
      SESSIONS[2],
      CAP,
    );

    expect(answer.sessions.map((session) => session.observedAt)).toEqual([
      SESSIONS[2],
      SESSIONS[1],
      SESSIONS[0],
    ]);
    expect(answer.disagreed).toBe(0);
  });

  // AC 1's three states, from real rows rather than from a fixture.
  it("distinguishes scored from pass-ran-and-not-scored", async () => {
    const answer = await reader().readHistory(
      subject().symbol,
      SESSIONS[2],
      CAP,
    );

    // Newest: the excess factor alone — `round(35 × 80 / 100) = 28`, `max 35`.
    expect(answer.sessions[0]?.outcome).toMatchObject({
      scored: true,
      score: 28,
      max: 35,
    });
    // Middle: the pass ran and this security got no score. A present entry with
    // no outcome, never a missing entry.
    expect(answer.sessions[1]?.outcome).toBeUndefined();
    expect(answer.sessions[1]?.observedAt).toEqual(SESSIONS[1]);
    // Oldest: both factors — `40 + 4 = 44`, `max 75`.
    expect(answer.sessions[2]?.outcome).toMatchObject({
      scored: true,
      score: 44,
      max: 75,
    });
  });

  // The `left join`'s subject. `0017` §7: the populations are not nested.
  it("carries the direction where a percentile row exists and nothing where it does not", async () => {
    const answer = await reader().readHistory(
      subject().symbol,
      SESSIONS[2],
      CAP,
    );

    expect(answer.sessions[2]?.direction).toBe("negative");
    expect(answer.sessions[0]?.direction).toBeUndefined();
    // And a session with no score at all carries no direction either.
    expect(answer.sessions[1]?.direction).toBeUndefined();
  });

  it("reads each pass's own policy figures rather than a bundle constant", async () => {
    const answer = await reader().readHistory(
      subject().symbol,
      SESSIONS[2],
      CAP,
    );

    for (const session of answer.sessions) {
      expect(
        session.policy.priceWeight +
          session.policy.excessWeight +
          session.policy.volumeWeight,
      ).toBe(100);
      expect(session.policy.elevatedFloor).toBeLessThan(
        session.policy.highFloor,
      );
      expect(session.policy.highFloor).toBeLessThan(
        session.policy.extremeFloor,
      );
    }
  });

  // AC 7. The bound is an argument, so a past instant answers the past.
  it("honours the clock bound and excludes later sessions", async () => {
    const answer = await reader().readHistory(
      subject().symbol,
      SESSIONS[0],
      CAP,
    );

    expect(answer.sessions.map((session) => session.observedAt)).toEqual([
      SESSIONS[0],
    ]);
    expect(answer.sessions[0]?.outcome).toMatchObject({ score: 44 });
  });

  it("caps the depth and takes the newest", async () => {
    const answer = await reader().readHistory(subject().symbol, SESSIONS[2], 2);

    expect(answer.sessions.map((session) => session.observedAt)).toEqual([
      SESSIONS[2],
      SESSIONS[1],
    ]);
  });

  // `UNIVERSE.md` §12.2's second side. A read of something we STORED does not
  // filter: `PSKY` and `WBD` are untracked with their rows intact.
  it("does not filter on securities.status", async () => {
    const answer = await reader().readHistory(
      retired().symbol,
      SESSIONS[2],
      CAP,
    );

    expect(answer.sessions[0]?.outcome).toMatchObject({ scored: true });
  });

  it("answers an unknown symbol with the passes and no scores", async () => {
    // The store says nothing about whether a symbol is listed — that is the
    // route's own 404, about the security and never about the data.
    const answer = await reader().readHistory(
      toTicker("XXXX"),
      SESSIONS[2],
      CAP,
    );

    expect(answer.sessions).toHaveLength(3);
    expect(
      answer.sessions.every((session) => session.outcome === undefined),
    ).toBe(true);
  });

  it("answers an instant before every pass with nothing at all", async () => {
    const answer = await reader().readHistory(
      subject().symbol,
      new Date("2026-01-01T00:00:00.000Z"),
      CAP,
    );

    expect(answer).toEqual({ sessions: [], disagreed: 0 });
  });

  // `0017` §5's whole argument, and the one assertion that needs a row no
  // shipped writer can produce.
  it("drops and counts a row whose stored score does not re-mint", async () => {
    await db().query(
      `update session_composite_scores
          set score = score + 1
        where security_id = $1 and observed_at = $2`,
      [subject().id, SESSIONS[0]],
    );

    try {
      const answer = await reader().readHistory(
        subject().symbol,
        SESSIONS[2],
        CAP,
      );

      expect(answer.disagreed).toBe(1);
      // The session is still an entry — the pass ran — and it now carries no
      // score, which is the honest drawing of *we hold a row we will not
      // stand behind*.
      expect(answer.sessions).toHaveLength(3);
      expect(answer.sessions[2]?.outcome).toBeUndefined();
    } finally {
      await db().query(
        `update session_composite_scores
            set score = score - 1
          where security_id = $1 and observed_at = $2`,
        [subject().id, SESSIONS[0]],
      );
    }
  });

  // **The state no real store has ever been in** (Task 8.7.4, ADR 0052).
  //
  // One policy tuple has ever been written — `40 · 35 · 25` and `32 · 63 · 73`,
  // set 2026-10-22 — so `policyBreak` is absent on all 8,235 rows of this
  // developer's store and on every deployed row. `writePass` reads
  // `FACTOR_WEIGHTS` and `ANOMALY_BAND_FLOORS` out of the bundle and takes no
  // policy argument, which is correct and is why **no shipped writer can
  // produce a second tuple**: the real cause is a rollback that leaves a pass
  // row written by one bundle and read by another. An `update` is the only
  // route to one, which is the drop test's own arrangement directly above.
  //
  // It asserts the whole data path over the seeded store rather than the store
  // alone: the read carries **each pass's own** six figures, and the route's
  // own derivation turns the difference into the flag the region reads.
  it("carries two differing policy tuples and flags the older sessions", async () => {
    await db().query(
      `update session_composite_score_passes
          set price_weight = 50, excess_weight = 30, volume_weight = 20,
              elevated_floor = 30, high_floor = 60, extreme_floor = 70
        where observed_at = $1`,
      [SESSIONS[0]],
    );

    try {
      const answer = await reader().readHistory(
        subject().symbol,
        SESSIONS[2],
        CAP,
      );

      // Newest first, so the mutated pass is last.
      expect(answer.sessions[2]?.policy).toEqual({
        priceWeight: 50,
        excessWeight: 30,
        volumeWeight: 20,
        elevatedFloor: 30,
        highFloor: 60,
        extremeFloor: 70,
      });
      expect(answer.sessions[0]?.policy.priceWeight).toBe(FACTOR_WEIGHTS.price);

      const body = toAnomalyHistoryResponse(subject().symbol, answer);

      expect(body.sessions.map((session) => session.policyBreak)).toEqual([
        undefined,
        undefined,
        true,
      ]);
      // The envelope states the **newest** pass's figures, which is what the
      // region's maximum clause reads and what the break is measured against.
      expect(body.policy?.priceWeight).toBe(FACTOR_WEIGHTS.price);
      // **The record is whole.** A break is stated, never acted on by dropping
      // a session — `a-broken-session-is-counted-never-dropped`.
      expect(body.sessions).toHaveLength(3);
    } finally {
      // **Restored from the bundle's own constants**, never from six literals:
      // a hand-typed restore is a second copy of the policy and it is the copy
      // that disagrees first, which is this table's whole subject.
      await db().query(
        `update session_composite_score_passes
            set price_weight = $2, excess_weight = $3, volume_weight = $4,
                elevated_floor = $5, high_floor = $6, extreme_floor = $7
          where observed_at = $1`,
        [
          SESSIONS[0],
          FACTOR_WEIGHTS.price,
          FACTOR_WEIGHTS.excess,
          FACTOR_WEIGHTS.volume,
          ANOMALY_BAND_FLOORS.elevated,
          ANOMALY_BAND_FLOORS.high,
          ANOMALY_BAND_FLOORS.extreme,
        ],
      );
    }
  });

  // **The independent-recompute arm** (Task 8.7.5), and the half of it that can
  // be grounded outside the frame at all.
  //
  // Every other assertion in this file, and every browser assertion about this
  // region, reads the answer the query builder produced and compares it to
  // itself or to a fixture. A pass-through proves **fidelity and never
  // correctness** — proved in this repository by deleting a producer's refusal
  // and watching four specs shrug (Task 4.3.8, and Task 5.2.4's sharper
  // version). So the depth, the reach and the floor date are recomputed here in
  // **raw SQL against the same tables**, with no Kysely, no store module and no
  // mapper between the figures and the assertion.
  //
  // ## What it catches
  //
  // The wrong security's rows (the join keyed on `securities.id`), the wrong
  // session (an off-by-one at either end of the range), and a silently
  // truncated range — which are the three defects that produce a shorter or
  // misattributed record **that looks entirely correct on screen**, because
  // every figure on it is individually well-formed.
  //
  // ## What it certifies NOTHING about
  //
  // Whether any score is **right**. Both sides read the same stored rows, so a
  // nightly pass that computed a figure the wrong way — which has happened
  // once, to 485 rows, and was found only because a later story went looking —
  // reproduces identically on both sides of this assertion. The inputs are 60
  // sessions of a table no browser reads, and no row of this region's record
  // has ever been checked against anything outside this product.
  it("agrees with a raw-SQL recompute of its own depth, reach and floor", async () => {
    const answer = await reader().readHistory(
      subject().symbol,
      SESSIONS[2],
      CAP,
    );

    // The denominator the region states — **counted from the pass table**, the
    // way `scored-sessions.ts` reads it, and never from the score rows.
    const depth = await db().query<{ n: string; newest: Date; oldest: Date }>(
      `select count(distinct observed_at)::text as n,
              max(observed_at) as newest,
              min(observed_at) as oldest
         from session_composite_score_passes
        where observed_at <= $1`,
      [SESSIONS[2]],
    );

    expect(answer.sessions).toHaveLength(Number(depth.rows[0]?.n));
    expect(answer.sessions[0]?.observedAt).toEqual(depth.rows[0]?.newest);
    expect(answer.sessions.at(-1)?.observedAt).toEqual(depth.rows[0]?.oldest);

    // And this security's own count, keyed on the id rather than on the symbol
    // the read was given — the clause that catches a record drawn under the
    // wrong name.
    const scored = await db().query<{ n: string }>(
      `select count(*)::text as n
         from session_composite_scores
        where security_id = (select id from securities where symbol = $1)
          and observed_at <= $2`,
      [subject().symbol, SESSIONS[2]],
    );

    expect(
      answer.sessions.filter((session) => session.outcome !== undefined).length,
    ).toBe(Number(scored.rows[0]?.n) - answer.disagreed);

    // The untracked security's rows are in the store and are **not** this
    // security's, which is the positive control on the clause above: a read
    // keyed on anything but the id would pick them up.
    const others = await db().query<{ n: string }>(
      `select count(*)::text as n
         from session_composite_scores
        where security_id <> (select id from securities where symbol = $1)`,
      [subject().symbol],
    );

    expect(Number(others.rows[0]?.n)).toBeGreaterThan(0);
  });
});
