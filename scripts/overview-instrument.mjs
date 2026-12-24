// **The instrument Story 4.8's figures come out of — Task 4.8.1.**
//
// Not a gate, not a spec, not a `pnpm verify` step. It is loaded by
// `scripts/prove-instrument.mjs` (which proves every channel against a planted
// effect) and by Tasks 4.8.2–4.8.6, which take this story's figures through it.
// Loading it needs no network, no credentials and no database; *running* a pair
// through it needs a built tree.
//
// ## Why it exists at all, which is one sentence
//
// **A `long-animation-frame` entry only exists above 50 ms, so zero observed
// and the observer is broken are the same output.** That cost Task 3.9.9 a
// task. Everything below is written around that sentence: every channel is
// provable against a planted effect, and every arm that cannot prove its
// subject moved reports **nothing** rather than zero.
//
// ## The five things this carries that no earlier instrument did
//
// 1. **A production-build pair, asserted rather than assumed.** `pnpm e2e`
//    drives the origin `CORS_ORIGIN` names, which is the **dev** server —
//    `scripts/pair-addresses.mjs` argues that at length and it is correct, so
//    a production-build figure cannot come through the gated suite. The recipe
//    is Task 3.6.4/3.6.5's: `vite preview` on the built artefact, the backend's
//    `dist/index.js` with `CORS_ORIGIN` repointed. `assertProductionBuild()`
//    reads the served HTML and refuses a dev server by its own fingerprint,
//    because "I thought I was on the preview" is not a recoverable mistake —
//    every figure taken that way is wrong in the comfortable direction.
// 2. **A load ceiling that REFUSES.** Story 4.5's hand-off records three
//    whole-suite runs failing 3, then 5, then 7, every failure a 30 s timeout
//    with **zero** assertion failures, at load 23–33 on 8 cores — *the machine
//    could not execute it, and those two look identical from a terminal.* A
//    figure that was never allowed to be taken cannot be quoted.
// 3. **A calibrator sampled beside every measurement**, so contention that
//    arrives *mid-run* is detected rather than averaged in. Nothing in this
//    repository has ever done that.
// 4. **A repaint target that is named and found, or nothing.** The old
//    instrument's `document.querySelector("table") ?? document.body` is a
//    silent downgrade to an element the masthead clock mutates every second.
//    There is no fallback here.
// 5. **A socket wrapper that checks it is still the wrapper.** Task 4.5.8's
//    first draft was silently overwritten by Playwright's own `WebSocket` and
//    reported n = 0.
//
// ## Two rules inherited from measured defects, obeyed here by construction
//
// **Count by URL, never by event** (Task 3.11.2): a browser page holds sockets
// that are not this product's — on a dev page two of three are Vite's HMR —
// and a number with no URL beside it cannot tell them apart.
//
// **Drain a page buffer with `splice` IN PLACE** (2026-09-25): the page
// instrument closes over the array it pushes into, so rebinding the global to a
// fresh array leaves the wrapper filling an array nobody reads, and the
// instrument reports a silent socket on a healthy connection.

import { spawn } from "node:child_process";
import { resolve } from "node:path";
import process from "node:process";

import { loadRatio } from "./heavy-job.mjs";

const REPO_ROOT = resolve(import.meta.dirname, "..");

/**
 * The load ceiling, as a ratio of the one-minute average to the core count.
 *
 * **Derived from two measurements rather than chosen.** The known-good end is
 * Task 3.6.5, whose production-build figures were taken with *"load average
 * under 6 throughout"* on 8 cores — ratio **0.75**. The known-bad end is Story
 * 4.5's hand-off: 23–33 on 8 cores, ratio **2.9–4.1**, where a whole suite
 * failed a different random set of tests with zero assertion failures. `1.0` is
 * one runnable thread per core: above the band this repository's best figures
 * were taken in, and a third of the way to the band that destroyed a suite.
 *
 * `scripts/run-e2e.mjs` *warns* at 0.7 and argues that a refusal on somebody
 * else's browser is a gate people route around. That argument holds for a
 * pass/fail suite and does not hold here: a corrupted assertion is red, and a
 * corrupted **figure** is a plausible number that gets published.
 */
export const LOAD_CEILING = 1.0;

/**
 * Refuse to measure anything on a machine that cannot execute the measurement.
 *
 * Returns a result rather than exiting — `resolvePairAddresses()`'s shape, and
 * for its reason: the script decides what a refusal reads like. The ceiling is
 * returned with the reading so that any figure taken under a **raised** ceiling
 * carries the raise in its own transcript.
 *
 * @param {{ ceiling?: number }} [options]
 */
export async function readMachineLoad(options = {}) {
  const ceiling = options.ceiling ?? LOAD_CEILING;
  const { ratio, cores } = await loadRatio();
  const average = ratio * cores;

  return {
    ok: ratio <= ceiling,
    ceiling,
    ratio: Number(ratio.toFixed(3)),
    average: Number(average.toFixed(2)),
    cores,
    message:
      `Load average ${average.toFixed(2)} across ${String(cores)} cores ` +
      `(ratio ${ratio.toFixed(3)}) against a ceiling of ${ceiling.toFixed(2)}.`,
  };
}

// --- The pair, which is not the gated suite -------------------------------
//
// **Its own two ports and its own artefact, which is a change to the
// 3.6.4/3.6.5 recipe rather than a restatement of it.** That recipe uses 4173
// and 3000, so following it requires tearing down a running `pnpm dev` — and
// five tasks in this story need this pair. Worse, `VITE_API_BASE_URL` is
// substituted at **build time**, so a harness on a second backend port cannot
// reuse `apps/frontend/dist`: it has to build its own, which it does, into
// `.capture/instrument/dist` rather than over the artefact `pnpm invariants`
// reads.
//
// The build is also the stronger evidence for Done-when 1: the harness does
// not *believe* it is driving a production build, it produced one in this run
// and then read the fingerprint back off the wire.

const PREVIEW_PORT = 4273;
const PREVIEW_ORIGIN = `http://localhost:${String(PREVIEW_PORT)}`;
const BACKEND_PORT = 3100;
const BACKEND_ORIGIN = `http://127.0.0.1:${String(BACKEND_PORT)}`;
const BUILD_DIR = resolve(REPO_ROOT, ".capture/instrument/dist");

/**
 * The store the harness drives, and why it is not the developer's own.
 *
 * **The 3.6.4/3.6.5 recipe is no longer safe as written, and that is a
 * falsification rather than a preference.** Those figures were taken on
 * 2026-09-22; Story 3.8 shipped the live bar writer on **2026-09-23**, and
 * `index.ts` hangs it off *any* configured stream. So
 * `MARKET_DATA_PROVIDER=fixture` against `DATABASE_NAME=marketpulse` now
 * writes **synthetic minute bars into the developer's own store**, at 518
 * securities a minute, for as long as the measurement runs — invisible while
 * it happens and indistinguishable from real bars afterwards.
 *
 * So: the provider defaults to `none` (no stream, no writer, no pollution),
 * and asking for a stream requires naming a store that is not the primary
 * one. `pnpm store:bare` builds `marketpulse_bare`, which is also CI's shape.
 */
const SAFE_STORE = "marketpulse_bare";
const PRIMARY_STORE = "marketpulse";

/** Is anything already listening there? */
async function isListening(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(1_500) });
    return true;
  } catch {
    return false;
  }
}

async function waitFor(url, label, timeoutMs = 30_000) {
  const until = Date.now() + timeoutMs;

  while (Date.now() < until) {
    if (await isListening(url)) return true;
    await new Promise((done) => setTimeout(done, 250));
  }

  throw new Error(
    `${label} never answered ${url} within ${String(timeoutMs)} ms`,
  );
}

/**
 * Prove the frontend being served is the **built** artefact.
 *
 * The fingerprint is Vite's own and is not a heuristic: the dev server injects
 * `/@vite/client` into every document and serves `/src/main.tsx` as a module,
 * and `vite build` emits neither — it emits one hashed `/assets/index-*.js`.
 * So the two are told apart by the bytes the server sends rather than by which
 * command somebody believes they ran.
 */
export async function assertProductionBuild(origin) {
  const response = await fetch(origin, { signal: AbortSignal.timeout(5_000) });
  const html = await response.text();

  const devClient = html.includes("/@vite/client");
  const devEntry = html.includes("/src/main.tsx");
  const bundle =
    /\/assets\/(index-[A-Za-z0-9_-]+\.js)/u.exec(html)?.[1] ?? null;

  if (devClient || devEntry || bundle === null) {
    throw new Error(
      `${origin} is NOT serving a production build — ` +
        `@vite/client=${String(devClient)} /src/main.tsx=${String(devEntry)} ` +
        `bundle=${String(bundle)}. Every figure from a dev server is wrong in ` +
        "the comfortable direction; run `pnpm build` and use startProductionPair().",
    );
  }

  const asset = await fetch(`${origin}/assets/${bundle}`, {
    signal: AbortSignal.timeout(10_000),
  });
  const bytes = (await asset.arrayBuffer()).byteLength;

  return {
    origin,
    bundle,
    bundleBytes: bytes,
    devClient: false,
    devEntry: false,
  };
}

/**
 * Prove the Storybook being driven is the **built** workshop.
 *
 * **A second, separately named and separately proved detector rather than a
 * loosened regex** — Story 6.1's acceptance criterion 5, and Task 6.1.2's
 * named instrument fix. {@link assertProductionBuild} is keyed on
 * `/assets/index-*.js`, which is `vite build`'s entry fingerprint for the
 * **application**; a `storybook build` emits no such file, so pointing that
 * function at a built Storybook refuses a perfectly good artefact, and
 * loosening its regex until both pass would leave one function that cannot say
 * which of the two it is looking at.
 *
 * The fingerprint is Storybook's own and is not a heuristic. Recorded from both
 * ends on 2026-10-30, rather than inferred:
 *
 * ```
 * # storybook dev -p 6016 --no-open, then curl http://localhost:6016/iframe.html
 * window.CONFIG_TYPE = 'DEVELOPMENT';
 * <script type="module" src="/@vite/client"
 *   (no assets/iframe-*.js anywhere in the document)
 *
 * # storybook build, then apps/frontend/storybook-static/iframe.html
 * window.CONFIG_TYPE = 'PRODUCTION';
 * ./assets/iframe-BDppRiLe.js        45 bytes — a re-export stub
 * ./assets/iframe-BFxUIUj8.js   1,159,176 bytes — the workshop itself
 *   (no @vite/client anywhere in the document)
 * ```
 *
 * So the two are told apart by **three independent conjuncts** — the builder's
 * own declared mode, the dev client's presence, and a hashed entry chunk — and
 * any one of them disagreeing is a refusal. Three rather than one because this
 * is the figure-corrupting mistake that is not recoverable: a dev server serves
 * unminified modules through an on-demand transform, and **every frame-rate
 * figure taken that way is wrong in the comfortable direction.**
 *
 * `iframe.html` rather than `index.html`, and that is the whole target: the
 * manager shell at `index.html` renders the sidebar and an iframe, and the story
 * — the thing being measured — runs in the inner document. `pnpm probe` already
 * drives `iframe.html?id=…&viewMode=story` for the same reason.
 */
export async function assertStorybookBuild(origin) {
  const url = `${origin.replace(/\/+$/u, "")}/iframe.html`;
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  const html = await response.text();

  const devClient = html.includes("/@vite/client");
  const configType =
    /window\.CONFIG_TYPE\s*=\s*'([A-Z]+)'/u.exec(html)?.[1] ?? null;

  // **Every match, not the first.** Measured 2026-10-30: a built Storybook's
  // `iframe.html` names TWO `assets/iframe-*.js`, and the first is a **45-byte**
  // re-export stub in front of a 1,159,176-byte chunk. Taking `[0]` reported
  // the artefact at `0 KiB`, which is a fingerprint that passes while printing
  // a figure nobody can use — and a size printed beside a verdict is read as
  // the verdict's evidence.
  const bundles = [
    ...new Set(
      [...html.matchAll(/\.?\/assets\/(iframe-[A-Za-z0-9_-]+\.js)/gu)].map(
        (match) => match[1],
      ),
    ),
  ];

  if (devClient || configType !== "PRODUCTION" || bundles.length === 0) {
    throw new Error(
      `${url} is NOT a built Storybook — ` +
        `@vite/client=${String(devClient)} CONFIG_TYPE=${String(configType)} ` +
        `bundles=${JSON.stringify(bundles)}. A dev server serves unminified modules ` +
        "through an on-demand transform, so every frame-rate figure taken that way is " +
        "wrong in the comfortable direction; run `pnpm --filter @marketpulse/frontend " +
        "storybook:build` and serve `storybook-static/`.",
    );
  }

  let bytes = 0;

  for (const name of bundles) {
    const asset = await fetch(`${origin.replace(/\/+$/u, "")}/assets/${name}`, {
      signal: AbortSignal.timeout(10_000),
    });
    bytes += (await asset.arrayBuffer()).byteLength;
  }

  return {
    origin,
    iframe: url,
    bundle: bundles.join(" + "),
    bundles,
    bundleBytes: bytes,
    configType,
    devClient: false,
  };
}

/** Run a command to completion, or throw with its output. */
async function run(command, args, cwd, env) {
  const child = spawn(command, args, {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    env,
  });
  const output = [];

  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => output.push(chunk));
  }

  const code = await new Promise((done) => child.on("close", done));

  if (code !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} exited ${String(code)}\n${output.join("")}`,
    );
  }

  return output.join("");
}

/**
 * Build the frontend the harness will serve, pointed at the harness's backend.
 *
 * `--outDir` rather than the package's own `dist/`: one `pnpm invariants` check
 * reads `apps/frontend/dist/`, and an instrument that overwrites the artefact a
 * gate reads is a gate measuring the instrument.
 */
export async function buildHarnessFrontend(options = {}) {
  const say =
    options.quiet === true ? () => {} : (line) => process.stdout.write(line);
  const started = Date.now();

  await run(
    "pnpm",
    ["exec", "vite", "build", "--outDir", BUILD_DIR, "--emptyOutDir"],
    resolve(REPO_ROOT, "apps/frontend"),
    { ...process.env, VITE_API_BASE_URL: BACKEND_ORIGIN },
  );

  say(
    `  built ${BUILD_DIR.replace(`${REPO_ROOT}/`, "")} in ` +
      `${String(((Date.now() - started) / 1000).toFixed(1))} s ` +
      `(VITE_API_BASE_URL=${BACKEND_ORIGIN})\n`,
  );

  return BUILD_DIR;
}

/**
 * Start the production-build pair, and say so in its own output.
 *
 * It refuses rather than co-existing with anything on its own two ports, and
 * it refuses a live stream against the primary store. **CORS is not access
 * control** — a wrong allowlist answers 200 and the *browser* refuses, so a
 * harness sharing a port with `pnpm dev` would measure a page whose every API
 * call fails with nothing wrong in any server log.
 *
 * @param {{ provider?: string, databaseName?: string, build?: boolean, quiet?: boolean }} [options]
 */
export async function startProductionPair(options = {}) {
  const provider = options.provider ?? "none";
  const databaseName = options.databaseName ?? SAFE_STORE;
  const say =
    options.quiet === true ? () => {} : (line) => process.stdout.write(line);

  if (provider !== "none" && databaseName === PRIMARY_STORE) {
    throw new Error(
      `MARKET_DATA_PROVIDER=${provider} against DATABASE_NAME=${PRIMARY_STORE} would write ` +
        "SYNTHETIC minute bars into the developer's own store: `index.ts` hangs Story 3.8's " +
        "live bar writer off any configured stream, at 518 securities a minute, and a stored " +
        "fixture bar is indistinguishable from a real one afterwards. Name another store — " +
        "`pnpm store:bare` builds `marketpulse_bare`.",
    );
  }

  for (const [url, what] of [
    [`${BACKEND_ORIGIN}/health`, "a backend"],
    [PREVIEW_ORIGIN, "a frontend"],
  ]) {
    if (await isListening(url)) {
      throw new Error(
        `${what} is already listening on ${url}, which is the harness's own port. ` +
          "A previous run did not shut down; kill it and try again.",
      );
    }
  }

  if (options.build !== false)
    await buildHarnessFrontend({ quiet: options.quiet });

  const children = [];

  const backend = spawn(process.execPath, ["apps/backend/dist/index.js"], {
    cwd: REPO_ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      PORT: String(BACKEND_PORT),
      // Repointed at the preview, which is the whole point of the recipe.
      CORS_ORIGIN: PREVIEW_ORIGIN,
      DATABASE_NAME: databaseName,
      MARKET_DATA_PROVIDER: provider,
      NON_LIVE_MARKET_DATA: "permitted",
      LOG_LEVEL: "warn",
    },
  });
  children.push({ name: "backend", child: backend });

  const preview = spawn(
    "pnpm",
    [
      "exec",
      "vite",
      "preview",
      "--outDir",
      BUILD_DIR,
      "--port",
      String(PREVIEW_PORT),
      "--strictPort",
    ],
    {
      cwd: resolve(REPO_ROOT, "apps/frontend"),
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    },
  );
  children.push({ name: "preview", child: preview });

  const log = [];

  for (const { name, child } of children) {
    for (const stream of [child.stdout, child.stderr]) {
      stream?.setEncoding("utf8");
      stream?.on("data", (chunk) => {
        log.push(`[${name}] ${chunk.trimEnd()}`);
      });
    }
  }

  const stop = async () => {
    for (const { child } of children) child.kill("SIGTERM");
    await new Promise((done) => setTimeout(done, 400));
    reap();
  };

  // **However this process ends, including the ways it cannot handle.** A
  // measured defect of this very harness: a run piped into `head` died of
  // SIGPIPE mid-proof and left both children listening, so the **next** run
  // refused its own ports and read as a configuration fault. `exit` covers the
  // ordinary path and every `process.exit()`; the signals are the ones that
  // reach a script from a terminal, and each re-raises so the shell still sees
  // the signal's own code.
  function reap() {
    for (const { child } of children) {
      if (child.exitCode === null) child.kill("SIGKILL");
    }
  }

  process.on("exit", reap);

  // **The handler removes itself before re-raising, and the first version did
  // not.** `process.kill(process.pid, signal)` with a listener still installed
  // re-enters the handler, which re-raises, which re-enters: a `SIGTERM` to a
  // run of this harness produced a process spinning at **100% of a core**
  // which only `SIGKILL` could end, and it held both child ports so the next
  // run refused its own addresses and read as a configuration fault.
  // Found 2026-10-09 by Task 4.8.4, by sending one.
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGPIPE"]) {
    const onSignal = () => {
      process.off(signal, onSignal);
      reap();
      process.kill(process.pid, signal);
    };
    process.on(signal, onSignal);
  }

  try {
    await waitFor(`${BACKEND_ORIGIN}/health`, "the backend");
    await waitFor(PREVIEW_ORIGIN, "vite preview");
    const build = await assertProductionBuild(PREVIEW_ORIGIN);

    say(
      `  pair up — PRODUCTION BUILD\n` +
        `    frontend ${PREVIEW_ORIGIN} (vite preview, ${build.bundle}, ` +
        `${String(Math.round(build.bundleBytes / 1024))} KiB)\n` +
        `    backend  ${BACKEND_ORIGIN} (dist/index.js, provider=${provider}, ` +
        `store=${databaseName}, CORS_ORIGIN=${PREVIEW_ORIGIN})\n`,
    );

    return {
      frontendOrigin: PREVIEW_ORIGIN,
      backendOrigin: BACKEND_ORIGIN,
      provider,
      databaseName,
      build,
      log,
      stop,
    };
  } catch (error) {
    await stop();
    throw new Error(`${String(error)}\n${log.slice(-20).join("\n")}`, {
      cause: error,
    });
  }
}

// --- The page-side instrument ---------------------------------------------

/**
 * The default configuration, per route.
 *
 * **`main` rather than `table` or `body`, and that is Task 4.8.1's named
 * defect.** `scripts/session-sitting.mjs` stamps a repaint against
 * `document.querySelector("table") ?? document.body`; there is **no `<table>`
 * on `/`** — `BreadthLedger` says so in as many words — so on `/` that
 * silently observes `document.body`, **where the masthead clock mutates text
 * every second**. Every `painted` figure taken on `/` that way is a race
 * between the frame and the clock tick.
 *
 * `<main>` is the repair and it is one element on all five routes: `App`
 * renders the router's outlet inside it, and both surfaces that tick on a
 * timer — `MarketClock` in the masthead and the status bar in `AppFooter` —
 * are **outside** it. `prove-instrument.mjs` measures that rather than
 * asserting it: five quiet seconds, no frames, mutations on `main` against
 * mutations on `body`.
 */
export const REPAINT_TARGET = "main";

const DEFAULTS = {
  repaintSelector: REPAINT_TARGET,
  valueSelectors: [],
  /**
   * The calibrator's fixed cost.
   *
   * **Sized by measurement, and the first size was wrong.** 200,000
   * iterations of `Math.sqrt` came back at **0.2 ms** on this machine — at
   * Chromium's own 0.1 ms timer quantisation, so the quiet distribution was
   * `{p50 0.2, p95 0.3, max 0.4, min 0}` and a 1.6× band discarded **25 of 60
   * quiet samples**. Worse, the loaded arm read *lower* than the quiet one,
   * because the loop was still being warmed by the JIT. 2,000,000 lands at a
   * couple of milliseconds — two orders of magnitude above the quantisation,
   * and still small enough to sample beside every burst without becoming the
   * thing being measured. **Fixed, never tuned at startup**: a calibrator whose
   * work is sized to the machine measures nothing about the machine.
   */
  calibratorIterations: 2_000_000,
  /** How long to wait for the repaint target to exist before reporting nothing. */
  attachTimeoutMs: 15_000,
  /** The planted block for the observer's self-test. Above 50 ms by a margin. */
  selfTestBlockMs: 120,
  /** When the self-test window closes and acceptance begins. */
  selfTestCloseMs: 1_500,
};

/**
 * The page-side instrument, as source for `addInitScript`.
 *
 * Installed **before navigation**, so it wraps the socket the application
 * itself opens rather than a second one, and so the React DevTools hook exists
 * before React looks for it.
 *
 * @param {Partial<typeof DEFAULTS>} [options]
 */
export function pageInstrument(options = {}) {
  const config = JSON.stringify({ ...DEFAULTS, ...options });

  return `(() => {
  const CONFIG = ${config};

  // Four buffers, each drained with \`splice\` in place. Rebinding any of them
  // would leave the producers below filling an array nobody reads — the
  // 2026-09-25 defect, which reported a silent socket on a healthy connection
  // and survived a rehearsal recorded as clean.
  const rows = [];
  const gaps = [];
  const commits = [];

  const note = (row) => {
    rows.push({ now: Math.round(performance.now() * 10) / 10, wall: Date.now(), ...row });
  };

  // --- \`document.visibilityState\`, which decides whether anything below means
  // anything. A tab driven over CDP can report \`hidden\`, which pauses
  // \`requestAnimationFrame\` and makes every figure small, plausible and
  // meaningless (Epic 14's own warning). Recorded in the page AND asserted from
  // Node, because the two can disagree about when.
  note({ kind: "visibility", state: document.visibilityState });
  document.addEventListener("visibilitychange", () => {
    note({ kind: "visibility", state: document.visibilityState });
  });

  // --- Channel 1: the long-frame observer, with its self-test ---------------
  //
  // \`buffered: false\`, which is Task 3.6.5's trap: buffered returns the cold
  // load into a measurement about something else, and on this page that is a
  // known 50–76 ms task arriving as a regression somebody else caused.
  //
  // **Unit corrected 2026-10-09 by Task 4.8.8**: the thing that would arrive is
  // a **frame** of 62.8–77.4 ms rather than a task of 50–76, because the
  // \`longtask\` channel no longer sees it (0 of 10 loads, where 2026-09-22 read
  // 50–56 ms on 7 of 10). The trap is unchanged and the LoAF channel is now the
  // one it applies to.
  let selfTestOver = false;
  let selfTestEntries = 0;
  let worstSelfTest = 0;

  const observeType = (type) => {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const scripts = entry.scripts ?? [];
          if (!selfTestOver) {
            selfTestEntries += 1;
            worstSelfTest = Math.max(worstSelfTest, entry.duration);
          }
          note({
            kind: "long",
            entryType: entry.entryType,
            ms: Math.round(entry.duration * 10) / 10,
            startTime: Math.round(entry.startTime * 10) / 10,
            scriptMs: Math.round(scripts.reduce((t, s) => t + s.duration, 0) * 10) / 10,
            invokers: scripts.map((s) => s.invoker ?? s.name ?? "?").slice(0, 4),
            // **Tagged, and excluded from every acceptance figure.** Counting
            // the self-test's own 120 ms block would put a figure this
            // instrument CAUSED into the number being published.
            selfTest: !selfTestOver,
          });
        }
      });
      observer.observe({ type, buffered: false });
      return true;
    } catch (error) {
      note({ kind: "observer-failed", type, why: String(error) });
      return false;
    }
  };

  const loaf = observeType("long-animation-frame");
  const longtask = observeType("longtask");

  requestAnimationFrame(() => {
    const until = performance.now() + CONFIG.selfTestBlockMs;
    while (performance.now() < until) { /* deliberately blocking */ }
  });

  setTimeout(() => {
    // A counter rather than a scan of \`rows\`, because \`rows\` is drained: a
    // scan would read an empty buffer and report an unproved observer on a
    // working one, which is the same class of failure as the thing this
    // channel exists to catch.
    note({
      kind: "observer",
      proved: selfTestEntries > 0 && worstSelfTest >= CONFIG.selfTestBlockMs * 0.5,
      entries: selfTestEntries,
      worstMs: Math.round(worstSelfTest * 10) / 10,
      plantedMs: CONFIG.selfTestBlockMs,
      loaf,
      longtask,
    });
    selfTestOver = true;
  }, CONFIG.selfTestCloseMs);

  // --- Channel 2: a continuous rAF-gap recorder ----------------------------
  //
  // Epic 14's prescribed method, and it is what tells *one task over the line*
  // from *the page spent 80 ms not painting*. It runs for the life of the page
  // rather than per burst, so a gap that straddles a burst boundary is still in
  // the record.
  let lastFrame = null;
  const onAnimationFrame = (stamp) => {
    if (lastFrame !== null) gaps.push(Math.round((stamp - lastFrame) * 10) / 10);
    lastFrame = stamp;
    requestAnimationFrame(onAnimationFrame);
  };
  requestAnimationFrame(onAnimationFrame);

  // --- Channel 3: a script clock per burst ---------------------------------
  //
  // A burst opens when a frame lands (or when a plant opens one) and its script
  // clock is the **remainder of the task that delivered it**: a \`MessageChannel\`
  // message posted at the stamp cannot run until the current task finishes, so
  // \`now - t0\` in its handler is the decode, the reducer and any synchronous
  // render that followed. That is the one figure LoAF structurally cannot give,
  // because LoAF has no entry below 50 ms — which is the whole of why this
  // channel exists beside channel 1 rather than inside it.
  const endOfTask = new MessageChannel();
  const awaiting = [];
  let burstSeq = 0;

  endOfTask.port1.onmessage = () => {
    const burst = awaiting.shift();
    if (burst === undefined) return;
    note({
      kind: "burst-task",
      id: burst.id,
      label: burst.label,
      t0: burst.t0,
      taskMs: Math.round((performance.now() - burst.t0) * 10) / 10,
    });
    // --- The calibrator, sampled BESIDE every measurement.
    note({ kind: "calibrator", id: burst.id, ms: calibrate() });
  };

  const openBurst = (label, detail) => {
    burstSeq += 1;
    const t0 = Math.round(performance.now() * 10) / 10;
    note({ kind: "burst", id: burstSeq, label, t0, detail });
    awaiting.push({ id: burstSeq, label, t0 });
    endOfTask.port2.postMessage(0);
    return burstSeq;
  };

  // --- Channel 4: a commit counter on React's own hook ---------------------
  //
  // Production React still calls \`onCommitFiberRoot\` on every commit — the
  // built bundle reads \`isDisabled\`, \`supportsFiber\` and \`inject\` and then
  // calls it, which is why this has to be installed before navigation. Any real
  // hook already present is wrapped rather than replaced.
  const existing = globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  let commitCount = 0;
  const renderers = existing?.renderers ?? new Map();
  let nextRendererId = 1;

  globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    ...(existing ?? {}),
    isDisabled: false,
    supportsFiber: true,
    renderers,
    checkDCE: () => {},
    inject: (internals) => {
      const id = nextRendererId; nextRendererId += 1;
      renderers.set(id, internals);
      try { existing?.inject?.(internals); } catch { /* theirs, not ours */ }
      return id;
    },
    onCommitFiberRoot: (...args) => {
      commitCount += 1;
      commits.push(Math.round(performance.now() * 10) / 10);
      try { existing?.onCommitFiberRoot?.(...args); } catch { /* theirs */ }
    },
    onPostCommitFiberRoot: (...args) => {
      try { existing?.onPostCommitFiberRoot?.(...args); } catch { /* theirs */ }
    },
    onCommitFiberUnmount: (...args) => {
      try { existing?.onCommitFiberUnmount?.(...args); } catch { /* theirs */ }
    },
  };

  // --- The calibrator ------------------------------------------------------
  let sink = 0;
  const calibrate = () => {
    const t = performance.now();
    let x = 0;
    for (let i = 0; i < CONFIG.calibratorIterations; i += 1) x += Math.sqrt(i);
    sink += x;
    return Math.round((performance.now() - t) * 100) / 100;
  };
  // **Warm the JIT before anything is published.** Unwarmed, the first samples
  // are the slowest and the loaded arm can read lower than the quiet one — which
  // is what the first run of this instrument actually did.
  for (let i = 0; i < 12; i += 1) calibrate();

  globalThis.__mpCalibrate = (n) => {
    const samples = [];
    for (let i = 0; i < n; i += 1) samples.push(calibrate());
    return samples;
  };

  // **The second half of the calibrator: a fixed SCHEDULING cost.** A compute
  // loop measures throughput on the core the renderer is already holding; what
  // contention actually does to a browser is delay the message loop, which is
  // also what the 30 s timeouts that destroyed Story 4.5's run were made of.
  // One \`setTimeout(…, 0)\` hop is a fixed unit of that.
  globalThis.__mpCalibrateSchedule = async (n) => {
    const samples = [];
    for (let i = 0; i < n; i += 1) {
      const t = performance.now();
      await new Promise((done) => setTimeout(done, 0));
      samples.push(Math.round((performance.now() - t) * 100) / 100);
    }
    return samples;
  };
  globalThis.__mpSink = () => sink;

  // --- The DOM check: did the thing under test actually change? ------------
  //
  // **No fallback.** The old instrument's \`?? document.body\` is a silent
  // downgrade to an element the clock mutates every second, and an arm that
  // cannot prove its subject changed must report *nothing* rather than zero.
  let mutations = 0;
  let attachedTo = null;
  const values = new Map();

  const sampleValues = () => {
    for (const selector of CONFIG.valueSelectors) {
      const seen = values.get(selector) ?? new Set();
      for (const element of document.querySelectorAll(selector)) {
        seen.add((element.textContent ?? "").trim());
      }
      values.set(selector, seen);
    }
  };

  const attach = (selector, label) => {
    const target = document.querySelector(selector);
    if (target === null) return false;
    attachedTo = selector;
    note({ kind: "repaint-target", selector, tag: target.tagName.toLowerCase(), label });
    sampleValues();
    new MutationObserver((records) => {
      mutations += records.length;
      sampleValues();
      note({ kind: "mutation", selector, records: records.length });
    }).observe(target, { childList: true, subtree: true, characterData: true });
    return true;
  };

  const tryAttach = (deadline) => {
    if (attach(CONFIG.repaintSelector, "repaint")) return;
    if (Date.now() > deadline) {
      note({ kind: "repaint-target-missing", selector: CONFIG.repaintSelector });
      return;
    }
    setTimeout(() => tryAttach(deadline), 100);
  };
  tryAttach(Date.now() + CONFIG.attachTimeoutMs);

  // --- The socket, counted BY URL -----------------------------------------
  const Native = globalThis.WebSocket;

  function Wrapped(url, protocols) {
    const socket = protocols === undefined ? new Native(url) : new Native(url, protocols);
    const ours = String(url).includes("/market-stream");
    note({ kind: "socket", url: String(url), ours });
    if (!ours) return socket;

    socket.addEventListener("message", (event) => {
      const text = typeof event.data === "string" ? event.data : "";
      const bytes = new TextEncoder().encode(text).length;
      let frame;
      try { frame = JSON.parse(text); } catch { return; }
      const observations = frame.observations ?? {};
      const symbols = Object.keys(observations);
      note({
        kind: "frame",
        // **The URL on the frame row, not only on the socket row** (Task
        // 4.9.1). *Count by URL, never by event* is only checkable from the
        // row that carries the count: a frame log whose rows have no URL
        // cannot, after the fact, be told apart from one that counted a
        // socket this product did not open.
        url: String(url),
        type: frame.type,
        sentAt: frame.sentAt ?? null,
        bytes,
        n: symbols.length,
        symbols: symbols.slice(0, 600),
        // **The MINUTE the frame's bars describe, which is not the minute it
        // was sent in** (Task 4.9.1). Task 4.1.6 measured that bars land in
        // second \`:00\` — 1,734 of 1,746 frames in the five minutes from
        // 14:00 UTC — so grouping frames by \`sentAt\`'s minute splits one
        // burst across two minutes at the one instant it is guaranteed to
        // straddle. Each bar's own \`startsAt\` is the key, which is this
        // repository's standing rule for a window over bars.
        barMinutes: [
          ...new Set(
            symbols.map((symbol) =>
              String(observations[symbol]?.startsAt).slice(0, 16),
            ),
          ),
        ].slice(0, 8),
      });
      openBurst("frame:" + String(frame.type), { bytes, n: symbols.length });
    });
    return socket;
  }

  Wrapped.prototype = Native.prototype;
  Object.assign(Wrapped, Native);
  // **The mark that says the wrapper is still the wrapper.** Task 4.5.8's first
  // draft was silently overwritten by Playwright's own \`WebSocket\` and reported
  // n = 0; from Node, \`wrapperIntact\` false means this arm reports nothing.
  Wrapped.__mpWrapped = true;
  globalThis.WebSocket = Wrapped;

  // --- The plants, for \`prove-instrument.mjs\` ------------------------------
  globalThis.__mpPlant = {
    /** A burst whose task blocks for \`blockMs\` — channel 3's planted effect. */
    burst: (blockMs, label) => {
      const id = openBurst(label ?? "planted-burst", { blockMs });
      const until = performance.now() + blockMs;
      while (performance.now() < until) { /* deliberately blocking */ }
      return id;
    },
    /** A block inside a rAF — channels 1 and 2's planted effect. */
    frameBlock: (blockMs) => new Promise((done) => {
      requestAnimationFrame(() => {
        const until = performance.now() + blockMs;
        while (performance.now() < until) { /* deliberately blocking */ }
        done(blockMs);
      });
    }),
    /**
     * A mutation carrying named values — the DOM check's planted effect.
     *
     * **A task between each value, and that is a measured correction.** The
     * first version set both texts and removed the node synchronously; a
     * \`MutationObserver\` callback runs at the microtask checkpoint, by which
     * point the node was already detached, so the value probe's
     * \`querySelectorAll\` found nothing and the arm reported two mutations and
     * **zero distinct values**. Exactly the failure mode this task exists to
     * forbid, produced by the proof itself.
     */
    mutation: async (texts) => {
      const target = document.querySelector(CONFIG.repaintSelector);
      if (target === null) return false;
      const span = document.createElement("span");
      span.dataset.mpPlant = "1";
      span.hidden = true;
      target.append(span);
      for (const text of texts) {
        span.textContent = String(text);
        await new Promise((done) => setTimeout(done, 0));
      }
      span.remove();
      return true;
    },
    /** How many mutations a second element saw — for the \`main\` vs \`body\` proof. */
    watch: (selector) => {
      let count = 0;
      const target = document.querySelector(selector);
      if (target === null) return false;
      new MutationObserver((records) => {
        count += records.length;
        note({ kind: "mutation", selector, records: records.length });
      }).observe(target, { childList: true, subtree: true, characterData: true });
      globalThis["__mpWatch_" + selector] = () => count;
      return true;
    },
  };

  globalThis.__mpDrain = () => ({
    rows: rows.splice(0, rows.length),
    gaps: gaps.splice(0, gaps.length),
    commits: commits.splice(0, commits.length),
    state: {
      visibility: document.visibilityState,
      commitTotal: commitCount,
      mutationTotal: mutations,
      repaintTarget: attachedTo,
      wrapperIntact: globalThis.WebSocket?.__mpWrapped === true,
      values: Object.fromEntries([...values].map(([k, v]) => [k, [...v]])),
    },
  });
})();`;
}

// --- Reading a page's instrument ------------------------------------------

/**
 * Open an instrumented page and refuse a hidden one.
 *
 * @param {import("@playwright/test").BrowserContext} context
 * @param {string} url
 */
export async function openInstrumentedPage(context, url, options = {}) {
  await context.addInitScript(pageInstrument(options));
  const page = await context.newPage();
  if (options.viewport !== undefined)
    await page.setViewportSize(options.viewport);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await assertVisible(page);
  return page;
}

/**
 * `document.visibilityState === "visible"`, asserted rather than hoped for.
 *
 * Epic 14's own warning: a tab driven over CDP reports `hidden`, which pauses
 * `requestAnimationFrame` and makes every figure small, plausible and
 * meaningless. This throws, because there is no honest way to continue.
 *
 * The `global` comment is `scripts/probe.mjs`'s idiom and not a workaround:
 * `eslint.config.mjs` gives this directory Node's globals and makes `no-undef`
 * an error here on purpose, so declaring the browser side on the function is
 * how a reader knows which side of the wire they are reading.
 */
/* global document */
export async function assertVisible(page) {
  const state = await page.evaluate(() => document.visibilityState);
  if (state !== "visible") {
    throw new Error(
      `document.visibilityState is "${state}". rAF is paused, so every gap, ` +
        "every burst and every paint below would be small, plausible and meaningless.",
    );
  }
  return state;
}

/** Drain one page's buffers. `splice` in place, in the page. */
export async function drain(page) {
  try {
    return await page.evaluate(() => globalThis.__mpDrain?.() ?? null);
  } catch {
    return null; // a navigation mid-read; the next drain gets it
  }
}

/** Wait until the page has published its observer verdict. */
export async function waitForObserverProof(page, timeoutMs = 6_000) {
  const until = Date.now() + timeoutMs;
  const rows = [];

  while (Date.now() < until) {
    const batch = await drain(page);
    if (batch !== null) {
      rows.push(...batch.rows);
      const proof = rows.find((row) => row.kind === "observer");
      if (proof !== undefined) return { proof, rows, state: batch.state };
    }
    await new Promise((done) => setTimeout(done, 200));
  }

  return { proof: null, rows, state: null };
}

// --- Arithmetic -----------------------------------------------------------

export const quantile = (values, q) => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.floor(q * sorted.length));
  return sorted[index];
};

/**
 * A distribution, or `null` when there is nothing to describe.
 *
 * `null` rather than zero, deliberately and everywhere: an empty sample and a
 * sample of zeroes are different findings, and the whole of this task is that
 * they must not print the same.
 */
export const distribution = (values) =>
  values.length === 0
    ? null
    : {
        n: values.length,
        p50: quantile(values, 0.5),
        p95: quantile(values, 0.95),
        max: Math.max(...values),
        min: Math.min(...values),
      };

/**
 * The calibrator's verdict for a set of windows.
 *
 * A window whose calibrator sample sits outside the band is **discarded**, and
 * the count is printed. The band is a ratio either side of a reference median
 * taken on the quiet machine at the top of the run — so this detects contention
 * that arrives *mid-run*, which nothing in this repository has done before.
 *
 * @param {number[]} samples
 * @param {{ reference: number, band: number }} calibration
 */
export function screen(samples, calibration) {
  const low = calibration.reference / calibration.band;
  const high = calibration.reference * calibration.band;
  const kept = [];
  const discarded = [];

  for (const [index, sample] of samples.entries()) {
    if (sample >= low && sample <= high) kept.push(index);
    else discarded.push({ index, sample });
  }

  return {
    band: [Number(low.toFixed(2)), Number(high.toFixed(2))],
    reference: calibration.reference,
    kept: kept.length,
    discarded: discarded.length,
    discardedSamples: discarded.slice(0, 20),
  };
}

// --- The investigations arm — Task 7.6.3 -----------------------------------
//
// **An arm on this instrument rather than a new instrument**, which is Task
// 7.6.3's own instruction and the reason it is worth obeying: every channel
// here is already proved against a planted effect by `prove-instrument.mjs`,
// and a second file measuring `/` would be a second set of unproved channels.
// It is reached from a terminal rather than imported:
//
//   pnpm build
//   node scripts/overview-instrument.mjs --investigations
//   node scripts/overview-instrument.mjs --investigations --batches 4 --loads 10
//   node scripts/overview-instrument.mjs --investigations --ceiling 1.4
//
// ## The question, and why it is TWO figures rather than one
//
// Story 7.6's AC 7 is the cost of `/`'s `Current investigations` region, and
// Gate 1 decided that region's data does **not** ride the market-feed frame:
// it fetches on mount and polls on its own interval while a `running` row is
// held. So there are two costs and they are paid by different mechanisms:
//
//   1. **The commit count per applied batch** — the figure Epic 4 published
//      (`2` per batch on `/`, Task 4.8.2) and the one this region could move
//      by being on the page at all. It is the headline because it is the arm
//      load cannot corrupt: a count is a count whatever the machine is doing,
//      which is why 4.8.2 and not 4.8.4 owns that figure.
//   2. **The poll's own cost** — requests, bytes and the commits those
//      answers cause. Epic 4's per-batch figures contain **no poll at all**,
//      so adding one into a per-batch number would misattribute it: a reader
//      of `2 renders a batch` would be reading a figure that is partly a
//      timer. It is reported on its own axis, in requests and bytes a minute.
//
// ## Two conditions, because the poll only exists in one of them
//
// `somethingIsRunning()` is the poll's whole condition, so an arm with no
// `running` row measures a region that fetched once on mount and then went
// quiet for ever — which is CI's permanent state and every ordinary
// out-of-hours visit. The second arm holds five rows with one `running`, so
// the self-terminating interval is actually running while the batches land.
//
// **How the `running` row is produced, and what is real in it.** The five
// investigations are real: a `POST /investigations` each, against the
// harness's own backend, run through the real orchestrator. The **`running`
// status** is furnished, because no backend this product has can hold a run
// in flight long enough to measure anything — Story 7.2 measured the six-step
// pipeline at p50 32.0 ms and Task 7.5.2 measured a cancel answered at
// 28.3 ms always landing during step 6. So the body is the real route's own
// answer with one field rewritten, through `route.fetch()`, which keeps the
// byte figure honest to within the length of one status word.
//
// ## Every absolute figure here is a BROWSER figure, so it carries ×1.00
//
// Task 4.8.4 measured this instrument's own fixed-cost calibrator at **×1.00**
// in a Chromium renderer at gaps of 3.7 s and 8.8 s, five arms of five, where
// the same loop reads ×2.4–3.5 in Node. The Node tight-loop inflation caveat
// that every backend figure in Epic 4 carries therefore does **not** apply to
// anything below; what does apply is the calibrator's own discard count,
// printed beside every arm.

/** How close after a batch's frames a commit is still that batch's. */
const BATCH_ATTRIBUTION_MS = 150;

/** How close after a poll's answer a commit is still that poll's. */
const POLL_ATTRIBUTION_MS = 400;

/** Frames further apart than this are two batches rather than one. */
const BATCH_GAP_MS = 100;

/**
 * The phase of a wall-clock second below which a commit may be the market
 * clock's own.
 *
 * `useMarketClock` schedules to the second boundary (`1000 - instant % 1000`),
 * so its commit lands at phase ~0–5 ms — Task 4.8.2 measured a dense column at
 * `p997–p3`. A commit inside an attribution window **and** at that phase
 * cannot be told apart from the clock's, so it is counted and named rather
 * than silently kept or silently dropped.
 */
const CLOCK_PHASE_MS = 20;

/** The calibrator's band, as `prove-instrument.mjs` measured it. */
const CALIBRATOR_BAND = 1.6;

/**
 * Map the page's `performance.now()` onto the wall clock.
 *
 * Every `note()` row carries both, so the offset is read off the rows rather
 * than asked for — and the **median** of every row's own difference rather
 * than one row's, because a single row is one sample of two clocks read a few
 * microseconds apart.
 */
export function timeOriginFrom(rows) {
  const offsets = rows
    .filter(
      (row) => typeof row.now === "number" && typeof row.wall === "number",
    )
    .map((row) => row.wall - row.now);

  return offsets.length === 0 ? null : quantile(offsets, 0.5);
}

/**
 * Cluster frame rows into applied batches.
 *
 * A batch on `/` is an `overview` frame and a `bars` frame, sent back to back
 * by `sendSnapshot`/`publishObservations` — Task 4.8.2 measured the real
 * gateway's own gap between them at **4.4–33.1 ms** — so the cluster rule is a
 * gap rather than a count, and a batch that delivered only one frame is still
 * a batch.
 */
export function batchesFrom(frames) {
  // **`overview` and `bars` only, and that is a real finding rather than a
  // filter.** The first run of this arm reported `1 commit a batch` against
  // Epic 4's published `2`, and the batches it had found were **`feed`
  // frames** — the 126-byte connection frame, which is published on the
  // vendor's own ping and is not an applied batch at all. An applied batch on
  // `/` is the aggregate and the observations: `sendSnapshot` and
  // `publishObservations` send those two back to back, and they are what
  // 4.8.2's figure is a figure about.
  const ordered = [...frames]
    .filter((frame) => frame.type === "overview" || frame.type === "bars")
    .sort((a, b) => a.now - b.now);
  const batches = [];

  for (const frame of ordered) {
    const last = batches.at(-1);
    if (last !== undefined && frame.now - last.lastNow <= BATCH_GAP_MS) {
      last.lastNow = frame.now;
      last.frames.push(frame);
      continue;
    }
    batches.push({ firstNow: frame.now, lastNow: frame.now, frames: [frame] });
  }

  return batches;
}

/**
 * Attribute every commit stamp to a batch, to a poll answer, or to neither.
 *
 * **Classified rather than windowed**, which is the one decision in this
 * arithmetic. A fixed window around each batch would double-count a commit
 * that fell in two windows and would silently include the market clock's own
 * 1 Hz commit; here each commit lands in exactly one class, the clock's own
 * phase is reported as an ambiguity count, and the background class is what
 * prices the 1 Hz clock and the 30 s health poll together.
 */
export function attributeCommits(commits, { batches, polls, timeOrigin }) {
  const perBatch = batches.map(() => 0);
  const perPoll = polls.map(() => 0);
  const background = [];
  let ambiguous = 0;

  for (const commit of commits) {
    const phase = timeOrigin === null ? null : (timeOrigin + commit) % 1000;
    const nearClock =
      phase !== null &&
      (phase < CLOCK_PHASE_MS || phase > 1000 - CLOCK_PHASE_MS);

    const batchIndex = batches.findIndex(
      (batch) =>
        commit >= batch.firstNow - 5 &&
        commit <= batch.lastNow + BATCH_ATTRIBUTION_MS,
    );

    if (batchIndex !== -1) {
      perBatch[batchIndex] += 1;
      if (nearClock) ambiguous += 1;
      continue;
    }

    const pollIndex = polls.findIndex(
      (poll) =>
        poll.pageNow !== null &&
        commit >= poll.pageNow - 20 &&
        commit <= poll.pageNow + POLL_ATTRIBUTION_MS,
    );

    if (pollIndex !== -1) {
      perPoll[pollIndex] += 1;
      if (nearClock) ambiguous += 1;
      continue;
    }

    background.push(commit);
  }

  return { perBatch, perPoll, background: background.length, ambiguous };
}

/**
 * Hold the list route's answer with one `running` row in it, through the real
 * route.
 *
 * **The real route's own answer with one field rewritten.** `route.fetch` goes
 * to the backend, so `total`, the ids, the tickers and the instants are the
 * product's; the first row's `status` becomes `running` so the shipped
 * `somethingIsRunning` predicate arms the poll. Order survives:
 * `selectCurrentInvestigations` sorts running-first, then by creation
 * descending, and the first row is already the newest — so the shipped
 * `isCurrentInvestigationOrder` guard accepts the body rather than refusing
 * it, which is the half of this that a hand-written list would get wrong.
 *
 * **Why the status is furnished at all**: no backend this product has can hold
 * a run in flight long enough to measure one. Story 7.2 measured the whole
 * six-step pipeline at p50 32.0 ms, and Task 7.5.2 measured a cancel request
 * answered at 28.3 ms always landing during step 6, on 5 of 5 symbols.
 */
export async function furnishRunningList(context) {
  await context.route(
    (url) => url.pathname === "/investigations",
    async (route) => {
      if (route.request().method() !== "GET") {
        await route.continue();
        return;
      }

      const real = await route.fetch();
      const body = await real.json();
      const rows = body.investigations.map((row, index) =>
        index === 0 ? { ...row, status: "running" } : row,
      );

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ investigations: rows, total: body.total }),
      });
    },
  );
}

/**
 * Drive `/` at the gateway's own cadence and read what one applied batch
 * costs, with the region in one of its two states.
 *
 * **The real gateway rather than `page.routeWebSocket`**, which is Task
 * 4.8.2's own finding and the single most transferable thing in it: through a
 * CDP relay the `overview` and `bars` frames arrive 0.4–6.6 ms apart, and
 * *the inter-frame gap is what decides the commit count* — React's scheduler
 * turnaround sits between ~1.5 ms and ~4.4 ms, so a furnished socket reads a
 * mode of 1 where the real gateway reads 2. The furnished arm published the
 * **wrong answer** for exactly this question. The price of using the real one
 * is the cadence: `createFixtureStream` ticks at 60 s and nothing offline
 * reproduces the market's own 6.8–16.1 batches a minute, so `n` is small and
 * a run is minutes rather than seconds.
 *
 * @param {import("@playwright/test").Browser} browser
 */
export async function measureFeedCadenceArm(browser, pair, options) {
  const { label, holdRunning, batches, say } = options;

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  /** Every `GET /investigations` this page made, in wall-clock time. */
  const polls = [];

  if (holdRunning) await furnishRunningList(context);

  const page = await openInstrumentedPage(context, `${pair.frontendOrigin}/`);

  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname !== "/investigations") return;
    if (response.request().method() !== "GET") return;
    const length = Number(response.headers()["content-length"] ?? Number.NaN);
    polls.push({
      wall: Date.now(),
      status: response.status(),
      bytes: Number.isFinite(length) ? length : null,
      pageNow: null,
    });
  });

  // --- The plants, before any figure is accepted -------------------------
  //
  // *A channel going quiet and a cost going away produce the same output* —
  // so each channel this arm reports catches a planted effect first, on this
  // page, as `PRODUCT_SPEC.md` §28's method requires.
  const { proof: observer } = await waitForObserverProof(page);

  await page.evaluate(() => globalThis.__mpPlant.frameBlock(180));
  await page.waitForTimeout(600);
  const plantBatch = await drain(page);
  const plantedFrames = (plantBatch?.rows ?? []).filter(
    (row) => row.kind === "long" && row.selfTest !== true && row.ms >= 150,
  );
  const plantedGap = Math.max(...(plantBatch?.gaps ?? [0]), 0);

  // The commit counter's own plant: a route change and back, which is the one
  // state change available on `/` with no data (Task 4.8.1's own choice).
  const commitsBeforePlant = plantBatch?.state.commitTotal ?? null;
  await page
    .getByRole("link", { name: /Investigation Workspace/iu })
    .first()
    .click();
  await page.waitForTimeout(500);
  await page.goBack();
  await page.waitForTimeout(900);
  const afterPlant = await drain(page);
  const commitsAfterPlant = afterPlant?.state.commitTotal ?? null;

  // --- The calibrator's reference, in its own loop ----------------------
  //
  // The 2026-10-14 lesson: a calibrator sampled inside the measured loop
  // measures the instrument's own optimisation state, not the machine's.
  const reference = quantile(
    await page.evaluate(() => globalThis.__mpCalibrate(40)),
    0.5,
  );

  // --- The window -------------------------------------------------------

  await drain(page); // discard everything the plants produced
  const rows = [];
  const gaps = [];
  const commits = [];
  let state = null;
  const startedAt = Date.now();
  const deadline = startedAt + (batches + 2) * 60_000 + 30_000;

  const countBatches = () =>
    batchesFrom(rows.filter((row) => row.kind === "frame")).length;

  while (Date.now() < deadline && countBatches() < batches) {
    await page.waitForTimeout(2_000);
    const batch = await drain(page);
    if (batch === null) continue;
    rows.push(...batch.rows);
    gaps.push(...batch.gaps);
    commits.push(...batch.commits);
    state = batch.state;
    say(
      `    ${label}: ${String(countBatches())}/${String(batches)} batches, ` +
        `${String(polls.length)} list requests, ` +
        `${String(Math.round((Date.now() - startedAt) / 1000))} s\n`,
    );
  }

  // **One settle drain after the target is reached, and the first version of
  // this arm did not have it.** The loop exits on the drain that *reveals* the
  // last batch, and that batch's own commits land in a later `MessageChannel`
  // task — so without this the last batch read `0 commits` and the figure was
  // a property of where the loop stopped. Found by running it.
  await page.waitForTimeout(1_500);
  const settle = await drain(page);
  if (settle !== null) {
    rows.push(...settle.rows);
    gaps.push(...settle.gaps);
    commits.push(...settle.commits);
    state = settle.state;
  }

  const windowMs = Date.now() - startedAt;
  const calibratorSamples = await page.evaluate(() =>
    globalThis.__mpCalibrate(40),
  );

  const frames = rows.filter((row) => row.kind === "frame");
  const applied = batchesFrom(frames);
  const timeOrigin = timeOriginFrom(rows);

  // The poll rows are Node-side wall clock; the commits are page-side
  // `performance.now()`. One mapping, read off the rows rather than assumed.
  const windowPolls = polls
    .filter((poll) => poll.wall >= startedAt)
    .map((poll) => ({
      ...poll,
      pageNow: timeOrigin === null ? null : poll.wall - timeOrigin,
    }));

  const attribution = attributeCommits(commits, {
    batches: applied,
    polls: windowPolls,
    timeOrigin,
  });

  await page.close();
  await context.close();

  return {
    label,
    holdRunning,
    windowSeconds: Number((windowMs / 1000).toFixed(1)),
    plants: {
      observerProved: observer?.proved ?? null,
      observerWorstMs: observer?.worstMs ?? null,
      acceptanceCaughtMs: plantedFrames.map((row) => row.ms),
      worstGapAfterPlantMs: plantedGap,
      commitsBeforePlant,
      commitsAfterPlant,
      commitCounterMoved:
        typeof commitsAfterPlant === "number" &&
        typeof commitsBeforePlant === "number" &&
        commitsAfterPlant > commitsBeforePlant,
    },
    visibility: state?.visibility ?? null,
    wrapperIntact: state?.wrapperIntact ?? null,
    repaintTarget: state?.repaintTarget ?? null,
    batches: applied.length,
    // The connection frame, counted and kept out of the batch arithmetic —
    // Story 4.7 took this from a median of 332 a minute to one per published
    // change, and a figure that silently included it would be measuring that
    // repair rather than this region.
    feedFrames: frames.filter((row) => row.type === "feed").length,
    otherFrameTypes: [
      ...new Set(
        frames
          .filter(
            (row) => !["overview", "bars", "feed"].includes(String(row.type)),
          )
          .map((row) => row.type),
      ),
    ],
    framesPerBatch: applied.map((batch) => batch.frames.map((f) => f.type)),
    frameBytes: applied.map((batch) =>
      batch.frames.map((f) => ({ type: f.type, bytes: f.bytes, n: f.n })),
    ),
    interFrameGapsMs: applied
      .filter((batch) => batch.frames.length > 1)
      .map((batch) => Number((batch.lastNow - batch.firstNow).toFixed(1))),
    commitsPerBatch: attribution.perBatch,
    commitsPerBatchDistribution: distribution(attribution.perBatch),
    poll: {
      // **The mount's own fetch, counted separately from the poll's.** It
      // happens before this window opens — the region fetches on mount, which
      // is Task 7.6.1's scope, and the poll is Task 7.6.2's. Reporting them in
      // one number would price a one-off request as standing traffic.
      mountRequests: polls.filter((poll) => poll.wall < startedAt).length,
      requests: windowPolls.length,
      perMinute:
        windowMs === 0
          ? null
          : Number(((windowPolls.length * 60_000) / windowMs).toFixed(2)),
      statuses: [...new Set(windowPolls.map((poll) => poll.status))],
      bytes: distribution(
        windowPolls
          .map((poll) => poll.bytes)
          .filter((bytes) => typeof bytes === "number"),
      ),
      bytesPerMinute:
        windowMs === 0
          ? null
          : Number(
              (
                (windowPolls.reduce(
                  (total, poll) => total + (poll.bytes ?? 0),
                  0,
                ) *
                  60_000) /
                windowMs
              ).toFixed(0),
            ),
      commits: attribution.perPoll.reduce((total, n) => total + n, 0),
      commitsPerPoll: distribution(attribution.perPoll),
    },
    backgroundCommits: attribution.background,
    backgroundCommitsPerMinute:
      windowMs === 0
        ? null
        : Number(((attribution.background * 60_000) / windowMs).toFixed(2)),
    ambiguousAtClockPhase: attribution.ambiguous,
    commitTotal: state?.commitTotal ?? null,
    rafGaps: distribution(gaps),
    longFrames: rows
      .filter((row) => row.kind === "long" && row.selfTest !== true)
      .map((row) => ({ entryType: row.entryType, ms: row.ms })),
    calibrator: distribution(calibratorSamples),
    calibratorScreen: screen(calibratorSamples, {
      reference,
      band: CALIBRATOR_BAND,
    }),
  };
}

/**
 * Cold-load `/` on the production build, `loads` times, and read the three
 * channels Epic 4's own baseline was published in.
 *
 * **There are TWO published baselines on this route and only the later one is
 * the comparison.** Task 4.8.6 took **447 nodes, 0 of 10 loads over 50 ms,
 * worst rAF gap 24.7 (p50) / 34.7 (p95) ms** on 2026-10-09 — *before*
 * `Market topology` existed. Story 6.2's Task 6.2.5 then re-took the same
 * route by the same method and **beat it**: **565 nodes, 0 of 10 loads over
 * 50 ms on both long-frame channels, worst rAF gap 18.6–18.7 ms**. A figure
 * from this arm is read against **18.6–18.7 ms**, because comparing it with
 * the superseded 24.7/34.7 would let a real regression hide inside the slack
 * between the two.
 *
 * **Two methodological differences from Story 6.2's run, named rather than
 * erased.** That run used `DATABASE_NAME=marketpulse` — 518 securities with
 * real bars — and opened a **4,000 ms** acceptance window per load; this arm
 * drives `marketpulse_bare` (no bars, no nightly correlation pass) and opens
 * a **2,500 ms** one. So the two are the same route, the same channels and
 * the same instrument, over different data and a shorter window.
 *
 * **The plant is per load, and it proves ONE of the two channels this arm
 * reports.** The page instrument's own self-test blocks 120 ms inside a
 * `requestAnimationFrame` on every page it is installed on, so each load's
 * LoAF/`longtask` observer is proved by an effect that load produced
 * (`plantProved`, and `everyPlantProved` over the set). It does **not** prove
 * that load's rAF-gap recorder: the plant's own gap effect is deliberately
 * drained away inside `waitForObserverProof` before the measurement window
 * opens, because a first draft that did not do that read 117–143 ms "worst
 * gaps" on every load, clustered around the planted figure (Task 6.2.5's own
 * finding). The gap recorder's plant-proof lives in the feed-cadence arms
 * above, as `worstGapAfterPlantMs`; a claim about this arm's plants is a
 * claim about the long-frame observer alone.
 *
 * **And the poll's timer is ARMED here rather than exercised.**
 * `INVESTIGATIONS_POLL_INTERVAL_MS` is 10 s and the window below is 2,500 ms,
 * so in the `holdRunning` condition the region mounts, fetches once, arms the
 * interval — and the load is measured and the context torn down before that
 * interval ever fires. What this arm prices is the mount fetch and the
 * five-row markup, not a poll answer landing mid-load.
 *
 * `document` below is the page's, declared once at `assertVisible` above —
 * `eslint.config.mjs` gives this directory Node's globals and makes `no-undef`
 * an error here on purpose, and a second `global` comment for the same name is
 * a `no-redeclare`.
 */
export async function measureColdLoads(browser, pair, options) {
  const { label, loads, say, holdRunning = false } = options;
  const results = [];

  for (let load = 0; load < loads; load += 1) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    if (holdRunning) await furnishRunningList(context);
    const page = await openInstrumentedPage(context, `${pair.frontendOrigin}/`);
    const { proof: observer } = await waitForObserverProof(page);

    await page.waitForTimeout(2_500);
    const batch = await drain(page);
    // **The whole page's nodes AND this region's own share**, because the
    // whole-page figure cannot answer the question asked of it. Epic 4's 447
    // was measured before `Market topology` (Story 6.2), `Unusual activity`
    // (Story 5.4) and this region existed, so a page-level count today is a
    // sum over four stories and attributes nothing. The region's own subtree
    // is the term this task is answerable for, and it is found by its own
    // heading rather than by a CSS-module class.
    const nodes = await page.evaluate(() => {
      const section = [
        ...document.querySelectorAll("section[aria-labelledby]"),
      ].find(
        (candidate) =>
          (
            document.getElementById(
              candidate.getAttribute("aria-labelledby") ?? "",
            )?.textContent ?? ""
          ).trim() === "Current investigations",
      );

      return {
        page: document.getElementsByTagName("*").length,
        // `null` rather than zero — an absent region and an empty one are
        // different findings, which is this instrument's standing rule.
        region: section?.getElementsByTagName("*").length ?? null,
      };
    });
    const acceptance = (batch?.rows ?? []).filter(
      (row) => row.kind === "long" && row.selfTest !== true,
    );

    results.push({
      load: load + 1,
      nodes: nodes.page,
      regionNodes: nodes.region,
      plantProved: observer?.proved ?? null,
      plantWorstMs: observer?.worstMs ?? null,
      framesOver50ms: acceptance.filter((row) => row.ms > 50).length,
      worstFrameMs: Math.max(...acceptance.map((row) => row.ms), 0),
      worstGapMs: Math.max(...(batch?.gaps ?? [0]), 0),
      commits: batch?.state.commitTotal ?? null,
      visibility: batch?.state.visibility ?? null,
    });

    await page.close();
    await context.close();
    say(
      `    ${label}: load ${String(load + 1)}/${String(loads)} — ` +
        `${String(nodes.page)} page nodes, ${String(nodes.region)} of them this region's, ` +
        `${String(results.at(-1)?.framesOver50ms)} frames over 50 ms\n`,
    );
  }

  return {
    label,
    holdRunning,
    loads: results,
    nodes: distribution(results.map((row) => row.nodes)),
    regionNodes: distribution(
      results
        .map((row) => row.regionNodes)
        .filter((count) => typeof count === "number"),
    ),
    loadsOver50ms: results.filter((row) => row.framesOver50ms > 0).length,
    worstFrameMs: Math.max(...results.map((row) => row.worstFrameMs)),
    worstGapMs: Math.max(...results.map((row) => row.worstGapMs)),
    everyPlantProved: results.every((row) => row.plantProved === true),
  };
}

// --- The arm, run from a terminal -----------------------------------------
//
// **A `main` guard rather than a second file**, which is Task 7.6.3's own
// instruction. The guard compares the resolved entry path with this module's
// own, so importing it — which `prove-instrument.mjs`, `topology-instrument.mjs`,
// `sitting-frames.mjs` and one browser spec all do — runs nothing at all.

const invokedDirectly =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === resolve(import.meta.filename);

if (invokedDirectly) {
  const { acquireLock, releaseLockOnExit } = await import("./heavy-job.mjs");
  const { mkdirSync, writeFileSync } = await import("node:fs");

  const say = (line) => process.stdout.write(line);
  const flag = (name, fallback) => {
    const at = process.argv.indexOf(`--${name}`);
    if (at === -1) return fallback;
    const value = Number(process.argv[at + 1]);
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };

  if (!process.argv.includes("--investigations")) {
    say(
      "This module is a library; one arm runs from a terminal.\n\n" +
        "  node scripts/overview-instrument.mjs --investigations\n" +
        "  node scripts/overview-instrument.mjs --investigations --batches 4 --loads 10\n" +
        "  node scripts/overview-instrument.mjs --investigations --ceiling 1.4\n\n" +
        "`pnpm build` first: it drives the built backend and builds its own frontend.\n",
    );
    process.exit(1);
  }

  const batches = flag("batches", 4);
  const loads = flag("loads", 10);
  const ceiling = flag("ceiling", LOAD_CEILING);

  say("\nThe investigations arm — Task 7.6.3\n\n");

  const load = await readMachineLoad({ ceiling });
  say(`  ${load.message}\n`);

  if (!load.ok) {
    say(
      "\n  REFUSED. A corrupted assertion is red; a corrupted FIGURE is a plausible\n" +
        "  number that gets published. Wait for the machine, or state the raise:\n" +
        `  --ceiling <ratio> above ${String(LOAD_CEILING)}.\n`,
    );
    process.exit(1);
  }

  const lock = acquireLock(
    "node scripts/overview-instrument.mjs --investigations",
  );

  if (!lock.ok) {
    console.error(lock.message);
    process.exit(1);
  }

  releaseLockOnExit();

  // **A stream against the bare store, never the primary one** —
  // `startProductionPair` refuses the unsafe combination by name, and the
  // reason is that `index.ts` hangs Story 3.8's live bar writer off any
  // configured stream.
  const pair = await startProductionPair({
    provider: "fixture",
    databaseName: SAFE_STORE,
  });

  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch();
  const summary = {
    startedAt: new Date().toISOString(),
    load,
    build: pair.build,
    cadence:
      "the real gateway on MARKET_DATA_PROVIDER=fixture — createFixtureStream " +
      "ticks every 60 s, so one applied batch a minute. The market's own is " +
      "6.8–16.1 a minute (LIVE-DATA.md §9.5/§10.2) and nothing offline " +
      "reproduces it; the real gateway is used anyway because Task 4.8.2 " +
      "measured that a furnished socket's narrower inter-frame gap gives the " +
      "WRONG commit count.",
    caveat:
      "Every absolute figure here is a BROWSER figure and carries the ×1.00 " +
      "caveat (Task 4.8.4: this calibrator reads ×1.00 in a renderer at " +
      "gaps of 3.7–8.8 s), never the Node tight-loop one. Local, one machine, " +
      "one store with no bars in it.",
  };

  try {
    // --- Arm A: the region drawn, nothing held, no poll ------------------
    say("\n1. `/` at feed cadence — ZERO investigations held (no poll)\n");

    const zeroHeld = await measureFeedCadenceArm(browser, pair, {
      label: "zero-held",
      holdRunning: false,
      batches,
      say,
    });
    summary.zeroHeld = zeroHeld;

    // --- Five real runs, through the real orchestrator -------------------
    const SEEDS = ["ADP", "LOW", "TGT", "ROST", "CMI"];
    const seeded = [];

    for (const symbol of SEEDS) {
      const response = await fetch(`${pair.backendOrigin}/investigations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ symbol }),
      });
      seeded.push({ symbol, status: response.status });
      await new Promise((done) => setTimeout(done, 400));
    }

    // **A settle, and NOT a guarantee that the runs have finished.** Story
    // 7.2 measured the six-step pipeline at p50 32.0 ms — but that is a warm
    // pipeline against a populated store, and this harness drives
    // `marketpulse_bare`, where five of the seven steps refuse on an absent
    // read, and a bare store's first runs have been observed still `running`
    // well past it. So the statuses below are **whatever the store says at
    // this instant**, recorded rather than asserted, and the byte figure
    // beside them is a figure about those statuses — `completed` is two bytes
    // longer than `running` per row, which is the whole difference between
    // this answer and the furnished one the poll arm measures.
    await new Promise((done) => setTimeout(done, 2_000));

    const listed = await (
      await fetch(`${pair.backendOrigin}/investigations`)
    ).json();

    summary.seeded = {
      posted: seeded,
      total: listed.total,
      rows: listed.investigations.map((row) => ({
        symbol: row.subjectSymbols[0],
        status: row.status,
      })),
      // The route's own answer, measured rather than furnished — the byte
      // figure the poll's second axis is read against.
      bytes: Buffer.byteLength(JSON.stringify(listed)),
    };

    say(
      `  seeded ${String(listed.total)} investigations, ` +
        `the route's own answer is ${String(summary.seeded.bytes)} B\n`,
    );

    // --- Arm B: five held, one running, so the poll is armed -------------
    say(
      "\n2. `/` at feed cadence — FIVE held, one `running` (the poll armed)\n",
    );

    summary.fiveHeldOneRunning = await measureFeedCadenceArm(browser, pair, {
      label: "five-held-one-running",
      holdRunning: true,
      batches,
      say,
    });

    // --- Arm C: the cold-load regression re-measure ----------------------
    say(
      "\n3. Cold loads of `/` — Story 6.2's baseline (18.6–18.7 ms) re-measured\n",
    );

    summary.coldLoadZeroHeld = await measureColdLoads(browser, pair, {
      label: "cold-zero-held",
      loads,
      say,
    });
    summary.coldLoadFiveHeldRunning = await measureColdLoads(browser, pair, {
      label: "cold-five-held-one-running",
      loads,
      holdRunning: true,
      say,
    });
  } finally {
    await browser.close();
    await pair.stop();
  }

  summary.endedAt = new Date().toISOString();
  summary.loadAfter = await readMachineLoad({ ceiling });

  const OUT = resolve(REPO_ROOT, ".capture/instrument");
  mkdirSync(OUT, { recursive: true });
  const file = resolve(
    OUT,
    `investigations-${summary.startedAt.slice(0, 19).replaceAll(/[:T]/gu, "-")}.json`,
  );
  writeFileSync(file, `${JSON.stringify(summary, null, 2)}\n`);

  const headline = (arm) =>
    `${arm.label}: ${String(arm.batches)} batches, commits/batch ` +
    `${JSON.stringify(arm.commitsPerBatch)} ` +
    `(p50 ${String(arm.commitsPerBatchDistribution?.p50 ?? null)}), ` +
    `poll ${String(arm.poll.requests)} requests ` +
    `(${String(arm.poll.perMinute)}/min, ${String(arm.poll.bytesPerMinute)} B/min), ` +
    `poll commits ${String(arm.poll.commits)}, ` +
    `background ${String(arm.backgroundCommits)}, ` +
    `calibrator p50 ${String(arm.calibrator?.p50 ?? null)} ms, ` +
    `${String(arm.calibratorScreen.discarded)}/${String(arm.calibratorScreen.kept + arm.calibratorScreen.discarded)} discarded`;

  say(
    `\n${headline(summary.zeroHeld)}\n${headline(summary.fiveHeldOneRunning)}\n\n` +
      `cold zero-held: page nodes ${JSON.stringify(summary.coldLoadZeroHeld.nodes)}, ` +
      `region nodes ${JSON.stringify(summary.coldLoadZeroHeld.regionNodes)}, ` +
      `${String(summary.coldLoadZeroHeld.loadsOver50ms)}/${String(loads)} loads over 50 ms, ` +
      `worst frame ${String(summary.coldLoadZeroHeld.worstFrameMs)} ms, ` +
      `worst gap ${String(summary.coldLoadZeroHeld.worstGapMs)} ms, ` +
      `every plant proved ${String(summary.coldLoadZeroHeld.everyPlantProved)}\n` +
      `cold five-held:  page nodes ${JSON.stringify(summary.coldLoadFiveHeldRunning.nodes)}, ` +
      `region nodes ${JSON.stringify(summary.coldLoadFiveHeldRunning.regionNodes)}, ` +
      `${String(summary.coldLoadFiveHeldRunning.loadsOver50ms)}/${String(loads)} loads over 50 ms, ` +
      `worst frame ${String(summary.coldLoadFiveHeldRunning.worstFrameMs)} ms, ` +
      `worst gap ${String(summary.coldLoadFiveHeldRunning.worstGapMs)} ms, ` +
      `every plant proved ${String(summary.coldLoadFiveHeldRunning.everyPlantProved)}\n\n` +
      `${file.replace(`${REPO_ROOT}/`, "")}\n`,
  );
}
