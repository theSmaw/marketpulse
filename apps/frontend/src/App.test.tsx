// The route table, driven through the **real** `<BrowserRouter>`.
//
// This is the one file that deliberately does not use `renderWithContext`, and
// the reason is the point of the test. `App` contains its own `BrowserRouter`,
// so wrapping it in the helper's `MemoryRouter` would nest two routers; and
// re-declaring the five `<Route>`s inside a `MemoryRouter` would make this a
// test of a *copy* of the route table, which is exactly the thing that can
// drift from the one that ships. Driving `window.history` instead means the
// subject is `App.tsx` itself, `basename` and all.
//
// The gap this closes is stated in `paths.ts`: React Router's `to` is a plain
// string, so a mistyped path is silent until someone clicks it. `PATHS` narrows
// that to "a typo is an unknown property `tsc -b` catches" — but **nothing
// checks that a declared path has a route**, and this is the only mechanism
// that ever would. It is the third silent-failure class in this frontend,
// beside a misspelled CSS Module class and a missing `.js` import extension.

import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App.js";
import { investigationPath, PATHS } from "./routes/paths.js";

const NOT_FOUND_HEADING = "No such page";

function renderAt(path: string) {
  window.history.pushState({}, "", path);
  return render(<App />);
}

// `App` starts the backend health poll (Task 1.12.3), so rendering it makes a
// request. The default stub is a `fetch` that never settles: the route table is
// what this file is about, and a request that resolves would write state after
// the assertions have run for no reason. The hook aborts it on unmount either
// way — and a pending request is also exactly the state the chrome renders as
// `checking`, which the second describe block below relies on.
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>(() => undefined)),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.pushState({}, "", "/");
});

describe("the route table", () => {
  it.each(Object.entries(PATHS))(
    "renders a real route at PATHS.%s (%s)",
    (_name, path) => {
      renderAt(path);

      // The whole assertion: a declared path that has no `<Route>` falls
      // through to `*` and renders NotFound. Every route renders exactly one
      // `<h1>` — the product name in the header is deliberately a `<p>` — so
      // the heading is what identifies which one rendered.
      expect(
        screen.queryByRole("heading", { level: 1, name: NOT_FOUND_HEADING }),
      ).toBeNull();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    },
  );

  it("gives every declared path a distinct screen", () => {
    const headings = Object.values(PATHS).map((path) => {
      const { unmount } = renderAt(path);
      const heading = screen.getByRole("heading", { level: 1 }).textContent;
      unmount();
      return heading;
    });

    expect(new Set(headings).size).toBe(Object.values(PATHS).length);
  });

  /**
   * **The parameterised investigation route's own entry in that corpus** (Task
   * 8.1.4, Story 8.1's AC 9).
   *
   * A **separate** test rather than a widening of the walk above, and that is
   * `ROUTE_PATTERNS`' own rule rather than a preference: `/investigations/:id`
   * is a pattern, not a destination, so it is deliberately outside `PATHS` —
   * adding it there would either fail the walk (a pattern navigated to is a
   * page about an investigation called `:id`) or force a carve-out into a check
   * that has already caught a real defect. So the claim is made here, against a
   * real address, with the walk above left exactly as it is.
   *
   * **What it does NOT assert is that the `<h1>` names the ticker.** AC 9's own
   * wording asks for that and the shipped heading is the stable string
   * `Investigation` on every run, by Task 8.1.1's explicit rule — a heading that
   * renamed itself on the stream's first frame would re-announce the one element
   * that answers *what is this page* under a reader who had just arrived. What
   * makes two workspaces visibly different pages is the heading plus the subject
   * anchor beside it, and that half is asserted in `InvestigationRun.test.tsx`,
   * where a stream can be given two different subjects.
   */
  it("gives the investigation workspace an h1 distinct from every declared path's", () => {
    const declared = Object.values(PATHS).map((path) => {
      const { unmount } = renderAt(path);
      const heading = screen.getByRole("heading", { level: 1 }).textContent;
      unmount();
      return heading;
    });

    renderAt(investigationPath("ba6f9f4e-0000-4000-8000-000000000001"));

    // Exactly one, and it is not the not-found screen — which is what would
    // render if this pattern had no `<Route>` of its own.
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).not.toBe(NOT_FOUND_HEADING);
    // The new corpus entry: distinct from all five declared paths', the bare
    // `/investigations` included — a parent and its parameterised child are two
    // screens, and this is the only mechanism that would notice if they stopped
    // being.
    expect(declared).not.toContain(headings[0]?.textContent);
  });

  // `NotFound` is a **route**, not a fallback, so it only renders when the host
  // served `index.html` for an address that matched nothing. On a plain static
  // host a deep link is a 404 before React exists at all — measured in Task
  // 1.5.5, and it is Story 1.11's to configure. This asserts the router's half
  // and cannot assert the host's; do not read a pass here as deep-linking
  // working in production.
  it("renders the not-found route for an address that matches nothing", () => {
    renderAt("/nonsense");

    expect(
      screen.getByRole("heading", { level: 1, name: NOT_FOUND_HEADING }),
    ).toBeDefined();
  });

  it("offers a way back from the not-found route", () => {
    renderAt("/nonsense");

    // Scoped to `<main>`: the chrome's own "Market Overview" nav link is on
    // the page too, so an unscoped query finds two. That the recovery link is
    // inside the failed screen rather than only in the header is the part
    // worth asserting — Task 1.6.5 found a subpath deployment where every
    // chrome link pointed off the deployment, including this one, leaving no
    // screen a user could recover from.
    const main = screen.getByRole("main");
    const back = within(main).getByRole("link", { name: /Market Overview/u });
    expect(back.getAttribute("href")).toBe(PATHS.overview);
  });

  // The chrome renders on every route including the not-found state, which is
  // why route splitting could not move it off the first paint (Task 1.5.5).
  it("renders the chrome on every route, the not-found one included", () => {
    for (const path of [...Object.values(PATHS), "/nonsense"]) {
      const { unmount } = renderAt(path);
      expect(screen.getByRole("banner")).toBeDefined();
      expect(screen.getByRole("navigation", { name: "Primary" })).toBeDefined();
      unmount();
    }
  });
});

// Task 1.12.5's half of the story, and the half the criterion words as "the
// rest of the interface remains usable". The visible part is that the status is
// in the chrome on every route; the part that will silently stop being true is
// that a backend nobody can reach is a **value in state** rather than an
// exception — so nothing here should ever produce a fallback.
//
// **The landmark it is scoped to changed on 2026-09-16** and the assertion did
// not: these two facts moved from the header's status strip to `AppFooter`, so
// the scope is `contentinfo` rather than `banner`. That is the whole of the
// edit, and it is worth noticing that it *is* the whole of it — what this
// describe block is about is that the status is in the **chrome**, on every
// route, outside `<Routes>`, and which end of the chrome was never the point.
describe("the backend status in the chrome", () => {
  it("renders the placeholder on every route while the first check is outstanding", () => {
    for (const path of [...Object.values(PATHS), "/nonsense"]) {
      const { unmount } = renderAt(path);

      const bar = screen.getByRole("contentinfo");
      expect(within(bar).getByText("Backend service")).toBeDefined();

      // **Two** placeholders since Task 2.6.7, not one: the market feed is read
      // from the backend too, so both cells say `checking` until their
      // respective requests settle. Asserted as a count rather than by
      // `getByText`, which throws on more than one match — the trap Story 1.9
      // records, arriving because a second indicator started reporting.
      expect(within(bar).getAllByText("checking")).toHaveLength(2);

      unmount();
    }
  });

  // The not-found route is worth its own assertion rather than only its turn in
  // the loop above: it is a page that is itself an error state, and a status
  // indicator has to read correctly on it. `NotFound` is a real route, so the
  // chrome around it is the same chrome.
  it("reports an unreachable backend on the not-found route without a fallback", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );

    renderAt("/nonsense");

    // The state, not an error: `getHealth()` never throws, so there is no
    // rejection for `ErrorBoundary` to catch and no `try`/`catch` in the loop.
    expect(await screen.findByText("unreachable")).toBeDefined();
    expect(screen.getByText("No response from the service.")).toBeDefined();
    expect(screen.getByText("No successful check yet.")).toBeDefined();

    // Nothing collapsed. The not-found route still renders, the chrome still
    // renders, and neither boundary's fallback is on the page.
    expect(
      screen.getByRole("heading", { level: 1, name: NOT_FOUND_HEADING }),
    ).toBeDefined();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeDefined();
    expect(screen.queryByText("The header could not be displayed")).toBeNull();
    expect(
      screen.queryByText("The status bar could not be displayed"),
    ).toBeNull();
    expect(screen.queryByText("This page could not be displayed")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  // Navigation with the backend down. The links are the recovery path §36
  // leaves the user, so they have to work while the indicator is reporting a
  // failure — this is the criterion exercised rather than reasoned about.
  it("keeps every route usable while the backend is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );

    for (const path of Object.values(PATHS)) {
      const { unmount } = renderAt(path);

      expect(await screen.findByText("unreachable")).toBeDefined();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(
        screen.queryByRole("heading", { level: 1, name: NOT_FOUND_HEADING }),
      ).toBeNull();

      unmount();
    }
  });
});
