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
//   allRowsPainted   every row painted                               (the client-optimistic paint)
//   firstComplete    the first step rendered terminal
//   allTerminal      every row terminal (completed OR failed)        (the run is over on screen)
//   allCompleted     every row rendered `completed`                  (the WHOLE-pipeline figure)
//
// `allTerminal` and `allCompleted` are two figures rather than one on purpose,
// and the difference is the whole of what Story 7.2 could not take: a run where
// `calculate_rolling_correlation` throws reaches `allTerminal` and never reaches
// `allCompleted`, so a single "the run finished" number cannot say whether the
// correlation step — the pipeline's last — answered or died. Story 7.2's
// published figure is a **five**-step floor for exactly that reason (no
// database was reachable on the machine it was taken on); this instrument
// reports both, so a whole-pipeline figure cannot be published by accident.
//
// **The pipeline is SEVEN steps since Task 8.6.1** and every count in this file
// is derived from {@link STEP_COUNT} rather than spelled, so the prose below
// says *every row* where it used to say *all six*.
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
//    everything was. So the plant injects `STEP_COUNT` rows **150 ms late**
//    and turns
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
//    the figure.** Five of the seven tools refuse permanently against a store
//    with no bars — the two breadth counts answer an honest zero rather than
//    refusing — so a figure taken against `marketpulse_bare` is a figure about
//    five refusals and two empty counts arriving quickly. The local arm therefore drives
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

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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

/** `investigationTools`' own length — six since Story 7.2, **seven since Task
 * 8.6.1**'s industry-breadth step. A third copy of the pipeline's length that
 * `the-checklist-seeds-one-row-per-tool` cannot reach, which is why it is
 * named here rather than spelled at the three predicates that read it. */
const STEP_COUNT = 7;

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

/**
 * Skip the press arm and run only the held-arrow one (Task 8.5.5).
 *
 * The press arm reloads the security page 24 times and takes minutes; the
 * held-arrow arm is about a different surface entirely and iterating on it
 * through the other one is a quarter of an hour of waiting per change.
 */
const onlyHeld = process.argv.includes("--only-held");

/**
 * Drive the pair with a **fixture feed** rather than no provider (Task 8.5.5).
 *
 * ## The either/or this flag exists to make visible
 *
 * AC 7 asks for a held arrow key *while a live batch arrives*, and on this
 * machine those two conditions cannot both hold at once:
 *
 *  - A **two-series comparison** needs a claim that carries a comparator,
 *    which needs tools that read real stored bars — so it needs
 *    `marketpulse`, the developer's own populated store.
 *  - A **live batch** needs a provider, and `startProductionPair` refuses any
 *    provider against `marketpulse` by name, because `index.ts` hangs Story
 *    3.8's live bar writer off any configured stream and a synthetic bar is
 *    indistinguishable from a real one once it is stored.
 *
 * So this flag takes the second half: `MARKET_DATA_PROVIDER=fixture` against
 * `marketpulse_bare`, where every tool refuses for want of bars and every
 * claim therefore draws the subject alone or an honest sentence. It measures
 * the live channel's own cost under the same held key, and it **writes
 * synthetic minute bars into `marketpulse_bare`** while it runs —
 * `pnpm store:bare` rebuilds that store, and the run that takes this arm owes
 * it.
 */
const liveFeed = process.argv.includes("--live-feed");

/** The security the held-arrow arm's investigation is about. */
const HOLD_SUBJECT = "NVDA";

/**
 * The two densities the held-arrow arm is taken at.
 *
 * **`default` is the real one**: 1,950 minute bars a series is exactly what
 * this region asks for, because it spells `DEFAULT_WINDOW_SESSIONS` and has no
 * window control at all. **`cap-synthetic` is not reachable by any reader** —
 * see {@link barsBody} — and is reported under that name everywhere, because
 * AC 7 names the 9,750-bar regime and the honest answer is that the route
 * cannot enter it.
 */
const HOLD_SCALES = [
  ["default", 1],
  ["cap-synthetic", 5],
];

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
  // through the same listener a real press comes through), \`STEP_COUNT\` rows
  // are injected \${PLANT_ROWS_MS} ms later, and they turn terminal
  // \${PLANT_TERMINAL_MS} ms after that — one of them \`failed\`, so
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

  // --- Channel 3: the press clock, and it is NOT read off the observers ----
  //
  // **A third channel with its own plant** (Task 8.5.5). \`long-animation-frame\`
  // and the gap recorder both answer *was a frame long*; this one answers *how
  // long did a reader wait between their own key going down and the paint that
  // answered it*, measured by the page's own clock in a capture-phase listener
  // that runs before the application's handler and before React's.
  //
  // It is deliberately independent of both observers: a channel going quiet and
  // a cost going away produce the same output, and the one pair in this
  // repository that has already disagreed (0 of 10 loads on \`longtask\` against
  // 62.8–77.4 ms on LoAF) is the reason three are reported rather than one.
  //
  // Two frames, not one, for the recorder's own reason above: a rAF callback
  // runs before its own frame's paint, so the figure is stamped on the frame
  // AFTER the one that first saw the new DOM and is an upper bound.
  const keyPresses = [];
  let blockNextKey = 0;

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const at = performance.now();
      const press = { key: event.key, repeat: event.repeat === true, at: round(at) };

      // The plant: a block inside the listener, ahead of the application's own
      // handler, so a working clock cannot fail to recover it.
      if (blockNextKey > 0) {
        const until = performance.now() + blockNextKey;
        blockNextKey = 0;
        while (performance.now() < until) { /* deliberately blocking */ }
      }

      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          press.toPaintedMs = round(performance.now() - at);
          keyPresses.push(press);
        }),
      );
    },
    true,
  );

  globalThis.__mpBlockNextKey = (ms) => { blockNextKey = ms; return true; };

  /** Every \`bars\` frame this page has EVER seen, undrained — so an arm can
   * wait for the live channel to prove itself before it measures anything. */
  globalThis.__mpSeenBars = () => barsEver;

  // --- The live channel, counted rather than assumed ----------------------
  //
  // The route reads the feed for exactly one word (the subject's band), so
  // *how many live batches arrived during the hold* is a figure this arm has
  // to state rather than guess at — and on a pair with no provider the honest
  // answer is zero, which only a counter can say.
  const frames = { bars: 0, other: 0, types: {}, sockets: [] };
  let barsEver = 0;
  const RealSocket = globalThis.WebSocket;
  globalThis.WebSocket = function (url, protocols) {
    const socket = protocols === undefined
      ? new RealSocket(url)
      : new RealSocket(url, protocols);
    frames.sockets.push(String(url));
    socket.addEventListener("message", (event) => {
      try {
        const type = JSON.parse(event.data)?.type ?? "?";
        frames.types[type] = (frames.types[type] ?? 0) + 1;
        if (type === "bars") { frames.bars += 1; barsEver += 1; }
        else frames.other += 1;
      } catch { frames.other += 1; }
    });
    return socket;
  };
  globalThis.WebSocket.prototype = RealSocket.prototype;
  for (const name of ["CONNECTING", "OPEN", "CLOSING", "CLOSED"])
    globalThis.WebSocket[name] = RealSocket[name];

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
    // **\`splice\` in place, never a rebind** — the 2026-09-25 lesson: the page
    // wrapper holds these arrays as \`const\`s in this closure, so replacing the
    // binding would drain once and report silence for ever afterwards.
    keyPresses: keyPresses.splice(0, keyPresses.length),
    // **Counted SINCE THE LAST DRAIN, like every other channel here** — the
    // first draft reported these cumulatively and the per-round figures came
    // out \`7, 7, 7, 7\` with a pooled total of 28, which reads as 28 frames
    // and is really seven, counted four times.
    frames: (() => {
      const taken = {
        bars: frames.bars,
        other: frames.other,
        types: { ...frames.types },
        sockets: [...frames.sockets],
      };
      frames.bars = 0;
      frames.other = 0;
      frames.types = {};
      return taken;
    })(),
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
  // **The quantiles say WHEN; this says WHAT.** A whole-pipeline figure that
  // is really one step short and one thrown tool reads identically in a distribution,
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

// --- The held-arrow arm (Task 8.5.5, Story 8.5's AC 7) ---------------------

/**
 * How many subject changes a held arrow key makes, and how fast.
 *
 * **Six, because that WAS the whole timeline** — when Task 8.5.5 took this
 * figure a run had six steps, so a held `Down` from the first row reached the
 * last in five presses and the sixth was the one the clamp refused. AC 7's own
 * wording (*up to six subject changes at platform auto-repeat*) is Story 8.5's
 * criterion and is left exactly as it was written; each press that lands on a
 * chartable claim is a new series request.
 *
 * **The derivation went one press short on 2026-12-23** (Task 8.6.1), which is
 * recorded rather than silently repaired: the pipeline is seven steps now, so
 * six presses reach the last row and a seventh would be the refused one. The
 * constant is NOT moved here — it is a parameter of a published measurement
 * and belongs to whoever re-takes AC 7, who now has a reason to.
 *
 * **33 ms between presses**, which sits between macOS's own fastest repeat
 * interval (15 ms) and its default (about 90 ms) — a middle rather than the
 * harshest case, stated because a faster repeat is a harder test and this
 * figure does not cover it.
 */
const HOLD_PRESSES = 6;
const HOLD_INTERVAL_MS = 33;

/** How many times the hold is repeated, so the figure is a distribution. */
const HOLD_ROUNDS = 4;

const FIXTURES = resolve(REPO_ROOT, "apps/frontend/src/fixtures/bar-series");

const fixtureBody = (name) =>
  JSON.parse(readFileSync(resolve(FIXTURES, `${name}.json`), "utf8"));

/**
 * A bar-series body for one symbol, at the density this arm is measuring.
 *
 * **Recorded bodies, re-pointed at the symbol the route asked for.**
 * `dense.json` and `dense-comparator.json` are NVDA's and AMD's real 1,950
 * minute bars over the same five sessions, recorded off this product's own
 * endpoint — the two fixtures Task 8.5.4 drew the pair over, used here for the
 * same reason: this machine's store is seventy sessions behind with no
 * provider, so the real route answers an honest `empty` for every recent
 * window and a figure taken that way would be a figure about an empty frame.
 *
 * **`scale > 1` is SYNTHETIC and is labelled everywhere it is reported.** The
 * 9,750-bar regime AC 7 names cannot be reached on this route at all — the
 * region spells `DEFAULT_WINDOW_SESSIONS` and has no window control, so its
 * ceiling is 1,950 bars a series — and is not reachable through the product's
 * own window vocabulary either, since `timeframeForSessions` caps the minute
 * regime at 21 sessions (8,190 bars). Laying the recorded pattern end to end is
 * the only way to ask *what would the cap cost*, and it is a question about
 * geometry rather than about the market: the bars are real recorded market
 * data, and the window they are laid out over is one no reader can ask for.
 */
function barsBody(fixture, symbol, scale) {
  const body = fixtureBody(fixture);
  const bars = body.series.bars;

  // **At the real density nothing is synthesised at all** — the recorded body
  // goes out as recorded, with only the symbol re-pointed at whatever the route
  // asked for, so the default arm's figure is taken over real bytes.
  if (scale === 1) return { ...body, series: { ...body.series, symbol } };

  const step = 60_000;
  const first = Date.parse(bars[0].startsAt);

  // **Laid out session by session, not minute after minute**, which the first
  // draft got wrong and the instrument's own output caught: 9,750 consecutive
  // wall-clock minutes is 6.8 days of which only about 1,950 fall inside a
  // trading session, and `placeBars` drops every bar the session-ordinal axis
  // has no slot for — so the arm reported a 9,750-bar body drawing 1,950 points
  // a path and looked like a cap measurement that was really a default one.
  // 390 bars from 13:30Z, then the next weekday.
  const SESSION_MINUTES = 390;
  const DAY = 24 * 60 * 60 * 1000;

  const out = [];
  let day = 0;
  for (let index = 0; index < bars.length * scale; index += 1) {
    const minute = index % SESSION_MINUTES;
    if (index > 0 && minute === 0) {
      day += 1;
      // Saturday and Sunday are not sessions, so a bar placed on one has no
      // slot either — the same drop, one calendar level up.
      while ([0, 6].includes(new Date(first + day * DAY).getUTCDay())) day += 1;
    }
    out.push({
      ...bars[index % bars.length],
      startsAt: new Date(first + day * DAY + minute * step).toISOString(),
    });
  }

  const end = new Date(
    Date.parse(out[out.length - 1].startsAt) + step,
  ).toISOString();

  return {
    ...body,
    series: {
      ...body.series,
      symbol,
      bars: out,
      provenance: {
        ...body.series.provenance,
        sources: body.series.provenance.sources.map((one) => ({
          ...one,
          barCount: out.length,
        })),
      },
      coverage: {
        requested: { start: bars[0].startsAt, end },
        covered: { start: bars[0].startsAt, end },
      },
    },
  };
}

/** Start a real investigation and return its id. */
async function startInvestigation(backendOrigin, symbol) {
  const response = await fetch(`${backendOrigin}/investigations`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ symbol }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await response.json();
  if (response.status >= 300)
    throw new Error(
      `POST /investigations answered ${String(response.status)}: ${JSON.stringify(body)}`,
    );
  return body.investigation?.id ?? body.id ?? null;
}

/**
 * **A held arrow key on `/investigations/:id`, with a two-series comparison
 * selected** — Story 8.5's AC 7, and the one regime no figure in this
 * repository covers.
 *
 * Three channels, each proved by one plant: `long-animation-frame`, the rAF-gap
 * recorder, and the press clock. The arm reports whether the plant landed on
 * each of them beside every figure it prints, so a channel that has gone quiet
 * cannot be read as a cost that has gone away.
 *
 * @param {{ browser: import("@playwright/test").Browser, origin: string,
 *   investigationId: string, label: string, scale: number, subject: string,
 *   viewport: { width: number, height: number } }} options
 */
async function runHeldArrowArm({
  browser,
  origin,
  investigationId,
  label,
  scale,
  subject,
  viewport,
  waitForBars,
}) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(pageInstrument());

  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error")
      pageErrors.push(`console: ${message.text()}`);
  });

  // **The bars, served by the instrument rather than by the store**, and the
  // symbol is read off the request rather than assumed: the subject is whatever
  // the run is about and the comparator is whatever the claim compared it
  // against, which on this store is `SPY`.
  const asked = [];
  await page.route("**/market-data/bars*", async (route) => {
    const symbol = new URL(route.request().url()).searchParams.get("symbol");
    asked.push(symbol);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(
        barsBody(
          symbol === subject ? "dense" : "dense-comparator",
          symbol,
          scale,
        ),
      ),
    });
  });

  await page.goto(`${origin}/investigations/${investigationId}`, {
    waitUntil: "domcontentloaded",
  });
  const visibility = await assertVisible(page);

  const rows = page.locator("li[data-step-key]");
  await rows.first().waitFor({ state: "visible", timeout: 30_000 });
  const rowCount = await rows.count();

  // --- The plants, before any figure is accepted --------------------------

  await page.waitForTimeout(600);
  await page.evaluate(() => globalThis.__mpDrain());

  await rows.first().click();
  await page.evaluate((ms) => globalThis.__mpBlockNextKey(ms), PLANT_BLOCK_MS);
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(700);
  const planted = await page.evaluate(() => globalThis.__mpDrain());

  const plants = {
    plantedMs: PLANT_BLOCK_MS,
    caughtByLoaf: (planted.longs ?? [])
      .filter((row) => row.entryType === "long-animation-frame")
      .map((row) => row.ms),
    caughtByLongtask: (planted.longs ?? [])
      .filter((row) => row.entryType === "longtask")
      .map((row) => row.ms),
    caughtByRafGap: (planted.gaps ?? []).filter(
      (gap) => gap >= PLANT_BLOCK_MS * 0.8,
    ),
    caughtByPressClock: (planted.keyPresses ?? [])
      .map((press) => press.toPaintedMs)
      .filter((ms) => ms >= PLANT_BLOCK_MS * 0.8),
  };
  plants.proved =
    plants.caughtByLoaf.length > 0 &&
    plants.caughtByRafGap.length > 0 &&
    plants.caughtByPressClock.length > 0;

  say(
    `  plants (${label}): block ${String(PLANT_BLOCK_MS)} ms — ` +
      `LoAF ${JSON.stringify(plants.caughtByLoaf)} ` +
      `longtask ${JSON.stringify(plants.caughtByLongtask)} ` +
      `rAF-gap ${JSON.stringify(plants.caughtByRafGap)} ` +
      `press-clock ${JSON.stringify(plants.caughtByPressClock)} ` +
      `PROVED ${String(plants.proved)}`,
  );

  // --- The live channel, proved before it is measured --------------------
  //
  // **Waited for rather than assumed** (Task 8.5.5). AC 7 asks for a held arrow
  // key *while a live batch arrives*, and `bars: 0` is the same output whether
  // the feed is quiet or the counter never attached — so on the arm that has a
  // provider at all, this waits for the first real `bars` frame and reports how
  // long it took. On the arm with no provider it is skipped, and the figure
  // that goes in the record is the honest zero.
  let liveProvedMs = null;
  if (waitForBars) {
    const from = Date.now();
    try {
      await page.waitForFunction(
        () => globalThis.__mpSeenBars() > 0,
        undefined,
        {
          timeout: 120_000,
        },
      );
      liveProvedMs = Date.now() - from;
    } catch {
      liveProvedMs = null;
    }
    say(
      `  live channel: first \`bars\` frame after ${String(liveProvedMs)} ms ` +
        `(null = none inside 120 s)`,
    );
  }

  // --- The calibrator's reference, in its own loop and after a settle ------

  await page.waitForTimeout(1_000);
  const referenceSamples = (
    await page.evaluate(() => globalThis.__mpCalibrate(30))
  ).slice(10);
  const reference = distribution(referenceSamples);

  // --- The holds ----------------------------------------------------------

  const rounds = [];

  for (let round = 1; round <= HOLD_ROUNDS; round += 1) {
    // Back to the top of the list by a press rather than by a reload: the arm's
    // whole subject is a reader moving through a timeline that is already on
    // screen, and a reload would measure a cold load instead.
    await rows.first().click();
    await page.waitForTimeout(500);
    await page.evaluate(() => globalThis.__mpDrain());

    const started = Date.now();
    await page.keyboard.down("ArrowDown");
    for (let press = 1; press < HOLD_PRESSES; press += 1) {
      await page.waitForTimeout(HOLD_INTERVAL_MS);
      // `press` rather than a second `down`: Playwright sends no auto-repeat of
      // its own, so the repeat is driven from here at the interval above.
      await page.keyboard.press("ArrowDown");
    }
    await page.keyboard.up("ArrowDown");
    await page.waitForTimeout(900);

    const drained = await page.evaluate(() => globalThis.__mpDrain());
    const drawn = await page.evaluate(() => {
      const chart = globalThis.document.querySelector(
        '[data-comparison="chart"]',
      );
      const paths = [...(chart?.querySelectorAll("path") ?? [])];
      return {
        chartWidth:
          chart === null
            ? null
            : Math.round(chart.getBoundingClientRect().width),
        paths: paths.length,
        dasharray: paths
          .map((path) => globalThis.getComputedStyle(path).strokeDasharray)
          .filter((value) => value !== "none" && value !== ""),
        pointsPerPath: paths.map(
          (path) => (path.getAttribute("d") ?? "").split("L").length,
        ),
        legend: [...(chart?.querySelectorAll("li") ?? [])].map((entry) =>
          (entry.textContent ?? "").trim(),
        ),
        absence:
          globalThis.document.querySelector('[data-comparison="absence"]')
            ?.textContent ?? null,
        focusedRow:
          globalThis.document.activeElement?.getAttribute("data-step-key") ??
          null,
      };
    });

    const pressesMs = (drained.keyPresses ?? [])
      .map((press) => press.toPaintedMs)
      .filter((ms) => typeof ms === "number");
    const pressClockMs = distribution(pressesMs);

    rounds.push({
      round,
      elapsedMs: Date.now() - started,
      pressCount: (drained.keyPresses ?? []).length,
      pressesMs,
      pressClockMs,
      gapsMs: distribution(drained.gaps ?? []),
      worstGapMs: Math.max(...(drained.gaps ?? [0]), 0),
      loafOver50: (drained.longs ?? [])
        .filter(
          (row) => row.entryType === "long-animation-frame" && row.ms > 50,
        )
        .map((row) => row.ms),
      longtaskOver50: (drained.longs ?? [])
        .filter((row) => row.entryType === "longtask" && row.ms > 50)
        .map((row) => row.ms),
      worstLoafMs: Math.max(
        ...(drained.longs ?? [])
          .filter((row) => row.entryType === "long-animation-frame")
          .map((row) => row.ms),
        0,
      ),
      liveBarsFrames: drained.frames?.bars ?? 0,
      // **Both counters, always** — a `bars` count of zero and a wrapper that
      // never attached are the same output, and the other count is what tells
      // them apart.
      liveOtherFrames: drained.frames?.other ?? 0,
      liveFrameTypes: drained.frames?.types ?? {},
      drawn,
    });

    const last = rounds[rounds.length - 1];
    say(
      `  ${label} hold ${String(round)}/${String(HOLD_ROUNDS)} — ` +
        `press-clock ${JSON.stringify(last.pressClockMs)} ` +
        `worst rAF gap ${String(last.worstGapMs)} ` +
        `worst LoAF ${String(last.worstLoafMs)} over50 ${JSON.stringify(last.loafOver50)} ` +
        `paths ${String(drawn.paths)} ${JSON.stringify(drawn.dasharray)} ` +
        `points ${JSON.stringify(drawn.pointsPerPath)} ` +
        `legend ${JSON.stringify(drawn.legend)} ` +
        `live frames ${JSON.stringify(last.liveFrameTypes)}`,
    );
  }

  // --- One long walk, so a live batch lands INSIDE the key activity -------
  //
  // **Because four three-second holds against a once-a-minute feed is a
  // coincidence rather than a measurement.** The arm above proved the channel
  // and measured the holds, and on every run so far zero batches happened to
  // land inside one — which says nothing at all about what a batch costs while
  // a reader is walking the list. This walks `Down`/`Up` continuously until a
  // real `bars` frame has arrived, and reports the frames of that stretch
  // alone.
  let duringLive = null;
  if (waitForBars) {
    const before = await page.evaluate(() => globalThis.__mpSeenBars());
    await rows.first().click();
    await page.evaluate(() => globalThis.__mpDrain());

    const until = Date.now() + 90_000;
    let seen = before;
    let presses = 0;
    while (Date.now() < until && seen === before) {
      await page.keyboard.press(presses % 10 < 5 ? "ArrowDown" : "ArrowUp");
      presses += 1;
      await page.waitForTimeout(HOLD_INTERVAL_MS);
      if (presses % 10 === 0)
        seen = await page.evaluate(() => globalThis.__mpSeenBars());
    }

    const drained = await page.evaluate(() => globalThis.__mpDrain());
    duringLive = {
      presses,
      barsFramesDuring: seen - before,
      frameTypes: drained.frames?.types ?? {},
      pressClockMs: distribution(
        (drained.keyPresses ?? [])
          .map((press) => press.toPaintedMs)
          .filter((ms) => typeof ms === "number"),
      ),
      worstGapMs: Math.max(...(drained.gaps ?? [0]), 0),
      loafOver50: (drained.longs ?? [])
        .filter(
          (row) => row.entryType === "long-animation-frame" && row.ms > 50,
        )
        .map((row) => row.ms),
      worstLoafMs: Math.max(
        ...(drained.longs ?? [])
          .filter((row) => row.entryType === "long-animation-frame")
          .map((row) => row.ms),
        0,
      ),
    };
    say(
      `  ${label} walk with a live batch — ${String(duringLive.presses)} presses, ` +
        `bars frames during ${String(duringLive.barsFramesDuring)} ` +
        `${JSON.stringify(duringLive.frameTypes)} ` +
        `press-clock ${JSON.stringify(duringLive.pressClockMs)} ` +
        `worst rAF gap ${String(duringLive.worstGapMs)} ` +
        `worst LoAF ${String(duringLive.worstLoafMs)} over50 ${JSON.stringify(duringLive.loafOver50)}`,
    );
  }

  const calibratorSamples = await page.evaluate(() =>
    globalThis.__mpCalibrate(20),
  );
  const closing = await page.evaluate(() => globalThis.__mpDrain());

  await page.close();
  await context.close();

  // Pooled over every round, which is the figure AC 7 is about: *no routine
  // frame* is a claim over all of them rather than over the best one.
  const everyPress = rounds.flatMap((row) => row.pressesMs);

  return {
    label,
    origin,
    visibility,
    viewport,
    scale,
    barsPerSeries: 1_950 * scale,
    rowCount,
    plants,
    liveProvedMs,
    duringLive,
    pageErrors: pageErrors.slice(0, 8),
    barsRequested: [...new Set(asked)],
    rounds,
    worstGapMs: Math.max(...rounds.map((row) => row.worstGapMs), 0),
    worstLoafMs: Math.max(...rounds.map((row) => row.worstLoafMs), 0),
    framesOver50: rounds.flatMap((row) => row.loafOver50),
    pressClockMs: distribution(everyPress),
    pressClockP50s: rounds.map((row) => row.pressClockMs?.p50 ?? null),
    pressClockMaxes: rounds.map((row) => row.pressClockMs?.max ?? null),
    pressCount: rounds.reduce((total, row) => total + row.pressCount, 0),
    liveBarsFrames: rounds.reduce(
      (total, row) => total + row.liveBarsFrames,
      0,
    ),
    liveOtherFrames: rounds.reduce(
      (total, row) => total + row.liveOtherFrames,
      0,
    ),
    sockets: closing.frames?.sockets ?? [],
    calibratorReference: reference,
    calibrator: distribution(calibratorSamples),
    calibratorScreen:
      reference === null
        ? null
        : screen(calibratorSamples, {
            reference: reference.p50,
            band: CALIBRATOR_BAND,
          }),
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
// The store is the figure here: five of the seven tools refuse permanently
// against a store with no bars, so `marketpulse_bare` would measure five
// refusals and two empty counts arriving quickly. `provider=none` is what makes that safe —
// `index.ts` hangs Story 3.8's live bar writer off any configured stream, and
// `startProductionPair` refuses the unsafe combination by name.
const pair = await startProductionPair({
  provider: liveFeed ? "fixture" : "none",
  databaseName: liveFeed ? "marketpulse_bare" : "marketpulse",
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

  if (!onlyHeld) {
    const local = await runArm({
      browser,
      origin: pair.frontendOrigin,
      label: "local",
      presses: PRESSES,
      plant: true,
    });
    summary.arms.push(local);
  } else {
    say("   skipped (--only-held)");
  }

  // --- 3b. The held arrow key on the workspace route (Task 8.5.5) --------

  say(
    `\n3b. A held \`Down\` through the timeline on /investigations/:id — ` +
      `${String(HOLD_ROUNDS)} holds of ${String(HOLD_PRESSES)} presses at ` +
      `${String(HOLD_INTERVAL_MS)} ms\n`,
  );

  const investigationId = await startInvestigation(
    pair.backendOrigin,
    HOLD_SUBJECT,
  );
  say(`   investigation ${String(investigationId)} (${HOLD_SUBJECT})`);

  // Let every step finish, so each row carries its own claim and a held arrow
  // crosses the real mixture of chartable and non-chartable kinds rather than
  // rows that have not reported yet.
  await new Promise((done) => setTimeout(done, 4_000));

  summary.held = [];

  for (const [label, scale] of HOLD_SCALES) {
    const arm = await runHeldArrowArm({
      browser,
      origin: pair.frontendOrigin,
      investigationId,
      label,
      scale,
      subject: HOLD_SUBJECT,
      viewport: VIEWPORT,
      waitForBars: liveFeed,
    });
    summary.held.push(arm);
  }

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

for (const arm of summary.held ?? []) {
  say(
    `\nheld-arrow (${arm.label}) — ${String(arm.barsPerSeries)} bars a series, ` +
      `${String(arm.rowCount)} rows, ${String(arm.pressCount)} presses on ${arm.origin}`,
  );
  say(`  press clock ms   ${JSON.stringify(arm.pressClockMs)}`);
  say(`  per-hold p50s    ${JSON.stringify(arm.pressClockP50s)}`);
  say(`  per-hold maxima  ${JSON.stringify(arm.pressClockMaxes)}`);
  say(
    `  worst rAF gap    ${String(arm.worstGapMs)} ms; worst LoAF ${String(arm.worstLoafMs)} ms; ` +
      `frames over 50 ms ${JSON.stringify(arm.framesOver50)}`,
  );
  say(`  bars requested   ${JSON.stringify(arm.barsRequested)}`);
  say(
    `  last drawn       ${JSON.stringify(arm.rounds[arm.rounds.length - 1]?.drawn ?? null)}`,
  );
  say(
    `  live frames      bars ${String(arm.liveBarsFrames)}, other ${String(arm.liveOtherFrames)} ` +
      `on ${JSON.stringify(arm.sockets)}`,
  );
  say(
    `  calibrator       ref ${JSON.stringify(arm.calibratorReference)} ` +
      `after ${JSON.stringify(arm.calibrator)} ` +
      `discarded ${String(arm.calibratorScreen?.discarded ?? "?")}`,
  );
  say(
    `  plants proved    ${String(arm.plants.proved)}; first live bars frame ` +
      `${String(arm.liveProvedMs)} ms`,
  );
  if (arm.pageErrors.length > 0)
    say(`  PAGE ERRORS      ${JSON.stringify(arm.pageErrors)}`);
}

say(
  `\nLoad ${String(loadBefore.average)} before, ${String(summary.load.after.average)} after ` +
    `(ceiling ${String(loadBefore.ceiling)}, ${String(loadBefore.cores)} cores).`,
);
say(`Written to ${file.replace(`${REPO_ROOT}/`, "")}\n`);
