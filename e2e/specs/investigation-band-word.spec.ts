import { ANOMALY_BANDS } from "@marketpulse/shared";
import { expect, test, type Page } from "@playwright/test";

import { expectNothingFailedToRender } from "../support/app.js";
import { backendOrigin } from "../support/pair.js";

// **The subject's anomaly band, as a word in the workspace header** (Task
// 8.3.2, Story 8.3's ACs 1–3) — a sibling of `investigation-workspace.spec.ts`
// rather than more tests inside it, for the reason that spec gives for
// `investigation-evidence.spec.ts`: that one is about the route and this one is
// about one slot in its header.
//
// ## Two states, both reachable on every machine, and that is unusual here
//
// Almost every figure in this product is unreachable on a gated runner — CI's
// store has 516 securities, zero bars and no provider, so nothing is ever
// scored there. The band word is the rare surface where that is the *point*
// rather than the limitation: AC 2 is specifically about what the header says
// when there is no score, which is CI's and every fresh store's permanent
// state. Both states this spec asserts are therefore real everywhere:
//
// - **A market proxy** (`index_etf`) — the relative-move factor is
//   `inapplicable` by the shape of the universe rather than by the state of
//   any store, so an unscored proxy draws the landmark sentence on any machine.
// - **An ordinary equity** — nothing to rank against on a zero-bar store, so
//   the plain no-score sentence.
//
// **Neither assertion is unconditional**, and that is deliberate: a deployment
// whose price factor ranks will score either subject and draw a band word
// instead. So each test asserts membership of the admissible set always, and
// pins the exact sentence only where `GET /market-data` says this deployment
// has no provider — `security-abnormal-move.spec.ts`' own technique, which is
// a claim grounded **outside** the frame the page drew.
//
// ## The sentences are typed out here, and the one home is elsewhere
//
// `NO_SCORE` and the landmark reasons live in
// `apps/frontend/src/market/anomaly-score.ts`, which this package cannot
// import — `investigation-workspace.spec.ts` carries the same note about the
// attachment sentences. `ANOMALY_BANDS` IS importable and is imported, so the
// band half of the admissible set is the product's own vocabulary rather than
// four words somebody typed.
//
// ## Symbols
//
// Grepped across the whole suite rather than assumed, the way Task 8.1.4's own
// brief was corrected: **no spec anywhere POSTs an investigation on a landmark
// fund**, so every one of the fifteen is free for a real run. `IWM` and `MCD`
// are not POSTed by any other spec.

/** AC 2 on a landmark: the widest sentence this header can ever draw. */
const PROXY_SUBJECT = "IWM";
/** AC 2 on an ordinary equity: every gated machine's permanent state. */
const EQUITY_SUBJECT = "MCD";

/** The micro label over the word — `BAND_LABEL` in `InvestigationRun.tsx`. */
const BAND_LABEL = "Anomaly";

/** `NO_SCORE`, verbatim. */
const NO_SCORE = "No factor could be scored";
/** `Not scored · ` + `INAPPLICABLE_REASONS["no-sector"]`, verbatim. */
const NO_SECTOR = "Not scored · no sector to compare";
/** `Not scored · ` + `INAPPLICABLE_REASONS["is-benchmark"]`, verbatim. */
const IS_BENCHMARK = "Not scored · it is the benchmark";

/** Everything this slot is allowed to say once it has been told something. */
const ADMISSIBLE: readonly string[] = [
  ...ANOMALY_BANDS,
  NO_SCORE,
  NO_SECTOR,
  IS_BENCHMARK,
];

/** Start a real run and hand back its real id —
 * `investigation-workspace.spec.ts`' own helper, which that spec explains. */
async function startRun(page: Page, symbol: string): Promise<string> {
  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol },
  });
  expect(started.ok()).toBe(true);
  const { id } = (await started.json()) as { id: string };
  expect(id).not.toBe("");
  return id;
}

/** Whether this deployment has a market-data provider at all. With none, no
 * factor can have been ranked and a drawn band would be fabricated. */
async function hasProvider(page: Page): Promise<boolean> {
  const response = await page.request.get(`${backendOrigin}/market-data`);
  const body = (await response.json()) as { feed: string | null };
  return body.feed !== null;
}

/**
 * **The word actually on screen**, told from the hidden reservation twins by
 * the one thing that separates them in the DOM: the twins are `aria-hidden`
 * and the drawn one is not. The route's own component test uses the identical
 * rule, which is what keeps the two levels asserting the same thing.
 */
async function drawnBand(page: Page): Promise<string> {
  return await page.getByText(BAND_LABEL, { exact: true }).evaluate((label) => {
    const spans = [
      ...(label.parentElement?.querySelectorAll(
        "span:not([aria-hidden='true'])",
      ) ?? []),
    ];
    return spans[spans.length - 1]?.textContent.trim() ?? "";
  });
}

/** Wait until the gateway's `return` frame for this route's own focus has
 * landed — the score arrives a round trip after the subject does. */
async function settledBand(page: Page): Promise<string> {
  await expect(page.getByText(BAND_LABEL, { exact: true })).toBeVisible({
    timeout: 10_000,
  });
  let word = "";
  await expect(async () => {
    word = await drawnBand(page);
    expect(word).not.toBe("");
  }).toPass({ timeout: 10_000 });
  return word;
}

/** The three amber steps as the browser PAINTS them. */
const RAMP_TOKENS = [
  "--anomaly-elevated",
  "--anomaly-high",
  "--anomaly-extreme",
] as const;

/**
 * **The ramp resolved to computed colours, not to the token's own text.**
 *
 * `getPropertyValue("--anomaly-high")` hands back whatever the stylesheet
 * wrote — a hex literal, or another `var()` — and `getComputedStyle(el)
 * .backgroundColor` always hands back `rgb(…)`. Comparing the two directly is
 * a scan that can never match anything, which is exactly the shape of a check
 * that passes for ever having stopped looking. So each token is painted onto a
 * throwaway element and read back, which puts both sides of the comparison in
 * the same space by construction.
 */
async function rampColours(page: Page): Promise<readonly string[]> {
  return await page.evaluate(
    (tokens) => {
      const probe = document.createElement("div");
      document.body.append(probe);
      const painted = tokens.map((token) => {
        probe.style.backgroundColor = `var(${token})`;
        return getComputedStyle(probe).backgroundColor;
      });
      probe.remove();
      return painted;
    },
    [...RAMP_TOKENS],
  );
}

/** How many elements under `main` paint any step of the amber ramp. */
async function amberElements(page: Page): Promise<number> {
  return await page.evaluate(
    (tokens) => {
      const probe = document.createElement("div");
      document.body.append(probe);
      const ramp = new Set(
        tokens.map((token) => {
          probe.style.backgroundColor = `var(${token})`;
          return getComputedStyle(probe).backgroundColor;
        }),
      );
      probe.remove();

      return [...document.querySelectorAll("main *")].filter((element) => {
        const style = getComputedStyle(element);
        return (
          ramp.has(style.backgroundColor) ||
          ramp.has(style.color) ||
          ramp.has(style.borderTopColor)
        );
      }).length;
    },
    [...RAMP_TOKENS],
  );
}

/**
 * How many elements under `main` draw a band name inside a BOX — a fill, a
 * border or a reserved width, which is `AnomalyBadge`'s whole geometry and
 * none of the band word's.
 */
async function chipElements(page: Page): Promise<number> {
  return await page.evaluate(
    (bands) =>
      [...document.querySelectorAll("main *")].filter((element) => {
        if (element.children.length > 0) return false;
        const text = element.textContent.trim();
        if (!bands.some((band) => band === text)) return false;
        const style = getComputedStyle(element);
        const filled =
          style.backgroundColor !== "rgba(0, 0, 0, 0)" &&
          style.backgroundColor !== "transparent";
        const bordered = style.borderTopWidth !== "0px";
        const reserved = Number.parseFloat(style.minWidth) > 0;
        return filled || bordered || reserved;
      }).length,
    [...ANOMALY_BANDS],
  );
}

/**
 * **Plant the defect, run the assertion, take the plant away.**
 *
 * The element is a `<span>` appended to `main`, so it is inside every scan's
 * own population — a plant outside it would prove the detector works somewhere
 * the real check never looks. `finally` rather than a trailing `remove()`: a
 * failing control must not leave a painted chip on the page for the assertions
 * after it.
 */
async function withPlant(
  page: Page,
  dress: { readonly text: string; readonly style: string },
  assertions: () => Promise<void>,
): Promise<void> {
  const id = "band-word-plant";
  await page.evaluate(
    ({ id: plantId, text, style }) => {
      const plant = document.createElement("span");
      plant.id = plantId;
      plant.textContent = text;
      plant.setAttribute("style", style);
      document.querySelector("main")?.append(plant);
    },
    { id, ...dress },
  );
  try {
    await assertions();
  } finally {
    await page.evaluate((plantId) => {
      document.querySelector(`#${plantId}`)?.remove();
    }, id);
  }
}

test("a landmark with no score says why, rather than implying a wait", async ({
  page,
}) => {
  await page.goto(`/investigations/${await startRun(page, PROXY_SUBJECT)}`);

  const word = await settledBand(page);
  expect(ADMISSIBLE).toContain(word);

  // **Pinned only where a band is structurally impossible.** A proxy's own
  // relative-move factor is `inapplicable` for every store, but its price
  // factor can rank on a deployment that has heard something — and then the
  // header correctly draws that band instead.
  if (!(await hasProvider(page)))
    expect(
      word,
      "a gateway with no market-data provider has ranked nothing, so an index ETF cannot be scored",
    ).toBe(NO_SECTOR);

  await expectNothingFailedToRender(page);
});

test("an ordinary equity with nothing to rank says so plainly (AC 2)", async ({
  page,
}) => {
  await page.goto(`/investigations/${await startRun(page, EQUITY_SUBJECT)}`);

  const word = await settledBand(page);
  expect(ADMISSIBLE).toContain(word);

  if (!(await hasProvider(page)))
    expect(
      word,
      "a gateway with no market-data provider has ranked nothing, so no factor can have been scored",
    ).toBe(NO_SCORE);

  // **Never a placeholder and never a default band** — AC 2's own second half.
  // `0`, a dash and `normal` are each a statement about the *security*, where
  // this state is a statement about *us*.
  expect(word).not.toBe("normal");
  expect(word).not.toBe("—");
  expect(word).not.toBe("0");

  await expectNothingFailedToRender(page);
});

test("the header's band spends no part of the amber ramp and draws no chip (AC 1)", async ({
  page,
}) => {
  await page.goto(`/investigations/${await startRun(page, PROXY_SUBJECT)}`);
  await settledBand(page);

  // **Asserted against the resolved tokens rather than against a class name.**
  // `market.css` resolves `--anomaly-high`, `--anomaly-extreme`,
  // `--feed-stale`, `--service-degraded` and `--provenance-synthetic` all to
  // one amber, so a hue here would put this header and the chrome's degraded
  // words in one colour on one screen. A class-name assertion would go quietly
  // vacuous the day somebody renames the class; a colour comparison cannot.
  //
  // The three values are the positive control for the scan below: three real
  // colours, not three empty strings quietly matching nothing.
  for (const value of await rampColours(page)) {
    expect(value).not.toBe("");
    expect(value).not.toBe("rgba(0, 0, 0, 0)");
  }

  // **Both detectors below are proved on a PLANT before they are believed**,
  // which is this repository's own rule arriving in a browser spec: *a channel
  // going quiet and a cost going away produce the same output*. A scan that
  // reports zero is indistinguishable from a scan that can no longer see
  // anything — and the chip scan in particular is structurally vacuous on
  // every machine that reaches this page, because nothing here draws a band
  // name at all while nothing is scored. So each arm plants the defect it
  // forbids, confirms the detector finds it, removes it, and only then
  // asserts the real page.
  expect(await amberElements(page)).toBe(0);
  await withPlant(
    page,
    { text: "plant", style: "background-color: var(--anomaly-high)" },
    async () => {
      expect(
        await amberElements(page),
        "the amber scan cannot see a planted element painted with --anomaly-high",
      ).toBe(1);
    },
  );
  expect(await amberElements(page)).toBe(0);

  // **And no chip anywhere on the route** — AC 3's second half at the level a
  // browser can see it. `AnomalyBadge` is a `<span>` whose text is the band
  // name and whose geometry is a `6rem` reserve with a fill or a border; the
  // band word is the same text with none of that. So the check is the
  // *geometry* rather than the markup: nothing drawing a band name may draw a
  // box around it.
  expect(await chipElements(page)).toBe(0);
  await withPlant(
    page,
    {
      text: "extreme",
      style:
        "display: inline-block; min-width: 6rem; background-color: var(--anomaly-extreme)",
    },
    async () => {
      expect(
        await chipElements(page),
        "the chip scan cannot see a planted span with a band name and a fill",
      ).toBe(1);
    },
  );
  expect(await chipElements(page)).toBe(0);

  await expectNothingFailedToRender(page);
});

test("the band word adds no keyboard stop to the header", async ({ page }) => {
  await page.goto(`/investigations/${await startRun(page, PROXY_SUBJECT)}`);
  await settledBand(page);

  // Plain text: no role, no `tabIndex`, no handler. The route's one anchor is
  // the ticker beside it, and `expectEveryRegionIsATabStop` in
  // `investigation-workspace.spec.ts` holds the panel's own stop — what this
  // asserts is that nothing in this slot joined the tab order with it.
  const stops = await page
    .getByText(BAND_LABEL, { exact: true })
    .evaluate((label) => {
      const band = label.parentElement;
      return band === null
        ? -1
        : band.querySelectorAll("a, button, [tabindex], [role]").length;
    });
  expect(stops).toBe(0);

  await expectNothingFailedToRender(page);
});
