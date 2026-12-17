import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

// **Task 8.3.3's greyscale photograph — AC 4, and it is a PHOTOGRAPH rather
// than an assertion.**
//
// Story 8.3 dissolved Story 7.3's AC 5b collision by putting the band and the
// confidence mark at two different levels of the page: the band once, as a
// word, in the workspace's own subject header, and a `ConfidenceMark` on every
// finding row. `the-confidence-mark-spends-no-fill-and-no-colour` and
// `confidence-and-band-never-share-a-component` hold the two components'
// shapes apart **in isolation**, mechanically. Neither says the pair reads as
// two facts to a person looking at one screen, which is the whole of AC 4 —
// and `CLAUDE.md`'s own standing lesson (*four greyscale simulations once
// passed against a chart that was wrong*) is why a reading of two stylesheets
// does not substitute for one.
//
// So this spec **produces** the picture and asserts only the two conditions
// that make the picture worth looking at: both facts present, and no part of
// the amber ramp painted anywhere under `main`. The verdict is in the task
// record, written by somebody who opened the four `.capture/` files.
//
// ## It skips rather than fails without a band
//
// `/investigations/:id` reads its band off the gateway's own `return` frame,
// which is fed by the live socket and has **no store-backed fill** (Story
// 5.2's Gate 1 decision 3). So on CI — zero bars, no provider — and on every
// machine out of session, there is no band to photograph and the honest answer
// is `No factor could be scored`. `hasProvider` is the same outside-the-frame
// grounding `security-abnormal-move.spec.ts` uses, for the same reason: with
// no provider any drawn band would be fabricated by construction.

const backendOrigin = process.env.E2E_BACKEND_ORIGIN ?? "http://127.0.0.1:3000";

const CAPTURE = ".capture/investigation-band-greyscale";

/** `BAND_LABEL` in `InvestigationRun.tsx`. */
const BAND_LABEL = "Anomaly";

/** The bands that are a real, ranked answer — `normal` included. */
const BANDS = ["normal", "elevated", "high", "extreme"] as const;

const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 900 },
  { width: 768, height: 800 },
  { width: 390, height: 780 },
] as const;

const RAMP_TOKENS = [
  "--anomaly-elevated",
  "--anomaly-high",
  "--anomaly-extreme",
] as const;

async function hasProvider(page: Page): Promise<boolean> {
  const response = await page.request.get(`${backendOrigin}/market-data`);
  const body = (await response.json()) as { feed: string | null };
  return body.feed !== null;
}

async function startRun(page: Page, symbol: string): Promise<string> {
  const started = await page.request.post(`${backendOrigin}/investigations`, {
    data: { symbol },
  });
  expect(started.ok()).toBe(true);
  const { id } = (await started.json()) as { id: string };
  return id;
}

/** The word actually drawn, told from the hidden reservation twins the same
 * way `investigation-band-word.spec.ts` tells them: the twins are
 * `aria-hidden` and the drawn one is not. */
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

// **The greyscale tag is removed by its own handle, and that is a repair
// rather than a style** (found by this spec's own first run, Task 8.3.3).
//
// The idiom already in this suite — `security-amber-conjunction.spec.ts`,
// `overview-degraded-grid.spec.ts` — removes the injected tag by scanning
// every `<style>` in the document for the text `grayscale(1)`. Under
// `pnpm e2e`, which drives the **Vite dev server**, CSS Modules and the global
// stylesheets are injected as `<style>` tags **with their comments intact**,
// and both `styles/tokens.css` (line 313) and `styles/market.css` (line 157)
// contain the literal `grayscale(1)` inside a comment. So the scan deletes the
// design tokens and the market palette along with its own tag.
//
// It is invisible in the first capture of a page and fatal in every one after
// it. Measured here before the repair: at 1440 the ramp read
// `rgb(240,221,164) / rgb(226,181,68) / rgb(192,138,18)` with **0** amber
// elements under `main`; at 1024, 768 and 390 — the same page, three captures
// later — it read a single `rgba(0, 0, 0, 0)`, because `var(--anomaly-high)`
// no longer resolved to anything, and **118** elements then "matched" the
// ramp by being transparent. Three of the four photographs would have been
// taken against a page with no tokens at all.
//
// The ramp-length assertion in the loop is what makes that unrepeatable:
// three resolved colours is a claim that the stylesheet is still there.

/**
 * The ramp as the browser PAINTS it, and how many elements under `main` paint
 * any step of it — one read, because the first is what proves the second is
 * asking a real question.
 */
async function amberElements(page: Page): Promise<{
  readonly ramp: readonly string[];
  readonly total: number;
}> {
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

      return {
        ramp: [...ramp],
        total: [...document.querySelectorAll("main *")].filter((element) => {
          const style = getComputedStyle(element);
          return (
            ramp.has(style.backgroundColor) ||
            ramp.has(style.color) ||
            ramp.has(style.borderTopColor)
          );
        }).length,
      };
    },
    [...RAMP_TOKENS],
  );
}

test("the band word and a confidence mark, photographed together in greyscale", async ({
  page,
}) => {
  test.skip(
    !(await hasProvider(page)),
    "no market-data provider, so no factor can be ranked and a drawn band would be fabricated",
  );

  const symbol = process.env.E2E_BAND_SUBJECT ?? "NVDA";
  const id = await startRun(page, symbol);
  await page.goto(`/investigations/${id}`);

  await expect(page.getByText(BAND_LABEL, { exact: true })).toBeVisible({
    timeout: 15_000,
  });

  let band = "";
  await expect(async () => {
    band = await drawnBand(page);
    expect(BANDS as readonly string[]).toContain(band);
  }).toPass({ timeout: 30_000 });

  // At least one finding row carries a real confidence mark.
  const marks = page.getByText(/^(SUPPORTED|POSSIBLE|UNKNOWN|CONFIRMED)$/);
  await expect(marks.first()).toBeVisible({ timeout: 15_000 });

  console.log(
    `band=${band} marks=${String(await marks.count())} symbol=${symbol}`,
  );

  for (const viewport of WIDTHS) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });

    // Both facts are in the same frame at this width before the shutter.
    await expect(page.getByText(BAND_LABEL, { exact: true })).toBeInViewport();
    await expect(marks.first()).toBeInViewport();

    // The ramp resolves to three real colours at every width, which is also
    // the proof that the page still has its design tokens — see the note
    // above the function.
    const amber = await amberElements(page);
    console.log(`amber@${String(viewport.width)}=${JSON.stringify(amber)}`);
    expect(amber.ramp).toHaveLength(3);
    expect(amber.total).toBe(0);

    await page.screenshot({ path: `${CAPTURE}/${String(viewport.width)}.png` });

    const grey = await page.addStyleTag({
      content: `html { filter: grayscale(1) !important }`,
    });
    await page.screenshot({
      path: `${CAPTURE}/${String(viewport.width)}-grey.png`,
    });
    // **Removed by its own handle, never by a text scan** — see the note
    // above `amberElements`.
    await grey.evaluate((tag: HTMLStyleElement) => {
      tag.remove();
    });
  }
});
