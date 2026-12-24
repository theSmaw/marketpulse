import type { FindingType } from "@marketpulse/shared";

// **What the comparison region is currently about, and what a caller can ask
// of it** (Task 8.5.5, Story 8.5's AC 6).
//
// Two exports and one builder, all three of them about the same question: the
// region on `/investigations/:id` draws a picture for *the claim a reader is
// standing on*, and until this module existed that fact travelled as a
// `ChecklistStepView` prop — a whole decoded row, fresh on every reducer write,
// carrying a claim string, an evidence list, a confidence and a glyph status,
// of which the chart reads three fields.
//
// ## Why a typed value rather than a finding, and never an id
//
// Story 8.5's Gate 1 decision 5: evidence-to-chart linking is a reader's own
// gesture into frontend state, never a `WorkspaceCommand` and never a reach
// into another component's internals. A handle taking a **finding id** would
// have to resolve it against the route's own event log to find out what to
// draw, which is exactly that reach — the region would need to know how an
// investigation's replay is stored to answer *what am I drawing*. A handle
// taking a **`WireFinding`** would be worse again: a wire type is a decoding
// concern and this region does no decoding.
//
// So what travels is the three facts the picture is a function of — which claim
// kind, which security, and which comparator if there is one — and nothing
// else. Every one of them is already decoded, already typed, and already on
// the step the timeline reports.
export interface ComparisonSubject {
  /**
   * The security the run is about.
   *
   * **Optional, for one state that is unreachable in practice and handled
   * rather than asserted away**: a claim can only arrive on a step of a run
   * that has started, and `INVESTIGATION_STARTED` is what names the subject —
   * so a `kind` with no `symbol` beside it is the run having told us what it
   * found before it told us what it is about. `NO_SUBJECT_YET` is the sentence
   * for it.
   */
  readonly symbol?: string;

  /**
   * The focused finding's kind, which is what decides whether a chart applies
   * at all and, where one does, whether it draws one series or two.
   *
   * **Absent where the focused row has reported no claim yet** — queued,
   * running, `failed`, or a carried-forward row whose stale claim was dropped.
   * That is a fact about the **run** rather than about a claim, which is why it
   * is the absence of this field rather than an eighth `FindingType`:
   * `NO_CLAIM_ON_THIS_STEP` and the two `describeComparisonAbsence` sentences
   * say different things and this product already keeps them apart.
   */
  readonly kind?: FindingType;

  /**
   * What the claim compared the subject against — `comparedWith` off the wire
   * (Task 8.5.1).
   *
   * **Absent, never `undefined`-as-present**, which under
   * `exactOptionalPropertyTypes` are different types: five of the seven claim
   * kinds have no comparator at all, and a **refused** comparison carries none
   * either, because `createUnevidencedFinding` mints none by decision. The
   * region reads that absence beside a comparing kind as the refusal it is.
   */
  readonly comparedWith?: string;
}

/**
 * **What a caller can ask the comparison region to do** (Story 8.5's AC 6).
 *
 * `MarketTopologyHandle`'s own shape and its own discipline: void methods, a
 * single nullable argument where one is needed, and a documented contract for
 * what each one does while there is nothing drawn.
 *
 * ## The real, present caller is this story's own selection wiring
 *
 * Corrected at Story 8.5's Gate 1, and it is the reason this interface is
 * shaped the way it is rather than a guess at a future one: the justification
 * in the story's first draft (*so a future caller could drive it without
 * building a `WorkspaceCommand`*) was scaffolding ahead of the step, exactly
 * like Story 8.1's own reserved-slot mistake. A handle built for a
 * hypothetical Epic 10 producer has no caller to shape its signature.
 *
 * `InvestigationRun`'s own layout effect — *which step is focused* translated
 * into *what the chart draws* — calls {@link setSubject} on every selection
 * change, and it is the only caller of it in the application. A later,
 * deterministic producer (Epic 10's agent, driving an investigation it is
 * running) inherits that same stable call for free, having had no say in it.
 *
 * ## The no-op contract, which differs from the topology's in one way worth
 * ## knowing
 *
 * `MarketTopologyHandle`'s methods are no-ops *while nothing is mounted*
 * because that component owns an imperative renderer that may not have
 * started. Here the thing that may not be drawn is the region itself: the
 * panel is rendered in the route's `attached` state and in no other. The
 * component implementing this handle is therefore mounted in **every** state —
 * it returns `null` in the three that draw nothing — so both methods are safe
 * to call at any time, and a subject set before a run has attached is **held**
 * and applied to the first frame the region draws, which is
 * `setHighlight`'s own division one component over.
 */
export interface ComparisonChartHandle {
  /**
   * **Draw the comparison for this claim — or clear it.**
   *
   * `null` is *nothing is selected*, which is every first paint: the region
   * draws `NO_STEP_SELECTED` and asks for no series. A value is a claim a
   * reader is standing on, and what is drawn for it — a pair, a single series,
   * or one of four honest sentences — is this region's own derivation from the
   * three fields on {@link ComparisonSubject}.
   *
   * **One nullable argument rather than a `setSubject`/`clear` pair**, which is
   * `MarketTopologyHandle.setHighlight`'s own recorded judgement taken again
   * for the same reason: there is exactly one *what is this region about* here
   * and this assigns it, so clearing is the same code path as setting. Two
   * methods would be two paths to one fact, and the one that gets forgotten is
   * always the clearing.
   *
   * A no-op in the sense that matters while the region draws nothing — there
   * is no picture to change — **but the value is still held**, so the first
   * frame the region draws is drawn for the claim the reader is actually on
   * rather than for nothing.
   */
  setSubject(subject: ComparisonSubject | null): void;

  /**
   * **Draw the picture the way a fresh arrival draws it**, discarding whatever
   * answer is currently being held on screen.
   *
   * ## It is not the topology's `resetView`, and the difference is stated
   * ## rather than implied
   *
   * `MarketTopologyHandle.resetView` puts a dragged, zoomed market back at pan
   * 0 and zoom 1. **This plot has no pan and no zoom** — it has one axis, taken
   * from the window the route asks for, and a reader cannot move it. So there
   * is no camera to reset, and a method claiming to reset one would be a
   * mechanism with nothing behind it.
   *
   * What this region *does* accumulate across a reader's presses is a **held
   * answer**: `bar-series-view.ts`' `stale` idiom keeps the last real series on
   * screen while a newer request is in flight, so a picture can be a picture of
   * the previous claim for as long as the next read takes. This method drops
   * that, by re-mounting the region's own drawn subtree: the next paint shows
   * only what the current request has actually answered, which for an
   * unanswered one is `ChartVacancy`'s honest empty frame.
   *
   * **It has no caller in the application today, and that is said here rather
   * than left for a reader to discover.** `setSubject` above is this story's
   * own wiring and is called on every arrow press; this one is the handle's
   * second half, required by this task's brief and implemented for real rather
   * than stubbed. The condition under which it gains a caller is a real one —
   * *the first control or producer that asks this region to show only what it
   * has been answered* — and until that fires, its proof is a unit test.
   *
   * A no-op while the region draws nothing: there is no subtree to re-mount.
   */
  resetView(): void;
}

/**
 * **The step a reader is standing on, as the value the chart is a function
 * of** — the one derivation, so the route's effect has no shape decisions in
 * it.
 *
 * Pure, and keyed on **primitives** rather than on a `ChecklistStepView`: a
 * decoded row is a fresh object on every reducer write (Task 8.5.2's own
 * finding), so an effect keyed on one would fire on every live event rather
 * than on a reader's press. The caller reads the three fields off the row at
 * render and passes them; this returns the value, or `null` where nothing is
 * selected at all.
 *
 * Every field is spread conditionally rather than assigned possibly-`undefined`
 * — `exactOptionalPropertyTypes` is on, and *absent* is the shape this product
 * uses for *there is none*, from `Evidence.observedAt` down.
 */
export function comparisonSubjectFor({
  focused,
  kind,
  comparedWith,
  symbol,
}: {
  /** Is a row focused at all? `false` is every first paint. */
  readonly focused: boolean;
  readonly kind?: FindingType | undefined;
  readonly comparedWith?: string | undefined;
  readonly symbol?: string | undefined;
}): ComparisonSubject | null {
  if (!focused) return null;

  return {
    ...(symbol === undefined ? {} : { symbol }),
    ...(kind === undefined ? {} : { kind }),
    ...(comparedWith === undefined ? {} : { comparedWith }),
  };
}
