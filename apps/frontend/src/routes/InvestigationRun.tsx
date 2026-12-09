import { useParams } from "react-router";

import { Button } from "../components/Button/Button.js";
import { PageHeader } from "../components/PageHeader/PageHeader.js";
import { Panel } from "../components/Panel/Panel.js";
import { RegionPlaceholder } from "../components/RegionPlaceholder/RegionPlaceholder.js";
import { useInvestigationAttachment } from "../investigations/index.js";
import type { InvestigationAttachmentFailure } from "../investigations/index.js";
import styles from "./InvestigationRun.module.css";
import routeStyles from "./routes.module.css";

// **One investigation, read in depth** — `ROUTE_PATTERNS.investigation`, Task
// 8.1.1.
//
// ## What this draws today, and what it deliberately does not
//
// Two states and no more: *attaching* (covered once the wait is worth drawing)
// and *not held* (the honest sentence for an id this service's 200-entry,
// process-lifetime store does not have, with no retry). A third — the stream
// opened, so the id IS held — draws a deferred field naming what fills it,
// because **the run's own event log is Task 8.1.2's** and reading a frame here
// would be that task's read model designed by a task that has read none.
//
// The same reasoning keeps the layout out: Story 8.1's design work owns the
// two-column reading shape, and `/securities`' own three deferred regions are
// the precedent for a real page with a named absence in it rather than a
// placeholder route apologising for itself.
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

  const { attachment, pastCoverThreshold, retry } =
    useInvestigationAttachment(investigationId);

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
       * Story 8.1's AC 9 wants the ticker here and **Task 8.1.2 adds it as a
       * separate rendered anchor**, not as a second spelling of this string;
       * Task 8.1.4 owns the test that proves this route's `<h1>` is distinct
       * from every other route's. What this task owes is that the heading
       * exists and is stable, which it is in all three states below.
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
      <Panel {...(attachment.state === "failed" ? {} : { title: "Findings" })}>
        {attachment.state === "failed" ? (
          /*
           * **This state survives its own retry**, which is a repair rather
           * than a detail. A press used to put the page back into `attaching`
           * — unmounting the control that held focus, with nothing recovering
           * it, and re-drawing the cover under a panel headed `Findings` over
           * an empty body. The hook now keeps the failure on screen and flags
           * it `retrying`, so the same element stays mounted and changes its
           * own word: `CurrentInvestigationsFailed`'s shape, and the reason
           * `Region`'s dropped-focus recovery is not needed here is that
           * nothing is removed to recover from.
           */
          <AttachmentFailed
            failure={attachment.failure}
            retrying={attachment.retrying}
            onRetry={retry}
          />
        ) : attachment.state === "attached" ? (
          /*
           * **A named absence on a real page, not a placeholder route.** The
           * label names a CONDITION rather than a story number, which is
           * `RegionPlaceholder`'s own rule as Task 5.7.4 widened it: an epic
           * name or a story number goes stale the day that work ships without
           * filling the region, and a condition cannot.
           */
          <RegionPlaceholder filledBy="the first surface that reads this run’s own event log rather than only whether this service holds it" />
        ) : pastCoverThreshold ? (
          /*
           * The cover, and only once the wait is worth drawing — see
           * `use-investigation-attachment.ts`' own threshold, which is ADR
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
}: {
  readonly failure: InvestigationAttachmentFailure;
  readonly retrying: boolean;
  readonly onRetry: () => void;
}) {
  return (
    <div className={styles.state}>
      <p className={styles.sentence}>{failure.sentence}</p>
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
