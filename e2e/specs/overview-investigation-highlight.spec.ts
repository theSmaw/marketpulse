import { expect, test, type Page } from "@playwright/test";

import { expectNothingFailedToRender } from "../support/app.js";
import { backendOrigin } from "../support/pair.js";

// **The headline journey — press `Investigate` on one page, see another page
// change** (Task 7.4.2), and it is the first time in this product that
// sentence has been true.
//
// ## Why a gated machine can run this at all
//
// Most of Epic 7 is unreachable on CI: the store has 516 securities and zero
// bars and there is no provider, so five of the pipeline's seven steps refuse
// for ever (the two breadth counts answer an honest zero rather than refusing). This one is not, by Story 7.4's own AC 3: the orchestrator asks
// for the command **regardless of the peer-comparison step's own outcome**,
// deriving it from the subject's curated sector rather than from anything
// measured — so a `highlightNodes` command is produced on a zero-bar store
// exactly as it is on the deployment. The topology itself is likewise a
// function of the universe REQUEST alone, which succeeds everywhere
// (`overview-market-topology.spec.ts`' own account).
//
// What a gated machine still cannot see is the **ink**: every equity draws
// `unscored` on CI, so the complement de-emphasis there is one faint hollow
// outline against another, and whether it reads as *receded* rather than as
// *broken* is `pnpm probe`'s and a person's. This spec asserts the thing a
// browser can: that the command crossed two routes and the region says so.
//
// ## And it asserts the wire carries no coordinate
//
// ADR 0048 Decision 3's server/browser coordinate agreement is what makes
// `highlight_graph_nodes` answerable with symbols alone, and the failure mode
// it forbids is the quiet one — a highlight landing beside the right node
// because two processes' ring radii disagreed by a release. The shared
// serialiser's own test proves the projection drops a coordinate attached to
// a command; this proves the real SSE frames a real run emits carry none.

const EXPLORER = "/securities/NVDA";

/** The peer-comparison step, by the sentence its own tool owns. */
const COMPARE_STEP = "Compare against sector benchmark";

/** The pipeline's own seven steps — `INVESTIGATION_STEP_COUNT`, which this
 * package cannot import. Named here rather than spelled at the one assertion
 * that reads it, because a literal is what a grep for the constant misses
 * (Task 8.6.1). */
const STEP_COUNT = 7;

/**
 * **Run an investigation on `/securities/NVDA` and arrive on `/` with its
 * highlight in force** — the journey the first test asserts, as a helper the
 * clearing tests start from (Task 7.4.3).
 */
async function highlightOnTheOverview(page: Page): Promise<string> {
  await page.goto(EXPLORER);

  const region = page.getByRole("region", { name: "Abnormal-move indicators" });
  await expect(region).toBeVisible();
  // **The run's own id, captured off the real `POST` response** (Task 7.5.2)
  // — the only way a browser-level spec can address the investigation it just
  // started: nothing on either screen draws the id, deliberately.
  const posted = page.waitForResponse(
    (response) =>
      response.url().endsWith("/investigations") &&
      response.request().method() === "POST",
  );
  await region.locator("[data-investigation-control]").click();
  const { id } = (await (await posted).json()) as { id: string };

  // **Wait for the step the command is sequenced BEHIND, completed.**
  // `scripted-agent-provider.ts` appends the command after that step's own
  // `STEP_COMPLETED`, so a reader must not meet the consequence before the
  // step has finished — and the seven rows are painted client-optimistically
  // in the same frame as the press, so the row's own presence proves nothing
  // at all. A duration is what distinguishes *queued* from *complete*
  // (`security-investigate.spec.ts`' own account), and waiting on it is what
  // keeps this spec from racing a pipeline that happens to be slower than
  // Story 7.2's measured p50 of 32 ms on some runner.
  const compare = region.locator("[data-step]", {
    has: page.getByText(COMPARE_STEP, { exact: true }),
  });
  await expect(compare).toHaveCount(1, { timeout: 10_000 });
  await expect(compare.getByText(/^\d+ ms$/u)).toHaveCount(1, {
    timeout: 10_000,
  });

  await page.getByRole("link", { name: "Market Overview" }).click();
  await expect(page).toHaveURL(/\/$/u);
  await expect(highlightNote(page)).toBeVisible();

  return id;
}

/** The drawn note, in the state where it says a highlight is in force. */
function highlightNote(page: Page) {
  return page
    .getByRole("region", { name: "Market topology" })
    .locator('[data-topology-highlight="active"]');
}

/** The graph's own text equivalent, by its one stable opening. */
function structuralSentence(page: Page) {
  return page
    .getByRole("region", { name: "Market topology" })
    .getByText(/A graph of every security we track/u);
}

/**
 * **A point on the canvas that hit-tests to a node, and one that does not** —
 * found by sweeping rather than guessed (`overview-market-topology-hover.
 * spec.ts`' own technique, in its smallest form: move the pointer and ask the
 * readout plate what it found).
 *
 * **Guessed coordinates were the first draft and they were wrong**, which is
 * this repository's own *look at the page* rule arriving on a spec: the centre
 * of the canvas box is not the hub's own screen position (`fitView` fits the
 * elliptical layout to the box, and the two centres do not coincide), so a
 * click there hit nothing and cleared the highlight — reading as a defect in
 * the feature rather than in the assertion. The one thing a drawn canvas
 * cannot tell a spec is where it drew, so both points are discovered.
 */
async function canvasPoints(page: Page): Promise<{
  readonly node: { readonly x: number; readonly y: number };
  readonly clear: { readonly x: number; readonly y: number };
}> {
  const found = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const readout = document.querySelector('[data-readout="ticker"]');
    if (canvas === null || readout === null) return null;

    const box = canvas.getBoundingClientRect();
    let node: { x: number; y: number } | null = null;
    let clear: { x: number; y: number } | null = null;

    for (let y = 4; y < box.height; y += 5) {
      for (let x = 4; x < box.width; x += 5) {
        if (node !== null && clear !== null) break;
        if (document.elementFromPoint(box.left + x, box.top + y) !== canvas)
          continue;

        canvas.dispatchEvent(
          new PointerEvent("pointermove", {
            clientX: box.left + x,
            clientY: box.top + y,
            bubbles: true,
          }),
        );

        const at = { x: box.left + x, y: box.top + y };
        if (readout.textContent === "") clear ??= at;
        else node ??= at;
      }
    }

    canvas.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    return node === null || clear === null ? null : { node, clear };
  });

  if (found === null) {
    throw new Error(
      "the sweep found no pair of points — one on a node, one clear of every node",
    );
  }

  return found;
}

test("Investigate on a security page lights the graph up on the landing page", async ({
  page,
}) => {
  // **The journey itself is `highlightOnTheOverview`** (Task 7.4.3), which
  // the two clearing tests below start from — one copy of *press Investigate,
  // wait for the step the command is sequenced behind, navigate*, so the
  // three cannot drift apart about what *a highlight is in force* means.
  await highlightOnTheOverview(page);

  const topology = page.getByRole("region", { name: "Market topology" });
  await expect(topology).toBeVisible();

  // **The note, which is the one rendering of this fact a browser can read.**
  // The ink is the other one and no gated machine can check it.
  const note = topology.locator('[data-topology-highlight="active"]');
  await expect(note).toBeVisible();
  await expect(note).toHaveText(/^Highlighting NVDA and \d+ related securit/u);
  // The relation this run can always answer on any store, because it is
  // curated rather than measured. `return_correlation` needs a nightly pass
  // CI has never run, so it is deliberately not asserted.
  await expect(note).toContainText("sector peers");

  // And the same fact, in the canvas's own text equivalent — one builder, two
  // renderings, which is what could silently become two sentences.
  await expect(
    topology.getByText(/A graph of every security we track/u),
  ).toContainText("Highlighting NVDA and the");

  await expectNothingFailedToRender(page);
});

// **The way back out — Task 7.4.3, Story 7.4's AC 8.**
//
// This is the only level that can prove any of it. The gestures live in
// `renderer-canvas.ts`, which jsdom cannot mount (no 2d context), and the
// *holder* lives in `App.tsx`, two routes away from the region that draws the
// consequence — so "the reader's press reached the thing that holds the
// command" is a claim about a real browser or about nothing.
test("Escape clears the highlight, and the holder stops holding it", async ({
  page,
}) => {
  await highlightOnTheOverview(page);

  const canvas = page
    .getByRole("region", { name: "Market topology" })
    .locator("canvas");

  // **`press` rather than a click**, deliberately: a click on empty canvas is
  // the OTHER gesture under test, so using one here would prove nothing about
  // the key. Playwright focuses the element first, which is the state Story
  // 6.4's own keyboard spec reaches by `Tab`.
  await canvas.press("Escape");

  await expect(highlightNote(page)).toHaveCount(0);
  await expect(structuralSentence(page)).not.toContainText("Highlighting");

  // **And now the half that is about the HOLDER rather than the canvas.**
  // Leaving `/` and coming back re-mounts `MarketOverview`, whose effect
  // re-applies whatever `App` is holding — so a holder that still held the
  // withdrawn command would put the highlight back here, under a reader who
  // dismissed it. That is the defect this task's own prompt named, and this
  // is the only assertion in the repository that can see it.
  await page.getByRole("link", { name: "Security Explorer" }).click();
  await expect(page).toHaveURL(/\/securities$/u);
  await page.getByRole("link", { name: "Market Overview" }).click();
  await expect(page).toHaveURL(/\/$/u);

  await expect(
    page.getByRole("region", { name: "Market topology" }),
  ).toBeVisible();
  await expect(highlightNote(page)).toHaveCount(0);
  await expect(structuralSentence(page)).not.toContainText("Highlighting");

  await expectNothingFailedToRender(page);
});

test("a click on empty canvas clears it, and a click on a node does not", async ({
  page,
}) => {
  await highlightOnTheOverview(page);

  const { node, clear } = await canvasPoints(page);

  // **A node first, and the highlight survives it** — selecting one of the
  // peers must not be the gesture that destroys the picture it was read from.
  await page.mouse.move(node.x, node.y);
  await page.mouse.down();
  await page.mouse.up();
  // The plate's anchor proves the click landed on a node at all, rather than
  // the highlight surviving a press that hit nothing.
  await expect(
    page.getByRole("region", { name: "Market topology" }).getByRole("link"),
  ).toHaveCount(1);
  await expect(highlightNote(page)).toBeVisible();

  // Then empty canvas, which is the mouse reader's own way out.
  await page.mouse.move(clear.x, clear.y);
  await page.mouse.down();
  await page.mouse.up();

  await expect(highlightNote(page)).toHaveCount(0);
  await expect(structuralSentence(page)).not.toContainText("Highlighting");

  await expectNothingFailedToRender(page);
});

// **The keyboard's own way out — Task 7.4.4**, the affordance `Escape` and a
// click on empty canvas both leave owed: neither is reachable to a reader who
// arrived at the note by `Tab` and has never been told a key clears anything.
//
// This is the only level that can prove two of the three things about it: that
// the control is a real tab stop rather than an inert one, and that pressing it
// does not drop the reader on `<body>`.
test("the note's own Clear control is a tab stop, and returns the reader to the canvas", async ({
  page,
}) => {
  await highlightOnTheOverview(page);

  const topology = page.getByRole("region", { name: "Market topology" });
  const clear = topology.getByRole("button", { name: "Clear" });

  // **A real, present control exactly when the state exists.** The paragraph
  // carries `hidden` while nothing is highlighted, so this locator finds
  // nothing at all before a command — never a `disabled` control, which is
  // the defect this product shipped once and rebuilt `TextField` around.
  await expect(clear).toBeVisible();
  await expect(clear).toBeEnabled();

  await clear.focus();
  await expect(clear).toBeFocused();
  await clear.press("Enter");

  await expect(highlightNote(page)).toHaveCount(0);
  await expect(structuralSentence(page)).not.toContainText("Highlighting");

  // **Focus, which is the half nothing below a browser can see.** The press
  // removes the element holding it, and `Region`'s own dropped-focus backstop
  // does not fire for a removal driven by this component's imperative write
  // (Task 6.4.4 measured exactly that one element over). Where `Escape`
  // already leaves a reader is the canvas, and so does this.
  await expect(topology.locator("canvas")).toBeFocused();

  // And the holder stopped holding it, which is the same assertion the
  // `Escape` test makes and for the same reason: one clearing path, two
  // callers.
  await page.getByRole("link", { name: "Security Explorer" }).click();
  await expect(page).toHaveURL(/\/securities$/u);
  await page.getByRole("link", { name: "Market Overview" }).click();
  await expect(page).toHaveURL(/\/$/u);
  await expect(highlightNote(page)).toHaveCount(0);

  await expectNothingFailedToRender(page);
});

// **The filter's own third clause — Task 7.4.4, Done-when 1–3.**
//
// Runnable on a gated machine for this spec's own stated reason: the command is
// produced on a zero-bar store and the topology is a function of the universe
// request alone. What a gated machine still cannot see is that the ink actually
// stayed put — `pnpm probe` and a person own that.
test("a filter that hides the whole highlighted set says so, and Show all is the way back", async ({
  page,
}) => {
  await highlightOnTheOverview(page);

  const topology = page.getByRole("region", { name: "Market topology" });

  // `NVDA` is Technology; `?sector=energy` draws no equity the command named.
  // The `Sector` control's own destination, reached as a reader reaches it.
  await topology.getByRole("button", { name: /^Sector/u }).click();
  await topology.getByRole("link", { name: "Energy", exact: true }).click();
  await expect(page).toHaveURL(/[?&]sector=energy/u);

  const filterNote = topology.locator("[data-topology-filter-line]");
  await expect(filterNote).toContainText("Energy");
  await expect(filterNote).toContainText("nothing is set back");

  // The spoken twin, from the same builder — what could silently become two
  // sentences, which this region has lost three times.
  await expect(structuralSentence(page)).toContainText(
    "None of the highlighted securities are inside this filter",
  );
  // **And the de-emphasis claim is withheld with it**, because there is no
  // de-emphasis drawn for it to describe.
  await expect(structuralSentence(page)).not.toContainText(
    "Every other equity is set back.",
  );

  // **The pronoun never arrives before its antecedent** (Story 7.4's Phase 3,
  // fix 2) — the clause above says *the **highlighted** securities*, so the
  // clause naming what is highlighted has to precede it. Read as two indices
  // into the one real sentence rather than as an expected string, which is the
  // same shape `MarketTopology.test.tsx` asserts one level down.
  const spoken = (await structuralSentence(page).textContent()) ?? "";
  expect(spoken.indexOf("Highlighting NVDA")).toBeGreaterThanOrEqual(0);
  expect(spoken.indexOf("Highlighting NVDA")).toBeLessThan(
    spoken.indexOf("None of the highlighted securities"),
  );

  // And the two drawn notes stack in that same order, which is the DOM's.
  const notes = topology.locator(
    "[data-topology-highlight], [data-topology-filter]",
  );
  expect(
    await notes.evaluateAll((nodes) =>
      nodes.map(
        (node) => node.getAttribute("data-topology-highlight") ?? "filter",
      ),
    ),
  ).toStrictEqual(["active", "filter"]);

  // The highlight itself is untouched — the filter never clears a command, and
  // the note still names what was pointed at.
  await expect(highlightNote(page)).toBeVisible();

  // **`Show all`, one press, both cuts** — the existing control, never a
  // second one added for this feature.
  await topology.getByRole("link", { name: "Show all" }).click();
  await expect(page).not.toHaveURL(/[?&]sector=/u);
  await expect(structuralSentence(page)).not.toContainText(
    "None of the highlighted securities",
  );
  await expect(structuralSentence(page)).toContainText(
    "Every other equity is set back.",
  );

  await expectNothingFailedToRender(page);
});

test("no coordinate crosses the wire in either direction", async ({ page }) => {
  // **The real backend, driven directly rather than through the page**, which
  // is what makes this deterministic: the SSE route terminates its HTTP
  // response after the terminal event (`routes/investigations.ts`' own
  // `raw.end()`), so one request returns the whole run's frames as a body
  // this spec can read. Sniffing the browser's own stream was the first
  // draft and it races the navigation that aborts it.
  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol: "NVDA" },
  });
  expect(started.ok()).toBe(true);
  const { id } = (await started.json()) as { id: string };

  const stream = await page.request.get(
    `${backendOrigin}/investigations/${id}/events?from=0`,
  );
  expect(stream.ok()).toBe(true);
  const body = await stream.text();

  // The command was emitted at all — which is AC 3's *regardless of the
  // step's own outcome* holding on a store with zero bars.
  expect(body).toContain("highlightNodes");

  // **The clause a re-implementer cannot avoid**: a coordinate reaching this
  // wire would be a field named for a position, and the two this layout
  // speaks in are `x` and `y`. `symbols`, `relations` and `subject` are the
  // whole of a `highlightNodes` payload, and `toWireWorkspaceCommand` is a
  // field map rather than a spread precisely so a fourth field cannot ride
  // along unnoticed.
  expect(body).not.toMatch(/"x"\s*:/u);
  expect(body).not.toMatch(/"y"\s*:/u);
  expect(body).toContain('"subject"');
});

// **AC 6 across a CANCELLATION — Task 7.5.2.**
//
// `workspace-highlight.ts`' own rule reads `isTerminalEventType` rather than a
// list of names, so `INVESTIGATION_CANCELLED` joining `TERMINAL_EVENT_TYPES`
// makes a stopped run's highlight survive with no change there at all. That is
// a claim, and this story's own task file is explicit that it should be
// asserted rather than trusted — so it is asserted at three levels, and here is
// the one that is about a real browser, a real backend and two routes:
// `workspace-highlight.test.ts` holds the rule over every terminal name,
// `use-investigation.test.ts` holds it over the real hook with a cancellation
// as the stream's last word, and this holds the picture.
//
// **What this test deliberately does NOT claim**: that the cancel request
// arrived in time to stop a step. It cannot — Story 7.2 measured the six-step
// pipeline at p50 32.0 ms, and the navigation this journey performs happens
// after the fourth step's own duration has painted, so the run has finished by
// the time the request is sent. That is the ordinary case rather than a
// failure, and it is the case the route's own 200 no-op path exists for. What
// is proved here is the half a browser can see: a stop request never disturbs a
// highlight already in force, and the holder two routes away still holds it.
test("a stop request leaves a highlight already in force exactly where it is", async ({
  page,
}) => {
  const id = await highlightOnTheOverview(page);

  const cancelled = await page.request.post(
    `${backendOrigin}/investigations/${id}/cancel`,
  );
  // 202 while running, 200 once settled — never a 409, because a `Stop` press
  // racing the run's own completion is the ordinary outcome.
  expect([200, 202]).toContain(cancelled.status());
  expect(["running", "completed", "cancelled"]).toContain(
    ((await cancelled.json()) as { status: string }).status,
  );

  await expect(highlightNote(page)).toBeVisible();
  await expect(highlightNote(page)).toHaveText(
    /^Highlighting NVDA and \d+ related securit/u,
  );
  await expect(structuralSentence(page)).toContainText("Highlighting NVDA");

  // **And the holder still holds it**, which is the assertion the `Escape`
  // test above makes for the opposite direction: leaving `/` and coming back
  // re-applies whatever `App` is holding, so a highlight the cancel had
  // quietly withdrawn would fail to come back here.
  await page.getByRole("link", { name: "Security Explorer" }).click();
  await expect(page).toHaveURL(/\/securities$/u);
  await page.getByRole("link", { name: "Market Overview" }).click();
  await expect(page).toHaveURL(/\/$/u);
  await expect(highlightNote(page)).toBeVisible();

  await expectNothingFailedToRender(page);
});

test("the cancel route is reachable, idempotent, 404s an unknown id, and the stream still terminates", async ({
  page,
}) => {
  // **The real backend, driven directly rather than through the page** — the
  // same technique the coordinate test above uses and for the same reason: the
  // SSE route ends its HTTP response after the terminal event, so one request
  // returns the whole run's frames as a body this spec can read. Through the
  // page there is no way to press `Stop` inside a 32 ms window.
  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol: "AMD" },
  });
  expect(started.ok()).toBe(true);
  const { id } = (await started.json()) as { id: string };

  const first = await page.request.post(
    `${backendOrigin}/investigations/${id}/cancel`,
  );
  expect([200, 202]).toContain(first.status());

  // Two presses, one effect — and the second is answered rather than refused.
  const second = await page.request.post(
    `${backendOrigin}/investigations/${id}/cancel`,
  );
  expect([200, 202]).toContain(second.status());

  const unknown = await page.request.post(
    `${backendOrigin}/investigations/00000000-0000-4000-8000-000000000000/cancel`,
  );
  expect(unknown.status()).toBe(404);

  // **The stream TERMINATED**, which is the one property that cannot be read
  // from the store and the whole structural reason `INVESTIGATION_CANCELLED`
  // is a member of `TERMINAL_EVENT_TYPES`: this request returning at all
  // proves the response was ended rather than left open.
  const stream = await page.request.get(
    `${backendOrigin}/investigations/${id}/events?from=0`,
  );
  expect(stream.ok()).toBe(true);
  const body = await stream.text();

  const terminals = [
    ...body.matchAll(
      /^event: (INVESTIGATION_COMPLETED|INVESTIGATION_CANCELLED|INVESTIGATION_FAILED)$/gmu,
    ),
  ].map((match) => match[1]);
  // **Exactly one**, whichever it is: a run that emitted two terminal events
  // would be one whose own loop both finished and stopped.
  expect(terminals).toHaveLength(1);
  // Never the failure arm — nothing in this pipeline's own machinery threw.
  expect(terminals[0]).not.toBe("INVESTIGATION_FAILED");

  // And a second `POST /investigations` for the same symbol starts a FRESH run
  // rather than handing back the one just stopped, which is the idempotency
  // clause's own cancel-requested exception.
  const again = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol: "AMD" },
  });
  expect(again.ok()).toBe(true);
  expect(((await again.json()) as { id: string }).id).not.toBe(id);
});

// **AC 6 on the surface the run itself draws, and the ordinary path's own
// regression guard — Task 7.5.3.**
//
// The test above holds AC 6 for the GRAPH, two routes from the press. This
// holds it for the checklist: a real stop request must leave the rows, their
// claims and their confidence marks exactly as they were, and must not put a
// run-level sentence or a `not run` word on a run that had already finished.
//
// **What this deliberately does NOT claim, and cannot.** That the cancel
// arrived in time to stop a step — Task 7.5.2 measured `POST /investigations`
// at 24.9 ms against a cancel answered at 28.3 ms, with all six steps already
// started, 5 of 5 times (six, at the time — the pipeline has run seven since
// Task 8.6.1, and the measurement above is left exactly as it was taken).
// And that a step FAILED: no tool in this pipeline
// throws on any store this product has (CI's has zero bars and no provider, so
// every tool refuses, which is an outcome rather than a throw). So the
// partly-failed and stopped pictures are unreachable from a browser, and this
// task's own `pnpm probe` sweep is the evidence for them — recorded in the
// task's record rather than implied by a green run here.
test("a settled run draws no outcome sentence, and a stop request changes nothing already drawn", async ({
  page,
}) => {
  await page.goto(EXPLORER);

  const region = page.getByRole("region", { name: "Abnormal-move indicators" });
  await expect(region).toBeVisible();

  const posted = page.waitForResponse(
    (response) =>
      response.url().endsWith("/investigations") &&
      response.request().method() === "POST",
  );
  await region.locator("[data-investigation-control]").click();
  const { id } = (await (await posted).json()) as { id: string };

  // Settled: the control has cycled back to `Investigate`, which only happens
  // once a terminal event has actually been seen.
  await expect(region.locator("[data-investigation-control]")).toHaveAttribute(
    "data-investigation-control",
    "investigate",
    { timeout: 10_000 },
  );

  const rowsBefore = await region
    .locator("[data-step]")
    .evaluateAll((rows) =>
      rows.map(
        (row) => `${row.getAttribute("data-step") ?? "?"}|${row.textContent}`,
      ),
    );
  // **The constant, not a literal** (Task 8.6.1) — this was the second
  // hard-coded `6` in this file that a grep for `STEP_COUNT` missed, and the
  // one a scoped run would never have reached.
  expect(rowsBefore).toHaveLength(STEP_COUNT);
  // Every tool answers on this store — refusals are outcomes, not throws — so
  // the run completed with nothing failed, which is the one shape that draws
  // no sentence at all.
  expect(rowsBefore.every((row) => row.startsWith("completed|"))).toBe(true);
  await expect(region.locator('[data-investigation="outcome"]')).toHaveCount(0);
  await expect(region.getByText(/not\srun/u)).toHaveCount(0);

  // **The stop request, against a run that has already finished** — the 200
  // no-op path, which is the ordinary outcome of a press at this pipeline's
  // own speed.
  const cancelled = await page.request.post(
    `${backendOrigin}/investigations/${id}/cancel`,
  );
  expect([200, 202]).toContain(cancelled.status());

  // Nothing already drawn disappeared, was marked invalid, or grew a sentence
  // about a stop that stopped nothing.
  // **`STEP_COUNT`, not a literal** (Task 8.6.1) — this assertion was a
  // hard-coded `6` that a grep for the constant missed entirely when the
  // pipeline grew a seventh tool, which is the exact defect
  // `the-checklist-seeds-one-row-per-tool` guards one process over.
  await expect(region.locator("[data-step]")).toHaveCount(STEP_COUNT);
  expect(
    await region
      .locator("[data-step]")
      .evaluateAll((rows) =>
        rows.map(
          (row) => `${row.getAttribute("data-step") ?? "?"}|${row.textContent}`,
        ),
      ),
  ).toStrictEqual(rowsBefore);
  await expect(region.locator('[data-investigation="outcome"]')).toHaveCount(0);

  await expectNothingFailedToRender(page);
});
