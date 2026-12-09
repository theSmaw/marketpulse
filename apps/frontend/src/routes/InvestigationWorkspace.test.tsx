import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithContext } from "../test-render.js";
import { InvestigationWorkspace } from "./InvestigationWorkspace.js";
import { PATHS } from "./paths.js";

// `/investigations` with no id — a stated absence rather than a placeholder
// and rather than a second list (Story 8.1's AC 6, Task 8.1.1).

describe("InvestigationWorkspace", () => {
  it("is no longer a placeholder", () => {
    const { container } = renderWithContext(<InvestigationWorkspace />, {
      at: PATHS.investigations,
    });

    // **The word, anywhere in the route's own DOM.** `Placeholder` renders it
    // as `PageHeader`'s eyebrow, and an eyebrow reading `Placeholder` over a
    // page that now says something real is the one reading it must not have.
    expect(container.textContent).not.toMatch(/placeholder/iu);
  });

  it("names where an investigation starts and links there", () => {
    renderWithContext(<InvestigationWorkspace />, {
      at: PATHS.investigations,
    });

    expect(
      screen.getByText(
        /Every investigation starts from a security’s own page/u,
      ),
    ).toBeDefined();

    // **A real destination, not prose pointing at a control.**
    // `current-investigations.ts`' `NO_INVESTIGATIONS` refuses to say *press
    // Investigate on a security page* precisely because that region has no such
    // control on its screen and no link either; the link is what makes this
    // sentence a different thing from that one.
    const link = screen.getByRole("link", { name: /Security Explorer/u });
    expect(link.getAttribute("href")).toBe(PATHS.securities);
  });

  it("renders no list of investigations", () => {
    renderWithContext(<InvestigationWorkspace />, {
      at: PATHS.investigations,
    });

    // Declined at Story 8.1's Gate 1: `/`'s `Current investigations` region
    // already lists up to five with a stated denominator, and a second list
    // here would be a second home for one fact.
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("offers no retry control", () => {
    renderWithContext(<InvestigationWorkspace />, {
      at: PATHS.investigations,
    });

    // An owned absence is a sentence and a destination. There is nothing in
    // flight here and nothing to ask again for.
    expect(screen.queryByRole("button")).toBeNull();
  });
});
