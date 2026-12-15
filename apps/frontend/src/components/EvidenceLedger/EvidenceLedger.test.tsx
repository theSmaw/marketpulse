// `EvidenceLedger`, driven by views built through the **real** chain — the mint,
// `toWireFinding`, the real decoder and the real reducer (`evidence-fixtures.ts`
// does all four). Nothing below hand-types a wire object, which is this task's
// own Done-when 4 and this repository's standing "collapse through the real
// transition" convention: a fixture nobody could receive is a test about
// nothing.
//
// What this level CANNOT see, per this repo's standing rule: colour (no
// stylesheet is applied here, so `getTokens()` throws by construction) and
// layout. The monospace face, the full-width reference and the card's own height
// are `pnpm probe`'s, which is Task 8.2.4's.

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  describeEvidenceAbsence,
  describeEvidenceSource,
} from "@marketpulse/shared";

import {
  BREADTH_EVIDENCE,
  FULL_EVIDENCE,
  REFUSAL_EVIDENCE,
} from "../../investigations/index.js";
import { EvidenceLedger } from "./EvidenceLedger.js";

const cards = (container: HTMLElement) =>
  container.querySelectorAll('[data-evidence="item"]');

describe("EvidenceLedger — the evidenced arm", () => {
  it("draws every field a FULL item carries", () => {
    const { container } = render(
      <EvidenceLedger evidence={FULL_EVIDENCE} label="Measure price anomaly" />,
    );

    expect(cards(container)).toHaveLength(2);

    const [first] = cards(container);
    if (first === undefined) throw new Error("expected a first card");
    const card = within(first as HTMLElement);

    // The kind is a LABEL rather than a label/value pair — there is no `KIND`
    // term anywhere, which is the half a next author would add by habit.
    expect(card.getByText("OBSERVED")).toBeTruthy();
    expect(card.queryByText("Kind")).toBeNull();

    expect(card.getByText("Security")).toBeTruthy();
    expect(card.getByText("NVDA")).toBeTruthy();
    expect(card.getByText("Source")).toBeTruthy();
    expect(
      card.getByText(describeEvidenceSource("trailing-window")),
    ).toBeTruthy();
    expect(card.getByText("Observed")).toBeTruthy();
    expect(card.getByText("Retrieved")).toBeTruthy();
    expect(card.getByText("Reference")).toBeTruthy();
    expect(card.getByText("trailing-window:NVDA")).toBeTruthy();

    // The second item is the calculated one, and it is the only one with a
    // method — so the two cards differ in their field set, not only in values.
    const [, second] = cards(container);
    if (second === undefined) throw new Error("expected a second card");
    const metric = within(second as HTMLElement);
    expect(metric.getByText("CALCULATED")).toBeTruthy();
    expect(metric.getByText("Method")).toBeTruthy();
    expect(metric.getByText("returnPercentile")).toBeTruthy();
  });

  it("omits every field a SPARSE item does not carry — no cell, no dash (AC 3, AC 5)", () => {
    // The real breadth item from Task 8.2.1's own transcript: `kind`, `source`,
    // `retrievedAt`, `rawData` and nothing else. Three absences in one item, and
    // the absent `security` is AC 5 exactly — a count over the tracked equities
    // has no subject.
    const { container } = render(
      <EvidenceLedger
        evidence={BREADTH_EVIDENCE}
        label="Measure market breadth"
      />,
    );

    expect(cards(container)).toHaveLength(1);

    expect(screen.queryByText("Security")).toBeNull();
    expect(screen.queryByText("Method")).toBeNull();
    expect(screen.queryByText("Observed")).toBeNull();

    // Present, and through the one shared mapper rather than per-card prose
    // (AC 7).
    expect(
      screen.getByText(describeEvidenceSource("market-overview-pass")),
    ).toBeTruthy();
    expect(screen.getByText("Retrieved")).toBeTruthy();

    // **And no dash anywhere**, which is the half AC 3's own wording is about:
    // a `—` where an instant would go asserts something, and this product has
    // already paid for that once in the composite ledger.
    expect(container.textContent).not.toContain("—");
    expect(container.textContent).not.toContain("–");
  });

  it("shows `rawData` verbatim and never as a link (AC 6)", () => {
    const { container } = render(
      <EvidenceLedger
        evidence={BREADTH_EVIDENCE}
        label="Measure market breadth"
      />,
    );

    const reference = screen.getByText("market-overview-pass:breadth");
    expect(reference.tagName).toBe("DD");
    expect(container.querySelectorAll("a")).toHaveLength(0);
    expect(container.querySelectorAll("[href]")).toHaveLength(0);
  });

  it("names each item for a listener, through a visually-hidden caption", () => {
    render(
      <EvidenceLedger evidence={FULL_EVIDENCE} label="Measure price anomaly" />,
    );

    // The `<dl>`s carry the accessible name; the caption itself is the string.
    // Asserted as text rather than through the id, because a `useId()` value is
    // a thing this repository's own rules forbid asserting on.
    expect(
      screen.getByText("Evidence 1 of 2 for Measure price anomaly"),
    ).toBeTruthy();
    expect(
      screen.getByText("Evidence 2 of 2 for Measure price anomaly"),
    ).toBeTruthy();
  });

  it("renders the instants in market time with their zone", () => {
    render(
      <EvidenceLedger evidence={FULL_EVIDENCE} label="Measure price anomaly" />,
    );

    // `2026-12-15T14:35:00.000Z` is 09:35 in New York in December. The zone
    // abbreviation is not decoration — a bare timestamp is read as the reader's
    // own clock.
    expect(screen.getByText("2026-12-15 09:35:00 EST")).toBeTruthy();
  });
});

describe("EvidenceLedger — the unevidenced arm (AC 4)", () => {
  it("draws one sentence and NO list at all", () => {
    const { container } = render(
      <EvidenceLedger
        evidence={REFUSAL_EVIDENCE["no-distribution"]}
        label="Measure volume anomaly"
      />,
    );

    expect(container.querySelectorAll("dl")).toHaveLength(0);
    expect(cards(container)).toHaveLength(0);
    expect(container.textContent).not.toContain("0");

    expect(
      screen.getByText(describeEvidenceAbsence("no-distribution")),
    ).toBeTruthy();
  });

  it("says therefore-nothing-was-gathered rather than restating the claim", () => {
    // The claim on the row above reads `Volume rate — no stored distribution to
    // rank against`. This sentence must not be that clause — one fact with two
    // homes on one row is the defect `STEP_FAILED_SENTENCE` already paid for.
    const { container } = render(
      <EvidenceLedger
        evidence={REFUSAL_EVIDENCE["no-distribution"]}
        label="Measure volume anomaly"
      />,
    );

    expect(container.textContent).not.toContain(
      "no stored distribution to rank against",
    );
    expect(container.textContent).toContain("recorded no evidence");
  });

  it("answers each of the real run's other refusal words with its own sentence", () => {
    for (const because of ["nothing-observed", "no-subject-move"] as const) {
      const { container } = render(
        <EvidenceLedger evidence={REFUSAL_EVIDENCE[because]} label="A step" />,
      );

      expect(container.textContent).toBe(describeEvidenceAbsence(because));
    }
  });
});
