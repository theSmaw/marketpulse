import { useId, useState } from "react";
import { Link } from "react-router";

import type {
  ChecklistState,
  ChecklistStepStatus,
  ChecklistStepView,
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
}

export function InvestigationChecklist({
  checklist,
  announcement,
  pastCoverThreshold,
  subjectUntracked,
  suppressWorkspaceLink = false,
  showEvidence = false,
}: InvestigationChecklistProps) {
  const outcome =
    checklist === undefined ? undefined : describeRunOutcome(checklist);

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
      {checklist === undefined ? null : (
        // **A `<ul>` of `<li>`s, not a `<div>` of `<div>`s** (Task 7.3.3, AC
        // 12). A browse-mode screen reader announces "list, 6 items" and
        // each item is reachable as one unit carrying its own description,
        // claim and confidence together — the other half of the same
        // finding as the live region's own summary: a sub-second six-step
        // run used to speak only its last claim, and this is how the other
        // five become reachable to a listener who does not read the screen
        // from the top down. No visual change from this alone — `.checklist`
        // resets the list's own default marker and indent, below.
        <ul className={cx(styles.checklist)}>
          {checklist.steps.map((step, index) => (
            <Row
              key={step.id ?? index}
              step={step}
              breathing={step.status === "running" && pastCoverThreshold}
              neverRan={stepNeverRan(checklist, step)}
              showEvidence={showEvidence}
              droppedSentence={
                checklist.connectionLost && index === checklist.steps.length - 1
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
       * the alternative — above the `<ul>` — would move all six rows down one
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

function Row({
  step,
  breathing,
  neverRan,
  droppedSentence,
  showEvidence,
}: {
  readonly step: ChecklistStepView;
  /** See `InvestigationChecklistProps.showEvidence`. */
  readonly showEvidence: boolean;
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

  const evidence = step.evidence;
  // **A `STEP_FAILED` row grows no toggle at all**, and that is an absence to
  // preserve rather than a case to add (Task 8.2.1's own amendment): a step that
  // threw mints no finding, so it carries neither `Evidence` nor a `because`
  // word and there is nothing whatsoever for a disclosure to disclose. The same
  // is true of a queued row, a running row and an `inapplicable` one — all four
  // reach here with `evidence === undefined`, which is the one condition.
  const disclosable = showEvidence && evidence !== undefined;

  if (droppedSentence !== undefined) {
    return (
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
      )}
      // **A row's own status, readable from outside** — the same
      // `data-arrival` idiom `SecurityIdentity` already publishes for its
      // mark, and for the same reason: a row carries no role and no
      // accessible name (it is three `<p>`s in a flex line), so a browser
      // spec asserting "all six rows painted on press" or "this step and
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
      <p className={cx(styles.description)}>{step.description ?? NBSP}</p>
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
       * repeated six times down a page tells a listener nothing about which one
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
       * Its **content** is mounted only while open, so six shut rows build six
       * nothings rather than six ledgers, and a `useId` inside the ledger is
       * not spent on a card nobody has asked for.
       */}
      {disclosable ? (
        <div className={cx(styles.evidence)} id={disclosureId} hidden={!open}>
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

/**
 * **What the disclosure's accessible name opens with** (Task 8.2.3) — the step's
 * own description follows it, so a listener hears `Show evidence for Compare
 * against sector benchmark` rather than the sixth identical `Show evidence` on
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
