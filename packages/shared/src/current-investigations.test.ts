import { describe, expect, it } from "vitest";

import {
  CURRENT_INVESTIGATION_ROWS,
  IN_FLIGHT_INVESTIGATION_STATUSES,
  isCurrentInvestigationOrder,
  isInFlightInvestigation,
  selectCurrentInvestigations,
} from "./current-investigations.js";

import type { RankableInvestigation } from "./current-investigations.js";
import type { InvestigationStatus } from "./investigation.js";

const AS_OF = new Date("2026-12-02T15:00:00Z");

const row = (
  id: string,
  status: InvestigationStatus,
  createdAt: string,
): RankableInvestigation => ({
  id,
  status,
  createdAt: new Date(createdAt),
});

const ids = (rows: readonly RankableInvestigation[]): readonly string[] =>
  rows.map((investigation) => investigation.id);

describe("isInFlightInvestigation", () => {
  it("is true for running and for awaiting_user, and false for the terminal three", () => {
    expect(isInFlightInvestigation("running")).toBe(true);
    expect(isInFlightInvestigation("awaiting_user")).toBe(true);
    expect(isInFlightInvestigation("completed")).toBe(false);
    expect(isInFlightInvestigation("failed")).toBe(false);
    expect(isInFlightInvestigation("cancelled")).toBe(false);
  });

  it("agrees with the exported vocabulary", () => {
    expect([...IN_FLIGHT_INVESTIGATION_STATUSES]).toStrictEqual([
      "running",
      "awaiting_user",
    ]);
  });
});

describe("selectCurrentInvestigations", () => {
  it("puts every running investigation before every terminal one", () => {
    // The newest row here is COMPLETED and the oldest is RUNNING, so a rule
    // that only sorted by instant would invert this.
    const rows = [
      row("a", "completed", "2026-12-02T14:50:00Z"),
      row("b", "running", "2026-12-02T14:00:00Z"),
      row("c", "failed", "2026-12-02T14:40:00Z"),
      row("d", "awaiting_user", "2026-12-02T13:00:00Z"),
    ];

    const selected = selectCurrentInvestigations(rows, {
      asOf: AS_OF,
      limit: CURRENT_INVESTIGATION_ROWS,
    });

    expect(ids(selected.rows)).toStrictEqual(["b", "d", "a", "c"]);
  });

  it("orders by createdAt descending within each class", () => {
    const rows = [
      row("old", "running", "2026-12-02T10:00:00Z"),
      row("new", "running", "2026-12-02T14:00:00Z"),
      row("mid", "running", "2026-12-02T12:00:00Z"),
    ];

    expect(
      ids(selectCurrentInvestigations(rows, { asOf: AS_OF, limit: 5 }).rows),
    ).toStrictEqual(["new", "mid", "old"]);
  });

  it("breaks a same-instant tie on the id, so the order is total and stable", () => {
    // Two presses inside one millisecond is routine: Story 7.2 measured the
    // whole six-step pipeline at p50 32.0 ms.
    const rows = [
      row("inv-c", "running", "2026-12-02T14:00:00Z"),
      row("inv-a", "running", "2026-12-02T14:00:00Z"),
      row("inv-b", "running", "2026-12-02T14:00:00Z"),
    ];

    const first = selectCurrentInvestigations(rows, { asOf: AS_OF, limit: 5 });
    const again = selectCurrentInvestigations([...rows].reverse(), {
      asOf: AS_OF,
      limit: 5,
    });

    expect(ids(first.rows)).toStrictEqual(["inv-a", "inv-b", "inv-c"]);
    expect(ids(again.rows)).toStrictEqual(ids(first.rows));
  });

  it("caps the rows and reports the population they were selected from", () => {
    const rows = Array.from({ length: 9 }, (_unused, at) =>
      row(`inv-${String(at)}`, "completed", `2026-12-02T0${String(at)}:00:00Z`),
    );

    const selected = selectCurrentInvestigations(rows, {
      asOf: AS_OF,
      limit: CURRENT_INVESTIGATION_ROWS,
    });

    expect(selected.rows).toHaveLength(5);
    expect(selected.total).toBe(9);
  });

  it("keeps the five NEWEST of nine, not the first five it was handed", () => {
    const rows = [
      row("oldest", "completed", "2026-12-02T09:00:00Z"),
      row("a", "completed", "2026-12-02T10:00:00Z"),
      row("b", "completed", "2026-12-02T11:00:00Z"),
      row("c", "completed", "2026-12-02T12:00:00Z"),
      row("d", "completed", "2026-12-02T13:00:00Z"),
      row("e", "completed", "2026-12-02T14:00:00Z"),
    ];

    expect(
      ids(selectCurrentInvestigations(rows, { asOf: AS_OF, limit: 5 }).rows),
    ).toStrictEqual(["e", "d", "c", "b", "a"]);
  });

  it("reports a total equal to the row count when nothing was cut", () => {
    const rows = [row("a", "running", "2026-12-02T14:00:00Z")];
    const selected = selectCurrentInvestigations(rows, {
      asOf: AS_OF,
      limit: 5,
    });

    expect(selected.total).toBe(1);
    expect(selected.rows).toHaveLength(1);
  });

  it("answers no rows and a zero total for an empty store", () => {
    expect(
      selectCurrentInvestigations([], { asOf: AS_OF, limit: 5 }),
    ).toStrictEqual({ rows: [], total: 0 });
  });

  it("excludes an investigation created after the as-of instant", () => {
    // Invariant 4 at the grain of this read: a replayed list must not return a
    // run that had not started yet at the instant it claims to describe.
    const rows = [
      row("before", "running", "2026-12-02T14:00:00Z"),
      row("after", "running", "2026-12-02T16:00:00Z"),
    ];

    const selected = selectCurrentInvestigations(rows, {
      asOf: AS_OF,
      limit: 5,
    });

    expect(ids(selected.rows)).toStrictEqual(["before"]);
    expect(selected.total).toBe(1);
  });

  it("includes one created exactly at the as-of instant", () => {
    const rows = [row("at", "running", AS_OF.toISOString())];

    expect(
      ids(selectCurrentInvestigations(rows, { asOf: AS_OF, limit: 5 }).rows),
    ).toStrictEqual(["at"]);
  });

  it("does not disturb the array it was given", () => {
    // `InvestigationStore.list()` is oldest-first insertion order and has an
    // existing caller — `POST /investigations`' second-press idempotency scan.
    const rows = [
      row("a", "completed", "2026-12-02T10:00:00Z"),
      row("b", "running", "2026-12-02T09:00:00Z"),
    ];

    selectCurrentInvestigations(rows, { asOf: AS_OF, limit: 5 });

    expect(ids(rows)).toStrictEqual(["a", "b"]);
  });
});

describe("isCurrentInvestigationOrder", () => {
  it("is true for the order the selection produces", () => {
    const rows = [
      row("a", "running", "2026-12-02T14:00:00Z"),
      row("b", "completed", "2026-12-02T14:50:00Z"),
    ];

    expect(
      isCurrentInvestigationOrder(
        selectCurrentInvestigations(rows, { asOf: AS_OF, limit: 5 }).rows,
      ),
    ).toBe(true);
  });

  it("is false for a terminal row above a running one", () => {
    expect(
      isCurrentInvestigationOrder([
        row("b", "completed", "2026-12-02T14:50:00Z"),
        row("a", "running", "2026-12-02T14:00:00Z"),
      ]),
    ).toBe(false);
  });

  it("is false for an older row above a newer one in the same class", () => {
    expect(
      isCurrentInvestigationOrder([
        row("a", "running", "2026-12-02T10:00:00Z"),
        row("b", "running", "2026-12-02T14:00:00Z"),
      ]),
    ).toBe(false);
  });

  it("is true for an empty list and for one row", () => {
    expect(isCurrentInvestigationOrder([])).toBe(true);
    expect(
      isCurrentInvestigationOrder([
        row("a", "running", "2026-12-02T10:00:00Z"),
      ]),
    ).toBe(true);
  });
});
