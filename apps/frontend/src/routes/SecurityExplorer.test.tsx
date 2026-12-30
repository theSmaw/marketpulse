import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  barSeriesFixtureResponse,
  stubFetch as stubEveryRequest,
} from "../fixtures/stub-fetch.js";
import { renderWithContext } from "../test-render.js";
import { DEFAULT_WINDOW_SESSIONS } from "../market/index.js";
import { PATHS, ROUTE_PATTERNS } from "./paths.js";
import { SecurityExplorer } from "./SecurityExplorer.js";

/**
 * Nothing observed — what every deployment without a provider has, and what
 * these tests are about, since none of them is about the live feed.
 */
const NO_LIVE_FEED = {
  status: "disconnected",
  feed: null,
  backendReachable: true,
  observedAt: undefined,
  unreadable: 0,
  observations: new Map(),
  fromSnapshot: new Set<string>(),
  resumes: 0,
  overview: undefined,
  symbolReturn: undefined,
} as const;

// The route's tests drive the real component against a stubbed `fetch`, so the
// hook, the client and the shared predicate are all in the path — which is what
// makes this an assertion about the read path rather than about a table
// rendering an array. The four states are asserted by what a user reads, and
// the untracked row is asserted because nothing else can: the deployed table is
// 518 rows all `active`, so a version of this page that filtered would pass
// every other check in this task.

const NVDA = {
  symbol: "NVDA",
  name: "NVIDIA Corporation",
  exchange: "NASDAQ",
  kind: "equity",
  sector: "technology",
  industry: "Semiconductors",
  status: "active",
  cik: null,
};

const SPY = {
  symbol: "SPY",
  name: "SPDR S&P 500 ETF Trust",
  exchange: "NYSEARCA",
  kind: "index_etf",
  sector: null,
  industry: null,
  status: "active",
  cik: null,
};

/** A security we have stopped tracking — Task 2.3.6's status transition, which
 * no deployed row is in today. */
const GILD = { ...NVDA, symbol: "GILD", name: "Gilead", status: "untracked" };

/**
 * Answer `/securities` with the given body, and `/market-data/bars` with a
 * settled one.
 *
 * **The routing is the point** (Task 2.10.7). This page now makes *two*
 * requests — the universe and one security's bar series — and a stub answering
 * every URL with the universe body puts the panel into `unreadable-body` with
 * the same correlation id the table is showing. That is not hypothetical: it
 * broke the reference assertion below the moment the panel landed, with "found
 * multiple elements" naming neither the panel nor the reason.
 *
 * So the series gets a recorded body and stays out of the way, and every
 * assertion in this file remains about the table. The panel's own states are
 * `BarSeriesPanel.test.tsx`'s.
 */
function stubFetch(respond: () => Promise<Response>): void {
  stubEveryRequest((call) =>
    call.url.includes("/market-data/bars")
      ? Promise.resolve(barSeriesFixtureResponse("full"))
      : respond(),
  );
}

const json = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

// The feed view every render in this file supplies, and it is the deployed
// value rather than a convenience: `configured`/`sip` is what the masthead
// claims in production, which is the condition under which the source note
// says nothing about a feed at all (`PROVENANCE.md` §1.3). A test rendering
// this route with `checking` would silently be testing a different note.
const MARKET_FEED = { state: "configured", feed: "sip" } as const;

const render = () =>
  renderWithContext(
    <SecurityExplorer marketFeed={MARKET_FEED} liveFeed={NO_LIVE_FEED} />,
    {
      at: PATHS.securities,
    },
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * The same routing with an **empty** series, so the plots draw a vacancy.
 *
 * Its own helper rather than a parameter on `stubFetch`, because every other
 * test in this file wants the series out of the way and this is the one pair of
 * assertions that is about the series and the universe **together** — which is
 * the whole of Task 2.14.6: the distinction between the two empty answers is a
 * property of the *screen*, and this is the only level that has one.
 */
function stubEmptySeries(respond: () => Promise<Response>): void {
  stubEveryRequest((call) =>
    call.url.includes("/market-data/bars")
      ? Promise.resolve(barSeriesFixtureResponse("empty"))
      : respond(),
  );
}

describe("SecurityExplorer", () => {
  // **The two empty answers, told apart on a real page** (Task 2.14.6). Both
  // requests are stubbed and both matter: the bars come back as a correct 200
  // with nothing in them, and the universe says whether we hold anything for
  // this security at all. `coverage: []` with NVDA in the list is the wire
  // contract's spelling of *we hold nothing for this one*.
  it("says the store holds nothing when the universe says so", async () => {
    stubEmptySeries(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    render();

    // **The spoken channel rather than the drawn one, and that is forced.**
    // The vacancy is drawn on a measured plot, and jsdom computes no layout —
    // so at this level the block has no box and never renders. Every sentence
    // this derivation produces has a spoken twin for exactly the reason this
    // task exists, and the twins are what an integration test can read.
    // `ChartVacancy`'s own rendering is asserted in `PriceChart.test.tsx` and
    // `VolumeChart.test.tsx`, where the measurement is stubbed.
    await waitFor(() => {
      expect(
        screen.getByText(/no history is stored for this security/),
      ).toBeTruthy();
    });

    // Both plots, each in its own subject — a price plot and a volume plot
    // telling different stories about one empty screen is the defect that made
    // this four sentences rather than two.
    expect(document.body.textContent).toContain(
      "No history is stored for NVDA at this timeframe",
    );
    expect(document.body.textContent).toContain(
      "No volume history is stored for NVDA at this timeframe",
    );
    expect(screen.queryByText(/the window asked for/)).toBeNull();
  });

  // **The degradation rule on the page it is about.** A universe request that
  // failed cannot tell us anything about the store, so the vacancy says the
  // window sentence — never a confident claim derived from an absence it could
  // not read.
  it("keeps the window sentence when the universe could not be read", async () => {
    stubEmptySeries(() => Promise.reject(new TypeError("Failed to fetch")));
    render();

    await waitFor(() => {
      expect(
        screen.getByText(/no bars are stored for the window asked for/),
      ).toBeTruthy();
    });

    expect(
      screen.getByText(/NVDA price chart: no line is drawn/).textContent,
    ).toContain("No bars are stored anywhere in the window asked for");
    expect(screen.queryByText(/no history is stored/i)).toBeNull();
  });

  it("renders the universe as a table of symbol, name, industry and kind", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeTruthy();
    });

    // By role and accessible name rather than by class: the column headings are
    // what a screen reader announces with each cell.
    //
    // **`Sector` is deliberately not among them since Task 2.4.4.** The table
    // groups by sector, so a sector cell would repeat the heading above it down
    // every row of a group; the freed column carries `industry`, which the wire
    // has always sent and nothing had ever rendered. Story acceptance criterion
    // 2's four fields are all still on screen — the sector is now stated once
    // per group instead of once per row.
    for (const heading of ["Symbol", "Name", "Industry", "Kind"]) {
      expect(screen.getByRole("columnheader", { name: heading })).toBeTruthy();
    }

    expect(screen.getByRole("rowheader", { name: "NVDA" })).toBeTruthy();
    // `getAllByText`, and the plural is the assertion: since Task 2.11.7 the
    // company name is on this screen twice — once in the identity block naming
    // the page's subject, once in the row for it in the table. That is a
    // *subject* stated twice, which the self-describing-surface rule requires;
    // it is not two surfaces describing one event in the same words, which is
    // the thing that is forbidden.
    expect(screen.getAllByText("NVIDIA Corporation").length).toBeGreaterThan(0);
    expect(screen.getByText("Semiconductors")).toBeTruthy();
    expect(screen.getByText("Company")).toBeTruthy();

    // The sector reaches the screen as the group heading a row sits under.
    expect(screen.getByRole("rowheader", { name: /Technology/ })).toBeTruthy();

    // An index proxy is not in a sector at all, and the group it is in says so
    // in words rather than leaving a reader to infer it from a blank.
    expect(screen.getByRole("rowheader", { name: "SPY" })).toBeTruthy();
    expect(screen.getByText("Index ETF")).toBeTruthy();
    expect(
      screen.getByRole("rowheader", { name: /Market proxies/ }),
    ).toBeTruthy();
  });

  // The first sentence in this product that states a fact about our own data,
  // and it has to say *which* number it is reporting: rows held and securities
  // tracked stop being the same figure at the first removal.
  it("summarises the universe from the response rather than from a constant", async () => {
    stubFetch(() =>
      json(200, {
        securities: [NVDA, SPY, GILD],
        coverage: [],
        lastCloses: [],
      }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeTruthy();
    });

    const summary = screen.getByText("securities tracked").parentElement;
    expect(summary?.textContent).toContain("2 securities tracked");
    expect(summary?.textContent).toContain("1 no longer tracked");
  });

  // Story acceptance criterion 6, in its plainest form: `UNIVERSE.md` §12.2 puts
  // this reader on the *do not filter* side, so a security we no longer track is
  // a row rather than an absence. Marking it visibly is Task 2.4.4's.
  it("renders an untracked security rather than dropping it", async () => {
    stubFetch(() =>
      json(200, { securities: [GILD, NVDA], coverage: [], lastCloses: [] }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("rowheader", { name: "GILD" })).toBeTruthy();
    });
    // Marked rather than merely present, which is Task 2.4.4's half of
    // acceptance criterion 6.
    expect(screen.getByText("No longer tracked")).toBeTruthy();
    // Two securities, both in Technology: the column headings, the group band
    // and two rows.
    expect(screen.getAllByRole("row")).toHaveLength(4);
  });

  it("says there are no prices yet rather than looking broken", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA], coverage: [], lastCloses: [] }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeTruthy();
    });
    // **This assertion named `Epic 3` until 2026-09-21, and Task 3.6.1 is
    // Epic 3 arriving.** The sentence it was reading promised that live prices
    // would turn up with the market feed *later*; they turn up now, so the
    // promise became a description and the test had to follow it. That is the
    // family `docs/GAPS.md` records as the sharpest kind of stale assertion —
    // one that passes only while the product is unfinished — caught here by
    // the sentence changing rather than by anything mechanical.
    expect(
      screen.getByText(/A row shows a live price where one has arrived/),
    ).toBeTruthy();
  });

  it("shows a loading state before the first response settles", () => {
    // A request that never answers, which is the only way to hold the loading
    // state still long enough to assert on it.
    stubFetch(() => new Promise<Response>(() => undefined));
    render();

    expect(screen.getByText(/Loading the tracked universe/)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  // A migrated-but-unseeded database. Not a failure and not a table with a
  // header and nothing under it.
  it("distinguishes an empty universe from a failure", async () => {
    stubFetch(() =>
      json(200, { securities: [], coverage: [], lastCloses: [] }),
    );
    render();

    // `getAllByText`, because there are two channels saying it: the visible
    // headline and the `role="status"` region that announces the arrival to a
    // screen reader (Task 2.4.5). Asserting the count is what keeps that
    // deliberate — a third copy would be a mistake.
    await waitFor(() => {
      expect(screen.getAllByText(/has not been loaded/)).toHaveLength(2);
    });
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("no response")).toBeNull();
  });

  it("says the service could not be reached, and keeps the page usable", async () => {
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    render();

    await waitFor(() => {
      expect(screen.getByText("no response")).toBeTruthy();
    });

    // The failure is a value the hook stored rather than an exception, so no
    // boundary caught anything and the region is still the region.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("region", { name: "Tracked universe" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "Security Explorer" }),
    ).toBeTruthy();
  });

  // The other failure, which is a different diagnosis: something answered and
  // it was not this service. A page that said "could not be reached" here would
  // send somebody to check a service that is running perfectly.
  it("distinguishes a wrong answer from no answer, and offers its reference", async () => {
    stubFetch(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            code: "INTERNAL_ERROR",
            message: "no",
            requestId: "3f1c",
          }),
          { status: 500, headers: { "x-request-id": "3f1c" } },
        ),
      ),
    );
    render();

    await waitFor(() => {
      expect(screen.getByText("unexpected response")).toBeTruthy();
    });
    expect(screen.getByText("3f1c")).toBeTruthy();
  });
});

// The market-data region, added by Task 2.10.7. What is asserted here is the
// *wiring* — that the route reaches the panel, sends the window it says it
// sends, and reads the symbol from the address — rather than what the panel
// renders, which is `BarSeriesPanel.test.tsx`'s and is asserted there against
// recorded bodies.

describe("the market-data region", () => {
  /** Render the route at one address, with both endpoints answered apart. */
  function renderAt(address: string) {
    stubFetch(() =>
      json(200, { securities: [NVDA], coverage: [], lastCloses: [] }),
    );
    return renderWithContext(
      <Routes>
        <Route
          path={PATHS.securities}
          element={
            <SecurityExplorer
              marketFeed={MARKET_FEED}
              liveFeed={NO_LIVE_FEED}
            />
          }
        />
        <Route
          path={ROUTE_PATTERNS.security}
          element={
            <SecurityExplorer
              marketFeed={MARKET_FEED}
              liveFeed={NO_LIVE_FEED}
            />
          }
        />
      </Routes>,
      { at: address },
    );
  }

  it("asks for the symbol in the address, over the default window", async () => {
    renderAt("/securities/AMD");

    await waitFor(() => {
      // **One heading carries this symbol, and that is the change of
      // 2026-09-14.** The identity block's `h2` says whose page this is; the
      // panel's `h3` said whose bars these are and was a second answer to a
      // question this page had already answered at display size two blocks
      // above. `Region` still names the landmark `Price`, so nothing lost a
      // name — a third copy lost its excuse.
      expect(screen.getAllByRole("heading", { name: "AMD" })).toHaveLength(1);
    });

    // The window is **named and never resolved here**, which is the property
    // that keeps a browser in another timezone from asking for a different five
    // sessions than a browser in New York. Asserted as the absence of an
    // instant, because that is what the property is.
    const urls = vi
      .mocked(fetch)
      .mock.calls // `fetch`'s first argument is typed `RequestInfo | URL`, and this client
      // always passes a string; the narrowing keeps the assertion off
      // `[object Object]` if that ever stops being true.
      .map(([input]) => (typeof input === "string" ? input : ""))
      .filter((url) => url.includes("/market-data/bars"));

    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("symbol=AMD");
    expect(urls[0]).toContain(`sessions=${String(DEFAULT_WINDOW_SESSIONS)}`);
    expect(urls[0]).not.toMatch(/start=|end=/);
  });

  it("falls back to a default security on the bare address", async () => {
    // **The sentence this used to assert on is gone** (2026-09-16): the panel
    // said *"Showing a default security. Search for another one above…"*, and
    // it was a paragraph of instructions over the panel's own figures. What it
    // pointed at now sits on the page's heading row instead, so the fallback is
    // asserted by what it produces rather than by the notice about it — which
    // is the stronger assertion of the two, because the notice could have been
    // rendered over the wrong security.
    renderAt(PATHS.securities);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 2, name: /NVDA/ }),
      ).toBeTruthy();
    });
  });

  it("names the region, and no longer captions the picture inside it", async () => {
    renderAt(PATHS.securities);

    // The region is a landmark with a name, like every other one on this page,
    // so a keyboard or screen-reader user has something to jump to.
    //
    // **`filledBy` was amended twice and then removed**, and the third move is
    // the same rule as the first two rather than a reversal of them. Task 2.12.4
    // drew the chart and deleted *"a chart arrives with Story 2.12"*; Task
    // 2.13.6 shipped the control and deleted *"changing the window arrives with
    // Story 2.13"*. What was left described a drawing directly beneath it, above
    // a control that says the same thing in less space — so 2026-09-13 deleted
    // the sentence rather than amending it a third time, and this assertion
    // moved with it. `Region`'s prop is optional; the name and the landmark are
    // not.
    await waitFor(() => {
      expect(screen.getByRole("region", { name: "Price" })).toBeTruthy();
    });
    expect(screen.queryByText(/closes over the window you choose/)).toBeNull();

    // And nothing here promises a story that has landed.
    expect(
      screen.queryByText(/Changing the window arrives with Story 2.13/),
    ).toBeNull();
  });
});

// The page as a whole, in the states search can be in (Task 2.11.6).
//
// These are deliberately at the route rather than in `SecuritySearch.test.tsx`:
// every one of them is a claim about **two surfaces at once** — that the field
// and the table agree, that one failing leaves the other standing, that a
// control over the page does not change what the page says about itself. A
// component test cannot see any of that, because it can only see one component.

describe("search, and the rest of the page around it", () => {
  function loadedUniverse() {
    stubFetch(() =>
      json(200, {
        securities: [NVDA, SPY, GILD],
        coverage: [],
        lastCloses: [],
      }),
    );
  }

  const field = () => screen.getByRole<HTMLInputElement>("combobox");

  it("puts the field on the page before the universe arrives, rather than after", () => {
    // Never settles, so this is the loading state and nothing else.
    stubFetch(() => new Promise<Response>(() => undefined));
    render();

    // The control that used to appear only on success. A field that is absent
    // while a page loads is indistinguishable from a product with no search.
    expect(field().disabled).toBe(false);
    expect(screen.getByLabelText("Find a security")).toBeTruthy();
  });

  it("keeps the field on the page when the universe cannot be read", async () => {
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    render();

    await waitFor(() => {
      expect(screen.getByText("no response")).toBeTruthy();
    });

    // §36: the page degrades locally. Search says it cannot answer, the table
    // says why and offers the retry, the heading and both regions are intact,
    // and nothing collapsed to a global error screen.
    //
    // `aria-disabled` rather than the native attribute since Task 2.11.9: the
    // control stays in the tab order so that the sentence saying why it cannot
    // answer — attached with `aria-describedby`, which is read *when a control
    // is reached* — can be reached at all. `TextFieldProps.disabled` carries
    // the walk that found it.
    expect(field().getAttribute("aria-disabled")).toBe("true");
    expect(field().disabled).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("region", { name: "Price" })).toBeTruthy();
    expect(
      screen.getByRole("region", { name: "Tracked universe" }),
    ).toBeTruthy();
  });

  // The other half of that sentence, and the one a component test cannot make:
  // the two surfaces read the same fetch, so exactly one control asks again.
  it("offers one retry for one failure", async () => {
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    render();

    await waitFor(() => {
      expect(screen.getByText("no response")).toBeTruthy();
    });

    expect(screen.getAllByRole("button", { name: /try again/i })).toHaveLength(
      1,
    );
  });

  // The market-data region fetches separately, so a universe that fails must
  // not take the series with it. This is the "rest of the page survives" claim
  // with something on the other side of it rather than an empty page.
  it("leaves the series panel rendering when the universe fails", async () => {
    stubEveryRequest((call) =>
      call.url.includes("/market-data/bars")
        ? Promise.resolve(barSeriesFixtureResponse("full"))
        : Promise.reject(new TypeError("Failed to fetch")),
    );
    render();

    await waitFor(() => {
      expect(screen.getByText("no response")).toBeTruthy();
    });
    // The panel answered, and says so with a figure only a real body carries.
    // The bar count came off the panel on 2026-09-14 with the rest of the window
    // list, so the figure is now one of the three prices — still a number this
    // page cannot produce without a body.
    expect(screen.getByText("5D Open")).toBeTruthy();
    expect(screen.getAllByText(/\d+\.\d\d/).length).toBeGreaterThan(0);
  });

  // `SEARCH-AND-SELECTION.md` §6: the summary line says which of two numbers it
  // is reporting, and **any control that changes what is on screen has to
  // change that line in the same commit**. Search does not — it is a surface
  // over the page rather than a filter on the table — and this is the assertion
  // that would go red the day somebody wires the field to the rows.
  it("does not make the summary line a lie by typing in the field", async () => {
    loadedUniverse();
    render();

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeTruthy();
    });

    const summary = () => screen.getByText("securities tracked").parentElement;
    const before = summary()?.textContent;

    field().focus();
    fireEvent.change(field(), { target: { value: "nv" } });

    // One row matched out of three, and the sentence about the universe is
    // still about the universe.
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(summary()?.textContent).toBe(before);
    expect(summary()?.textContent).toContain("2 securities tracked");
    // The rows underneath are untouched too: the surface floats over them.
    expect(screen.getAllByRole("row").length).toBeGreaterThan(3);
  });
});

// The shell (Task 2.11.7) — the grid PRODUCT_SPEC.md §8.3's seven contents sit
// on, and the two things about it that nothing else would catch.
describe("the Security Explorer shell", () => {
  /** §8.3's seven contents, in the reading order the grid holds them. */
  const REGIONS = [
    "Price",
    "Abnormal-move indicators",
    "Volume",
    "Relative performance",
    "Connected securities",
    "Relevant filings",
    "Anomaly history",
    "Tracked universe",
  ] as const;

  it("renders §8.3's seven contents plus the universe, each a named landmark", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("region", { name: "Price" })).toBeTruthy();
    });

    for (const name of REGIONS) {
      expect(screen.getByRole("region", { name })).toBeTruthy();
    }

    // Named, every one of them, which is what makes them `region` landmarks at
    // all: a `<section>` without an accessible name is not a landmark, and
    // several unnamed ones are what axe reports as `landmark-unique`.
    expect(screen.getAllByRole("region")).toHaveLength(REGIONS.length);
  });

  it("names the epic that fills every empty region", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("region", { name: "Price" })).toBeTruthy();
    });

    // **Four placeholders since Task 5.1.3**, which filled
    // `Relative performance` and took the fifth away — five since Task 2.13.4,
    // which filled Volume and took the sixth. Each says who fills it — Story
    // 1.5's convention, and the reason it is asserted here rather than trusted:
    // a placeholder whose label is dropped renders a dashed box with nothing in
    // it, which reads as broken and goes red nowhere.
    //
    // The count going down is the thing worth asserting. A region that acquires
    // a chart and keeps its placeholder is a screen that says it holds a plan
    // while holding the plan's output.
    // **Three since Task 5.2.3**, down from four: `Abnormal-move indicators`
    // draws the 5-minute return and its sentence is deleted rather than
    // amended, which is §71.3's judgement for the fourth time on this screen.
    // **TWO since Task 8.7.2**, down from three: `Anomaly history` draws its
    // own record strip and four named sessions, and its sentence is deleted
    // rather than amended for Gate 1 decision 5's reason — both halves of it
    // became false in the same change (the region draws every scored session
    // rather than only the unusual ones, and makes no claim against today).
    expect(screen.getAllByText(/^Filled by /)).toHaveLength(2);

    expect(
      screen.getByText("Filled by Epic 9 — Corporate Filing Evidence"),
    ).toBeTruthy();

    // **`Connected securities` names a CONDITION rather than an epic — ONE of
    // the two placeholders now** (Story 6.5's Open Decision 5). It named Epic 6
    // until that story's own close found it stale, which is the same staleness
    // Task 5.7.4 found for `Anomaly history` — a placeholder promising a region
    // to an epic goes stale the day the epic ships. The condition is asserted
    // rather than the epic for the same reason the product states it: there is
    // no later date at which the sentence becomes false by itself.
    //
    // **`Anomaly history`'s own condition is no longer asserted because the
    // region no longer has a placeholder** (Task 8.7.2) — the condition fired
    // and the region filled, which is the one way out of this list that is not
    // staleness.
    expect(
      screen.getByText(
        "Filled by the first story that reads one security’s own strongest relationships, rather than the whole night’s retained set",
      ),
    ).toBeTruthy();
  });

  it("gives every region its own sentence", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("region", { name: "Price" })).toBeTruthy();
    });

    // Task 2.11.6's rule, learned three times in one afternoon: two surfaces
    // describing one screen must not open on the same clause. Eight regions
    // arrived at once here, and the cheap check is exactly this — a locator
    // that resolves to two nodes means two surfaces are saying one thing.
    // **Three** regions are not in this list, and for one reason: Price since
    // 2026-09-13, Volume since 2026-09-14 and `Relative performance` since
    // 2026-10-13 carry no sentence at all, because
    // each holds a drawing that says what the sentence said in less space. That
    // is a different claim from *its sentence is unique* and is asserted above.
    // **`Relative performance` left this list on 2026-10-13** (Task 5.1.3) and
    // **`Abnormal-move indicators` on 2026-10-14** (Task 5.2.3), which makes
    // **four** regions with no sentence rather than two, and for the same
    // reason every one of the others left it: what was left was a caption for
    // a drawing immediately below it, in the one column on this screen where
    // height moves two other regions. The fourth's sentence had a second
    // reason to go — it promised a score out of 100, which is Story 5.6's and
    // is deliberately absent from the figure underneath it.
    // **And `Anomaly history` left it on 2026-12-29** (Task 8.7.2), which makes
    // **five**: its sentence was deleted rather than amended for Gate 1
    // decision 5's reason — *"Every earlier occasion this security behaved
    // unusually, so today can be read against its own past"* had both halves
    // go false at once, because the region draws every scored session rather
    // than only the unusual ones and makes no claim against today at all.
    for (const opening of [
      "Which securities move with this one",
      "Primary-source evidence from SEC EDGAR",
      "The securities MarketPulse follows",
    ]) {
      expect(screen.getAllByText(new RegExp(opening))).toHaveLength(1);
    }
  });

  it("names the security above the grid, from the universe rather than the address", async () => {
    stubFetch(() =>
      json(200, {
        securities: [NVDA, SPY],
        coverage: [],
        lastCloses: [],
      }),
    );
    renderWithContext(
      <Routes>
        <Route
          path={ROUTE_PATTERNS.security}
          element={
            <SecurityExplorer
              marketFeed={MARKET_FEED}
              liveFeed={NO_LIVE_FEED}
            />
          }
        />
      </Routes>,
      { at: "/securities/SPY" },
    );

    await waitFor(() => {
      // The name is on screen twice — the identity block and the table row —
      // which is the subject being stated by two surfaces rather than one
      // event being described by two.
      expect(screen.getAllByText("SPDR S&P 500 ETF Trust")).toHaveLength(2);
    });

    // A market proxy belongs to no sector, and the classification line omits
    // that rather than printing "no sector" for a thing sectors do not apply
    // to. `NYSEARCA` is the exchange, which is the part that is never null.
    expect(screen.getByText(/NYSEARCA/)).toBeTruthy();
  });

  it("keeps the identity block silent — the page's third live region is search's", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    render();

    await waitFor(() => {
      expect(screen.getByRole("region", { name: "Price" })).toBeTruthy();
    });

    // `FRONTEND-STATE.md` §7's trigger fires on a fourth asynchronously-filled
    // surface, and `SEARCH-AND-SELECTION.md` §4 records why this one is allowed
    // to fill without speaking. Nothing else in the tree refuses a fourth
    // `role="status"`, so this is where that decision is held.
    //
    // **Three is what jsdom can see, and the browser sees five** (Task
    // 2.12.6, amended 2026-11-16 by Task 7.1.4). The chart's reading has a
    // region of its own, and it renders only where there are bars to read —
    // which needs a measured plot, which needs a layout, which this level
    // does not have. That fourth one is deliberate and its argument is in
    // `ChartReading.tsx`: it is the one region on this page that speaks when
    // a **key** is pressed, and therefore never in the same moment as any of
    // the three below, which speak when a request lands.
    //
    // **And a genuine fourth now exists at THIS level too** —
    // `InvestigationChecklist`'s own `role="status"`, present from first
    // paint beside `Abnormal-move indicators` for `BarSeriesPanel`/
    // `ChartReading`'s own reason: a region added at the same moment as its
    // first announcement is not reliably read by every screen reader, so it
    // mounts empty and stays mounted. It speaks only on a reader-initiated
    // press (`Investigate`) or a run's own completion — never on a request
    // this test's own stub answers unprompted — so it does not change why
    // the identity block itself stays silent; it only changes the count.
    expect(screen.getAllByRole("status")).toHaveLength(4);
  });
});

describe("which rows this screen asks for (Task 3.6.3)", () => {
  // **Decision 1: every row stays live.** Measured on 2026-09-22 with a
  // long-task observer set `buffered: false`, on the same machine and feed:
  // subscribing to all 518 cost 263/259/237 ms a tick, and subscribing to
  // **eight** cost 127/162/172/203 — so cutting the data by 98.5% removed
  // about a third of a breach it does not clear. The residue is the
  // reconciliation walk over 518 rows, which happens whatever arrived.
  //
  // Scoping would therefore buy a fraction of a §28 breach in exchange for a
  // row that jumps when a reader scrolls back to it. This asserts the screen
  // asks for **everything it draws**, so a later scoping cannot arrive as a
  // silent optimisation.
  it("asks for every row it renders rather than a subset", async () => {
    stubFetch(() =>
      json(200, {
        securities: [NVDA, SPY, GILD],
        coverage: [],
        lastCloses: [],
      }),
    );

    const asked: readonly string[][] = [];
    const onLiveSymbols = (symbols: readonly string[]) => {
      (asked as string[][]).push([...symbols]);
    };

    renderWithContext(
      <SecurityExplorer
        marketFeed={MARKET_FEED}
        liveFeed={NO_LIVE_FEED}
        onLiveSymbols={onLiveSymbols}
      />,
      { at: PATHS.securities },
    );

    // **Waits for the subscription, not for the table** (repaired 2026-09-23).
    //
    // It waited for the table and then read `asked.at(-1)` once. Those are two
    // different moments: the table paints when the securities answer lands,
    // and the symbol list is pushed from an effect after it — so the single
    // read could land on an earlier push carrying only the default security.
    // It passed for as long as the second moment reliably beat the assertion,
    // which is a property of how loaded the machine is rather than of this
    // screen. It failed the first time an unrelated file was given two more
    // tests, and passed again in isolation, which is what a race looks like
    // from the outside.
    //
    // Asserting *inside* `waitFor` removes the race rather than widening it:
    // the condition polled is now the one the test is about.
    //
    // Every symbol on the page, including the untracked one: the backend
    // subscribes upstream to `active` securities only, so an untracked row
    // simply never receives an observation — which is `UNIVERSE.md` §12.2
    // working rather than a reason for this screen to filter.
    await waitFor(() => {
      expect(screen.getByRole("table")).toBeTruthy();
      expect([...(asked.at(-1) ?? [])].sort()).toEqual(["GILD", "NVDA", "SPY"]);
    });
  });
});

// **The 5-minute return is withheld until the universe answer resolves this
// page's security** (Task 5.2.4) — the one state in `Abnormal-move
// indicators`' eight that is this route's rather than the band's.
//
// *The security is not resolved yet* and *no `return` frame has arrived yet*
// are two facts with one drawing, and the collapse is declared **in the data**
// here rather than as a second branch in the component: one input, one
// drawing, byte-identical by construction. Two branches drawing the same
// markup is a claim a test has to keep true.
describe("the 5-minute return and the security it is about", () => {
  const MEASURED = {
    measured: true,
    percent: 0.4201680672268908,
    from: { at: "2026-09-16T18:01:00.000Z", price: 119, feed: "iex" },
    to: { at: "2026-09-16T18:06:00.000Z", price: 119.5, feed: "iex" },
    observed: 3,
    spanMinutes: 5,
    // No baseline — the percentile is this route's concern in no way at all,
    // and `null` is the state most securities are in (Task 5.3.3).
    percentile: null,
  } as const;

  const withFigure = {
    ...NO_LIVE_FEED,
    // **`volume: null`** — this route draws the band and does not read the
    // figure, and `null` is the one state that asks the volume band to draw
    // nothing at all (Task 5.5.4).
    symbolReturn: {
      symbol: "NVDA",
      figure: MEASURED,
      volume: null,
      score: null,
    },
  } as const;

  const drawAt = (path: string) =>
    renderWithContext(
      <Routes>
        <Route
          element={
            <SecurityExplorer marketFeed={MARKET_FEED} liveFeed={withFigure} />
          }
          path={ROUTE_PATTERNS.security}
        />
      </Routes>,
      { at: path },
    );

  it("draws the figure once the universe answer holds the security", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    drawAt("/securities/NVDA");

    await waitFor(() => {
      expect(screen.getByText("+0.42%")).toBeTruthy();
    });
  });

  it("holds the room, and no figure, for a symbol the universe does not hold", async () => {
    // `/securities/ZZZZ` produces a `return` frame like any other, because the
    // focus is a ticker off the address bar. A figure under a name this
    // product cannot say it tracks is the same class of claim as a figure
    // under the wrong name — which is what the symbol comparison inside the
    // band already refuses one case of.
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    const unresolved = drawAt("/securities/ZZZZ");

    // **Waited on the universe answer rather than on the absence**, because
    // *the answer has not arrived* also draws no figure and a bare assertion
    // would pass before the request settled — which is the same test passing
    // for the wrong reason.
    await waitFor(() => {
      expect(unresolved.getByText("securities tracked")).toBeTruthy();
    });

    expect(unresolved.container.textContent).not.toContain("0.42");
  });
});

// **Why `Investigate`'s related-securities answer is absent, and the ONE
// condition that nearly went missing** (Task 7.4.4, Done-when 4).
//
// `get_related_securities` refuses a security that has no node in
// `buildTopologyGraph(UNIVERSE)` — the **curated file** — and sends no
// `WORKSPACE_COMMAND`, so `/`'s topology does not react at all. This route
// derives the same fact from the universe **response**, and the two do not
// line up the obvious way: `GET /securities` deliberately does not filter on
// `status`, so the deployed store's real untracked rows are **served and
// found**, while the curated file no longer holds them.
//
// So the test that matters is the one with a found row rather than an absent
// one. A presence-only check — this task's own first draft — is green on
// `/securities/ZZZZ` and silent on `PSKY`, which is every untracked security
// that actually exists.
describe("the untracked-subject sentence (Task 7.4.4)", () => {
  const UNTRACKED_SENTENCE = /not in the tracked universe/u;

  const drawAt = (path: string) =>
    renderWithContext(
      <Routes>
        <Route
          element={
            <SecurityExplorer
              marketFeed={MARKET_FEED}
              liveFeed={NO_LIVE_FEED}
            />
          }
          path={ROUTE_PATTERNS.security}
        />
      </Routes>,
      { at: path },
    );

  /** Press it, which seeds the checklist client-optimistically in one frame. */
  const investigate = () =>
    fireEvent.click(screen.getByRole("button", { name: "Investigate" }));

  it("says why for a row the universe SERVES with status `untracked` — PSKY's own shape", async () => {
    stubFetch(() =>
      json(200, { securities: [GILD, NVDA], coverage: [], lastCloses: [] }),
    );
    drawAt("/securities/GILD");

    // Waited on the universe answer rather than on the sentence: *the answer
    // has not arrived* draws no sentence either, and a bare assertion would
    // pass before the request settled.
    await waitFor(() => {
      expect(screen.getByRole("rowheader", { name: "GILD" })).toBeTruthy();
    });

    investigate();

    expect(screen.getByText(UNTRACKED_SENTENCE)).toBeTruthy();
  });

  it("says why for a symbol the universe holds no row for at all", async () => {
    stubFetch(() =>
      json(200, { securities: [NVDA, SPY], coverage: [], lastCloses: [] }),
    );
    drawAt("/securities/ZZZZ");

    await waitFor(() => {
      expect(screen.getByText("securities tracked")).toBeTruthy();
    });

    investigate();

    expect(screen.getByText(UNTRACKED_SENTENCE)).toBeTruthy();
  });

  it("says nothing for an active security — 516 of 516 of them", async () => {
    stubFetch(() =>
      json(200, { securities: [GILD, NVDA], coverage: [], lastCloses: [] }),
    );
    drawAt("/securities/NVDA");

    await waitFor(() => {
      expect(screen.getByRole("rowheader", { name: "NVDA" })).toBeTruthy();
    });

    investigate();

    expect(screen.queryByText(UNTRACKED_SENTENCE)).toBeNull();
  });

  it("says nothing while the universe answer is still in flight", () => {
    // Claiming a security is untracked during the 174–277 ms the request takes
    // is Story 4.7's own mover-row defect: a true-looking statement about data
    // nobody has yet.
    stubFetch(
      () =>
        new Promise<Response>(() => {
          // never settles
        }),
    );
    drawAt("/securities/GILD");

    investigate();

    expect(screen.queryByText(UNTRACKED_SENTENCE)).toBeNull();
  });
});

// **One control, three states, one element** — Task 7.5.2, Story 7.5's AC 7.
//
// What this level can see, and the only level that can: that the three labels
// live on the SAME `<button>` rather than on three conditionally-mounted ones,
// and that the transient state is `aria-disabled` rather than natively
// `disabled`. The second is this product's own documented, once-shipped defect
// — a natively disabled control is unfocusable, so it drops focus mid-press and
// anything `aria-describedby` hangs off it becomes unreachable, which is why
// `TextField` renders `aria-disabled` plus `readOnly` product-wide.
describe("the Investigate / Stop control (Task 7.5.2)", () => {
  const drawNvda = () =>
    renderWithContext(
      <Routes>
        <Route
          element={
            <SecurityExplorer
              marketFeed={MARKET_FEED}
              liveFeed={NO_LIVE_FEED}
            />
          }
          path={ROUTE_PATTERNS.security}
        />
      </Routes>,
      { at: "/securities/NVDA" },
    );

  /** The one control, by its stable handle rather than by its accessible name
   * — the name is the thing under test and changes in all three states. It
   * throws rather than answering `null`, so a missing control names itself
   * instead of failing later on a property read. */
  function control(): HTMLButtonElement {
    const found = document.querySelector<HTMLButtonElement>(
      "[data-investigation-control]",
    );
    if (found === null) throw new Error("no investigation control on the page");
    return found;
  }

  it("is `Investigate` before any press, and `Stop` on the SAME element once a run is in flight", () => {
    // The POST never settles, so the run stays in flight for the whole test —
    // the state a reader is in while the pipeline runs.
    stubFetch(
      () =>
        new Promise<Response>(() => {
          // never settles
        }),
    );
    drawNvda();

    const before = control();
    expect(before.textContent).toContain("Investigate");
    expect(before.getAttribute("data-investigation-control")).toBe(
      "investigate",
    );
    expect(before.hasAttribute("disabled")).toBe(false);

    fireEvent.click(before);

    const after = control();
    expect(after.textContent).toContain("Stop");
    expect(after.getAttribute("data-investigation-control")).toBe("stop");
    // **The same DOM node**, which is the whole of AC 7's *reusing the single
    // existing tab stop*: a control that unmounts while focused drops a
    // keyboard reader to `<body>` (`Region`'s own known gap, Story 6.4).
    expect(after).toBe(before);
    // And exactly one of them — never a second button appearing beside it.
    expect(
      document.querySelectorAll("[data-investigation-control]"),
    ).toHaveLength(1);
  });

  it("reads `Stopping…` with aria-disabled and NEVER the native attribute, still on the same element", async () => {
    const RUNNING = {
      id: "inv-1",
      status: "running",
      subjectSymbols: ["NVDA"],
    };
    // **`stubEveryRequest` rather than this file's own `stubFetch`**: that
    // wrapper calls its handler with NO argument (it routes on the URL itself
    // and hands the rest a zero-arity `respond`), and three endpoints have to
    // be told apart here. Reading `call.url` off the wrapper's handler throws
    // inside the `fetch` mock, which surfaces as a dropped connection and a
    // control back on `Investigate` — produced rather than reasoned about,
    // while writing this test.
    stubEveryRequest((call) => {
      if (call.url.includes("/market-data/bars"))
        return Promise.resolve(barSeriesFixtureResponse("full"));
      if (call.url.endsWith("/cancel")) return json(202, RUNNING);
      if (call.url.endsWith("/investigations")) return json(201, RUNNING);
      if (call.url.includes("/securities"))
        return json(200, { securities: [NVDA], coverage: [], lastCloses: [] });
      // The stream never answers, so the run never reaches a terminal event
      // and the transient state is observable for the whole test.
      return new Promise<Response>(() => {
        // never settles
      });
    });
    drawNvda();

    const button = control();
    fireEvent.click(button);

    // `stop()` is a no-op until the run's own id has arrived, so the press
    // below has to wait on the POST — which is the real window the hook's own
    // docblock names.
    await waitFor(() => {
      expect(control().getAttribute("data-investigation-control")).toBe("stop");
    });
    fireEvent.click(control());

    await waitFor(() => {
      expect(control().getAttribute("data-investigation-control")).toBe(
        "stopping",
      );
    });

    const stopping = control();
    expect(stopping.textContent).toContain("Stopping…");
    expect(stopping).toBe(button);
    // **The whole point of the state.** `aria-disabled` keeps the control
    // focusable and keeps its role; the native attribute would take it out of
    // the tab order under a reader's hands mid-press.
    expect(stopping.getAttribute("aria-disabled")).toBe("true");
    expect(stopping.hasAttribute("disabled")).toBe(false);
    expect(stopping.getAttribute("role")).toBeNull();
    expect(stopping.tagName).toBe("BUTTON");

    // And a further press does nothing — a real no-op handler rather than an
    // absent one, so the element stays one control in every state.
    fireEvent.click(stopping);
    expect(control().getAttribute("data-investigation-control")).toBe(
      "stopping",
    );
  });
});
