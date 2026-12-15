import {
  describeEvidenceAbsence,
  describeEvidenceSource,
} from "@marketpulse/shared";
import { useId } from "react";

import type { EvidenceKind } from "@marketpulse/shared";
import type {
  StepEvidenceView,
  WireEvidence,
} from "../../investigations/index.js";
import { cx } from "../../cx.js";
import a11y from "../../styles/a11y.module.css";
import { formatMarketInstant } from "../BarSeriesPanel/series-facts.js";
import styles from "./EvidenceLedger.module.css";

// **What licenses one step's claim** (Task 8.2.3, Story 8.2's ACs 3–7) — the
// first surface in this product that draws an `Evidence` item at all. The
// backend has sent them on every `FINDING_CREATED` since Story 7.3; until Task
// 8.2.2 the browser threw them away.
//
// ## Two arms, two renderings — never one component drawing a count
//
// `StepEvidenceView` is the domain's own two-arm shape carried across the wire:
// an evidenced finding has a **non-empty tuple** and an unevidenced one has the
// refusal word and **no evidence member at all**. So this component branches on
// the discriminant and never on `items.length`, and *gathered nothing because
// there was nothing to gather* is a sentence rather than an empty `<dl>` or a
// `0 items` line. Both of those would be ADR 0029's own subject: a fully-formed
// record about nothing.
//
// ## Fixed FIELDS, not fixed arity — and that is the opposite of `AbnormalMove`
//
// The composite ledger one region over reserves its room with one row per
// factor in **every** state, because a 3-of-3 and a 0-of-3 must be the same
// height. This ledger does the reverse and draws **no field an item does not
// carry**: no empty cell, no dash. Two reasons, and the second is the
// load-bearing one. `Evidence`'s optionals are genuinely **absent** rather than
// `undefined` (the backend's own mapper omits the key), and a dash where an
// instant would go asserts something — `AbnormalMove.module.css` records this
// product paying for exactly that once, *a `—` where a figure would go asserts
// a zero contribution*. An absent `observedAt` is not a zero instant; it is a
// metric computed over a window, which has no single instant to name. And an
// absent `security` is **correct** for breadth — a count over the tracked
// equities has no subject, which is AC 5 and is the one evidenced item any
// machine in this repository can actually produce.
//
// The cost is that this component's height varies with what the items carry,
// which is why the disclosure is the thing that owns the reserve question (the
// row is collapsed until a reader presses it) rather than this ledger.
//
// ## `rawData` is a REFERENCE, shown verbatim, and never an `<a>`
//
// AC 6, and `finding.ts`' own docblock says why it is a reference rather than a
// copy of the figure. Nothing in this product resolves one yet, so drawing it
// as a link would repeat *a row with nothing behind it is not a link at all* —
// the defect this repository has already paid for once, on `/`'s own reserved
// sector rows. It is drawn in `--font-data` with `overflow-wrap: anywhere` and
// **never** elided: a reference a reader cannot read back has lost its only
// purpose.
//
// ## One home for the source's words, and one for the absence's
//
// `describeEvidenceSource` (AC 7) and `describeEvidenceAbsence` both live in
// `packages/shared`, so no card here grows its own prose. The second is a
// SECOND grammar for the refusal word rather than a second home for it — the
// claim on the line above says what question went unanswered, and this says
// therefore nothing was gathered.

export interface EvidenceLedgerProps {
  readonly evidence: StepEvidenceView;
  /**
   * **What the evidence is FOR** — the step's own description, verbatim, never
   * a sentence composed here.
   *
   * It reaches no reader's eye: it is the accessible name of each item's own
   * group, because a `<dl>` of six label/value pairs with nothing naming it
   * announces as a bare list and a listener meeting five of them in sequence
   * has nothing telling them apart. `AbnormalMove`'s visually-hidden
   * `<caption>` is the precedent. The drawn name of the claim is the row above,
   * which is where a reader's eye already is.
   */
  readonly label: string;
  /** A second press's carried-forward claim (Task 7.3.3's own `stale` idiom) —
   * `ChecklistStepView.evidence` survives `resetForNewRun` alongside the claim
   * it belongs to, so a dimmed row discloses real, dimmed provenance rather
   * than an empty one. */
  readonly stale?: boolean;
}

export function EvidenceLedger({
  evidence,
  label,
  stale = false,
}: EvidenceLedgerProps) {
  const captions = useId();

  if (!evidence.evidenced) {
    return (
      <p className={cx(styles.absence, stale ? styles.stale : undefined)}>
        {describeEvidenceAbsence(evidence.because)}
      </p>
    );
  }

  return (
    <div className={cx(styles.items, stale ? styles.stale : undefined)}>
      {evidence.items.map((item, index) => (
        // **Keyed on `evidenceId`, which is what Task 8.2.1 minted it for** —
        // derived from the finding's own id and the item's position, so it is a
        // property of the frame rather than of this render and a replayed
        // `?from=0` re-decodes the same keys.
        <Item
          key={item.evidenceId}
          item={item}
          captionId={`${captions}-${String(index)}`}
          caption={`Evidence ${String(index + 1)} of ${String(
            evidence.items.length,
          )} for ${label}`}
        />
      ))}
    </div>
  );
}

function Item({
  item,
  captionId,
  caption,
}: {
  readonly item: WireEvidence;
  readonly captionId: string;
  readonly caption: string;
}) {
  const observedAt = item.observedAt;
  const method = item.method;
  const security = item.security;

  return (
    <div className={cx(styles.item)} data-evidence="item">
      {/*
       * **The caption sits OUTSIDE the `<dl>` and that is a validity
       * constraint rather than a layout choice**: a `<dl>` admits `<dt>`,
       * `<dd>`, `<div>` and script-supporting elements, so a `<p>` inside one
       * is invalid markup — which `pnpm verify` cannot see and a browser
       * silently reparents.
       */}
      <p id={captionId} className={cx(a11y.visuallyHidden)}>
        {caption}
      </p>
      {/*
       * **The kind is a micro LABEL, never a label/value pair of its own**
       * (`AbnormalMove.label`'s idiom) — `OBSERVED` and `CALCULATED` are what
       * this item IS, so a `KIND  Observed` row would be a column heading
       * written out as data.
       *
       * **Absent rather than guessed** where the decoder dropped it: a kind
       * word a newer backend knows and this bundle does not is dropped from the
       * item and is never a reason to drop the item
       * (`investigation-event.ts`' own case). An item with a real source, a
       * real instant and a real reference is worth drawing without it.
       */}
      {item.kind === undefined ? null : (
        <p className={cx(styles.kind)}>{EVIDENCE_KIND_LABELS[item.kind]}</p>
      )}
      <dl className={cx(styles.fields)} aria-labelledby={captionId}>
        {security === undefined ? null : (
          <Field label="Security" value={security} />
        )}
        <Field label="Source" value={describeEvidenceSource(item.source)} />
        {method === undefined ? null : <Field label="Method" value={method} />}
        {observedAt === undefined ? null : (
          <Field label="Observed" value={instant(observedAt)} />
        )}
        <Field label="Retrieved" value={instant(item.retrievedAt)} />
        {/*
         * **Last, and across the whole width** — it is the longest value on the
         * card by a wide margin and the only one a reader is expected to copy,
         * so it gets the line rather than a column 40% of one.
         */}
        <div className={cx(styles.field, styles.referenceField)}>
          <dt className={cx(styles.label)}>Reference</dt>
          <dd className={cx(styles.reference)}>{item.rawData}</dd>
        </div>
      </dl>
    </div>
  );
}

function Field({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div className={cx(styles.field)}>
      <dt className={cx(styles.label)}>{label}</dt>
      <dd className={cx(styles.value)}>{value}</dd>
    </div>
  );
}

/**
 * **What each evidence kind is called on screen** — a total record, so a third
 * `EVIDENCE_KIND` is a compile error naming the missing member rather than a
 * card drawing a raw slug (`STEP_GLYPH_STATE`'s own guarantee one component
 * over).
 *
 * Upper case, because this is the chrome's own label register rather than a
 * sentence — `AbnormalMove`'s band labels and the composite ledger's column
 * headings read the same way. The two words name the distinction
 * `finding.ts`'s own vocabulary draws: something we **read** against something
 * we **computed** from reads.
 */
const EVIDENCE_KIND_LABELS = {
  market_observation: "OBSERVED",
  calculated_metric: "CALCULATED",
} satisfies Record<EvidenceKind, string>;

/**
 * One wire instant in market time, with its zone — `formatMarketInstant`'s own
 * argument, which is that a bare timestamp is read as the reader's own clock.
 *
 * **It is the SECOND consumer of that formatter from outside `BarSeriesPanel`,
 * and the extraction condition its sibling names is the third** — so it is
 * imported rather than re-spelled here, which is the whole point of that
 * module's own warning about a fourth spelling of an instant.
 *
 * **An unparseable string renders verbatim**, never a fabricated instant and
 * never an empty cell: `describeEvidenceSource`'s fallback, one field over, and
 * for the same reason. The value comes off a wire this bundle does not control
 * the shape of.
 */
function instant(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return formatMarketInstant(parsed);
}
