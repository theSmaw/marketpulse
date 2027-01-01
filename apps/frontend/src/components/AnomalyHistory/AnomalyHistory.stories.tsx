import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

import {
  ANOMALY_BAND_FLOORS,
  FACTOR_WEIGHTS,
  toTicker,
  type AnomalyHistoryPolicyPayload,
  type AnomalyHistorySessionPayload,
} from "@marketpulse/shared";

import { Region } from "../Region/Region.js";
import { AnomalyHistory } from "./AnomalyHistory.js";

// `Anomaly history`, in the states the wire can actually produce.
//
// **Every state below is built by handing the shipped component a real
// `AnomalyHistoryView`** — the same union `useAnomalyHistory` produces — so
// each one holds a state the application can reach rather than one somebody
// typed. That matters most for the absences, which are four facts with one
// drawing here and four sentences in Task 8.7.3's band 1.
//
// **What to review side by side is height.** The region sits at the foot of a
// column of three, so a state a pixel taller than its neighbour moves the
// source note and the 518-row table under it. Every band reserves its own
// room, and the four states below must be the same height.
//
// **And the second thing to review is greyscale**, because this region spends
// no colour at all except the direction glyph: the band is a plain lowercase
// word, the strip is achromatic, and the score is untinted. A `grayscale(1)`
// capture of `Scored` should be indistinguishable from the colour one except
// for four arrows.
//
// Every story is drawn **inside a `Region`**, which is how it appears on the
// security page: the box is what decides whether the strip fits the rail's
// 419 px of content in a 453 px column at 1440.

const SYMBOL = "NVDA";

const POLICY: AnomalyHistoryPolicyPayload = {
  priceWeight: FACTOR_WEIGHTS.price,
  excessWeight: FACTOR_WEIGHTS.excess,
  volumeWeight: FACTOR_WEIGHTS.volume,
  elevatedFloor: ANOMALY_BAND_FLOORS.elevated,
  highFloor: ANOMALY_BAND_FLOORS.high,
  extremeFloor: ANOMALY_BAND_FLOORS.extreme,
};

/** A session's close, counted back from 2026-09-11 in whole days. */
function sessionAt(daysBack: number): string {
  return new Date(
    Date.UTC(2026, 8, 11, 20, 0, 0) - daysBack * 24 * 60 * 60 * 1000,
  ).toISOString();
}

/**
 * **The most a two-factor score can reach**, which is every row this product
 * has ever written: `0017`'s volume group is `no-distribution` on all of them,
 * so `max` is `FACTOR_WEIGHTS.price + FACTOR_WEIGHTS.excess`.
 */
const TWO_FACTOR_MAX = FACTOR_WEIGHTS.price + FACTOR_WEIGHTS.excess;

/**
 * A scored session.
 *
 * The figures are the shape this developer's own store produces: two factors,
 * `max 75`, the band read off the real floors.
 *
 * **It REFUSES a score above its own `max`**, and the guard is not ceremony —
 * it is this file's own header made true. Two fixtures here carried `81` and
 * `90` against `max: 75`, which `isAnomalyHistoryResponse` refuses outright, so
 * either body would have come back `unreadable-body` → `failed` → held room:
 * the published screenshot's tallest column was **a column no store can draw**.
 * All 17 real `NVDA` sessions measured ≤ 75. A story that cannot be reached is
 * worse than no story, because it is reviewed as though it could.
 */
function scored(
  daysBack: number,
  score: number,
  extra: Partial<AnomalyHistorySessionPayload> = {},
): AnomalyHistorySessionPayload {
  const band =
    score >= POLICY.extremeFloor
      ? "extreme"
      : score >= POLICY.highFloor
        ? "high"
        : score >= POLICY.elevatedFloor
          ? "elevated"
          : "normal";

  if (score > TWO_FACTOR_MAX) {
    throw new RangeError(
      `A two-factor composite cannot reach ${String(score)} — max is ` +
        `${String(TWO_FACTOR_MAX)}, and the wire predicate refuses a score ` +
        "above its own max. See the docblock above this guard.",
    );
  }

  return {
    observedAt: sessionAt(daysBack),
    score,
    band,
    max: TWO_FACTOR_MAX,
    dominant: "price",
    direction: score % 2 === 0 ? "positive" : "negative",
    ...extra,
  };
}

/** The seventeen sessions this developer's store actually holds, give or take. */
const SEVENTEEN: readonly AnomalyHistorySessionPayload[] = [
  scored(0, 61, { dominant: "excess" }),
  scored(1, 74),
  scored(3, 12),
  scored(4, 0),
  // The pass ran and this security got no score — the descender. Real for
  // every landmark and for the five securities ADR 0047's split guard refuses.
  { observedAt: sessionAt(5) },
  scored(6, 38),
  scored(7, 55, { dominant: "tied" }),
  scored(8, 23),
  scored(10, 71),
  scored(11, 7),
  // Scored on the excess factor alone, so this product stored no percentile
  // row and there is no direction to draw. The glyph is absent, never a dash.
  {
    observedAt: sessionAt(12),
    score: 28,
    band: "normal",
    max: 35,
    dominant: "excess",
  },
  scored(13, 44),
  scored(14, 66),
  scored(17, 19),
  scored(18, 31),
  scored(20, 74),
  scored(21, 5),
];

/**
 * The region's own box, at the width it has on the security page.
 *
 * A named `Decorator` rather than an inline arrow, which is
 * `CurrentInvestigations.stories.tsx`' idiom and is forced rather than
 * stylistic: an inline decorator makes `meta`'s inferred type unnameable
 * (`TS2883`, naming a Storybook-internal `PartialStoryFn$1`), so the build
 * fails rather than the story looking wrong.
 */
const inTheRegion: Decorator = (Story) => (
  <div style={{ maxWidth: 453 }}>
    <Region name="Anomaly history">
      <Story />
    </Region>
  </div>
);

const meta = {
  title: "Market/AnomalyHistory",
  component: AnomalyHistory,
  parameters: { layout: "padded" },
  decorators: [inTheRegion],
} satisfies Meta<typeof AnomalyHistory>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Seventeen sessions in a sixty-slot frame**, which is this developer's own
 * store and therefore the state every reviewer meets.
 *
 * The empty room on the left is the fourth per-column state — *we have no
 * record here* — drawn rather than hidden. See `anomaly-history.ts`' header for
 * why the frame is not sized to what exists.
 */
export const Scored: Story = {
  args: {
    symbol: SYMBOL,
    view: {
      state: "scored",
      symbol: SYMBOL,
      sessions: SEVENTEEN,
      policy: POLICY,
      disagreed: 0,
      sessionCap: 60,
    },
  },
};

/** One scored session: the named list is one row and three held ones. */
export const OneSession: Story = {
  args: {
    symbol: SYMBOL,
    view: {
      state: "scored",
      symbol: SYMBOL,
      sessions: [scored(0, 61)],
      policy: POLICY,
      disagreed: 0,
      sessionCap: 60,
    },
  },
};

/**
 * **A landmark**: passes ran and this one was scored in none of them, so the
 * strip is sixty slots of which seventeen carry a descender and the list is
 * four held rows.
 *
 * **Band 4 says WHY, and it is not a refusal** (Task 8.7.3, Gate 1 decision 4).
 * The fifteen funds are out of population — `0017` §7 scores the 501 equities
 * alone — so `Not scored · no sector to compare` stands where a security the
 * split guard refused would have nothing to say. Whether a security is one of
 * them is `excessMoveReference`'s answer about the `security` prop's own
 * `kind`, never a ticker list, which is why the row below is a real
 * `index_etf` rather than a symbol string.
 */
export const PassRanAndNeverScored: Story = {
  args: {
    symbol: "SPY",
    security: {
      symbol: toTicker("SPY"),
      name: "SPDR S&P 500 ETF Trust",
      exchange: "ARCA",
      kind: "index_etf",
      sector: null,
      industry: null,
      status: "active",
      cik: null,
    },
    view: {
      state: "scored",
      symbol: "SPY",
      sessions: SEVENTEEN.map((session) => ({
        observedAt: session.observedAt,
      })),
      policy: POLICY,
      disagreed: 0,
      sessionCap: 60,
    },
  },
};

/**
 * **An equity the split guard refuses in every session** — the same drawing as
 * the landmark above and a **different** band 4: the count says `none` and
 * there is no reason to give, because *the factors had nothing to work with*
 * and *the question does not arise* are different facts.
 *
 * Real for the eleven securities below ADR 0047's 2,500-sample floor.
 */
export const ScoredNeverThisEquity: Story = {
  args: {
    symbol: SYMBOL,
    security: {
      symbol: toTicker(SYMBOL),
      name: "NVIDIA Corporation",
      exchange: "NASDAQ",
      kind: "equity",
      sector: "technology",
      industry: "Semiconductors",
      status: "active",
      cik: null,
    },
    view: {
      state: "scored",
      symbol: SYMBOL,
      sessions: SEVENTEEN.map((session) => ({
        observedAt: session.observedAt,
      })),
      policy: POLICY,
      disagreed: 0,
      sessionCap: 60,
    },
  },
};

/**
 * **A break in the weights or the band floors** (Task 8.7.4, ADR 0052) — the
 * one state in this file that **no store has ever been in**, and the reason it
 * is a story rather than a screenshot of a route.
 *
 * One policy tuple has ever been written: `40 · 35 · 25` and `32 · 63 · 73`, set
 * 2026-10-22, with `0017` landing six days later — so `policyBreak` is absent on
 * every one of the 8,235 rows this developer's store holds and on every deployed
 * row. Producing it needs a pass row written by a different bundle, which is a
 * rollback rather than a fault.
 *
 * **What to review is band 4 and nothing else.** No ink changes: the strip, the
 * ladder and the four rows are `Scored`'s exactly, because the region draws
 * every session whether or not its pass agreed — a shortened strip would be a
 * record that looks complete and is not. The footer's third clause reads
 * `Weights or band floors changed.` where `Scored`'s reads
 * `Weights and band floors unchanged.`, and the two must leave the region the
 * same height: the break arm is deliberately the **shorter** string.
 *
 * It says *weights and band floors* and never *policy*, because a factor's own
 * derivation is recorded nowhere — see `scored-sessions.ts`' own note and ADR
 * 0052's three dimensions.
 */
export const WeightsOrFloorsChanged: Story = {
  args: {
    symbol: SYMBOL,
    view: {
      state: "scored",
      symbol: SYMBOL,
      // The oldest four sessions were scored by a pass whose own six figures
      // differ from the newest one's. The flag is `true` or absent — never
      // `false` — because agreement IS the absence.
      sessions: SEVENTEEN.map((session, index) =>
        index >= SEVENTEEN.length - 4
          ? { ...session, policyBreak: true as const }
          : session,
      ),
      policy: POLICY,
      disagreed: 0,
      sessionCap: 60,
    },
  },
};

/**
 * **No pass has ever run** — CI's and `marketpulse_bare`'s permanent state, 516
 * securities and zero bars, for ever.
 */
export const NeverScored: Story = {
  args: { symbol: SYMBOL, view: { state: "never-scored" } },
};

/** The request is in flight. The geometry is held and nothing is said yet. */
export const Loading: Story = {
  args: { symbol: SYMBOL, view: { state: "loading" } },
};

/**
 * The record could not be read. **No `Try again`**: the rest of the page is
 * drawn from other requests and there is nothing on screen to repair.
 */
export const Failed: Story = {
  args: { symbol: SYMBOL, view: { state: "failed" } },
};

/**
 * This product does not track the security on screen — `/securities/ZZZZ`, an
 * address this application serves. A fact about the security rather than about
 * the service, which is why it is a state rather than a failure.
 */
export const Untracked: Story = {
  args: { symbol: "ZZZZ", view: { state: "untracked" } },
};

/**
 * **A record about a different security**, which this route can produce for one
 * frame: it re-renders rather than re-mounts between two securities. The region
 * refuses it and holds its room rather than drawing `NVDA`'s record under
 * `AMD`'s name.
 */
export const StaleRecord: Story = {
  args: {
    symbol: "AMD",
    view: {
      state: "scored",
      symbol: SYMBOL,
      sessions: SEVENTEEN,
      policy: POLICY,
      disagreed: 0,
      sessionCap: 60,
    },
  },
};
