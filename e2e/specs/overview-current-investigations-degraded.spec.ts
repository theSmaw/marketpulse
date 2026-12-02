import { mkdir, writeFile } from "node:fs/promises";

import { REQUEST_ID_HEADER, apiError } from "@marketpulse/shared";
import { expect, test } from "@playwright/test";
import type { Locator, Page, Route } from "@playwright/test";

import { expectNothingFailedToRender } from "../support/app.js";
import { INVESTIGATIONS_LIST_ROUTE_PATTERN } from "../support/pair.js";

// **`Current investigations`' own degraded set, produced and compared** (Task
// 7.6.2).
//
// ## Why this is a sibling file rather than more rows of the landing grid
//
// `overview-degraded-grid.spec.ts` compares seventeen states × four widths ×
// nine surfaces and **keys every one of them on an aggregate** — its own
// declared rule is *a content class is ONE AGGREGATE*. This region reads no
// aggregate at all: it is a function of `GET /investigations` and of its own
// self-terminating poll, so every state below would be a row that holds that
// file's whole key constant and changes one surface it does not currently
// read.
//
// That grid already met this shape once and answered it the same way. Story
// 6.8 gave `Market topology` — the only other region on `/` that fetches its
// own data — a sibling file (`overview-market-topology-degraded.spec.ts`)
// rather than a third axis, and the landing grid carries four rows (18–21) plus
// a separate `aggregateOnlyIds` assertion saying that region is constant across
// the first axis. **This file is that precedent followed, and the landing grid
// gains an `ENUMERATED_AND_NOT_PRODUCED` entry pointing here** rather than a
// seventh surface whose every row would be noise.
//
// So this reuses that file's **machinery** and not its file: every row carries
// a **plant per channel**, because a production whose producer went quiet reads
// exactly like a state drawn correctly; and the collapse is asserted as
// **declared collision classes in both directions**, so an accidental collapse
// goes red *and* a documented exception that has stopped holding goes red too.
//
// ## What is produced and what is furnished
//
// **Produced** is the transition: the real route, the shipped predicate
// (`isInvestigationListResponse`, including its order check), the shipped
// collapse onto three states, the renderer, and — in the failure rows — the
// page's own `Try again`. **Furnished** is the body, and here that is not a
// shortcut but the only honest option: the real list is whatever investigations
// this process happens to hold, which in a full suite run is whatever
// `security-investigate.spec.ts` and `overview-investigation-highlight.spec.ts`
// did a moment earlier. A row keyed on that is a row that means something
// different on every machine.
//
// The one state that needs **no** furnishing is the real backend answering
// normally, and it is deliberately not a row here: it is
// `overview-investigations-live.spec.ts`', end to end from a real `POST`.
//
// ## One surface, and the treatment beside it
//
// The key is this region's own text, because that is the whole of what it says
// — it draws no figure, no instant, no age and no connection word. Beside it,
// every row reads the **treatment** from the computed style, which is Task
// 4.7.11's routed finding arriving at the region that caused it to be retired:
// this region was `/`'s last `reserved` hatch until Task 7.6.1 filled it, and
// what the degraded-topology spec can no longer assert as a *pair* is asserted
// here in absolute terms on both halves of the comparison.

const OVERVIEW = "/";

const WIDTHS = [1440, 1024, 768, 390] as const;

/**
 * Whether to photograph as well as read.
 *
 * `overview-market-topology-degraded.spec.ts`' arrangement and its reason: the
 * strings are the record and can be asserted, the pictures are the
 * illustration and cannot. `7 × 4 × 2 = 56`.
 *
 * ```
 * INVESTIGATIONS_DEGRADED_PHOTOS=1 pnpm e2e overview-current-investigations-degraded.spec.ts
 * ```
 */
const PHOTOGRAPH = process.env.INVESTIGATIONS_DEGRADED_PHOTOS === "1";

const CAPTURE = ".capture/overview-current-investigations-degraded";

const REQUEST_ID = "0199c0de-1234-7000-8000-0123456789ab";

// ---------------------------------------------------------------------------
// The bodies
// ---------------------------------------------------------------------------

/** One row of `GET /investigations`' own wire shape. */
const wireRow = (
  id: string,
  symbol: string,
  status: string,
  createdAt: string,
) => ({
  id,
  subjectSymbols: [symbol],
  status,
  createdAt,
});

/**
 * **Five rows, one of each producible status, in the selection's own order** —
 * running first, then by creation time descending.
 *
 * The order matters to the harness rather than only to the reader:
 * `isInvestigationListResponse` runs `isCurrentInvestigationOrder` over the
 * body and refuses it **whole** if the rows are not in it, so a hand-ordered
 * fixture one keystroke out would produce the *refused* picture under a name
 * claiming a drawn list — this suite's standing hazard, in the direction
 * `overview-degraded-grid.spec.ts` met the expensive way with a ticker
 * tie-break.
 */
const FIVE = [
  wireRow("inv-1", "NVDA", "running", "2026-12-02T14:40:00.000Z"),
  wireRow("inv-2", "AVGO", "completed", "2026-12-02T14:38:00.000Z"),
  wireRow("inv-3", "CRM", "failed", "2026-12-02T14:31:00.000Z"),
  wireRow("inv-4", "GOOGL", "cancelled", "2026-12-02T14:20:00.000Z"),
  wireRow("inv-5", "AMD", "completed", "2026-12-02T14:02:00.000Z"),
];

const listBody = (
  investigations: readonly unknown[],
  total = investigations.length,
): string => JSON.stringify({ investigations, total });

/** A 200 whose body is not this contract — a static host, or a pinned bundle. */
const NOT_THIS_CONTRACT = JSON.stringify({ hello: "world" });

// ---------------------------------------------------------------------------
// Reading the region
// ---------------------------------------------------------------------------

const region = (page: Page): Locator =>
  page.getByRole("region", { name: "Current investigations" });

const collapse = (text: string): string | null => {
  const written = text.replace(/\s+/gu, " ").trim();
  return written === "" ? null : written;
};

/**
 * **The region's own text, and its drawn treatment beside it.**
 *
 * The treatment is read from the **computed style** rather than from a class
 * name, because `Panel`'s `reserved` state is three declarations (a hatched
 * `repeating-linear-gradient`, a dashed border, no shadow) and the question
 * Task 4.7.11 routed is whether a reader can tell *this region is degraded*
 * from *nobody has built this region* — which is a question about drawn ink.
 */
async function readRegion(
  page: Page,
): Promise<{ text: string | null; treatment: string }> {
  const section = region(page);
  const text = collapse(await section.innerText());
  const treatment = await section.evaluate((element) => {
    const style = globalThis.getComputedStyle(element);
    return `${style.borderTopStyle} ${
      style.backgroundImage.includes("repeating-linear-gradient")
        ? "hatched"
        : "plain"
    }`;
  });
  return { text, treatment };
}

/**
 * **A settled read is two reads 300 ms apart agreeing** — the landing grid's
 * own rule, needed here for its own reason: `/` re-renders 13.6–32.2 times a
 * minute under the real feed, so a state read once may differ only in which
 * render was caught.
 */
async function settledRead(page: Page): Promise<{
  text: string | null;
  treatment: string;
  settled: boolean;
}> {
  let previous = await readRegion(page);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await page.waitForTimeout(300);
    const again = await readRegion(page);
    if (again.text === previous.text && again.treatment === previous.treatment)
      return { ...again, settled: true };
    previous = again;
  }
  return { ...previous, settled: false };
}

async function open(page: Page): Promise<void> {
  await page.goto(OVERVIEW, { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("region", { name: "Market proxies" }),
  ).toBeVisible();
}

/**
 * Answer every `GET` of the list with one body, and count the answers.
 *
 * **The method check is load-bearing**, not defensive:
 * `INVESTIGATIONS_LIST_ROUTE_PATTERN`'s own docblock says why — a `POST` to
 * start a run crosses the same path, and this suite performs those.
 */
async function serveList(
  page: Page,
  answer: (route: Route) => Promise<void>,
): Promise<() => number> {
  let served = 0;
  await page.route(INVESTIGATIONS_LIST_ROUTE_PATTERN, async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    served += 1;
    await answer(route);
  });
  return () => served;
}

const serving =
  (body: string) =>
  async (page: Page): Promise<Produced> => {
    const served = await serveList(page, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body,
      });
    });
    await open(page);
    // **Channel: the body was served.** A pattern that silently matched
    // nothing would let the real backend answer and the row would read as this
    // state being produced.
    await expect.poll(served, { timeout: 10_000 }).toBeGreaterThan(0);
    return { plant: { "list answers": served() } };
  };

// ---------------------------------------------------------------------------
// The collision classes, declared rather than counted
// ---------------------------------------------------------------------------

const COLLISION_CLASSES: Record<string, string> = {
  "nothing-settled-and-nothing-held-are-one-sentence":
    "A request still outstanding past the 2,000 ms floor and a list that " +
    "arrived holding nothing read IDENTICALLY — both are five held rows and " +
    "`No investigations yet.` — and that is the component's own recorded " +
    "decision rather than a gap. From the reader's side there is nothing to " +
    "show either way, and this is the one state where the region genuinely " +
    "cannot tell them apart: it has no answer to read. The two differ in the " +
    "DOM (the reservation's rows are `aria-hidden` behind their own hidden " +
    "box) and the text is the whole of what this key can see, which is why " +
    "the class is declared here rather than the sentence being invented " +
    "apart. Inventing one would be a region claiming to know which of two " +
    "things it does not know.",
};

/**
 * **Enumerated and deliberately not produced, with the reason** — this
 * region's own states that no byte this harness can send reaches.
 */
const ENUMERATED_AND_NOT_PRODUCED = [
  {
    state: "the region nobody has built",
    why:
      "`Current investigations` WAS this state until Task 7.6.1, and it was " +
      "the last one on `/` — `Panel`'s `reserved` hatch is now unreachable " +
      "anywhere in the shipped product, which is why " +
      "`overview-market-topology-degraded.spec.ts` retired its own positive " +
      "control on the same day. No byte this harness can send puts a region " +
      "back into a state the bundle no longer has. What survives is the half " +
      "that is still assertable from one side: every row below reads `solid " +
      "plain`, in every state including the three failures, so this region " +
      "never wears the picture this screen used for one nobody had built. " +
      "`docs/GAPS.md` owns the retired half, keyed on the next region " +
      "deferred here.",
  },
  {
    state: "a region whose content THREW",
    why:
      "Not a state of any body — the landing grid's own entry, unchanged. " +
      "`isInvestigationListResponse` refuses a malformed list at the " +
      "decoder (a row with two subjects, a status outside the vocabulary, an " +
      "order that is not the selection's), so the renderer is never handed " +
      "something that throws; that refusal is row 06 here. The thrown state " +
      "is owned at the component level by `Region.test.tsx`' walk over the " +
      "content slot's three states and by `Region.stories.tsx`' " +
      "FailedWithAClaimInItsHead.",
  },
  {
    state: "`awaiting_user`, as a state of this PROCESS",
    why:
      "The fifth status has no producer anywhere in this epic — Story 7.1's " +
      "stated boundary, since nothing in a deterministic pipeline asks a " +
      "reader a mid-run question — so a row here furnishing it would be " +
      "this harness manufacturing a state the server cannot reach, which is " +
      "its own standing hazard. Row 02 carries the four statuses a real run " +
      "can hold; the fifth is reviewed in the workshop, in " +
      "`CurrentInvestigations.stories.tsx`' AwaitingInput, where it is " +
      "labelled as unreachable.",
  },
  {
    state: "the poll running, or stopping",
    why:
      "Not a fact about any one picture, so it is not in this key at all: " +
      "both ends of it are the SAME drawn row a few seconds apart. It is " +
      "`overview-investigations-live.spec.ts`', which counts the requests the " +
      "page makes and watches one row's own word move from `Running` to " +
      "`Completed` with no navigation — AC 8's one buildable direction.",
  },
  {
    state: "this region's HEIGHT, in any state",
    why:
      "Not in the key and not catchable here. This file is text, and *one " +
      "height in every state at every width* is `pnpm probe`'s claim and Task " +
      "7.6.3's — the landing grid's own entry for `Unusual activity` records " +
      "the same limitation after a whole re-area of that screen passed 4 of 4 " +
      "with no expectation changed. The failure state is the one most likely " +
      "to break it, because it is the only state whose content is a sentence " +
      "rather than rows.",
  },
] as const;

// ---------------------------------------------------------------------------
// The states
// ---------------------------------------------------------------------------

interface Produced {
  readonly plant: Record<string, number>;
  readonly note?: string;
  /** Handed back where a row holds a request open — see row 07. */
  readonly release?: () => void;
}

interface State {
  readonly id: string;
  readonly kind: "produced" | "furnished-body";
  readonly collisionClass?: string;
  readonly drive: (page: Page) => Promise<Produced>;
}

const STATES: readonly State[] = [
  {
    // **The process holds none** — every fresh deployment, CI permanently, and
    // every session before a reader's first press. Not an absence: the region
    // draws its held rows and says so.
    id: "01-the-process-holds-none",
    kind: "furnished-body",
    collisionClass: "nothing-settled-and-nothing-held-are-one-sentence",
    drive: serving(listBody([])),
  },
  {
    // Five rows, one of each status a real run can hold.
    id: "02-five-runs-four-statuses",
    kind: "furnished-body",
    drive: serving(listBody(FIVE)),
  },
  {
    // **The selection cut something**, so the footer states its own
    // denominator — a capped list looks exactly as complete as an uncapped one.
    id: "03-the-list-was-cut",
    kind: "furnished-body",
    drive: serving(listBody(FIVE, 9)),
  },
  {
    // **Nothing answered at the service's address.** The region owns the whole
    // box: a sentence, a `Try again` because retrying is worth offering, and
    // no correlation id, because nothing arrived to carry one.
    id: "04-nothing-answered",
    kind: "produced",
    drive: async (page) => {
      const served = await serveList(page, async (route) => {
        await route.abort("connectionrefused");
      });
      await open(page);
      await expect(region(page)).toContainText(
        "Nothing answered at the service’s address",
      );
      // **Channel: the refusals, counted at the route.** A request never made
      // and one refused leave the same sentence.
      await expect.poll(served, { timeout: 10_000 }).toBeGreaterThan(0);
      return { plant: { "list refused": served() } };
    },
  },
  {
    // **The service answered and could not reach the list** — retryable, with
    // an id a reader can quote.
    id: "05-the-service-answered-badly",
    kind: "produced",
    drive: async (page) => {
      const served = await serveList(page, async (route) => {
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          headers: {
            [REQUEST_ID_HEADER]: REQUEST_ID,
            "access-control-expose-headers": REQUEST_ID_HEADER,
          },
          body: JSON.stringify(
            apiError(
              "SERVICE_UNAVAILABLE",
              "Market data is temporarily unavailable. Try again shortly.",
              REQUEST_ID,
            ),
          ),
        });
      });
      await open(page);
      await expect(region(page)).toContainText(
        "could not reach the list of investigations",
      );
      await expect.poll(served, { timeout: 10_000 }).toBeGreaterThan(0);
      return {
        plant: { "503s served": served() },
        note: "the only row that quotes a correlation id",
      };
    },
  },
  {
    // **A 200 that is not this contract** — a static host answering
    // `index.html`, or a bundle meeting a gateway whose rows the predicate
    // refuses. Produced in the strong sense: the refusal is the shipped one,
    // and it is the only row that proves the predicate runs at all.
    id: "06-not-this-service",
    kind: "furnished-body",
    drive: async (page) => {
      const served = await serveList(page, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: NOT_THIS_CONTRACT,
        });
      });
      await open(page);
      await expect(region(page)).toContainText("it was not this service");
      await expect.poll(served, { timeout: 10_000 }).toBeGreaterThan(0);
      // **And no control**, which is this product's own way of saying *trying
      // again will not help* — asserted here rather than only in the key,
      // because the key would read the same if the button were present with
      // its text collapsed away.
      expect(await region(page).getByRole("button").count()).toBe(0);
      return {
        plant: { "200s served": served() },
        note: "a 200 carrying index.html, which this repository has measured twice",
      };
    },
  },
  {
    // **Nothing has settled yet**, past the 2,000 ms floor: the request is
    // held open rather than answered, which is the one state on this axis no
    // fulfilled body can produce. The hold is released by the runner after the
    // read, which is why `Produced.release` exists.
    id: "07-nothing-has-settled",
    kind: "produced",
    collisionClass: "nothing-settled-and-nothing-held-are-one-sentence",
    drive: async (page) => {
      let release: (() => void) | undefined;
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      const served = await serveList(page, async (route) => {
        await released;
        await route.abort("connectionrefused");
      });
      await open(page);
      await expect.poll(served, { timeout: 10_000 }).toBeGreaterThan(0);
      // **The 2,000 ms floor, elapsed on purpose.** Inside it the region says
      // nothing at all; this row is the state a reader actually meets, which
      // is the sentence arriving as a sibling of the hidden geometry.
      await expect(region(page)).toContainText("No investigations yet.", {
        timeout: 10_000,
      });
      return {
        plant: { "requests held": served() },
        note: "held open, so this is the reservation after its floor rather than a settled answer",
        release: () => release?.(),
      };
    },
  },
];

// ---------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------

interface Row {
  readonly state: State;
  readonly text: string | null;
  readonly treatment: string;
  readonly produced: Produced;
  readonly settled: boolean;
}

function renderGrid(width: number, rows: readonly Row[]): string {
  const lines = [
    `# Current investigations' degraded set at ${String(width)}`,
    "",
  ];

  for (const row of rows) {
    lines.push(
      `## ${row.state.id}  [${row.state.kind}]${row.settled ? "" : " (UNSETTLED)"}`,
    );
    if (row.produced.note !== undefined)
      lines.push(`    note: ${row.produced.note}`);
    lines.push(
      `    plant    : ${Object.entries(row.produced.plant)
        .map(([channel, count]) => `${channel}=${String(count)}`)
        .join(", ")}`,
      `    class    : ${row.state.collisionClass ?? "—"}`,
      `    treatment: ${row.treatment}`,
      `    text     : ${row.text ?? "(nothing drawn)"}`,
      "",
    );
  }

  lines.push("## Enumerated and deliberately not produced");
  for (const item of ENUMERATED_AND_NOT_PRODUCED) {
    lines.push(`  - ${item.state}: ${item.why}`);
  }

  lines.push("", "## The declared collision classes");
  for (const [name, sentence] of Object.entries(COLLISION_CLASSES)) {
    lines.push(`  - ${name}: ${sentence}`);
  }

  return lines.join("\n");
}

for (const width of WIDTHS) {
  test.describe(`Current investigations' degraded set at ${String(width)}`, () => {
    test.use({ viewport: { width, height: width === 390 ? 780 : 900 } });

    test("seven states, the declared collision, and the deferred hatch it never borrows", async ({
      context,
    }) => {
      test.slow();
      const rows: Row[] = [];

      for (const state of STATES) {
        // **Every state gets its own page**, from the `context` fixture rather
        // than the `page` one — the landing grid's own rule: a `page.route`
        // one state installs would otherwise answer the next.
        const page = await context.newPage();
        let produced: Produced | undefined;
        try {
          produced = await state.drive(page);
          const { text, treatment, settled } = await settledRead(page);

          // **No state here is a crash**, which is the claim every degraded
          // picture is only worth anything under.
          await expectNothingFailedToRender(page);

          expect(
            settled,
            `${state.id} never settled at ${String(width)}: eight reads ` +
              `300 ms apart disagreed, so every collision assertion over it ` +
              `would be a coin toss`,
          ).toBe(true);

          expect(
            text,
            `${state.id} drew NOTHING in this region at ${String(width)} — ` +
              "the one reading this grid may never contain: a region that " +
              "says nothing is the state ADR 0029's fourth rule forbids " +
              "outright",
          ).not.toBeNull();

          // **The deferred hatch, per row** (Task 4.7.11's hand-off, arriving
          // at the region that was this screen's last `reserved` one): it owns
          // its own box in every state it has, including the three failures,
          // and never wears `Panel`'s reserved treatment.
          expect(
            treatment,
            `${state.id} draws Panel's RESERVED treatment at ` +
              `${String(width)} — a degraded region wearing the picture this ` +
              "screen used for one nobody had built",
          ).toBe("solid plain");

          rows.push({ state, text, treatment, produced, settled });

          if (PHOTOGRAPH) {
            await mkdir(CAPTURE, { recursive: true });
            const name = `${state.id}-${String(width)}`;
            await region(page).screenshot({ path: `${CAPTURE}/${name}.png` });
            await page.addStyleTag({
              content: `html { filter: grayscale(1) !important }`,
            });
            await region(page).screenshot({
              path: `${CAPTURE}/${name}-grey.png`,
            });
          }
        } finally {
          // **Released here rather than inside the row that holds it**, which
          // is the landing grid's own arrangement for the same shape: a
          // request held open past its own reading has to be let go before the
          // page goes, and the row cannot do it without releasing before the
          // read it exists to take.
          produced?.release?.();
          await page.close();
        }
      }

      console.log(renderGrid(width, rows));

      if (PHOTOGRAPH) {
        await mkdir(CAPTURE, { recursive: true });
        await writeFile(
          `${CAPTURE}/readings-${String(width)}.json`,
          `${JSON.stringify(
            rows.map((row) => ({
              id: row.state.id,
              kind: row.state.kind,
              width,
              collisionClass: row.state.collisionClass ?? null,
              text: row.text,
              treatment: row.treatment,
              plant: row.produced.plant,
              settled: row.settled,
            })),
            null,
            1,
          )}\n`,
          "utf8",
        );
      }

      for (const row of rows) {
        if (row.state.collisionClass === undefined) continue;
        expect(
          Object.keys(COLLISION_CLASSES),
          `${row.state.id} declares a class nothing justifies`,
        ).toContain(row.state.collisionClass);
      }

      // **The partition by drawn string equals the partition by declared
      // class**, pairwise, so a failure names the two rows and the direction.
      // Both directions are live: an accidental collapse is a grid that has
      // stopped distinguishing something, and a declared exception that no
      // longer holds is the half a count can never see.
      for (let a = 0; a < rows.length; a += 1) {
        for (let b = a + 1; b < rows.length; b += 1) {
          const one = rows[a];
          const two = rows[b];
          if (one === undefined || two === undefined) continue;

          const collide = one.text === two.text;
          const declared =
            one.state.collisionClass !== undefined &&
            one.state.collisionClass === two.state.collisionClass;

          expect(
            collide,
            declared
              ? `${one.state.id} and ${two.state.id} share the class ` +
                  `${one.state.collisionClass ?? ""} and no longer read ` +
                  `identically at ${String(width)} — the documented ` +
                  `exception has stopped holding`
              : `${one.state.id} and ${two.state.id} read IDENTICALLY at ` +
                  `${String(width)} and declare no shared class — an ` +
                  `accidental collapse`,
          ).toBe(declared);
        }
      }
    });

    /**
     * **The repair is real, and it is this region's own** — the half the grid
     * above cannot see, because a `Try again` that did nothing at all reads
     * identically in a string.
     *
     * The subject is in the accessible name, which is Task 2.14.7's finding
     * and is load-bearing on this screen specifically: a wholly unreachable
     * backend puts this control and `Market topology`'s on `/` together, and
     * two controls reading *Try again, button* are two different questions a
     * reader cannot tell apart.
     */
    test("Try again asks again, and the region recovers with no reload", async ({
      page,
    }) => {
      let down = true;
      const served = await serveList(page, async (route) => {
        if (down) {
          await route.abort("connectionrefused");
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: listBody(FIVE),
        });
      });

      await open(page);
      await expect(region(page)).toContainText(
        "Nothing answered at the service’s address",
      );
      const refused = served();
      expect(refused).toBeGreaterThan(0);

      const control = region(page).getByRole("button", {
        name: /^Try again/u,
      });
      await expect(control).toHaveAccessibleName(
        /Try again — current investigations/u,
      );
      // Never `disabled`: a disabled control loses focus in every browser, and
      // it is also unreachable to anything `aria-describedby` hangs off it.
      await expect(control).toBeEnabled();

      down = false;
      await control.click();

      await expect(
        page.getByRole("list", { name: "Current investigations" }),
      ).toContainText("NVDA");
      // **Channel: a second request really left the page.** A region that
      // recovered because something else re-mounted it reads the same.
      expect(served()).toBeGreaterThan(refused);
      // And no navigation: the press asked again, it did not reload.
      expect(page.url().endsWith("/")).toBe(true);

      await expectNothingFailedToRender(page);
    });
  });
}
