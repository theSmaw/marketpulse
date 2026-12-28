import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { Link } from "react-router";

import type {
  ChecklistState,
  ChecklistStepStatus,
  ChecklistStepView,
  SynthesisView,
} from "../../investigations/index.js";
import {
  CONNECTION_LOST_SENTENCE,
  describeRunOutcome,
  stepNeverRan,
} from "../../investigations/index.js";
import { cx } from "../../cx.js";
import { investigationPath } from "../../routes/paths.js";
import a11y from "../../styles/a11y.module.css";
import { linkClassName } from "../Button/Button.js";
import { ConfidenceMark } from "../ConfidenceMark/ConfidenceMark.js";
import { EvidenceLedger } from "../EvidenceLedger/EvidenceLedger.js";
import { Icon } from "../Icon/Icon.js";
import { LifecycleGlyph } from "../LifecycleGlyph/LifecycleGlyph.js";
import type { LifecycleState } from "../LifecycleGlyph/LifecycleGlyph.js";
import { Marker } from "../Marker/Marker.js";
import styles from "./InvestigationChecklist.module.css";

// The one-line checklist beneath `Investigate` — `PRODUCT_SPEC.md` §14's own
// example shape, `✓ Measure move 120 ms` (Task 7.1.4).
//
// ## Invisible before any press
//
// `checklist === undefined` renders `null`, no reserved room at all. Gate 1's
// own settled decision over the always-visible-and-reserved alternative: a
// reader who has never pressed `Investigate` sees nothing, which is what keeps
// this region out of the "a reserved region nobody has built" pattern Story 4.7
// already routed as a defect once.
//
// ## Where the control sits — and why it moved
//
// The `Investigate` button itself is NOT rendered by this component: it is
// `SecurityExplorer.tsx`'s own `<Region meta={...}>`, `Panel`'s `meta` slot.
// This was the task's first-choice placement, measured at **47 → 53 px**
// against a body-row alternative measured at **595 → 635 px** — a control
// added to the header costs this panel 6px; one added as a body row costs it
// 40px, because the row's own height and the gap above the score band are
// both new. The 6px version was shelved at first on a narrower question (does
// a 28px button sit awkwardly in a 22px heading line?) and the 40px version
// shipped instead — until `search-keyboard.spec.ts`'s own "no tab stop lands
// under the chrome" walk found that the 635px panel exceeds the 605px
// available between the sticky masthead and the sticky status bar at
// 390×780, landing this region's own ADR-0039 tab stop with its top edge
// behind the header. Re-sited into `meta` at this task's own close: 601px
// clears that budget, and the header-height question turned out to be the
// smaller cost by a wide margin once a real keyboard walk measured both.
//
// **The 4px of headroom in the paragraph above is GONE, measured 2026-11-20
// (Task 7.2.7), and no row treatment brings it back.** The paragraph stays
// standing because its reasoning is why this component sits where it does.
// What is no longer true is its arithmetic: with six rows the panel is
// **781px** at 390×780 and 768×780 and **763px** at 1024 and 1440, against a
// scroll-padding box of 613/670/690/690 — and the panel is **603px before
// any press at all**, so the first row of anything overflows the narrow
// budget. At 390 the region's own tab stop then lands 88px behind the
// masthead, because the browser does not scroll a target it already
// considers in view; `search-keyboard.spec.ts`' own predicate excludes an
// element at least as tall as the viewport, deliberately, so it went blind
// to this when the panel crossed 780px rather than catching it. Three
// progressively tighter row treatments were measured (no row padding, a 4px
// gap, micro type): the panel came down to 743px and the clearance stayed
// negative in every arm. **Decided 2026-11-20 by the Product Owner: the
// 605px/390×780 fit-budget is WITHDRAWN as a target.** The shipped
// `focusIsObscured` predicate's viewport-height exclusion is the real rule
// going forward — an element at least as tall as the viewport is not
// "obscured", because the browser will not scroll a target it already
// considers in view. `docs/GAPS.md` carries the figures and the decision.
// Nothing in this file was changed for it.
//
// `queued` = `Marker shape="dashed"` (its own existing meaning, "not yet"),
// `running` = `Marker shape="ring"`, `completed` = `Icon name="check"`,
// `failed` = `Icon name="alert"` (Task 7.5.1 — a fourth SHAPE and no hue at
// all, this product's standing rule that colour is never the sole encoding;
// the triangle is distinct from the tick in greyscale and at 390). The
// security-identity arrival mark two hundred pixels up this same page is
// already a solid disc meaning *a bar arrived*; a second disc here meaning *a
// step finished* would be a fourth meaning for one silhouette, which `Marker`'s
// own header already refused once. No state here spends colour either — the
// glyph alone tells the three states apart, confirmed in a greyscale
// permutation in this file's own stories.
//
// ## The breathing ground, and why it has a floor
//
// `running` grows a pulsing row-ground only past 160 ms (`styles.breathing`,
// below) — `use-investigation.ts`'s own citation of `use-pending-panel.ts`'s
// `SHOW_AFTER_MS`, ADR 0028's cover threshold. A one-step run against this
// story's one tool typically finishes under that floor, so the ordinary case
// never breathes at all, which is the same argument `ChartPending`'s own cover
// makes for its slower threshold.
//
// ## The duration column is reserved, not appearing
//
// `.duration` has a fixed inline-size from first paint, filled with a held
// space until a real figure lands — so the row's own width does not shift
// the moment a `durationMs` arrives, the same `NBSP` idiom `AbnormalMove.tsx`
// uses throughout its own column.
//
// **Since Task 7.5.3 that reserve has a second tenant**: a row that never ran,
// because the reader stopped the investigation or its orchestrator failed,
// draws `not run` there instead of the held space. Zero new layout — the
// column was already `8ch` — and the word is what tells that row from the
// identical-looking one still waiting its turn, which draws the same dashed
// marker on purpose.
//
// ## The run-level sentence
//
// One line under the rows, from `describeRunOutcome` — absent entirely for a
// run where every step completed, which is the ordinary case and is unchanged
// by this task. The same builder is what the live region speaks, so there is
// one string with two renderings rather than two that agree today.
//
// ## The live region
//
// One `role="status"`, scoped to this component and never to the whole
// region, persistent for as long as this component is mounted — matching
// `BarSeriesPanel`/`ChartReading`'s own shape exactly: first in the tree,
// never removed, so a screen reader is already attached to it before there is
// anything to say.

export interface InvestigationChecklistProps {
  /** `undefined` means nothing to show yet — see the header. The
   * `Investigate` control itself lives outside this component entirely
   * (`SecurityExplorer.tsx`'s own `<Region meta={...}>`) and is never
   * hidden, whatever this is. */
  readonly checklist: ChecklistState | undefined;
  /** What the live region should currently hold. Owned by
   * `use-investigation.ts`, which is the only thing with a clock. */
  readonly announcement: string;
  /** Has the active run been `running` for more than the 160 ms cover
   * threshold — `use-investigation.ts`'s own flag, the SAME one that
   * gates its "started" announcement. Gates the breathing ground below
   * rather than `step.status === "running"` alone: this component has no
   * clock of its own, so a run that finishes in a handful of
   * milliseconds must be told, not timed, that it never crossed the
   * floor. */
  readonly pastCoverThreshold: boolean;
  /**
   * **Is the security on screen one this product tracks?** (Task 7.4.4) —
   * `true` only once `GET /securities` has answered, and for **two** reasons
   * rather than one: no row at all, or a row whose `status` is not `active`.
   *
   * **The second reason is the one that matters and the first draft of this
   * prop did not have it.** `GET /securities` does not filter on `status`, by
   * an explicit decision of its own, so the deployed store's two real untracked
   * rows (`PSKY` and `WBD`) are served and found — while the backend's refusal
   * is keyed on the **curated file**, which those two were deleted from. A
   * presence-only check is therefore silent on the only untracked securities
   * that actually exist. `SecurityExplorer.tsx`'s own call site carries the
   * full account.
   *
   * It exists for one sentence, and only this component can draw it in the
   * right place: `get_related_securities` refuses an untracked subject outright
   * (`related-securities.ts`' `untrackedRefusal`, Task 7.4.1), so **no
   * `WORKSPACE_COMMAND` is ever sent** and `/`'s topology does not react at
   * all. Without a word here that absence is indistinguishable from the
   * feature being broken, which is ADR 0029's rule arriving at a refusal rather
   * than at a figure: an absence is a stated fact, never silence.
   *
   * **A boolean the route derives rather than a response field**, because the
   * route already holds both halves — the universe answer and the symbol off
   * the address — and the backend's own refusal reaches no surface. The
   * reversal trigger is a condition: *the first refusal on this path a reader
   * needs told apart from another one.*
   */
  readonly subjectUntracked: boolean;
  /**
   * **Is the surface drawing this component the one the workspace link would
   * open?** (Task 8.1.4) — `true` suppresses the `Open investigation` link
   * below and changes nothing else.
   *
   * It exists because Task 8.1.3's link is keyed on `investigationId !==
   * undefined` and nothing else, which was exactly right while
   * `/securities/:symbol` was the only surface drawing this component — and is
   * nonsensical on the second one. `/investigations/:id` rebuilds its checklist
   * from the very run it is addressed by, so that condition is **always** true
   * there and the link resolved to the page already on screen: measured at
   * `Open investigation|/investigations/0027f208-…` against the route of the
   * same id. A link to the current page is not a destination.
   *
   * **Optional, defaulting to `false`, which departs from `subjectUntracked`'s
   * own required-prop convention above — deliberately.** That prop is a
   * question a caller must ANSWER (a surface either has read the universe or
   * has not, and both answers draw something). This one is a question a caller
   * can only get wrong by being the destination, and a surface cannot be the
   * destination by accident: it is `/investigations/:id` and nothing else.
   * Defaulting to *show the door* keeps every other caller — the forty-odd
   * fixtures and stories, and `SecurityExplorer`'s own call site — drawing
   * exactly what Task 8.1.3 shipped.
   */
  readonly suppressWorkspaceLink?: boolean;
  /**
   * **May a reader open each row's evidence?** (Task 8.2.3) — `true` grows a
   * chevron toggle in a fourth grid column and nothing else; `false` draws
   * exactly what Story 7.5 shipped, to the pixel.
   *
   * **Optional and defaulting to `false`, `suppressWorkspaceLink`'s own shape
   * above rather than `subjectUntracked`'s.** Gate 1 settled that the evidence
   * disclosure belongs to the workspace route alone: `/securities/:symbol`'s
   * own panel is already 603px before any press and 781px with six rows at
   * 390×780 (this file's own header), and a surface whose whole subject is one
   * investigation is where there is room to read its provenance. So the
   * default is the shipped behaviour and `InvestigationRun.tsx` is the one
   * caller that opts in — the forty-odd fixtures, stories and
   * `SecurityExplorer`'s own call site are unchanged by this task.
   *
   * It is a question a caller can only get wrong by being the wrong surface,
   * which is that prop's own stated test for when a default is safe.
   */
  readonly showEvidence?: boolean;
  /**
   * **Is this surface the investigation TIMELINE?** (Task 8.4.1) — `true`
   * orders the rows by when each step actually started and makes the list one
   * roving-`tabIndex` group; `false` draws exactly what Story 8.2 shipped, in
   * queue order, with no stop on any row.
   *
   * **Optional and defaulting to `false`, `showEvidence`'s own shape rather
   * than `subjectUntracked`'s** — the third prop in this component to answer
   * *which surface am I*, and a caller can only get it wrong by being the
   * wrong surface. `/securities/:symbol` draws this component inside
   * `Abnormal-move indicators`, where the rows are a progress readout beside
   * a score: ordering them by start instant would re-order a list a reader is
   * watching fill, and seven new tab stops there would land inside a panel that
   * is already 781px with six rows at 390×780 (this file's own header).
   *
   * **The two behaviours travel together on one prop rather than two**,
   * because they are one decision: a roving list is only worth a reader's tab
   * stop where the rows are the page's subject, and that is the same surface
   * where the running order is worth drawing. Splitting them would let a
   * caller ask for a re-ordered list nobody can reach, or a reachable list
   * drawn in an order that is not the one it announces.
   */
  readonly timeline?: boolean;
  /**
   * **Report which step a reader's focus is actually on** (Task 8.5.2) —
   * *selection IS focus*, settled at Story 8.5's own Gate 1, so this is the
   * whole of the selection mechanism the comparison region reads. There is no
   * second gesture and no `aria-selected`.
   *
   * **`undefined` until a reader has reached this list**, which is
   * {@link useStepStop}'s own `selected` rather than its `stop`: the two differ
   * on exactly the first paint, where `Tab` has a row to land on and a reader
   * has chosen none, and a caller told *row 0* there would draw a claim nobody
   * selected.
   *
   * ## A callback rather than the stop lifted to the route
   *
   * The two shapes were weighed and this is the cheaper correct one.
   * {@link useStepStop}'s state is written from a `focus` event **on the
   * list**, recovered from a `data-step-key` read off the DOM, and compared
   * against the rows as last drawn — three things that are facts about this
   * component's own markup. Lifting it would hand the route a hook that reads
   * elements the route does not render, and duplicating it would put two
   * answers to *which row is focused* one component apart, which is the defect
   * rather than the wiring.
   *
   * So this is `SecurityExplorerProps.onLiveFocus`' own shape, deliberately:
   * `App` passes that one a `useState` setter, stable for the life of the
   * application, and the effect below runs when the **value** changes. This
   * route passes the same thing.
   *
   * ## It carries a QUEUE POSITION, never a step
   *
   * A primitive, for two reasons. A `ChecklistStepView` is a fresh object on
   * every reducer write, so an effect keyed on one would fire on every live
   * event rather than on a reader's own press. And a position is resolved
   * against `ChecklistState.steps` by the caller at **render**, so there is
   * nothing stale to clear — which is why this callback has no withdrawal and
   * no cleanup, unlike both of the effects it takes its shape from: a position
   * pointing at a step that is no longer there resolves to nothing on the next
   * render, by construction.
   *
   * The position is the step's own place in `ChecklistState.steps` — the queue
   * order, never the drawn order, which on the timeline are different arrays
   * (see {@link orderRows}).
   */
  readonly onFocusedStep?: (queuePosition: number | undefined) => void;
  /**
   * **May this surface draw the composed claim?** (Task 8.6.4, Story 8.6's
   * exit criterion) — `true` draws {@link SynthesisBlock} first in the panel,
   * above the `<ul>`, and changes nothing else; `false` draws exactly what
   * Story 8.5 shipped, to the pixel.
   *
   * **Optional and defaulting to `false`, `showEvidence`'s and `timeline`'s own
   * shape rather than `subjectUntracked`'s** — the fourth prop in this
   * component to answer *which surface am I*, and a caller can only get it
   * wrong by being the wrong surface. Settled at Story 8.6's own Gate 1: the
   * security page gets the seventh row and not the block, because
   * `Abnormal-move indicators`' subject is the security and a claim composed
   * from two of its rows is a fact about the **run**, which is this other
   * page's whole subject. That panel is also already 781px with six rows at
   * 390×780 (this file's own header), and this block reserves room in every
   * state including the ones where nothing is composed.
   *
   * *Reversal condition: the first time a reader is expected to read a
   * composed claim without opening the investigation.*
   */
  readonly showSynthesis?: boolean;
}

export function InvestigationChecklist({
  checklist,
  announcement,
  pastCoverThreshold,
  subjectUntracked,
  suppressWorkspaceLink = false,
  showEvidence = false,
  timeline = false,
  onFocusedStep,
  showSynthesis = false,
}: InvestigationChecklistProps) {
  const outcome =
    checklist === undefined ? undefined : describeRunOutcome(checklist);

  /** {@link TIMELINE_KEY_HINT}'s own element, named by the list's
   * `aria-describedby` — minted unconditionally, because a hook called
   * conditionally is not a hook, and referenced only on the timeline. */
  const keyHintId = useId();

  /*
   * **The rows as drawn** — every row paired with its own stable queue
   * position, in queue order unless this is the timeline. See
   * {@link orderRows} for the ordering and {@link ChecklistRow} for why the
   * position travels with the step rather than being read off this array's
   * own index.
   */
  const rows = orderRows(checklist?.steps ?? [], timeline);

  /*
   * **Called unconditionally, including on the surface that does not use it**
   * — a hook called conditionally is not a hook, which is `RankedList`'s own
   * note beside its second `useRovingStop`. What `timeline` gates is whether
   * the stop it returns ever reaches an `<li>`.
   */
  /**
   * **The `<ul>` itself, declared here and passed into {@link useStepStop}**
   * (Task 8.6.4).
   *
   * It lives in the component rather than inside the hook because the React
   * Compiler's `react-hooks/refs` rule refuses a hook that RETURNS a ref: every
   * property read on the returned object is then a ref access during render,
   * and `ref={stop.list}`, `onFocus={stop.onFocus}` and `onKeyDown=` all went
   * red together. Passing it in is the simpler shape as well as the legal one —
   * the hook asks for the element it needs and the element's one home is the
   * JSX that renders it.
   */
  const list = useRef<HTMLUListElement | null>(null);
  const stop = useStepStop(rows, timeline, list);

  /*
   * **Which rows the composed claim rests on** (Task 8.6.4) — resolved from
   * `sourceFindingIds` against the rows' own `findingId`, never from a
   * position on the wire, and empty on the surface that does not draw the
   * block at all.
   */
  const sources = showSynthesis ? synthesisSources(checklist) : [];
  const sourcePositions = new Set(
    sources.map((source) => source.queuePosition),
  );

  /*
   * **The stop, reported upward once per change** (Task 8.5.2) — see
   * {@link InvestigationChecklistProps.onFocusedStep} for why this is a
   * callback carrying a primitive rather than the hook lifted to the route, and
   * for why it has no cleanup.
   *
   * **Gated on `timeline`**, which is the one surface that has a stop at all:
   * on `/securities/:symbol` no row carries a `tabIndex`, so the value
   * `useStepStop` resolves there is the first row's position by its own
   * never-nothing rule rather than anything a reader has focused. Reporting it
   * would be this component telling a caller a reader had selected a row they
   * cannot even reach.
   */
  useEffect(() => {
    if (!timeline) return;
    onFocusedStep?.(stop.selected);
  }, [timeline, onFocusedStep, stop.selected]);

  return (
    <>
      {/*
       * First in the tree and rendered whenever this component is, which is
       * the mechanism `BarSeriesPanel.tsx` argues for at length: a live
       * region added at the same moment as its content is not reliably
       * announced, and one that is removed announces nothing at all.
       */}
      <p role="status" className={cx(a11y.visuallyHidden)}>
        {announcement}
      </p>
      {/*
       * **What the three keys do** (Task 8.4.2, Story 8.4's AC 3) —
       * `MarketTopology`'s own `TOPOLOGY_KEY_HINT` paragraph, which is the
       * precedent for a hidden description of a keyboard model rather than a
       * hint drawn on screen nobody needs.
       *
       * ## On the LIST rather than on each row, which is a trade-off rather
       * ## than the obvious reading of that precedent
       *
       * The topology attaches its hint to the one focusable element it has, on
       * `ChartReading.tsx`'s lesson that *a description on an unfocusable
       * element is a sentence nobody is ever read* — and the only focusable
       * elements here are the seven rows. Pointing each row's own
       * `aria-describedby` at this paragraph is therefore the shape that most
       * reliably reaches a listener, and it is **rejected**: a roving group's
       * whole purpose is that `Up`/`Down` are cheap, and a twenty-five-word
       * description re-read on every arrow press is the opposite of cheap. The
       * list carries it instead, where a browse-mode reader meets it on the
       * way in and a focus-mode reader does not meet it again on every step.
       *
       * **Which of those two a real listener actually gets is not readable
       * from a DOM**, and no person with a screen reader has heard this
       * surface at all (`docs/GAPS.md`'s standing section, Story 8.1's own
       * entry) — so this is a reasoned placement rather than a measured one,
       * and the alternative above is written down rather than dropped.
       *
       * Rendered only on the timeline, because it describes keys that only
       * exist there: `/securities/:symbol`'s rows carry no stop at all, and a
       * hint naming a key that does nothing is the claim-with-no-mechanism
       * `TOPOLOGY_READOUT_IDLE`'s own docblock already records paying for.
       */}
      {timeline && checklist !== undefined ? (
        <p id={keyHintId} className={cx(a11y.visuallyHidden)}>
          {TIMELINE_KEY_HINT}
        </p>
      ) : null}
      {/*
       * **The claim about the other claims, FIRST in the panel** (Task 8.6.4,
       * Story 8.6's exit criterion) — `AbnormalMove`'s own precedent, where
       * the score band is the first band of the region above the three it
       * summarises, so the surface reads summary-then-evidence.
       *
       * Inside the `checklist === undefined` guard, so a reader who has never
       * pressed anything meets no reserved room here either — this component's
       * own first rule, and the one thing the room would otherwise break.
       */}
      {showSynthesis && checklist !== undefined ? (
        <SynthesisBlock
          sources={sources}
          synthesis={checklist.synthesis}
          onSource={stop.focusStep}
        />
      ) : null}
      {checklist === undefined ? null : (
        // **A `<ul>` of `<li>`s, not a `<div>` of `<div>`s** (Task 7.3.3, AC
        // 12). A browse-mode screen reader announces "list, 7 items" and
        // each item is reachable as one unit carrying its own description,
        // claim and confidence together — the other half of the same
        // finding as the live region's own summary: a sub-second six-step
        // run used to speak only its last claim, and this is how the other
        // five become reachable to a listener who does not read the screen
        // from the top down. No visual change from this alone — `.checklist`
        // resets the list's own default marker and indent, below.
        <ul
          className={cx(styles.checklist)}
          /* See {@link useStepStop}'s own header for why this is a real `ref`
           * since Task 8.6.4 rather than an element learned from a `focus`. */
          ref={list}
          /*
           * **One roving group, on the list rather than on each row** (Task
           * 8.4.1) — `focus` and `keydown` both bubble, so one pair of
           * handlers here sees every row, which is `RankedList`'s own `<ol>`
           * shape exactly. Wired on both surfaces and inert on the security
           * page, where no row carries a `tabIndex` and therefore no row can
           * ever be the `focus` event's target or the key handler's `from`.
           */
          onFocus={stop.onFocus}
          onKeyDown={stop.onKeyDown}
          aria-describedby={timeline ? keyHintId : undefined}
        >
          {rows.map(({ step, queuePosition }) => (
            /*
             * **Keyed on the step's own stable QUEUE POSITION** (Task 8.4.1)
             * — see {@link orderRows} for why, and for the real latent defect
             * `key={step.id ?? index}` carried from Task 7.1.4 until now.
             */
            <Row
              key={queuePosition}
              step={step}
              queuePosition={queuePosition}
              breathing={step.status === "running" && pastCoverThreshold}
              neverRan={stepNeverRan(checklist, step)}
              showEvidence={showEvidence}
              isSynthesisSource={sourcePositions.has(queuePosition)}
              tabIndex={timeline ? stop.tabIndexFor(queuePosition) : undefined}
              droppedSentence={
                checklist.connectionLost &&
                queuePosition === checklist.steps.length - 1
                  ? CONNECTION_LOST_SENTENCE
                  : undefined
              }
            />
          ))}
        </ul>
      )}
      {/*
       * **What the run actually did, in one sentence** (Task 7.5.3, AC 8's
       * run-level half) — built by `describeRunOutcome`, which is also what
       * the live region speaks, so the drawn sentence and its spoken twin are
       * one string with two renderings rather than two strings that agree
       * today.
       *
       * ## A footer, not a heading
       *
       * It follows the rows for the reason `Movers`' and `Market breadth`'
       * denominators follow their figures: a sentence stating the population a
       * list was drawn from reads as a qualification of what is above it, and
       * the alternative — above the `<ul>` — would move all seven rows down one
       * line at the exact instant a reader's eye is on them, which is the
       * terminal event.
       *
       * ## Absent on an ordinary run
       *
       * `undefined` for a run where every step completed (`run-outcome.ts`'s
       * own header carries the argument), so this task adds **nothing** to the
       * ordinary success path — not a line, not reserved room, not a hidden
       * element. There is deliberately no `NBSP` reserve here: the sentence
       * only ever appears at the terminal event, after which nothing on this
       * surface moves again, so there is no later arrival for a reserve to
       * protect against.
       */}
      {outcome === undefined ? null : (
        <p className={cx(styles.outcome)} data-investigation="outcome">
          {outcome}
        </p>
      )}
      {/*
       * **Why `Investigate`'s related-securities answer is absent for an
       * untracked subject** (Task 7.4.4, Done-when 4's second half).
       *
       * ## Conditional on BOTH facts, which is ADR 0029 rather than tidiness
       *
       * `checklist === undefined` is a reader who has never pressed anything,
       * and a sentence about a step's outcome there would be an account of a
       * run that has not happened. `subjectUntracked === false` is every other
       * security — all 516 of them — where the step answers normally. So this
       * renders in exactly one state, and it is the state whose only other
       * evidence is a graph on a different route that visibly did nothing.
       *
       * ## It names the capability, not the tool
       *
       * A reader has no idea `get_related_securities` exists, and the
       * vocabulary a sentence here may spend is the one the screen already
       * uses: *related securities* is what `/`'s own highlight note says
       * (`topologyHighlightWords`), and *tracked universe* is what this
       * product's own universe surfaces say. It states no repair, because there
       * is none a reader can take — the curated file is the only thing that
       * changes it.
       *
       * ## Not a `role="alert"`, and not in the live region above
       *
       * It is a standing fact about the security on screen rather than an
       * event, and the live region above has exactly one subject (the run's own
       * progress). A reader meets this by reading the panel, which is where the
       * run's own result is.
       */}
      {checklist !== undefined && subjectUntracked && (
        <p className={cx(styles.untracked)} data-investigation="untracked">
          {UNTRACKED_SUBJECT_SENTENCE}
        </p>
      )}
      {/*
       * **The door into the investigation workspace** (Task 8.1.3, Story 8.1's
       * AC 1) — the one entry point `/investigations/:id` has from where an
       * investigation actually starts.
       *
       * ## Keyed on the id alone, never on a terminal state — and on one
       * question about the caller
       *
       * `investigationId !== undefined` and, since Task 8.1.4, `!
       * suppressWorkspaceLink` — see that prop's own docblock for why a second
       * condition was needed at all: on `/investigations/:id` the first one is
       * always true and the address it resolves to is the page already on
       * screen. The caller answers *am I the destination*; this component
       * cannot ask, because it is addressed by nothing.
       *
       * The id arrives on the
       * `POST`'s own resolution (`withInvestigationId`) or on the stream's first
       * `INVESTIGATION_STARTED`, whichever this browser sees first, so the link
       * appears while the run is still going — which is the point: the workspace
       * replays from `?from=0` and continues live (AC 2), so there is nothing to
       * wait for. It then never disappears for that run: every terminal arm,
       * `connectionLost`, and a partly-failed run all leave the id exactly where
       * it is, and the only thing that clears it is `resetForNewRun`/
       * `optimisticChecklist` — a reader pressing `Investigate` again, which is
       * a different investigation with a different address.
       *
       * **Absent, not disabled**, per `STORY.md`'s own wording: before the id
       * exists there is no address to go to, and a disabled control would
       * reserve a tab stop that answers nothing. It is the one element in this
       * component that appears and disappears under a reader, which is exactly
       * why it is NOT in `Panel`'s `meta` slot beside `Investigate`/`Stop` —
       * that control is deliberately one tab stop that never mounts or unmounts
       * (Task 7.5.2's AC 7), and the 390px fit-budget that put it there was
       * withdrawn by the Product Owner on 2026-11-20 (this file's own header).
       *
       * ## A `<Link>`, and `Button`'s classes through `linkClassName`
       *
       * `one-home-for-imperative-navigation` admits imperative navigation only
       * inside `SecurityExplorer` itself; the `href` is resolved at render from
       * the id the component already holds, so there is no handler and no race
       * — `InvestigationWorkspace`'s own precedent two files over, and
       * `NotFound`'s recorded reason: an anchor styled as a control keeps
       * middle-click, copy-link-address and the status bar.
       *
       * `secondary`/`small` rather than a bare word: this panel's only other
       * control is a `medium` `Button` in the header, and a 28px bordered
       * control at the foot of the body reads as the same vocabulary one step
       * quieter. It spends no colour at all.
       *
       * ## Last, after both sentences
       *
       * The outcome sentence and the untracked sentence are both
       * qualifications of the rows above them; a control between them would
       * split one register with another. The way out comes after everything
       * there is to read.
       */}
      {checklist?.investigationId === undefined ||
      suppressWorkspaceLink ? null : (
        <p className={cx(styles.open)}>
          <Link
            className={linkClassName("secondary", "small")}
            to={investigationPath(checklist.investigationId)}
            data-investigation="open"
          >
            {OPEN_INVESTIGATION_LABEL}
          </Link>
        </p>
      )}
    </>
  );
}

/**
 * **What the door says** (Task 8.1.3).
 *
 * Not `View evidence` — no evidence card exists until Story 8.2, and naming one
 * would promise a surface the link does not open. Not `Details`, which names
 * nothing. `Open investigation` is the noun this product already uses for the
 * object (`Investigation Workspace`, `Current investigations`) with the verb a
 * reader is actually performing.
 *
 * Exported so the label is asserted by identity rather than re-typed, which is
 * {@link UNTRACKED_SUBJECT_SENTENCE}'s own precedent in this file.
 */
export const OPEN_INVESTIGATION_LABEL = "Open investigation";

/**
 * **One home, read by this component and by its own test** (Task 7.4.4).
 *
 * Exported so the sentence is asserted by identity rather than re-typed, which
 * is the mistake a second copy of a string makes the day one of them is
 * reworded.
 */
export const UNTRACKED_SUBJECT_SENTENCE =
  "This security is not in the tracked universe, so there are no related" +
  " securities to compare it against or to highlight on the market topology.";

/**
 * One drawn row: a step and the position it holds in `ChecklistState.steps`.
 *
 * The two travel together because the render order and the queue order are
 * **not** the same order on the timeline, and every mechanism in this file
 * keys on the queue one.
 */
interface ChecklistRow {
  readonly step: ChecklistStepView;
  readonly queuePosition: number;
}

/**
 * **The rows in the order they are drawn** (Task 8.4.1, Story 8.4's AC 1) —
 * queue order everywhere, and start order on the timeline.
 *
 * ## A pure derivation at render, never a reducer-level reorder
 *
 * `ChecklistState.steps` stays in queue order for every reader of it, which
 * matters for more than tidiness: `updateStep` finds a first-time step by
 * taking the **earliest row still holding room**, `stepNeverRan` and the
 * dropped-row sentence are both positional, and
 * `the-checklist-seeds-one-row-per-tool` counts that array. A reducer that
 * sorted would make all four of those read a moving target. So the array is
 * read and a second, ordered view of it is built here, and only the timeline
 * ever asks for one.
 *
 * ## Queued steps last, in their own original order
 *
 * A queued step has no `startedAt` at all — there is no instant to sort it by,
 * and the honest place for *we have not reached this yet* is after everything
 * that has run. Within that group the queue order is what a reader already saw
 * and is the order the pipeline will actually run them in, so it is preserved
 * rather than re-derived.
 *
 * ## Stability is written out rather than relied on
 *
 * `Array.prototype.sort` is stable by specification, and this comparator falls
 * back to the queue position explicitly anyway — partly so two steps sharing
 * one instant (a sub-millisecond pair; this product's own six-step p50 is
 * 32.0 ms) have a stated answer rather than an implementation's, and partly
 * because `Infinity - Infinity` is `NaN`, which a bare subtraction would hand
 * `sort` as an opinion it cannot use.
 */
function orderRows(
  steps: readonly ChecklistStepView[],
  timeline: boolean,
): readonly ChecklistRow[] {
  const rows = steps.map((step, queuePosition) => ({ step, queuePosition }));
  if (!timeline) return rows;

  return [...rows].sort((a, b) => {
    const byStart = startKey(a.step) - startKey(b.step);
    return Number.isNaN(byStart) || byStart === 0
      ? a.queuePosition - b.queuePosition
      : byStart;
  });
}

/**
 * When a step started, as a number {@link orderRows} can compare.
 *
 * `Number.POSITIVE_INFINITY` for a step with no `startedAt` — the queued group
 * — and for one whose instant this browser cannot parse, which is the same
 * silent no-op shape the event decoder already spends on a confidence level it
 * does not recognise: an unparseable instant is not a reason to throw over a
 * row's vertical position.
 */
function startKey(step: ChecklistStepView): number {
  if (step.startedAt === undefined) return Number.POSITIVE_INFINITY;
  const parsed = Date.parse(step.startedAt);
  return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed;
}

/**
 * **Which row this is, published on the `<li>` for the roving group's own
 * handlers to read** (Task 8.4.1) — the step's queue position as a string.
 *
 * ## Why the queue position and not `stepId`
 *
 * `STORY.md` says *keyed on `stepId`, never on index or on `status`*, and the
 * **spirit** of that is what this carries: never the rendered index (which
 * moves as the timeline re-orders) and never the status (which changes under a
 * reader's stationary hands). The queue position is neither. It is one-to-one
 * with a `stepId` for the whole life of a run — `updateStep` assigns ids
 * positionally into the seeded rows and that array never reorders — and it is
 * strictly **better** than the id in the two places they differ:
 *
 *   - **A queued row has no `stepId` at all** (`id` is `undefined` until that
 *     step's own `STEP_STARTED`), so an id-keyed group would have no identity
 *     for the rows this task is adding a stop to. Seven seeded rows are a
 *     reader's first paint on press.
 *   - **`stepId` comes into existence at exactly the transition this task was
 *     written to survive.** `queued → running` is where `step.id` arrives from
 *     `undefined`, which is the latent defect in `key={step.id ?? index}`; a
 *     stop remembered by id would be lost at the same instant for the same
 *     reason, one layer up from the DOM node.
 *
 * `data-step-key` rather than reusing `data-step`, which is the row's own
 * **status** and changes on every transition — `RankedList`'s own note about
 * `data-row-key` beside `data-ticker`, in the same words: a selector asserting
 * one must never be able to read the other.
 */
const STEP_KEY_ATTRIBUTE = "data-step-key";

/** Every focusable step row in one list, in DOM order — `linksIn`'s own shape
 * in `RankedList.tsx`, over `<li>`s rather than anchors. The dropped-connection
 * row carries no key and is therefore not a member, which is the point. */
const stepsIn = (list: HTMLElement): readonly HTMLElement[] => [
  ...list.querySelectorAll<HTMLElement>(`li[${STEP_KEY_ATTRIBUTE}]`),
];

/**
 * **One roving-`tabIndex` group over the timeline's steps** (Task 8.4.1, Story
 * 8.4's AC 2).
 *
 * ## Its precedent is `RankedList.tsx`'s `useRovingStop`, and it is deliberately
 * ## NOT an extraction of it
 *
 * The two are close in spirit — one stop for a whole list, written from a
 * `focus` event so a pointer moves it too, clamped rather than wrapped,
 * recovering focus when the element holding it is removed — and incompatible in
 * shape. That hook walks `a[data-row-key]` because a ranked row's stop **is**
 * its destination anchor; this one walks `li[data-step-key]` because a step row
 * has no destination and must not grow one (Gate 1's own settled reasoning
 * against an inner focusable group). Its recovery lands by **rank**, read off
 * printed ordinals that are meant to disagree with the vertical order under a
 * hold; this one lands by **queue position**, which is the one identity on this
 * surface that survives a status transition. A shared hook would have to take
 * both selectors, both identity attributes and both recovery rules as
 * parameters, which is three arguments to say *these are two hooks*.
 *
 * ## What the recovery covers, and what the key fix already covers
 *
 * Most of the shape `useRovingStop` was written for does not arise here,
 * because the `key={queuePosition}` fix means React keeps the same `<li>` node
 * across every ordinary `queued → running → completed/failed` transition: the
 * node is patched, not replaced, so focus never leaves it and there is nothing
 * to recover. The one swap that is still a real removal is the
 * **dropped-connection row** — `connectionLost` replaces the last row's subtree
 * with one carrying no `tabIndex` and no step key, so the element a reader is
 * standing on stops being a stop while staying connected.
 *
 * That is why the first condition is `InvestigationRun.tsx`'s two-part reading
 * rather than `Region`'s `isConnected` alone: *gone, or still there and no
 * longer in the tab order*. And why three `activeElement` readings are admitted
 * rather than two — a browser blurs an element the instant `tabindex` leaves
 * it, jsdom does not, and treating only the browser's reading as a dropped
 * focus would make this recovery untestable below a browser. That whole
 * paragraph is that route's own measured finding, cited rather than
 * rediscovered.
 *
 * **Focus moves; nothing is activated.** A step row has no destination and no
 * handler, so a recovered focus is a reader standing somewhere new and can
 * never be a navigation they did not ask for.
 *
 * ## The `<ul>` arrives as an argument, and it was learned from a `focus` event
 * ## until Task 8.6.4
 *
 * `useRovingStop`'s own reason (*the element is only ever read after a focus
 * has happened inside this list*) held for exactly as long as the recovery was
 * its only reader. {@link focusStep} is the second, and it is called from the
 * synthesis block **before any focus has happened anywhere**: a reader's first
 * gesture on this page can be a press on a source control, which must land on a
 * row. An event-learned element is `null` at that moment, so the press would do
 * nothing at all.
 *
 * The assignment in {@link onFocus} went with the change rather than being kept
 * beside it — two writers for one element is the defect, and
 * `event.currentTarget` there is this same `<ul>` by construction.
 */
function useStepStop(
  rows: readonly ChecklistRow[],
  timeline: boolean,
  list: RefObject<HTMLUListElement | null>,
) {
  /*
   * The whole of this hook's state, and it holds a queue position rather than
   * an index into the drawn order — written from a `focus` event rather than
   * from the key handler, so a pointer click moves the stop as well as an
   * arrow, and one `setState` per focus change rather than per render.
   */
  const [focused, setFocused] = useState<number | undefined>(undefined);

  const keys = rows.map(({ queuePosition }) => queuePosition);
  /**
   * **The row a reader has actually been on**, while it is still a member — and
   * **nothing at all** before they have reached this list.
   *
   * Split out of {@link stop} by Task 8.5.2, and the difference is the whole of
   * what that task needed: `stop` answers *where does `Tab` land*, which must
   * never be nothing, and this answers *which row has the reader chosen*, which
   * on every first paint is nothing. The comparison region reads this one —
   * drawing a chart for the row `Tab` happens to point at is a claim nobody
   * asked this surface to make.
   */
  const selected = keys.includes(focused ?? -1) ? focused : undefined;
  /** The group's single stop: the remembered row while it is still a member,
   * and the first row otherwise — never nothing while there is a row to hold
   * it, or the list would have no stop for `Tab` to find at all. */
  const stop = selected ?? keys[0];

  /** The panel's own box, captured at the same moment, because the list itself
   * can be the thing that goes: `checklist === undefined` draws no `<ul>` at
   * all, and `closest()` on a detached node reaches nothing. */
  const box = useRef<HTMLElement | null>(null);
  /** The row that last held focus in this list — see the header for why the
   * trigger is the element rather than a `blur`. */
  const held = useRef<HTMLElement | null>(null);
  /** The keys as last drawn, so a departed row's own queue position is
   * recoverable from an element that is no longer in the list. */
  const drawn = useRef<readonly number[]>([]);

  useLayoutEffect(() => {
    const previous = drawn.current;
    drawn.current = keys;

    const was = held.current;
    if (was === null) return;
    // Gone, or still there and no longer a stop — see the header.
    if (was.isConnected && was.tabIndex >= 0) return;
    held.current = null;

    // **The reader had already moved on**, which is the one condition that is
    // about somebody else's element: taking focus off whatever they went to
    // would be a worse defect than the one being repaired.
    const active: Element | null = document.activeElement;
    if (active !== null && active !== document.body && active !== was) return;

    /*
     * **The nearest surviving step by QUEUE POSITION**, read off the keys as
     * last drawn rather than off the row's place on screen: the reader was
     * standing on a step, and which step is what the queue position names on
     * both surfaces and in both orders.
     */
    const at = previous.indexOf(
      Number(was.getAttribute(STEP_KEY_ATTRIBUTE) ?? "-1"),
    );
    const element = list.current;
    const survivors = element?.isConnected === true ? stepsIn(element) : [];
    const landing = survivors[Math.min(Math.max(at, 0), survivors.length - 1)];

    if (landing !== undefined) {
      landing.focus();
      return;
    }

    // No step row left to stand on — the panel a reader chose is still the
    // right place for them to be, and `Panel`'s own `scrollable` states are
    // focusable exactly so there is one (`InvestigationRun.tsx`'s call site).
    box.current?.focus();
  });

  function onFocus(event: FocusEvent<HTMLElement>) {
    const key = event.target.getAttribute(STEP_KEY_ATTRIBUTE);
    // A focus inside a row that is not the row itself — the evidence
    // chevron, or anything inside its card — is not this group's stop to move.
    // The row it sits in keeps the stop, which is what makes `Tab` out of a
    // disclosure return to the list rather than to the top of it.
    if (key === null) return;
    setFocused(Number(key));
    box.current = event.currentTarget.closest("section");
    held.current = event.target;
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const steps = stepsIn(event.currentTarget);
    const from = steps.findIndex((step) => step === document.activeElement);

    // A key pressed with focus somewhere that is not one of this list's own
    // rows is not this group's business — the evidence chevron is exactly that
    // position, and `Enter`/`Escape` there are Task 8.4.2's.
    if (from < 0) return;

    let to: number;

    switch (event.key) {
      case "ArrowDown":
        to = from + 1;
        break;
      case "ArrowUp":
        to = from - 1;
        break;
      default:
        /*
         * **Every other key is the browser's**, `Tab` included — a handler
         * that swallows it traps the group — and `Space` especially, because
         * these rows sit inside a `Panel` declaring `overflow: auto` and a
         * reader is relying on it to scroll. `Enter` and `Escape` are
         * deliberately absent and are Task 8.4.2's; `Home`/`End` are absent
         * because this list is seven rows and `RankedList`'s own pair exist for
         * eleven.
         *
         * `ArrowLeft`/`ArrowRight` are absent for `RankedList`'s own stated
         * reason: this is a vertical list at every width, and the horizontal
         * arrows are how a reader scrolls a panel wider than its box.
         */
        return;
    }

    // **Clamped, not wrapped** — a sequence of steps is not a ring, which is
    // the same distinction the topology's own sector walk draws between its
    // clusters (clamped) and its eleven-sector ring (wrapped).
    steps[Math.min(Math.max(to, 0), steps.length - 1)]?.focus();

    // Only after one of the two keys matched: the arrows scroll a page, and
    // these rows are inside a scrollport.
    event.preventDefault();
  }

  /*
   * **A number per row, resolved by the caller** — `useRovingStop`'s own
   * reason: what reaches `Row` is a primitive, so a stop moving from one row
   * to the next changes a prop on two rows rather than on all seven.
   */
  const tabIndexFor = (queuePosition: number): 0 | -1 =>
    timeline && stop === queuePosition ? 0 : -1;

  /**
   * **Send focus to one step's row, by QUEUE POSITION** (Task 8.6.4, Story
   * 8.6's AC 5) — the synthesis block's two source controls and nothing else.
   *
   * ## It moves focus and activates nothing
   *
   * A step row has no destination and no handler, so this can never be a
   * navigation a reader did not ask for — `useRovingStop`'s own recovery makes
   * the same promise one component over, and the one-home-for-imperative-
   * navigation check has nothing to find here because nothing navigates.
   *
   * ## The stop follows, without a second write
   *
   * `.focus()` fires a `focus` event that bubbles to {@link onFocus}, which is
   * what moves the group's single stop — so a reader sent to row 5 then
   * presses `Down` to row 6 rather than `Tab`-ing back into row 1. Writing
   * `setFocused` here as well would be a second writer for one fact.
   *
   * ## Keyed on the position, resolved against the DOM
   *
   * {@link STEP_KEY_ATTRIBUTE} is the queue position, which is the one
   * identity on this surface that survives a status transition — never an
   * index into the drawn order, which the timeline deliberately re-sorts (see
   * {@link orderRows}), and never a `stepId`, which does not exist on a queued
   * row.
   *
   * A row that is not there, or is not focusable (every row on
   * `/securities/:symbol`), is a silent no-op: the source control draws only
   * where a composed claim does, and a composed claim exists only once both of
   * its source steps have reached a terminal state.
   */
  const focusStep = (queuePosition: number) => {
    list.current
      ?.querySelector<HTMLElement>(
        `li[${STEP_KEY_ATTRIBUTE}="${String(queuePosition)}"]`,
      )
      ?.focus();
  };

  return { selected, tabIndexFor, focusStep, onFocus, onKeyDown };
}

function Row({
  step,
  queuePosition,
  breathing,
  neverRan,
  droppedSentence,
  showEvidence,
  isSynthesisSource,
  tabIndex,
}: {
  readonly step: ChecklistStepView;
  /** This row's own position in `ChecklistState.steps` — see
   * {@link orderRows}. Published as {@link STEP_KEY_ATTRIBUTE} so
   * {@link useStepStop}'s handlers and its recovery can read a row's identity
   * off the DOM, which is the one thing a `focus` event hands them. */
  readonly queuePosition: number;
  /** The roving group's answer for this row — `0` for the one row holding the
   * group's single stop, `-1` for the rest, and `undefined` on the surface
   * that has no group at all (see `InvestigationChecklistProps.timeline`),
   * where the attribute is not rendered and the row is not focusable. */
  readonly tabIndex: 0 | -1 | undefined;
  /** See `InvestigationChecklistProps.showEvidence`. */
  readonly showEvidence: boolean;
  /**
   * **Is the composed claim resting on this row?** (Task 8.6.4) — a weight step
   * on the description and **nothing else**: no geometry, no box, no ink
   * change, no glyph.
   *
   * Deliberately weak, and the second-choice answer. The stronger one — a
   * shared `--rule-strong` spine through the summary and exactly its sources —
   * is refused on a measured geometry collision: `.rowTimeline:focus-visible`
   * draws its ring **inset** because adjacent rows' border boxes touch at a
   * measured 0px, so a 2px near-black left border plus a 2px near-black ring
   * 2px inside it is two near-black verticals 2px apart on the one row a
   * reader was just sent to. *Reversal condition: the first time a timeline
   * row's focus ring stops being drawn inside its own border box.*
   *
   * `false` on every row of `/securities/:symbol`, which draws no block for
   * the step weights to acknowledge.
   */
  readonly isSynthesisSource: boolean;
  /** Past the 160 ms cover threshold — see `InvestigationChecklistProps
   * .pastCoverThreshold`. Never derived from `step` alone. */
  readonly breathing: boolean;
  /** **This row never started and never will** (Task 7.5.3) — the run settled
   * `cancelled` or `failed` while this step was still queued. Computed by
   * `stepNeverRan`, never from `step.status` alone: a queued row on a run that
   * is still going is a row waiting its turn, which is the state this word
   * exists to be told apart from. */
  readonly neverRan: boolean;
  readonly droppedSentence: string | undefined;
}) {
  // **One open flag per row, held here and nowhere else** — "multiple rows may
  // be expanded independently; no persisted selection model" (this task's own
  // Work section). There is no selection model in this product until Story 8.4,
  // and a shared one invented here would be the thing that story then has to
  // unpick. The hooks sit above the dropped-row early return because they must:
  // a conditional hook is a different component on the next render.
  const disclosureId = useId();
  const [open, setOpen] = useState(false);

  /**
   * **Is this row one the reader can stand on?** — `tabIndex` is `undefined`
   * on the security page and a number on the timeline, which is the one fact
   * this row already has about which surface is drawing it (see the prop).
   * Everything this task adds is gated on it, so `/securities/:symbol`'s own
   * markup and keyboard surface are unchanged to the attribute.
   */
  const onTimeline = tabIndex !== undefined;

  /** The disclosed card's box — focused by {@link onKeyDown}'s `Enter`, and
   * by nothing else. */
  const card = useRef<HTMLDivElement | null>(null);
  /**
   * **An `Enter` is waiting for the card to be drawn** — set in the key
   * handler, read and cleared by the layout effect below.
   *
   * A **ref** rather than a second piece of state, for two reasons that both
   * matter: a state flag would have to be cleared from inside the effect,
   * which is exactly the shape `set-state-in-effect` refuses, and it would
   * cost a second render for a value no renderer reads. `useStepStop`'s own
   * `held`/`drawn` pair is the same idiom one function up.
   */
  const entering = useRef(false);

  /**
   * **Focus moves into the card only once the DOM reflects it being open**
   * (Task 8.4.2) — a layout effect rather than the key handler, because
   * `setOpen(true)` has not rendered anything by the time that handler
   * returns and `.focus()` on an element still carrying `hidden` focuses
   * nothing at all.
   *
   * No dependency array, which is `useStepStop`'s own shape: the ref is the
   * condition, and a deps list keyed on `open` would re-run on a close too
   * for a guard to immediately reject.
   */
  useLayoutEffect(() => {
    if (!entering.current) return;
    entering.current = false;
    // The press opened it and something closed it again inside one render —
    // not reachable today, and focusing a `hidden` box if it ever is would be
    // a reader sent nowhere.
    if (!open) return;
    card.current?.focus();
  });

  const evidence = step.evidence;
  // **A `STEP_FAILED` row grows no toggle at all**, and that is an absence to
  // preserve rather than a case to add (Task 8.2.1's own amendment): a step that
  // threw mints no finding, so it carries neither `Evidence` nor a `because`
  // word and there is nothing whatsoever for a disclosure to disclose. The same
  // is true of a queued row, a running row and an `inapplicable` one — all four
  // reach here with `evidence === undefined`, which is the one condition.
  const disclosable = showEvidence && evidence !== undefined;

  /**
   * **The way into a step's evidence and the two ways back** (Task 8.4.2,
   * Story 8.4's AC 3).
   *
   * ## On the row rather than on the list
   *
   * `useStepStop`'s own handler is where `ArrowUp`/`ArrowDown` live, because
   * those move between rows and a group needs one home. These two do not:
   * `Enter` drives `open`, which is this row's own state and deliberately has
   * no shared selection model (Story 8.2's settled per-row-independent
   * decision), and the card it focuses is this row's own child. A list-level
   * handler would have to reach into seven rows' state to do either.
   *
   * Both still bubble to that handler afterwards, where they fall through its
   * `default` arm untouched — it answers two arrow keys and nothing else.
   *
   * ## `event.target !== event.currentTarget` is how *inside* is told from *on*
   *
   * The card is a child of this `<li>` and so is the chevron, so a key pressed
   * with focus in either reaches here having bubbled. The row's own press and
   * a press from inside it want opposite things from both keys, and the
   * target is the only thing that separates them — never a `ref` comparison,
   * which would answer *is it the card* rather than *is it the row*, and would
   * silently treat the chevron as the row.
   *
   * ## What each press does, and the one that does nothing
   *
   *   - **`Enter` on a row with evidence**: opens the card if shut and moves
   *     focus into it — one visible state, two gestures, converging on exactly
   *     what a pointer click on the chevron already produces. Already open, it
   *     just moves in, with no state change at all.
   *   - **`Enter` on a row with nothing to disclose**: a silent no-op. Nothing
   *     drawn, nothing announced, and `preventDefault` deliberately NOT
   *     called — there is no default to prevent and swallowing the key would
   *     make the absence feel like a failure rather than an absence. It is
   *     already visible before the press, as `ToggleReserve`'s own empty slot.
   *   - **`Escape` from inside the card**: focus returns to the row and the
   *     card **stays open**. Closing on exit would make the visible state
   *     depend on how the reader left, and would discard a card they opened
   *     independently of this one.
   *   - **`Escape` on the row with an open card**: closes it, focus stays
   *     where it is. This is the only keyboard path to shut a card now that
   *     the chevron has left the tab order.
   *   - **`Escape` on the row with nothing open**: unhandled, and that is a
   *     decision — neither `preventDefault` nor `stopPropagation`, so it
   *     bubbles to whatever a surrounding surface may one day do with it.
   */
  function onKeyDown(event: KeyboardEvent<HTMLLIElement>) {
    if (event.key !== "Enter" && event.key !== "Escape") return;

    if (event.target !== event.currentTarget) {
      // Inside the row: the card, or the chevron. `Enter` there is the
      // chevron's own click or nothing at all; only `Escape` is ours.
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.focus();
      return;
    }

    if (event.key === "Enter") {
      if (!disclosable) return;
      event.preventDefault();
      if (open) {
        card.current?.focus();
        return;
      }
      entering.current = true;
      setOpen(true);
      return;
    }

    if (!open) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
  }

  if (droppedSentence !== undefined) {
    return (
      // **No `tabIndex` and no step key**, which is the one row swap
      // {@link useStepStop}'s recovery exists for: this subtree carries
      // nothing focusable at all, so a reader standing on this row when the
      // stream drops is standing on an element that stops being a stop under
      // them — `InvestigationRun.tsx`'s own backstop, one level down. Giving
      // this row a stop instead was the alternative and is wrong for the
      // reason that route already recorded: the row is a sentence about the
      // connection rather than a step, and a group whose members include a
      // non-step is a group whose arrows walk off the list it describes.
      <li
        className={cx(
          styles.row,
          showEvidence ? styles.rowDisclosable : undefined,
        )}
        data-step="dropped"
      >
        <span
          aria-hidden="true"
          className={cx(styles.glyph, styles.glyphQueued)}
        >
          <Marker shape="dashed" />
        </span>
        <p className={cx(styles.description, styles.dropped)}>
          {droppedSentence}
        </p>
        <p className={cx(styles.duration)}>{NBSP}</p>
        {showEvidence ? <ToggleReserve /> : null}
      </li>
    );
  }

  return (
    <li
      className={cx(
        styles.row,
        breathing ? styles.running : undefined,
        showEvidence ? styles.rowDisclosable : undefined,
        tabIndex === undefined ? undefined : styles.rowTimeline,
      )}
      /*
       * **The roving stop is on the `<li>` itself — no wrapper around
       * `glyph | description | duration`** (Task 8.4.1, Gate 1's settled
       * reasoning). An inner focusable group would need an accessible name of
       * its own, and the only name available is the row's own three strings
       * run together — which is the identical objection Task 8.2.3 already
       * raised against wrapping the three shipped areas in a button, and the
       * identical geometry risk: the three areas' declarations are
       * byte-identical on both surfaces precisely because nothing has been
       * put around them.
       *
       * `undefined` rather than `-1` on the security page, so that surface's
       * markup is unchanged to the attribute: a row there is not focusable,
       * not reachable programmatically, and carries no step key for anything
       * to find it by.
       */
      tabIndex={tabIndex}
      {...(tabIndex === undefined
        ? {}
        : { [STEP_KEY_ATTRIBUTE]: String(queuePosition) })}
      /* `Enter` and `Escape` — see {@link onKeyDown}. Absent entirely on the
       * surface with no stop on any row, where nothing could ever reach it. */
      onKeyDown={onTimeline ? onKeyDown : undefined}
      // **A row's own status, readable from outside** — the same
      // `data-arrival` idiom `SecurityIdentity` already publishes for its
      // mark, and for the same reason: a row carries no role and no
      // accessible name (it is three `<p>`s in a flex line), so a browser
      // spec asserting "all seven rows painted on press" or "this step and
      // not another one completed" has nothing semantic to hold. Never
      // read by any stylesheet — the glyph is the visible encoding, and a
      // second home for that would be two things to keep in step.
      data-step={step.status}
    >
      <span
        aria-hidden="true"
        className={cx(
          styles.glyph,
          step.status === "running" ? styles.glyphRunning : styles.glyphQueued,
        )}
      >
        <StepGlyph status={step.status} />
      </span>
      <p
        className={cx(
          styles.description,
          isSynthesisSource ? styles.descriptionSource : undefined,
        )}
      >
        {step.description ?? NBSP}
      </p>
      {/*
       * **`not run` in the column that was already reserved** (Task 7.5.3) —
       * the duration's own `8ch`, held by an `NBSP` since Task 7.1.4, so a
       * stopped run's never-started rows cost **no** new layout at all. The
       * alternative measured against was a plainer `—`, which says *nothing
       * here* rather than *this never happened* and would be the third
       * meaning for a dash on a screen that already spends one on an
       * unconfigured provider.
       *
       * It is a **word**, which is what makes it survive greyscale and reach a
       * listener: the dashed marker beside it is the same glyph a row still
       * waiting its turn draws, deliberately (that row has not changed — it
       * genuinely never ran), so without this the two states are one picture.
       */}
      <p className={cx(styles.duration, neverRan ? styles.notRun : undefined)}>
        {step.durationMs === undefined
          ? neverRan
            ? NOT_RUN_WORD
            : NBSP
          : `${String(step.durationMs)} ms`}
      </p>
      {/*
       * **The disclosure, in a FOURTH grid area rather than around the three
       * that shipped** (Task 8.2.3). Wrapping `glyph | description | duration`
       * in a button was the obvious shape and is the wrong one twice over: it
       * would make the whole row one enormous control whose accessible name is
       * the description, the duration and the claim run together, and it would
       * put the three shipped areas inside a new box whose geometry nothing has
       * measured. The fourth column is additive, and the three areas' own
       * declarations are byte-identical — see `.rowDisclosable`.
       *
       * **Chevron only** (Gate 1's decision), rotated a quarter turn when open,
       * which is `UniverseTable`'s own twelve-band disclosure recipe reused
       * rather than a second one invented. No word beside it: the row already
       * carries three strings and a fourth reading `Evidence` would be a label
       * for a control whose target names itself the moment it opens.
       *
       * **An explicit `aria-label` built from the step's own description**,
       * because a chevron has no accessible name at all and `Show evidence`
       * repeated seven times down a page tells a listener nothing about which one
       * they are on. `aria-expanded` is what carries the state — the rotation is
       * not the only encoding of it, which is what lets the rotation be this
       * quiet — and `aria-controls` names the panel, which stays in the DOM
       * while shut (`hidden`) so the reference never dangles.
       *
       * A bare `<button type="button">` rather than a `Button`: that component
       * is a bounded control with a height, a padding and three variants, and
       * this is a 16px glyph inside a 26px row. `UniverseTable`'s own band
       * states the same distinction in the same words.
       */}
      {disclosable ? (
        <button
          type="button"
          className={cx(styles.toggle)}
          aria-expanded={open}
          aria-controls={disclosureId}
          aria-label={`${SHOW_EVIDENCE_LABEL} ${step.description ?? ""}`.trim()}
          data-step-evidence="toggle"
          /*
           * **Not a sequential stop on the timeline** (Task 8.4.2) —
           * `RankedList`'s own *one activatable thing per row*, arriving on a
           * surface where the row itself is now that thing. A reader pressing
           * `Tab` through seven rows would otherwise meet fourteen stops, half of
           * them an unlabelled-looking glyph whose target the other half
           * already reaches.
           *
           * **`-1` rather than removed.** It stays in the DOM, stays
           * clickable by pointer, keeps its `aria-expanded`/`aria-controls`
           * pair (which is what tells a listener the state and names the
           * panel, and `Enter` on the row changes nothing about that), and
           * stays programmatically focusable — which is what keeps
           * `useStepStop`'s *a focus inside a row is not this group's stop to
           * move* clause a real, reachable condition rather than dead code.
           *
           * `undefined` on `/securities/:symbol`, where this is still the
           * only thing on the row a key press can reach and removing it would
           * leave that surface's evidence openable by pointer alone.
           */
          tabIndex={onTimeline ? -1 : undefined}
          onClick={() => {
            setOpen(!open);
          }}
        >
          <span
            className={cx(
              styles.chevron,
              open ? styles.chevronOpen : undefined,
            )}
          >
            <Icon name="chevronRight" />
          </span>
        </button>
      ) : showEvidence ? (
        <ToggleReserve />
      ) : null}
      {/*
       * **The claim, on the row's second line** (Task 7.3.2, replacing Task
       * 7.3.1's deliberately unstyled `<p>`).
       *
       * It sits in the grid's `claim` area, spanning the description and
       * duration columns so the duration's `8ch` reserve becomes width for the
       * sentence — see `.claim` in this component's stylesheet for the
       * geometry and the settle.
       *
       * **Absent rather than empty**, which is why there is no reserved room
       * here and no `NBSP`: a queued row, a running row and an `inapplicable`
       * step each have nothing to say, and ADR 0029's rule is that a clause
       * renders only when its own data is present. It does mean the rows grow
       * as the claims land — which Story 7.2's own 603px/781px measurement
       * already put outside the withdrawn 390 fit-budget, and which this task
       * measured rather than hid from.
       *
       * **The mark leads the sentence, and the `confidence` is independently
       * optional.** A level this bundle does not recognise is dropped by the
       * decoder without dropping the claim with it, so a measured figure with
       * no mark beside it is a reachable, correct state rather than a defect —
       * `investigation-event.ts`'s own decoder case.
       *
       * **`step.stale` dims the whole line** (Task 7.3.3, AC 11) — a second
       * press's carried-forward claim, visible until THIS row's own next
       * `STEP_COMPLETED`/`FINDING_CREATED` replaces it, never argued from the
       * glyph above (which already reads queued/running exactly as a first
       * press does; only this line differs).
       *
       * **Zero focusable elements and zero click handlers** (AC 7). A `<p>` and
       * three `<span>`s, no tabindex, no role and no handler, so the claim adds
       * nothing to this row's keyboard surface — asserted structurally in this
       * component's own test rather than left as a sentence in a record,
       * because the evidence panel and the click-to-focus interaction are
       * Epic 8's by citation and the easiest way to ship them early by accident
       * is one `onClick`.
       */}
      {/*
       * **A failed step's own sentence, in the claim's own slot** (Task
       * 7.5.1). A step that threw mints no finding, so `step.claim` is
       * `undefined` and this is the one thing on that line — the two are
       * mutually exclusive rather than stacked.
       *
       * It carries no `ConfidenceMark`: there is no claim to grade, which is
       * the same treatment an `inapplicable` step already gets.
       *
       * **It does not restate the description above it** — see
       * {@link STEP_FAILED_SENTENCE} for why the first draft did and why that
       * was wrong.
       *
       * `styles.claim` is reused rather than a second class declared, so the
       * geometry, the micro type and the settle are identical to a real
       * claim's — the difference a reader meets is the glyph's shape and the
       * word, which is where this product puts a difference.
       */}
      {step.status === "failed" ? (
        <p className={cx(styles.claim)}>{STEP_FAILED_SENTENCE}</p>
      ) : step.claim === undefined ? null : (
        <p
          className={cx(
            styles.claim,
            step.stale ? styles.claimStale : undefined,
          )}
        >
          {step.confidence === undefined ? null : (
            <>
              <ConfidenceMark confidence={step.confidence} stale={step.stale} />
              {/*
               * **An explicit space, because a `gap` is invisible to a screen
               * reader** — the fix this product already ships twice, in
               * `ScoreBand`'s figure and `AbnormalMove`'s percentile cell.
               * `textContent` would otherwise run `SUPPORTED` straight into the
               * first word of the claim.
               */}{" "}
            </>
          )}
          {step.claim}
        </p>
      )}
      {/*
       * **The panel the toggle controls.**
       *
       * It stays in the DOM while shut, hidden by the `hidden` attribute, for
       * one reason: `aria-controls` must name an element that exists, and a
       * reference that dangles while collapsed is a promise about *move to
       * controlled element* that nothing can keep. `.evidence` deliberately
       * declares **no `display`** — a class that did would beat the UA's own
       * `[hidden] { display: none }` and leave a shut row drawing its evidence,
       * which is the trap `hidden` has in a CSS-Modules codebase.
       *
       * Its **content** is mounted only while open, so seven shut rows build
       * seven nothings rather than seven ledgers, and a `useId` inside the ledger is
       * not spent on a card nobody has asked for.
       */}
      {disclosable ? (
        <div
          className={cx(styles.evidence)}
          id={disclosureId}
          hidden={!open}
          /*
           * **A programmatic focus target, never a sequential stop** (Task
           * 8.4.2) — `InvestigationRun.tsx`'s own `<p tabIndex={-1}>`
           * recovery sentence, the same mechanism for the same reason: a
           * place focus can be *sent*, which `Tab` never finds on its own.
           * `Enter` on the row is the only thing that sends it here.
           *
           * **`role="group"` and an `aria-label` built from the step's own
           * description**, mirroring the chevron's own construction one
           * element up. Both are needed and for different halves: without a
           * role this is a focusable `<div>` a listener arrives at with
           * nothing announced at all, and without a name the role announces
           * as a bare, unlabelled group — the seventh one on the page. The
           * ledger inside it names each *item* (`Evidence 1 of 2 for …`);
           * this names the card.
           *
           * **It carries no live region and gains none** (AC 5). A reader
           * arrives here by moving, and what they meet is read because they
           * are standing on it — never spoken at them on an expansion, which
           * would be a second writer for a page that owns exactly one.
           */
          ref={card}
          tabIndex={-1}
          role="group"
          aria-label={`${EVIDENCE_GROUP_LABEL} ${step.description ?? ""}`.trim()}
        >
          {open ? (
            <EvidenceLedger
              evidence={evidence}
              label={step.description ?? ""}
              stale={step.stale}
            />
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/**
 * **Room where a toggle would be, and nothing else** — `.duration`'s own `8ch`
 * reserve one column over, for the identical reason.
 *
 * Without it, a row that cannot disclose anything (a `STEP_FAILED` row, a
 * queued row, an `inapplicable` one) draws its duration hard against the panel's
 * right edge while its neighbours draw theirs a chevron's width in, so a column
 * of five figures reads as misaligned. Each `<li>` is its own grid, so nothing
 * but a reserve can line them up.
 *
 * `aria-hidden` and empty: it is not a control, has no name, and must not reach
 * a listener as an unlabelled anything.
 */
function ToggleReserve() {
  return <span aria-hidden="true" className={cx(styles.toggleReserve)} />;
}

/** One row the composed claim rests on: where it sits in the queue, and the
 * step's own sentence — never a second spelling of it. */
interface SynthesisSource {
  readonly queuePosition: number;
  readonly description: string;
}

/**
 * **The rows behind the composed claim, found by FINDING ID** (Task 8.6.4,
 * Story 8.6's AC 5).
 *
 * `SynthesisView.sourceFindingIds` carries ids and nothing else, and each row
 * already knows the id of the finding it drew (`ChecklistStepView.findingId`,
 * Task 8.5.1) — so the join is here, at render, and there is no second copy of
 * *which step produced which finding* anywhere.
 *
 * **Never a position on the wire.** The synthesiser itself composes *by
 * `FindingType` rather than by index*, for the reason its own header gives: a
 * pipeline order is `index.ts`' to decide, and a pair keyed on *the second and
 * sixth rows* composes the wrong pair silently the day somebody inserts a tool.
 * A control keyed on a wire-side position would reintroduce exactly that on
 * this side of the seam.
 *
 * A source whose row cannot be found, or whose row has no sentence yet, is
 * **dropped rather than drawn as a nameless control** — the label is the step's
 * own description, one string with two renderings, so there is nothing to put
 * on a control that has no row. Not reachable today: a finding's id exists only
 * because a row drew it.
 */
function synthesisSources(
  checklist: ChecklistState | undefined,
): readonly SynthesisSource[] {
  const ids = checklist?.synthesis?.sourceFindingIds;
  if (checklist === undefined || ids === undefined) return [];

  return ids.flatMap((id) => {
    const queuePosition = checklist.steps.findIndex(
      (step) => step.findingId === id,
    );
    const description = checklist.steps[queuePosition]?.description;
    return queuePosition < 0 || description === undefined
      ? []
      : [{ queuePosition, description }];
  });
}

/**
 * **A claim about the other claims** (Task 8.6.4, Story 8.6's exit criterion) —
 * one sentence saying how broad the move is and where it is concentrated, the
 * confidence behind it, and the two rows it rests on as controls.
 *
 * ## A BLOCK, not a row, and not a `Panel` or a `Region`
 *
 * It sits outside the `<ul>` entirely, which is what lets it be **first**
 * without reopening Story 8.4's keyboard model, Story 8.5's chart pairing or
 * Story 8.3's header: the roving group walks `li[data-step-key]`, the
 * comparison region reads a queue position, and neither can see this. A
 * `Region` would be a third tab stop landing *before* the rows (ADR 0039 makes
 * a named surface a stop unconditionally), and a summary in one box beside its
 * parts in another is the relationship undrawn — the claim rests on rows **in
 * this panel**.
 *
 * ## No heading, an eyebrow instead
 *
 * `<h2> Findings` stays the one heading over both. An `<h3>` here would need a
 * second over the seven rows, which have none today.
 *
 * ## The treatment: one structural edge, and no colour at all
 *
 * A 2px `--rule-strong` left edge — `tokens.css` names *"the left edge of a
 * callout"* among that token's own uses and says it *"most says 'instrument'
 * rather than 'admin panel'"*, and `--border-width`'s own comment reserves 2px
 * for a structural marker. Everything else is weight, size and ink:
 * `Findings` (16px) → this claim (13px medium, primary) → a row's description
 * (13px regular, primary) → a row's claim (11px regular, secondary), four
 * legible steps inside one panel.
 *
 * **No ground**: `.running` animates through `--surface-sunken`, so a running
 * row would momentarily match a sunken block — two meanings at one tone on one
 * panel. **No border box, no radius, no shadow** (`EvidenceLedger`'s own
 * box-in-a-box argument). **No amber**: `--anomaly-*`, `--feed-stale`,
 * `--service-degraded` and `--provenance-synthetic` all resolve to
 * `--palette-amber`, and `amber-appears-once-in-the-rail` holds that ramp to
 * exactly two readers — this adds no third and reads no `--anomaly-*` token in
 * any declaration. **No crimson, no icon, no glyph** (this product has no
 * "summary" silhouette and `Marker`'s own header has refused a fourth meaning
 * for one shape twice). **No motion** — the room is held in every state, so
 * nothing arrives into anything, and a primary-ink sentence fading in at the
 * top of a panel would read as a notification rather than as a claim.
 *
 * ## No chevron and no evidence disclosure
 *
 * There are no `Evidence` items to disclose — a composed finding is
 * unevidenced by construction — and a disclosure holding two restated claims
 * is the prose version AC 5 forbids, wearing a disclosure's clothes.
 *
 * ## It does not speak
 *
 * Story 8.4 narrowed this page to one live-region writer and a second is the
 * defect that story protected against. A listener meets the claim by walking
 * into the panel, where it is first. `docs/GAPS.md` carries it.
 */
function SynthesisBlock({
  synthesis,
  sources,
  onSource,
}: {
  /** `undefined` until the run's own pipeline has settled, and on every run
   * where either source minted no finding at all. */
  readonly synthesis: SynthesisView | undefined;
  /** {@link synthesisSources}' answer — never derived here. */
  readonly sources: readonly SynthesisSource[];
  /** {@link useStepStop}'s own `focusStep`. Focus moves; nothing is
   * activated. */
  readonly onSource: (queuePosition: number) => void;
}) {
  return (
    /*
     * **The room, held in every state** — `.ledgerRoom`'s own mechanism, and
     * for a sharper reason than that one has: this block is the FIRST thing in
     * the panel, so everything below it moves when it changes height,
     * including seven rows a reader is watching fill.
     *
     * **Not yet composable, mid-run: the room, and nothing in it, including
     * the eyebrow.** An empty labelled slot is a promise; empty room is just
     * room — Task 4.7.11's *a degraded region reads as one nobody has built*
     * arriving at a block. No skeleton (invariant 1: a drawn shape that is not
     * data) and no `Composing…` (a seven-step run settles well inside ADR
     * 0028's own 160 ms cover threshold).
     */
    <div className={cx(styles.synthesisRoom)}>
      {synthesis === undefined ? null : (
        <div className={cx(styles.synthesis)} data-investigation="synthesis">
          {/* Not a heading — see the component header. */}
          <p className={cx(styles.synthesisEyebrow)}>{SYNTHESIS_EYEBROW}</p>
          <p className={cx(styles.synthesisClaim)}>{synthesis.claim}</p>
          {/*
           * **The qualification: the mark, the word, and the two sources.**
           *
           * The mark is `ConfidenceMark` unchanged — the same component every
           * row draws, so there is one home for what `SUPPORTED` looks like
           * and the two never share a row (Story 8.3's own division: a band is
           * a fact about the security, a mark a fact about one claim).
           *
           * **Independently optional**, exactly as a row's claim already is: a
           * level this bundle does not recognise is dropped by the decoder
           * without dropping the claim with it, so a composed claim with no
           * mark beside it is a reachable, correct state rather than a defect.
           *
           * **Both source controls are drawn even where both sources refused**
           * — a refused source is still a source, and the synthesiser composes
           * one (its own header: *a refused source IS composed*). Dropping a
           * control when its step refuses would make this navigation appear
           * and disappear under a reader, which is ADR 0039's failure mode one
           * level down. There is **no warning treatment in any state**: the
           * block spends no colour, so nothing here *can* read as a failure,
           * which is invariant 5's *not enough evidence is a correct outcome*
           * held by construction rather than by rule.
           */}
          <p className={cx(styles.synthesisFrom)}>
            {synthesis.confidence === undefined ? null : (
              <>
                <ConfidenceMark confidence={synthesis.confidence} />
                {/* An explicit space, because a `gap` is invisible to a screen
                    reader — this file's own idiom on a row's claim. */}{" "}
              </>
            )}
            <span className={cx(styles.synthesisFromWord)}>
              {SYNTHESIS_FROM_WORD}
            </span>{" "}
            {sources.map((source, at) => (
              <Fragment key={source.queuePosition}>
                {at === 0 ? null : (
                  /* A separator with a space either side in the MARKUP, so
                     `textContent` does not run two sentences together — the
                     same two mechanisms for one separation `ConfidenceMark`
                     spends a `gap` and a `{" "}` on. */
                  <>
                    {" "}
                    <span aria-hidden="true">·</span>{" "}
                  </>
                )}
                <button
                  type="button"
                  className={cx(styles.synthesisSource)}
                  /* **Never `data-step-key`**, which is the ROW's own identity
                     attribute and the thing `stepsIn` walks — a selector
                     asserting one must never be able to read the other, which
                     is that constant's own recorded rule about `data-step`. */
                  data-investigation="synthesis-source"
                  onClick={() => {
                    onSource(source.queuePosition);
                  }}
                >
                  {source.description}
                </button>
              </Fragment>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * **What the block's eyebrow says** (Task 8.6.4).
 *
 * Not `Summary`, which names a shape rather than an operation, and not
 * `Synthesis`, which is this repository's own word for the producer and no
 * reader's word for anything. *Taken together* names exactly what happened —
 * two claims read against each other — in the register the rest of this screen
 * already uses, and it is the one phrase that makes the two controls on the
 * line below read as *the things that were taken together*.
 *
 * Exported so the label is asserted by identity rather than re-typed, which is
 * {@link OPEN_INVESTIGATION_LABEL}'s own precedent in this file.
 */
export const SYNTHESIS_EYEBROW = "Taken together";

/**
 * **The word before the two source controls** (Task 8.6.4).
 *
 * One word rather than a sentence: the controls name themselves with their own
 * steps' descriptions, so anything longer here would be a label for labels.
 * Lower case in the markup and upper-cased by `microLabel`'s own
 * `text-transform`, which is how every micro eyebrow in this product is
 * spelled — the string a listener is handed is this one.
 */
export const SYNTHESIS_FROM_WORD = "From";

/**
 * **What the disclosure's accessible name opens with** (Task 8.2.3) — the step's
 * own description follows it, so a listener hears `Show evidence for Compare
 * against sector benchmark` rather than the seventh identical `Show evidence` on
 * one page.
 *
 * It does not flip to `Hide evidence` when open: a name that changes under a
 * listener already on the control is not reliably re-read by anything, which is
 * `UniverseTable`'s own measured finding about `Collapse all`/`Expand all`.
 * `aria-expanded` is what says which way it goes, and it is spoken at the moment
 * the listener presses it.
 *
 * Exported so the label is asserted by identity rather than re-typed, which is
 * {@link OPEN_INVESTIGATION_LABEL}'s own precedent in this file.
 */
export const SHOW_EVIDENCE_LABEL = "Show evidence for";

/**
 * **What the disclosed card is called once a reader is standing in it** (Task
 * 8.4.2) — the step's own description follows it, exactly as
 * {@link SHOW_EVIDENCE_LABEL}'s does on the control that opens it.
 *
 * **A different word from the chevron's, deliberately.** That one names an
 * action a listener is about to take (`Show evidence for …`); this one names
 * the thing they have arrived at, and a group announcing itself as *show
 * evidence for* would be a control's label on a container that does nothing.
 *
 * Exported so the label is asserted by identity rather than re-typed, which is
 * {@link SHOW_EVIDENCE_LABEL}'s own precedent beside it.
 */
export const EVIDENCE_GROUP_LABEL = "Evidence for";

/**
 * **What a reader with a keyboard is told this list's three keys do** (Task
 * 8.4.2) — `MarketTopology`'s own `TOPOLOGY_KEY_HINT`, which is the precedent
 * for the mechanism; see the call site for why this one hangs off the list
 * rather than off each row, and what that costs.
 *
 * **Three sentences for three mechanisms, and `Escape` gets a clause for each
 * of its two levels**, because they are genuinely two behaviours and a reader
 * who is told only one of them will press it twice expecting the other. The
 * first press leaves the evidence and the second closes it, which is the order
 * a reader meets them in.
 *
 * **It names no key this list does not answer.** `Home`/`End` are absent
 * because this group does not handle them (seven rows, against the eleven
 * `RankedList`'s own pair exist for), and naming them would be the
 * claim-about-a-mechanism this repository's own standing rule exists to catch.
 *
 * Exported so the sentence is asserted by identity rather than re-typed.
 */
export const TIMELINE_KEY_HINT =
  "Up and Down move between steps. Enter opens a step’s evidence and moves" +
  " into it. Escape leaves the evidence for its step, and a second Escape" +
  " closes it.";

/**
 * **This surface's mapping from a STEP status onto a lifecycle state, and a
 * fifth `ChecklistStepStatus` is a compile error here** (Task 7.5.1, restated
 * as a map by Task 7.6.1).
 *
 * A **total map** rather than a `switch`, so a new `ChecklistStepStatus` fails
 * the build at this object naming itself — `STATUS_GLYPH`'s own idiom one
 * vocabulary over, and the same `satisfies Record<keyof T, …>` guarantee this
 * repository already spends on a response schema.
 *
 * **The map is the whole point, because the two unions are NOT the same union.**
 * `LifecycleState` is a strict superset — it carries `cancelled`, which this
 * surface has no producer for (a cancellation halts the loop *between* steps, so
 * a never-started step stays `queued`). Passing a `ChecklistStepStatus` straight
 * through to {@link LifecycleGlyph} would therefore compile for ever, and a
 * sixth checklist status spelled like a lifecycle one would silently draw
 * whatever that state already draws with **no decision taken** — the exact
 * defect the `switch`/`never` this replaced was there to catch.
 */
const STEP_GLYPH_STATE = {
  queued: "queued",
  running: "running",
  completed: "completed",
  failed: "failed",
} satisfies Record<ChecklistStepStatus, LifecycleState>;

/**
 * One step's glyph — {@link STEP_GLYPH_STATE} for the mapping, and
 * {@link LifecycleGlyph} for the shape.
 *
 * **The silhouettes are `LifecycleGlyph`'s since Task 7.6.1**, and the `switch`
 * that used to be here went with them: `/`'s `Current investigations` region
 * draws the same shapes for the investigation-level vocabulary, and a second
 * author remembering which shape means *not yet* is the cost `Marker`'s own
 * header describes paying three times over. What stays here is the **mapping**,
 * which is this surface's own and is where its totality is held.
 *
 * **Shape and nothing else.** No member there sets a colour: `Icon` draws in
 * `currentColor` and `Marker`'s two tones are the achromatic
 * `--ink-secondary`/`--ink-primary` pair the wrapper already picks. The four
 * states are therefore distinguishable in greyscale, which is this product's
 * standing rule rather than this component's preference.
 */
function StepGlyph({ status }: { readonly status: ChecklistStepStatus }) {
  return <LifecycleGlyph state={STEP_GLYPH_STATE[status]} />;
}

/**
 * **What a failed step's row says, written here rather than sent as prose**
 * (Task 7.5.1) — the backend sends a closed vocabulary word
 * (`reason: "tool-threw"`) and no sentence at all, which is ADR 0029's
 * one-home rule plus the standing rule that a thrown message never reaches a
 * client.
 *
 * **It names no step, and that is the one-fact-one-home rule rather than a
 * shortfall** (settled on this task's own review). The first draft composed
 * the sentence from the step's own `description` — `PRODUCT_SPEC.md` §36's
 * `Peer comparison failed.` read literally — but §36 draws that as a whole
 * row, and this component already draws the description on the line directly
 * above: the composed version rendered `Compare against sector benchmark`
 * over `Compare against sector benchmark — failed.`, one fact with two homes
 * on one row. The `inapplicable` sentence beside it is the precedent and does
 * not repeat the description either (`inapplicableClaim` opens with the
 * finding's own subject noun — `Sector comparison — it is the sector
 * benchmark itself`), so the register here is the row's: the description says
 * **which** step and this line says **what happened to it**.
 *
 * A terminal stop, unlike the claim slot's other two tenants, because this is
 * a sentence about the run in §36's own voice (`Peer comparison failed.`,
 * `Filing search unavailable.`) rather than a `subject — reason` claim.
 *
 * Exported so the sentence is asserted by identity rather than re-typed,
 * which is `UNTRACKED_SUBJECT_SENTENCE`'s own precedent in this file.
 */
export const STEP_FAILED_SENTENCE = "This step failed.";

/** Room and nothing else, where a cell would be — `AbnormalMove.tsx`'s own
 * idiom, carried over rather than reinvented. */
const NBSP = " ";

/**
 * **What a never-started row says where a duration would be** (Task 7.5.3).
 *
 * Lower case, because it is a column value rather than a status word: this
 * product's upper-case vocabulary (`LIVE`, `STALE`, `ORDER HELD`) is the
 * chrome's and belongs to a state somebody can act on. Non-breaking space, so
 * the two words never wrap to two lines inside an `8ch` cell — which would
 * step the row's height and take the whole lower page with it, the defect
 * Task 5.6.7 paid for once with a chip in a ranked row.
 *
 * Exported so the word is asserted by identity rather than re-typed, which is
 * {@link STEP_FAILED_SENTENCE}'s own precedent in this file.
 */
export const NOT_RUN_WORD = "not run";
