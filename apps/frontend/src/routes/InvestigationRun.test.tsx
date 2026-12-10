import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { REQUEST_ID_HEADER } from "@marketpulse/shared";

import { stubFetch } from "../fixtures/stub-fetch.js";
import {
  CONNECTION_LOST_SENTENCE,
  INVESTIGATION_STEP_COUNT,
  investigationAttachmentSentence,
} from "../investigations/index.js";
import { InvestigationRun } from "./InvestigationRun.js";
import { investigationPath, ROUTE_PATTERNS, securityPath } from "./paths.js";

// `/investigations/:id` — the two states Task 8.1.1 builds, plus the third
// (*the stream opened*) that proves the 404's sentence is not reachable from a
// held id.
//
// **Rendered through a real `<Routes>` rather than `renderWithContext`.** That
// helper puts a `MemoryRouter` around the element and nothing else, so
// `useParams` would resolve to `{}` and every test here would be about the
// empty-id case. The route pattern is read from `ROUTE_PATTERNS` and the
// address from `investigationPath`, so a test cannot pass against a pattern the
// application does not declare.

afterEach(() => {
  vi.unstubAllGlobals();
});

const HELD_ID = "ba6f9f4e-0000-4000-8000-000000000001";

function renderAt(id: string) {
  return render(
    <MemoryRouter initialEntries={[investigationPath(id)]}>
      <Routes>
        <Route
          path={ROUTE_PATTERNS.investigation}
          element={<InvestigationRun />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

/** A real SSE frame, so the generator's own line framing runs rather than
 * being bypassed — the stream opening is the fact under test, and a body that
 * is not SSE would prove the `!response.ok` branch twice instead. */
function sseResponse(): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          'id: 1\nevent: INVESTIGATION_STARTED\ndata: {"type":"INVESTIGATION_STARTED","seq":1,"investigationId":"inv-1","investigation":{"id":"inv-1","title":"Investigate NVDA","subjectSymbols":["NVDA"]}}\n\n',
        ),
      );
      controller.close();
    },
  });

  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });
}

function notFoundResponse(requestId: string): Response {
  return new Response(
    JSON.stringify({
      code: "NOT_FOUND",
      message: "No investigation with this id.",
      requestId,
    }),
    {
      status: 404,
      headers: {
        "content-type": "application/json",
        [REQUEST_ID_HEADER]: requestId,
      },
    },
  );
}

describe("InvestigationRun", () => {
  it("asks for this id's own event log, replayed from the beginning", async () => {
    const stub = stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    await waitFor(() => {
      expect(stub.calls).toHaveLength(1);
    });
    // The id reaches the transport as the address spelled it, and the replay is
    // from zero — a workspace attaching to a finished run must receive every
    // event, which is the whole mechanism Story 8.1 rests on.
    expect(stub.calls[0]?.url).toContain(`/investigations/${HELD_ID}/events`);
    expect(stub.calls[0]?.url).toContain("from=0");
  });

  // --- The state this task exists for (Story 8.1's AC 4) ---

  it("names the fact plainly for an id this service does not hold", async () => {
    stubFetch(() => Promise.resolve(notFoundResponse("req-not-held")));

    renderAt("made-up-id");

    const sentence = await screen.findByText(
      investigationAttachmentSentence("not-held"),
    );
    expect(sentence).toBeDefined();
  });

  it("carries the correlation id the response actually sent", async () => {
    stubFetch(() => Promise.resolve(notFoundResponse("req-not-held")));

    renderAt("made-up-id");

    expect(await screen.findByText("req-not-held")).toBeDefined();
  });

  it("offers no retry control for an id this service does not hold", async () => {
    stubFetch(() => Promise.resolve(notFoundResponse("req-not-held")));

    renderAt("made-up-id");

    await screen.findByText(investigationAttachmentSentence("not-held"));
    // **The absence is the assertion.** A 404 from a 200-entry, process-
    // lifetime store will never become a 200, so a control here would be a
    // button that cannot help — and the sentence's own last clause is what
    // tells a reader that, which is why both are asserted rather than one.
    expect(screen.queryByRole("button")).toBeNull();
  });

  // --- And the state it must never be confused with (Done when 3) ---

  it("draws a different, retry-offering sentence for a 5xx", async () => {
    stubFetch(() => Promise.resolve(new Response("", { status: 503 })));

    renderAt(HELD_ID);

    const sentence = await screen.findByText(
      investigationAttachmentSentence("service"),
    );
    expect(sentence).toBeDefined();
    // A 503 must never read as *this run was evicted*.
    expect(
      screen.queryByText(investigationAttachmentSentence("not-held")),
    ).toBeNull();
    expect(screen.getByRole("button", { name: /Try again/u })).toBeDefined();
  });

  it("draws a third sentence, with a retry, when nothing answers at all", async () => {
    stubFetch(() => Promise.reject(new Error("network down")));

    renderAt(HELD_ID);

    expect(
      await screen.findByText(investigationAttachmentSentence("unreachable")),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: /Try again/u })).toBeDefined();
    // Nothing answered, so there was no header to read an id off — and the
    // reference is absent rather than drawn empty or drawn as `null`.
    expect(screen.queryByText(/Reference/u)).toBeNull();
  });

  it("asks again when the reader presses the control", async () => {
    const stub = stubFetch(() =>
      Promise.resolve(new Response("", { status: 503 })),
    );

    renderAt(HELD_ID);

    const button = await screen.findByRole("button", { name: /Try again/u });
    expect(stub.calls).toHaveLength(1);

    button.click();

    await waitFor(() => {
      expect(stub.calls).toHaveLength(2);
    });
  });

  it("keeps the reader's place when they press the control", async () => {
    // **The regression test for a real defect an independent review found.**
    // The press used to bump a subscription key, which derived the attachment
    // back to `attaching` — unmounting the button that held focus, with
    // nothing recovering it, so a keyboard reader was dropped to `<body>`
    // (Story 6.4's class of defect, one surface over) and met a cover under a
    // panel headed `Findings` for the next 160 ms.
    // The first answer fails; the retry never settles, so the whole in-flight
    // window is under test rather than a race with a resolution.
    let first = true;
    const retryStub = stubFetch(() => {
      if (first) {
        first = false;
        return Promise.resolve(new Response("", { status: 503 }));
      }
      return new Promise<Response>(() => undefined);
    });

    renderAt(HELD_ID);

    const button = await screen.findByRole("button", { name: /Try again/u });
    button.focus();
    expect(document.activeElement).toBe(button);

    button.click();

    await waitFor(() => {
      expect(retryStub.calls).toHaveLength(2);
    });

    // The SAME element, still focused — not a replacement that happened to be
    // focusable, which is why identity is asserted rather than only the tag.
    expect(document.activeElement).toBe(button);
    expect(document.body).not.toBe(document.activeElement);

    // And through the cover window: the failure body stays on screen, so the
    // panel keeps its own titleless treatment rather than reading `Findings`
    // over nothing.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(document.activeElement).toBe(button);
    expect(
      screen.getByText(investigationAttachmentSentence("service")),
    ).toBeDefined();
    expect(screen.queryByText("Findings")).toBeNull();
    // The control says the press landed, in its own word rather than by
    // disappearing — `CurrentInvestigationsFailed`'s shape.
    expect(screen.getByRole("button", { name: /Trying again/u })).toBeDefined();
  });

  it("carries its own subject in the control's accessible name", async () => {
    // Task 2.14.7's finding, inherited: a wholly unreachable backend can put
    // two `Try again` controls in one session, and two reading *Try again,
    // button* are two questions a reader cannot tell apart.
    stubFetch(() => Promise.resolve(new Response("", { status: 503 })));

    renderAt(HELD_ID);

    expect(
      await screen.findByRole("button", {
        name: "Try again — this investigation",
      }),
    ).toBeDefined();
  });

  // --- The stream that DID open ---

  it("says nothing about a missing investigation once the stream opens", async () => {
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    // **Task 8.1.2 replaced the deferred field with the real surface**, whose
    // own stated condition — *the first surface that reads this run's own event
    // log rather than only whether this service holds it* — this route now is.
    // The subject anchor is what proves a frame was read rather than only a
    // status: its ticker came off `INVESTIGATION_STARTED`.
    expect(await screen.findByRole("link", { name: "NVDA" })).toBeDefined();
    expect(
      screen.queryByText(investigationAttachmentSentence("not-held")),
    ).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  // --- The six claims, and the subject they are about (Task 8.1.2) ---

  it("links the subject's ticker to its own security page", async () => {
    // Story 8.1's AC 7 and the *names the subject* half of AC 9. Resolved at
    // render from the decoded event — there is no `navigate()` on this route,
    // which `one-home-for-imperative-navigation` holds product-wide.
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    const link = await screen.findByRole("link", { name: "NVDA" });
    expect(link.getAttribute("href")).toBe(securityPath("NVDA"));
  });

  it("draws the checklist's own rows once the stream has named a run", async () => {
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    await screen.findByRole("link", { name: "NVDA" });
    // `InvestigationChecklist`'s own `<ul>`/`<li>`, reused rather than
    // reimplemented, which is what makes AC 3's *the identical six claims* a
    // property of one rendering. This fixture's stream carries only
    // `INVESTIGATION_STARTED` and then closes, so what is drawn is the seeded
    // rows with the **last one replaced** by the dropped-stream row the hook's
    // own `withConnectionLost` produces — that substitution is the checklist's
    // existing shipped behaviour (its `index === steps.length - 1` clause), not
    // an extra row, so the count is unchanged by it.
    expect(screen.getByRole("list")).toBeDefined();
    expect(screen.getAllByRole("listitem")).toHaveLength(
      INVESTIGATION_STEP_COUNT,
    );
    expect(screen.getByText(CONNECTION_LOST_SENTENCE)).toBeDefined();
    // And the panel keeps its own title in this state — only the `failed` state
    // loses it (Task 8.1.1's own probe finding).
    expect(screen.getByText("Findings")).toBeDefined();
  });

  it("draws no subject anchor and no claims while nothing has been read", () => {
    vi.useFakeTimers();
    try {
      stubFetch(() => new Promise<Response>(() => undefined));

      renderAt(HELD_ID);

      act(() => {
        vi.advanceTimersByTime(300);
      });

      // The cover is drawn and nothing else: no ticker, no rows. A page that
      // painted six blank placeholder rows here would be making a claim about
      // the shape of a run it has not read — those rows are a press's own
      // optimistic paint and this page has no press.
      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.queryByRole("list")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  // --- The heading (Task 8.1.1's own rule; Task 8.1.4 owns AC 9's test) ---

  it("renders one h1 that does not rewrite itself when the stream opens", async () => {
    stubFetch(() => Promise.resolve(sseResponse()));

    renderAt(HELD_ID);

    const before = screen.getAllByRole("heading", { level: 1 });
    expect(before).toHaveLength(1);
    const title = before[0]?.textContent;

    await screen.findByRole("link", { name: "NVDA" });

    const after = screen.getAllByRole("heading", { level: 1 });
    expect(after).toHaveLength(1);
    // Stable, general wording: the subject arrives on
    // `INVESTIGATION_STARTED`, which this task deliberately does not read, and
    // a heading that renamed itself would re-announce the one element that
    // answers *what is this page* under a reader who had just arrived.
    expect(after[0]?.textContent).toBe(title);
  });

  // --- The cover, and when it is not there ---

  it("draws nothing at all for the first 160 ms and a cover after it", () => {
    // ADR 0028's own threshold, and the reason it is not zero: an attach
    // resolves well inside this window in the ordinary case (Story 7.1
    // measured a p50 of 52.8 ms press→stream-confirmed), so anything drawn
    // immediately is a flash nobody can read.
    //
    // A `fetch` that never settles, so nothing here depends on a microtask
    // ordering — the only thing moving is the clock.
    vi.useFakeTimers();
    try {
      stubFetch(() => new Promise<Response>(() => undefined));

      const { container } = renderAt(HELD_ID);

      const covers = () =>
        container.querySelectorAll("div[aria-hidden='true']").length;

      expect(covers()).toBe(0);

      act(() => {
        vi.advanceTimersByTime(159);
      });
      expect(covers()).toBe(0);

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(covers()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  // --- No second clock, no second connection word (AC 10) ---

  it("says nothing about the feed in any of its states", async () => {
    for (const respond of [
      () => Promise.resolve(notFoundResponse("req-1")),
      () => Promise.resolve(new Response("", { status: 503 })),
      () => Promise.resolve(sseResponse()),
    ]) {
      const stub = stubFetch(respond);
      const { unmount, container } = renderAt(HELD_ID);
      await waitFor(() => {
        expect(stub.calls).toHaveLength(1);
      });

      // `live`/`stale`/`disconnected` have one home and it is the status bar,
      // which is not on this route's own tree at all. Asserted on the rendered
      // text rather than left to `pnpm invariants`, because the invariant greps
      // for a producer and this is about what reaches a reader.
      const text = container.textContent;
      expect(text).not.toMatch(/\b(?:live|stale|disconnected)\b/iu);

      unmount();
      vi.unstubAllGlobals();
    }
  });
});
