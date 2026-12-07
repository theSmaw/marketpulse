// **The instrument `PRODUCT_SPEC.md` §28's investigation figure comes out of —
// Task 7.7.4.**
//
//   pnpm build                                   # it drives dist/index.js and builds its own frontend
//   node scripts/investigation-instrument.mjs
//   node scripts/investigation-instrument.mjs --presses 24
//   node scripts/investigation-instrument.mjs --deployed       # the real network, see below
//   node scripts/investigation-instrument.mjs --ceiling 1.4    # recorded in the output
//
// Not a gate, not a spec, not a `pnpm verify` step: it needs a built tree, two
// ports, a browser and — for the figure anybody actually wants — a populated
// store, and `verify` has none of those by design.
//
// ## Why this file exists at all, which is one sentence
//
// **Both of this epic's published §28 figures came out of a throwaway script
// that is now gone** — Story 7.1's `p50 8.6 ms` press→first-paint and Story
// 7.2's `p50 13.5 / 32.0 ms` six-row/five-complete pair — which is exactly the
// cost `CLAUDE.md`'s own rule about throwaway instruments warns of: the
// conclusion survived and the evidence did not, so neither figure can be
// re-taken, compared against, or checked. This one stays.
//
// ## What it measures, and why each milestone is a separate figure
//
// Five paint-anchored milestones from the press of `Investigate` on
// `/securities/NVDA`:
//
//   firstRow         the first checklist row visible                 (§28's "visible feedback")
//   allRowsPainted   all six rows painted                            (the client-optimistic paint)
//   firstComplete    the first step rendered terminal
//   allTerminal      all six rows terminal (completed OR failed)     (the run is over on screen)
//   allCompleted     all six rows rendered `completed`               (the SIX-step figure)
//
// `allTerminal` and `allCompleted` are two figures rather than one on purpose,
// and the difference is the whole of what Story 7.2 could not take: a run where
// `calculate_rolling_correlation` throws reaches `allTerminal` and never reaches
// `allCompleted`, so a single "the run finished" number cannot say whether the
// sixth step answered or died. Story 7.2's published figure is a **five**-step
// floor for exactly that reason (no database was reachable on the machine it was
// taken on); this instrument reports both, so a six-step figure cannot be
// published by accident.
//
// ## Paint-anchored, not frame-cost — and what that means mechanically
//
// One continuous `requestAnimationFrame` loop reads the checklist's own
// `data-step` attributes on every frame. When a milestone first holds, it is
// **not** recorded with that frame's timestamp: a rAF callback runs *before*
// that frame's paint, so the frame that first sees the DOM has not drawn it yet.
// It is recorded with the **next** frame's timestamp, which is after the paint
// that made it visible. Every figure below is therefore an upper bound on when a
// reader could have seen the thing, never a lower one.
//
// `t0` is the browser's own dispatch of the press, taken in a capture-phase
// `click` listener on `document` rather than from a `page.evaluate` immediately
// before `button.click()` — a CDP round trip is milliseconds and these figures
// are tens of milliseconds, so timing the press from Node would have put the
// instrument's own latency inside the number.
//
// ## Four rules it obeys because each is somebody's measured defect
//
// 1. **Every channel is proved by a plant, and one plant proves the negative
//    too.** A milestone recorder that never attached reports a page where
//    nothing was ever painted, which is the same output as a page where
//    everything was. So the plant injects six rows **150 ms late** and turns
//    them terminal 150 ms after that, through a real click on a planted
//    control: the recorder has to recover both delays, and `allCompleted` — a
//    milestone the plant deliberately never reaches — has to come back `null`
//    rather than `0`. Positive and negative in one transcript.
// 2. **A production build, asserted rather than assumed.** `startProductionPair`
//    reads the fingerprint back off the wire, and `prove-instrument.mjs` holds
//    its negative half. A dev server serves unminified modules through an
//    on-demand transform and every figure taken that way is wrong in the
//    comfortable direction.
// 3. **The calibrator runs in its OWN loop**, sampled between arms and never
//    inside one — the 2026-10-14 lesson (a 1.07–1.25 ms calibrator read
//    8.1–8.3 ms inlined into an optimised measurement loop). A **browser**-side
//    calibrator needs no gap-inflation caveat (×1.00 at these gaps, Task
//    4.8.4), which is why this file carries no Node-side timing at all.
// 4. **The store is named in the output, because on this product the store IS
//    the figure.** Five of the six tools refuse permanently against a store with
//    no bars, so a figure taken against `marketpulse_bare` is a figure about
//    six refusals arriving quickly. The local arm therefore drives
//    `marketpulse` — `provider=none`, so no live writer runs and nothing
//    synthetic is written — and the transcript records the per-step outcome of
//    every press beside the quantiles.
//
// ## And the deployed arm, which is a different measurement wearing the same name
//
// `--deployed` drives the real deployed pair over the real network. It is the
// only arm in this repository that has ever pressed `Investigate` against a
// deployed backend, and its figure is **not** comparable with the local one:
// it contains an internet round trip per request and a container's own cold
// state. It POSTs real investigations to a real deployment (which is real
// product data, not synthetic market data) — so it is opt-in, and it is
// reported separately rather than pooled.

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

import { acquireLock, releaseLockOnExit } from "./heavy-job.mjs";
import {
  LOAD_CEILING,
  assertProductionBuild,
  assertVisible,
  distribution,
  readMachineLoad,
  screen,
  startProductionPair,
} from "./overview-instrument.mjs";

const REPO_ROOT = resolve(import.meta.dirname, "..");
const OUT = resolve(REPO_ROOT, ".capture/investigation");
mkdirSync(OUT, { recursive: true });

const say = (line) => process.stdout.write(`${line}\n`);

const flag = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  if (at === -1) return fallback;
  const value = Number(process.argv[at + 1]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

/**
 * How many presses an arm takes.
 *
 * **24, which is this repository's own floor rather than a round number.** The
 * `n = 24` rule is written for a *rate* (a flake's own probability per
 * execution, where n = 6 cannot separate 12% from a regression); a latency
 * distribution that sits an order of magnitude under its ceiling needs fewer,
 * and `PRODUCT_SPEC.md` §28's own existing investigation amendment was taken at
 * n = 20. 24 is taken anyway, because it costs seconds and it removes the
 * argument.
 */
const PRESSES = flag("presses", 24);

/** The one security this epic's exit criterion names. */
const SUBJECT = "/securities/NVDA";

/** `investigationTools`' own length — six since Story 7.2. */
const STEP_COUNT = 6;

/** The plant's two delays, recovered from the recorder rather than assumed. */
const PLANT_ROWS_MS = 150;
const PLANT_TERMINAL_MS = 150;

/** The plant for the frame channels. Well above 50 ms and above the timer quantum. */
const PLANT_BLOCK_MS = 120;

/** The calibrator's band, as `prove-instrument.mjs` measured it. */
const CALIBRATOR_BAND = 1.6;

const VIEWPORT = { width: 1440, height: 900 };

const ceilingArgument = flag("ceiling", LOAD_CEILING);
const wantDeployed = process.argv.includes("--deployed");

// --- The page-side instrument ---------------------------------------------

/**
 * The page-side recorder, as source for `addInitScript`.
 *
 * Deliberately **not** `overview-instrument.mjs`' `pageInstrument`: that one
 * wraps `WebSocket`, counts React commits and watches `<main>` for mutations,
 * which are the channels for a question about *cost per market batch*. The
 * question here is *when did a thing become visible after a press*, and the
 * only channel that can answer it is a frame loop reading the DOM.
 */
const pageInstrument = () => `(() => {
  const STEP_COUNT = ${String(STEP_COUNT)};
  const round = (value) => Math.round(value * 100) / 100;

  const gaps = [];
  const longs = [];
  const errors = [];

  // --- Channels 1 and 2: long-animation-frame and longtask ----------------
  //
  // Both, separately, and both reported — *a channel going quiet and a cost
  // going away produce the same output*, and this exact pair has already
  // disagreed once in this repository (0 of 10 loads on \`longtask\` against
  // 62.8–77.4 ms on LoAF, same page, same loads).
  const support = {};
  for (const type of ["long-animation-frame", "longtask"]) {
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const scripts = entry.scripts ?? [];
          longs.push({
            entryType: entry.entryType,
            ms: round(entry.duration),
            startTime: round(entry.startTime),
            scriptMs: round(scripts.reduce((total, one) => total + one.duration, 0)),
            invokers: scripts.map((one) => one.invoker ?? one.name ?? "?").slice(0, 3),
          });
        }
      }).observe({ type, buffered: false });
      support[type] = true;
    } catch (error) {
      support[type] = String(error);
    }
  }

  // --- The run record ------------------------------------------------------
  //
  // One open run at a time. \`t0\` is set by the capture-phase click listener
  // below, which is the browser's own dispatch of the press rather than a
  // number Node sent across CDP a few milliseconds earlier.
  let run = null;
  const finished = [];

  const MILESTONES = [
    ["firstRow", (state) => state.rows >= 1],
    ["allRowsPainted", (state) => state.rows >= STEP_COUNT],
    ["firstComplete", (state) => state.terminal >= 1],
    ["allTerminal", (state) => state.terminal >= STEP_COUNT],
    ["allCompleted", (state) => state.completed >= STEP_COUNT],
  ];

  const readState = () => {
    const rows = document.querySelectorAll("li[data-step]");
    let completed = 0;
    let terminal = 0;
    const statuses = [];

    for (const row of rows) {
      const status = row.dataset.step ?? "?";
      statuses.push(status);
      if (status === "completed") { completed += 1; terminal += 1; }
      else if (status === "failed") { terminal += 1; }
    }

    return {
      rows: rows.length,
      completed,
      terminal,
      statuses,
      outcome:
        document.querySelector('[data-investigation="outcome"]')?.textContent ?? null,
    };
  };

  // --- The frame loop: the gap recorder AND the milestone recorder ---------
  //
  // **A milestone is recorded on the frame AFTER the one that first saw it.**
  // A rAF callback runs before its own frame's paint, so the frame that first
  // reads the new DOM has not drawn it; \`pending\` carries each milestone one
  // frame forward and stamps it with that frame's own timestamp, which is
  // after the paint. Every figure is therefore an upper bound on when a reader
  // could have seen it.
  let lastFrame = null;
  let pending = [];

  const onFrame = (stamp) => {
    if (lastFrame !== null) gaps.push(round(stamp - lastFrame));
    lastFrame = stamp;

    if (pending.length > 0) {
      for (const entry of pending) {
        if (entry.run.milestones[entry.name] === undefined) {
          entry.run.milestones[entry.name] = round(stamp - entry.run.t0);
        }
      }
      pending = [];
    }

    if (run !== null) {
      const state = readState();
      run.lastState = state;
      for (const [name, holds] of MILESTONES) {
        if (run.milestones[name] !== undefined) continue;
        if (pending.some((entry) => entry.name === name && entry.run === run)) continue;
        if (holds(state)) pending.push({ name, run });
      }
    }

    requestAnimationFrame(onFrame);
  };
  requestAnimationFrame(onFrame);

  // --- \`t0\`, taken from the press itself -----------------------------------
  //
  // Capture phase on \`document\`, so it runs before the application's own
  // handler and before React's. Armed from Node one press at a time: a
  // listener that opened a run on every click would also open one on the
  // anchor a reader follows out of the page.
  let armed = null;
  document.addEventListener(
    "click",
    (event) => {
      if (armed === null) return;
      const target = event.target;
      const control = target === null || target.closest === undefined
        ? null
        : target.closest("button");
      if (control === null) return;
      const label = armed;
      armed = null;
      run = {
        label,
        t0: round(performance.now()),
        eventStamp: round(event.timeStamp),
        control: (control.textContent ?? "").trim(),
        milestones: {},
        lastState: null,
      };
    },
    true,
  );

  globalThis.__mpInvArm = (label) => {
    armed = String(label);
    return true;
  };

  globalThis.__mpInvOpened = () => run !== null;

  /** Is the open run settled on screen, by the page's own reading? */
  globalThis.__mpInvSettled = () =>
    run !== null &&
    (run.milestones.allTerminal !== undefined ||
      (run.lastState !== null && run.lastState.outcome !== null));

  globalThis.__mpInvClose = () => {
    if (run === null) return null;
    const record = { ...run, lastState: readState() };
    finished.push(record);
    run = null;
    armed = null;
    return record;
  };

  // --- The plants -----------------------------------------------------------
  //
  // **The milestone recorder's own plant, and it is the one that carries the
  // negative half.** A planted control is clicked for real (so \`t0\` comes
  // through the same listener a real press comes through), six rows are
  // injected \${PLANT_ROWS_MS} ms later, and they turn terminal
  // \${PLANT_TERMINAL_MS} ms after that — one of the six \`failed\`, so
  // \`allCompleted\` is a milestone this plant deliberately never reaches and
  // must come back \`null\` rather than 0.
  globalThis.__mpPlant = {
    rows: async (rowsAfterMs, terminalAfterMs) => {
      const host = document.querySelector("main") ?? document.body;
      const control = document.createElement("button");
      control.type = "button";
      control.dataset.mpPlant = "control";
      control.hidden = false;
      control.style.position = "fixed";
      control.style.inset = "0 auto auto 0";
      control.style.opacity = "0";
      control.textContent = "Planted";
      host.append(control);

      const list = document.createElement("ul");
      list.dataset.mpPlant = "rows";
      host.append(list);

      globalThis.__mpInvArm("plant");
      control.click();

      await new Promise((done) => setTimeout(done, rowsAfterMs));
      for (let index = 0; index < STEP_COUNT; index += 1) {
        const row = document.createElement("li");
        row.dataset.step = "queued";
        row.textContent = "planted row " + String(index + 1);
        list.append(row);
      }

      await new Promise((done) => setTimeout(done, terminalAfterMs));
      for (const [index, row] of [...list.children].entries()) {
        row.dataset.step = index === 0 ? "failed" : "completed";
      }

      // Two frames, so the recorder's own one-frame paint anchor can land.
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );

      const record = globalThis.__mpInvClose();
      control.remove();
      list.remove();
      return record;
    },

    /** A block inside a rAF — the gap recorder's and the long-frame channels' plant. */
    frameBlock: (blockMs) =>
      new Promise((done) => {
        requestAnimationFrame(() => {
          const until = performance.now() + blockMs;
          while (performance.now() < until) { /* deliberately blocking */ }
          done(blockMs);
        });
      }),
  };

  // --- The calibrator, in its OWN loop ------------------------------------
  let sink = 0;
  const calibrate = () => {
    const started = performance.now();
    let x = 0;
    for (let i = 0; i < 2000000; i += 1) x += Math.sqrt(i);
    sink += x;
    return round(performance.now() - started);
  };
  for (let i = 0; i < 12; i += 1) calibrate();
  globalThis.__mpCalibrate = (n) => {
    const samples = [];
    for (let i = 0; i < n; i += 1) samples.push(calibrate());
    return samples;
  };
  globalThis.__mpSink = () => sink;

  globalThis.__mpNote = (what) => { errors.push(String(what)); };

  globalThis.__mpDrain = () => ({
    gaps: gaps.splice(0, gaps.length),
    longs: longs.splice(0, longs.length),
    errors: errors.splice(0, errors.length),
    runs: finished.splice(0, finished.length),
    support,
    visibility: document.visibilityState,
  });
})();`;

// --- One arm ---------------------------------------------------------------

/**
 * Press `Investigate` `presses` times on one origin and read the five
 * milestones off each press.
 *
 * **A reload between presses**, which is Story 7.2's own method and is not
 * cosmetic: a second press against a live checklist carries the previous run's
 * claims forward dimmed (`resetForNewRun`), so every row is already painted
 * before the press and `allRowsPainted` would read ~0 ms for a reason that has
 * nothing to do with how fast this product paints.
 *
 * @param {{ browser: import("@playwright/test").Browser, origin: string,
 *   label: string, presses: number, plant: boolean }} options
 */
async function runArm({ browser, origin, label, presses, plant }) {
  const context = await browser.newContext({ viewport: VIEWPORT });
  await context.addInitScript(pageInstrument());

  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error")
      pageErrors.push(`console: ${message.text()}`);
  });
  page.on("requestfailed", (request) =>
    pageErrors.push(`requestfailed: ${request.url()}`),
  );

  await page.goto(`${origin}${SUBJECT}`, { waitUntil: "domcontentloaded" });
  const visibility = await assertVisible(page);

  const region = page.getByRole("region", {
    name: "Abnormal-move indicators",
  });
  const button = region.getByRole("button", { name: "Investigate" });
  await button.waitFor({ state: "visible", timeout: 30_000 });

  // --- The plants, before any figure is accepted --------------------------

  const plants = { ran: false };

  if (plant) {
    await page.waitForTimeout(500);
    await page.evaluate(() => globalThis.__mpDrain());

    const planted = await page.evaluate(
      ([rowsMs, terminalMs]) => globalThis.__mpPlant.rows(rowsMs, terminalMs),
      [PLANT_ROWS_MS, PLANT_TERMINAL_MS],
    );

    await page.evaluate(
      (ms) => globalThis.__mpPlant.frameBlock(ms),
      PLANT_BLOCK_MS,
    );
    await page.waitForTimeout(600);
    const afterBlock = await page.evaluate(() => globalThis.__mpDrain());

    plants.ran = true;
    plants.rowPlant = {
      plantedRowsAfterMs: PLANT_ROWS_MS,
      plantedTerminalAfterMs: PLANT_ROWS_MS + PLANT_TERMINAL_MS,
      control: planted?.control ?? null,
      milestones: planted?.milestones ?? null,
      // The negative half: a milestone the plant never reaches.
      allCompletedIsNull: planted?.milestones?.allCompleted === undefined,
      rowsRecovered: planted?.milestones?.firstRow ?? null,
      terminalRecovered: planted?.milestones?.allTerminal ?? null,
    };
    plants.frameBlock = {
      plantedMs: PLANT_BLOCK_MS,
      caughtByLoaf: (afterBlock?.longs ?? [])
        .filter((row) => row.entryType === "long-animation-frame")
        .map((row) => row.ms),
      caughtByLongtask: (afterBlock?.longs ?? [])
        .filter((row) => row.entryType === "longtask")
        .map((row) => row.ms),
      caughtByRafGap: (afterBlock?.gaps ?? []).filter(
        (gap) => gap >= PLANT_BLOCK_MS * 0.8,
      ),
    };
    plants.proved =
      plants.rowPlant.allCompletedIsNull &&
      typeof plants.rowPlant.rowsRecovered === "number" &&
      plants.rowPlant.rowsRecovered >= PLANT_ROWS_MS * 0.8 &&
      typeof plants.rowPlant.terminalRecovered === "number" &&
      plants.rowPlant.terminalRecovered >=
        (PLANT_ROWS_MS + PLANT_TERMINAL_MS) * 0.8 &&
      plants.frameBlock.caughtByLoaf.length > 0 &&
      plants.frameBlock.caughtByRafGap.length > 0;

    say(
      `  plants: rows ${JSON.stringify(plants.rowPlant.milestones)} ` +
        `(allCompleted null: ${String(plants.rowPlant.allCompletedIsNull)})\n` +
        `          block ${String(PLANT_BLOCK_MS)} ms — LoAF ${JSON.stringify(plants.frameBlock.caughtByLoaf)} ` +
        `longtask ${JSON.stringify(plants.frameBlock.caughtByLongtask)} ` +
        `rAF-gap ${JSON.stringify(plants.frameBlock.caughtByRafGap)}\n` +
        `          PROVED ${String(plants.proved)}`,
    );
  }

  // --- The calibrator's reference, in its own loop ------------------------
  //
  // **A settle and a discarded warm-up, because the first draft of this block
  // reported a reference the run could not possibly match.** Sampled
  // immediately after the plants — which include a deliberate 120 ms block and
  // a burst of DOM work — the reference read **p50 2.1 ms** while the same
  // loop at the end of the arm read **p50 1.3 ms**, so the screen discarded
  // **17 of 20** honest samples and the arm looked contended when it was not.
  // The cause is the plant's own tail, not the machine: one second of idle and
  // ten discarded warm-up samples bring the two readings into the same band.
  // The reference is still taken **before** the presses, so contention that
  // arrives mid-arm is detected rather than averaged in.
  await page.waitForTimeout(1_000);
  const referenceSamples = (
    await page.evaluate(() => globalThis.__mpCalibrate(30))
  ).slice(10);
  const reference = distribution(referenceSamples);

  // --- The presses --------------------------------------------------------

  const records = [];

  for (let press = 1; press <= presses; press += 1) {
    await page.reload({ waitUntil: "domcontentloaded" });
    await button.waitFor({ state: "visible", timeout: 30_000 });
    // Let the route settle — the identity block, the universe answer and the
    // score band all land on their own, and a press racing them would put
    // somebody else's work inside this figure.
    await page.waitForTimeout(1_200);
    await page.evaluate(() => globalThis.__mpDrain());

    await page.evaluate(
      (label) => globalThis.__mpInvArm(label),
      `press-${String(press)}`,
    );
    await button.click();
    await page.waitForFunction(
      () => globalThis.__mpInvOpened() === true,
      undefined,
      {
        timeout: 5_000,
      },
    );

    let settled = true;
    try {
      await page.waitForFunction(
        () => globalThis.__mpInvSettled() === true,
        undefined,
        {
          timeout: 30_000,
        },
      );
    } catch {
      settled = false;
    }

    // One settle frame pair, so a milestone whose paint anchor is still
    // pending lands before the record is closed.
    await page.waitForTimeout(250);
    const record = await page.evaluate(() => globalThis.__mpInvClose());
    const drained = await page.evaluate(() => globalThis.__mpDrain());

    records.push({
      press,
      settled,
      control: record?.control ?? null,
      milestones: record?.milestones ?? {},
      statuses: record?.lastState?.statuses ?? null,
      rows: record?.lastState?.rows ?? null,
      outcome: record?.lastState?.outcome ?? null,
      worstGapMs: Math.max(...(drained?.gaps ?? [0]), 0),
      longOver50: (drained?.longs ?? []).filter((row) => row.ms > 50).length,
    });

    say(
      `  ${label} press ${String(press)}/${String(presses)} — ` +
        `${JSON.stringify(record?.milestones ?? {})} ` +
        `rows ${String(record?.lastState?.rows ?? 0)} ` +
        `[${(record?.lastState?.statuses ?? []).join(",")}]`,
    );
  }

  const calibratorSamples = await page.evaluate(() =>
    globalThis.__mpCalibrate(20),
  );

  // --- The checklist's own content, read once at the end ------------------
  //
  // **The quantiles say WHEN; this says WHAT.** A six-step figure that is
  // really five steps and one thrown tool reads identically in a distribution,
  // which is the trap Story 7.2 published a five-step floor to avoid.
  const finalRows = await page.evaluate(() =>
    [...globalThis.document.querySelectorAll("li[data-step]")].map((row) => ({
      status: row.dataset.step ?? "?",
      text: (row.textContent ?? "").trim().slice(0, 160),
    })),
  );

  await page.close();
  await context.close();

  const at = (name) =>
    distribution(
      records
        .map((row) => row.milestones[name])
        .filter((value) => typeof value === "number"),
    );

  return {
    label,
    origin,
    visibility,
    presses: records.length,
    plants,
    pageErrors: pageErrors.slice(0, 8),
    milestones: {
      firstRow: at("firstRow"),
      allRowsPainted: at("allRowsPainted"),
      firstComplete: at("firstComplete"),
      allTerminal: at("allTerminal"),
      allCompleted: at("allCompleted"),
    },
    reachedAllCompleted: records.filter(
      (row) => typeof row.milestones.allCompleted === "number",
    ).length,
    reachedAllTerminal: records.filter(
      (row) => typeof row.milestones.allTerminal === "number",
    ).length,
    settledOnScreen: records.filter((row) => row.settled).length,
    statusSets: [
      ...new Set(records.map((row) => (row.statuses ?? []).join(","))),
    ],
    outcomes: [...new Set(records.map((row) => row.outcome))],
    worstGapMs: Math.max(...records.map((row) => row.worstGapMs), 0),
    pressesWithLongFrames: records.filter((row) => row.longOver50 > 0).length,
    calibratorReference: reference,
    calibrator: distribution(calibratorSamples),
    calibratorScreen:
      reference === null
        ? null
        : screen(calibratorSamples, {
            reference: reference.p50,
            band: CALIBRATOR_BAND,
          }),
    finalRows,
    records,
  };
}

// --- 1. The machine, read BEFORE the run and never during ------------------

say("\nThe investigation pipeline, measured — Task 7.7.4\n");

const loadBefore = await readMachineLoad({ ceiling: ceilingArgument });
say(`1. ${loadBefore.message}`);

if (!loadBefore.ok) {
  say(
    "\n  REFUSED. A corrupted assertion is red; a corrupted FIGURE is a plausible\n" +
      "  number that gets published. Wait for the machine, or state the raise:\n" +
      `  --ceiling <ratio> above ${String(LOAD_CEILING)}.\n`,
  );
  process.exit(1);
}

const lock = acquireLock("node scripts/investigation-instrument.mjs");

if (!lock.ok) {
  console.error(lock.message);
  process.exit(1);
}

releaseLockOnExit();

// --- 2. The pair, and the store it is driving -----------------------------

say("\n2. The pair");

// **`marketpulse`, the developer's own populated store, with `provider=none`.**
// The store is the figure here: five of the six tools refuse permanently
// against a store with no bars, so `marketpulse_bare` would measure six
// refusals arriving quickly. `provider=none` is what makes that safe —
// `index.ts` hangs Story 3.8's live bar writer off any configured stream, and
// `startProductionPair` refuses the unsafe combination by name.
const pair = await startProductionPair({
  provider: "none",
  databaseName: "marketpulse",
});

const summary = {
  startedAt: new Date().toISOString(),
  load: { before: loadBefore },
  build: pair.build,
  presses: PRESSES,
  subject: SUBJECT,
  stepCount: STEP_COUNT,
  caveats: [
    "Every absolute figure here is a BROWSER figure and carries the x1.00 " +
      "caveat (Task 4.8.4), never the Node tight-loop one.",
    "The local arm is a LOOPBACK figure — server and browser on one machine, " +
      "no network — the same caveat PRODUCT_SPEC.md §28's market-updates " +
      "figure already carries.",
    "Paint-anchored: each milestone is stamped on the frame AFTER the one " +
      "that first saw it, so every figure is an upper bound.",
  ],
  arms: [],
};

const { chromium } = await import("@playwright/test");
const browser = await chromium.launch();

try {
  // --- 3. The local arm --------------------------------------------------

  say(
    `\n3. ${String(PRESSES)} presses of \`Investigate\` on ${SUBJECT} — ` +
      "production build, store `marketpulse`, loopback\n",
  );

  const local = await runArm({
    browser,
    origin: pair.frontendOrigin,
    label: "local",
    presses: PRESSES,
    plant: true,
  });
  summary.arms.push(local);

  // --- 4. The deployed arm, if asked for and reachable -------------------

  if (wantDeployed) {
    const frontend = process.env.E2E_DEPLOYED_BASE_URL;
    const backend = process.env.E2E_DEPLOYED_BACKEND_ORIGIN;

    if (frontend === undefined || backend === undefined) {
      summary.deployed = {
        attempted: true,
        reachable: false,
        why:
          "E2E_DEPLOYED_BASE_URL and E2E_DEPLOYED_BACKEND_ORIGIN are not set. " +
          "The addresses are in HOSTING.md; set both and re-run with --deployed.",
      };
      say(`\n4. DEPLOYED — skipped: ${summary.deployed.why}`);
    } else {
      say(
        `\n4. ${String(PRESSES)} presses against the DEPLOYED pair — real network\n`,
      );

      let health = null;
      try {
        const response = await fetch(`${backend}/health`, {
          signal: AbortSignal.timeout(20_000),
        });
        health = { status: response.status, body: await response.text() };
      } catch (error) {
        health = { status: null, error: String(error) };
      }

      if (health.status !== 200) {
        summary.deployed = {
          attempted: true,
          reachable: false,
          why: `${backend}/health answered ${JSON.stringify(health)}`,
        };
        say(`   UNREACHABLE: ${summary.deployed.why}`);
      } else {
        // The deployed frontend is a built artefact by construction; read the
        // fingerprint back off the wire anyway rather than believing it.
        const build = await assertProductionBuild(frontend);
        const arm = await runArm({
          browser,
          origin: frontend,
          label: "deployed",
          presses: PRESSES,
          plant: true,
        });
        summary.deployed = {
          attempted: true,
          reachable: true,
          health,
          build,
          arm,
        };
        summary.arms.push(arm);
      }
    }
  } else {
    summary.deployed = {
      attempted: false,
      why: "run with --deployed (and both E2E_DEPLOYED_* addresses set)",
    };
  }
} finally {
  await browser.close();
  await pair.stop();
}

summary.load.after = await readMachineLoad({ ceiling: ceilingArgument });
summary.endedAt = new Date().toISOString();

const file = resolve(
  OUT,
  `investigation-${summary.startedAt.slice(0, 19).replaceAll(/[:T]/gu, "-")}.json`,
);
writeFileSync(file, `${JSON.stringify(summary, null, 2)}\n`);

for (const arm of summary.arms) {
  say(`\n${arm.label} — ${String(arm.presses)} presses on ${arm.origin}`);
  for (const [name, value] of Object.entries(arm.milestones)) {
    say(`  ${name.padEnd(16)} ${JSON.stringify(value)}`);
  }
  say(
    `  reached allCompleted ${String(arm.reachedAllCompleted)}/${String(arm.presses)}, ` +
      `allTerminal ${String(arm.reachedAllTerminal)}/${String(arm.presses)}`,
  );
  say(`  row statuses     ${JSON.stringify(arm.statusSets)}`);
  say(`  run sentence     ${JSON.stringify(arm.outcomes)}`);
  say(
    `  calibrator       ref ${JSON.stringify(arm.calibratorReference)} ` +
      `after ${JSON.stringify(arm.calibrator)} ` +
      `discarded ${String(arm.calibratorScreen?.discarded ?? "?")}`,
  );
  say(`  plants proved    ${String(arm.plants.proved ?? false)}`);
  if (arm.pageErrors.length > 0)
    say(`  PAGE ERRORS      ${JSON.stringify(arm.pageErrors)}`);
}

say(
  `\nLoad ${String(loadBefore.average)} before, ${String(summary.load.after.average)} after ` +
    `(ceiling ${String(loadBefore.ceiling)}, ${String(loadBefore.cores)} cores).`,
);
say(`Written to ${file.replace(`${REPO_ROOT}/`, "")}\n`);
