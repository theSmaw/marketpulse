import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  CURRENT_INVESTIGATION_ROWS,
  INVESTIGATION_STATUS_LABEL,
} from "@marketpulse/shared";

import type {
  InvestigationListResponse,
  InvestigationStatus,
} from "@marketpulse/shared";

import type { ApiResult } from "../../api-client.js";
import {
  currentInvestigations,
  NO_INVESTIGATIONS,
} from "../../investigations/index.js";
import {
  toInvestigationsListView,
  toRetryingInvestigationsListView,
} from "../../use-investigations-list.js";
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

/**
 * The retry every row-drawing render is handed and none of them calls.
 *
 * It is **required** rather than optional (`MarketTopology.onRetry`'s own
 * precedent), so every render below passes it; the one place it is actually
 * pressed is the failure describe at the foot of this file, which uses a spy.
 */
const RETRY = () => undefined;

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
        onRetry={RETRY}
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
      <CurrentInvestigations
        view={read([row("inv-1", "NVDA", "failed")])}
        onRetry={RETRY}
      />,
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
        onRetry={RETRY}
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
        onRetry={RETRY}
      />,
    );

    expect(screen.getAllByRole("link", { name: "NVDA" })).toHaveLength(2);
  });

  it("pads to five rows with held pads that carry no destination", () => {
    const { container } = renderWithContext(
      <CurrentInvestigations
        view={read([row("inv-1", "NVDA", "running")])}
        onRetry={RETRY}
      />,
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
      <CurrentInvestigations view={read([])} onRetry={RETRY} />,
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
        onRetry={RETRY}
      />,
    );
    expect(cut.textContent).toContain("Showing 5 of 9");

    const { container: whole } = renderWithContext(
      <CurrentInvestigations
        view={read([row("a", "NVDA", "running")])}
        onRetry={RETRY}
      />,
    );
    expect(whole.textContent).not.toContain("Showing");
  });

  it("draws no arrival mark and no figure anywhere", () => {
    // The disc fires when a bar arrives for a security, and this row's subject
    // is a run — `currentInvestigations` sends no arrival key at all.
    const { container } = renderWithContext(
      <CurrentInvestigations
        view={read([row("inv-1", "NVDA", "running")])}
        onRetry={RETRY}
      />,
    );

    expect(container.querySelectorAll("[data-arrival]")).toHaveLength(0);
    expect(container.textContent).not.toContain("%");
  });
});

// **The region owning its own failure** (Task 7.6.2), which is the treatment
// `Market topology` established as the only other region on this screen that
// fetches its own data rather than reading the shared overview frame.
//
// Every view below is **produced** through the two shipped transitions —
// `toInvestigationsListView` from a real `ApiResult`, then
// `currentInvestigations` — rather than typed as a literal, which is this
// screen's own rule since Task 4.5.5: a test then holds a state the
// application can reach rather than one somebody wrote down.
describe("CurrentInvestigations, when the list could not be read", () => {
  const REQUEST_ID = "0199c0de-1234-7000-8000-0123456789ab";

  /** One of the client's seven outcomes, all the way to a drawn view. */
  const failed = (result: ApiResult<InvestigationListResponse>) => {
    const view = currentInvestigations(
      toInvestigationsListView({ state: "unknown" }, result),
      NAMES,
    );
    if (view === undefined) throw new Error("a failure is never undefined");
    return view;
  };

  const UNREACHABLE = failed({
    outcome: "unreachable",
    cause: new TypeError("Failed to fetch"),
  });
  const SERVICE_UNAVAILABLE = failed({
    outcome: "api-error",
    status: 503,
    requestId: REQUEST_ID,
    error: {
      code: "SERVICE_UNAVAILABLE",
      message: "Market data is temporarily unavailable. Try again shortly.",
      requestId: REQUEST_ID,
    },
  });
  const NOT_THIS_SERVICE = failed({
    outcome: "unreadable-body",
    status: 200,
    requestId: null,
  });

  it("says what it could not do, and offers the repair, when nothing answered", () => {
    renderWithContext(
      <CurrentInvestigations view={UNREACHABLE} onRetry={RETRY} />,
    );

    expect(
      screen.getByText(/Nothing answered at the service’s address/u)
        .textContent,
    ).toContain("we cannot say what is being investigated");
    // No id, because nothing arrived to carry one.
    expect(screen.queryByText(/^Reference/u)).toBeNull();
  });

  it("names its own subject on the control, because the topology's is on the same screen", () => {
    // A wholly unreachable backend puts two `Try again` controls on `/`, and
    // before Task 2.14.7's finding both read *Try again, button*.
    renderWithContext(
      <CurrentInvestigations view={UNREACHABLE} onRetry={RETRY} />,
    );

    expect(
      screen.getByRole("button", { name: "Try again — current investigations" })
        .textContent,
    ).toBe("Try again");
  });

  it("calls the handler it was given, once, when the control is pressed", () => {
    const retry = vi.fn();
    renderWithContext(
      <CurrentInvestigations view={UNREACHABLE} onRetry={retry} />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Try again — current investigations",
      }),
    );

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("quotes the whole correlation id, labelled, when the service answered", () => {
    renderWithContext(
      <CurrentInvestigations view={SERVICE_UNAVAILABLE} onRetry={RETRY} />,
    );

    expect(screen.getByText(REQUEST_ID).textContent).toBe(REQUEST_ID);
    expect(
      screen.getByText(/could not reach the list of investigations/u)
        .textContent,
    ).toContain("This is usually brief");
  });

  it("offers no control where trying again would produce the same answer, and says so", () => {
    // A 200 that is not this contract — a static host answering `index.html`,
    // or a bundle meeting a gateway that ranks differently. Waiting does not
    // change what is deployed there, and a reader who is not told that waits
    // for a region that never comes good.
    renderWithContext(
      <CurrentInvestigations view={NOT_THIS_SERVICE} onRetry={RETRY} />,
    );

    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText(/it was not this service/u).textContent).toContain(
      "Trying again now would produce the same answer",
    );
  });

  it("says `Trying again…` while a retry is in flight, on the same control", () => {
    const retrying = currentInvestigations(
      toRetryingInvestigationsListView(
        toInvestigationsListView(
          { state: "unknown" },
          { outcome: "timeout", timeoutMs: 5_000 },
        ),
      ),
      NAMES,
    );
    if (retrying === undefined) throw new Error("a failure is never undefined");

    renderWithContext(
      <CurrentInvestigations view={retrying} onRetry={RETRY} />,
    );

    // Not disabled, which is the decision rather than an omission: a disabled
    // button loses focus in every browser, and the hook supersedes its own
    // request anyway.
    const control = screen.getByRole("button", {
      name: "Trying again… — current investigations",
    });
    expect(control.textContent).toBe("Trying again…");
    expect(control.hasAttribute("disabled")).toBe(false);
  });

  it("claims nothing about the list it could not read", () => {
    // The two absences Task 7.6.1 had to keep apart meeting a third: a region
    // that could not read its list must not also say the process holds none,
    // and must not state a denominator over rows it never saw.
    const { container } = renderWithContext(
      <CurrentInvestigations view={UNREACHABLE} onRetry={RETRY} />,
    );

    expect(screen.queryByText(NO_INVESTIGATIONS)).toBeNull();
    expect(container.textContent).not.toContain("Showing");
    // The held geometry is behind it, out of the accessibility tree: no row
    // reaches a listener and no pad carries a destination.
    expect(container.querySelectorAll("li")).toHaveLength(
      CURRENT_INVESTIGATION_ROWS,
    );
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(container.querySelectorAll("a")).toHaveLength(0);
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
