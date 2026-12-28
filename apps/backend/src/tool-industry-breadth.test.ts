import {
  CLAIM_CEILING,
  industryBreadthClaim,
  toFindingId,
  toInvestigationId,
  toMarketDate,
  toStepId,
  toTicker,
} from "@marketpulse/shared";
import { describe, expect, it } from "vitest";

import { createLatestOverviewPass } from "./latest-overview-pass.js";
import {
  BREADTH_WINDOW_MINUTES,
  eligibleMoves,
  industryBreadth,
  marketBreadth,
} from "./market-breadth.js";
import { overviewPassOf } from "./market-overview.js";
import {
  createIndustryBreadthTool,
  toIndustryBreadthFinding,
  toWireIndustryBreadthReading,
} from "./tool-industry-breadth.js";
import { industryMemberships } from "./universe.js";

import type { ToolContext } from "./analytical-tool.js";
import type { MarketOverviewEntry, OverviewPass } from "./market-overview.js";
import type { IndustryMembership } from "./universe.js";
import type { BarSource, FindingStamp } from "@marketpulse/shared";

// **The industry-breadth tool, against the real arithmetic** (Task 8.6.1). No
// server, no socket, no database, and — the claim this file exists to make
// structural — **no `market_bars` read anywhere**: the counts come from the
// shipped `eligibleMoves` and the shipped `industryBreadth` over real entries,
// carried on a real `OverviewPass` through the real holder. What the tool
// reads is the shape production produces.
//
// Independent of every other tool's test: nothing here imports another tool.
// It does import the real curated universe, because *fifteen securities carry
// no industry group and eleven of them carry a sector* is a fact about that
// file rather than about a fixture, and the `no-industry` arm exists only
// because of it.

/** 14:03 ET on a Wednesday — inside the regular session. */
const ASOF = new Date("2026-09-16T18:03:30.000Z");

const CONTEXT: ToolContext = {
  investigationId: toInvestigationId("inv-1"),
  asOf: ASOF,
  mode: "live",
};

/** The ORCHESTRATOR's own stamp — a tool never supplies one. */
const STAMP: FindingStamp = {
  findingId: toFindingId("finding-1"),
  stepId: toStepId("step-1"),
  retrievedAt: new Date("2026-09-16T18:03:30.500Z"),
};

const SOURCE: BarSource = {
  provider: "fixture",
  feed: "iex",
  retrievedAt: "2026-09-16T18:03:00.000Z",
  barCount: 1,
};

/** A live entry one minute old, which is inside breadth's own window. */
const live = (symbol: string, percent: number): MarketOverviewEntry => ({
  state: "live",
  symbol: toTicker(symbol),
  bar: {
    startsAt: new Date(ASOF.getTime() - 60_000),
    open: 100,
    high: 100,
    low: 100,
    close: 100,
    volume: 100,
  },
  source: SOURCE,
  change: { percent, basis: toMarketDate("2026-09-15") },
});

/**
 * **A pass built the way the producer builds one** — `tool-market-breadth.
 * test.ts`' own helper, verbatim, so the two tools read one shape.
 */
const passOver = (entries: readonly MarketOverviewEntry[]): OverviewPass => {
  const eligible = eligibleMoves(entries, { asOf: ASOF, marketOpen: true });
  return overviewPassOf(
    {
      proxies: [],
      breadth: marketBreadth(eligible),
      movers: eligible,
      unusual: {
        basis: "observed",
        rows: [],
        tracked: 0,
        eligible: 0,
        scored: 0,
        windowMinutes: BREADTH_WINDOW_MINUTES,
        spanMinutes: 5,
        baseline: { feed: "sip", spanMinutes: 5, minimumSampleCount: 2500 },
        refusals: {
          figure: {
            "nothing-observed": 0,
            "no-earlier-endpoint": 0,
            "no-basis": 0,
          },
          comparison: { "too-few-samples": 0, "split-discontinuity": 0 },
        },
      },
      entries,
      asOf: ASOF,
    },
    industryBreadth,
  );
};

/**
 * **A whole market: four semiconductors and three names from elsewhere.**
 *
 * The two outsiders are what makes every count in this file a claim about the
 * FILTER rather than about the tally — a tool that ignored the membership set
 * would read `3 up, 3 down, 1 flat of 7` here, which is the market-wide answer
 * and is visibly not the group's.
 */
const MARKET: readonly MarketOverviewEntry[] = [
  live("NVDA", 1.2),
  live("AMD", 0.4),
  live("INTC", -0.8),
  live("MU", 0.001),
  live("AAPL", 2.5),
  live("KO", -2.6),
  live("JNJ", -1.1),
];

/** The four semiconductors above, as the group this tool is handed. */
const SEMIS: IndustryMembership = {
  industry: "Semiconductors & Semiconductor Equipment",
  members: new Set(["NVDA", "AMD", "INTC", "MU"]),
};

const UNIVERSE_OF = new Set(MARKET.map((entry) => entry.symbol as string));

const membershipOf = (symbol: string): IndustryMembership | undefined =>
  SEMIS.members.has(symbol) ? SEMIS : undefined;

const toolOver = (pass: () => OverviewPass | undefined) =>
  createIndustryBreadthTool(pass, membershipOf, UNIVERSE_OF);

describe("get_industry_breadth", () => {
  it("names the step rather than the function it wraps", () => {
    const tool = toolOver(createLatestOverviewPass().read);

    expect(tool.name).toBe("get_industry_breadth");
    expect(tool.description).toBe("Calculate industry breadth");
  });

  it("counts the group alone, over the group's own size as the denominator", async () => {
    const holder = createLatestOverviewPass();
    holder.recordPass(passOver(MARKET));

    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker("NVDA") },
      CONTEXT,
    );
    if (outcome.kind !== "ok")
      throw new Error(`expected ok, got ${outcome.kind}`);

    // `MU`'s +0.001% rounds to zero at `PERCENT_DISPLAY_DECIMALS`, so it is
    // `unchanged` — the shipped rule rather than this test's opinion.
    expect(outcome.value.counts.advancing).toBe(2);
    expect(outcome.value.counts.declining).toBe(1);
    expect(outcome.value.counts.unchanged).toBe(1);
    expect(outcome.value.counts.measured).toBe(4);

    // **The denominator is the GROUP's size, never the eligibility pass's
    // own `tracked`** — the defect this assertion exists for is a spread of
    // `EligibleMoves.tracked`, which would publish `of 7` here (and `of 501`
    // in production) with all four counts above still correct.
    expect(outcome.value.counts.tracked).toBe(4);

    expect(outcome.value.industry).toBe(
      "Semiconductors & Semiconductor Equipment",
    );
    expect(outcome.value.counts.basis).toBe("observed");
    // Dated by the observation, never by this process's clock (ADR 0038).
    expect(outcome.value.observedAt).toBe("2026-09-16T18:02:30.000Z");
  });

  it("is a SUBSET of the same pass's market count, proved on the producer", async () => {
    // **Done-when 6, asserted where the wire cannot see it.** Both counts come
    // off one `OverviewPass` built from one `EligibleMoves`, so the subset
    // relation is structural rather than two filters agreeing — and the only
    // place that is observable is here, because the two figures reach a
    // browser on two different steps' events.
    const pass = passOver(MARKET);
    const holder = createLatestOverviewPass();
    holder.recordPass(pass);

    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker("NVDA") },
      CONTEXT,
    );
    if (outcome.kind !== "ok")
      throw new Error(`expected ok, got ${outcome.kind}`);

    const market = pass.frame.breadth;
    if (market === undefined) throw new Error("expected a breadth section");

    const group = outcome.value.counts;
    expect(group.advancing).toBeLessThanOrEqual(market.advancing);
    expect(group.declining).toBeLessThanOrEqual(market.declining);
    expect(group.unchanged).toBeLessThanOrEqual(market.unchanged);
    expect(group.measured).toBeLessThanOrEqual(market.measured);
    expect(group.tracked).toBeLessThanOrEqual(market.tracked);
    // And the two answered the same question — a subset over a different
    // basis would be two claims rather than one narrowed.
    expect(group.basis).toBe(market.basis);
  });

  it("memoises on the industry's NAME, so two reads of one group in one pass agree", () => {
    const pass = passOver(MARKET);
    const first = pass.industryBreadthOf(SEMIS.industry, SEMIS.members);
    // A DIFFERENT `Set` instance with the same name — which is what an
    // identity-keyed memo would miss silently, with a correct answer and no
    // reuse.
    const second = pass.industryBreadthOf(
      SEMIS.industry,
      new Set(["NVDA", "AMD", "INTC", "MU"]),
    );

    expect(second).toBe(first);
  });

  it("counts zero over a stated denominator where nothing was heard from", async () => {
    // **CI's and every unbackfilled store's permanent answer, and it is an
    // `ok` rather than a refusal** — Done-when 5. The join ran, it counted,
    // and the count is zero over a denominator that is still the group's own
    // size, because membership is curated and does not depend on the tape.
    const holder = createLatestOverviewPass();
    holder.recordPass(passOver([]));

    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker("NVDA") },
      CONTEXT,
    );
    if (outcome.kind !== "ok")
      throw new Error(`expected ok, got ${outcome.kind}`);

    expect(outcome.value.counts.measured).toBe(0);
    expect(outcome.value.counts.advancing).toBe(0);
    expect(outcome.value.counts.declining).toBe(0);
    expect(outcome.value.counts.unchanged).toBe(0);
    expect(outcome.value.counts.tracked).toBe(4);
    expect(outcome.value.observedAt).toBeUndefined();
  });

  it("refuses with `no-aggregate-yet` where the process has computed no pass", async () => {
    // Never `nothing-observed`: that word claims a count of zero over a stated
    // denominator, and here there is no count at all.
    const outcome = await toolOver(createLatestOverviewPass().read).run(
      { symbol: toTicker("NVDA") },
      CONTEXT,
    );

    expect(outcome).toStrictEqual({
      kind: "refused",
      reason: "no-aggregate-yet",
    });
  });

  it("refuses `not-tracked` before it asks about an industry at all", async () => {
    const holder = createLatestOverviewPass();
    holder.recordPass(passOver(MARKET));

    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker("PSKY") },
      CONTEXT,
    );

    expect(outcome).toStrictEqual({ kind: "refused", reason: "not-tracked" });
  });

  it("answers `inapplicable` for a tracked security with no industry group", async () => {
    // **The question does not arise**, which is permanent and is not *not
    // enough evidence*. Keyed on the membership lookup, so no backfill and no
    // feed changes it.
    const holder = createLatestOverviewPass();
    holder.recordPass(passOver(MARKET));

    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker("AAPL") },
      CONTEXT,
    );

    expect(outcome).toStrictEqual({
      kind: "inapplicable",
      because: "no-industry",
    });
  });

  it("cannot carry a per-security score, and the COMPILER is the assertion", async () => {
    // **Story 7.2's AC 5, held on the OUTPUT because this tool's input does
    // carry a ticker** — the subject scopes the population and must never be
    // graded by it. `@ts-expect-error` fails `tsc -b` the day one of these
    // fields exists, because an unused expectation is itself an error.
    const holder = createLatestOverviewPass();
    holder.recordPass(passOver(MARKET));

    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker("NVDA") },
      CONTEXT,
    );
    if (outcome.kind !== "ok")
      throw new Error(`expected ok, got ${outcome.kind}`);

    // @ts-expect-error — an industry-breadth reading has no subject to score
    const noScore: unknown = outcome.value.score;
    // @ts-expect-error — nor a symbol it could be about
    const noSymbol: unknown = outcome.value.symbol;
    // @ts-expect-error — nor a band, which is a property of one security's day
    const noBand: unknown = outcome.value.band;
    // @ts-expect-error — nor a rank within the group
    const noRank: unknown = outcome.value.rank;

    expect([noScore, noSymbol, noBand, noRank]).toStrictEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("projects the counts onto the wire without renaming them", async () => {
    const holder = createLatestOverviewPass();
    holder.recordPass(passOver(MARKET));

    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker("NVDA") },
      CONTEXT,
    );
    if (outcome.kind !== "ok")
      throw new Error(`expected ok, got ${outcome.kind}`);

    expect(toWireIndustryBreadthReading(outcome.value)).toStrictEqual({
      industry: "Semiconductors & Semiconductor Equipment",
      basis: "observed",
      windowMinutes: 5,
      advancing: 2,
      declining: 1,
      unchanged: 1,
      measured: 4,
      tracked: 4,
      observedAt: "2026-09-16T18:02:30.000Z",
    });
  });
});

describe("toIndustryBreadthFinding", () => {
  const findingOver = async (
    entries: readonly MarketOverviewEntry[],
    symbol = "NVDA",
  ) => {
    const holder = createLatestOverviewPass();
    holder.recordPass(passOver(entries));
    const outcome = await toolOver(holder.read).run(
      { symbol: toTicker(symbol) },
      CONTEXT,
    );
    return toIndustryBreadthFinding(outcome, STAMP);
  };

  it("NAMES the population it counted over, and carries no security anywhere", async () => {
    const finding = await findingOver(MARKET);
    if (finding?.evidenced !== true) throw new Error("expected evidence");

    // **The one thing Task 8.6.2 changed on this row.** Until it, the claim was
    // `breadthClaim`'s unlabelled sentence and was byte-identical to the
    // market-breadth row's on any store whose counts are all zero — which is
    // CI's permanent state.
    expect(finding.claim).toBe(
      "Semiconductors & Semiconductor Equipment — " +
        "2 up, 1 down, 1 flat of 4 measured in the last 5 min",
    );
    expect(finding.claim).not.toContain("NVDA");
    expect("security" in finding.evidence[0]).toBe(false);
    // The raw reference names the POPULATION the count was taken over, which
    // is the one thing that distinguishes it from the market-wide step's.
    expect(finding.evidence[0].rawData).toBe(
      "market-overview-pass:industry-breadth:" +
        "Semiconductors & Semiconductor Equipment",
    );
  });

  it("grades a zero count `POSSIBLE` and a real one `SUPPORTED`", async () => {
    // `get_market_breadth`'s own derived floor, inherited: `measured > 0`. The
    // zero arm is every gated machine's permanent state.
    const empty = await findingOver([]);
    if (empty?.evidenced !== true) throw new Error("expected evidence");
    expect(empty.confidence).toBe("POSSIBLE");

    const counted = await findingOver(MARKET);
    if (counted?.evidenced !== true) throw new Error("expected evidence");
    expect(counted.confidence).toBe("SUPPORTED");
  });

  it("infers NO lean until three members have been heard from, and publishes the counts regardless", async () => {
    // **Task 8.6.6, and it refuses an INFERENCE rather than a figure.** The
    // subject is counted inside its own group, so at one measured member the
    // group's lean *is* the subject's own sign and the composed claim would
    // compare a security with itself across two spans; at two, `against` is
    // structurally unreachable, so the subject's vote is still decisive. Three
    // is the first count at which the rest of the group can outvote it.
    //
    // **`Real Estate Management & Development` is two members**, so this is
    // reachable on the real curated file rather than only in a fixture.
    const leanOf = async (entries: readonly MarketOverviewEntry[]) => {
      const finding = await findingOver(entries);
      if (finding?.evidenced !== true) throw new Error("expected evidence");
      return {
        direction: finding.direction,
        claim: finding.claim,
      };
    };

    const alone = await leanOf([live("NVDA", 1.2)]);
    expect(alone.direction).toBeUndefined();
    // **The census is published unchanged** — AC 2's strike stands: a count
    // over one member is exactly as true as a count over two hundred, and the
    // denominator is stated.
    expect(alone.claim).toContain("1 up, 0 down, 0 flat of 1 measured");

    const two = await leanOf([live("NVDA", 1.2), live("AMD", 0.4)]);
    expect(two.direction).toBeUndefined();
    expect(two.claim).toContain("2 up, 0 down, 0 flat of 2 measured");

    const three = await leanOf([
      live("NVDA", 1.2),
      live("AMD", 0.4),
      live("INTC", -0.8),
    ]);
    expect(three.direction).toBe("positive");

    // And the group CAN now disagree with the subject, which is the whole
    // reason the floor is three rather than two.
    const outvoted = await leanOf([
      live("NVDA", 1.2),
      live("AMD", -0.4),
      live("INTC", -0.8),
    ]);
    expect(outvoted.direction).toBe("negative");
  });

  it("mints NO finding for an inapplicable outcome", async () => {
    // *The question does not arise* emits no `FINDING_CREATED` at all — it
    // must not collapse onto `confidence: "UNKNOWN"`, which means *not enough
    // evidence*.
    expect(await findingOver(MARKET, "AAPL")).toBeUndefined();
  });

  it("states the refusal in the claim's own register, within the ceiling", async () => {
    const outcome = await toolOver(createLatestOverviewPass().read).run(
      { symbol: toTicker("NVDA") },
      CONTEXT,
    );
    const finding = toIndustryBreadthFinding(outcome, STAMP);
    if (finding?.evidenced !== false) throw new Error("expected a refusal");

    expect(finding.claim).toBe(
      "Industry breadth — no aggregate computed in this process yet",
    );
    expect(finding.claim.length).toBeLessThanOrEqual(CLAIM_CEILING);
    expect(finding.confidence).toBe("UNKNOWN");
    expect(finding.because).toBe("no-aggregate-yet");
  });
});

// **The ceiling's own enumeration lives here rather than in
// `finding-claim.test.ts`** because what bounds the claim is a fact about the
// curated universe — 25 labels and their member counts — rather than about the
// grammar. The grammar's own rules (delegation, both bases, the all-zero
// collision, the one-and-two distinctness) are asserted at the function's home
// in `packages/shared`.
describe("the longest industry-breadth claim this file can produce", () => {
  /** Every curated industry label with its member count, from the real file. */
  const GROUPS: ReadonlyMap<string, number> = (() => {
    const sizes = new Map<string, number>();
    for (const membership of industryMemberships().values())
      sizes.set(membership.industry, membership.members.size);
    return sizes;
  })();

  const observed = (
    advancing: number,
    declining: number,
    unchanged: number,
    measured: number,
  ) =>
    ({
      basis: "observed",
      advancing,
      declining,
      unchanged,
      measured,
      tracked: 501,
      windowMinutes: BREADTH_WINDOW_MINUTES,
    }) as const;

  it("holds its LONGEST producible claim inside the ceiling — enumerated, not estimated", () => {
    // **Done-when 2.** All 25 curated labels × both bases × every reachable
    // partition of every reachable `measured`, by computation over the real
    // file. The length depends only on the four figures' digit counts and the
    // label, so a full brute force is cheap and leaves nothing to an eye.
    let longest = "";

    for (const [label, size] of GROUPS) {
      for (let measured = 0; measured <= size; measured += 1) {
        for (let advancing = 0; advancing <= measured; advancing += 1) {
          for (
            let declining = 0;
            declining <= measured - advancing;
            declining += 1
          ) {
            const unchanged = measured - advancing - declining;
            const counts = observed(advancing, declining, unchanged, measured);
            for (const claim of [
              industryBreadthClaim(label, counts),
              industryBreadthClaim(label, {
                basis: "session",
                advancing,
                declining,
                unchanged,
                measured,
                tracked: 501,
                session: toMarketDate("2026-09-16"),
              }),
            ])
              if (claim.length > longest.length) longest = claim;
          }
        }
      }
    }

    // **104, and the hand arithmetic that predicts 105 is wrong in a way only
    // the enumeration catches**: the longest LABEL and the largest GROUP are
    // different groups — `Pharmaceuticals, Biotechnology & Life Sciences` is 46
    // characters over **23** members, while the 57-member group is `Capital
    // Goods` at **13** — so a worst case built by combining the two maxima
    // describes a claim this product cannot produce. The binding constraint is
    // the long label, where three two-digit counts cannot sum to 23 and the
    // figures reach only 2+2+1+2 digits. Which of the several 104-character
    // partitions wins is a tie, so the assertion is on the LENGTH and the
    // shape rather than on one winning string.
    expect(longest.length).toBe(104);
    expect(
      longest.startsWith("Pharmaceuticals, Biotechnology & Life Sciences"),
    ).toBe(true);
    // The `observed` tail is four characters longer than `on 2026-09-16`, so
    // the worst case is always that basis — `finding-claim.test.ts`' own note.
    expect(longest.endsWith(" in the last 5 min")).toBe(true);
    expect(longest.length).toBeLessThanOrEqual(CLAIM_CEILING);

    // **The compensation for raising the ceiling**, which loosened the bound
    // for all seven producers at once: it must still be the next multiple of
    // eight above a claim something can actually emit. Raise it further than a
    // real producer needs and this goes red.
    expect(longest.length).toBeGreaterThan(CLAIM_CEILING - 8);
  });
});

describe("the curated membership map", () => {
  // **The counts that falsified AC 2's own wording** (Task 8.6.1's shaping
  // pass) — taken from the real universe rather than from a fixture, because
  // the whole reason `no-industry` is a fourth word is a property of that
  // file.
  const memberships = industryMemberships();

  it("puts NVDA in a twenty-member semiconductor group", () => {
    const nvda = memberships.get("NVDA");
    expect(nvda?.industry).toBe("Semiconductors & Semiconductor Equipment");
    expect(nvda?.members.size).toBe(20);
    expect(nvda?.members.has("AMD")).toBe(true);
    // And nothing from another group — `AAPL`'s own industry is a different
    // one, which is the claim a sector-scoped tool could not make.
    expect(nvda?.members.has("AAPL")).toBe(false);
  });

  it("holds NO entry for a sector SPDR, which is what makes `no-sector` the wrong word", () => {
    // `XLK` carries `sector: "technology"` WITH `industry: null`. A tool
    // answering `no-sector` here would be stating a true half beside a false
    // one.
    expect(memberships.get("XLK")).toBeUndefined();
    expect(memberships.get("SPY")).toBeUndefined();
  });

  it("shares one member set across a group, so the pass's memo hits for two subjects", () => {
    expect(memberships.get("NVDA")?.members).toBe(
      memberships.get("AMD")?.members,
    );
  });

  it("is every member's own group — membership is symmetric", () => {
    // The defect this refuses: a map built from the FIRST security of each
    // group, so a later member reads a set it is not in.
    for (const [symbol, membership] of memberships) {
      expect(membership.members.has(symbol)).toBe(true);
    }
  });
});
