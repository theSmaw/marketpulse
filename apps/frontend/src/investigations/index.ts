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

export {
  useInvestigation,
  CONNECTION_LOST_SENTENCE,
} from "./use-investigation.js";
export type {
  InvestigationControl,
  UseInvestigationResult,
} from "./use-investigation.js";

// **Whether this service holds the id in the address** (Task 8.1.1) — the
// workspace route's own two states, and deliberately not a replay. The hook is
// here rather than in the route for the reason stated at the top of this file:
// the stream stays private, and every subscription comes with the state that
// interprets it. The pure half travels with it so the route can render a
// sentence rather than choose one. **Task 8.1.2's replay hook is expected to
// absorb this** — see `use-investigation-attachment.ts`' own header.
export { useInvestigationAttachment } from "./use-investigation-attachment.js";
export type {
  InvestigationAttachment,
  UseInvestigationAttachmentResult,
} from "./use-investigation-attachment.js";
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
} from "./investigation-checklist-state.js";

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
