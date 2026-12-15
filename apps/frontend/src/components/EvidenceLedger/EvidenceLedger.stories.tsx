import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  BREADTH_EVIDENCE,
  FULL_EVIDENCE,
  REFUSAL_EVIDENCE,
} from "../../investigations/index.js";
import { EvidenceLedger } from "./EvidenceLedger.js";

// Every story below is a **real** view: each one was built by running real facts
// through `createEvidencedFinding`/`createUnevidencedFinding` → `toWireFinding`
// → the real decoder → the real reducer (`evidence-fixtures.ts`), so a story
// here holds a state the app can actually reach rather than one somebody typed.
// Two of the three are a real run's own answers, verbatim — see that file's
// header for the transcript and for the one field in it that is a
// reconstruction.
//
// What this grid is FOR, as opposed to the component's own tests: the absent
// fields. `Breadth` and `FullItem` differ by three fields and a second item, and
// the question only a side-by-side can answer is whether a card with three
// absences reads as a card about a group fact or as a card that failed to load.

const meta = {
  title: "Investigations/EvidenceLedger",
  component: EvidenceLedger,
  parameters: { layout: "padded" },
  args: { label: "Measure market breadth" },
} satisfies Meta<typeof EvidenceLedger>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **The one evidenced finding any machine in this repository can produce** —
 * `MARKET_BREADTH` on a storeless backend. Three real absences in one real
 * item: no `observedAt`, no `method` and, correctly, **no `security`**, because
 * a count over the tracked equities has no subject (Story 8.2's AC 5).
 */
export const Breadth: Story = { args: { evidence: BREADTH_EVIDENCE } };

/**
 * **Every field `Evidence` declares, across two items** — a real SHAPE rather
 * than a real reading, and the only story here whose facts need a store with
 * bars. It is what `calculate_return_percentile` writes: an observation from the
 * live feed's trailing window beside a calculated metric over a stored baseline,
 * each naming its own tape.
 */
export const FullItem: Story = {
  args: { evidence: FULL_EVIDENCE, label: "Measure price anomaly" },
};

/**
 * **A claim that gathered nothing** — never an empty `<dl>` and never `0
 * items`. The sentence is `describeEvidenceAbsence`'s, and it is a second
 * grammar for the refusal word rather than a restatement of the claim drawn
 * directly above it in the row.
 */
export const GatheredNothing: Story = {
  args: {
    evidence: REFUSAL_EVIDENCE["no-distribution"],
    label: "Measure volume anomaly",
  },
};

/**
 * The other two refusal words that real run produced — `nothing-observed` (the
 * permanent state of every step but breadth on a storeless machine) and
 * `no-subject-move`.
 */
export const NothingObserved: Story = {
  args: {
    evidence: REFUSAL_EVIDENCE["nothing-observed"],
    label: "Read the latest price",
  },
};

export const NoSubjectMove: Story = {
  args: {
    evidence: REFUSAL_EVIDENCE["no-subject-move"],
    label: "Compare against sector benchmark",
  },
};

/**
 * **A second press's carried-forward evidence** (Task 7.3.3's `stale` idiom) —
 * real, dimmed provenance rather than an empty card, because
 * `ChecklistStepView.evidence` survives `resetForNewRun` alongside the claim it
 * belongs to. Compare against `Breadth` above: every field is the same field,
 * one step quieter.
 */
export const Stale: Story = {
  args: { evidence: BREADTH_EVIDENCE, stale: true },
};
