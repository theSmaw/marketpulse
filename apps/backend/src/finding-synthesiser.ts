// The finding synthesiser (Task 8.6.3, Story 8.6's own exit criterion) — the
// one producer in this product of a `Finding` that **no tool made**.
//
// ## It is deliberately NOT a tool, and the difference is its signature
//
// An `AnalyticalTool.run` takes its own input and a `ToolContext` and nothing
// else — `a-tool-takes-no-channel-to-another-step` holds that on the contract
// file itself, so Story 7.2's step independence survives Epic 10's provider
// unchanged. This function takes **a collection of findings**, which is exactly
// the channel that check forbids a tool, so it could not be registered as one
// without first widening the contract the check guards. `pnpm invariants`'
// `the-synthesiser-is-not-a-tool` holds the other half — that no `TOOL_NAMES`
// member names a synthesiser — because the existing check sees the channel and
// not the registration.
//
// Its precedent is `get_related_securities`: a deliberate non-tool the
// orchestrator calls after a step, which `PRODUCT_SPEC.md` §17's amendment 3
// states as a rule rather than an exception.
//
// ## What it composes, and the two sources by NAME rather than by position
//
// The price-anomaly step's claim and the industry-breadth step's claim, found
// by `FindingType` rather than by index: the pipeline's order is `index.ts`'
// to decide and a synthesis keyed on *the second and sixth rows* would compose
// the wrong pair the day somebody inserts a tool, silently, in a state no test
// fixture would notice.
//
// ## A source that minted NO finding means no synthesis, and that is a
// ## recorded decision rather than a fallthrough
//
// Two outcomes mint nothing: `inapplicable` (*the question does not arise* —
// the eleven sector SPDRs and the four proxies carry no industry group at all)
// and a **failed step** (`STEP_FAILED`, a thrown or timed-out tool). Both
// therefore reach this function as an absent source, and in both cases it
// answers `undefined` and no `FINDING_CREATED` is emitted. Four reasons, which
// AC 3's *answered, refused, or failed* is read against rather than ignored:
//
//  1. **A synthesis is a claim about two claims.** Where one of them does not
//     exist there is nothing to compose, and a card asserting a relation
//     between a claim and an absence would be a fully-formed statement about a
//     comparison nobody made — ADR 0029, and `createUnevidencedFinding`'s own
//     refusal to name a comparator it never differenced.
//  2. **There is no refusal word to carry.** A failed step produced no
//     `ToolOutcome` at all, so there is no `TOOL_REFUSALS` member describing
//     it, and inventing one for a producer that is not a tool is the thing
//     this task was told not to do.
//  3. **Story 7.5 already states it, once.** A partially-failed run draws
//     `6 of 7 steps completed, 1 failed.` at the run level and an honest
//     sentence on the failed row itself; a third sentence about the same
//     failure is two more homes for one fact.
//  4. **Nothing on a finding says which of the two happened.** A `Finding`
//     carries no step status, so *the step failed* and *the step answered
//     `inapplicable`* are one input **in the findings list** — telling them
//     apart there would mean widening the seam to take the step list, which is
//     the channel kept closed one layer down.
//
//     **Corrected 2026-12-27 by this task's own review: the stronger version of
//     this reason — that the producer *structurally cannot* tell the two apart
//     — is false, and the conclusion does not need it.** `industryOf` is a
//     second input, read **before a single finding is**, and a subject with no
//     industry group is exactly `get_industry_breadth`'s `inapplicable` arm. So
//     one inapplicability IS visible here, through a different door. What
//     remains true, and is all reason 4 ever needed, is that a **step's own
//     failure** is not.
//
// So AC 3's *settled* is read as *both steps have reached a terminal state*,
// which is when this runs, and what it composes is the findings in hand. A
// **refused** source is still composed — that is AC 4's `POSSIBLE`/`UNKNOWN`
// case and the one every gated machine meets, permanently, since CI has zero
// bars and the price step refuses there for ever.

import {
  SYNTHESIS_RELATION_FOR,
  composedConfidence,
  createSynthesisFinding,
  synthesisClaim,
  synthesisConfidence,
} from "@marketpulse/shared";

import type {
  Confidence,
  Finding,
  FindingId,
  FindingStamp,
  FindingType,
  PriceDirection,
  SynthesisFinding,
  Ticker,
} from "@marketpulse/shared";

/**
 * **What the orchestrator calls after the pipeline.**
 *
 * `WorkspaceCommandProducer`'s own shape and its own reason: a seam rather than
 * a call, so the orchestrator Epic 10 replaces knows *after the pipeline, ask
 * this whether there is a claim to compose* and nothing whatever about
 * industries, breadth or the pair involved.
 *
 * The stamp is `Pick<FindingStamp, "findingId">`, which is the mint's own
 * narrowed stamp carried out to the seam: nothing on this path has a `stepId`
 * to pass, and giving it one is the defect Story 8.6's Gate 1 named.
 */
export interface FindingSynthesiser {
  readonly compose: (
    subjectSymbols: readonly Ticker[],
    findings: readonly Finding[],
    stamp: Pick<FindingStamp, "findingId">,
  ) => SynthesisFinding | undefined;
}

/**
 * **One step-bound claim of a given kind, or nothing.**
 *
 * The `in` guard is what keeps a composed finding out of its own sources: the
 * synthesis arm has no `type`, so without it this would not compile, and with
 * a cast it would have happily composed a synthesis from a synthesis the day a
 * second one existed.
 */
function claimOfKind(
  findings: readonly Finding[],
  type: FindingType,
):
  | {
      readonly id: FindingId;
      readonly confidence: Confidence;
      readonly direction?: PriceDirection;
    }
  | undefined {
  for (const finding of findings) {
    if ("composed" in finding) continue;
    if (finding.type === type) return finding;
  }
  return undefined;
}

/**
 * **The one synthesis this product ships: the subject's own move set against
 * its industry group's breadth.**
 *
 * `industryOf` is the curated membership map's own lookup — the same one
 * `get_industry_breadth` counts over, so the two cannot disagree about which
 * group this is — and it is the only input beyond the findings. It reads no
 * market data, no clock and no store, which is why the whole of this function
 * is reachable on a machine with zero bars.
 *
 * It answers `undefined`, and the orchestrator emits nothing at all, in three
 * cases: no subject, **no industry group** (the fifteen securities
 * `get_industry_breadth` answers `inapplicable` for — the only suppression AC 4
 * licenses), and either source claim missing (see this module's header).
 */
export function createIndustryMoveSynthesiser(
  industryOf: (symbol: string) => string | undefined,
): FindingSynthesiser {
  return {
    compose(subjectSymbols, findings, stamp) {
      const subject = subjectSymbols[0];
      if (subject === undefined) return undefined;

      const industry = industryOf(subject);
      if (industry === undefined) return undefined;

      // **Pipeline order, which is the tie-break this task owes** — the price
      // step is row two and industry breadth is row six, so the price claim is
      // named first wherever one of the two has to be. That is the order a
      // reader's eye runs down the checklist and the order Story 8.4 made the
      // keyboard walk, rather than the order this function happened to read
      // them in.
      const move = claimOfKind(findings, "PRICE_MOVE");
      const breadth = claimOfKind(findings, "INDUSTRY_BREADTH");
      if (move === undefined || breadth === undefined) return undefined;

      // **The sign, which is what makes this a claim rather than a label**
      // (2026-12-27). `Finding.direction` is the machine-readable half of a
      // direction each source's own claim already prints, so the comparison
      // needs no figure, no threshold and no widening of this seam — it reads
      // two closed words off the two findings it already receives.
      //
      // **Absent is `unmeasured`, never `unchanged`.** A refused source and a
      // group nobody was heard from have no measured direction at all, which is
      // a different fact from *it pointed no way* and must not collapse onto
      // it. This is also the answer every gated machine gives, permanently.
      const relation =
        SYNTHESIS_RELATION_FOR[move.direction ?? "unmeasured"][
          breadth.direction ?? "unmeasured"
        ];

      return createSynthesisFinding(
        {
          claim: synthesisClaim(industry, relation),
          // **Two lookups, never a judgement here, and they answer different
          // questions** (the second added 2026-12-28 by Task 8.6.6).
          // `synthesisConfidence` grades *what these two sources are worth
          // together* — see `SYNTHESIS_CONFIDENCE`'s own docblock for the four
          // reasons nothing above `SUPPORTED` is reachable. `composedConfidence`
          // then grades *what this sentence is worth*: at `unmeasured` its
          // content is an absence, and `UNKNOWN` is the reserved word for that
          // where `POSSIBLE` would claim some evidence for a comparison nobody
          // made.
          confidence: composedConfidence(
            relation,
            synthesisConfidence(move.confidence, breadth.confidence),
          ),
          // A non-empty tuple at the call site, which is what makes a
          // sourceless synthesis untypeable rather than merely untested.
          sourceFindingIds: [move.id, breadth.id],
        },
        stamp,
      );
    },
  };
}
