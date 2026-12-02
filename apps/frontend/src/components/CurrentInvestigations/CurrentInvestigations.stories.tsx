import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

import type {
  InvestigationListResponse,
  InvestigationStatus,
} from "@marketpulse/shared";

import type { ApiResult } from "../../api-client.js";
import {
  currentInvestigations,
  type CurrentInvestigationsView,
} from "../../investigations/index.js";
import { toInvestigationsListView } from "../../use-investigations-list.js";
import { Region } from "../Region/Region.js";
import {
  CurrentInvestigations,
  CurrentInvestigationsReservation,
} from "./CurrentInvestigations.js";

// `Current investigations`, in every state it can reach.
//
// **What to review side by side is the STATUS TRACK and the HEIGHT.** The five
// status words are the one thing on this row that varies in width, and the
// region sits on grid row 3 beside `Movers`, sharing a `1fr` — so a state a
// pixel taller than another raises the regions above it.
//
// The state most likely to be called a bug is `NoneYet`, and it is the region
// working: **every fresh process is in it**, CI permanently so, and every
// session before a reader's first press.
//
// ## Every view is a real wire row put through the shipped reader
//
// `currentInvestigations` rather than a typed object, which is every region's
// rule on this screen since Task 4.5.5: a story then holds a state the
// application can reach rather than one somebody typed, and the day the reader
// changes these move with it. The one exception is the reservation, which takes
// no view.
//
// ## What Storybook cannot show
//
// That a row's status is **this process's own**. These are frames typed into a
// story; the live article is `GET /investigations` over the one in-process
// store a security page's `Investigate` press writes to, which is what
// `investigations.test.ts`' own end-to-end case asserts and what no workshop
// can.

/** One wire row, in the shape `GET /investigations` sends. */
const row = (
  id: string,
  symbol: string,
  status: InvestigationStatus,
  createdAt: string,
) => ({
  id,
  subjectSymbols: [symbol] as readonly [string],
  status,
  createdAt,
});

const NAMES = new Map([
  ["NVDA", "NVIDIA Corporation"],
  ["AVGO", "Broadcom Inc."],
  ["CRM", "Salesforce, Inc."],
  ["GOOGL", "Alphabet Inc. Class A"],
  ["BRK.B", "Berkshire Hathaway Inc. Class B"],
  ["CMCSA", "Comcast Corporation Class A"],
]);

const read = (
  rows: readonly ReturnType<typeof row>[],
  total = rows.length,
): CurrentInvestigationsView =>
  currentInvestigations({ state: "loaded", rows, total }, NAMES) ?? {
    rows: [],
    claim: undefined,
    nothing: undefined,
    failure: undefined,
  };

/**
 * **A failure, read through the shipped collapse rather than typed** (Task
 * 7.6.2) — `read`'s own rule at the other arm of the union, so these stories
 * hold the three sentences the application actually produces rather than three
 * somebody wrote into a story.
 */
const readFailure = (
  result: ApiResult<InvestigationListResponse>,
): CurrentInvestigationsView =>
  currentInvestigations(
    toInvestigationsListView({ state: "unknown" }, result),
    NAMES,
  ) ?? {
    rows: [],
    claim: undefined,
    nothing: undefined,
    failure: undefined,
  };

/**
 * **One of each status, which is the comparison this file exists for.**
 *
 * `Running` sits first because the selection puts every in-flight run above
 * every terminal one, whatever their instants — so this is also the story that
 * shows the order rather than only the words. `Awaiting input` has **no
 * producer anywhere in this epic** (Story 7.1's stated boundary) and is drawn
 * in `AwaitingInput` below rather than here, because a story mixing a
 * reachable state with an unreachable one is the *second, quieter copy of a
 * live claim* `RegionPlaceholder.stories.tsx`' own comment warns about.
 */
const FULL = read([
  row("inv-1", "NVDA", "running", "2026-12-02T14:40:00.000Z"),
  row("inv-2", "AVGO", "completed", "2026-12-02T14:38:00.000Z"),
  row("inv-3", "CRM", "failed", "2026-12-02T14:31:00.000Z"),
  row("inv-4", "GOOGL", "cancelled", "2026-12-02T14:20:00.000Z"),
  row("inv-5", "BRK.B", "completed", "2026-12-02T14:02:00.000Z"),
]);

/**
 * The region's box, so every story is reviewed at the width the row was
 * designed against: **308 px of content at 1440**, which is the narrowest
 * region on the screen sitting at the widest viewport.
 *
 * A **named** type on the decorator, which is `Unusual.stories.tsx`' recorded
 * workaround: an inline arrow makes `tsc` reach for `PartialStoryFn` from
 * inside Storybook's internals to name the inferred `meta` and fail with
 * TS2883.
 *
 * **No `meta` slot.** This region has none — the denominator is in the footer
 * (`MoversMeta`'s own refusal of a second `N of M` badge, inherited) and there
 * is no order hold to badge, because nothing can re-order this list under a
 * reader's hands.
 */
const inTheRegion: Decorator = (Story) => (
  <div style={{ width: 342 }}>
    <Region name="Current investigations">
      <Story />
    </Region>
  </div>
);

const meta = {
  title: "Market/CurrentInvestigations",
  component: CurrentInvestigations,
  decorators: [inTheRegion],
  parameters: { layout: "padded" },
  /*
   * **The retry, once, for every story** (Task 7.6.2). It is a required prop —
   * an optional one a caller forgets takes the `Try again` off a failed region
   * silently — and only the `Failed*` stories below can reach it, so a story
   * arg per story would be eight copies of a no-op.
   */
  args: { onRetry: () => undefined },
} satisfies Meta<typeof CurrentInvestigations>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Five rows, one of each producible status. */
export const Mixed: Story = { args: { view: FULL } };

/**
 * **Two investigations of ONE security, both drawn** — Story 7.6's Gate 1, and
 * the common Story-7.5 case: a cancelled run immediately followed by a retry.
 *
 * They are different entities and are never deduplicated by ticker. The two
 * rows share a ticker and a destination, and nothing else: each is keyed on its
 * own investigation id, which is what keeps the roving stop, the React key and
 * the FLIP from confusing them.
 */
export const TwoRunsOneSecurity: Story = {
  args: {
    view: read([
      row("inv-retry", "NVDA", "running", "2026-12-02T14:41:00.000Z"),
      row("inv-first", "NVDA", "cancelled", "2026-12-02T14:40:00.000Z"),
    ]),
  },
};

/**
 * Two rows and three held — reachable the moment a reader has started a couple
 * of runs.
 *
 * The pads are **room**: `aria-hidden`, no `href`, non-breaking spaces where a
 * ticker goes. Compare the box with `Mixed` — it is the same height, which is
 * the whole mechanism.
 */
export const TwoRuns: Story = {
  args: {
    view: read([
      row("inv-1", "NVDA", "running", "2026-12-02T14:40:00.000Z"),
      row("inv-2", "AVGO", "completed", "2026-12-02T14:38:00.000Z"),
    ]),
  },
};

/**
 * **The process holds none** — every fresh deployment, CI permanently, and
 * every session before a reader's first press.
 *
 * Five held rows with the sentence laid over them, which is why the box is the
 * same height as `Mixed`'s.
 */
export const NoneYet: Story = { args: { view: read([]) } };

/**
 * **Five drawn of nine held, so the footer states its own denominator.**
 *
 * A capped list looks exactly as complete as an uncapped one, which is this
 * screen's recurring lesson at a new grain — and the sentence is **absent**
 * rather than empty in every story above, where nothing was cut.
 */
export const Truncated: Story = { args: { view: read(FULL_ROWS(), 9) } };

function FULL_ROWS(): readonly ReturnType<typeof row>[] {
  return [
    row("inv-1", "NVDA", "running", "2026-12-02T14:40:00.000Z"),
    row("inv-2", "AVGO", "running", "2026-12-02T14:38:00.000Z"),
    row("inv-3", "CRM", "completed", "2026-12-02T14:31:00.000Z"),
    row("inv-4", "GOOGL", "completed", "2026-12-02T14:20:00.000Z"),
    row("inv-5", "CMCSA", "failed", "2026-12-02T14:02:00.000Z"),
  ];
}

/**
 * **`Awaiting input`, which nothing in this epic produces** — Story 7.1's own
 * stated boundary: nothing in a deterministic pipeline asks a reader a mid-run
 * question.
 *
 * It is here rather than in `Mixed` because it is the one state the product
 * cannot reach, and the two things worth reviewing are both about width: the
 * word is the longest of the five and is the only one the 76 px track does not
 * hold, and its silhouette is the `queued` dashed ring — *not yet* — which is
 * the one judgement in `STATUS_GLYPH`.
 */
export const AwaitingInput: Story = {
  args: {
    view: read([
      row("inv-1", "NVDA", "awaiting_user", "2026-12-02T14:40:00.000Z"),
      row("inv-2", "AVGO", "completed", "2026-12-02T14:38:00.000Z"),
    ]),
  },
};

/**
 * **Nothing answered at the service's address** — the region owning its own
 * fetch failure, which is `Market topology`'s precedent as the only other
 * region on this screen that reads its own request.
 *
 * Three things and no more: the sentence, the control, and — in
 * `FailedWithAReference` below — the correlation id. There is **no** id here,
 * because nothing arrived to carry one, which is every `unreachable` case.
 *
 * What to review beside `Mixed` is the **height**: the held rows are still
 * behind this, invisible, so the box is the same. A failure state that
 * resized would step the whole lower page at 768 and 390, where this grid row
 * is content-sized.
 */
export const Failed: Story = {
  args: {
    view: readFailure({
      outcome: "unreachable",
      cause: new TypeError("Failed to fetch"),
    }),
  },
};

/**
 * **The service answered and could not reach the list** — retryable, with an
 * id a reader can quote.
 */
export const FailedWithAReference: Story = {
  args: {
    view: readFailure({
      outcome: "api-error",
      status: 503,
      requestId: "0199c0de-1234-7000-8000-0123456789ab",
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Market data is temporarily unavailable. Try again shortly.",
        requestId: "0199c0de-1234-7000-8000-0123456789ab",
      },
    }),
  },
};

/**
 * **Something answered and it was not this service** — and the absence of a
 * control is the claim: this product uses *no button* to say **trying again
 * will not help**, which is why the sentence has to say so in words too.
 */
export const FailedUnrepairable: Story = {
  args: {
    // A 200 that is not this contract — a static host answering `index.html`,
    // or a bundle meeting a gateway whose rows this predicate refuses.
    view: readFailure({
      outcome: "unreadable-body",
      status: 200,
      requestId: null,
    }),
  },
};

/**
 * The paint before the list request settles: the geometry held and invisible,
 * with the sentence arriving as a **sibling** after the floor.
 *
 * The floor is `SAY_NOTHING_ARRIVED_AFTER_MS` — 2 s — so this story is blank
 * for two seconds and then says so. That wait is the story.
 */
export const Reservation: Story = {
  // `args` is required by `meta`'s own inferred type even though the render
  // below ignores it — `Unusual.stories.tsx`' own shape for the same story.
  args: { view: read([]) },
  render: () => <CurrentInvestigationsReservation />,
};
