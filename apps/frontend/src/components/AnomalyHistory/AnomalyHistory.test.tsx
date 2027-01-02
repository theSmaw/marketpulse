// `Anomaly history`'s own drawing (Task 8.7.2).
//
// **What a test at this level cannot see is the layout**, which is the whole of
// what this region's AC 8 is about: jsdom applies no stylesheet and computes no
// height, so a band that stopped reserving its room renders identically here.
// That is `pnpm probe`'s, and the figures are in the task file.
//
// What it *can* see is the structure, the vocabulary and the three things this
// region may not do: carry an anchor, carry a live region, or draw a band chip.

import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  ANOMALY_BAND_FLOORS,
  FACTOR_WEIGHTS,
  isAnomalyHistoryResponse,
  toTicker,
  type AnomalyHistoryPolicyPayload,
  type AnomalyHistorySessionPayload,
} from "@marketpulse/shared";

import { AnomalyHistory, AnomalyHistoryMeta } from "./AnomalyHistory.js";
import type { AnomalyHistoryView } from "../../use-anomaly-history.js";

const POLICY: AnomalyHistoryPolicyPayload = {
  priceWeight: FACTOR_WEIGHTS.price,
  excessWeight: FACTOR_WEIGHTS.excess,
  volumeWeight: FACTOR_WEIGHTS.volume,
  elevatedFloor: ANOMALY_BAND_FLOORS.elevated,
  highFloor: ANOMALY_BAND_FLOORS.high,
  extremeFloor: ANOMALY_BAND_FLOORS.extreme,
};

const SESSIONS: readonly AnomalyHistorySessionPayload[] = [
  {
    observedAt: "2026-09-11T20:00:00.000Z",
    score: 61,
    band: "elevated",
    max: 75,
    dominant: "price",
    direction: "negative",
  },
  {
    observedAt: "2026-09-10T20:00:00.000Z",
    // **74, not 90.** `max` is 75 on every row this product has ever written
    // (two factors, volume `no-distribution`), and the wire predicate refuses
    // a score above its own max — so a 90 here would be a body that could only
    // ever reach this component as `failed`. 74 clears the 73 `extreme` floor.
    score: 74,
    band: "extreme",
    max: 75,
    dominant: "tied",
  },
];

function scoredView(symbol = "NVDA"): AnomalyHistoryView {
  return {
    state: "scored",
    symbol,
    sessions: SESSIONS,
    policy: POLICY,
    disagreed: 0,
    sessionCap: 60,
  };
}

/**
 * **The same two sessions with the older one's pass disagreeing** — the state
 * no store has ever been in (Task 8.7.4, ADR 0052).
 *
 * A function rather than a spread over {@link scoredView}: that one's return is
 * the whole five-member union, so `{ ...scoredView(), sessions }` is an object
 * literal with a `sessions` key against four arms that have none, which
 * `exactOptionalPropertyTypes` reports as an excess property rather than as a
 * narrowing. Built whole instead, from the same `SESSIONS` the agreement arm
 * draws, so the two differ in exactly one field.
 */
function brokenView(): AnomalyHistoryView {
  return {
    state: "scored",
    symbol: "NVDA",
    sessions: SESSIONS.map((session, index) =>
      // The older of the two, so a reader of the failure sees that the newest
      // pass is the one every other session is compared against.
      index === SESSIONS.length - 1
        ? { ...session, policyBreak: true as const }
        : session,
    ),
    policy: POLICY,
    disagreed: 0,
    sessionCap: 60,
  };
}

describe("AnomalyHistory", () => {
  // **The fixture is a body the product can actually produce**, asserted rather
  // than assumed. This file carried `score: 90` against `max: 75` for a day —
  // a body `isAnomalyHistoryResponse` refuses outright, so three tests were
  // asserting against a state the application reaches as `failed` and never as
  // a drawn row. The guard is one line and it is what makes "every state below
  // is one the application can reach" a claim rather than a hope.
  it("is driven by a body the wire predicate accepts", () => {
    expect(
      isAnomalyHistoryResponse({
        symbol: "NVDA",
        sessions: SESSIONS,
        policy: POLICY,
        disagreed: 0,
        sessionCap: 60,
      }),
    ).toBe(true);
  });

  it("draws a row per named session, newest first", () => {
    const { container } = render(
      <AnomalyHistory symbol="NVDA" view={scoredView()} />,
    );

    // **Four `<li>` in the document and two in the accessibility tree** — the
    // held rows are `aria-hidden`, so `getAllByRole` does not see them, which
    // is the arrangement rather than a surprise: a held row is room and nothing
    // else. The arity is asserted on the markup and the content on the roles.
    expect(container.querySelectorAll("li")).toHaveLength(4);

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain("61");
    expect(rows[0]?.textContent).toContain("elevated");
    expect(rows[1]?.textContent).toContain("74");
    expect(rows[1]?.textContent).toContain("extreme");
  });

  // A listener hearing "item 1 of 4" beside a page that elsewhere ranks by
  // score would read it as a rank, and this list is newest first.
  it("is a `<ul>` rather than an `<ol>`", () => {
    const { container } = render(
      <AnomalyHistory symbol="NVDA" view={scoredView()} />,
    );

    expect(container.querySelector("ul")).not.toBeNull();
    expect(container.querySelector("ol")).toBeNull();
  });

  // **Task 8.7.6: the list does not announce when it holds nothing a listener
  // can reach.** Four held rows are `aria-hidden` and the `<ul>` announced
  // anyway, so a landmark was handed `list, 0 items` between two sentences
  // saying there is nothing — a structure promising content, immediately after
  // being told there is none.
  //
  // **Asserted through the role query rather than through the attribute**,
  // which is the nearest thing below `pnpm e2e` to what a screen reader is
  // offered: Testing Library's `*ByRole` honours `aria-hidden` on the element
  // and on its ancestors, so `queryAllByRole("list")` answers *is a list in the
  // accessibility tree* rather than *is there a `<ul>` in the markup*. The
  // markup is asserted separately, in the same test, because the held rows'
  // room is the thing that must not go with it.
  it("offers no list at all where every row is held", () => {
    // The landmark — sessions exist, none of them scored. `/securities/SPY`
    // and the other fourteen, permanently.
    const landmark = render(
      <AnomalyHistory
        symbol="SPY"
        view={{
          state: "scored",
          symbol: "SPY",
          sessions: SESSIONS.map((session) => ({
            observedAt: session.observedAt,
          })),
          policy: POLICY,
          disagreed: 0,
          sessionCap: 60,
        }}
      />,
    );

    expect(screen.queryAllByRole("list")).toHaveLength(0);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    // **And the room is still held** — four `<li>` in the markup, which is
    // what keeps the region one height. The whole defect would be repaired
    // just as well by not rendering the list, and that repair would step the
    // lower page.
    expect(landmark.container.querySelectorAll("li")).toHaveLength(4);
    landmark.unmount();

    // The four absence states, including `never-scored` — the one every gated
    // machine is permanently in and therefore the one this guard protects for
    // longest.
    for (const view of [
      { state: "loading" },
      { state: "never-scored" },
      { state: "untracked" },
      { state: "failed" },
    ] satisfies AnomalyHistoryView[]) {
      const { container, unmount } = render(
        <AnomalyHistory symbol="NVDA" view={view} />,
      );

      // Keyed on the state, so a failure names which of the four it was.
      expect({
        state: view.state,
        lists: screen.queryAllByRole("list").length,
        items: screen.queryAllByRole("listitem").length,
        markup: container.querySelectorAll("li").length,
      }).toEqual({ state: view.state, lists: 0, items: 0, markup: 4 });
      unmount();
    }
  });

  // The other half of the same rule, and the one that keeps the repair from
  // being *the list never announces*: a mixed list — two scored sessions and
  // two held rows — is still offered, with only the held rows out of the tree.
  it("still offers the list where one row is reachable", () => {
    render(<AnomalyHistory symbol="NVDA" view={scoredView()} />);

    expect(screen.queryAllByRole("list")).toHaveLength(1);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("spells the factor word, with `both` for a tie", () => {
    render(<AnomalyHistory symbol="NVDA" view={scoredView()} />);

    const rows = screen.getAllByRole("listitem");
    expect(rows[0]?.textContent).toContain("price");
    expect(rows[1]?.textContent).toContain("both");
  });

  // Story 5.4's own defect: the composite ranks a magnitude, so without a sign
  // a −9% crash and a +9% spike draw an identical row.
  it("speaks the direction where there is one and draws nothing where there is not", () => {
    render(<AnomalyHistory symbol="NVDA" view={scoredView()} />);

    const rows = screen.getAllByRole("listitem");
    expect(rows[0]?.textContent).toContain("down");
    // The second session has no stored percentile row, so there is no glyph —
    // never the `unchanged` dash, which is a figure.
    expect(rows[1]?.textContent).not.toContain("unchanged");
    expect(rows[1]?.textContent).not.toContain("up");
  });

  // Gate 1 decision 7, and the one thing a unit test can assert about it: no
  // `AnomalyBadge` anywhere. The hue half is `amber-appears-once-in-the-rail`'s.
  it("draws no band chip", () => {
    const { container } = render(
      <AnomalyHistory symbol="NVDA" view={scoredView()} />,
    );

    expect(container.querySelector('[class*="AnomalyBadge"]')).toBeNull();
  });

  // There is no per-session route, so there is no `href` for a held row's
  // `visibility: hidden` to fail to disable.
  it("carries no anchor and no live region at all", () => {
    const { container } = render(
      <AnomalyHistory symbol="NVDA" view={scoredView()} />,
    );

    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("[role='status']")).toBeNull();
    expect(container.querySelector("[aria-live]")).toBeNull();
  });

  // A record drawn under the wrong name is the one defect on this surface a
  // reader could not detect. This route re-renders rather than re-mounts.
  it("refuses a record about a different security", () => {
    render(<AnomalyHistory symbol="AMD" view={scoredView("NVDA")} />);

    expect(screen.queryByText("61")).toBeNull();
  });

  it("holds its room in every absence", () => {
    for (const view of [
      { state: "loading" },
      { state: "never-scored" },
      { state: "untracked" },
      { state: "failed" },
    ] satisfies AnomalyHistoryView[]) {
      const { container, unmount } = render(
        <AnomalyHistory symbol="NVDA" view={view} />,
      );

      // The reservation is rendered, `aria-hidden`, with four held rows in it.
      expect(container.querySelectorAll("li")).toHaveLength(4);
      expect(container.querySelector("[aria-hidden='true']")).not.toBeNull();
      unmount();
    }
  });

  // **The empty state draws the INSTRUMENT, not a blank box** (the Product
  // Owner's call, 2026-12-30). The printed scale renders for real and the
  // record does not — which is what makes it read as *the instrument is here
  // and there is nothing in it* rather than as a region nobody finished.
  //
  // jsdom computes no layout, so what this level can see is the **structure**:
  // the scale's own labels are in the tree, and the hidden-geometry wrapper
  // that used to cover them is gone. That it is visible is the probe's.
  it("draws the printed scale in every absence, behind no hidden wrapper", () => {
    for (const view of [
      { state: "loading" },
      { state: "never-scored" },
      { state: "untracked" },
      { state: "failed" },
    ] satisfies AnomalyHistoryView[]) {
      const { container, unmount } = render(
        <AnomalyHistory symbol="NVDA" view={view} />,
      );

      // **Two labels, not three.** The `0` was dropped on 2026-12-30: three
      // 16 px line boxes cannot sit on a 40 px band at their own values
      // without two of them meeting, and `0` was the one labelling no ink —
      // this region draws no baseline rule. The component's own note carries
      // the measured boxes.
      const ticks = [...container.querySelectorAll('[class*="gutterTick"]')];
      expect(ticks.map((tick) => tick.textContent)).toEqual(["100", "32"]);

      // The two-box arrangement is gone, and with it the `visibility`
      // inheritance trap that made it necessary.
      expect(container.querySelector('[class*="reserved"]')).toBeNull();
      unmount();
    }
  });

  // Gate 1's binding mitigation on keeping the region's name: `history` already
  // carries three reader-facing senses on this same screen.
  //
  // **Driven through the ABSENCE states, which are the ones that have a
  // sentence at all.** A first draft rendered the scored view — which draws no
  // prose whatever — so the one string the mitigation is about,
  // `No scored sessions to show.`, was never exercised and the test would have
  // stayed green with that sentence rewritten to say anything at all.
  // `useWaited`'s 2,000 ms floor is why the clock is faked: the sentence does
  // not render until it has elapsed, and asserting before it is asserting about
  // an empty box.
  it.each([
    ["loading", "No scored sessions to show."],
    // **Task 8.7.3: `never-scored` has its own sentence**, which is the first
    // of AC 6's three distinct absences and every gated machine's permanent
    // state. The other three are facts about the request rather than about the
    // record and keep Task 8.7.2's one sentence between them.
    ["never-scored", "Our nightly pass has never run."],
    ["untracked", "No scored sessions to show."],
    ["failed", "No scored sessions to show."],
  ] as const)(
    "draws no sentence containing the word `history` in the %s state",
    (state, sentence) => {
      vi.useFakeTimers();

      try {
        const { container } = render(
          <AnomalyHistory symbol="NVDA" view={{ state }} />,
        );

        act(() => {
          vi.advanceTimersByTime(5_000);
        });

        // The sentence is on screen — otherwise this asserts nothing.
        expect(container.textContent).toContain(sentence);
        expect(container.textContent.toLowerCase()).not.toContain("history");
      } finally {
        vi.useRealTimers();
      }
    },
  );

  // ------------------------------------------------- Task 8.7.3's two bands

  // AC 2's four clauses, drawn. The figures are checked as values in
  // `scored-sessions.test.ts`; what this level adds is that both reserved
  // bands are actually filled rather than one of them staying `aria-hidden`
  // room nobody noticed was empty.
  it("states the depth, this security's own count, the floor date and the maximum", () => {
    const { container } = render(
      <AnomalyHistory symbol="NVDA" view={scoredView()} />,
    );

    const text = container.textContent;

    expect(text).toContain(
      "Our nightly pass covers 2 sessions, the newest 2026-09-11.",
    );
    expect(text).toContain("NVDA has a score in 2 of them.");
    expect(text).toContain("Our nightly pass has not run before 2026-09-10.");
    expect(text).toContain(
      "Scored out of 75, not 100 — one of the three factors had no data.",
    );
  });

  // **The policy bound reaches the screen** (Task 8.7.4, ADR 0052). The wire
  // has carried `policyBreak` since 8.7.2 and nothing in this application read
  // it; this is the level at which *the flag reached a drawn sentence* is
  // checkable, and the state below is one no store has ever been in.
  //
  // **Both arms in one test**, because what matters is that they are different
  // sentences over the same rows: the drawn record is identical — every session
  // is drawn whether or not its pass agreed — and only the footer moves.
  it("says whether the weights and band floors held still across the record", () => {
    const agreed = render(<AnomalyHistory symbol="NVDA" view={scoredView()} />);

    expect(agreed.container.textContent).toContain(
      "Weights and band floors unchanged.",
    );
    const rowsWhileAgreed =
      agreed.container.querySelectorAll('[class*="row"]').length;
    agreed.unmount();

    const broken = render(<AnomalyHistory symbol="NVDA" view={brokenView()} />);

    expect(broken.container.textContent).toContain(
      "Weights or band floors changed.",
    );
    expect(broken.container.textContent).not.toContain(
      "Weights and band floors unchanged.",
    );

    // **The record is drawn whole, which is the half a shortened list would
    // hide.** A break is stated, never acted on by dropping a session —
    // `a-broken-session-is-counted-never-dropped`.
    expect(broken.container.querySelectorAll('[class*="row"]')).toHaveLength(
      rowsWhileAgreed,
    );
  });

  // Gate 1's binding wording, at the level a reader meets it.
  it("never says `policy` anywhere on screen", () => {
    const { container } = render(
      <AnomalyHistory symbol="NVDA" view={brokenView()} />,
    );

    expect(container.textContent.toLowerCase()).not.toContain("policy");
  });

  // **The denominator is announced** — the strip is `aria-hidden` and the rows
  // name four sessions of up to sixty, so without this band a listener is
  // handed four rows and no idea what they are four of.
  it("leaves the denominator in the accessibility tree", () => {
    const { container } = render(
      <AnomalyHistory symbol="NVDA" view={scoredView()} />,
    );

    const population = container.querySelector('[class*="population"]');
    expect(population).not.toBeNull();
    expect(population?.getAttribute("aria-hidden")).toBeNull();
  });

  // **The cut is named where the rows are** (the Product Owner's call,
  // 2026-12-31): a reader was told `17 sessions` and shown four rows with
  // nothing saying which four. It draws through `Region`'s `meta`, which is
  // the same slot `Top 10` and `Top 5 each way` already use — so it is a
  // separate export the route renders, not something the region draws.
  it("names the cut in the head slot, and falls silent with no rows", () => {
    const { container, unmount } = render(
      <AnomalyHistoryMeta symbol="NVDA" view={scoredView()} />,
    );

    expect(container.textContent).toBe("Newest 4");
    unmount();

    // `UnusualMeta`'s own rule: a bound over an empty list is a claim about a
    // selection that selected nothing.
    for (const view of [
      { state: "never-scored" },
      { state: "loading" },
    ] satisfies AnomalyHistoryView[]) {
      const empty = render(<AnomalyHistoryMeta symbol="NVDA" view={view} />);
      expect(empty.container.textContent).toBe("");
      empty.unmount();
    }

    // And a record about another security names no cut either.
    const stale = render(
      <AnomalyHistoryMeta symbol="AMD" view={scoredView("NVDA")} />,
    );
    expect(stale.container.textContent).toBe("");
  });

  // Gate 1 decision 4, and the state `/securities/SPY` is permanently in: the
  // fifteen funds are **out of population** rather than refused, and the
  // sentence is `INAPPLICABLE_REASONS`' own word verbatim.
  it("draws a landmark's own sentence and never a refusal", () => {
    const { container } = render(
      <AnomalyHistory
        symbol="SPY"
        security={{
          symbol: toTicker("SPY"),
          name: "SPDR S&P 500 ETF Trust",
          exchange: "ARCA",
          kind: "index_etf",
          sector: null,
          industry: null,
          status: "active",
          cik: null,
        }}
        view={{
          state: "scored",
          symbol: "SPY",
          sessions: SESSIONS.map((session) => ({
            observedAt: session.observedAt,
          })),
          policy: POLICY,
          disagreed: 0,
          sessionCap: 60,
        }}
      />,
    );

    const text = container.textContent;

    expect(text).toContain("Not scored · no sector to compare");
    expect(text).toContain("SPY has a score in none of them.");
    expect(text.toLowerCase()).not.toContain("refus");
    expect(text.toLowerCase()).not.toContain("history");
  });

  // An equity gets no landmark sentence even when the pass never scored it —
  // *the factors had nothing to work with* and *the question does not arise*
  // are different facts, and only the second has a reason to give.
  it("gives an equity with no scores no landmark sentence", () => {
    const { container } = render(
      <AnomalyHistory
        symbol="NVDA"
        security={{
          symbol: toTicker("NVDA"),
          name: "NVIDIA Corporation",
          exchange: "NASDAQ",
          kind: "equity",
          sector: "technology",
          industry: "Semiconductors",
          status: "active",
          cik: null,
        }}
        view={{
          state: "scored",
          symbol: "NVDA",
          sessions: SESSIONS.map((session) => ({
            observedAt: session.observedAt,
          })),
          policy: POLICY,
          disagreed: 0,
          sessionCap: 60,
        }}
      />,
    );

    expect(container.textContent).toContain(
      "NVDA has a score in none of them.",
    );
    expect(container.textContent).not.toContain("Not scored");
  });
});
