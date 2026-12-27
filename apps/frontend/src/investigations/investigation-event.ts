// The wire shape of one SSE frame's `data`, and the one function that turns
// raw JSON into something this module's reducer can trust (Task 7.1.4).
//
// This is the frontend's own description of the wire, deliberately not
// imported from the backend: `packages/shared/src/investigation.ts` exports
// the SERIALISER (`toWireInvestigationEvent`) and not a type for what it
// produces, because that type is domain-shaped (`Date`, branded ids) and the
// wire is JSON — a `startedAt` here is a `string`, not a `Date`. Shared means
// both sides depend on the same fact, and the fact the backend owns is "how
// do I serialise one of these", not "what does a browser receive".
//
// `market-stream-protocol.ts`'s own `DecodedMessage` is the precedent for the
// shape below: **a value, never a throw.** A malformed frame from a server
// this product wrote is a bug; a browser that throws on one takes the whole
// page down, which `PRODUCT_SPEC.md` §36 forbids. `readInvestigationEvent`
// therefore answers one of three kinds and nothing it is given can make it
// throw.

import {
  CONFIDENCE_LEVELS,
  EVIDENCE_KINDS,
  FINDING_TYPES,
} from "@marketpulse/shared";

import type {
  Confidence,
  EvidenceKind,
  FindingType,
} from "@marketpulse/shared";

/** The event types this bundle can decode. The remaining `PRODUCT_SPEC.md`
 * §33 names have no payload shape here — a frame carrying one of those
 * decodes as `unsupported`, exactly as a frame from a type this bundle
 * predates would, until the story that ships one adds its own member below.
 *
 * **Eight since 2026-11-23 (Task 7.3.1), and two of the additions are not the
 * same kind of change.** `FINDING_CREATED` is this story's own new event.
 * `INVESTIGATION_FAILED` is a **repair**: it has carried a backend wire case
 * since Task 7.2.1 (2026-11-18) with no case here, so a tool that threw was
 * decoded as `unsupported` and dropped, the stream then ended with no
 * terminal event this reducer had seen, and the row drew the
 * **dropped-connection** sentence instead of the truth about the failure.
 * Found while shaping this story's event-type/decoder-parity invariant — the
 * check would have been **red on `main`** before a line of Story 7.3 existed
 * — and fixed here, with **no new reader-facing sentence**: what a reader is
 * told about a failed run is Story 7.5's scope by decision, and that story's
 * own `STORY.md` carries the constraint it inherits. */
export const KNOWN_INVESTIGATION_EVENT_TYPES = [
  "INVESTIGATION_STARTED",
  "STEP_STARTED",
  "TOOL_CALL_STARTED",
  "TOOL_CALL_COMPLETED",
  "FINDING_CREATED",
  "STEP_COMPLETED",
  "INVESTIGATION_COMPLETED",
  "INVESTIGATION_FAILED",
  // **Nine since 2026-11-25 (Task 7.4.1).** Invariant 2's own event. It is
  // decoded and validated here and **drawn by nothing yet** — the highlight
  // itself is Task 7.4.2's — which is deliberate rather than an omission: a
  // type the backend serialises and this bundle has no case for decodes as
  // `unsupported` and is dropped without a word, which is the defect
  // `every-serialised-event-type-has-a-decoder-case` exists to refuse and
  // which it caught once already (`INVESTIGATION_FAILED`, above).
  "WORKSPACE_COMMAND",
  // **Ten since 2026-11-30 (Task 7.5.1).** One step's own failure — AC 3's
  // per-step half, and the first event name this product minted rather than
  // took from `PRODUCT_SPEC.md` §33's list. Added in the SAME change as the
  // backend's serialiser case, which is the whole lesson of
  // `INVESTIGATION_FAILED` above: a type the backend serialises and this
  // bundle has no case for decodes as `unsupported` and is dropped without a
  // word, and the drop looks correct.
  "STEP_FAILED",
  // **Eleven since 2026-11-30 (Task 7.5.2).** A reader's `Stop` press, as the
  // terminal event of the run it stopped. Added in the SAME change as the
  // backend's serialiser case and as its own reducer arm, for the reason
  // `STEP_FAILED` states directly above — and with one more consequence of its
  // own: this type is a member of `TERMINAL_EVENT_TYPES`, so a bundle with no
  // case for it would decode the one frame that ends the stream as
  // `unsupported`, see no terminal event at all, and draw the
  // **dropped-connection** sentence over a run the reader stopped on purpose.
  "INVESTIGATION_CANCELLED",
] as const;

export type KnownInvestigationEventType =
  (typeof KNOWN_INVESTIGATION_EVENT_TYPES)[number];

/** A tool's outcome, exactly as `WireToolOutcome` describes it on the wire —
 * duplicated rather than imported for the same reason the event shape is:
 * this is a fact about JSON, not about the domain object either side holds
 * it as.
 *
 * **The `inapplicable` arm arrived 2026-11-19 (Task 7.2.4), and the
 * duplication is exactly what made it dangerous**: `readToolOutcome` below is
 * a closed whitelist, and an outcome kind it does not branch on makes the
 * WHOLE event `unreadable` — which `use-investigation.ts` then silently
 * ignores, so the first `inapplicable` outcome this product ever produced
 * would have been dropped on the floor with every test green.
 * `the-tool-outcome-decoder-branches-on-every-kind` is the check that stops
 * that happening again, with a `pnpm break` planting the fourth kind. The
 * field is `because`, never `reason` — see `packages/shared/src/
 * investigation.ts`'s own `ToolOutcome` docblock for why that is a decision
 * rather than a spelling. */
export type WireToolOutcome =
  | { readonly kind: "ok"; readonly value: Readonly<Record<string, unknown>> }
  | { readonly kind: "refused"; readonly reason: string }
  | { readonly kind: "inapplicable"; readonly because: string };

interface WireEventBase {
  readonly seq: number;
  readonly investigationId: string;
}

export type WireInvestigationEvent =
  | (WireEventBase & {
      readonly type: "INVESTIGATION_STARTED";
      readonly investigation: {
        readonly id: string;
        readonly title: string;
        readonly subjectSymbols: readonly string[];
      };
    })
  | (WireEventBase & {
      readonly type: "STEP_STARTED";
      readonly stepId: string;
      readonly description: string;
      readonly tool: string;
      readonly startedAt: string;
    })
  | (WireEventBase & {
      readonly type: "TOOL_CALL_STARTED";
      readonly stepId: string;
      readonly tool: string;
    })
  | (WireEventBase & {
      readonly type: "TOOL_CALL_COMPLETED";
      readonly stepId: string;
      readonly tool: string;
      readonly durationMs: number;
      readonly outcome: WireToolOutcome;
    })
  /**
   * One step's claim (Task 7.3.1) — ~~**declaring only the fields the browser
   * reads**~~, **widened 2026-12-15 by Task 8.2.2, which is the widening the
   * sentence above predicted in as many words**: *"Declaring the rest would be
   * a wire shape this bundle has no reader for, which Epic 8's evidence panel
   * widens when it has one."* It has one.
   *
   * The checklist still needs the same three fields — which row (`stepId`, off
   * the **finding**, since the envelope deliberately carries no second copy),
   * what to draw (`claim`), and how well evidenced it is (`confidence`) — and
   * now also **what licenses the claim**, which arrives inline on this same
   * frame rather than on an `EVIDENCE_ADDED` that may never be sent (Story
   * 7.3's own Gate 1 decision, and the reason `finding.ts` states its
   * guarantee as a backend guarantee).
   *
   * **The two arms differ in SHAPE, never in a nullable field** — the domain's
   * own rule, carried across the wire. An evidenced finding carries a
   * **non-empty tuple**; an unevidenced one carries the refusal word and has no
   * `evidence` member at all. So a surface reads the discriminant rather than
   * `.length`, and *gathered nothing because there was nothing to gather* can
   * never be drawn as *zero evidence items*.
   *
   * ~~`id` and `type` stay undeclared: nothing in this bundle reads either,
   * and the partial-decoding precedent two members up is unchanged for the
   * fields that genuinely have no reader.~~ — **false since 2026-12-21 (Task
   * 8.5.1), and the condition that sentence named is exactly what fired.**
   * Story 8.5's comparison chart is a reader for both: `type` decides which
   * chart, if any, a claim has, and `id` is how a selected finding is
   * addressed. They arrive beside a third field new to the wire in that same
   * task, `comparedWith` — see {@link WireFindingFacts}.
   *
   * `confidence` is optional **here and not on the wire**: the backend always
   * sends one, and a level this bundle does not recognise is dropped rather
   * than guessed — see `readInvestigationEvent`'s own case.
   */
  | (WireEventBase & {
      readonly type: "FINDING_CREATED";
      readonly finding: WireFinding;
    })
  | (WireEventBase & {
      readonly type: "STEP_COMPLETED";
      readonly stepId: string;
      readonly status: "completed";
      readonly durationMs: number;
    })
  /**
   * **One step's own failure** (Task 7.5.1) — the sibling of `STEP_COMPLETED`
   * directly above, not of `INVESTIGATION_FAILED` below. It does not end the
   * run: the remaining steps still arrive, and so does
   * `INVESTIGATION_COMPLETED`.
   *
   * `reason` is a **closed vocabulary word** on the backend
   * (`StepFailureReason`, ~~one member today~~ **two since 2026-12-05, Task
   * 7.7.1 — `tool-timed-out` beside `tool-threw`**) and a plain `string` here,
   * which is this module's own header rule: the wire's shape is a fact about
   * JSON. It is deliberately **not** re-narrowed anywhere in this bundle,
   * because nothing reads it — the reader-facing sentence is composed from the
   * step's own `description`, which arrived on `STEP_STARTED`, so a reason this
   * bundle does not recognise changes nothing a reader sees. **The second
   * member cost this file nothing, which is the arrangement working as
   * written**: it was decoded the day it shipped and a reader meets the same
   * honest `This step failed.` either way. It is decoded rather than dropped so
   * the field is on the wire record for the first surface that does want to
   * tell two failure kinds apart.
   */
  | (WireEventBase & {
      readonly type: "STEP_FAILED";
      readonly stepId: string;
      readonly durationMs: number;
      readonly reason: string;
    })
  | (WireEventBase & {
      readonly type: "INVESTIGATION_COMPLETED";
      readonly status: "completed";
      readonly completedAt: string;
      readonly stepCount: number;
    })
  /**
   * **The repair, not a feature** (Task 7.3.1) — see
   * {@link KNOWN_INVESTIGATION_EVENT_TYPES}. It carries no reason, no message
   * and no step id, because the backend's own member does not: a thrown
   * message is internal detail for the same reason a 5xx never carries one,
   * and WHICH step failed is Story 7.5's. What this member buys is that the
   * reducer sees a terminal event at all, so a failed run stops being
   * reported as a dropped connection.
   */
  | (WireEventBase & {
      readonly type: "INVESTIGATION_FAILED";
      readonly status: "failed";
      readonly failedAt: string;
      readonly stepCount: number;
    })
  /**
   * **Invariant 2's own event** (Task 7.4.1) — a typed instruction to a
   * surface rather than a figure about the market, and the first of those this
   * product has ever carried.
   *
   * **Declared as the wire's own shape, not the domain's**, exactly as this
   * module's header requires: the backend's `WorkspaceCommand` holds `Ticker`s
   * and a `TopologyEdgeKind` union, and both are plain strings here. The
   * browser re-narrows them where it uses them — a symbol against the universe
   * it has already fetched, a relation against the vocabulary it imports — and
   * Task 7.4.2 is the first reader that needs either.
   *
   * **The outcome's refused arm is decoded too**, not skipped. A refusal is
   * ADR 0029's first-class, countable outcome, and a decoder that dropped it
   * would make the one thing the permission stage exists to produce invisible
   * to everything above the server's own stderr.
   *
   * `relations` is plural — see `packages/shared/src/workspace-command.ts` for
   * why the set of kinds travels rather than one dominant kind.
   */
  | (WireEventBase & {
      readonly type: "WORKSPACE_COMMAND";
      readonly stepId: string;
      readonly outcome: WireWorkspaceCommandOutcome;
    })
  /**
   * **A run a reader stopped** (Task 7.5.2) — the third terminal event, and
   * the first one in this epic whose producer is a human press.
   *
   * The three counts are declared and decoded even though nothing draws them
   * yet, which is this module's own established shape for a field the wire
   * carries honestly (`STEP_FAILED.reason` directly above). They are the
   * server's own answer to *which steps completed, which failed, and which
   * never ran* — the question Story 7.5's AC 8 asks the checklist — so the
   * surface that draws it has something to check its local derivation
   * against rather than grading its own homework.
   */
  | (WireEventBase & {
      readonly type: "INVESTIGATION_CANCELLED";
      readonly status: "cancelled";
      readonly cancelledAt: string;
      readonly completedStepCount: number;
      readonly failedStepCount: number;
      readonly notRunStepCount: number;
    });

/**
 * **One evidence item, exactly as `evidenceToWire` sends it** (Task 8.2.2) —
 * declared here rather than imported, which is this module's own header rule:
 * a `retrievedAt` is a `string` on the wire and a `Date` in the domain, so a
 * shared `Evidence` would be a type about the wrong thing.
 *
 * **Every optional is genuinely ABSENT rather than `null` or `""`.** The
 * backend's own mapper omits the key (ADR 0029 at the field level — a `null`
 * `observedAt` is a fully-formed answer to a question nobody could answer), so
 * the decoder below omits it too and a reader asks `"observedAt" in item`. A
 * surface that drew a dash for an absent instant would be fabricating the one
 * thing invariant 5 exists to keep honest.
 *
 * `kind` is optional **here and not on the wire**, for exactly the reason
 * `confidence` is on the finding: it is re-narrowed against the shared
 * `EVIDENCE_KINDS` and a word a newer backend knows and this bundle does not is
 * **dropped from the item, never a reason to drop the item**. An evidence row
 * with a real source, a real instant and a real reference is worth drawing
 * without a kind label; discarding it would delete a figure's provenance over a
 * vocabulary mismatch.
 */
export interface WireEvidence {
  readonly evidenceId: string;
  readonly kind?: EvidenceKind;
  readonly source: string;
  readonly observedAt?: string;
  readonly retrievedAt: string;
  readonly method?: string;
  readonly security?: string;
  readonly rawData: string;
}

/**
 * What both arms of a finding carry.
 *
 * **Three more since 2026-12-21 (Task 8.5.1), and two of them are the fields
 * the member above said had no reader.** `id` and `type` have been on the wire
 * since Task 7.3.1 and dropped here ever since; Story 8.5's chart is the first
 * reader of either, because *which kind of claim is this* decides which chart,
 * if any, applies, and `id` is how a selected finding is addressed. `comparedWith`
 * is new on the wire in this same task.
 *
 * **`id` and `comparedWith` are plain `string`s**, never the backend's
 * `FindingId`/`Ticker`. That is this module's own header rule and `CLAUDE.md`'s
 * stated convention for a fact that arrives over the wire: this layer only ever
 * **compares** these values, never constructs one, so importing a branded type
 * would claim a guarantee about a value this bundle cannot make. A ticker is
 * re-narrowed against the universe the browser has already fetched, where and
 * when a surface actually needs it — which is the same thing
 * `WireHighlightNodesCommand.symbols` already does.
 *
 * **`type` is optional HERE and not on the wire**, for exactly the reason
 * `confidence` directly below is: it is re-narrowed against the shared
 * `FINDING_TYPES` and a kind a newer backend knows and this bundle does not is
 * **dropped from the finding, never a reason to drop the finding** — see
 * `readInvestigationEvent`'s own `FINDING_CREATED` case for the full argument.
 */
interface WireFindingFacts {
  readonly id: string;
  readonly claim: string;
  readonly confidence?: Confidence;
}

/**
 * **What a finding a STEP produced carries, and the composed arm does not**
 * (Task 8.6.3) — the backend's own `StepFindingFacts`, as JSON.
 *
 * `stepId` and `type` are here rather than above because a
 * {@link WireSynthesisFinding} has neither: a claim no step produced has no
 * step to name, and a `FindingType` is one per step by that vocabulary's own
 * first sentence. The reducer's `updateStep` falls back to *the earliest row
 * still holding room*, so the absence is what stops a composed claim being
 * painted onto an unrelated queued row.
 */
interface WireStepFindingFacts extends WireFindingFacts {
  readonly stepId: string;
  readonly type?: FindingType;
  readonly comparedWith?: string;
}

/**
 * **A claim and what licenses it** — the domain's own two arms, as JSON.
 *
 * `evidence` is `readonly [WireEvidence, ...WireEvidence[]]` and the
 * non-emptiness is enforced **on the read** ({@link readFindingEvidence}),
 * which is `readWorkspaceCommandOutcome`'s own shipped precedent one type over:
 * an empty array on the wire is a malformed frame, not *no evidence gathered*,
 * and that meaning is reserved for the `because` arm by name.
 */
export type WireFinding =
  | (WireStepFindingFacts & {
      readonly evidenced: true;
      readonly evidence: readonly [WireEvidence, ...WireEvidence[]];
    })
  | (WireStepFindingFacts & {
      readonly evidenced: false;
      readonly because: string;
    })
  | WireSynthesisFinding;

/**
 * **A claim composed from other claims, as JSON** (Task 8.6.3) — the backend's
 * `SynthesisFinding`, and the first finding on this wire that no tool produced.
 *
 * `composed: true` is the marker, read with `"composed" in finding` rather than
 * as a third value of `evidenced`: widening that boolean would have made
 * `!finding.evidenced` — shipped at four reading sites including a browser spec
 * — silently answer *this one is evidenced* for a finding carrying no evidence
 * at all.
 *
 * `sourceFindingIds` is a non-empty tuple here and a plain array on the wire,
 * with the non-emptiness enforced **on the read** — `evidence`'s own shipped
 * arrangement one field over, and for its own reason: an empty array from a
 * server this product wrote is a malformed frame, not *a synthesis with no
 * sources*, which is a state the domain type makes untypeable.
 */
export interface WireSynthesisFinding extends WireFindingFacts {
  readonly composed: true;
  readonly sourceFindingIds: readonly [string, ...string[]];
}

/** A command, as it travels. See the event member above for the duplication
 * rule this follows. */
export interface WireHighlightNodesCommand {
  readonly type: "highlightNodes";
  readonly symbols: readonly string[];
  readonly relations: readonly string[];
  readonly subject: string;
}

/** The permission stage's answer, as it travels. */
export type WireWorkspaceCommandOutcome =
  | {
      readonly kind: "permitted";
      readonly command: WireHighlightNodesCommand;
    }
  | { readonly kind: "refused"; readonly because: string };

/** What a decode produced — `market-stream-protocol.ts`'s own three-member
 * shape, carried over rather than re-invented.
 *
 * **A fourth member since Task 8.1.1, and it is the one that is not a decode.**
 * `unopened` is the stream never having been opened at all, which is a fact
 * about the *response* rather than about a frame — see its own member below.
 * It is on this union rather than beside it because
 * {@link streamInvestigationEvents} is an `AsyncGenerator` of this type and
 * that is the one channel a caller reads: a second return shape would make
 * every consumer branch before it could iterate, and today's one consumer
 * (`use-investigation.ts`) would have had to learn about a state it does not
 * care about. */
export type DecodedInvestigationEvent =
  | { readonly kind: "event"; readonly event: WireInvestigationEvent }
  | { readonly kind: "unreadable"; readonly reason: string }
  | { readonly kind: "unsupported"; readonly type: string }
  /**
   * **The stream was never opened** (Task 8.1.1) — the response was not ok, or
   * carried no body at all.
   *
   * It replaces a `{kind: "unreadable", reason: "stream answered 404"}` that
   * had carried the only two facts a reader needs **inside a log-grade
   * string**. The two are a different kind of thing and the difference is
   * load-bearing for Story 8.1: a **404** is this backend's answer for an id
   * its 200-entry, process-lifetime store does not hold, which will never
   * become a 200 — so the surface says so plainly and offers no retry. A 503
   * is the service being briefly unavailable, which will, and must never read
   * as *this run was evicted*. Telling those apart by parsing `reason` would
   * be a surface deciding a product question from a diagnostic.
   *
   * `requestId` is the response's own `x-request-id`, which is the correlation
   * id a reader can quote. It reaches a browser on this route's 404 with no
   * backend change: `server.ts`'s `onRequest` hook puts it on every **managed**
   * reply before any route code runs, and `cors.ts` already exposes it. The
   * route's 200 path writes the same header by hand, because `reply.hijack()`
   * bypasses that hook — verified rather than assumed, and the asymmetry is
   * why this comment names which half is which.
   *
   * `null` rather than absent where no header arrived, which is
   * `api-client.ts`'s own `readRequestId` contract: a missing id is a worse
   * diagnosis rather than a missing value.
   */
  | {
      readonly kind: "unopened";
      readonly status: number;
      readonly requestId: string | null;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/**
 * **One of the four levels this bundle knows.**
 *
 * Read off the SHARED vocabulary rather than a fourth copy of it — which is
 * the one duplication this module deliberately does not make, and the reason
 * is the opposite of the one in its own header. The event SHAPE is a fact
 * about JSON (a `startedAt` is a `string` here, not a `Date`) and is declared
 * locally on purpose; a confidence **level** is a closed domain vocabulary
 * whose members mean the same thing on both sides of the wire, so a local list
 * would be a second list to keep in step with nothing checking that it is.
 */
function isConfidence(value: unknown): value is Confidence {
  return (
    typeof value === "string" &&
    (CONFIDENCE_LEVELS as readonly string[]).includes(value)
  );
}

/**
 * **One of the seven claim kinds this bundle knows** (Task 8.5.1).
 *
 * {@link isConfidence}'s own shape and its own reason, read off the SHARED
 * `FINDING_TYPES` rather than a local seventh copy: a claim kind is a closed
 * domain vocabulary whose members mean the same thing on both sides of the
 * wire, and a local list would be one to keep in step with nothing checking
 * that it is.
 *
 * It is `isConfidence`'s **rule** as well as its shape — drop the field, keep
 * the row — and deliberately **not** `isEvidenceKind`'s neighbouring
 * refuse-the-arm treatment, which looks identical in this file and is not. The
 * difference is what the unknown value costs a reader: a malformed evidence
 * ITEM is a provenance record with no provenance in it, so the arm goes; a
 * claim kind a newer backend knows and this bundle does not leaves a measured
 * figure, a confidence level and a real claim entirely intact, and refusing the
 * frame would delete all of that over a label this bundle's chart would simply
 * state an absence for.
 */
function isFindingType(value: unknown): value is FindingType {
  return (
    typeof value === "string" &&
    (FINDING_TYPES as readonly string[]).includes(value)
  );
}

/**
 * Decode one SSE frame's `data` payload. Never throws: anything this
 * cannot read comes back as `unreadable`, and a `type` it does not
 * recognise comes back as `unsupported` — which is the state the common
 * case (a client attaching after Story 7.2 ships a second tool and an
 * older bundle is still open in a tab) must reach rather than crash into.
 */
export function readInvestigationEvent(
  raw: unknown,
): DecodedInvestigationEvent {
  if (!isRecord(raw)) {
    return { kind: "unreadable", reason: "not an object" };
  }

  const { type, seq, investigationId } = raw;

  if (typeof type !== "string") {
    return { kind: "unreadable", reason: "missing type" };
  }
  if (!isFiniteNumber(seq)) {
    return { kind: "unreadable", reason: "missing or non-finite seq" };
  }
  if (!isNonEmptyString(investigationId)) {
    return { kind: "unreadable", reason: "missing investigationId" };
  }

  switch (type) {
    case "INVESTIGATION_STARTED": {
      const investigation = raw.investigation;
      if (!isRecord(investigation)) {
        return { kind: "unreadable", reason: "missing investigation" };
      }
      const { id, title, subjectSymbols } = investigation;
      if (
        !isNonEmptyString(id) ||
        typeof title !== "string" ||
        !Array.isArray(subjectSymbols) ||
        !subjectSymbols.every((symbol) => typeof symbol === "string")
      ) {
        return { kind: "unreadable", reason: "malformed investigation" };
      }
      return {
        kind: "event",
        event: {
          type,
          seq,
          investigationId,
          investigation: { id, title, subjectSymbols },
        },
      };
    }

    case "STEP_STARTED": {
      const { stepId, description, tool, startedAt } = raw;
      if (
        !isNonEmptyString(stepId) ||
        typeof description !== "string" ||
        typeof tool !== "string" ||
        !isNonEmptyString(startedAt)
      ) {
        return { kind: "unreadable", reason: "malformed STEP_STARTED" };
      }
      return {
        kind: "event",
        event: {
          type,
          seq,
          investigationId,
          stepId,
          description,
          tool,
          startedAt,
        },
      };
    }

    case "TOOL_CALL_STARTED": {
      const { stepId, tool } = raw;
      if (!isNonEmptyString(stepId) || typeof tool !== "string") {
        return { kind: "unreadable", reason: "malformed TOOL_CALL_STARTED" };
      }
      return {
        kind: "event",
        event: { type, seq, investigationId, stepId, tool },
      };
    }

    case "TOOL_CALL_COMPLETED": {
      const { stepId, tool, durationMs, outcome } = raw;
      const decodedOutcome = readToolOutcome(outcome);
      if (
        !isNonEmptyString(stepId) ||
        typeof tool !== "string" ||
        !isFiniteNumber(durationMs) ||
        decodedOutcome === undefined
      ) {
        return { kind: "unreadable", reason: "malformed TOOL_CALL_COMPLETED" };
      }
      return {
        kind: "event",
        event: {
          type,
          seq,
          investigationId,
          stepId,
          tool,
          durationMs,
          outcome: decodedOutcome,
        },
      };
    }

    case "FINDING_CREATED": {
      const finding = raw.finding;
      if (!isRecord(finding)) {
        return { kind: "unreadable", reason: "missing finding" };
      }
      const { id, stepId, claim, confidence } = finding;

      // **The composed arm, read before anything step-bound** (Task 8.6.3).
      //
      // It carries no `stepId` and no `type` at all, so the required-field
      // check below would refuse a perfectly well-formed synthesis frame. The
      // marker is `composed` rather than a third value of `evidenced`, for the
      // reason {@link WireSynthesisFinding} gives.
      //
      // **A deploy-window argument stood here for one commit and is STRUCK**
      // (this task's own review). It said a bundle predating this arm answers
      // `unreadable` from the missing `evidenced` key, and that sending
      // `evidenced: false` instead would have had such a bundle draw a
      // composed claim as a refusal. Both halves are false: the required-field
      // check twenty-five lines below refuses on `!isNonEmptyString(stepId)`
      // long before `evidenced` is read, so the drop comes from the absent
      // `stepId`; and the refusal path it imagined needs a `because` the
      // design forbids minting. The window itself is real and is the one
      // `every-serialised-event-type-has-a-decoder-case` already describes.
      if (finding.composed === true) {
        const sourceFindingIds = readSourceFindingIds(finding.sourceFindingIds);
        if (!isNonEmptyString(id) || !isNonEmptyString(claim)) {
          return { kind: "unreadable", reason: "malformed FINDING_CREATED" };
        }
        if (sourceFindingIds === undefined) {
          return { kind: "unreadable", reason: "malformed FINDING_CREATED" };
        }
        return {
          kind: "event",
          event: {
            type,
            seq,
            investigationId,
            finding: {
              composed: true,
              id,
              claim,
              // The same drop-the-field-keep-the-claim rule as every other
              // confidence read on this wire.
              ...(isConfidence(confidence) ? { confidence } : {}),
              sourceFindingIds,
            },
          },
        };
      }

      // `id` joins the two fields that were already required (Task 8.5.1): the
      // backend sends it on both arms of every finding it has ever minted, so a
      // frame without one is malformed from a server this product wrote — and a
      // surface that addresses a selected finding by id cannot fall back to a
      // position in a list that re-orders.
      if (
        !isNonEmptyString(id) ||
        !isNonEmptyString(stepId) ||
        !isNonEmptyString(claim)
      ) {
        return { kind: "unreadable", reason: "malformed FINDING_CREATED" };
      }
      // **A confidence level this bundle does not recognise is DROPPED, never
      // guessed — and is never a reason to drop the claim with it.**
      //
      // `readReturnPercentile`'s own rule, one vocabulary over: a level a
      // newer backend knows and this bundle does not would otherwise refuse a
      // frame the producer is being honest in. And the claim is the thing a
      // reader came for — a row with a measured figure and no confidence mark
      // is the same honest-absence shape an `inapplicable` step already
      // draws, whereas a dropped event is a row that silently says nothing.
      //
      // **The claim KIND follows the same rule, and the chart is why it has to**
      // (Task 8.5.1). A finding kind a newer backend knows and this bundle does
      // not must still draw its claim, with the chart stating an absence,
      // rather than the whole row vanishing — which is the shipped confidence
      // rule reaching a second field rather than a new decision.
      //
      // **`comparedWith` is absent rather than empty where there is none** —
      // five of the seven kinds compare nothing, and the backend omits the key
      // instead of sending `null`, so this omits it too and a reader asks
      // `"comparedWith" in finding`. It is not re-narrowed against the
      // universe here; a ticker is checked where a surface uses it.
      const known = isConfidence(confidence);
      const facts = {
        id,
        stepId,
        ...(isFindingType(finding.type) ? { type: finding.type } : {}),
        ...(isNonEmptyString(finding.comparedWith)
          ? { comparedWith: finding.comparedWith }
          : {}),
        claim,
        ...(known ? { confidence } : {}),
      };

      // **The arm is not optional** (Task 8.2.2). `toWireFinding` sends
      // `evidenced` on both arms precisely so a browser decoding part of the
      // shape can tell them apart without inferring it from which field is
      // present — so a frame this cannot place in one arm is a malformed frame
      // from a server this product wrote, which is `unreadable` rather than a
      // third, invented "we do not know whether this claim has evidence" state
      // for every surface downstream to branch on.
      const evidenced = finding.evidenced;
      if (evidenced === false) {
        const because = finding.because;
        if (!isNonEmptyString(because)) {
          return { kind: "unreadable", reason: "malformed FINDING_CREATED" };
        }
        return {
          kind: "event",
          event: {
            type,
            seq,
            investigationId,
            finding: { ...facts, evidenced: false, because },
          },
        };
      }
      if (evidenced !== true) {
        return { kind: "unreadable", reason: "malformed FINDING_CREATED" };
      }

      const evidence = readFindingEvidence(finding.evidence);
      if (evidence === undefined) {
        return { kind: "unreadable", reason: "malformed FINDING_CREATED" };
      }
      return {
        kind: "event",
        event: {
          type,
          seq,
          investigationId,
          finding: { ...facts, evidenced: true, evidence },
        },
      };
    }

    case "STEP_COMPLETED": {
      const { stepId, status, durationMs } = raw;
      if (
        !isNonEmptyString(stepId) ||
        status !== "completed" ||
        !isFiniteNumber(durationMs)
      ) {
        return { kind: "unreadable", reason: "malformed STEP_COMPLETED" };
      }
      return {
        kind: "event",
        event: { type, seq, investigationId, stepId, status, durationMs },
      };
    }

    case "STEP_FAILED": {
      const { stepId, durationMs, reason } = raw;
      if (
        !isNonEmptyString(stepId) ||
        !isFiniteNumber(durationMs) ||
        !isNonEmptyString(reason)
      ) {
        return { kind: "unreadable", reason: "malformed STEP_FAILED" };
      }
      return {
        kind: "event",
        event: { type, seq, investigationId, stepId, durationMs, reason },
      };
    }

    case "INVESTIGATION_COMPLETED": {
      const { status, completedAt, stepCount } = raw;
      if (
        status !== "completed" ||
        !isNonEmptyString(completedAt) ||
        !isFiniteNumber(stepCount)
      ) {
        return {
          kind: "unreadable",
          reason: "malformed INVESTIGATION_COMPLETED",
        };
      }
      return {
        kind: "event",
        event: { type, seq, investigationId, status, completedAt, stepCount },
      };
    }

    case "INVESTIGATION_FAILED": {
      const { status, failedAt, stepCount } = raw;
      if (
        status !== "failed" ||
        !isNonEmptyString(failedAt) ||
        !isFiniteNumber(stepCount)
      ) {
        return {
          kind: "unreadable",
          reason: "malformed INVESTIGATION_FAILED",
        };
      }
      return {
        kind: "event",
        event: { type, seq, investigationId, status, failedAt, stepCount },
      };
    }

    case "INVESTIGATION_CANCELLED": {
      const {
        status,
        cancelledAt,
        completedStepCount,
        failedStepCount,
        notRunStepCount,
      } = raw;
      if (
        status !== "cancelled" ||
        !isNonEmptyString(cancelledAt) ||
        !isFiniteNumber(completedStepCount) ||
        !isFiniteNumber(failedStepCount) ||
        !isFiniteNumber(notRunStepCount)
      ) {
        return {
          kind: "unreadable",
          reason: "malformed INVESTIGATION_CANCELLED",
        };
      }
      return {
        kind: "event",
        event: {
          type,
          seq,
          investigationId,
          status,
          cancelledAt,
          completedStepCount,
          failedStepCount,
          notRunStepCount,
        },
      };
    }

    case "WORKSPACE_COMMAND": {
      const { stepId, outcome } = raw;
      const decodedOutcome = readWorkspaceCommandOutcome(outcome);
      if (!isNonEmptyString(stepId) || decodedOutcome === undefined) {
        return { kind: "unreadable", reason: "malformed WORKSPACE_COMMAND" };
      }
      return {
        kind: "event",
        event: {
          type,
          seq,
          investigationId,
          stepId,
          outcome: decodedOutcome,
        },
      };
    }

    default:
      return { kind: "unsupported", type };
  }
}

/**
 * The permission stage's outcome, read off a frame.
 *
 * **An empty `symbols` array is `undefined` here**, which is the browser's own
 * half of the guarantee the backend holds in a non-empty tuple: an empty
 * highlight is a fully-formed claim about zero nodes (ADR 0029), and a
 * malformed frame carrying one must not reach a reader as *nothing is
 * related*. `relations` is held to the same rule for the same reason — a
 * highlight the note cannot explain is a highlight with no sentence.
 *
 * `because`, never `reason`, mirroring `readToolOutcome` above it and the
 * shared type both sides read: a flattened frame fails to decode here rather
 * than rendering as a refusal of an unnamed kind.
 */
function readWorkspaceCommandOutcome(
  raw: unknown,
): WireWorkspaceCommandOutcome | undefined {
  if (!isRecord(raw)) return undefined;
  const { kind } = raw;

  if (kind === "refused") {
    return typeof raw.because === "string"
      ? { kind: "refused", because: raw.because }
      : undefined;
  }

  if (kind !== "permitted") return undefined;

  const command = raw.command;
  if (!isRecord(command)) return undefined;

  const { type, symbols, relations, subject } = command;
  if (type !== "highlightNodes") return undefined;
  if (!isNonEmptyString(subject)) return undefined;
  if (!Array.isArray(symbols) || symbols.length === 0) return undefined;
  if (!symbols.every((value) => isNonEmptyString(value))) return undefined;
  if (!Array.isArray(relations) || relations.length === 0) return undefined;
  if (!relations.every((value) => isNonEmptyString(value))) return undefined;

  return {
    kind: "permitted",
    command: {
      type,
      symbols,
      relations,
      subject,
    },
  };
}

/**
 * **One of the two kinds this bundle knows**, read off the SHARED vocabulary
 * for `isConfidence`'s own stated reason: an evidence **kind** is a closed
 * domain vocabulary meaning the same thing on both sides of the wire, so a
 * local fourth copy would be a list to keep in step with nothing checking that
 * it is.
 */
function isEvidenceKind(value: unknown): value is EvidenceKind {
  return (
    typeof value === "string" &&
    (EVIDENCE_KINDS as readonly string[]).includes(value)
  );
}

/**
 * **A finding's evidence, read as a non-empty tuple or not at all** (Task
 * 8.2.2).
 *
 * `readWorkspaceCommandOutcome`'s rule, one type over, and for the same
 * product reason rather than a tidy one: the backend holds the non-emptiness in
 * a tuple the compiler enforces, and this is the browser's own half of that
 * guarantee. An `evidence: []` reaching a reader would render as *this claim
 * gathered no evidence* — a fully-formed claim about nothing (ADR 0029) — and
 * that sentence is the `because` arm's by name.
 *
 * **A malformed ITEM takes the whole arm down, where an unrecognised `kind`
 * takes only the field.** The asymmetry is deliberate and is the same one the
 * shipped confidence rule makes: a missing `source`, `retrievedAt` or `rawData`
 * is a provenance record with no provenance in it, which is precisely the
 * fully-formed-record-about-nothing shape; a kind this bundle has not learnt
 * yet is one label missing from a row whose figures are all real. Dropping the
 * item instead would also be the one route to an empty tuple that the length
 * check above could not see.
 */
function readFindingEvidence(
  raw: unknown,
): readonly [WireEvidence, ...WireEvidence[]] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;

  const items: WireEvidence[] = [];
  for (const candidate of raw) {
    const item = readEvidenceItem(candidate);
    if (item === undefined) return undefined;
    items.push(item);
  }

  const [head, ...rest] = items;
  // `items.length === raw.length >= 1`, so `head` exists — the destructuring is
  // what turns that fact into the tuple type, since `length` tells the compiler
  // nothing.
  return head === undefined ? undefined : [head, ...rest];
}

/**
 * **A synthesis's sources, read as a non-empty tuple or not at all** (Task
 * 8.6.3) — {@link readFindingEvidence}'s own shape and its own reason.
 *
 * The backend holds the non-emptiness in a tuple the compiler enforces, so a
 * `sourceFindingIds: []` reaching a reader is a malformed frame from a server
 * this product wrote rather than *a synthesis with no sources* — a state the
 * domain type makes untypeable, and a block saying *this rests on nothing*
 * would be ADR 0029's fully-formed claim about nothing. One unreadable id
 * therefore takes the frame rather than being dropped from the list, which is
 * also the one route to an empty tuple a length check could not see.
 */
function readSourceFindingIds(
  raw: unknown,
): readonly [string, ...string[]] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;

  const ids: string[] = [];
  for (const candidate of raw) {
    if (!isNonEmptyString(candidate)) return undefined;
    ids.push(candidate);
  }

  const [head, ...rest] = ids;
  // As above: `length` tells the compiler nothing, and the destructuring is
  // what turns `ids.length >= 1` into the tuple type.
  return head === undefined ? undefined : [head, ...rest];
}

/** One item. Every optional is **omitted** rather than set to `undefined`,
 * which under `exactOptionalPropertyTypes` are different types and is the whole
 * reason {@link WireEvidence}'s optionals are declared the way they are. */
function readEvidenceItem(raw: unknown): WireEvidence | undefined {
  if (!isRecord(raw)) return undefined;

  const {
    evidenceId,
    kind,
    source,
    observedAt,
    retrievedAt,
    method,
    security,
    rawData,
  } = raw;

  if (
    !isNonEmptyString(evidenceId) ||
    !isNonEmptyString(source) ||
    !isNonEmptyString(retrievedAt) ||
    !isNonEmptyString(rawData)
  ) {
    return undefined;
  }

  return {
    evidenceId,
    ...(isEvidenceKind(kind) ? { kind } : {}),
    source,
    ...(isNonEmptyString(observedAt) ? { observedAt } : {}),
    retrievedAt,
    ...(isNonEmptyString(method) ? { method } : {}),
    ...(isNonEmptyString(security) ? { security } : {}),
    rawData,
  };
}

function readToolOutcome(raw: unknown): WireToolOutcome | undefined {
  if (!isRecord(raw)) return undefined;
  const { kind } = raw;
  if (kind === "ok") {
    return isRecord(raw.value) ? { kind: "ok", value: raw.value } : undefined;
  }
  if (kind === "refused") {
    return typeof raw.reason === "string"
      ? { kind: "refused", reason: raw.reason }
      : undefined;
  }
  // *The question does not arise* — a third claim rather than a refusal, and
  // read off `because` rather than `reason` so a flattened frame fails to
  // decode here rather than rendering as *unavailable* to a reader who would
  // then reasonably wait.
  if (kind === "inapplicable") {
    return typeof raw.because === "string"
      ? { kind: "inapplicable", because: raw.because }
      : undefined;
  }
  return undefined;
}
