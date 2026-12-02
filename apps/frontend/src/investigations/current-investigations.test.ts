import { describe, expect, it } from "vitest";

import {
  CURRENT_INVESTIGATION_ROWS,
  INVESTIGATION_STATUS_LABEL,
} from "@marketpulse/shared";

import type { InvestigationStatus } from "@marketpulse/shared";

import { NAME_NOT_ARRIVED } from "../market/index.js";
import type { InvestigationsListView } from "../use-investigations-list.js";
import {
  NO_INVESTIGATIONS,
  RESERVED_CURRENT_INVESTIGATIONS,
  currentInvestigations,
  investigationsFailureSentence,
  withHeldInvestigationRows,
} from "./current-investigations.js";

const row = (
  id: string,
  symbol: string,
  status: InvestigationStatus = "running",
) => ({
  id,
  subjectSymbols: [symbol] as readonly [string],
  status,
  createdAt: "2026-12-02T14:00:00.000Z",
});

const NAMES = new Map([["NVDA", "NVIDIA Corporation"]]);

const loaded = (
  rows: readonly ReturnType<typeof row>[],
  total = rows.length,
): InvestigationsListView => ({ state: "loaded", rows, total });

describe("currentInvestigations", () => {
  it("is undefined while nothing has settled, so the route draws the reservation", () => {
    expect(currentInvestigations({ state: "unknown" }, NAMES)).toBeUndefined();
  });

  it("reads a loaded answer with no rows as a drawn state, not an absence", () => {
    // Every fresh process is in this state, CI permanently.
    const view = currentInvestigations(loaded([]), NAMES);

    expect(view).toStrictEqual({
      rows: [],
      claim: undefined,
      nothing: NO_INVESTIGATIONS,
      // **Not a failure**, which is the distinction Task 7.6.2 added beside
      // this one: *the process holds none* and *the list could not be read*
      // are two states, and this is the first.
      failure: undefined,
    });
  });

  it("keys each row on the investigation's own id and never on the ticker", () => {
    const view = currentInvestigations(
      loaded([row("inv-retry", "NVDA"), row("inv-first", "NVDA", "cancelled")]),
      NAMES,
    );

    expect(view?.rows.map((drawn) => drawn.rowKey)).toStrictEqual([
      "inv-retry",
      "inv-first",
    ]);
    expect(view?.rows.map((drawn) => drawn.symbol)).toStrictEqual([
      "NVDA",
      "NVDA",
    ]);
  });

  it("counts the rank off the order the route sent, never from a comparison", () => {
    const view = currentInvestigations(
      loaded([row("a", "NVDA"), row("b", "AVGO"), row("c", "CRM")]),
      NAMES,
    );

    expect(view?.rows.map((drawn) => drawn.rank)).toStrictEqual([1, 2, 3]);
  });

  it("takes every status word from the shared label map", () => {
    const statuses: readonly InvestigationStatus[] = [
      "running",
      "awaiting_user",
      "completed",
      "failed",
      "cancelled",
    ];

    const view = currentInvestigations(
      loaded(
        statuses.map((status, at) => row(`inv-${String(at)}`, "NVDA", status)),
      ),
      NAMES,
    );

    expect(view?.rows.map((drawn) => drawn.status?.word)).toStrictEqual(
      statuses.map((status) => INVESTIGATION_STATUS_LABEL[status]),
    );
  });

  it("maps each status onto a silhouette, with awaiting_user drawing queued", () => {
    const view = currentInvestigations(
      loaded([
        row("a", "NVDA", "running"),
        row("b", "NVDA", "awaiting_user"),
        row("c", "NVDA", "completed"),
        row("d", "NVDA", "failed"),
        row("e", "NVDA", "cancelled"),
      ]),
      NAMES,
    );

    expect(view?.rows.map((drawn) => drawn.status?.glyph)).toStrictEqual([
      "running",
      "queued",
      "completed",
      "failed",
      "cancelled",
    ]);
  });

  it("leaves the name as blank room when the universe has not arrived", () => {
    // The ticker is one track to the left and is already the identifier —
    // standing it in here would print it twice (Task 4.7.5's measured defect).
    const view = currentInvestigations(loaded([row("a", "AVGO")]), NAMES);

    expect(view?.rows[0]?.label).toBe(NAME_NOT_ARRIVED);
  });

  it("draws the company name where the universe has it", () => {
    const view = currentInvestigations(loaded([row("a", "NVDA")]), NAMES);

    expect(view?.rows[0]?.label).toBe("NVIDIA Corporation");
  });

  it("states a denominator when the selection cut something", () => {
    const view = currentInvestigations(
      loaded([row("a", "NVDA"), row("b", "NVDA")], 9),
      NAMES,
    );

    expect(view?.claim).toBe("Showing 2 of 9");
  });

  it("says nothing about a denominator when the list is whole", () => {
    const view = currentInvestigations(loaded([row("a", "NVDA")], 1), NAMES);

    expect(view?.claim).toBeUndefined();
  });

  it("carries no arrival key, no move and no basis", () => {
    const view = currentInvestigations(loaded([row("a", "NVDA")]), NAMES);
    const drawn = view?.rows[0];

    expect(drawn?.arrival).toBeUndefined();
    expect(drawn?.move).toBeUndefined();
    expect(drawn?.absent).toBeUndefined();
    expect(drawn?.basis).toBeUndefined();
  });
});

describe("withHeldInvestigationRows", () => {
  it("pads a short list to the region's own row count", () => {
    const view = currentInvestigations(loaded([row("a", "NVDA")]), NAMES);
    const padded = withHeldInvestigationRows(view?.rows ?? []);

    expect(padded).toHaveLength(CURRENT_INVESTIGATION_ROWS);
    expect(padded.slice(1).every((pad) => pad.held === true)).toBe(true);
  });

  it("gives every pad a distinct key and no status at all", () => {
    const padded = withHeldInvestigationRows([]);

    expect(new Set(padded.map((pad) => pad.symbol)).size).toBe(
      CURRENT_INVESTIGATION_ROWS,
    );
    expect(padded.every((pad) => pad.status === undefined)).toBe(true);
    expect(padded.map((pad) => pad.rank)).toStrictEqual([1, 2, 3, 4, 5]);
  });

  it("leaves a full list alone", () => {
    const rows = withHeldInvestigationRows([]);

    expect(withHeldInvestigationRows(rows)).toBe(rows);
  });
});

describe("RESERVED_CURRENT_INVESTIGATIONS", () => {
  it("says nothing at all, which is what tells it from a loaded empty answer", () => {
    expect(RESERVED_CURRENT_INVESTIGATIONS.nothing).toBeUndefined();
    expect(RESERVED_CURRENT_INVESTIGATIONS.claim).toBeUndefined();
    expect(RESERVED_CURRENT_INVESTIGATIONS.rows).toStrictEqual([]);
  });
});

// **The failure arm** (Task 7.6.2) — the third state, and the one whose whole
// content is words.
describe("currentInvestigations, on a failed answer", () => {
  const failed = (
    failure: "unreachable" | "answered-badly",
    retryable: boolean,
    requestId: string | null = null,
  ): InvestigationsListView => ({
    state: "failed",
    failure,
    requestId,
    retryable,
    retrying: false,
  });

  it("claims nothing about the list it could not read", () => {
    // The two absences this module already keeps apart meeting a third: a
    // region that could not read its list must not also say the process holds
    // none, and must not state a denominator over rows it never saw.
    const view = currentInvestigations(failed("unreachable", true), NAMES);

    expect(view?.rows).toStrictEqual([]);
    expect(view?.nothing).toBeUndefined();
    expect(view?.claim).toBeUndefined();
    expect(view?.failure?.retryable).toBe(true);
    expect(view?.failure?.requestId).toBeNull();
  });

  it("carries the whole correlation id where one arrived", () => {
    const view = currentInvestigations(
      failed("answered-badly", true, "0199c0de-1234-7000-8000-0123456789ab"),
      NAMES,
    );

    expect(view?.failure?.requestId).toBe(
      "0199c0de-1234-7000-8000-0123456789ab",
    );
  });

  it("says something different for each of the three failures", () => {
    const sentences = [
      investigationsFailureSentence("unreachable", true),
      investigationsFailureSentence("answered-badly", true),
      investigationsFailureSentence("answered-badly", false),
    ];

    expect(new Set(sentences).size).toBe(3);
    // **The one that is easy to leave out**: with no control on screen, a
    // reader who is not told that waiting will not help waits for a region
    // that never comes good.
    expect(sentences[2]).toContain("would produce the same answer");
  });

  it("spells its own nouns rather than the topology's", () => {
    // Both failures can be on `/` at one moment — a wholly unreachable backend
    // puts them there together — so a shared sentence would be one claim read
    // twice. `MarketTopology`'s `unreachable` sentence ends *so there is no
    // market to draw*; this one is about a list.
    for (const retryable of [true, false]) {
      for (const failure of ["unreachable", "answered-badly"] as const) {
        expect(investigationsFailureSentence(failure, retryable)).not.toContain(
          "no market to draw",
        );
      }
    }
    expect(investigationsFailureSentence("unreachable", true)).toContain(
      "we cannot say what is being investigated",
    );
  });
});
