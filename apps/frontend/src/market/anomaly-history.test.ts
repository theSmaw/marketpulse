import { describe, expect, it } from "vitest";

import type { AnomalyHistorySessionPayload } from "@marketpulse/shared";

import {
  ANOMALY_HISTORY_ROWS,
  ANOMALY_HISTORY_SLOTS,
  LADDER_LEFT_LABEL_MAX,
  RESERVED_ANOMALY_HISTORY,
  anomalyHistory,
} from "./anomaly-history.js";

const FLOOR = 32;

/** A session's close, counted back from 2026-09-11 in whole days. */
function at(daysBack: number): string {
  return new Date(
    Date.UTC(2026, 8, 11, 20, 0, 0) - daysBack * 24 * 60 * 60 * 1000,
  ).toISOString();
}

function scored(
  daysBack: number,
  score: number,
  extra: Partial<AnomalyHistorySessionPayload> = {},
): AnomalyHistorySessionPayload {
  return {
    observedAt: at(daysBack),
    score,
    band: "elevated",
    max: 75,
    dominant: "price",
    ...extra,
  };
}

describe("anomalyHistory", () => {
  it("holds the reservation where nothing has been scored", () => {
    expect(anomalyHistory([], FLOOR)).toBe(RESERVED_ANOMALY_HISTORY);
    expect(RESERVED_ANOMALY_HISTORY.nothing).toBe(true);
    expect(RESERVED_ANOMALY_HISTORY.slots).toHaveLength(ANOMALY_HISTORY_SLOTS);
    expect(RESERVED_ANOMALY_HISTORY.rows).toHaveLength(ANOMALY_HISTORY_ROWS);
    expect(RESERVED_ANOMALY_HISTORY.rows.every((row) => row.held)).toBe(true);
  });

  // The frame is the baseline window, not the record's own length. See the
  // module's header for why that is drawn rather than sized away.
  it("always draws the same number of slots, however deep the record", () => {
    for (const depth of [1, 17, 60, 90]) {
      const sessions = Array.from({ length: depth }, (_, index) =>
        scored(index, 40),
      );
      expect(anomalyHistory(sessions, FLOOR).slots).toHaveLength(
        ANOMALY_HISTORY_SLOTS,
      );
    }
  });

  it("fills the right-hand end of the frame and leaves the left absent", () => {
    const view = anomalyHistory([scored(0, 61), scored(1, 44)], FLOOR);

    const kinds = view.slots.map((slot) => slot.kind);
    expect(kinds.slice(0, ANOMALY_HISTORY_SLOTS - 2)).toEqual(
      Array.from({ length: ANOMALY_HISTORY_SLOTS - 2 }, () => "absent"),
    );
    expect(kinds.slice(-2)).toEqual(["bar", "bar"]);
  });

  // Oldest left, newest right — the wire is newest-first, and the reversal
  // happens once.
  it("draws the record oldest-left", () => {
    const view = anomalyHistory([scored(0, 61), scored(1, 44)], FLOOR);
    const drawn = view.slots.slice(-2);

    expect(drawn[0]?.height).toBe(44);
    expect(drawn[1]?.height).toBe(61);
  });

  it("takes the newest where the record is deeper than the frame", () => {
    const sessions = Array.from({ length: 80 }, (_, index) =>
      scored(index, index),
    );
    const view = anomalyHistory(sessions, FLOOR);

    // Newest first on the wire means index 0 is the newest, which draws last.
    expect(view.slots[ANOMALY_HISTORY_SLOTS - 1]?.height).toBe(0);
    expect(view.slots[0]?.height).toBe(ANOMALY_HISTORY_SLOTS - 1);
    expect(view.recordBeginsAt).toBe(0);
  });

  // The four per-column states, each a different drawing rather than a
  // different value of one.
  it("tells a scored zero from a session that was not scored", () => {
    const view = anomalyHistory([scored(0, 0), { observedAt: at(1) }], FLOOR);
    const drawn = view.slots.slice(-2);

    expect(drawn[0]?.kind).toBe("unscored");
    expect(drawn[1]?.kind).toBe("zero");
  });

  it("names the four newest SCORED sessions and marks their own columns", () => {
    const sessions = [
      scored(0, 61),
      { observedAt: at(1) },
      scored(2, 44),
      scored(3, 30),
      scored(4, 20),
      scored(5, 10),
    ];
    const view = anomalyHistory(sessions, FLOOR);

    expect(view.rows.map((row) => row.score)).toEqual(["61", "44", "30", "20"]);
    // The ticked columns are exactly those four, and the unscored session in
    // among them is not one of them.
    const ticked = view.slots.filter((slot) => slot.named);
    expect(ticked).toHaveLength(4);
    expect(ticked.every((slot) => slot.kind === "bar")).toBe(true);
  });

  it("pads a short list with held rows and keeps the arity", () => {
    const view = anomalyHistory([scored(0, 61)], FLOOR);

    expect(view.rows).toHaveLength(ANOMALY_HISTORY_ROWS);
    expect(view.rows[0]?.held).toBe(false);
    expect(view.rows.slice(1).every((row) => row.held)).toBe(true);
    // A held row carries no figure and no date a reader could read.
    expect(view.rows[1]?.score).toBeUndefined();
    expect(view.rows[1]?.band).toBeUndefined();
  });

  it("draws four held rows where every session was unscored", () => {
    const view = anomalyHistory(
      [{ observedAt: at(0) }, { observedAt: at(1) }],
      FLOOR,
    );

    expect(view.rows.every((row) => row.held)).toBe(true);
    expect(view.slots.slice(-2).every((slot) => slot.kind === "unscored")).toBe(
      true,
    );
    // And it is NOT the reservation: the strip carries real descenders.
    expect(view.nothing).toBe(false);
  });

  // **Both ends only once the record reaches the left half of the frame.** At
  // 60 slots that is 30 sessions; fewer, and the left label would be pushed
  // right into its twin. See `LADDER_LEFT_LABEL_MAX`.
  it("names both ends of the ladder with real session dates", () => {
    const deep = Array.from({ length: 40 }, (_, index) => scored(index, 40));
    const view = anomalyHistory(deep, FLOOR);

    expect(view.newest).toBe("Sep 11");
    expect(view.oldest).toBeDefined();
    expect(view.oldest).not.toBe(view.newest);
    expect(view.recordBeginsAt).toBeLessThanOrEqual(LADDER_LEFT_LABEL_MAX);
  });

  // **The defect this rule exists for, and it is backwards from the obvious
  // one: the EMPTIER the store, the further right the left label is pushed.**
  // Measured on review before the rule existed — 8 px of overlap at 768 and
  // 11 px at 390 with 17 of 60 sessions (`Aug 21Sep 11`).
  it("withholds the left label while the record begins past the midpoint", () => {
    const seventeen = Array.from({ length: 17 }, (_, index) =>
      scored(index, 40),
    );
    const view = anomalyHistory(seventeen, FLOOR);

    expect(view.recordBeginsAt).toBeGreaterThan(LADDER_LEFT_LABEL_MAX);
    expect(view.oldest).toBeUndefined();
    // The right-hand end is unaffected: the record's newest session is still
    // named, which is what makes the suppression a cost rather than a loss.
    expect(view.newest).toBe("Sep 11");
  });

  // **Never the same date twice.** One drawn session has one date, and a ladder
  // naming both of its ends would print it at both ends — which review measured
  // at `left: 98.3%`, 38 px outside the box, `scrollWidth 473` against
  // `clientWidth 451`.
  it("draws one label, not two identical ones, for a single session", () => {
    const view = anomalyHistory([scored(0, 61)], FLOOR);

    expect(view.newest).toBe("Sep 11");
    expect(view.oldest).toBeUndefined();
  });

  // The boundary itself, so the rule is `>` rather than `>=` on purpose: a
  // record beginning exactly at the midpoint still prints both ends, because
  // two labels narrower than half the frame cannot meet there.
  it("prints the left label at exactly the midpoint", () => {
    const half = Array.from({ length: ANOMALY_HISTORY_SLOTS / 2 }, (_, index) =>
      scored(index, 40),
    );
    const view = anomalyHistory(half, FLOOR);

    expect(view.recordBeginsAt).toBe(LADDER_LEFT_LABEL_MAX);
    expect(view.oldest).toBeDefined();
  });

  it("places the record's left edge where the drawn columns begin", () => {
    const view = anomalyHistory([scored(0, 61)], FLOOR);

    expect(view.recordBeginsAt).toBeCloseTo(
      ((ANOMALY_HISTORY_SLOTS - 1) / ANOMALY_HISTORY_SLOTS) * 100,
    );
  });

  // *Absent* and *unchanged* are different claims: a direction this product
  // did not store draws no glyph at all, never the `unchanged` dash.
  it("carries a direction where there is one and nothing where there is not", () => {
    const view = anomalyHistory(
      [scored(0, 61, { direction: "negative" }), scored(1, 44)],
      FLOOR,
    );

    expect(view.rows[0]?.direction).toBe("negative");
    expect(view.rows[1]?.direction).toBeUndefined();
  });

  it("says `both` where two contributions tied", () => {
    const view = anomalyHistory([scored(0, 40, { dominant: "tied" })], FLOOR);
    expect(view.rows[0]?.factor).toBe("both");
  });

  it("draws the band as a lowercase word", () => {
    const view = anomalyHistory([scored(0, 90, { band: "extreme" })], FLOOR);
    expect(view.rows[0]?.band).toBe("extreme");
  });

  // The producer's figure, never this bundle's constant.
  it("carries the pass's own elevated floor through", () => {
    expect(anomalyHistory([scored(0, 61)], 29).elevatedFloor).toBe(29);
  });
});
