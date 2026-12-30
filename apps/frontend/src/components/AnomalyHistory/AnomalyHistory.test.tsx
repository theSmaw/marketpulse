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
  type AnomalyHistoryPolicyPayload,
  type AnomalyHistorySessionPayload,
} from "@marketpulse/shared";

import { AnomalyHistory } from "./AnomalyHistory.js";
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
  it.each(["loading", "never-scored", "untracked", "failed"] as const)(
    "draws no sentence containing the word `history` in the %s state",
    (state) => {
      vi.useFakeTimers();

      try {
        const { container } = render(
          <AnomalyHistory symbol="NVDA" view={{ state }} />,
        );

        act(() => {
          vi.advanceTimersByTime(5_000);
        });

        // The sentence is on screen — otherwise this asserts nothing.
        expect(container.textContent).toContain("No scored sessions to show.");
        expect(container.textContent.toLowerCase()).not.toContain("history");
      } finally {
        vi.useRealTimers();
      }
    },
  );
});
