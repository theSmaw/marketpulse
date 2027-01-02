import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { backendOrigin } from "../support/pair.js";

// **`Anomaly history` in greyscale — a PHOTOGRAPH, plus the two assertions that
// make the photograph worth looking at** (Task 8.7.5).
//
// ## What is at stake here and nowhere else in this region
//
// Colour is never the sole encoding of anything in this product, and the price
// palette differs by **1.04:1** in greyscale — so for the direction glyph, hue
// is the entire difference between up and down. Four greyscale simulations
// once passed against a chart that was wrong, which is why this is produced in
// a browser rather than read off two stylesheets.
//
// This region carries the band three times over without spending any hue at
// all: the **word**, the strip column's **height**, and its **position against
// the printed floor rule**. The three assertions below are exactly those three
// channels, each read as the browser resolves it:
//
// 1. the band word is text, so it survives a filter by construction — what is
//    checked is that one is actually drawn;
// 2. the strip's columns resolve to **more than one height**, which is what
//    makes the record a record rather than a row of identical ticks;
// 3. a direction glyph is a **character** (`▲` / `▼`), so the sign is carried
//    by shape, and the spec asserts the character rather than the tint.
//
// And one negative, because it is this region's own standing guard rendered
// rather than grepped: **no element under the region paints any step of the
// amber ramp.** `amber-appears-once-in-the-rail` holds that over the source;
// this holds it over what Chromium actually paints, which is the half a
// stylesheet read cannot see.
//
// ## The greyscale tag is removed by its own HANDLE, never by a text scan
//
// Story 8.3 found that the older idiom in this suite — scanning every `<style>`
// tag for the literal `grayscale(1)` — **deletes the design tokens and the
// market palette on every capture after the first in a sequence**, because both
// `styles/tokens.css` and `styles/market.css` contain that literal inside a
// comment and `pnpm e2e` drives the Vite dev server, which injects stylesheets
// with their comments intact. Three of four photographs would then be taken
// against a page with no tokens at all. The ramp-length assertion in the loop
// is what makes that unrepeatable: three resolved colours is a claim that the
// stylesheet is still there.
//
// ## It skips on a store with no record, and says which store
//
// CI and `marketpulse_bare` hold zero bars and no composite generation, so the
// route answers an empty `sessions` there permanently and there is no column,
// no word and no glyph to photograph. The skip is grounded on the route's own
// answer rather than on a width or a guess, and the verdict on the images is in
// the task record, written by somebody who opened the files.

const EXPLORER = "/securities/NVDA";

const CAPTURE = ".capture/security-anomaly-history-greyscale";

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

const region = (page: Page): Locator =>
  page.getByRole("region", { name: "Anomaly history" });

/** The four shipped band words, lowercase as this region draws them. */
const BAND_WORDS = ["normal", "elevated", "high", "extreme"] as const;

async function scoredSessions(page: Page): Promise<number> {
  const response = await page.request.get(
    `${backendOrigin}/market-data/anomaly-history?symbol=NVDA`,
  );
  if (!response.ok()) return 0;
  const body = (await response.json()) as {
    readonly sessions: readonly { readonly score?: number }[];
  };
  return body.sessions.filter((session) => session.score !== undefined).length;
}

/**
 * The three channels, read from the rendered region, plus the ramp as the
 * browser paints it — **one evaluate, because the ramp reading is what proves
 * the rest is asking a real question.**
 */
async function channels(
  page: Page,
  tokens: readonly string[],
): Promise<{
  readonly ramp: readonly string[];
  readonly amberUnderRegion: number;
  readonly columnHeights: readonly number[];
  readonly glyphs: readonly string[];
  readonly words: readonly string[];
}> {
  return await page.evaluate(
    ({ tokens: ramped, bands }) => {
      const probe = document.createElement("div");
      document.body.append(probe);
      const ramp = new Set(
        ramped.map((token) => {
          probe.style.backgroundColor = `var(${token})`;
          return getComputedStyle(probe).backgroundColor;
        }),
      );
      probe.remove();

      const section = [
        ...document.querySelectorAll("section[aria-labelledby]"),
      ].find((candidate) => {
        const heading = document.getElementById(
          candidate.getAttribute("aria-labelledby") ?? "",
        );
        return (heading?.textContent ?? "").trim() === "Anomaly history";
      });

      const inside =
        section === undefined ? [] : [...section.querySelectorAll("*")];

      return {
        ramp: [...ramp],
        amberUnderRegion: inside.filter((element) => {
          const style = getComputedStyle(element);
          return (
            ramp.has(style.backgroundColor) ||
            ramp.has(style.color) ||
            ramp.has(style.borderTopColor)
          );
        }).length,
        // **The strip's columns.** Every drawn bar carries its own height as an
        // inline percentage — the producer's figure, written by the component
        // — so this reads the drawn length rather than a class name, which is
        // the clause a re-implementer cannot avoid writing.
        columnHeights: inside
          .filter(
            (element) =>
              (element as HTMLElement).style.height.endsWith("%") &&
              element.children.length === 0,
          )
          .map((element) =>
            Math.round(element.getBoundingClientRect().height * 100),
          ),
        glyphs: inside
          .map((element) =>
            element.children.length === 0 ? element.textContent.trim() : "",
          )
          .filter((text) => text === "▲" || text === "▼"),
        words: inside
          .map((element) =>
            element.children.length === 0 ? element.textContent.trim() : "",
          )
          .filter((text) => (bands as readonly string[]).includes(text)),
      };
    },
    { tokens: [...tokens], bands: [...BAND_WORDS] },
  );
}

test("the band word, the column heights and the glyph each survive grayscale(1)", async ({
  page,
}) => {
  test.skip(
    (await scoredSessions(page)) === 0,
    "this store holds no scored session for NVDA, so there is no column, word or glyph to photograph — CI's permanent state",
  );

  await page.goto(EXPLORER);
  await expect(region(page)).toBeVisible();

  // **Gate on the record, not on the region** — and this line is a repair
  // rather than a precaution (2027-01-02).
  //
  // This spec waited on `networkidle` until the whole suite was taken off it,
  // and the region's own visibility assertion did **not** replace it: the held
  // geometry is visible the instant the route renders, before the history
  // request has answered, so the first read came back `columns=0 glyphs=
  // words=` and the test failed on its own `> 1 distinct height`.
  //
  // It failed **loudly**, which is the only reason this is a footnote: the
  // same shape on a weaker assertion would have been a spec that waited on a
  // general-purpose network condition and measured whatever happened to be
  // painted. Waiting for a band word is waiting for the thing being
  // photographed.
  await expect(
    region(page)
      .getByText(new RegExp(`^(?:${BAND_WORDS.join("|")})$`, "u"))
      .first(),
  ).toBeVisible();

  for (const viewport of WIDTHS) {
    await page.setViewportSize(viewport);
    const read = await channels(page, RAMP_TOKENS);
    const at = String(viewport.width);
    console.log(
      `${at}: ramp=${JSON.stringify(read.ramp)} amber=${String(read.amberUnderRegion)} columns=${String(read.columnHeights.length)} distinct=${String(new Set(read.columnHeights).size)} glyphs=${read.glyphs.join("")} words=${read.words.join(",")}`,
    );

    // The page still has its design tokens — see the header.
    expect(read.ramp).toHaveLength(3);

    // **Nothing in this region spends the anomaly ramp.** Gate 1 decision 7,
    // and the defect the next author writes in good faith is tinting a strip
    // column, the floor rule or the score from it.
    expect(read.amberUnderRegion).toBe(0);

    // Channel 1: a band word is drawn as a word.
    expect(read.words.length).toBeGreaterThan(0);

    // Channel 2: the columns differ in length. One height across every column
    // would be a record that says nothing, and it is the failure a tint would
    // hide.
    expect(new Set(read.columnHeights).size).toBeGreaterThan(1);

    // Channel 3: the sign is a shape. The price palette differs by 1.04:1 in
    // greyscale, so without the character a `▼` and a `▲` are one drawing.
    expect(read.glyphs.length).toBeGreaterThan(0);

    // **The REGION rather than the page.** A full-page shot of this route is
    // a 20,719 px column in which the region is 365 px, and the thing being
    // judged — a band word, sixteen distinct column heights, a glyph — is
    // unreadable at that scale. The first run produced eight files totalling
    // 56 MB and none of them answered the question.
    await region(page).screenshot({ path: `${CAPTURE}/${at}.png` });

    const grey = await page.addStyleTag({
      content: `html { filter: grayscale(1) !important }`,
    });

    // Every channel reads identically under the filter, which is the whole
    // claim: a filter changes paint and changes neither text nor geometry.
    const grave = await channels(page, RAMP_TOKENS);
    expect(grave.words).toEqual(read.words);
    expect(grave.glyphs).toEqual(read.glyphs);
    expect(grave.columnHeights).toEqual(read.columnHeights);

    await region(page).screenshot({ path: `${CAPTURE}/${at}-grey.png` });

    // **By its own handle** — see the header.
    await grey.evaluate((tag: HTMLStyleElement) => {
      tag.remove();
    });
  }
});
