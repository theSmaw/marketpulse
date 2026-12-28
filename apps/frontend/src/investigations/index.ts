// The `investigations` module — Epic 7's own feature module, `market/
// index.ts`'s precedent followed exactly: this file is the module's API,
// everything else under this directory is its business, and
// `eslint.config.mjs`'s feature-module boundary enforces it rather than
// relying on anyone remembering.
//
// What is NOT re-exported, deliberately, mirrors `market/index.ts`'s own
// choices: `investigation-stream.ts`'s `startInvestigation`/
// `streamInvestigationEvents` stay private, because nothing outside this
// module should be able to open a stream directly — every subscription
// comes with the state that interprets it, which is `useInvestigation`'s
// whole job. `investigation-event.ts`'s decoder and its wire types stay
// private too: a consumer wants a checklist, never a raw frame.
//
// **Amended 2026-12-15 by Task 8.2.3, and the amendment is narrow on purpose.**
// The decoder and every event type stay private exactly as above — what leaves
// this module now is one wire type, `WireEvidence`, because it is the shape of
// `ChecklistStepView.evidence`'s own items and `EvidenceLedger` is the first
// surface that draws them. A consumer still wants a checklist; it now also
// wants a name for one row of the thing hanging off it, and declaring a second
// copy of that shape under `src/components/` would be two homes for one wire
// contract. The rule the header states is unchanged for everything else: no
// frame, no envelope and no decoder crosses this line.

export type { WireEvidence } from "./investigation-event.js";
export type { StepEvidenceView } from "./investigation-checklist-state.js";

// **Real evidence views, built by running real facts through the real chain**
// (Task 8.2.3) — `src/fixtures/bar-series.ts`' convention, and inside this
// module rather than in `src/fixtures/` because two stages of that chain (the
// decoder, the reducer) are this module's own business. See
// `evidence-fixtures.ts`' header for the recorded run they come from and for
// the one thing in them that is a reconstruction rather than a recording.
export {
  BREADTH_EVIDENCE,
  FULL_EVIDENCE,
  REFUSAL_EVIDENCE,
} from "./evidence-fixtures.js";

export {
  useInvestigation,
  CONNECTION_LOST_SENTENCE,
} from "./use-investigation.js";
export type {
  InvestigationControl,
  UseInvestigationResult,
} from "./use-investigation.js";

// **One investigation, addressed by id, replayed from its own event log** (Task
// 8.1.2) — `/investigations/:id`'s one hook and its only subscription. The hook
// is here rather than in the route for the reason stated at the top of this
// file: the stream stays private, and every subscription comes with the state
// that interprets it. The pure half travels with it so the route can render a
// sentence rather than choose one.
//
// **It absorbed Task 8.1.1's `useInvestigationAttachment`**, which was
// scaffolding by its own header's admission and is deleted: a page with two
// hooks each opening the same stream is two subscriptions for one page.
export { useInvestigationReplay } from "./use-investigation-replay.js";
export type {
  InvestigationReplay,
  UseInvestigationReplayResult,
} from "./use-investigation-replay.js";
export {
  attachmentCauseOf,
  investigationAttachmentFailure,
  investigationAttachmentSentence,
} from "./investigation-attachment.js";
export type {
  InvestigationAttachmentCause,
  InvestigationAttachmentFailure,
} from "./investigation-attachment.js";

// **The highlight's own lifetime, Task 7.4.3.** The holder lives in `App.tsx`
// — outside every route, because it is the one element that outlives the
// navigation from the page that produces a command to the page that draws it
// — so the reducer that decides what the holder becomes is part of this
// module's API rather than its business. `highlightOutlivesChannelEnd` is
// NOT: it is read only by the hook, which is the one thing here that watches
// a stream end.
export { applyWorkspaceHighlight } from "./workspace-highlight.js";
export type {
  WorkspaceHighlightCommand,
  WorkspaceHighlightState,
} from "./workspace-highlight.js";

export type {
  ChecklistRunState,
  ChecklistState,
  ChecklistStepStatus,
  ChecklistStepView,
  // **The composed claim's own view** (exported 2026-12-27 by Task 8.6.4) —
  // part of this module's API rather than its business now that
  // `InvestigationChecklist` draws it: the block takes the value as a prop
  // rather than re-deriving it from `ChecklistState`, so the type has to cross
  // the module boundary with it.
  SynthesisView,
} from "./investigation-checklist-state.js";

// **How many rows a checklist holds** (exported 2026-12-10 by Task 8.1.2). The
// arity is part of this module's API rather than its business now that a SECOND
// surface draws the rows: a test asserting *the whole checklist is drawn* would
// otherwise spell the number itself, which is the second home
// `the-checklist-seeds-one-row-per-tool` exists to refuse. The constant's own
// home is unmoved.
export { INVESTIGATION_STEP_COUNT } from "./investigation-checklist-state.js";

// **The run-level sentence and the never-ran predicate** (Task 7.5.3) — part
// of this module's API rather than its business, because the component that
// draws them lives outside it while the hook that speaks the same sentence
// lives inside. One home, two renderings; see `run-outcome.ts`'s own header.
export { describeRunOutcome, stepNeverRan } from "./run-outcome.js";

// **`/`'s `Current investigations` region's read side** (Task 7.6.1) — the rows
// the region draws, the padding that keeps it one height and the two sentences
// it can say. The same split every region on that screen uses: the pure half is
// part of this module's API and the component that draws it lives under
// `src/components/`. Nothing here orders or caps —
// `selectCurrentInvestigations` does both, server-side.
export {
  NO_INVESTIGATIONS,
  RESERVED_CURRENT_INVESTIGATIONS,
  currentInvestigations,
  investigationsFailureSentence,
  withHeldInvestigationRows,
} from "./current-investigations.js";
export type {
  CurrentInvestigationsFailure,
  CurrentInvestigationsView,
} from "./current-investigations.js";
