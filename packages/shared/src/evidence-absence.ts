import { TOOL_REFUSALS } from "./investigation.js";

import type { ToolRefusal } from "./investigation.js";

/**
 * **What a reader is told when a claim gathered no evidence at all** (Task
 * 8.2.3), in the one place that decision is made — `describeEvidenceSource`'s
 * own sibling, and here rather than in that file because the subject is the
 * opposite one: that module describes a read that happened, this one describes
 * a read that did not.
 *
 * ## It is a SECOND grammar for the refusal word, never a second home for it
 *
 * `TOOL_REFUSAL_CLAIMS` in `finding-claim.ts` already turns the same fourteen
 * words into clauses, and this is deliberately not a reuse of them. The two
 * answer different questions, which is Story 7.3's own per-string test (B1)
 * applied a second time:
 *
 * - The **claim** says *what question went unanswered and why* — `Volume rate
 *   — no stored distribution to rank against` — and it is already drawn on the
 *   line directly above the ledger.
 * - This sentence says *therefore nothing was gathered*, which is a statement
 *   about the **evidence ledger's own emptiness** rather than about the figure.
 *
 * So the ledger must not restate the claim a centimetre above it (one fact,
 * two homes, on one row) and it must not draw an empty `<dl>` or a `0 items`
 * count either — `UnevidencedFinding` has no evidence member at all, and the
 * whole reason for that shape is that *gathered nothing because there was
 * nothing to gather* is a first-class outcome rather than a zero.
 *
 * ## A total record, so a fifteenth refusal word is a compile error
 *
 * {@link TOOL_REFUSAL_CLAIMS}' own guard, pointed at the same vocabulary: a
 * word added to `TOOL_REFUSALS` fails `tsc -b` here naming the missing member,
 * rather than reaching a reader's ledger as an `undefined`.
 *
 * ## And a word this bundle does not know renders the slug, verbatim
 *
 * `describeEvidenceSource`'s own fallback and its own argument: the `because`
 * field is a plain `string` on the wire (a fact about JSON — see
 * `investigation-event.ts`' header), so a newer backend's fifteenth word
 * reaches this function before this function has met it. A guessed sentence
 * would be a fully-formed claim about a refusal nobody here understands; an
 * empty one reads as a surface that broke. Ugly and true is what this
 * repository has chosen every previous time.
 */

/**
 * **The read that did not happen, one phrase per word in `TOOL_REFUSALS`.**
 *
 * Sentence case and no terminal stop — each is the first clause of
 * {@link describeEvidenceAbsence}'s own sentence, which supplies the second.
 * Every one of them names a **read**, because that is what an evidence item is
 * a record of: the ledger's subject is *what we looked at*, and a refusal is
 * the honest statement that there was nothing to look at.
 */
export const EVIDENCE_ABSENCE_READS = {
  "nothing-observed": "No observation reached this process",
  "not-tracked": "No read was attempted",
  "no-earlier-endpoint": "Only one endpoint was read",
  "no-basis": "No earlier close was read",
  "too-few-samples": "Too few samples were read to record one",
  "split-discontinuity": "The history read was not continuous",
  "no-distribution": "No stored distribution was read",
  "reference-split-discontinuity":
    "The benchmark’s history read was not continuous",
  "mixed-basis": "The two legs read cover different minutes",
  "no-subject-move": "No move was read for this security",
  "no-reference-move": "No move was read for the benchmark",
  "no-aggregate-yet": "No aggregate had been computed to read",
  "too-few-overlapping-samples": "Too little shared history was read",
  "zero-variance": "The returns read did not vary",
} satisfies Record<ToolRefusal, string>;

/**
 * **The sentence's own second clause** — exported so a test asserts it by
 * identity rather than re-typing it, which is this repository's standing idiom
 * for a drawn string.
 */
export const NO_EVIDENCE_RECORDED = "so this step recorded no evidence";

/**
 * One plain sentence for an unevidenced finding's `because`, or an honest
 * sentence carrying the slug where the word is one this bundle has not met.
 */
export function describeEvidenceAbsence(because: string): string {
  if (!isToolRefusal(because)) {
    return `This step recorded no evidence — ${because}.`;
  }

  return `${EVIDENCE_ABSENCE_READS[because]}, ${NO_EVIDENCE_RECORDED}.`;
}

/** `evidence-source.ts`'s own `isProviderId` shape — the vocabulary checked
 * against itself rather than the shape of the string trusted. */
function isToolRefusal(value: string): value is ToolRefusal {
  return (TOOL_REFUSALS as readonly string[]).includes(value);
}
