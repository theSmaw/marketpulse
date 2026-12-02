import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  CURRENT_INVESTIGATION_ROWS,
  INVESTIGATION_STATUS_LABEL,
} from "@marketpulse/shared";

import type { InvestigationStatus } from "@marketpulse/shared";

import {
  currentInvestigations,
  NO_INVESTIGATIONS,
} from "../../investigations/index.js";
import { SAY_NOTHING_ARRIVED_AFTER_MS } from "../MarketProxyStrip/use-waited.js";
// The rows carry ticker links, so these render under a router.
import { renderWithContext } from "../../test-render.js";
import {
  CurrentInvestigations,
  CurrentInvestigationsReservation,
} from "./CurrentInvestigations.js";

// **What this level cannot see**, stated before anything is asserted, because
// this region's geometric decisions are the ones jsdom has no instrument for:
// it applies no stylesheet and computes no layout, so the 76 px status track,
// the two restated track lists, and *the region is one height whether it draws
// zero rows or five* are all invisible here. Those are `pnpm probe`'s and Task
// 7.6.3's.
//
// It also cannot see **colour**, structurally (`getTokens()` throws with no
// stylesheet applied) — which matters less here than anywhere else on this
// screen, because this row spends none: the status is a word and a silhouette,
// and that is the whole encoding.
//
// What it CAN see is the markup the accessibility tree is built from, which is
// where this region's two most expensive decisions live: **the link's
// accessible name is the bare ticker** with the status word in a sibling cell,
// and **two investigations of one security are two rows** keyed on their own
// ids.

const row = (
  id: string,
  symbol: string,
  status: InvestigationStatus,
  createdAt = "2026-12-02T14:00:00.000Z",
) => ({ id, subjectSymbols: [symbol] as readonly [string], status, createdAt });

const NAMES = new Map([
  ["NVDA", "NVIDIA Corporation"],
  ["AVGO", "Broadcom Inc."],
]);

/** The shipped reader, so a test holds a state the application can reach. */
const read = (rows: readonly ReturnType<typeof row>[], total = rows.length) => {
  const view = currentInvestigations({ state: "loaded", rows, total }, NAMES);
  if (view === undefined) throw new Error("a loaded answer is never undefined");
  return view;
};

describe("CurrentInvestigations", () => {
  it("draws one row per investigation, with its ticker and its status word", () => {
    renderWithContext(
      <CurrentInvestigations
        view={read([
          row("inv-1", "NVDA", "running"),
          row("inv-2", "AVGO", "completed"),
        ])}
      />,
    );

    const list = screen.getByRole("list", { name: "Current investigations" });
    const rows = within(list).getAllByRole("listitem");

    // Five `<li>` in the DOM — two real and three pads — but the pads are
    // `aria-hidden`, so a listener is handed two. `getAllByRole` honours that.
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain("NVDA");
    expect(rows[0]?.textContent).toContain(INVESTIGATION_STATUS_LABEL.running);
    expect(rows[1]?.textContent).toContain("AVGO");
    expect(rows[1]?.textContent).toContain(
      INVESTIGATION_STATUS_LABEL.completed,
    );
  });

  it("gives the link the bare ticker as its accessible name, with the status in a sibling cell", () => {
    // AC-level: `NVDA, link` — never `NVDA Running, link`, which is what a
    // status drawn inside the anchor would produce, on a name that changes
    // under a reader every time the run's state does.
    renderWithContext(
      <CurrentInvestigations view={read([row("inv-1", "NVDA", "failed")])} />,
    );

    const link = screen.getByRole("link", { name: "NVDA" });
    expect(link.getAttribute("href")).toBe("/securities/NVDA");
    expect(link.textContent).toBe("NVDA");
    expect(link.textContent).not.toContain(INVESTIGATION_STATUS_LABEL.failed);

    // And the word is on the row, outside the link.
    const listRow = link.closest("li");
    expect(listRow?.textContent).toContain(INVESTIGATION_STATUS_LABEL.failed);
  });

  it("spells every status word from the shared label map and never a synonym", () => {
    renderWithContext(
      <CurrentInvestigations
        view={read([
          row("a", "NVDA", "running"),
          row("b", "NVDA", "completed"),
          row("c", "NVDA", "failed"),
          row("d", "NVDA", "cancelled"),
          row("e", "NVDA", "awaiting_user"),
        ])}
      />,
    );

    const list = screen.getByRole("list", { name: "Current investigations" });
    const text = list.textContent;

    for (const status of [
      "running",
      "completed",
      "failed",
      "cancelled",
      "awaiting_user",
    ] as const) {
      expect(text).toContain(INVESTIGATION_STATUS_LABEL[status]);
    }
  });

  it("draws two investigations of ONE security as two rows", () => {
    // Story 7.6's Gate 1: a cancelled run and its retry are different
    // entities, keyed on their own ids and never deduplicated by ticker.
    renderWithContext(
      <CurrentInvestigations
        view={read([
          row("inv-retry", "NVDA", "running"),
          row("inv-first", "NVDA", "cancelled"),
        ])}
      />,
    );

    expect(screen.getAllByRole("link", { name: "NVDA" })).toHaveLength(2);
  });

  it("pads to five rows with held pads that carry no destination", () => {
    const { container } = renderWithContext(
      <CurrentInvestigations view={read([row("inv-1", "NVDA", "running")])} />,
    );

    // The geometry: five `<li>` whatever the answer held.
    expect(container.querySelectorAll("li")).toHaveLength(
      CURRENT_INVESTIGATION_ROWS,
    );
    // The accessibility tree: one row and one link. A pad with an `href` was a
    // shipped defect on this component once already, in the quiet group —
    // `visibility: hidden` and `aria-hidden` do nothing whatever to an `href`.
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(container.querySelectorAll("a")).toHaveLength(1);
  });

  it("says so when the process holds none, over five held pads", () => {
    const { container } = renderWithContext(
      <CurrentInvestigations view={read([])} />,
    );

    expect(screen.getByText(NO_INVESTIGATIONS).textContent).toBe(
      NO_INVESTIGATIONS,
    );
    expect(container.querySelectorAll("li")).toHaveLength(
      CURRENT_INVESTIGATION_ROWS,
    );
    expect(container.querySelectorAll("a")).toHaveLength(0);
    // No `<ol>` at all when nothing is ranked would be `RankedList`'s own rule
    // — here every row the route sends carries a position, so the list exists
    // and holds only pads.
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("states its own denominator only when the selection cut something", () => {
    const { container: cut } = renderWithContext(
      <CurrentInvestigations
        view={read(
          [
            row("a", "NVDA", "running"),
            row("b", "AVGO", "running"),
            row("c", "NVDA", "completed"),
            row("d", "AVGO", "completed"),
            row("e", "NVDA", "failed"),
          ],
          9,
        )}
      />,
    );
    expect(cut.textContent).toContain("Showing 5 of 9");

    const { container: whole } = renderWithContext(
      <CurrentInvestigations view={read([row("a", "NVDA", "running")])} />,
    );
    expect(whole.textContent).not.toContain("Showing");
  });

  it("draws no arrival mark and no figure anywhere", () => {
    // The disc fires when a bar arrives for a security, and this row's subject
    // is a run — `currentInvestigations` sends no arrival key at all.
    const { container } = renderWithContext(
      <CurrentInvestigations view={read([row("inv-1", "NVDA", "running")])} />,
    );

    expect(container.querySelectorAll("[data-arrival]")).toHaveLength(0);
    expect(container.textContent).not.toContain("%");
  });
});

describe("CurrentInvestigationsReservation", () => {
  it("holds the geometry invisibly and says nothing before the floor elapses", () => {
    const { container } = renderWithContext(
      <CurrentInvestigationsReservation />,
    );

    expect(container.querySelectorAll("li")).toHaveLength(
      CURRENT_INVESTIGATION_ROWS,
    );
    expect(screen.queryByText(NO_INVESTIGATIONS)).toBeNull();
  });

  it("says so once the floor has elapsed", () => {
    vi.useFakeTimers();
    try {
      renderWithContext(<CurrentInvestigationsReservation />);

      act(() => {
        vi.advanceTimersByTime(SAY_NOTHING_ARRIVED_AFTER_MS + 1);
      });

      expect(screen.getByText(NO_INVESTIGATIONS).textContent).toBe(
        NO_INVESTIGATIONS,
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
