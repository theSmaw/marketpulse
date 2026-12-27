import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { Link, useParams } from "react-router";

import { describeComparisonAbsence } from "@marketpulse/shared";
import type { FindingType } from "@marketpulse/shared";

import { Button } from "../components/Button/Button.js";
import { InvestigationChecklist } from "../components/InvestigationChecklist/InvestigationChecklist.js";
import { PageHeader } from "../components/PageHeader/PageHeader.js";
import { Panel } from "../components/Panel/Panel.js";
import { ChartAxis } from "../components/PriceChart/ChartAxis.js";
import type {
  ChartSubject,
  ComparatorStroke,
} from "../components/PriceChart/chart-geometry.js";
import { chartSubject } from "../components/PriceChart/chart-subject.js";
import { ComparisonChart } from "../components/PriceChart/ComparisonChart.js";
import { cx } from "../cx.js";
import { useInvestigationReplay } from "../investigations/index.js";
import type { InvestigationAttachmentFailure } from "../investigations/index.js";
import {
  BAND_WORD_ABSENCES,
  DEFAULT_WINDOW_SESSIONS,
  anomalyBandWord,
  seriesWindowFor,
  timeframeForSessions,
  useBarSeries,
} from "../market/index.js";
import type { AnomalyBandWord, LiveFeedView } from "../market/index.js";
import a11y from "../styles/a11y.module.css";
import type {
  ComparisonChartHandle,
  ComparisonSubject,
} from "./comparison-subject.js";
import { comparisonSubjectFor } from "./comparison-subject.js";
import styles from "./InvestigationRun.module.css";
import { securityPath } from "./paths.js";
import routeStyles from "./routes.module.css";

// **One investigation, read in depth** — `ROUTE_PATTERNS.investigation`, Task
// 8.1.1.
//
// ## What this draws today, and what it deliberately does not
//
// Three states, all three of them real since Task 8.1.2: *attaching* (covered
// once the wait is worth drawing), *failed* (the honest sentence for an id this
// service's 200-entry, process-lifetime store does not have — with no retry —
// and two retry-offering siblings for a service that is briefly away), and
// *attached*, which is this page's whole subject: the seven claims the security
// page's own checklist draws, rebuilt from this run's own event log.
//
// ~~A third — the stream opened, so the id IS held — draws a deferred field
// naming what fills it~~ — that placeholder's own stated condition was *the
// first surface that reads this run's own event log rather than only whether
// this service holds it*, and this file is now that surface.
//
// ~~The layout is still deliberately out: Story 8.1's design work owns the
// two-column reading shape, and the chart region beside the findings is Story
// 8.5's. What is here is one column of claims on one panel.~~ — **false since
// Task 8.5.2**, which is the task that paragraph was waiting for: there are two
// panels and a two-column grid at `≥1440px`, findings primary. The ownership
// half of it was already corrected before Story 8.1 closed — the layout is this
// story's, built at the point it has real content for the second column rather
// than as a reserved empty slot.
//
// ## And since Task 8.5.2 this route has a selection model, which is one number
//
// *Selection IS focus* (Story 8.5's Gate 1): the timeline's single roving stop
// is what the comparison region beside it reads, reported up as a queue
// position and resolved against the checklist at render. There is no second
// gesture, no `aria-selected`, and no state here that the checklist does not
// already own — see {@link InvestigationRun}'s own `focusedStep` and
// `InvestigationChecklistProps.onFocusedStep` for the two halves of the wiring
// and why it is a callback rather than a lifted hook.
//
// ## One checklist component, two pages, and the one prop that means nothing here
//
// `InvestigationChecklist` is reused rather than reimplemented — its rows, its
// glyphs, its confidence marks, its run-outcome footer and its one live region
// are the same ones `/securities/:symbol` draws, which is what makes Story
// 8.1's AC 3 (*the identical six claims*) a property of the component rather
// than of two renderings that agree today. See the call site below for the one
// prop that is a security-page concern and what passing it `false` here does
// and does not claim.
//
// **Reused rather than reimplemented is not the same as reused unaltered**, and
// Task 8.1.4 found the one place that matters: the component's own
// `Open investigation` link is keyed on *this checklist has an id*, which reads
// as *there is somewhere to go* on the security page and is wrong here, where
// the somewhere is this page. `suppressWorkspaceLink` at the call site below is
// that difference, and it is the only one — every row, glyph, confidence mark,
// sentence and live region is identical.
//
// ## There is no second clock and no second connection word here
//
// Story 8.1's AC 10, and it holds by construction rather than by rule: this
// route reads no clock at all, and `live`/`stale`/`disconnected` have one home
// in the status bar. The sentences below say whether a **run** can be drawn,
// which is a fact about this service's store rather than about the feed —
// `one-home-for-the-feed-words` and `one-caller-of-the-market-clock` both cover
// this route by name and neither has anything to find.
//
// ## And since Task 8.3.1 it reads the live feed, for exactly one word
//
// The header states the subject's current anomaly band. That makes this the
// second route in the product to declare a live subscription, and it does it
// through `SecurityExplorer`'s own three props rather than a second
// `useLiveFeed()` — see {@link InvestigationRunProps.liveFeed}. The one real
// difference from that route is that this one does not know its own subject at
// mount, which is what the guards on both effects are for.
//
// ## Why no band may ever reach a finding row, on this route or a later one
//
// **The two marks on this page measure different OBJECTS**, which is Story
// 8.3's whole decision and the reason the word is here and not down there. A
// band says how unusual **the security** is today; a `ConfidenceMark` says how
// well evidenced **one claim** is. Drawn in one row they read as one compound
// scale — a reader meets `extreme` beside `POSSIBLE` and takes the pair as a
// single verdict, with no way to tell which half is about which thing — and
// that misread is the open question Story 7.3's AC 5b could not even measure,
// because until this route existed no screen in this product had ever put the
// two in one row.
//
// So the band is drawn **once**, at the level of the page whose subject is the
// security (the header), and the confidence mark is drawn **per row**, at the
// level whose subject is the claim. A band in a row would be a property of the
// security restated seven times, next to seven confidences it has nothing to
// do with — and seven copies of one fact is also what ADR 0029 forbids by name.
// `the band and the confidence mark never share a row` in this route's own
// test holds both directions by subtree containment, and AC 3 is that test
// rather than this paragraph; the paragraph is here so the next author meets
// the reasoning at the call site instead of only in a failing assertion.
//
// Note what is NOT claimed: `AnomalyBadge` is not forbidden from this product
// — `/securities/:symbol` draws it, correctly, in a region whose subject is
// the security and whose confidence marks sit a panel away. What is forbidden
// is the two in one row, which on this route means the whole findings list.
export interface InvestigationRunProps {
  /**
   * What the live feed is currently holding.
   *
   * **A prop from `App` rather than a second `useLiveFeed()` call**, which
   * would open a second socket — `SecurityExplorer`'s own recorded reason,
   * inherited rather than re-argued, including the part about why this is not a
   * context: `FRONTEND-STATE.md` §1 reserves one for *the first piece of state
   * two features must agree about that neither owns*, and this route's element
   * is constructed in `App` exactly as that one's already is.
   */
  readonly liveFeed: LiveFeedView;

  /**
   * Declare which securities this screen needs live observations for.
   *
   * **Exactly one**, which is the whole difference from `SecurityExplorer`'s
   * list of 516: that screen renders the tracked universe below its panel and
   * this one renders one investigation about one security.
   */
  readonly onLiveSymbols?: (symbols: readonly string[]) => void;

  /**
   * Declare **which one of them this screen is about** — the focus the
   * gateway answers `symbolReturn` for, and so the only route to a score.
   *
   * A second callback rather than a widening of the one above, for
   * `SecurityExplorerProps.onLiveFocus`' stated reason: `App` passes two
   * `useState` setters, both stable for the life of the application, so the
   * effects run when the *values* change.
   */
  readonly onLiveFocus?: (symbol: string | undefined) => void;
}

export function InvestigationRun({
  liveFeed,
  onLiveSymbols,
  onLiveFocus,
}: InvestigationRunProps) {
  // Read straight from the address rather than through a module like
  // `use-security-symbol.ts`. That module exists because the symbol has five
  // would-be readers, a default, and a *did the address name it* question; an
  // investigation id has none of those. There is no default — an address with
  // no id is a different route, which React Router matches before this one —
  // and no repair, because the id's well-formedness is the backend's and it
  // answers a 404 for anything it does not hold.
  const { id } = useParams<"id">();
  const investigationId = id ?? "";

  // **The page's only subscription to this run's stream** (Task 8.1.2). The
  // scaffolding hook Task 8.1.1 called here was absorbed into this one and
  // deleted: two hooks each opening the same stream would be two subscriptions
  // for one page, which is what `one-home-for-the-investigation-stream` exists
  // to prevent one level down.
  const { replay, pastCoverThreshold, announcement, subject, retry } =
    useInvestigationReplay(investigationId);

  /*
   * **Declared only once the subject is known, and withdrawn on unmount** —
   * `SecurityExplorer`'s two effects, with one guard each that route does not
   * need.
   *
   * That route reads its symbol off the address, so it has one at mount and
   * every render. This one learns its subject from `INVESTIGATION_STARTED`,
   * which means `subject` is `undefined` for the first render and for the whole
   * `attaching` and `failed` states — and firing `onLiveSymbols?.([])` or
   * `onLiveFocus?.(undefined)` there would be this route saying *clear what you
   * are holding* when what it means is *this hook has nothing to say yet*.
   * `onWorkspaceCommand`'s own guard on the security page is the same
   * distinction, drawn for the same reason.
   *
   * There is no live collision to protect against today — one route is mounted
   * at a time — so what the guard buys is the semantics rather than a repair,
   * which is the honest reason to write it: the first route that renders beside
   * another one inherits a correct declaration rather than a lucky one.
   *
   * **Two effects rather than one**, for `SecurityExplorer`'s recorded reason:
   * the two declarations have different dependencies, one being an array this
   * route rebuilds from a string and the other being the string.
   */
  useEffect(() => {
    if (subject === undefined) return;
    onLiveSymbols?.([subject]);
    return () => {
      onLiveSymbols?.([]);
    };
  }, [subject, onLiveSymbols]);

  useEffect(() => {
    if (subject === undefined) return;
    onLiveFocus?.(subject);
    return () => {
      onLiveFocus?.(undefined);
    };
  }, [subject, onLiveFocus]);

  /**
   * **The subject's band, as one word** (Task 8.3.1) — the narrow read, never
   * `anomalyScoreBand`, which would mint a four-row ledger and three sentences
   * to have one field read off the end of them.
   *
   * The symbol is passed and compared rather than trusted: the gateway answers
   * the focus a browser last declared, so the frame on screen during the
   * subscribe round trip after this route mounts is whatever the previous
   * screen asked for.
   */
  const word = anomalyBandWord(subject, liveFeed.symbolReturn);

  /**
   * **The last word this header actually drew, so a later empty frame does not
   * blank one.**
   *
   * A band is a **state that persists** rather than a fact that arrives
   * (Story 3.4's own vocabulary), and the states {@link anomalyBandWord}
   * answers `RESERVED_BAND_WORD` for are all *we have not been told*, never
   * *it is no longer unusual* — a `null` score is a browser holding a bundle
   * across a deploy. Erasing a drawn word on one of those would be this surface
   * making a claim out of our own silence.
   *
   * **State adjusted during render, not a ref and not an effect** — and the
   * two rejected shapes were each tried first.
   *
   * A `useRef` written in render is what this looks like and `react-hooks/refs`
   * refuses it outright (`Cannot update ref during render`), correctly: a value
   * read during render is not what a ref is for. An **effect** would land after
   * the paint, so the blanked frame would be drawn and then repaired, visibly,
   * under a reader — which is the defect rather than the fix.
   *
   * What is left is React's own documented *adjusting state when props change*:
   * a setter called during this component's own render, which re-renders before
   * the browser paints anything. The comparison is on the two **fields** rather
   * than on the object, because `anomalyBandWord` returns a fresh record every
   * render and an identity test would never settle.
   *
   * `bar-series-view.ts`' `stale` idiom is the same decision one layer down:
   * the last real answer stays on screen until a newer real one replaces it.
   */
  const drawn = word.band !== undefined || word.absent !== undefined;
  const [lastWord, setLastWord] = useState<AnomalyBandWord>(word);
  if (drawn && (lastWord.band !== word.band || lastWord.absent !== word.absent))
    setLastWord(word);
  const shown = drawn ? word : lastWord;

  /**
   * **Which step the timeline's single roving stop is on** (Task 8.5.2) — the
   * whole of this page's selection model, and *selection IS focus* is Story
   * 8.5's own Gate-1 decision rather than a simplification: there is no second
   * gesture, no `aria-selected`, and nothing here is clicked.
   *
   * ## A queue position, resolved against the checklist at render
   *
   * `InvestigationChecklist` reports the position and this route looks the step
   * up — see that component's `onFocusedStep` for why a primitive travels
   * rather than the step itself, and why there is no withdrawal. The lookup
   * being a render-time derivation is what makes a stale position harmless: a
   * run whose checklist is replaced holds no step at the old position and the
   * region states its own absence, rather than this route holding a step object
   * from a run that is gone.
   *
   * **`undefined` until a reader has focused a row, which is every first
   * paint.** The region draws its *no claim selected* sentence there rather
   * than guessing at the first row — a chart drawn for a step nobody chose is a
   * claim this surface has not been asked to make, and `useStepStop`'s own
   * never-nothing rule is about where `Tab` lands rather than about what a
   * reader has selected.
   *
   * The setter is `useState`'s own, stable for the life of this component,
   * which is what `onFocusedStep`'s effect depends on — `App`'s two feed
   * setters reaching `SecurityExplorer` are the same arrangement for the same
   * reason.
   */
  const [focusedStep, setFocusedStep] = useState<number | undefined>(undefined);

  /**
   * **The comparison region's own handle** (Task 8.5.5, Story 8.5's AC 6) —
   * `MarketTopologyHandle`'s shape at a second surface, and the only route in
   * this product that holds two imperative handles is not this one: there is
   * exactly one here.
   *
   * See {@link ComparisonChartHandle} for what the two methods promise, why
   * `setSubject` takes one nullable argument rather than being a pair, and why
   * the handle exists at all — the justification is this story's own selection
   * wiring, the effect directly below, rather than a hypothetical later
   * producer.
   */
  const comparison = useRef<ComparisonChartHandle | null>(null);

  /*
   * **The step a reader is standing on, pushed into the chart through the
   * handle** (Task 8.5.5) — the whole of this route's selection-to-chart
   * wiring, and the handle's one real caller.
   *
   * ## Three primitives rather than the step, which is Task 8.5.2's own
   * ## finding re-used
   *
   * A `ChecklistStepView` is a fresh object on every reducer write, so an
   * effect keyed on one would fire on every live event of a running run rather
   * than on a reader's press. What this effect depends on is *is a row focused*
   * and the three fields the picture is a function of —
   * {@link comparisonSubjectFor} is where they become the value, so this effect
   * holds no shape decisions of its own.
   *
   * `attached` is in the deps because the region is not rendered in the other
   * two states: on an attach resolving, the region mounts with nothing told to
   * it, and this effect re-running is what gives its first frame the claim the
   * reader is actually on.
   *
   * ## `useLayoutEffect`, and the reason is a frame a reader would see
   *
   * A `useEffect` runs after the paint, so the commit that draws the newly
   * focused row would paint the *previous* claim's chart beside it and repair
   * it one frame later — at a held arrow key's auto-repeat that is a picture
   * running a press behind the list, which is the defect rather than the fix.
   * A layout effect's own `setState` re-renders before the browser paints
   * anything, which is the same reason the band word above is adjusted during
   * render rather than in an effect.
   */
  const focused =
    replay.state === "attached" && focusedStep !== undefined
      ? replay.checklist.steps[focusedStep]
      : undefined;
  const focusedKind = focused?.findingType;
  const focusedComparator = focused?.comparedWith;
  const hasFocusedStep = focused !== undefined;
  const attached = replay.state === "attached";

  useLayoutEffect(() => {
    comparison.current?.setSubject(
      comparisonSubjectFor({
        focused: hasFocusedStep,
        kind: focusedKind,
        comparedWith: focusedComparator,
        symbol: subject,
      }),
    );
    // Four primitives and a boolean, which is every input the value has — so
    // two presses that land on rows the chart cannot tell apart (two
    // `PRICE_MOVE` claims about one security) correctly push nothing, and the
    // picture is not re-mounted for a picture that would be identical.
  }, [attached, hasFocusedStep, focusedKind, focusedComparator, subject]);

  /** The panel's own box — read by the recovery below and by nothing else. */
  const panel = useRef<HTMLElement | null>(null);
  /**
   * **The element that last held focus on or inside the panel**, remembered the
   * way `Region` remembers it: by a `focusin` listener rather than by a
   * `focusout` boolean, because a removal does not reliably fire `blur` and a
   * flag kept by those two events is a guess about something the DOM can be
   * asked directly.
   *
   * **It records the section itself, where `Region`'s deliberately records
   * `null` for it.** That difference is the whole defect: `Region`'s own note
   * says the section "can never be the thing that unmounts while the region is
   * mounted", which is true there and false here — this panel's stop is not
   * removed with the element, it is removed *from* it.
   */
  const held = useRef<HTMLElement | null>(null);
  /** Where a dropped reader lands: the failure's own sentence. Set by
   * {@link AttachmentFailed}, so it is non-null in exactly the state the
   * recovery can fire in. */
  const recovery = useRef<HTMLParagraphElement | null>(null);

  /*
   * **The route catches the focus its own panel drops when an outstanding
   * attach resolves as a failure** — found by Story 8.1's own Gate 2 check,
   * reproduced in Chromium (`SECTION` before the failure, `BODY` after it), and
   * it exists only because two individually-correct decisions combine.
   *
   * ## The two decisions, neither of which is reversed here
   *
   * The titled states are `scrollable`, so the panel is a real keyboard stop
   * while an attach is outstanding (Task 8.1.4, AC 8). The `failed` state drops
   * the title so `Findings` never sits over a sentence saying there are none
   * (Task 8.1.2), and `scrollable` travels **with** the title so that state is
   * never a nameless `<section tabIndex={0}>` (Task 8.1.4 again). A reader
   * standing on the stop at the moment the attach fails is standing on an
   * element that stops being focusable under them.
   *
   * ## Why a `ref` and an effect here, rather than a stop for the failed state
   *
   * Giving the failed panel a stop is the alternative, and it is the one Task
   * 8.1.2 already considered and settled: naming it `Findings` is the
   * header-over-nothing defect restored, and a second, quieter name is a
   * surface renaming itself under a reader. Nothing about this transition
   * changes that reasoning, so it is not reopened — what is wrong is not that
   * the stop goes away, it is that nothing catches what it was holding.
   *
   * This is therefore `Region`'s backstop at the one level that can see this
   * removal. `Region` itself does not apply: this route deliberately does not
   * use it, and more to the point its own measured fourth condition — *the
   * component has to re-render in the commit that removes the element* — is the
   * reason `MarketTopology` recovers its own focus rather than delegating
   * upward. Here the component that re-renders **is** this route, so the
   * backstop belongs on it.
   *
   * ## The three conditions, and the one that is a real difference from
   * ## `Region`'s
   *
   * The remembered element can no longer hold the focus it had: it has gone
   * (`Region`'s condition, kept because the `Try again` control is removable in
   * principle) **or** it is still there and no longer in the tab order, which is
   * this route's case — `HTMLElement.tabIndex` reads an absent `tabindex` as
   * `-1`, the same reading Task 8.1.4's own test asserts on.
   *
   * And focus has genuinely been dropped. **Three readings are admitted rather
   * than `Region`'s two**, because a browser and jsdom disagree about this
   * exact mutation: a browser blurs an element the instant `tabindex` is
   * removed from it, leaving `<body>`, while jsdom implements no such blur and
   * leaves focus on a section that is now neither a stop nor named. Both are a
   * reader stranded, and treating only the first as one would make the whole
   * recovery untestable below a browser. Anything else — the reader tabbed on,
   * pressed the control — is a reader who has moved themselves, and is left
   * alone.
   *
   * **Focus moves; nothing is activated.** The sentence is a `<p>` taking
   * `tabIndex={-1}`, so this adds no sequential tab stop and Task 8.1.4's
   * nameless-stop defect is not reopened in the other direction either. It is
   * the sentence rather than the page's `<h1>` because the sentence is the thing
   * that just happened and the only place it is said: this route's one live
   * region is silent in the `failed` state by design, so a reader who is not
   * put on the sentence is never told the attach failed at all.
   */
  useLayoutEffect(() => {
    const was = held.current;
    if (was === null) return;
    if (was.isConnected && was.tabIndex >= 0) return;
    held.current = null;

    const active: Element | null = document.activeElement;
    if (active !== null && active !== document.body && active !== was) return;

    recovery.current?.focus();
  });

  /*
   * **One listener, unconditionally**, which is `Region`'s own note about the
   * same pair: the obvious edit is to fold this into some other effect that
   * already listens here, and there is no other effect here to fold it into.
   * `focusin` bubbles, so this one listener sees the section itself and
   * everything in it.
   */
  useEffect(() => {
    const element = panel.current;
    if (element === null) return;

    const remember = (event: FocusEvent) => {
      const target = event.target;
      held.current = target instanceof HTMLElement ? target : null;
    };

    element.addEventListener("focusin", remember);
    return () => {
      element.removeEventListener("focusin", remember);
    };
  }, []);

  return (
    <div className={routeStyles.route}>
      {/*
       * **The heading is stable, general wording and does not rewrite
       * itself** (Task 8.1.1's own rule).
       *
       * It has no ticker to name: the subject arrives on
       * `INVESTIGATION_STARTED`, which is a frame this task deliberately does
       * not read, and a heading that said `Investigation` and then became
       * `Investigation · NVDA` would be a page renaming itself under a reader
       * who had just arrived — and under a screen reader, re-announcing the
       * one element that answers *what is this page*.
       *
       * Story 8.1's AC 9 wants the ticker here and **Task 8.1.2 added it as a
       * separate rendered anchor** — `Panel`'s own `meta` slot, below — rather
       * than as a second spelling of this string; Task 8.1.4 owns the test that
       * proves this route's `<h1>` is distinct from every other route's. What
       * this task owes is that the heading exists and is stable, which it is in
       * all three states below.
       */}
      <PageHeader
        title="Investigation"
        description="One security’s unusual behaviour, read against the evidence for it — every step that was run, what each one found, and how confident the finding is."
      />

      {/*
       * **The two-column reading shape** (Task 8.5.2) — `InvestigationRun
       * .module.css`' own `.columns`, which carries the breakpoint, the track
       * split and why both tracks are `minmax(0, …)`.
       *
       * It wraps BOTH panels rather than only the new one, because a grid
       * item's placement is the grid's to decide: the findings panel is the
       * primary column and `Comparison` is the one beside it, and a shell
       * around one of them would leave the other outside the layout it is half
       * of.
       */}
      <div className={cx(styles.columns)}>
        {/*
         * **The panel is headed `Findings` except when there is no
         * investigation at all, and that was found by looking at the rendered
         * page rather than by any check** (Task 8.1.1, `pnpm probe
         * /investigations/made-up-id`).
         *
         * Titled in every state, a reader following a dead bookmark met a card
         * headed `Findings` whose body said this service has no such
         * investigation — a heading promising content the sentence beneath it
         * then denies. `MarketTopology`'s region-owns-its-own-failure shape is
         * the precedent and it does not transfer unaltered: that region's name
         * is its **subject** (*the market topology could not be drawn*), where
         * `Findings` is a **content type** one level below the thing that is
         * missing. The failure here is a fact about the whole page.
         *
         * So the surface loses its header in that one state and becomes what
         * `PanelProps.title` already documents as a real case — a plain surface.
         * `exactOptionalPropertyTypes` is on, so *absent* and *present as
         * `undefined`* are different types, which is why this is two spellings
         * of the element rather than a conditional prop value.
         */}
        <Panel
          /*
           * **The box itself, for the dropped-focus backstop above** — `Panel`'s
           * own `ref`, which exists for exactly this shape of question: a
           * behaviour belonging to the whole surface rather than to anything on
           * it. `Region` is the only other caller and takes it for the same
           * reason.
           */
          ref={panel}
          /*
           * **A named surface on a route is a keyboard stop, unconditionally**
           * (ADR 0039, and Story 8.1's AC 8 — found by Task 8.1.4 running the
           * check rather than by reading the component).
           *
           * `expectEveryRegionIsATabStop`'s population is `section[aria-labelledby]`
           * — every NAMED section in the application, which `Panel` is the only
           * producer of — and a titled `Panel` without this prop renders
           * `tabIndex` absent, which `HTMLElement.tabIndex` reports as `-1`. So
           * this route's one named surface was in that population and was not a
           * stop: measured at `Findings @ tabIndex -1` against the running pair,
           * before this prop was passed.
           *
           * `scrollable` is `overflow: auto` **and** `tabIndex={0}` on one
           * element, which is the whole of what `Region` adds here — this route
           * deliberately does not use `Region` itself, whose other two halves (an
           * error boundary and the deferred-work tag) belong to a dashboard of
           * independent regions rather than to one page with one subject.
           *
           * **The overflow half is inert and that is deliberate, not an
           * oversight.** This panel's height is `auto` on a page with nothing
           * below it, so there is no scrollport to scroll; ADR 0039's own rule is
           * that every region gets the stop rather than only the ones currently
           * overflowing, because which of them scrolls is a function of the
           * viewport and of what a later story puts inside — and a tab stop that
           * appears and disappears under a reader is the failure mode.
           *
           * **Passed with the title and never without it** — corrected at this
           * task's own close, after a first draft passed it unconditionally on
           * the reasoning that *a stop existing in two of three states is the
           * thing being refused*.
           *
           * That reasoning was right about the two titled states and wrong about
           * the third. `Panel` derives `aria-labelledby` from the title and has
           * no `aria-label` of its own, so an untitled panel with `scrollable`
           * is a `<section tabIndex={0}>` with **no accessible name at all** — a
           * focusable stop a keyboard reader arrives at and a screen reader
           * announces as nothing. Giving it a name instead would mean either
           * putting `Findings` back over a sentence saying there are none (the
           * defect the title is conditional for, above) or inventing a second,
           * quieter name for one state, which is a surface renaming itself under
           * a reader.
           *
           * So the untitled state keeps no stop, and nothing is lost by it:
           * `expectEveryRegionIsATabStop`'s population is
           * `section[aria-labelledby]` — a NAMED section — and an unnamed one is
           * not in it, so AC 8 is satisfied in every state rather than evaded in
           * one. What that state contains is a sentence, a `Try again` button
           * that is its own tab stop, and a reference; the page's `<h1>` is what
           * answers *what is this*, which is the same division
           * `InvestigationRun`'s own title-dropping comment above argues for —
           * the failure is a fact about the whole page rather than about a
           * region of it.
           */
          {...(replay.state === "failed"
            ? {}
            : { title: "Findings", scrollable: true })}
          /*
           * **The subject's ticker, as the one anchor this page draws** (Task
           * 8.1.2, Story 8.1's AC 7 and the *names the subject* half of AC 9).
           *
           * ## Resolved at render from the decoded event, never navigated to
           *
           * `securityPath(subject)` off the checklist's own `symbol`, which came
           * off this run's `INVESTIGATION_STARTED`. There is no `navigate()`
           * anywhere on this route — `one-home-for-imperative-navigation` covers
           * every shipped file in three trees — and the reason generalises beyond
           * the check: a destination derived at render cannot be raced by whatever
           * arrives next on the stream.
           *
           * ## In `meta` rather than beside the `<h1>` or in the body
           *
           * `Panel`'s `meta` is *anything that qualifies the panel rather than
           * being its content*, which is what a subject is to a set of findings —
           * and it is the same slot `/securities/:symbol` puts its own
           * `Investigate` control in. Beside the heading it would read as a second
           * spelling of the page's own title, which is exactly what Task 8.1.1's
           * stable-`<h1>` rule refuses; inside the body it would sit above the
           * rows as a seventh line of content.
           *
           * **It appears when the subject does, which grows a tab stop rather
           * than swapping one.** ~~Nothing in the `attaching` state is focusable
           * at all, so no reader is standing on an element this replaces~~ —
           * **false since Task 8.1.4**, which made the titled states `scrollable`
           * and so made the `attaching` panel itself a real stop; corrected at
           * Story 8.1's close, where the same staleness was the whole of a
           * reproduced defect one state over (see the backstop above).
           *
           * What survives the correction is this clause's own conclusion, for a
           * different reason: `meta` only ever **appears**, and appears in the
           * one state (`attached`) that this anchor's own subject can be known
           * in, so there is still nothing here for the failure mode ADR 0039 is
           * written against to act on — that one needs something to **disappear**
           * under a reader, which is what the `failed` state does and this does
           * not.
           *
           * `meta` is absent entirely until the subject is known, rather than
           * present and empty: `exactOptionalPropertyTypes` is on, and `Panel`
           * draws no `.meta` box for an absent one.
           */
          {...(subject === undefined
            ? {}
            : {
                meta: (
                  <>
                    <Link
                      className={cx(styles.subject)}
                      to={securityPath(subject)}
                    >
                      {subject}
                    </Link>
                    {/*
                     * **The band, as a word, after the ticker** (Task 8.3.1,
                     * Story 8.3's AC 1) — a sibling in the same slot rather than
                     * a second `meta`, because what qualifies this panel is *the
                     * subject, and how unusual it is today*.
                     *
                     * **Never a chip**, which is this story's whole decision: the
                     * band says how unusual the **security** is today and a
                     * finding's confidence mark says how well evidenced **one
                     * claim** is, so the two are put at the levels of the page
                     * that match rather than drawn side by side. It spends none
                     * of the amber ramp — `market.css` resolves
                     * `--anomaly-high`, `--feed-stale`, `--service-degraded` and
                     * `--provenance-synthetic` all to one hue, and
                     * `amber-appears-once-in-the-rail` keeps that ramp to its two
                     * existing readers.
                     *
                     * **No live region, no role, no `tabIndex`, no handler.**
                     * Plain text: this route's one live region is
                     * `useInvestigationReplay`'s and stays single-writer, and a
                     * state that persists is something a reader goes and reads
                     * rather than something announced at them.
                     */}
                    <BandWord word={shown} />
                  </>
                ),
              })}
        >
          {replay.state === "failed" ? (
            /*
             * **This state survives its own retry**, which is a repair rather
             * than a detail. A press used to put the page back into `attaching`
             * — unmounting the control that held focus, with nothing recovering
             * it, and re-drawing the cover under a panel headed `Findings` over
             * an empty body. The hook now keeps the failure on screen and flags
             * it `retrying`, so the same element stays mounted and changes its
             * own word: `CurrentInvestigationsFailed`'s shape, so a recovery is
             * not what keeps this reader's place — nothing is removed to recover
             * from. The backstop above is for the **arrival** at this state
             * rather than for anything that happens once it is drawn, and the two
             * do not overlap: a reader on the control is a reader on a connected
             * element still in the tab order, which that effect's own first
             * condition leaves alone.
             */
            <AttachmentFailed
              failure={replay.failure}
              retrying={replay.retrying}
              onRetry={retry}
              sentenceRef={recovery}
            />
          ) : replay.state === "attached" ? (
            /*
             * **The seven claims, from this run's own event log** (Task 8.1.2) —
             * the same component `/securities/:symbol` draws, so AC 3's *the
             * identical six claims both times* is a property of one rendering
             * rather than of two that agree today.
             *
             * `announcement` is this page's single live-region writer, owned by
             * `useInvestigationReplay` and speaking exactly one sentence class:
             * the run's own outcome, or the connection-lost sentence. The
             * component's own `role="status"` is where it lands — see that hook's
             * `announcement` docblock for why nothing per-step is ever spoken
             * here, and Story 8.4 inherits that one region rather than finding it
             * already has two writers.
             */
            <InvestigationChecklist
              checklist={replay.checklist}
              announcement={announcement}
              pastCoverThreshold={pastCoverThreshold}
              /*
               * **`false` here means *this page has read no universe and makes no
               * claim*, which is not what the prop's name says — so it is said
               * here instead** (Task 8.1.2).
               *
               * The prop is a security-page concern: `SecurityExplorer` holds
               * `GET /securities`' answer and the symbol off its own address, and
               * draws a sentence when the subject is one this product has stopped
               * tracking, because `get_related_securities` refuses such a subject
               * outright and `/`'s topology then visibly does nothing.
               *
               * This route is addressed by an investigation id and fetches no
               * universe, so it cannot answer the question in either direction.
               * `false` draws nothing, which is the correct treatment of *we do
               * not know* under ADR 0029 — a surface may make the confident claim
               * only once the thing that would license it has been read — and
               * emphatically **not** an assertion that the subject is tracked.
               *
               * It is passed explicitly rather than the prop being made optional
               * with a default: a required prop is what forces the next surface
               * that draws this component to take the decision rather than
               * inherit a silent one.
               */
              subjectUntracked={false}
              /*
               * **This page IS the workspace link's destination, so it does not
               * draw the link** (Task 8.1.4).
               *
               * Task 8.1.3's `Open investigation` link is keyed on
               * `investigationId !== undefined`, which was unambiguous while
               * `/securities/:symbol` was the only surface drawing this
               * component. Here that condition is **always** true —
               * `useInvestigationReplay` sets the id from the very run this page
               * replays — so the link resolved to the address already in the
               * reader's own bar: measured as
               * `Open investigation|/investigations/0027f208-…` on the route of
               * that same id. A link to the current page is not a destination,
               * and `copy link address`, middle-click and the status bar all
               * make that visible to a reader rather than only to a reviewer.
               *
               * Suppressed rather than the component being made to ask the
               * question: this component is addressed by nothing and cannot
               * know which page is drawing it. The caller knows, and
               * `subjectUntracked` immediately above is the same shape — *the
               * next surface that draws this component takes the decision
               * rather than inherits a silent one*.
               */
              suppressWorkspaceLink
              /*
               * **This is the one surface where a claim's evidence opens** (Task
               * 8.2.3, Story 8.2's ACs 3–7).
               *
               * Settled at this story's own Gate 1: the disclosure belongs to the
               * workspace route alone. `/securities/:symbol` draws the same
               * component inside `Abnormal-move indicators`, where the panel is
               * already 603px before any press and 781px with six rows at
               * 390×780 — a measurement that put it outside the fit-budget the
               * Product Owner then withdrew — and seven expandable cards there
               * would grow a region whose subject is the security, not the run.
               * This page's whole subject is one investigation, so the provenance
               * of each claim is what a reader came for.
               *
               * Passed as a bare flag rather than `showEvidence={true}`, matching
               * `suppressWorkspaceLink` directly above: both are this caller
               * answering *which surface am I*, and the security page answers the
               * same two questions by omitting both.
               */
              showEvidence
              /*
               * **This page is the investigation TIMELINE** (Task 8.4.1, Story
               * 8.4's ACs 1–2) — the rows draw in the order the steps actually
               * started, and the list is one roving-`tabIndex` group.
               *
               * The third flag in a row answering *which surface am I*, and it
               * is the same answer for the same reason: this page's whole
               * subject is one run, so when each step ran relative to the others
               * is what a reader came for, and the rows are worth a tab stop
               * because they **are** the page. On `/securities/:symbol` the same
               * rows are a progress readout beside a score — re-ordering a list
               * a reader is watching fill, and seven new stops inside a panel
               * already measured at 781px with six rows at 390×780, are both
               * costs that surface has nothing to spend them on.
               */
              timeline
              /*
               * **This page draws the composed claim** (Task 8.6.4, Story 8.6's
               * exit criterion) — first in this panel, above the seven rows.
               *
               * The fourth flag in a row answering *which surface am I*, and the
               * same answer for the same reason: a claim composed from two of
               * this run's own findings is a fact about the **run**, which is
               * this page's whole subject, and the two rows it rests on are in
               * this very panel — a summary and its parts in two boxes is the
               * relationship undrawn. `/securities/:symbol` gets the seventh row
               * and not the block (that prop's own docblock carries Gate 1's
               * decision and its reversal condition), and the flag's default is
               * what holds it.
               */
              showSynthesis
              /*
               * **Which row the reader is standing on, reported upward** (Task
               * 8.5.2) — the whole of the wiring between the timeline and the
               * comparison region beside it, and the only prop in this call that
               * is not a flag answering *which surface am I*.
               *
               * Passed only here, and the component reports only on the
               * timeline: on `/securities/:symbol` no row carries a `tabIndex`,
               * so there is no stop there to report (that prop's own docblock
               * carries the full argument).
               */
              onFocusedStep={setFocusedStep}
            />
          ) : pastCoverThreshold ? (
            /*
             * The cover, and only once the wait is worth drawing — see
             * `use-investigation-replay.ts`' own threshold, which is ADR
             * 0028's 160 ms. `aria-hidden` because what a listener is handed is
             * the heading and this panel's own name, which already say what page
             * this is; a block with no text in it has nothing to add.
             */
            <div aria-hidden="true" className={styles.pending} />
          ) : /*
           * The first ~160 ms: nothing at all. Not an empty string and not a
           * sentence — an attach resolves well inside this window in the
           * ordinary case (Story 7.1 measured a p50 of 52.8 ms
           * press→stream-confirmed), so anything drawn here is a flash nobody
           * can read.
           *
           * **Drawing nothing is safe here and would not be in a `Region`.**
           * `Region`'s own `reserved` hatch is keyed on
           * `children === undefined`, and that hatch has had no reachable call
           * site on any route since Story 7.6 — reaching for a region in this
           * state would resurrect a positive control a browser spec retired
           * and claim this page is one nobody has built. `Panel`'s `reserved`
           * is an explicit prop, never passed here, so an empty body is an
           * empty body.
           */
          undefined}
        </Panel>

        {/*
         * **The comparison region** (Task 8.5.2, Story 8.5's ACs 2 and 4) —
         * drawn beside the findings at `≥1440px` and beneath them below it.
         *
         * ## Rendered in the `attached` state and in no other, which is a
         * ## reading of *stable in every state* rather than a departure from it
         *
         * `STORY.md` requires the title to be stable in every state **including
         * the no-chart one**, and its reason is that this region's subject —
         * *the comparison for the step you are on* — exists whether or not a
         * chart can be drawn for it. That is a statement about the region's own
         * three content states, and all three keep the title: no-chart,
         * refused, and (from Task 8.5.3) a drawn chart.
         *
         * It is not a statement about the route's attach states, where there is
         * no run, no step and therefore no subject at all. A region headed
         * `Comparison` over a page saying this service holds no such
         * investigation is precisely the header-over-nothing defect Task 8.1.1
         * found by looking at the rendered page — and the findings panel
         * directly above drops its own title in that same state for that same
         * reason. The two surfaces answer the failure the same way rather than
         * one of them insisting it still has something to say.
         *
         * Both `expectEveryRegionIsATabStop(page, { atLeast: 2 })` assertions
         * are taken in the `attached` state, after a real run, so the floor
         * they establish is the one this route actually draws.
         */}
        {/*
         * **Rendered unconditionally since Task 8.5.5, and it draws nothing in
         * the two states it drew nothing in before.**
         *
         * The condition moved *into* the component rather than away: the
         * region holds the handle above, and a component conditionally
         * rendered has a `null` ref in the states it is not in — so a subject
         * pushed while an attach is outstanding would be dropped rather than
         * held, which is the one thing
         * {@link ComparisonChartHandle.setSubject}'s contract promises not to
         * do. `MarketTopologyHandle.setHighlight` draws the same division for
         * the same reason: a command that arrives before there is anything to
         * draw it on is applied to the first drawn frame.
         */}
        <ComparisonRegion
          attached={replay.state === "attached"}
          ref={comparison}
        />
      </div>
    </div>
  );
}

/**
 * **The comparison region: a chart for the claim a reader is standing on, or
 * the sentence saying why there is none** (Task 8.5.2, drawing since Task
 * 8.5.3).
 *
 * ## Five sentences, and all five of them are permanent
 *
 * > **Corrected 2026-12-22 by Task 8.5.5's own holistic read of this file.**
 * > This paragraph said *four sentences, and only three of them are permanent*
 * > and named `COMPARISON_NOT_DRAWN_YET` as the temporary one — a constant
 * > Task 8.5.4 **deleted** in the commit that drew the first comparator,
 * > exactly as that constant's own reversal trigger said it would. A docblock
 * > naming a mechanism that is gone reads identically to one naming a
 * > mechanism that is there, which is the shape this repository's own rule
 * > about claims-with-no-mechanism exists to catch.
 *
 * The two in `packages/shared`' `describeComparisonAbsence` are the product's
 * own vocabulary: a claim kind with no chart, and a comparison that was
 * refused. The three declared below are this surface's own — no step selected,
 * no claim on this step, and the run not having named its security — and since
 * Task 8.5.4 a fourth of this surface's own,
 * {@link COMPARISON_WINDOWS_DISAGREE}, which is AC 4's refusal and is
 * reachable only once both series have come back.
 *
 * ## What it owns since Task 8.5.5, which is the handle
 *
 * This component is mounted in every one of the route's three states and draws
 * in one of them, so that {@link ComparisonChartHandle}'s two methods are safe
 * to call at any time and a subject pushed early is held rather than dropped.
 * The drawing is {@link ComparisonPanel}'s.
 */
export function ComparisonRegion({
  attached,
  ref,
}: {
  /**
   * Is there a run to draw a comparison for?
   *
   * `false` in the route's `attaching` and `failed` states, where this returns
   * `null` — the same two states it drew nothing in before Task 8.5.5, for the
   * reason the call site above carries: a region headed `Comparison` over a
   * page saying this service holds no such investigation is the
   * header-over-nothing defect Task 8.1.1 found by looking at a rendered page.
   *
   * It is a prop rather than a third thing the handle is told, because it is
   * **state a parent holds and re-passes** — `MarketTopologyProps.filter`'s own
   * recorded division from `setBands`, drawn for the same reason: a handle
   * method here would be a second home for a fact whose one home is the
   * route's own replay state.
   */
  readonly attached: boolean;
  /** See {@link ComparisonChartHandle}. */
  readonly ref?: Ref<ComparisonChartHandle>;
}) {
  /**
   * **What this region is about, told to it imperatively** (Task 8.5.5) —
   * `null` until a reader has focused a row, which is every first paint.
   *
   * State rather than a prop, which is the whole of AC 6 at this call site:
   * the route pushes it through {@link ComparisonChartHandle.setSubject} from
   * its own layout effect, so this region's subject has one writer and a later
   * producer (Epic 10's agent) reaches it through the same call rather than
   * through a second prop nobody has designed yet.
   */
  const [subjectOf, setSubjectOf] = useState<ComparisonSubject | null>(null);

  /**
   * **Which generation of the drawn picture this is** —
   * {@link ComparisonChartHandle.resetView}'s whole mechanism, and the one
   * thing on this surface that answers to the word *view*.
   *
   * Bumping it re-keys the drawn subtree, which re-mounts the component that
   * holds the request and so drops the held (`stale`) answer the region is
   * currently showing. There is no pan and no zoom here to reset — see that
   * method's docblock for why this is what the word has to mean on a plot a
   * reader cannot move.
   */
  const [generation, setGeneration] = useState(0);

  useImperativeHandle(
    ref,
    () => ({
      setSubject: (next: ComparisonSubject | null) => {
        setSubjectOf(next);
      },
      resetView: () => {
        setGeneration((previous) => previous + 1);
      },
    }),
    [],
  );

  // **The hooks run in every state and the drawing stops here**, which is what
  // makes both handle methods safe to call at any time: a subject pushed while
  // an attach is outstanding is held in the state above and drawn by the first
  // frame this region paints.
  if (!attached) return null;

  return <ComparisonPanel generation={generation} subjectOf={subjectOf} />;
}

/**
 * **The region's drawn half** — the panel, the structural sentence, and either
 * a chart or the one sentence saying why there is none.
 *
 * Split from {@link ComparisonRegion} by Task 8.5.5 for one reason: that
 * component owns the handle and so must run its hooks in every state including
 * the two that draw nothing, and the derivations below are only meaningful
 * once there is something to draw. Two components rather than an early return
 * with five dead `const`s above it.
 */
function ComparisonPanel({
  subjectOf,
  generation,
}: {
  readonly subjectOf: ComparisonSubject | null;
  readonly generation: number;
}) {
  /*
   * **The value the route pushed, read back as the three questions this region
   * has always asked of a step.** `step` and `subject` were two props until
   * Task 8.5.5; they are now three fields on one typed value with one writer,
   * and nothing below this line changed with them.
   */
  const step = subjectOf;
  const subject = subjectOf?.symbol;

  /*
   * **The kind decides, and the comparator is a separate question** — never
   * derived from one another, which is `ChecklistStepView.comparedWith`'s own
   * stated rule: a refused comparison carries a real `findingType` and no
   * comparator, and five of the seven kinds never have one at all.
   *
   * A row with no `findingType` has reported no claim yet — queued, running,
   * `failed`, or a carried-forward row whose stale claim was dropped — and
   * there is nothing to compare rather than nothing to draw.
   */
  const absence =
    step?.kind === undefined
      ? undefined
      : describeComparisonAbsence(step.kind, step.comparedWith);

  const sentence =
    step === null
      ? NO_STEP_SELECTED
      : step.kind === undefined
        ? NO_CLAIM_ON_THIS_STEP
        : absence !== undefined
          ? absence.sentence
          : NO_SUBJECT_YET;

  /*
   * **Which claims this surface draws a chart for: every kind
   * `describeComparisonAbsence` does not answer** (widened by Task 8.5.4 from
   * the two that compare nothing to all four).
   *
   * One derivation rather than two. That builder already answers *this kind has
   * no chart* and *this comparison was refused*, and a chart applies exactly
   * where it answers neither — so asking it once is what keeps the drawn
   * picture and the drawn sentence from ever both applying or both not. The
   * previous spelling asked `isSingleSeriesFindingType` beside it, which was
   * right while only one of the two answers could draw and becomes a second
   * list of kinds the moment both can.
   *
   * The subject is checked beside it rather than folded into it: *this claim is
   * drawable* and *this run has told us its subject* are different questions,
   * and the second is the one `ChartAxis` needs an answer to before it can ask
   * for a series at all.
   */
  const drawsASeries =
    step?.kind !== undefined && absence === undefined && subject !== undefined;

  /*
   * **Which comparator, and which rhythm it is drawn with** — `undefined` for
   * the two kinds that compare nothing, which is what makes this the single-
   * against-pair switch as well as the stroke.
   *
   * The kinds are not listed here: `COMPARATOR_STROKES` is total over
   * `FindingType`, so a kind that draws alone has no entry, a kind that
   * compares has one, and an eighth claim kind is a compile error in that
   * record rather than a comparator quietly drawn solid. That record and
   * `packages/shared`' own three-way partition are held against each other by
   * a test rather than by anybody reading both.
   */
  const comparator =
    step?.kind === undefined || step.comparedWith === undefined
      ? undefined
      : comparatorFor(step.kind, step.comparedWith);

  return (
    <Panel title={COMPARISON_TITLE} scrollable>
      {/*
       * **The static structural sentence** (Story 8.5's design work) — the
       * stroke channel a chart spends has no textual equivalent anywhere on
       * this page, and this is the half of that repair this task can honestly
       * make.
       *
       * ## Static, and NOT a live region
       *
       * `MarketTopology`'s own two-paragraph split, and this is the first of
       * its two halves: the structural sentence a reader meets on the way in,
       * never the `role="status"` that speaks on a selection change. This
       * page's one live region is `useInvestigationReplay`'s and stays
       * single-writer — a second one here would speak on every arrow press,
       * which is the cadence question `docs/GAPS.md`' standing screen-reader
       * section already carries at its extreme for the topology's own cluster
       * walk.
       *
       * ## It names the MECHANISM rather than the content
       *
       * What is invisible to a listener is not the sentence below — they are
       * read that — but the **relationship**: that this region is driven by
       * where their focus is in a list in the other column, with no gesture of
       * their own. Restating the drawn sentence here would be one fact with two
       * homes in one panel, which is the thing ADR 0029 forbids by name. The
       * content half — which series are drawn and which is the subject —
       * arrives with the chart in Task 8.5.3 — `comparison-alternative.ts`,
       * rendered inside the chart itself, which is where its own subject is.
       */}
      <p className={cx(a11y.visuallyHidden)}>{COMPARISON_STRUCTURE}</p>
      {/*
       * **`drawsASeries` alone narrows `subject` to a `string` here**, which is
       * TypeScript's aliased-condition narrowing doing real work rather than a
       * missing guard: the `const` above is a conjunction ending in
       * `subject !== undefined`, so the compiler carries that fact to every
       * branch the alias opens. A second `subject !== undefined` beside this one
       * is `no-unnecessary-condition`, and the lint rule saying so is the reason
       * this comment exists rather than the belt-and-braces version.
       */}
      {drawsASeries ? (
        /*
         * **Two components rather than one with an optional second hook**
         * (Task 8.5.4). `useBarSeries` cannot be called conditionally, and the
         * alternative — always calling it twice and pointing the second at the
         * subject when there is no comparator — asks the server for a series
         * nothing draws on two of the four chartable kinds.
         *
         * The cost is a remount when a reader's focus crosses between a
         * comparing claim and a plain price one, which is the same cost the
         * region already pays crossing between a chartable claim and one of the
         * two that are not, and `series-cache.ts` answers the re-ask from
         * memory in the first commit.
         */
        /*
         * **`key` is the generation**, which is
         * {@link ComparisonChartHandle.resetView}'s whole implementation: a new
         * key re-mounts whichever of these two holds the request, so the held
         * (`stale`) answer currently on screen is dropped and the next paint
         * draws only what has actually been answered. It changes on nothing
         * else — a selection change is a prop change, not a re-key.
         */
        comparator === undefined ? (
          <SubjectSeries key={generation} subject={subject} />
        ) : (
          <ComparisonPair
            comparator={comparator}
            key={generation}
            subject={subject}
          />
        )
      ) : (
        <AbsenceSentence sentence={sentence} />
      )}
    </Panel>
  );
}

/**
 * **The region's one sentence, in one place** — extracted by Task 8.5.4 because
 * there are now two writers of it: the kind-and-comparator absences above, and
 * a pair whose two answers do not cover the same window, which is only knowable
 * after both series have been fetched.
 *
 * The `data-comparison` attribute is what a test and a probe locate it by, for
 * {@link ComparisonChart}'s own stated reason — a CSS-module class name is
 * whatever the test environment's stub decides it is.
 */
function AbsenceSentence({ sentence }: { readonly sentence: string }) {
  return (
    <p className={cx(styles.absence)} data-comparison="absence">
      {sentence}
    </p>
  );
}

/**
 * **Which rhythm each comparing claim kind's comparator is drawn with** (Task
 * 8.5.4, Story 8.5's design work).
 *
 * `RELATIVE_MOVE` dashed and `RETURN_CORRELATION` dotted — and the four kinds
 * that name no comparator have no entry, which is what makes this record the
 * single-against-pair switch rather than a second list of names beside
 * `isSingleSeriesFindingType`.
 *
 * **Keyed on the claim kind rather than on the series' position**, which is the
 * decision the typed ceiling follows from: the two comparing kinds are never on
 * screen at once, so the two rhythms are spent one each at the *same* position
 * and there is no third pattern for a third line. A position-keyed vocabulary
 * would have read as room for three series and left `RETURN_CORRELATION`'s own
 * comparator dashed.
 *
 * `satisfies Record<FindingType, …>` so an eighth tool's claim kind fails
 * `tsc -b` here rather than reaching a reader as a comparator with no stroke.
 *
 * **Exported for this route's own test**, which asserts it against
 * `packages/shared`' own three-way partition — *has a comparator*, *draws
 * alone*, *has no chart* — so the two records cannot come to disagree about
 * which kinds compare. Without that, this is the second list of names its own
 * second paragraph says it is not.
 */
export const COMPARATOR_STROKES = {
  PRICE_OBSERVATION: undefined,
  PRICE_MOVE: undefined,
  RELATIVE_MOVE: "dashed",
  RETURN_CORRELATION: "dotted",
  MARKET_BREADTH: undefined,
  // **The one case where `undefined` is the RIGHT answer** (Task 8.6.1), and
  // the sibling of the trap `COMPARISON_NO_CHART_REASONS` sets: there a
  // seventh kind written as `undefined` compiles and silently claims a chart
  // applies, so the entry has to carry a reason; here a group fact genuinely
  // has no comparator to stroke, so the absence is the statement.
  INDUSTRY_BREADTH: undefined,
  VOLUME_RATE: undefined,
} satisfies Record<FindingType, ComparatorStroke | undefined>;

/** The comparator to draw beside the subject, or `undefined` where a claim
 * kind draws alone. */
function comparatorFor(
  type: FindingType,
  symbol: string,
): { readonly symbol: string; readonly stroke: ComparatorStroke } | undefined {
  const stroke = COMPARATOR_STROKES[type];

  return stroke === undefined ? undefined : { symbol, stroke };
}

/**
 * **The subject's own bars, fetched and drawn** (Task 8.5.3) — the data half of
 * the single-series case, which is deliberately not in {@link ComparisonChart}.
 *
 * ## Why the request lives here and not in the component
 *
 * `PriceChart` is a renderer of a value and takes its series as a prop, which
 * is `chart-geometry.ts`' own stated reason — Epic 11 opens charts from an
 * agent command, and a component that fetched its own subject could not be
 * handed one. The comparison chart keeps that boundary: it is handed `n` series
 * and a window, and **who read them** is the caller's business. Task 8.5.4 adds
 * a second read beside this one without touching the renderer.
 *
 * ## Why it is a component rather than a hook call in the region above
 *
 * So that the request is made only while a chart is actually drawn. The hook
 * cannot be called conditionally, and calling it in the region would mean a run
 * whose reader never leaves a `MARKET_BREADTH` row still fetches a series
 * nothing draws. The cost of the other direction is a remount — and therefore a
 * fresh request — each time a reader's focus crosses between a chartable claim
 * and one of the four that are not; `series-cache.ts` answers that from memory
 * in the first commit, which is the same mechanism that makes a window change
 * on the security page paint before its answer lands.
 *
 * ## The window is the product's own default and is not read from the address
 *
 * `DEFAULT_WINDOW_SESSIONS` — the five sessions `time-window.ts` holds for the
 * three surfaces that have to agree about it, and now a fourth. Five is a
 * measured choice rather than a taste one (a named window reaches to the
 * current session's close and the store is caught up nightly, so one and two
 * sessions are both correctly `empty`), and the reason to take it here rather
 * than pick a span of this region's own is that the ticker beside this panel's
 * title opens `/securities/:symbol`, whose chart draws **this** window: two
 * pictures of *recently* that disagreed would be the product disagreeing with
 * itself one click apart.
 *
 * There is **no control and no `?sessions=` read**, which is a scope line
 * rather than an oversight: this region has no window affordance, and a URL
 * parameter a reader cannot see or change is a feature with no way in.
 */
function SubjectSeries({ subject }: { readonly subject: string }) {
  // The request is a fresh object literal every render **and that is the
  // intended call shape** — `useBarSeries` keys on `barSeriesQuery(request)`
  // rather than on object identity, precisely so a caller can build one inline
  // without a `useMemo` that would be load-bearing and look decorative.
  //
  // Three arguments this route deliberately does not pass: the live bar, the
  // resume count and the live tape. This surface draws a **run** — a fact about
  // a past investigation — and a picture that extended itself minute by minute
  // under a claim measured at a fixed instant would be two different times on
  // one screen. The route's one live read stays the single band word in the
  // header beside it.
  const series = useBarSeries({
    symbol: subject,
    timeframe: timeframeForSessions(DEFAULT_WINDOW_SESSIONS),
    window: seriesWindowFor(DEFAULT_WINDOW_SESSIONS),
  });

  // `screen.shown` rather than `view`: the answer currently **on screen**,
  // which on a re-ask is the previous one rather than a blank — `held-series.ts`
  // owns that rule and both the price and volume plots read the same field.
  const shown = series.screen.shown;
  const drawn = chartSubject(shown);

  return (
    /*
     * **This route's own `<ChartAxis>`**, which is the whole of Story 8.5's
     * AC 5 at this call site: the axis state is a plain React context with no
     * module-level value (`chart-axis-context.ts`' own docblock, confirmed by a
     * technical-architect pass at this story's Gate 1), so a second provider is
     * a second, isolated frame **by construction** rather than by arrangement.
     * `/securities/:symbol` renders its own and neither can reach the other.
     *
     * That is exactly why AC 5 is also held mechanically rather than only here:
     * *scoped to this route* reads identically whether the scoping is there or
     * not, and the day somebody lifts this provider up to `App` to "share the
     * window" nothing on either screen looks wrong until two charts fight over
     * one width. `one-chart-axis-per-route` in `pnpm invariants` is that check.
     */
    <ChartAxis view={shown}>
      <ComparisonChart
        requested={drawn?.requested ?? null}
        series={[{ symbol: subject, bars: drawn?.bars ?? [] }]}
      />
    </ChartAxis>
  );
}

/**
 * **The subject and its comparator, both fetched, on one axis** (Task 8.5.4) —
 * the comparison case proper, and the whole reason Story 8.5 exists.
 *
 * ## Two reads of the SAME window, which was confirmed rather than chosen
 *
 * Both requests spell `DEFAULT_WINDOW_SESSIONS`, settled by the Product Owner
 * at this task's own Gate 1 against the obvious-looking alternative: the claim
 * beside it was measured over a far longer span (60 sessions of five-minute
 * returns for a correlation), and drawing the comparator over *its* span would
 * have been two series on two windows — which has no shared axis at all. The
 * factor ledger a few centimetres away already states the real sample size and
 * span in words; this chart shows recent price action around the claim rather
 * than reproducing a statistical window literally, which is what every other
 * chart in this product does.
 *
 * ## The axis is the SUBJECT's answer, and the comparator hangs on it
 *
 * One `<ChartAxis>` and one `view`, because there is one picture: the frame,
 * the seams, the coverage edges and the uncovered ground are all facts about
 * the window that was asked for, which both requests share. The comparator's
 * bars are placed into that axis' own slots — `placeBars` drops any that have
 * no slot — so a comparator cannot stretch or shift the frame the subject
 * established.
 *
 * ## AC 4, read off the two answers rather than guessed
 *
 * Story 5.1's rule at a second surface: two moves are comparable only if they
 * are the same kind of move measured from the same close. Here the two closes
 * are each series' own first *drawn* close, so what has to agree is the window
 * the two answers actually cover — see {@link coversTheSameWindow} for what is
 * compared and what deliberately is not.
 */
function ComparisonPair({
  subject,
  comparator,
}: {
  readonly subject: string;
  readonly comparator: {
    readonly symbol: string;
    readonly stroke: ComparatorStroke;
  };
}) {
  // Two hook calls, each keyed on its own symbol by `barSeriesQuery`, and the
  // three live arguments deliberately passed to neither — see
  // {@link SubjectSeries} for why a run's picture does not extend itself.
  const subjectSeries = useBarSeries({
    symbol: subject,
    timeframe: timeframeForSessions(DEFAULT_WINDOW_SESSIONS),
    window: seriesWindowFor(DEFAULT_WINDOW_SESSIONS),
  });
  const comparatorSeries = useBarSeries({
    symbol: comparator.symbol,
    timeframe: timeframeForSessions(DEFAULT_WINDOW_SESSIONS),
    window: seriesWindowFor(DEFAULT_WINDOW_SESSIONS),
  });

  const shown = subjectSeries.screen.shown;
  const drawn = chartSubject(shown);
  const against = chartSubject(comparatorSeries.screen.shown);

  if (!coversTheSameWindow(drawn, against)) {
    return <AbsenceSentence sentence={COMPARISON_WINDOWS_DISAGREE} />;
  }

  return (
    <ChartAxis view={shown}>
      <ComparisonChart
        requested={drawn?.requested ?? null}
        series={[
          { symbol: subject, bars: drawn?.bars ?? [] },
          {
            symbol: comparator.symbol,
            bars: against?.bars ?? [],
            stroke: comparator.stroke,
          },
        ]}
      />
    </ChartAxis>
  );
}

/**
 * **Do these two answers describe the same window?** (Task 8.5.4, Story 8.5's
 * AC 4.)
 *
 * The question is asked of the **stored coverage** rather than of the bars:
 * every series on this plot is normalised against its own first drawn close, so
 * two answers covering different stretches of the same requested window put the
 * two lines' shared zero at two different instants — and the vertical gap
 * between them, which is the only quantity this picture exists to show, then
 * measures partly the divergence and partly the offset, with nothing on screen
 * saying which.
 *
 * ## What is NOT compared, and why each absence is deliberate
 *
 * - **A missing bar inside the covered stretch.** `covered` is a range, so a
 *   minute one security did not trade in does not move it — correctly: both
 *   lines still start at the same instant and an interior gap is an ordinary
 *   property of a thin security, not an incomparable basis.
 * - **An answer either side has not given yet.** `null` on either side is
 *   `loading`, `refused` or `failed`, and this returns `true` for all of them:
 *   a refusal flashed between the subject's answer landing and the comparator's
 *   — two requests settle at two instants — would be a fully-formed claim about
 *   comparability made before anything had been compared. What is drawn in that
 *   window is the frame the axis already has, which is the single-series case's
 *   own behaviour unchanged.
 * - **The requested window.** Both requests spell it from the same two
 *   constants, so it cannot differ, and comparing it would be a check on this
 *   file rather than on the answers.
 *
 * The timeframe IS compared even though the same reasoning applies to it,
 * because a minute series against a daily one is the one disagreement that
 * would draw two plausible lines at two densities on one axis.
 */
function coversTheSameWindow(
  subject: ChartSubject | null,
  comparator: ChartSubject | null,
): boolean {
  if (subject === null || comparator === null) return true;
  if (subject.timeframe !== comparator.timeframe) return false;

  const ours = subject.covered;
  const theirs = comparator.covered;
  // Both holding nothing is agreement — it is CI's permanent state and this
  // developer's store's state for any recent window, and a refusal there would
  // replace `ChartVacancy`'s own account of an empty frame with a claim about
  // comparability that nothing measured.
  if (ours === null || theirs === null) return ours === theirs;

  // **`getTime()`, not `===`** — `TimeRange` carries `Date`s, and two `Date`s
  // for the same instant are two objects. Identity here would have made every
  // real pair incomparable and the refusal sentence this product's ordinary
  // state for a comparison, which is the direction that looks like a feature
  // working.
  return (
    ours.start.getTime() === theirs.start.getTime() &&
    ours.end.getTime() === theirs.end.getTime()
  );
}

/**
 * **The region's name: a SUBJECT, stable in every state** (Story 8.5's design
 * work).
 *
 * `Comparison` rather than `Comparison chart`, which is a content type one level
 * below the thing the region is about — the distinction Task 8.1.1 drew when it
 * dropped `Findings` in the failure state, and the reason that was the right
 * call there and the wrong one here: *the comparison for the step you are on*
 * exists whether or not a chart can be drawn for it, so the title never has to
 * retreat.
 *
 * `VISUAL-LANGUAGE.md`' reserved spec names the treatment ("comparison series")
 * and no region title, so this is settled here rather than taken from it.
 */
export const COMPARISON_TITLE = "Comparison";

/**
 * **What a listener is told about how this region is driven.**
 *
 * It names no key, deliberately: `TIMELINE_KEY_HINT` is the list's own
 * description and already says what `Up`, `Down`, `Enter` and `Escape` do. A
 * second copy here would be the same fact in two homes, and would be read to a
 * reader who has not reached the list at all.
 */
export const COMPARISON_STRUCTURE =
  "This region shows the comparison for whichever step currently holds focus" +
  " in the findings timeline. It is not a separate selection: moving between" +
  " steps changes what is shown here.";

/**
 * **No row has been focused yet** — every first paint, since
 * `InvestigationRun`'s own `focusedStep` deliberately starts at nothing.
 *
 * `NO_COMPARISON`'s register: the state, plainly, and what a reader would do
 * about it. It is the one sentence here that names an action, because it is the
 * one state a reader's own next gesture resolves.
 */
export const NO_STEP_SELECTED =
  "No step is selected. Move to a step in the findings timeline to see what" +
  " its claim compares.";

/**
 * **The focused row has reported no claim yet** — queued, running, `failed`, or
 * a row whose carried-forward claim was dropped.
 *
 * Distinct from the two `describeComparisonAbsence` sentences on purpose: those
 * say *this claim has no chart*, which is a fact about a claim that exists.
 * This says there is no claim yet, which is a fact about the **run** — and
 * collapsing the two would tell a reader a step's claim cannot be drawn when
 * the step has not produced one.
 */
export const NO_CLAIM_ON_THIS_STEP =
  "This step has not reported a claim yet, so there is nothing to compare.";

/**
 * **This run has not named its security yet** — the one state in which a claim
 * a chart represents arrives with nothing to draw it for.
 *
 * Unreachable in practice: a claim arrives on a step of a run that has started,
 * and `INVESTIGATION_STARTED` is what names the subject. Handled rather than
 * asserted away, and it is a fact about the **run** rather than about the claim
 * — which is why it is not `NO_CLAIM_ON_THIS_STEP`, whose subject is the
 * opposite absence.
 *
 * > **It replaced `COMPARISON_NOT_DRAWN_YET` on 2026-12-22 (Task 8.5.4), whose
 * > reversal trigger — *the first commit that draws a comparator series in this
 * > region* — is the commit this constant arrived in.** That sentence (*a chart
 * > represents this claim, and this surface does not draw one yet*) was the
 * > region's one temporary string, and it stood in for this state as well as
 * > for the two comparing kinds; with those drawing, what was left of it was a
 * > claim about this product's own unfinishedness that had become false.
 */
export const NO_SUBJECT_YET =
  "This run has not named its security yet, so there is nothing to draw.";

/**
 * **The two answers do not cover the same window** (Task 8.5.4, Story 8.5's
 * AC 4) — Story 5.1's refusal rule at the one point in this region where it can
 * actually be evaluated: after both series have come back.
 *
 * `MIXED_BASIS`' register one surface over (*Measured from different closes*),
 * said at the length this region's other sentences are said at. It names the
 * **window** rather than the closes because that is what was compared — see
 * {@link coversTheSameWindow} — and because a reader can act on it: the two
 * securities' stored history differs, which is a fact about the store rather
 * than about either claim.
 *
 * Distinct from `COMPARISON_REFUSED`, which is about a **tool** that refused
 * before differencing anything and says so by naming the step's own claim. This
 * one is about two reads that both succeeded.
 */
export const COMPARISON_WINDOWS_DISAGREE =
  "These two securities’ stored history does not cover the same window, so the" +
  " two lines would not start from the same close.";

/**
 * **The micro label over the word. Uppercased by the stylesheet, not here.**
 *
 * `SCORE_LABEL`'s own idiom one surface over: the string in the DOM is sentence
 * case and the drawing is uppercase, so a listener is read `Anomaly` rather
 * than a shouted word.
 *
 * Exported for this route's own test, which needs to find the band in a header
 * whose other content is a ticker — asserting on the rendered label rather than
 * on a class name a CSS-module stub decides the value of.
 */
export const BAND_LABEL = "Anomaly";

/**
 * **The subject's band as a word, with its room reserved for the widest thing
 * it can ever say** (Task 8.3.1).
 *
 * ## The room is MEASURED rather than counted
 *
 * Every absent sentence is rendered, hidden, in the same grid cell as the real
 * one, so the box is as wide as the widest string **in the real face at the
 * real size** rather than as wide as somebody's `ch` estimate of it. A
 * `min-width` in `ch` is the obvious alternative and it is wrong in both
 * directions: `ch` is the width of a zero in a proportional face, so a sentence
 * of lowercase letters over-reserves, and the error is not a constant anybody
 * can correct for.
 *
 * It matters because this slot's content arrives **after** the ticker beside
 * it: the subject is known on `INVESTIGATION_STARTED` and the score arrives on
 * the next `return` frame the gateway sends for the focus this route has just
 * declared, which is a separate round trip. Without the reservation the ticker
 * steps left the moment it lands.
 *
 * The twins are `aria-hidden`, so a listener is handed one word rather than a
 * list of every word this header could have said.
 *
 * ## It draws nothing where there is nothing
 *
 * Before the first frame both fields are `undefined` and what is drawn is the
 * label and empty room — ADR 0029's defer rule: a sentence explaining an
 * absence we were not told about is a claim of its own, and `0` or a dash in
 * this slot would be a verdict.
 */
function BandWord({ word }: { readonly word: AnomalyBandWord }) {
  return (
    <p className={styles.band}>
      <span className={styles.bandLabel}>{BAND_LABEL}</span>
      <span className={styles.bandValue}>
        {BAND_WORD_ABSENCES.map((absence) => (
          <span aria-hidden="true" className={styles.bandReserve} key={absence}>
            {absence}
          </span>
        ))}
        <span className={styles.bandDrawn}>{word.band ?? word.absent}</span>
      </span>
    </p>
  );
}

/**
 * **What the page says when there is no run to draw** — the sentence, the
 * control, the reference, in that order.
 *
 * `CurrentInvestigationsFailed`'s own three elements and its own rendering
 * idiom, one surface over. Two things are inherited rather than re-decided:
 * the **subject is in the accessible name** of the control (Task 2.14.7's
 * finding — two controls reading *Try again, button* are two questions a
 * reader cannot tell apart), and the id is shown **whole**, never a prefix,
 * which is `api-client.ts`' rule.
 *
 * The one thing that is not inherited is the control's absence. `retryable` is
 * `false` for exactly one cause — a 404 from a store that will never answer
 * differently — and the sentence says so in its own last clause, because with
 * no control on screen a reader who is not told that waiting will not help
 * waits for a page that never comes good.
 */
function AttachmentFailed({
  failure,
  retrying,
  onRetry,
  sentenceRef,
}: {
  readonly failure: InvestigationAttachmentFailure;
  readonly retrying: boolean;
  readonly onRetry: () => void;
  /**
   * The sentence's own element, for the route's dropped-focus backstop — see
   * its docblock for why the landing place is this sentence rather than the
   * page's heading.
   *
   * **A ref rather than this component owning the recovery**, which is
   * `Panel.ref`'s own recorded argument one level down: the transition that
   * strands a reader is a fact about the route's state, and a component that
   * moved focus on its own mount would do it on every arrival at this state
   * including the ones nobody was standing for.
   */
  readonly sentenceRef: Ref<HTMLParagraphElement>;
}) {
  return (
    <div className={styles.state}>
      {/*
       * `tabIndex={-1}` makes this a programmatic focus target and **not** a
       * sequential stop, so the route can put a stranded reader on the sentence
       * that explains why they were stranded without adding a stop a reader has
       * to tab past in the ordinary case.
       */}
      <p className={styles.sentence} ref={sentenceRef} tabIndex={-1}>
        {failure.sentence}
      </p>
      {failure.retryable && (
        <p className={styles.action}>
          {/*
           * **Not disabled while a retry is in flight**, which is
           * `UniverseTable`'s recorded reason inherited twice over: a disabled
           * control loses focus in every browser, and the hook supersedes its
           * own subscription anyway. The word is the only thing that changes,
           * and it changes in both the visible label and the accessible name
           * so the two never disagree.
           */}
          <Button
            aria-label={`${retrying ? "Trying again…" : "Try again"} — this investigation`}
            variant="secondary"
            icon="refresh"
            onClick={onRetry}
          >
            {retrying ? "Trying again…" : "Try again"}
          </Button>
        </p>
      )}
      {failure.requestId !== null && (
        <p className={styles.reference}>
          Reference <span className={styles.command}>{failure.requestId}</span>
        </p>
      )}
    </div>
  );
}
