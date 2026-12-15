import { useEffect, useLayoutEffect, useRef, type Ref } from "react";
import { Link, useParams } from "react-router";

import { Button } from "../components/Button/Button.js";
import { InvestigationChecklist } from "../components/InvestigationChecklist/InvestigationChecklist.js";
import { PageHeader } from "../components/PageHeader/PageHeader.js";
import { Panel } from "../components/Panel/Panel.js";
import { cx } from "../cx.js";
import { useInvestigationReplay } from "../investigations/index.js";
import type { InvestigationAttachmentFailure } from "../investigations/index.js";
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
// *attached*, which is this page's whole subject: the six claims the security
// page's own checklist draws, rebuilt from this run's own event log.
//
// ~~A third — the stream opened, so the id IS held — draws a deferred field
// naming what fills it~~ — that placeholder's own stated condition was *the
// first surface that reads this run's own event log rather than only whether
// this service holds it*, and this file is now that surface.
//
// The layout is still deliberately out: Story 8.1's design work owns the
// two-column reading shape, and the chart region beside the findings is Story
// 8.5's. What is here is one column of claims on one panel.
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
export function InvestigationRun() {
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
                <Link className={cx(styles.subject)} to={securityPath(subject)}>
                  {subject}
                </Link>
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
           * **The six claims, from this run's own event log** (Task 8.1.2) —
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
             * Product Owner then withdrew — and six expandable cards there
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
    </div>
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
