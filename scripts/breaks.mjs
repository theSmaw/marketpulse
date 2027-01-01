// The breaks this repository knows how to perform, and what each one proves.
//
// One entry per invariant in `scripts/check-invariants.mjs`. Every check there
// is a claim that something in the tree holds; an entry here is the edit that
// makes it stop holding, so `pnpm break <name>` can demonstrate that the check
// is live rather than decorative.
//
// `CLAUDE.md`: *a break that does not go red is not evidence the check works —
// it is equally evidence the break did not land.* These are how that gets
// verified without anybody hand-editing a file and remembering to undo it.
//
// ## The shape of an entry
//
//   name     what `pnpm break <name>` is called
//   proves   the sentence a reader sees; what going red demonstrates
//   file     repo-relative, and it must be committed — `break-verify.mjs`
//            refuses on a dirty target because it restores by overwriting
//   find     the exact text to replace. **Must occur exactly once**, which the
//            harness checks before touching anything
//   replace  what to put there
//   command  argv, run from the repository root
//   expect   a string that must appear in the failing output, so a command
//            failing for an unrelated reason is not mistaken for a proof
//   build    true when the break only reaches the subject through a build, so
//            the harness rebuilds before the command and again after restoring
//
// ## Why the first entry is the only one that rebuilds
//
// `no-fixture-reaches-the-bundle` is a claim about `apps/frontend/dist/`, which
// no edit touches directly — the leak happens when a shipped source file
// imports a recorded body and the bundler pulls 357 kB of market data in behind
// it. So that break edits the source and the harness builds twice: once to make
// the leak real, once after restoring so the next command does not read a
// polluted `dist/` and go red for a reason that no longer exists.

export const BREAKS = [
  // **The first entry whose command is not `check-invariants.mjs`, and the
  // harness's contract already allows it — `command` is argv.** The check being
  // proven is a startup refusal rather than a grep, so what has to go red is a
  // test.
  //
  // Two tests cover it and this break edits the one thing both depend on. The
  // unit test proves `loadConfig` throws; `index.process.test.ts` proves the
  // SERVER DIES, which is the claim that actually matters — "the container
  // refuses to start" is inferrable from the unit test only if you already
  // believe `index.ts` exits on a `ConfigError`.
  //
  // The edit is the one somebody would plausibly make: not deleting the block,
  // but softening the condition while it still reads as a check. A deleted
  // block is obvious in review; an inverted comparison is not.
  {
    name: "non-live-data-refused-at-startup",
    proves:
      "A deployment can be configured to serve generated or recorded prices " +
      "without asking by name, which is how fabricated data reaches a real " +
      "user. The refusal is what stands there.",
    file: "apps/backend/src/config.ts",
    find: '    nonLiveMarketData !== "permitted"',
    replace: '    nonLiveMarketData === "permitted"',
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/config.test.ts",
    ],
    expect: "refuses a provider that does not serve the live market",
    // **`build: true`, and it was added after the break left a polluted
    // `dist/` behind.** The vitest command reads `src/` directly, so nothing
    // about going red needs a build — but `index.process.test.ts` spawns
    // `dist/index.js`, and `pnpm verify` runs it. Without this the harness
    // restores the source byte-identical and leaves the SABOTAGED build on
    // disk, where the next thing to read it is a suite that then fails for a
    // reason that no longer exists.
    //
    // It was found by running the built server by hand, which is the check
    // `CLAUDE.md` puts first: the server started and served fixture prices
    // while every test was green.
    build: true,
  },
  {
    name: "the-tape-check-gets-validated",
    proves:
      "Somebody 'tidies' `0010_market_bars_feed.sql` by dropping NOT VALID, and " +
      "the next deploy validates the check: a full read of the heap \u2014 " +
      "6.2 s on a laptop over 48.8 million rows, ~508 s on the deployed tier's " +
      "10 MiB/s \u2014 inside `timeout 120 pnpm migrate` and Kysely's single " +
      "transaction. The deploy rolls back with nothing applied, at merge time, " +
      "and the migration looks correct in review (Task 3.7.2, ADR 0034).",
    file: "apps/backend/migrations/0010_market_bars_feed.sql",
    find: "        check (feed in ('iex', 'sip', 'synthetic', 'replay'))\n        not valid;",
    replace:
      "        -- pnpm break: reverted automatically\n" +
      "        check (feed in ('iex', 'sip', 'synthetic', 'replay'));",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "stays NOT VALID",
  },
  {
    name: "the-tape-default-lies-about-the-past",
    proves:
      "The column's default names a tape the pre-existing rows did NOT come " +
      "from. Every bar stored before `0010` is the consolidated SIP tape; a " +
      "default of `iex` would relabel 48.8 million of them as a single venue " +
      "without touching one, and the ledger \u2014 still saying `sip` \u2014 " +
      "would disagree with every bar under it (Task 3.7.2, ADR 0034).",
    file: "apps/backend/migrations/0010_market_bars_feed.sql",
    find: "    add column feed text not null default 'sip';",
    replace:
      "    -- pnpm break: reverted automatically\n" +
      "    add column feed text not null default 'iex';",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "does not know the column exists",
  },
  {
    name: "the-writer-stamps-a-constant",
    proves:
      "The writer takes each bar's tape from the series' own provenance and " +
      "not from a literal. A constant `sip` is true of every bar the backfill " +
      "writes today and false of the fixture provider's `synthetic` series " +
      "and of Story 3.8's `iex` \u2014 the row would carry the wrong tape " +
      "with nothing else wrong (Task 3.7.3, criterion 1). Needs a database, " +
      "so it lives outside `verify`.",
    file: "apps/backend/src/market-bars.ts",
    find: "            batch,\n            source.feed,\n          );",
    replace:
      "            batch,\n" +
      '            "sip", // pnpm break: reverted automatically\n' +
      "          );",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "reads back with `synthetic` on every bar",
  },
  // **Retired 2026-09-23 by Task 3.8.3, and this note is the record.** The
  // entry here proved the OVERLAP refusal: an IEX series overlapping stored SIP
  // bars was rejected before a row was touched. Task 3.7.4 wrote it saying the
  // refusal existed so that Story 3.8's decision would not be taken in passing.
  // Story 3.8 then took that decision deliberately — `0011` makes a second tape
  // a second ROW rather than a collision, so the overlap is now the point of
  // the column and the refusal is gone from `ForeignSourceReason`. A break
  // whose defect is no longer a defect is deleted rather than repointed. The
  // two refusals that remain, `stitched` and `provider`, keep their own
  // entries; `the-second-tape-is-folded-into-the-first` below still holds the
  // read side.
  {
    name: "the-second-tape-is-folded-into-the-first",
    proves:
      "A stored window holding two tapes is read back as two sources in " +
      "contribution order. With the run split disabled every bar joins the " +
      "first stretch and an IEX afternoon is served under `sip` \u2014 " +
      "invariant 6 failing with nothing else wrong (Task 3.7.5, criterion " +
      "2). Needs a database, so it lives outside `verify`.",
    file: "apps/backend/src/market-bars.ts",
    find: "    if (current?.feed !== row.feed) {",
    replace:
      "    if (current === undefined) { // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "two sources, in that order",
  },
  {
    name: "the-sources-are-written-by-hand",
    proves:
      "A served series' sources reach the wire without passing through " +
      "`mergeSeriesProvenance`, whose adjustment check is the reason the " +
      "function is the only route to a multi-source record (Task 3.7.5, " +
      "criterion 2). The invariant reads the file, because two identical " +
      "arrays cannot be told apart by a test.",
    file: "apps/backend/src/market-bars.ts",
    find: "    : mergeSeriesProvenance(first, second, ...more);",
    replace:
      "    : ({ adjustment: first.adjustment, sources: [first.sources[0], second.sources[0], ...more.map((p) => p.sources[0])] } as SeriesProvenance); // pnpm break: reverted automatically",
    command: ["pnpm", "invariants"],
    expect: "writes a `sources:` array by hand",
  },
  {
    name: "a-live-answer-is-held-across-the-minute-it-changes",
    proves:
      "A chart of the session in progress is served a minute behind the store. " +
      "The live answer's lifetime was a ROLLING minute measured from the " +
      "request, so it straddled the boundary its own argument appealed to: " +
      "written at :30 it was still served at the next minute's :05, by which " +
      "time the writer had stored that minute's bar. Up to 59 seconds of a " +
      "chart one bar behind, with nothing on it saying so.",
    file: "apps/backend/src/series-cache.ts",
    find: "            liveAnswerTtlMs(now),",
    replace:
      "            LIVE_ANSWER_TTL_MS, // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/series-cache.test.ts",
    ],
    expect: "expires a live window AT the minute boundary",
  },
  {
    name: "the-last-close-compares-one-minute-with-itself",
    proves:
      "The universe table prints a fabricated move. `readLastCloses` takes " +
      "the newest TWO ROWS and calls them (last, previous); since ADR 0035 a " +
      "minute may hold a row per tape, so on a reconciled window those two " +
      "rows are one instant twice and the percentage is computed between the " +
      "consolidated close and the single-venue close of the SAME minute. It " +
      "does not throw \u2014 it renders, correctly formatted and correctly " +
      "coloured. Needs a database, so it lives outside `verify`.",
    file: "apps/backend/src/market-bars.ts",
    find:
      '            .distinctOn("market_bars.observed_at")\n' +
      '            .select(["market_bars.observed_at", "market_bars.close"])',
    replace:
      "            // pnpm break: reverted automatically\n" +
      '            .select(["market_bars.observed_at", "market_bars.close"])',
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "compares two instants rather than one instant twice",
  },
  {
    name: "the-served-minute-keeps-both-its-rows",
    proves:
      "A chart request over a reconciled session is a 500 for every reader. " +
      "ADR 0035 keeps both tapes and `0011` lets the key hold them, so a " +
      "minute may carry two rows; `toBarSeries` refuses bars that are not " +
      "strictly ascending by instant and THROWS, which the route answers as a " +
      "500 on a page load. Without the `distinct on`, `readSeries` hands it " +
      "both rows. Needs a database, so it lives outside `verify`.",
    file: "apps/backend/src/market-bars.ts",
    // **Re-anchored by Task 3.8.5**, and caught by `every-break-can-still-land`
    // rather than by review. That task gave `readLastCloses` the same
    // `distinctOn` at a deeper indent, and an eight-space anchor is a
    // SUBSTRING of a twelve-space one — so this entry began matching twice and
    // could no longer land. The anchor now carries the line after it, which
    // differs between the two call sites.
    find:
      '        .distinctOn("market_bars.observed_at")\n' + "        .select([",
    replace:
      "        // pnpm break: reverted automatically\n" + "        .select([",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "serves a window whose minutes each hold two tapes",
  },
  {
    name: "the-live-writer-claims-the-whole-session",
    proves:
      "The live writer's ledger claim ends at the last bar it holds. Claim " +
      "more and `planRequests` finds the session WHOLLY INSIDE the covered " +
      "window and skips it \u2014 so tonight's backfill never fetches the " +
      "consolidated version and the store keeps a thin one-venue session " +
      "permanently, with no collision, no error and nothing on any screen " +
      "(Task 3.8.1's finding, Task 3.8.3's decision). Needs a database, so " +
      "it lives outside `verify`.",
    file: "apps/backend/src/live-bar-writer.ts",
    find: "    new Date(last.bar.startsAt.getTime() + MINUTE_MS),",
    replace:
      "    new Date(last.bar.startsAt.getTime() + 8 * 60 * MINUTE_MS), // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "claims only the minutes it holds",
  },
  {
    name: "the-tape-leaves-the-conflict-target",
    proves:
      "The writer's `on conflict` names the four columns the unique key " +
      "covers. With the tape removed the target no longer matches any unique " +
      "index and Postgres refuses the statement outright \u2014 *there is no " +
      "unique or exclusion constraint matching the ON CONFLICT " +
      "specification* \u2014 so every write fails rather than mislabelling " +
      "anything (Task 3.8.2, ADR 0035). Needs a database, so it lives " +
      "outside `verify`.",
    file: "apps/backend/src/market-bars.ts",
    find: '        .columns(["security_id", "timeframe", "observed_at", "feed"])',
    replace:
      '        .columns(["security_id", "timeframe", "observed_at"]) // pnpm break: reverted automatically',
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "ON CONFLICT",
  },
  {
    name: "the-presence-check-forgets-the-tape",
    proves:
      "The pre-read that decides `inserted` against `corrected` is scoped to " +
      "the tape. Without that scope a genuine insert on a second tape matches " +
      "the first tape's row, is counted as a correction, and " +
      "`extendCoverage` never adds it to the ledger's `bar_count` \u2014 the " +
      "ledger UNDER-REPORTS, which is one of the two silent failures " +
      "`market-bars.ts` exists to prevent. Found by a test rather than by " +
      "review (Task 3.8.2).",
    file: "apps/backend/src/market-bars.ts",
    find: '        .where("feed", "=", feed)\n        .where("observed_at", ">=", first.startsAt)',
    replace:
      '        .where("observed_at", ">=", first.startsAt) // pnpm break: reverted automatically',
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "keeps both, with their own numbers",
  },
  {
    name: "a-second-module-queries-the-ledger",
    proves:
      "The ledger has one reader. `stored-sources-only-through-the-merge` " +
      "greps ONE file for a select of the withdrawn `bar_coverage.feed`, " +
      "which is sound only while `market-bars.ts` is the only module that " +
      "builds a query against that table \u2014 the seam `DATA-LAYER.md` " +
      "requires. A second querier could select the column and pass the grep " +
      "(Task 3.7.6).",
    file: "apps/backend/src/store-freshness.ts",
    find: "export function lastCompletedSession(",
    replace:
      "// pnpm break: reverted automatically\n" +
      'const reintroduced = (db) => db.selectFrom("bar_coverage").select("feed");\n' +
      "export function lastCompletedSession(",
    command: ["pnpm", "invariants"],
    expect: "builds a query against",
  },
  {
    name: "the-live-edge-appends-a-correction",
    proves:
      "A corrected minute is APPENDED to the drawn series rather than " +
      "replacing the one it corrects. `toBarSeries` refuses bars that are not " +
      "strictly ascending and throws, and a throw inside a React render takes " +
      "the page down \u2014 so this is a blank page, ~30 s after a bar, on a " +
      "tab that has been open a while. It is the defect Task 3.8.4 already " +
      "paid for on the server side, where it was a 500 on a page load.",
    file: "apps/frontend/src/market/live-series.ts",
    find:
      "  const bars = [...byInstant.entries()]\n" +
      "    .sort(([a], [b]) => a - b)\n" +
      "    .map(([, bar]) => bar);",
    replace:
      "  const bars = [...series.bars, ...inWindow]; // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "live-series",
    ],
    expect: "strictly ascending",
  },
  {
    name: "a-live-stretch-gets-epic-2s-word",
    proves:
      "A second producer of `All US exchanges` appears, which is how one " +
      "venue's bars come to be labelled as the whole consolidated tape \u2014 " +
      "the coverage claim `PRODUCT_SPEC.md` \u00a77.1 forbids, in the one " +
      "place a reader would never look for it (Task 3.9.7).",
    file: "apps/frontend/src/components/SourceNote/source-note.ts",
    find: "export function toSourceNote(",
    replace:
      'const FEED_LABEL = "All US exchanges"; // pnpm break: reverted automatically\nexport function toSourceNote(',
    command: ["pnpm", "invariants"],
    expect: "is produced in 2 place(s)",
  },
  {
    name: "a-new-component-spells-the-consolidated-word",
    proves:
      "A component written AFTER the guard was — the landing screen's source " +
      "note — spells `All US exchanges` itself. This is the case the check " +
      "could not see until 2026-09-26: it read a hard-coded seven-path array " +
      "of the files that happened to discuss the word on the day it was " +
      "written, so any file added later was outside it and the check stayed " +
      "green. Verified before it was repaired, with this exact edit: the run " +
      "reported `1 of 34 invariants failed` and " +
      "`the-consolidated-word-has-one-producer` was not among them " +
      "(Task 4.2.7).",
    file: "apps/frontend/src/components/OverviewSourceNote/overview-source-note.ts",
    find: 'const STORED_CLOSE_FEED: MarketFeed = "sip";',
    replace:
      'const STORED_CLOSE_FEED: MarketFeed = "sip";\n' +
      'const STORED_CLOSE_LABEL = "All US exchanges"; // pnpm break: reverted automatically',
    command: ["pnpm", "invariants"],
    expect: "is produced in 2 place(s)",
  },
  {
    name: "a-region-grows-its-own-source-note",
    proves:
      "A second provenance note appears on the landing screen — the footnote " +
      "pile `PROVENANCE.md` §1.3's one-note-per-screen rule exists to " +
      "prevent, and the duplicate Task 3.10.9 found and deleted, arriving " +
      "this time inside a region rather than beside a chart. Three regions " +
      "on that screen are deferrals today and 4.3, 4.4 and 4.5 each land one " +
      "with figures in it, so this is the next likely instance rather than a " +
      "hypothetical (Task 4.2.7).",
    file: "apps/frontend/src/components/MarketProxyStrip/MarketProxyStrip.tsx",
    find: "export function MarketProxyStrip({",
    replace:
      "export function StripSourceNote() {\n" +
      '  return <OverviewSourceNote overview={undefined} feed={{ state: "checking" }} />;\n' +
      "} // pnpm break: reverted automatically\n" +
      "export function MarketProxyStrip({",
    command: ["pnpm", "invariants"],
    expect: "is rendered in 2 place(s)",
  },
  {
    name: "a-second-surface-says-the-notes-terms",
    proves:
      "A region draws its own caption out of the SHARED vocabulary — no new " +
      "literal for a feed, so `one-home-for-the-feed-words` is silent, and " +
      "the reader gets the same provenance facts twice on one screen. That " +
      "is the likelier shape of a second note than a renderer inventing a " +
      "feed's label, and nothing caught it before Task 4.2.7.",
    file: "apps/frontend/src/components/MarketProxyStrip/MarketProxyStrip.tsx",
    find: "export function MarketProxyStrip({",
    replace:
      'const STRIP_TERM = "Closing prices"; // pnpm break: reverted automatically\n' +
      "export function MarketProxyStrip({",
    command: ["pnpm", "invariants"],
    expect: "should be written only in",
  },
  {
    name: "the-market-claiming-sentence-gets-a-second-home",
    proves:
      "The silent-window sentence goes back to being a literal in the drawn " +
      "strip beside the one in its spoken twin \u2014 two copies of the only " +
      "sentence this product ships that claims something about the MARKET " +
      "rather than about our store. The fact it carries is how wide a claim " +
      "the series' feeds entitle it to make, so a correction applied to one " +
      "copy leaves the other reporting one exchange's silence as everybody's " +
      "(Task 3.9.8).",
    file: "apps/frontend/src/components/PriceChart/VolumeReading.tsx",
    find: "return <span className={styles.flat}>{describeSilence(feeds)}</span>;",
    replace:
      "return (\n      <span className={styles.flat}>\n        No shares changed hands anywhere in the window.\n      </span>\n    ); // pnpm break: reverted automatically",
    command: ["pnpm", "invariants"],
    expect: "is produced in 2 place(s)",
  },
  {
    name: "the-two-feed-state-is-typed-again",
    proves:
      "The two-feed fixture goes back to being a recorded body with one " +
      "field changed. That state is what this product's whole provenance " +
      "design exists for, and a view built by editing another body asserts " +
      "by construction the thing it is supposed to demonstrate \u2014 that a " +
      "two-TAPE record looks like a two-`sip` one with a different letter in " +
      "it. Nothing checked that for two epics (Task 3.9.7).",
    file: "apps/frontend/src/fixtures/bar-series.ts",
    find: "export function barSeriesFixtureRequest(",
    replace:
      "export function twoFeedStitchView() {} // pnpm break: reverted automatically\nexport function barSeriesFixtureRequest(",
    command: ["pnpm", "invariants"],
    expect: "names `twoFeedStitchView` again",
  },
  {
    name: "a-prepared-index-loses-its-adopter",
    proves:
      "A `PREPARED` entry whose `adoptedBy` migration does not exist is " +
      "caught. `pnpm index:prepare` would build the index on every deploy " +
      "and report `waiting for <migration>` for ever \u2014 a fault that " +
      "reads as progress (`migrations/README.md` \u00a79, raised by Task " +
      "3.8.2, mechanised at Story 3.8's close).",
    file: "apps/backend/src/prepare-indexes.ts",
    find: '    adoptedBy: "0011_market_bars_unique_bar_by_tape",',
    replace:
      '    adoptedBy: "0011_market_bars_unique_bar_by_tape_renamed", // pnpm break: reverted automatically',
    command: ["pnpm", "invariants"],
    expect: "name a migration that does not exist",
  },
  {
    name: "the-ledgers-tape-is-read-again",
    proves:
      "The ledger's `feed` column comes back as a read. It is the tape the " +
      "window was OPENED with and nothing else \u2014 withdrawn by Task " +
      "3.7.4, off the domain object since 3.7.5 \u2014 and a reader would " +
      "serve a two-tape window under its first tape (`TAPE.md` \u00a77).",
    file: "apps/backend/src/market-bars.ts",
    find: '      "bar_coverage.provider",\n      // Not `bar_coverage.feed`',
    replace:
      '      "bar_coverage.provider",\n      "bar_coverage.feed", // pnpm break: reverted automatically\n      // Not `bar_coverage.feed`',
    command: ["pnpm", "invariants"],
    expect: "reads the ledger's `feed` column",
  },
  {
    name: "a-second-provider-is-relabelled",
    proves:
      "A series from another provider is refused rather than written under " +
      "the ledger row's provider. The row carries the tape and not the " +
      "provider, so the ledger is the only place a window's provider is " +
      "written and it names one (Task 3.7.4). Needs a database, so it lives " +
      "outside `verify`.",
    file: "apps/backend/src/market-bars.ts",
    find: "          if (held.provider !== source.provider) {",
    replace:
      "          if (held.provider !== source.provider && false) { // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "refuses a second provider",
  },
  {
    name: "replayed-series-refused-by-the-store",
    proves:
      "A replayed bar can be written to `market_bars`. Its prices are real but " +
      "its instants were re-stamped onto the wall clock, so storing one puts a " +
      "price in the permanent record at a time it did not happen — and nothing " +
      "downstream could ever tell.",
    file: "apps/backend/src/market-bars.ts",
    find: '      if (source.provider === "replay" || source.feed === "replay") {',
    replace: "      if (false) {",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/market-bars.database.test.ts",
    ],
    expect: "refuses a series whose provenance names replay",
    // **The guard has to be RUNTIME and this break is why that is not an
    // opinion.** Task 3.2.7 widened `PROVIDER_IDS`, which widened `schema.ts`'s
    // insert types — so the compiler stopped preventing this write at the same
    // moment migration `0009` made the database check start permitting the
    // value. Neither end refuses it. Removing this one line is all it takes.
    build: true,
  },
  {
    name: "the-workspace-package-leaves-the-bundle",
    proves:
      "The frontend stops bundling `@marketpulse/shared` and nothing says so. " +
      "`tsc` resolves the workspace package through project references and " +
      "the bundler resolves it through `node_modules` — two entirely " +
      "different mechanisms — so a build can typecheck perfectly while the " +
      "browser gets nothing. Story 1.4's render check stood in for this proof " +
      "for five epics BY EXISTING, which is why nobody could delete a " +
      "component gallery from the landing page until Task 4.1.4 made it a " +
      "check instead.",
    file: "packages/shared/src/market-provenance.ts",
    // The live feed's honest sentence, whose one home this file is and whose
    // uniqueness `feed-words-in-a-renderer` keeps. Breaking it HERE rather
    // than in the frontend is the point: the invariant has to notice the
    // PACKAGE leaving the bundle, not a caller changing its mind.
    find:
      '"Trades reported by the IEX exchange only \u2014 not the full US ' +
      'consolidated tape."',
    replace: '"pnpm break: reverted automatically"',
    command: ["pnpm", "invariants"],
    expect: "workspace package",
    // `build: true`, because the check reads `apps/frontend/dist/` — a break
    // that does not reach the bundle proves nothing, and the restore has to
    // reach it too or the next command reads a polluted artefact.
    build: true,
  },
  {
    name: "the-deploy-stops-reading-the-provider",
    proves:
      "The deploy rolls an image over a container app configured to serve a " +
      "replay or a fixture, and nothing stops it. ADR 0030 7b is the ONLY " +
      "preventive mechanism among the replay guards — 7c and 7d are both " +
      "detective and bound the DURATION of a wrong state rather than its " +
      "existence. Task 3.11.7 found that the step had never been written " +
      "while the ADR and `docs/GAPS.md` both asserted it, which is a claim " +
      "about a mechanism reading identically whether the mechanism is there.",
    file: ".github/workflows/deploy.yml",
    find: '          if [ "$provider" != "alpaca" ]; then',
    replace: '          if [ "$provider" != "" ]; then',
    command: ["pnpm", "invariants"],
    expect: "no longer reads the configured provider before it rolls",
    // **The break weakens the assertion rather than deleting the step**, which
    // is the shape the real regression would take: a step that still exists,
    // still runs and still prints the provider, and passes on every value.
    // Deleting the step is the loud version; this is the quiet one.
  },
  {
    name: "replay-refuses-during-a-session",
    proves:
      "A developer who left MARKET_DATA_PROVIDER=replay in their .env can " +
      "build against a recording during a live session while believing they " +
      "are on the real feed — and a replay already running does not stop when " +
      "the bell rings. ADR 0030 §7f is the only guard that reaches that case.",
    file: "apps/backend/src/replay-stream.ts",
    // **Repointed 2026-09-18 after the guard gained a try/catch**, and the
    // harness caught the drift rather than passing: it refuses when a break
    // does not land exactly where its entry says, because a green run against a
    // substitution that never happened proves nothing. That is `CLAUDE.md`'s
    // "when you touch a file an entry names, check the entry", enforced rather
    // than remembered.
    find: '    return marketSessionStateAt(at).status === "open";',
    replace: "    return false;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/replay-stream.test.ts",
    ],
    expect: "REFUSES to start while the market is open",
    // The guard is developer-side rather than production-side, which is exactly
    // why it needs a break: nothing about a deployed environment would ever
    // exercise it, so a version that silently stopped working would go
    // unnoticed until somebody spent a session building against a recording.
    build: true,
  },
  {
    name: "market-data-default-is-none",
    proves:
      "Forgetting to configure a market-data provider yields INVENTED PRICES " +
      "rather than no feed at all. The default is the last thing standing " +
      "between a misconfiguration and fabricated data on a real screen.",
    file: "apps/backend/src/config.ts",
    find: 'const DEFAULT_MARKET_DATA_PROVIDER: MarketDataProviderSelection = "none";',
    replace:
      'const DEFAULT_MARKET_DATA_PROVIDER: MarketDataProviderSelection = "fixture";',
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/config.test.ts",
    ],
    expect: "does not fire on the default, which serves no market data at all",
    // **The assertion existed since Story 2.6; the break did not, and that is
    // the gap Task 3.2.6 closed.** `PROVIDER.md` §5.3 calls this the most
    // important line in the fixture work — *invented prices must never be
    // reachable by forgetting to configure something* — and until now nothing
    // had ever proved the test that guards it goes red. A default that has
    // never been tested by breaking it is a default nobody has checked.
    //
    // Note it is a DIFFERENT guard from `non-live-data-refused-at-startup`
    // above, which proves the `NON_LIVE_MARKET_DATA` refusal. That one stops a
    // deployment that NAMES a non-live provider; this one stops a deployment
    // that names nothing at all. Two ways to reach fabricated prices, two
    // breaks.
    build: true,
  },
  {
    name: "fixture-in-the-bundle",
    proves:
      "A recorded market body imported by a shipped source file reaches every " +
      "visitor, and the invariant catches it.",
    file: "apps/frontend/src/routes/SecurityExplorer.tsx",
    find: 'import { useNavigate } from "react-router";',
    replace:
      'import { useNavigate } from "react-router";\n' +
      "\n" +
      "// eslint-disable-next-line no-restricted-imports -- pnpm break: reverted automatically\n" +
      'import { BAR_SERIES_FIXTURES } from "../fixtures/bar-series.js";\n' +
      "\n" +
      "// eslint-disable-next-line no-console -- pnpm break: reverted automatically\n" +
      "console.log(JSON.stringify(BAR_SERIES_FIXTURES).length);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-fixture-reaches-the-bundle",
    build: true,
  },

  {
    name: "second-density-breakpoint",
    proves:
      "A media query in the chart's stylesheet is a second home for the 600 px " +
      "density boundary, and the invariant catches it.",
    file: "apps/frontend/src/components/PriceChart/PriceChart.module.css",
    find: ".chart {",
    replace:
      "@media (width < 600px) {\n  .chart {\n    --density: compact;\n  }\n}\n\n.chart {",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-density-breakpoint",
  },

  {
    name: "coverage-edge-matches-the-seam",
    proves:
      "The coverage edge drawn in the session seam's own rhythm is invisible " +
      "where the two coincide, and the invariant catches it.",
    file: "apps/frontend/src/components/PriceChart/chart-marks.module.css",
    find: "stroke-dasharray: 6 3;",
    replace: "stroke-dasharray: 3 3;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "three-dash-rhythms-and-they-differ",
  },

  {
    name: "second-readout-reservation",
    proves:
      "A third plot restating the readout reservation instead of composing it " +
      "puts one decision in two homes, and the invariant catches it.",
    file: "apps/frontend/src/components/PriceChart/PriceChart.module.css",
    find: ".plot {",
    replace: ".plot {\n  min-height: var(--chart-readout-height);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-readout-reservation",
  },

  {
    name: "route-seeds-initiallycollapsed",
    proves:
      "A route seeding `initiallyCollapsed` reintroduces the collapse-by-" +
      "default Task 2.11.8 declined, and the invariant catches it.",
    file: "apps/frontend/src/routes/SecurityExplorer.tsx",
    find: 'import { useNavigate } from "react-router";',
    replace:
      'import { useNavigate } from "react-router";\n' +
      "\n" +
      "// pnpm break: reverted automatically\n" +
      "const initiallyCollapsed = true;\n" +
      "void initiallyCollapsed;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "initiallycollapsed-stays-unused",
  },

  {
    name: "words-count-elapsed-time",
    proves:
      "A coverage clause recomputed from elapsed time instead of from the axis " +
      "reports a gap across a weekend the picture gives no width to, and the " +
      "invariant catches the derivation going away.",
    file: "apps/frontend/src/components/PriceChart/chart-alternative.ts",
    find: "  const position = positionOfInstant(axis, instant);",
    replace:
      "  const position = Math.round(\n" +
      "    (instant.getTime() - axis.from.getTime()) / 60_000,\n" +
      "  );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-axis-behind-the-words-and-the-wash",
  },

  {
    name: "ceiling-spelled-twice",
    proves:
      "The cache TTL spelled as its own literal can drift from the max-age the " +
      "header states, and the invariant catches the derivation going away.",
    file: "apps/backend/src/series-cache.ts",
    find: "export const CLOSED_ANSWER_TTL_MS = CLOSED_ANSWER_SECONDS * 1_000;",
    replace: "export const CLOSED_ANSWER_TTL_MS = 300_000;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-five-minute-ceiling-stays-derived",
  },

  {
    name: "empty-explanation-twice",
    proves:
      "The empty-window sentence restored to the panel while the plot also " +
      "draws it puts two visible copies inside one region — a Playwright " +
      "strict-mode failure in every browser spec on a store with no bars — and " +
      "the invariant catches the second home.",
    // The break is the change somebody would actually make: putting the
    // sentence back where it used to be, because the plot's copy is easy to
    // miss when reading the panel. That is the reason this check exists rather
    // than a synthetic edit chosen to trip a grep.
    file: "apps/frontend/src/components/BarSeriesPanel/BarSeriesPanel.tsx",
    find: '    case "empty":\n      return null;',
    replace:
      '    case "empty":\n' +
      "      return (\n" +
      "        <p>\n" +
      "          {/* pnpm break: reverted automatically */}\n" +
      "          No bars stored for this window.\n" +
      "        </p>\n" +
      "      );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-empty-explanation",
  },

  {
    name: "volume-explanation-twice",
    proves:
      "The volume plot's empty sentence re-inlined in the spoken alternative " +
      "puts one fact in two vocabularies — and one of them is the copy no " +
      "sighted reader ever checks — and the invariant catches the second home.",
    // The break is the change somebody would actually make: making the spoken
    // sentence quote the drawn one, on the reasonable-sounding grounds that a
    // listener and a reader should be told the same thing. They should be told
    // the same *fact*; visible text is written to be scanned and an
    // announcement to be heard once, out of context.
    file: "apps/frontend/src/components/PriceChart/chart-alternative.ts",
    find:
      "        `No bars are stored anywhere in the window asked for, ` +\n" +
      "        `${formatMarketRange(view.series.coverage.requested)}, so the whole ` +\n" +
      "        `frame is empty ground.`\n" +
      "      );",
    replace: "        `No volume stored for this window.`\n" + "      );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-empty-explanation",
  },

  {
    name: "no-history-sentence-twice",
    proves:
      "Case one's price headline re-inlined in the announcement is the drawn " +
      "sentence and the spoken sentence written twice — the drift a screen and " +
      "a screen reader can diverge through with nothing to notice — and the " +
      "invariant catches the second home.",
    // The break is the plausible one: hoisting the visible headline into the
    // live region so the two "cannot disagree". They cannot disagree *because*
    // one of them is derived and the other is written, and quoting a drawn
    // string in a spoken one is the arrangement that guarantees the opposite.
    file: "apps/frontend/src/components/BarSeriesPanel/series-announcement.ts",
    find: '            "no history is stored for this security at this timeframe. A different window will not change that; the store is filled overnight."',
    replace: "            `No history stored for ${symbol} yet.`",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-empty-explanation",
  },

  {
    name: "no-volume-history-sentence-twice",
    proves:
      "Case one's volume headline re-inlined in the volume alternative is the " +
      "fourth of these sentences given a second home, and the invariant " +
      "catches it as surely as the first three.",
    // The break is the same motivation one plot across: the volume plot's
    // spoken sentence quoting its drawn one. It is written out separately
    // because four literals is four hazards — `PROVENANCE.md` §6.3 costed them
    // as four `pnpm break` entries and this is the fourth.
    file: "apps/frontend/src/components/PriceChart/chart-alternative.ts",
    find:
      "          `No volume history is stored for ${symbol} at this timeframe, so ` +\n" +
      "          `the whole frame is empty ground.`",
    replace: "          `No volume history stored for ${symbol} yet.`",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-empty-explanation",
  },

  {
    name: "coverage-sentence-twice",
    proves:
      "The coverage sentence re-inlined in the announcement puts the phrase " +
      "in a second home, which is how one fact becomes two vocabularies — " +
      "the drift a screen and a screen reader can diverge through with " +
      "nothing to notice — and the invariant catches it.",
    // The break is the change somebody would actually make: putting the
    // sentence back where it was assembled until Task 2.14.5, because reaching
    // into a component's `series-facts.ts` from the announcement looks like a
    // layering mistake until you know why it is one function.
    file: "apps/frontend/src/components/BarSeriesPanel/series-announcement.ts",
    find: "        coveragePhrase(view.series),",
    replace:
      "        `holding ${formatCount(view.series.bars.length)} bars, ` +\n" +
      "          `through ${String(view.series.coverage.covered.end)}, ` +\n" +
      "          `of a window running to ${String(view.series.coverage.requested.end)}.`,",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-coverage-phrase",
  },

  {
    name: "a-second-session-lookback",
    proves:
      "A second FIXED session-scaled lookback \u2014 a count a module decides " +
      "rather than one a caller hands in \u2014 is a second answer to *how far " +
      "back does this product look*, invisible to the three minute-scaled " +
      "conjuncts beside it because a calendar walk has no `getTime()`, and " +
      "the fourth conjunct catches it.",
    // **The break is the tidy-looking edit in a file that already calls the
    // same function.** `backfill.ts` passes `wanted` \u2014 the gap it is
    // filling, a caller's quantity \u2014 and hard-coding the depth there reads
    // as settling a number rather than as inventing a policy. It is the second
    // policy: the day somebody moves the baseline's 60 sessions, the backfill
    // silently does not move with it, and every figure on both sides stays
    // well-formed.
    //
    // **Proved green on the defect first, 2026-10-14.** Before this conjunct
    // existed, a planted `volume-baseline.ts` with its own
    // `VOLUME_LOOKBACK_SESSIONS = 40` \u2014 the file Story 5.5 will plausibly
    // write \u2014 passed with `59 invariants hold.`, which is what Story 5.2's
    // hand-off had promised would be refused.
    file: "apps/backend/src/backfill.ts",
    find: "lastMarketSessions(wanted, through)",
    replace: "lastMarketSessions(60, through)",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-observation-window",
  },

  {
    name: "a-span-spelled-as-the-observation-window",
    proves:
      "A measurement SPAN between two endpoints of one security that reaches " +
      "for the eligibility window's own constant collapses two different " +
      "quantities into one name \u2014 a freshness cutoff over a population " +
      "and a distance between two named bars \u2014 and the invariant's third " +
      "conjunct catches it.",
    // **The break is the tidy-looking edit.** `BREADTH_WINDOW_MINUTES` is
    // already five, already exported, already the product's one home for *a
    // window of five minutes*, and reaching for it here reads as reuse rather
    // than as a conflation. It is the conflation: ADR 0040's five minutes is
    // *is this security's newest observation still about now*, applied to a
    // whole population in one shared pass; this file's five minutes is *how
    // far apart must two bars be*, applied to one security and REFUSED rather
    // than filtered. The day somebody re-measures the coverage curve and moves
    // the eligibility window, the return's span moves with it silently and
    // every figure is still well-formed.
    file: "apps/backend/src/five-minute-return.ts",
    find: "RETURN_SPAN_MINUTES * MS_PER_MINUTE",
    replace: "BREADTH_WINDOW_MINUTES * MS_PER_MINUTE",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-observation-window",
  },

  {
    name: "the-opening-bias-asked-the-wall-clock",
    proves:
      "A bias clause that asks whether it is the open NOW rather than whether " +
      "the FIGURE was measured at the open is caught — the defect that loses " +
      "the clause on a window which ended at 09:43 and is read at 11:00, " +
      "gains it on a stale Friday figure read on Monday morning, and is " +
      "wrong in every state under a replay.",
    // **The break is the edit a re-implementer finds obvious, not a synthetic
    // one.** The sentence is about the open; the market has an open; a clock
    // says whether it is now. Nothing on screen looks wrong in the state a
    // developer checks — mid-morning during a session the two readings agree
    // exactly — and the three states they disagree in are a reader doing
    // nothing, a weekend, and Epic 13.
    //
    // The substitution keeps the session read in place, so what goes red is
    // the clock conjunct rather than the one-home conjunct; the other half
    // was proved by hand in Task 5.3.3's record, by moving the condition into
    // a file of its own.
    //
    // **Repaired 2026-10-21 by Task 5.6.1: the substitution used to DELETE its
    // own `find`.** It replaced the whole line, so `every-break-can-still-land`
    // went red beside the clause under test and the run reported TWO failures
    // from neither the check nor the plant — `CLAUDE.md`'s own 2026-10-16
    // amendment, met on the entry next door in the same session. It now
    // **appends** the clock read beside the kept line, so the `find` survives
    // its own break. The plant is also the truer defect this way: a developer
    // adding *and is it the open now?* as an extra condition writes a second
    // reader, they do not delete the first.
    file: "apps/frontend/src/market/return-percentile.ts",
    find: "const state = marketSessionStateAt(from);",
    replace:
      "const state = marketSessionStateAt(from);\n" +
      "  const alsoNow = marketSessionStateAt(new Date());\n" +
      "  void alsoNow;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-opening-bias-is-read-off-the-figure",
  },

  {
    name: "a-sector-with-its-curation-date-removed",
    proves:
      "A route that draws a curated sector with no source note on it leaves " +
      "the date that classification was last checked \u2014 `2026-09-08`, and " +
      "it has not moved \u2014 off the only screen that names the sector, which " +
      "is the single mitigation this product has for a security its issuer " +
      "re-sectored, and the invariant catches it.",
    // **The break is the tidy-looking edit, not a synthetic one.** The source
    // note sits at the foot of the region group and says three things, of
    // which the classification date is the quietest; a later story reorganising
    // this route's foot, or moving the note to a surface of its own, removes
    // it from here without any sense of removing a guard. Nothing on the screen
    // then looks wrong \u2014 which is the whole shape of the failure
    // `UNIVERSE.md` \u00a75's drift table names Epic 5 for.
    file: "apps/frontend/src/routes/SecurityExplorer.tsx",
    find: "            <SourceNote",
    replace: "            <div data-pnpm-break-removed-the-source-note",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-sector-named-on-a-route-carries-its-curation-date",
  },

  {
    name: "the-weighting-clause-written-out",
    proves:
      "The second region that states the capitalisation-weighting caveat " +
      "writing the clause out instead of interpolating the one constant puts " +
      "one fact about one fund in two homes, on two screens 600 px and one " +
      "route apart — which agree the day they are written and diverge the " +
      "day either is corrected — and the invariant catches it.",
    // **The break is the file the NEXT author writes, not the one the check
    // was written around.** Interpolating a constant out of another module's
    // exports reads like reaching across a seam, so writing the sentence out
    // here is the tidy-looking edit — exactly the shape `BarSeriesPanel`'s
    // duplicated feed line took for two years. Note the substitution leaves
    // `CAP_WEIGHTED_CLAUSE` imported and unused, which `pnpm lint` would
    // catch and this check's own command deliberately does not: the point is
    // that the *claim* has two homes, and a lint error is not what stops a
    // reader from being told two different things.
    file: "apps/frontend/src/market/relative-performance.ts",
    find:
      "export const REFERENCE_CLAIM = `Each reference is a benchmark ETF " +
      "\u2014 ${CAP_WEIGHTED_CLAUSE}`;",
    replace:
      "export const REFERENCE_CLAIM =\n" +
      '  "Each reference is a benchmark ETF \u2014 capitalisation-weighted, ' +
      'not the average of its members";',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-cap-weighting-clause",
  },

  {
    name: "feed-words-in-a-renderer",
    proves:
      "A renderer writing its own words for a feed is a claim about US market " +
      "coverage that no vocabulary decided — `PRODUCT_SPEC.md` §7.1 and " +
      "invariant 6 — and the invariant catches the second spelling.",
    // The break is the plausible one rather than a synthetic edit: a fallback
    // label in the component that renders the chrome's feed indicator, for the
    // deployment where no provider is configured. It reads as defensive and it
    // is a coverage claim.
    file: "apps/frontend/src/components/FeedIndicator/FeedIndicator.tsx",
    find: "export function FeedIndicator({",
    replace:
      "// pnpm break: reverted automatically\n" +
      'const FALLBACK_FEED_LABEL = "All US exchanges";\n' +
      "void FALLBACK_FEED_LABEL;\n" +
      "\n" +
      "export function FeedIndicator({",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-feed-words",
  },

  {
    name: "a-renamed-spec-leaves-a-dangling-name",
    proves:
      "A browser spec renamed without its references is invisible to every " +
      "other check here — `pnpm links` resolves Markdown links and these are " +
      "backticked filenames in TypeScript comments. It happened on " +
      "2026-09-19, and the invariant catches it.",
    // The break is the thing that actually occurred rather than a synthetic
    // edit: a comment in one spec naming another that has been renamed away.
    file: "e2e/specs/market-feed.spec.ts",
    find: "`market-connection.spec.ts` owns the other direction",
    replace: "`market-feed-degrades.spec.ts` owns the other direction",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "every-spec-named-in-the-suite-exists",
  },

  {
    name: "a-second-socket-in-the-frontend",
    proves:
      "A second place in the frontend that opens the market socket is a " +
      "connection nothing above it holds state for — and a second place that " +
      "knows the address is a second place that can be pointed at the wrong " +
      "one. `api-client.ts` is the only file that calls `fetch` for the same " +
      "reason, and the invariant catches the socket's version of it.",
    // The break is the plausible one rather than a synthetic edit: the hook
    // that holds the feed's state reaching for a socket of its own, which is
    // exactly the draft `one-home-for-the-socket` went red on when it was
    // first run.
    file: "apps/frontend/src/market/use-live-feed.ts",
    find: "export function useLiveFeed(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "const RECONNECT = (url: string): WebSocket => new WebSocket(url);\n" +
      "void RECONNECT;\n" +
      "\n" +
      "export function useLiveFeed(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-socket",
  },

  {
    name: "connection-words-in-a-renderer",
    proves:
      "A renderer writing its own sentence about the connection is a second " +
      "spelling of a claim the vocabulary decided — `LIVE-DATA.md` §11.3 is " +
      "explicit that these are a record rather than a string in a component " +
      "— and the invariant catches it.",
    // The break is the plausible one: the component that renders the feed cell
    // growing its own sentence for the deployment where nothing is configured.
    // It reads as helpful and it is the exact duplicate §11.3 forbids.
    file: "apps/frontend/src/components/FeedProvenance/FeedProvenance.tsx",
    find: "export function FeedProvenance(",
    replace:
      "// pnpm break: reverted automatically\n" +
      'const FALLBACK = "No market-data provider is configured.";\n' +
      "void FALLBACK;\n" +
      "\n" +
      "export function FeedProvenance(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-feed-words",
  },

  {
    name: "straight-apostrophe-on-screen",
    proves:
      "A straight apostrophe in a rendered sentence sets one screen in two " +
      "kinds of punctuation — which typechecks, lints, renders and matches " +
      "every assertion written with the same glyph — and the invariant " +
      "catches it.",
    // The break is the tree as it shipped until 2026-09-15: `BackendIndicator`
    // wrote *the service's address* while `UniverseTable` wrote *the service’s
    // address*, and a backend that was down put both on one screen.
    file: "apps/frontend/src/components/BackendIndicator/BackendIndicator.tsx",
    find: "Something answered at the service’s address, and it was not this service.",
    replace:
      "Something answered at the service's address, and it was not this service.",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-apostrophe-in-the-product-voice",
  },

  {
    name: "search-repeats-the-table",
    proves:
      "Search and the tracked universe render from one fetch, so one failure " +
      "puts both on screen — and a search hint that carries the table's own " +
      "prospect is the same paragraph printed twice, which no browser " +
      "assertion can see when the copy is a clause inside a longer sentence.",
    // The break is the tree as it actually shipped from 2026-09-11 to
    // 2026-09-15: the retryable hint carried the table's prospect verbatim.
    // Restoring it is the whole break, which is the strongest kind — the check
    // is proved against the defect it was written for rather than a synthetic
    // one.
    file: "apps/frontend/src/components/SecuritySearch/SecuritySearch.tsx",
    find:
      '? "Nothing to search yet: the tracked universe is temporarily ' +
      "unavailable. Search comes back when it answers, and the control that " +
      'asks again is with the universe itself."',
    replace:
      '? "Nothing to search yet: the tracked universe is temporarily ' +
      "unavailable. This is usually brief, and the control that asks again is " +
      'with the universe itself."',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "search-and-the-universe-share-no-words",
  },

  // **Task 3.4.3's two, and they prove the assertion that did not exist.**
  //
  // Story 3.2 shipped three implementations of `MarketDataStream` that nothing
  // constructed. This story found the same shape one level out: three that were
  // constructed and **none of which drove itself**. Both breaks restore the tree
  // as it actually shipped, which is the strongest kind — the check is proved
  // against the defect it was written for rather than a synthetic one.
  {
    name: "fixture-stream-drives-itself",
    proves:
      "A stream a running process constructs reports a healthy connection and " +
      "emits nothing for ever, because the only thing that advances it is a " +
      "test calling tick(). Every other suite drives it by hand, so nothing " +
      "else in the repository can see this.",
    file: "apps/backend/src/fixture-stream.ts",
    find: "      timer = setTimer(() => {\n        stream.tick();\n      }, tickEveryMs);",
    replace:
      "      // pnpm break: reverted automatically — the tree as it shipped\n" +
      "      // until 2026-09-20, with no clock at all.",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "self-driving",
    ],
    expect: "produces a minute with nothing but time passing",
  },

  {
    name: "replay-start-is-a-real-session",
    proves:
      "The replay's default start validates one date and stamps another — the " +
      "candidate's MARKET date against the calendar, the candidate's UTC date " +
      "onto the instant — so before about 04:00 UTC it lands on a day the " +
      "market was shut and the replay reports `live` while emitting nothing.",
    // The tree as it shipped from Task 3.4.2 to Task 3.4.3. The original tests
    // could not see it because every case ran at 12:00:00Z, where the two dates
    // agree — and because they made the same conversion the code did.
    file: "apps/backend/src/market-stream.ts",
    find: "    if (session !== undefined) return session.open;",
    replace:
      "    if (session !== undefined)\n" +
      "      // pnpm break: reverted automatically\n" +
      "      return new Date(\n" +
      "        Date.UTC(\n" +
      "          day.getUTCFullYear(),\n" +
      "          day.getUTCMonth(),\n" +
      "          day.getUTCDate(),\n" +
      "          13,\n" +
      "          30,\n" +
      "          0,\n" +
      "          0,\n" +
      "        ),\n" +
      "      );",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "market-stream",
    ],
    expect: "lands on a real trading session",
  },

  // **Task 3.4.5's, and it is the smallest edit in this file.** The decision
  // Story 3.4 took is that the mark fires when a bar ARRIVES, not when the
  // price CHANGES — and the break is one argument, swapped for the one
  // somebody would naturally reach for.
  {
    name: "the-mark-fires-on-arrival-not-on-change",
    proves:
      "A renderer that keys the arrival mark on the PRICE rather than on the " +
      "observation's instant silently implements `mark on change`, which is " +
      "the opposite of what was decided — and every test that ticks a " +
      "DIFFERENT price passes against it, because the two implementations " +
      "only disagree on the quiet minute.",
    file: "apps/frontend/src/components/SecurityIdentity/SecurityIdentity.tsx",
    find:
      "  const arrival = useArrival(\n" +
      "    symbol,\n" +
      "    observationIdentity(live),\n" +
      "    liveFromSnapshot,\n" +
      "  );",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const arrival = useArrival(\n" +
      "    symbol,\n" +
      "    live === undefined ? undefined : String(live.close),\n" +
      "    liveFromSnapshot,\n" +
      "  );",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "SecurityIdentity",
    ],
    expect: "fires when a bar arrives with an UNCHANGED close",
  },

  // **Task 3.4.6's, and it restores the tree exactly as Task 3.4.5 shipped it**
  // — which is the strongest kind of break: the check is proved against the
  // defect it was written for rather than a synthetic one.
  {
    name: "a-revision-is-a-bar-arriving-too",
    proves:
      "Keying the arrival mark on the INSTANT leaves a correction unmarked, " +
      "because a revised bar carries the minute it corrects. Three of the " +
      "fourteen revisions measured in one session changed the close, so a " +
      "reader watches the figure move with nothing marking it — the inverse " +
      "of what the mark was decided to mean.",
    file: "apps/frontend/src/components/SecurityIdentity/SecurityIdentity.tsx",
    find:
      "  const arrival = useArrival(\n" +
      "    symbol,\n" +
      "    observationIdentity(live),\n" +
      "    liveFromSnapshot,\n" +
      "  );",
    replace:
      "  // pnpm break: reverted automatically — the tree as 3.4.5 shipped it\n" +
      "  const arrival = useArrival(\n" +
      "    symbol,\n" +
      "    live === undefined ? undefined : String(live.startsAt.getTime()),\n" +
      "    liveFromSnapshot,\n" +
      "  );",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "SecurityIdentity",
    ],
    expect: "fires the mark when a corrected bar replaces the SAME minute",
  },

  // **And the words, which three later stories consume.**
  {
    name: "extended-hours-words-in-a-renderer",
    proves:
      "`pre-market` is a claim about WHEN a price is from, derived from the " +
      "bar's own instant because nothing on the frame distinguishes an " +
      "extended-hours bar. A renderer spelling it itself is a claim no " +
      "vocabulary decided, on a word Stories 3.6, 3.8 and 3.9 all consume.",
    file: "apps/frontend/src/components/SecurityIdentity/SecurityIdentity.tsx",
    find: "              : EXTENDED_HOURS_WORDS[extendedHours],",
    replace:
      "              : // pnpm break: reverted automatically\n" +
      '                extendedHours === "pre_market"\n' +
      '                ? "pre-market"\n' +
      '                : "after-hours",',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-feed-words",
  },

  // **Task 3.4.7's, and it is `docs/GAPS.md` entry 11 becoming mechanical.**
  // The defect shipped for a few hours on 2026-09-21 and nothing below a
  // browser could see it: no stylesheet is applied in the component tests, so
  // a computed opacity is not a question that level can ask.
  {
    name: "the-mark-does-not-outlive-its-motion",
    proves:
      "An animation of ZERO duration applies no keyframe styles at all, so an " +
      "element whose visible state lives only in its keyframes falls back to " +
      "the CSS initial value. Without a base `opacity`, reduced motion turns " +
      "the arrival mark into a PERMANENT dot — the opposite of the vocabulary " +
      "it belongs to, because a mark that persists reads as a state.",
    // **Repointed 2026-09-21 by Task 3.6.2, which moved the base it guards.**
    // The disc, its ink, its `opacity: 0` and its decay went to a shared
    // motion layer when the mark acquired a second consumer, so the defect
    // this break performs now lands in one file and reaches BOTH surfaces —
    // which makes it a stronger break than it was, not a weaker one: under
    // reduced motion it would leave a permanent dot on the identity block and
    // on 518 table rows at once.
    // **RESTART `pnpm dev` BEFORE RUNNING THIS — 2026-09-25, Task 3.11.10.**
    // It reported *did NOT go red* against a dev server that had been up for
    // two hours, and went red on the first run after a restart with the break
    // applied. `CLAUDE.md` already carries the cause — *a `composes` change
    // does not reliably hot-reload* — and what was missing is that it applies
    // to `pnpm break`, where the symptom is a FALSE ALL-CLEAR rather than a
    // stale screen. Every entry whose `file` is a CSS module has this.
    file: "apps/frontend/src/styles/motion.module.css",
    find: "  opacity: 0;\n\n  /*\n   * **Decays rather than loops.**",
    replace:
      "  /* pnpm break: reverted automatically — the tree as 3.4.5 shipped it */\n\n  /*\n   * **Decays rather than loops**",
    command: ["pnpm", "e2e", "security-price-motion.spec.ts", "--anyway"],
    expect: "the mark is INVISIBLE under reduced motion",
  },

  // **Task 3.4.8's, and it is the layout half of that task's acceptance.**
  // The timing figures were a throwaway instrument and are gone; this is the
  // claim that can go wrong later, so it stays.
  {
    name: "an-arrival-moves-nothing",
    proves:
      "The arrival mark takes layout space, so every price update shifts the " +
      "figure beside it. `a value that changes width must not move anything " +
      "around it` is why the numerals are tabular, and nothing below a " +
      "browser can see a block that jumps on every tick — jsdom computes no " +
      "layout at all.",
    file: "apps/frontend/src/components/SecurityIdentity/SecurityIdentity.module.css",
    // **The first draft of this break did NOT go red**, which is the rule in
    // `CLAUDE.md` catching itself: swapping `absolute` for `static` leaves an
    // **inline** `<span>`, and `width`/`height` do not apply to a non-replaced
    // inline box — so the mark collapsed to nothing and shifted nothing.
    // `inline-block` is the version that actually takes the 8 px.
    //
    // **Repointed 2026-09-21 by Task 3.6.2.** `.arrival` now takes its
    // appearance from the shared motion layer and declares only its position
    // here, so the rule no longer opens with `position: absolute` — the
    // `composes:` line does. The substitution targets the declaration rather
    // than the top of the rule.
    find:
      '  composes: arrivalMark from "../../styles/motion.module.css";\n' +
      "  position: absolute;",
    replace:
      "  /* pnpm break: reverted automatically */\n" +
      '  composes: arrivalMark from "../../styles/motion.module.css";\n' +
      "  display: inline-block;",
    command: ["pnpm", "e2e", "security-price-motion.spec.ts", "--anyway"],
    expect: "an arrival moves nothing around the price",
  },

  // **Task 3.4.9's, and it restores the tree exactly as it shipped for four
  // days** — the strongest kind, because the check is proved against the defect
  // it was written for rather than a synthetic one.
  {
    name: "a-slow-browser-grows-a-queue-forever",
    proves:
      "A browser that stops reading grows an unbounded queue inside the " +
      "backend \u2014 measured on 2026-09-21 at 5.1 MB after 100 universe " +
      "batches and 33.6 MB after 600, linear and with no ceiling. It is the " +
      "failure `PRODUCT_SPEC.md` \u00a736 exists to prevent and the hardest kind " +
      "to find later: it appears only on a slow connection during a busy " +
      "session.",
    file: "apps/backend/src/market-gateway.ts",
    find: "    if (socket.bufferedAmount > MAX_BUFFERED_BYTES) {",
    replace: "    // pnpm break: reverted automatically\n" + "    if (false) {",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "run",
      "test:process",
      "src/market-gateway.process.test.ts",
    ],
    expect: "stops reading",
  },
  {
    name: "every-browser-gets-the-whole-universe",
    proves:
      "The fan-out ignores what a browser asked for and sends everything to " +
      "everybody \u2014 correct for five symbols and one page, and wrong at 518: " +
      "a security page showing ONE symbol received the whole universe every " +
      "batch, 56.9 KiB measured on the wire for ONE message of 518 " +
      "observations, and discarded 517 of them. The " +
      "cost scales with browsers \u00d7 universe and both only grow. " +
      "(Task 4.8.10, 2026-10-10: the figure used to be written `a minute` " +
      "here and in four other places; the feed is 6.8\u201316.1 batches a " +
      "minute and the per-minute rate is unmeasured.)",
    file: "apps/backend/src/market-gateway.ts",
    find: "      if (!wanted.has(observation.symbol)) continue;",
    replace:
      "      // pnpm break: reverted automatically\n" + "      void wanted;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "run",
      "test:process",
      "src/market-gateway.process.test.ts",
    ],
    expect: "only what it asked for",
  },
  {
    name: "a-subscription-after-a-close-throws",
    proves:
      "The transport sends a subscription whenever it has one, without asking " +
      "the socket whether it can take it \u2014 the shape Story 3.5 shipped. A " +
      "subscription change landing in the 500 ms between the gateway's close " +
      "and the retry's dial then calls `send` on a CLOSING socket, which " +
      "throws; the call comes from a React effect, an effect's throw is a " +
      "render error, and the root has no boundary above `App`, so the PAGE " +
      "GOES BLANK until a reload. `market-reconnect.spec.ts` found it on " +
      "2026-09-22, three tests at once, while Task 3.6.5 ran the gates.",
    file: "apps/frontend/src/market/market-stream-client.ts",
    find: "    if (wanted === undefined || socket.readyState !== OPEN) return;",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    if (wanted === undefined) return;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "market-stream-client",
    ],
    expect: "after the socket closed",
  },
  {
    name: "the-table-ignores-the-live-price",
    proves:
      "The universe table stops handing a row its live observation, so a bar " +
      "arriving changes nothing on the only screen that shows 518 of them \u2014 " +
      "Story 3.6's whole headline, undone in one prop. Every unit test over the " +
      "reducer still passes, because the reducer is right and nothing renders " +
      "it; only a browser watching the row can see it (Task 3.6.6).",
    file: "apps/frontend/src/components/UniverseTable/UniverseTable.tsx",
    find: "                      live={observations.get(security.symbol)}",
    replace:
      "                      // pnpm break: reverted automatically\n" +
      "                      live={undefined}",
    command: ["pnpm", "e2e", "universe-live-update.spec.ts", "--anyway"],
    expect: "changes a row's price",
  },
  {
    name: "the-table-marks-no-arrival",
    proves:
      "A bar arriving in the table draws no mark, so the row changes by " +
      "silently swapping text \u2014 PRODUCT_SPEC.md \u00a75.6's exact " +
      "description of a screen that feels dead. The mark is the same rule the " +
      "identity block composes; losing the handle on the row is invisible to " +
      "every level below a browser (Task 3.6.6).",
    file: "apps/frontend/src/components/UniverseTable/UniverseTable.tsx",
    find: "              data-arrival={arrival}",
    replace:
      "              // pnpm break: reverted automatically\n" +
      "              data-arrival={undefined}",
    command: ["pnpm", "e2e", "universe-live-update.spec.ts", "--anyway"],
    expect: "marks the row that arrived",
  },
  {
    name: "a-price-re-renders-every-symbol-link",
    proves:
      "The row's static half re-renders on every tick \u2014 the state Task " +
      "3.6.1 shipped and Task 3.6.5 measured on a production build at 47 ms " +
      "of script per tick for 518 rows, against \u00a728's 50 ms line, plus " +
      "40 ms every 30 s when the health poll re-rendered the route with " +
      "nothing changed. Removing the memo is invisible on a screen and in " +
      "every presentation test; only a render count sees it.",
    file: "apps/frontend/src/components/UniverseTable/UniverseTable.tsx",
    find: "const RowIdentity = memo(function RowIdentity({",
    replace:
      "// pnpm break: reverted automatically\n" +
      "const RowIdentity = (function RowIdentity({",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "UniverseTable.render-cost",
    ],
    expect: "re-renders no symbol link",
  },
  {
    name: "the-gateway-stamps-nothing",
    proves:
      "Every frame the gateway sends carries a `sentAt` that is not the " +
      "gateway's clock at the send \u2014 here a constant, which is what a " +
      "stamp taken once at module load, or copied from a cached payload, " +
      "would also be. A browser subtracting it would publish a figure about " +
      "nothing, and `PRODUCT_SPEC.md` \u00a728's p95 would read as met or " +
      "missed on a number with no start. The stamp is the whole instrument " +
      "`docs/GAPS.md` entry 12 waited four days for (Task 3.6.4).",
    file: "apps/backend/src/market-gateway.ts",
    find: "  const sentAt = (): string => new Date(wallNow()).toISOString();",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const sentAt = (): string => new Date(0).toISOString();",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "run",
      "test:process",
      "src/market-gateway.process.test.ts",
    ],
    expect: "from the injected clock",
  },
  {
    name: "the-send-instant-becomes-a-clock",
    proves:
      "The wire's send instant reaches the liveness rule \u2014 a THIRD clock " +
      "reading joining the two `STREAM-SEAM.md` \u00a73 keeps apart. That " +
      "section records what merging two of them did: the 60 s staleness " +
      "comparison could never fire, silently, with every test green. " +
      "`sentAt` is a server clock read on a browser's machine, so it is skew " +
      "as readily as latency; a threshold keyed on it would fire on a viewer " +
      "whose clock is a minute out and never on a feed that has stopped. It " +
      "exists for measurement only (Task 3.6.4, ADR 0033).",
    file: "packages/shared/src/feed-liveness.ts",
    find: "export const STALE_AFTER_MS = 60_000;",
    replace:
      "export const STALE_AFTER_MS = 60_000;\n" +
      "// pnpm break: reverted automatically\n" +
      "export const sentAt = STALE_AFTER_MS;",
    command: ["pnpm", "invariants"],
    // Repointed 2026-09-26 by Task 4.2.4: the failure message names the word
    // now that the check guards two of them.
    expect: "reads `sentAt`",
  },
  // **The second word in `the-send-instant-is-not-a-clock`** (Task 4.2.4).
  // It is a separate entry rather than a widening of the one above because
  // the two words fail differently: `sentAt` is skew, and `computedAt`
  // **moves whenever a browser opens a tab** — so a threshold keyed on it
  // does not merely misfire, it reports a dead feed as healthy for as long as
  // anybody keeps connecting.
  //
  // The substitution is `feed-liveness.ts` rather than `live-feed.ts` for the
  // first entry's reason: the shared rule is where a fourth clock would
  // actually be adopted, and it is the file the guard names first.
  {
    name: "the-aggregate-instant-becomes-a-clock",
    proves:
      "The overview's `computedAt` reaches the liveness rule. It is the " +
      "instant the AGGREGATE was true, and the gateway rebuilds the " +
      "aggregate on every connect, every subscribe and every applied batch " +
      "\u2014 so it advances whenever somebody opens a tab, with no market " +
      "data behind it at all. A staleness threshold keyed on it reads a " +
      "**dead feed as `LIVE`** for as long as the gateway keeps " +
      "recomputing, which is the exact inversion the 60 s rule exists to " +
      "prevent (Task 4.2.4, ADR 0033's first constraint generalised).",
    file: "packages/shared/src/feed-liveness.ts",
    find: "export const STALE_AFTER_MS = 60_000;",
    replace:
      "export const STALE_AFTER_MS = 60_000;\n" +
      "// pnpm break: reverted automatically\n" +
      "export const computedAt = STALE_AFTER_MS;",
    command: ["pnpm", "invariants"],
    expect: "reads `computedAt`",
  },
  {
    name: "a-deploy-strands-every-open-tab",
    proves:
      "The browser's socket never comes back, which is the state Story 3.3 " +
      "shipped and this product lived with: EVERY backend deploy left EVERY " +
      "open tab reading `DISCONNECTED` until somebody reloaded, and deploys " +
      "happen on every merge to `main`. The retry is a few lines and its " +
      "absence is invisible until a socket dies \u2014 which nothing below a " +
      "browser can make happen.",
    file: "apps/frontend/src/market/use-live-feed.ts",
    find: '          if (event.kind === "closed") scheduleRetry(event.code);',
    replace:
      "          // pnpm break: reverted automatically\n" +
      "          void scheduleRetry;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "use-live-feed",
    ],
    expect: "dials again after the socket closes",
  },
  {
    name: "the-snapshot-marks-every-security-as-arriving",
    proves:
      "The arrival mark fires on the snapshot, so every page load announces " +
      "518 securities as news \u2014 the thing the reader has just asked to " +
      "see. Story 3.4's disc means *a bar arrived for this security*; a " +
      "snapshot is *what we already held when you connected*. The identity " +
      "block mounts BEFORE the socket delivers, so without this branch the " +
      "figure goes from absent to a price and that is indistinguishable from " +
      "an arrival. A mark that fires every visit means nothing, and it would " +
      "take the rest of the vocabulary with it.",
    file: "apps/frontend/src/components/SecurityIdentity/SecurityIdentity.tsx",
    find:
      "  if (fromSnapshot) {\n" +
      "    if (observation !== mounted.observation)\n" +
      "      setMounted({ symbol, observation });\n" +
      "    return undefined;\n" +
      "  }",
    replace: "  // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "SecurityIdentity",
    ],
    expect: "fire on a SNAPSHOT",
  },
  {
    name: "a-short-acknowledgement-goes-unreported",
    proves:
      "The server acknowledges fewer symbols than we asked for and nothing " +
      "says so. \u00a74.2 measured that the acknowledgement is the FULL CURRENT " +
      "STATE rather than a delta, so the server is authoritative about what " +
      "we hold \u2014 which makes a shortfall a fact rather than an inference, " +
      "and counting it is the control that made the original cap measurement " +
      "mean anything.",
    file: "apps/backend/src/alpaca-stream.ts",
    find: "      if (symbolCount !== symbols.length) {",
    replace:
      "      // pnpm break: reverted automatically\n" + "      if (false) {",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "alpaca-stream.test",
    ],
    expect: "shortfall",
  },

  {
    name: "an-empty-subscription-is-sent-to-the-vendor",
    proves:
      "An empty `bars` list reaches Alpaca, which \u00a74.4 measured returns " +
      "`400 invalid syntax`. That is the frame a `status` filter matching " +
      "nothing \u2014 or a universe that failed to load \u2014 produces, so the " +
      "failure arrives looking like a protocol bug rather than like our own " +
      "empty selection.",
    file: "apps/backend/src/alpaca-stream.ts",
    find: "    if (symbols.length === 0) {",
    replace: "    // pnpm break: reverted automatically\n" + "    if (false) {",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "alpaca-stream.test",
    ],
    expect: "refused-empty",
  },

  {
    name: "the-upstream-set-stops-being-the-universe",
    proves:
      "The live subscription goes back to a hard-coded literal, so the " +
      "current market state fills with a handful of securities while every " +
      "reader outside this epic \u2014 Epic 4's overview, Epic 5's scores, Epic " +
      "7's tools \u2014 believes it holds the tracked market. Deriving the set " +
      "from the universe is also what makes *a symbol outside the universe " +
      "cannot reach the subscribe frame* true by construction.",
    file: "apps/backend/src/market-stream.ts",
    find: "export const STREAM_SYMBOLS: readonly Ticker[] = trackedTickers();",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export const STREAM_SYMBOLS: readonly Ticker[] = trackedTickers().slice(\n" +
      "  0,\n" +
      "  5,\n" +
      ");",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "stream-subscription",
    ],
    expect: "tracked universe rather than a literal",
  },
  // **The break is written before the frame it forbids** (Task 4.2.1), so it
  // cannot substitute a wrong call for a right one — there is no right one
  // yet. It **creates** the shape instead: an overview frame broadcast from
  // `publishFeedState`, which is precisely the defect, written the way
  // somebody would plausibly write it (beside the existing broadcast, in the
  // handler that already has a `broadcast` in scope).
  //
  // The substituted code does not typecheck — `"overview"` is not on the wire
  // union yet — and that is fine: `pnpm invariants` is a grep over the source
  // and needs no build, which is why this entry has no `build: true`. When
  // Story 4.2 adds the frame type, this break stops being a compile error and
  // starts being exactly the merge somebody could make.
  {
    name: "the-overview-frame-rides-the-heartbeat",
    proves:
      "The overview frame is broadcast from `publishFeedState`, the path Task " +
      "4.1.6 measured at **~332 `feed` frames a minute** on the deployed " +
      "gateway \u2014 `alpaca-stream.ts` calls `apply()` inside the " +
      "per-vendor-item loop and `index.ts` answers every `onConnectionChange` " +
      "with `publishFeedState()`. **That defect was repaired on 2026-10-11 " +
      "by Task 4.7.7** \u2014 the send site now gates on a change to the " +
      "published view \u2014 so the rate no longer reaches a browser; what " +
      "has not changed is that `publishFeedState` is still CALLED ~332 " +
      "times a minute, so an unsuppressed frame put on this path still " +
      "inherits the rate. An aggregate over 518 securities here would be " +
      "sent ~332 times a minute instead of once, to every browser " +
      "regardless of subscription, with no suppression covering it.",
    file: "apps/backend/src/market-gateway.ts",
    // **Repointed 2026-10-11 (Task 4.7.7)**, which moved the body this
    // anchored on. The anchor is the six-space `broadcast(feedMessage(state))`
    // \u2014 unique in the file, because the keepalive's copy is at four.
    find: "      broadcast(feedMessage(state));",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      broadcast(feedMessage(state));\n" +
      "      broadcast(\n" +
      "        encodeMarketStreamMessage({\n" +
      '          type: "overview",\n' +
      "          version: MARKET_STREAM_PROTOCOL_VERSION,\n" +
      "          sentAt: sentAt(),\n" +
      "        }),\n" +
      "      );",
    command: ["pnpm", "invariants"],
    expect: "mentions the overview frame",
  },
  // **The second break for one check, and it exists because a review broke
  // the FIRST version of that check three ways** (Task 4.2.1). The original
  // sliced its regions by counting braces from the next `{` after a marker,
  // and an ordinary refactor — destructuring the handler's parameter — made
  // the "body" the destructuring pattern, so an overview publish on the line
  // after `publishFeedState()` reported `30 invariants hold.`
  //
  // The check no longer looks for a brace; this entry is what says so. It is
  // the shape somebody actually produces, not an adversarial one: nothing
  // about `({ phase, subscribedSymbols }) =>` is wrong, and the whole point
  // is that the guard must survive it.
  //
  // `CLAUDE.md`: *a fix nobody has seen fail is the thing this repository
  // refuses.*
  {
    name: "the-destructured-handler-hides-the-overview-frame",
    proves:
      "The heartbeat guard can be walked past by destructuring a parameter. " +
      "With a brace-counting region slice, " +
      "`onConnectionChange: ({ phase, subscribedSymbols }) => {` makes the " +
      "inspected region the destructuring pattern rather than the handler " +
      "body \u2014 so a publish on the line after `gateway.publishFeedState()` " +
      "is invisible, on the exact ~332-frames-a-minute path the check exists " +
      "to refuse (Task 4.1.6, measured on the deployed gateway). Going red " +
      "is what proves the regions are delimited by the file's formatted " +
      "shape instead.",
    file: "apps/backend/src/index.ts",
    find:
      "    onConnectionChange: (connection) => {\n" +
      "      app.log.debug(\n" +
      "        { phase: connection.phase, symbols: connection.subscribedSymbols },\n" +
      '        "market stream connection changed",\n' +
      "      );\n" +
      "      gateway.publishFeedState();\n" +
      "    },",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    onConnectionChange: ({ phase, subscribedSymbols }) => {\n" +
      "      app.log.debug(\n" +
      "        { phase, symbols: subscribedSymbols },\n" +
      '        "market stream connection changed",\n' +
      "      );\n" +
      "      gateway.publishFeedState();\n" +
      '      gateway.publishOverview({ type: "overview" });\n' +
      "    },",
    command: ["pnpm", "invariants"],
    expect: "mentions the overview frame",
  },
  {
    name: "a-second-subscriber-on-the-upstream-socket",
    proves:
      "Two things subscribe to one market socket \u2014 the defect Task 3.5.2 " +
      "removed. It is not untidy, it is TWO POLICIES: the gateway broadcast " +
      "the raw batch while the current market state drops a revision for a " +
      "minute already passed, so they disagreed about what had happened and " +
      "nothing said which was authoritative. The free plan also allows ONE " +
      "connection, so the count has a bill attached.",
    file: "apps/backend/src/index.ts",
    find: "  registerMarketStreamCloser(unsubscribe);",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  stream.subscribe([], {\n" +
      "    onObservations: (batch) => void batch,\n" +
      "    onConnectionChange: (connection) => void connection,\n" +
      "  });\n" +
      "  registerMarketStreamCloser(unsubscribe);",
    command: ["pnpm", "invariants"],
    expect: "subscribe to the market stream",
  },
  {
    name: "the-figures-lose-their-reservation",
    proves:
      "The chart and the window control move 90 px when an answer with bars " +
      "replaces one without. `Figures` returned `null` in the four states " +
      "with no readable series until Task 3.8.3, so `.reading` collapsed and " +
      "everything under it rose \u2014 including the segmented control the " +
      "reader has just pressed. jsdom computes no layout, so the unit half " +
      "asserts the structure the height depends on; the browser half is " +
      "`security-window-change.spec.ts`.",
    file: "apps/frontend/src/components/BarSeriesPanel/BarSeriesPanel.tsx",
    find: "  if (series === null) return <FiguresReservation />;",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  if (series === null) return null;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "BarSeriesPanel",
    ],
    expect: "keeps one figures strip in every state",
  },
  {
    name: "bars-check-calls-a-reconciled-session-a-fault",
    proves:
      "`pnpm bars:check` puts a red line under every security on the night " +
      "its output matters most. `bar_coverage.bar_count` counts ROWS, and " +
      "since ADR 0035 a minute may hold one per tape \u2014 measured at 430 " +
      "rows over a 390-minute session in Task 3.8.9's rehearsal. At a " +
      "threshold of one row a minute, a correctly reconciled session is " +
      "reported as an invariant violation: the tool's loudest line, firing on " +
      "the thing the whole story was built to make safe.",
    file: "apps/backend/src/bar-completeness.ts",
    find: "const MAX_ROWS_PER_MINUTE = 2;",
    replace:
      "const MAX_ROWS_PER_MINUTE = 1; // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/bar-completeness.test.ts",
    ],
    expect: "says nothing about a session reconciled from two tapes",
  },
  {
    name: "the-store-claims-one-securitys-frontier-as-its-own",
    proves:
      "The universe summary promises a date 178 securities do not reach. " +
      "`through` took the MAXIMUM end date across the universe, which was the " +
      "same as the minimum while only a nightly backfill wrote bars \u2014 the " +
      "code said so and named the condition that would end it. Storing the " +
      "live session ended it: the feed is one venue carrying 65.1% of a " +
      "median name's minutes, so during a session the maximum is one " +
      "security's reach presented as the store's.",
    file: "apps/frontend/src/components/UniverseTable/coverage.ts",
    find: "    if (through === null || end < through) through = end;",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    if (through === null || end > through) through = end;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "src/components/UniverseTable/coverage.test.ts",
    ],
    expect: "reports the day EVERY security reaches",
  },
  {
    name: "the-store-is-told-only-what-is-news",
    proves:
      "Every revision for a minute the live path has already moved past is " +
      "dropped on the floor. The current market state drops a superseded " +
      "revision on purpose \u2014 it is not news \u2014 but it is still true, " +
      "and \u00a714.1 measured 35.3% of revisions changing the close. Handing " +
      "the writer the APPLIED list instead of the TRACKED one makes this " +
      "product's stored history permanently and knowably wrong for a fraction " +
      "of bars, with nothing to report it.",
    file: "apps/backend/src/index.ts",
    find: "      void liveBarWriter.store(observed.tracked).then(",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      void liveBarWriter.store(observed.applied).then(",
    command: ["pnpm", "invariants"],
    expect: "does not hand the live bar writer",
  },
  {
    name: "the-live-stream-loses-its-consumer",
    proves:
      "The process discards every live observation again \u2014 the state this " +
      "product was in until Task 3.5.1, where a unit suite over the " +
      "current-state object passes either way. Three defects of this exact " +
      "family have shipped with `pnpm verify` green: something that exists in " +
      "one layer and cannot be reached from the next.",
    file: "apps/backend/src/index.ts",
    // **Re-anchored by Task 3.5.2**, which restructured this line. The old
    // `find` no longer matched and `pnpm break` said so rather than passing —
    // which is the entry doing its job: a break that cannot land is a check
    // nobody is testing. The new form is also a better regression than the old
    // one: it broadcasts the RAW batch instead of what the state applied,
    // which is precisely the divergence this task removed.
    //
    // **Re-anchored again by Task 3.8.3, and the anchor MOVED rather than
    // being re-spelled.** That task split the call in two so the live bar
    // writer could take the applied list. Re-pointing at the broadcast line
    // alone would have left `currentMarketState.observe(` on the line above —
    // still present, so the invariant would still have passed and the break
    // would have gone red only on `every-break-can-still-land`. A break that
    // fails for the wrong reason proves nothing, which the harness says in as
    // many words. So the substitution now removes the `observe` call itself,
    // which is the wiring the invariant is about.
    // **Re-anchored a THIRD time by Task 3.8.7**, and the reason is the same
    // as 3.8.3's: the line this sits on keeps being the one a task changes,
    // because it is where the stream meets everything downstream. That task
    // split the return value into two lists, so the binding is `observed`.
    // The substitution still removes the `observe` call, which is the wiring
    // the invariant is about.
    find: "      const observed = currentMarketState.observe(observations);",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      const observed = { applied: observations, tracked: observations };",
    command: ["pnpm", "invariants"],
    expect: "does not feed the market stream",
  },
  {
    name: "the-current-state-holds-an-untracked-security",
    proves:
      "`UNIVERSE.md` \u00a712.2 makes `status` an INVISIBLE PREDICATE \u2014 one " +
      "invisible predicate is a design and two is a bug waiting for whoever " +
      "forgets. The current market state is a computation over *the market we " +
      "track now*, so it filters to `active`; Story 3.8's stored read path " +
      "deliberately does not, and a reader who makes the two agree breaks one " +
      "of them. Nothing but this test says so.",
    file: "apps/backend/src/current-market-state.ts",
    // **Re-anchored by Task 3.8.7**, which renamed the local binding: the
    // option is still `tracked`, but `tracked` is now also the name of a list
    // `observe` returns, so the universe set is destructured as `universe`.
    find: "        if (!universe.has(observation.symbol)) continue;",
    replace:
      "        // pnpm break: reverted automatically\n" +
      "        if (false) continue;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "current-market-state",
    ],
    expect: "outside the tracked universe",
  },
  {
    name: "the-chrome-inherits-epic-2s-word-again",
    proves:
      "The chrome's venue goes back to naming the HISTORICAL provider's tape " +
      "while a live socket reports a different one \u2014 which is what shipped " +
      "from 2026-09-21 and was seen on the deployed site as `ALL US " +
      "EXCHANGES` beside prices that were entirely IEX. Two true halves, one " +
      "false impression, and `PRODUCT_SPEC.md` \u00a77.1's own sentence " +
      "breached on every route (Task 3.10.6).",
    file: "apps/frontend/src/components/AppFooter/venue.ts",
    find: "  if (live.feed === null) return configured;",
    replace:
      "  // pnpm break: reverted automatically\n" +
      '  if (configured.state === "configured") return configured;\n' +
      "  if (live.feed === null) return configured;",
    command: ["pnpm", "--filter", "@marketpulse/frontend", "test", "venue"],
    expect: "never puts a venue beside a live tape that is not it",
  },
  {
    name: "a-failed-refill-wipes-the-chart",
    proves:
      "A refetch NOBODY ASKED FOR turns a working chart into an error " +
      "message. The refill goes out because a socket came back, not because " +
      "a reader pressed anything, and a page that was drawing a correct " +
      "answer must not lose it because that request did not come back — " +
      "which is `PRODUCT_SPEC.md` §36's global error screen arriving " +
      "locally. On a socket that dropped 38 times in 4h 36m (2026-09-22) " +
      "this is a chart that breaks every few minutes (Task 3.10.7).",
    file: "apps/frontend/src/market/use-bar-series.ts",
    find:
      "          if (\n" +
      "            quiet &&\n" +
      '            result.outcome !== "ok" &&\n' +
      '            previous.view.state !== "loading"\n' +
      "          )\n" +
      "            return previous;",
    replace: "          // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "use-bar-series",
    ],
    expect: "leaves the chart alone when the refill fails",
  },
  {
    name: "the-ledger-inherits-epic-2s-word-too",
    proves:
      "The live tail is counted under the STORED tape's name, so IEX bars " +
      "arriving over the socket are listed as `All US exchanges` in the " +
      "source note's ledger — `CLAUDE.md`'s invariant 6 in the ledger " +
      "rather than in the chrome, where Task 3.10.6 repaired the same " +
      "defect. The canvas has drawn the correct shape since Task 2.14.4 " +
      "(`Provenance and the empty answers` §10, Shape B) and nothing " +
      "could produce it from a live edge (Task 3.10.8).",
    file: "apps/frontend/src/market/live-series.ts",
    find: "  const opensAStretch = liveFeed !== null && liveFeed !== last.feed;",
    replace:
      "  const opensAStretch = false; // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "live-series",
    ],
    expect: "gives the live tail its own stretch when its tape differs",
  },
  {
    name: "the-live-row-loses-its-word",
    proves:
      "The stretch still being added to is marked by a DISC alone, so the " +
      "only thing distinguishing *a window the server answered with two " +
      "tapes* from *a window this page is extending over a socket* is a " +
      "4×4 px dot — invisible in greyscale, to a low-vision reader " +
      "and to a listener. Colour is never the sole encoding of anything in " +
      "this product and neither is shape (Task 3.10.8).",
    file: "apps/frontend/src/components/SourceNote/SourceNote.tsx",
    find: "                        arriving",
    replace:
      "                        {/* pnpm break: reverted automatically */}",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "SourceNote",
    ],
    expect: "marks the last stretch, in words as well as a disc",
  },
  {
    name: "the-market-stream-goes-silent-again",
    proves:
      "The vendor client's diagnostic events stop reaching production. " +
      "`createAlpacaStream` has emitted eleven of them since Story 3.2 and " +
      "**nothing passed an `onLog`** until 2026-09-25, so a socket that " +
      "authenticated, a credential that was refused, a watchdog that fired " +
      "and a `406` retried every three seconds were all silent — which " +
      "is why a dead feed ran for about FORTY HOURS unseen from 2026-09-19, " +
      "and why nobody can say what recovered it (Task 3.11.3).",
    file: "apps/backend/src/stream-log.ts",
    find:
      '      if (level === "warn") logger.warn(details, message);\n' +
      "      else logger.info(details, message);",
    replace: "    // pnpm break: reverted automatically",
    command: ["pnpm", "--filter", "@marketpulse/backend", "test", "stream-log"],
    expect: "routes each line to the level it named",
  },
  {
    name: "the-socket-count-stops-filtering",
    proves:
      "The socket count stops filtering by URL and counts every WebSocket on " +
      "the page — which on a dev server includes **Vite's HMR " +
      "connection, twice**. That is exactly how Task 3.10.7 measured `three " +
      "market-stream sockets in twelve seconds` on a page that opens one: " +
      "the wrong number became a `docs/GAPS.md` entry, a floor on the gap " +
      "refill, a paragraph in `CLAUDE.md` and a task, and survived four days " +
      "of being quoted rather than re-run. **Count by URL, never by event** " +
      "(Task 3.11.2).",
    file: "e2e/specs/market-stream-socket-count.spec.ts",
    find: '    if (!ws.url().includes("/market-stream")) return;',
    replace: "    // pnpm break: reverted automatically",
    command: ["pnpm", "e2e", "market-stream-socket-count.spec.ts", "--anyway"],
    expect: "a page opens one market-stream socket and keeps it",
  },
  {
    name: "a-flapping-socket-becomes-a-poll",
    proves:
      "A refill fires on EVERY reconnection with no floor, so a socket that " +
      "churns turns the chart's fetch into a poll — in a hook whose own " +
      "refetch policy says it does not poll. Measured 2026-09-24: an " +
      "ordinary security page opens THREE market-stream sockets in twelve " +
      "seconds (`docs/GAPS.md`), so this is a refetch every four seconds " +
      "rather than a hypothetical. It cost four bisecting runs to attribute, " +
      "because in a browser suite it reads as machine contention (Task " +
      "3.10.7).",
    file: "apps/frontend/src/market/use-bar-series.ts",
    find:
      "    const now = Date.now();\n" +
      "    if (now - lastRefillAt.current < BAR_INTERVAL_MS) return;\n" +
      "    lastRefillAt.current = now;",
    replace: "    // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "use-bar-series",
    ],
    expect: "asks at most once a minute however often the feed flaps",
  },
  {
    name: "a-refill-supersedes-the-request-it-is-waiting-for",
    proves:
      "A refill ABORTS the request already in flight, which is what starting " +
      "one does. For a reader changing the window that is right; for a " +
      "resume it is wrong twice over — the running request was about to " +
      "deliver the same fresh answer, and a socket that flaps aborts each " +
      "refill with the next, so NOTHING ever lands and the page sits on " +
      "`loading` with no answer coming and no control to ask for one (Task " +
      "3.10.7).",
    file: "apps/frontend/src/market/use-bar-series.ts",
    find: "    if (inFlight.current) return;",
    replace: "    // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "use-bar-series",
    ],
    expect: "does not supersede a request that is already running",
  },
  {
    name: "a-resume-does-not-reach-the-page",
    proves:
      "A reconnection updates the store correctly and **never reaches a " +
      "consumer**, because the render gate upstream of the reducer does not " +
      "compare it. The failure is silent in the worst way: every number on " +
      "screen is right, the feed reads `LIVE`, and the minutes lost to the " +
      "dropout are simply never filled. This is Task 3.4.1's defect shape " +
      "with a different field (Task 3.10.7).",
    file: "apps/frontend/src/market/live-feed.ts",
    // **Repointed 2026-09-26 by Task 4.2.4**, which added a term after this
    // one. The old pair took the bare comparison and left the trailing `&&`
    // inside a trailing comment, so the substitution was a PARSE ERROR rather
    // than a missing check — red, but for the wrong reason, which
    // `break-verify.mjs` correctly refuses as evidence. The `&&` now travels
    // with the term.
    find: "    a.resumes === b.resumes &&",
    replace: "    true && // pnpm break: reverted automatically",
    command: ["pnpm", "--filter", "@marketpulse/frontend", "test", "live-feed"],
    expect: "makes a reconnection a change even when nothing else moved",
  },
  // **The same defect shape, a third time** (Task 4.2.4) — Task 3.4.1's for
  // the observations Map, Task 3.10.7's for `resumes`, and this one for the
  // overview aggregate. It is a separate entry rather than a widening because
  // what is LOST differs: there, a gap never filled; here, four figures at the
  // top of the landing page that update in the store and never reach a screen.
  {
    name: "the-aggregate-does-not-reach-the-page",
    proves:
      "The overview arrives, the reducer holds it correctly, and the render " +
      "gate upstream of the reducer does not compare it \u2014 so nothing " +
      "ever draws it. `sameLiveFeedView`'s own comment records what this " +
      "looked like the first time: *a first moving price that does not " +
      "move, with every test green*, because the reducer is right and " +
      "nothing renders. The field was added to the gate in the same change " +
      "as the field itself, which is the only ordering in which this is not " +
      "found by a person looking at a still page (Task 4.2.4).",
    file: "apps/frontend/src/market/live-feed.ts",
    find: "    a.overview === b.overview",
    replace: "    true // pnpm break: reverted automatically",
    command: ["pnpm", "--filter", "@marketpulse/frontend", "test", "live-feed"],
    expect: "makes an arriving aggregate a change even when nothing else moved",
  },
  {
    name: "a-stream-without-a-feed-word",
    proves:
      "A deployment whose chrome can say a CONNECTION word says `no " +
      "market-data provider is configured` three words from it, because the " +
      "feed on the wire comes only from a historical provider and ADR 0030 " +
      "makes a replay produce none. §11.3's grid has had the correct row " +
      "since 2026-09-17 and nothing could reach it.",
    file: "apps/backend/src/routes/market-data.ts",
    find:
      "    feed:\n" +
      "      marketData.provider?.feed ?? feedWithoutAProvider(marketData.selection),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    feed: marketData.provider?.feed ?? null,",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "market-feed-grid",
    ],
    expect: "also reports a feed",
  },
  {
    name: "the-close-outruns-the-rehearsal",
    proves:
      "`LIVE-REHEARSAL.md` says Story 3.11 cannot close with a missing row, " +
      "and for three days nothing asserted it — the sentence named a " +
      "completion marking in `EPIC.md` that does not exist. A claim about a " +
      "mechanism reads identically whether the mechanism is there or not.",
    // **Repointed 2026-09-25 by Task 3.11.11, and the move is the finding.**
    // Until today this entry edited Story 3.11's `Status:` line, because the
    // story was open and the ledger had empty rows — one substitution supplied
    // the missing half. Task 3.11.8 filled the last empty row and Task 3.11.10
    // found the break could no longer go red: the invariant needs the story
    // COMPLETE **and** a row empty, and a break is one file.
    //
    // The close supplies the first condition permanently, so the substitution
    // moved to the second. It blanks row 3.3 and pushes the real row out of
    // the regex's reach with a leading character, which is why the original
    // text survives underneath rather than being deleted.
    file: "planning/epic-03-live-market-data/LIVE-REHEARSAL.md",
    // Repointed 2026-09-25: the story's status line stopped being
    // `Not started` when Task 3.11.1's split gave it one. `pnpm invariants`
    // caught it on the same commit, which is what that check is for.
    //
    // **AND IT CANNOT GO RED TODAY — 2026-09-25, Task 3.11.10, and the reason
    // is worth more than the entry.** The invariant needs TWO conditions:
    // Story 3.11 marked complete, AND a row in `LIVE-REHEARSAL.md` still
    // empty. Task 3.11.8 filled the last three empty rows, so marking the
    // story complete no longer makes anything fail — **the check was disarmed
    // by the thing it was written to protect being finished.** A break is one
    // file, so no single substitution can restore both halves.
    //
    // **What to do rather than weaken it**: the day Story 3.11's status says
    // complete, repoint this entry at `LIVE-REHEARSAL.md`, emptying one row's
    // cells, and run it. Then the story's own completion is the first
    // condition and the substitution is the second. Task 3.11.11 carries it.
    // **Padding-independent since 2026-10-13, and that is the repair.** This
    // `find` carried the table's exact column padding. Task 4.9.9 added a much
    // longer row to the same table, **Prettier re-padded every row of it**,
    // and the `find` matched 0 times — caught the same minute by
    // `every-break-can-still-land`. The rule it earns: a break whose target is
    // a **Markdown table cell** must not include the padding, because the
    // padding is a function of the widest row in the table and any later row
    // can change it. The trailing `|` is what carried it, so it is gone.
    find: "| 3.3   | 2026-09-24",
    replace:
      "| 3.3 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 |\n" +
      "x| 3.3   | 2026-09-24 |",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "rehearsal rows",
  },
  // **Epic 4's arm of the same check, and the substitution is the other half.**
  //
  // The Epic 3 entry above blanks a ledger row, because Story 3.11's close
  // supplies the first condition permanently. Epic 4 is the mirror: its seven
  // rows are **already unwatched** — `**OPEN**` in the Date column, with
  // full prose beside them — so the condition the substitution has to
  // supply is the CLOSE. One line in one file, and it is precisely the defect:
  // somebody marks the epic closed while nobody has watched the screen.
  //
  // **Repoint it the day Story 4.9's status says complete**, which is when
  // this substitution stops being available — the same trap the Epic 3
  // entry documents, arriving from the opposite side. At that point the rows
  // must have dates in them or the check is red on `main`, so the entry moves
  // to blanking a row as the Epic 3 one does.
  {
    name: "the-epic-4-close-outruns-the-rehearsal",
    // **Repointed 2026-10-13 by Task 4.9.9, and the move is the finding.**
    // Until the close this entry injected a `Complete` status into Story 4.9's
    // heading, because the story was open and seven rows read `**OPEN**` — one
    // substitution supplied the missing half. The close supplies the status
    // permanently AND fills six rows, waiving the seventh, so that
    // substitution can no longer make the gate fire: the invariant needs the
    // story complete **and** a row that is neither watched nor properly
    // waived, and a break is one file.
    //
    // So the substitution moved to the half that is now variable: it strips
    // the `Owner:` out of the waived row. That proves the conjunct the waiver
    // rests on — **a waiver with no owner is an omission wearing a decision's
    // clothes** — which is the clause a re-implementer adding a waiver escape
    // hatch would be most tempted to leave out.
    proves:
      "Epic 4 closes with seven stories nobody has watched against a real " +
      "feed. The rows are written — they say in detail what each " +
      "sitting needs — and the Date column reads `**OPEN**`, which is " +
      "why the predicate this check had until 2026-10-12 was green on all " +
      "seven: it tested for an EMPTY row, and Epic 3's unwatched rows " +
      "happened to be empty while Epic 4's are not (Task 4.9.5).",
    file: "planning/epic-03-live-market-data/LIVE-REHEARSAL.md",
    // **Superseded 2026-10-13 — kept because the reasoning still governs any
    // break that targets a status line.** This entry used to be keyed on the
    // HEADING rather than on the status line, and that was itself a repair: The first version's `find` was
    // `**Status:** Not started`, which rotted the same day: Task 4.9.1's own
    // Gate 1 edit moved the line to `In progress`, and Task 4.9.9 will move it
    // to `Complete`. A break whose subject is *the close status* cannot key on
    // the close status — the value it needs to be absent is the value the story
    // acquires. `every-break-can-still-land` caught it, which is the half of
    // the rot that is mechanical. The heading is stable, and injecting the
    // status ABOVE the real one is what arms the check, because
    // `/^\*\*Status:\*\*(.*)$/m` takes the FIRST match.
    find: "Owner: Epic 5, by name",
    replace: "Owner, once this row is cleared, is Epic 5",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "names no `Owner:`",
  },

  // **The defect this one plants is one `main` actually carried, for ten
  // days.** Epic 4's `EPIC.md` table and Stories 4.7, 4.8 and 4.9's own
  // `**Depends on:**` lines disagreed after the 2026-09-27 re-order, and
  // #564 repaired it. Nothing was red: `4.6` and `4.7` are both real stories,
  // both directories are on disk, and `pnpm links` reported
  // `1726 cross-file links, 0 broken` with the disagreement in place
  // (re-produced 2026-10-12 by Task 4.9.5 against this exact substitution).
  {
    name: "a-story-disagrees-with-the-epic-table",
    proves:
      "A story's dependency is stated in two places and the two drift apart, " +
      "which is how an epic's execution order quietly becomes unreadable. " +
      "Every mechanical check that looks at one statement at a time is " +
      "green: the named story exists, its directory is there, its link " +
      "resolves. Only comparing the two statements against each other sees " +
      "it (Task 4.9.4, repaired in #564).",
    file:
      "planning/epic-04-market-overview/" +
      "story-08-the-overview-at-universe-scale/STORY.md",
    find: "**Depends on:** 4.6",
    replace: "**Depends on:** 4.7",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "state a dependency their epic's table disagrees with",
  },

  // **The identity clause, broken on its own.** A story is identified by its
  // `# Story N.M` heading rather than by its directory name, because a
  // renumbering moves the heading first and the directory later — and a
  // check keyed on the directory is green through exactly that window. This
  // substitution opens the window: the heading says 4.10, the directory still
  // says `story-08-`, and the two cannot both be right.
  {
    name: "a-story-is-identified-by-its-directory",
    proves:
      "A renumbering leaves a story whose heading and whose directory " +
      "disagree, and a dependency check keyed on the directory compares the " +
      "wrong row — green, against a table that has no row for the " +
      "story the file says it is. Re-produced 2026-10-12: the " +
      "directory-keyed version of this check reported " +
      "`47 stories compared, 0 disagree` on this exact tree.",
    file:
      "planning/epic-04-market-overview/" +
      "story-08-the-overview-at-universe-scale/STORY.md",
    find: "# Story 4.8 —",
    replace: "# Story 4.10 —",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "has no row for Story 4.10",
  },
  {
    name: "a-second-clock-on-the-landing-page",
    proves:
      "The Market Overview grows a clock of its own, which is what " +
      "PRODUCT_SPEC.md §9's sketch invites: it draws `LIVE  10:42:16 ET` " +
      "across the top of this screen, and both halves already exist in the " +
      "chrome. Two surfaces answering *what time is it in the market* can " +
      "disagree — the two-surfaces defect this product has produced four " +
      "times on one screen — and `useMarketClock` ticks, so the second " +
      "caller re-renders every second on the page that is about to hold four " +
      "aggregates over 518 securities.",
    file: "apps/frontend/src/routes/MarketOverview.tsx",
    // **Re-anchored 2026-09-26 by Task 4.2.5**, which gave this route two props
    // and moved the line this entry had named since Task 4.1.4. `CLAUDE.md`:
    // *when you move or reformat anything a break names, run the break* — and
    // the reason it is a rule is that nothing goes red in the meantime. The
    // check is still provable; it was `every-break-can-still-land` that would
    // have said otherwise, an hour later, in the failing direction.
    find: "}: MarketOverviewProps = {}) {",
    replace:
      "}: MarketOverviewProps = {}) {\n" +
      "  // pnpm break: reverted automatically\n" +
      "  useMarketClock();",
    command: ["pnpm", "invariants"],
    expect: "useMarketClock",
  },
  {
    name: "a-second-caller-of-the-live-feed-hook",
    proves:
      "A live table's obvious wiring is one subscription per row. This " +
      "repository has the counterfactual already — `useMarketClock` in " +
      "`AppHeader` gives 0 whole-route re-renders in 20 s where the same " +
      "hook in `App` gives 40 — and at 518 rows that is 518 subscriptions " +
      "behind one socket.",
    file: "apps/frontend/src/routes/SecurityExplorer.tsx",
    find: "  const liveSymbols = useMemo(() => {",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  useLiveFeed({ symbols: [] });\n" +
      "  const liveSymbols = useMemo(() => {",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "call sites use",
  },
  // ## Story 4.2's three, all on the join (Task 4.2.3)
  //
  // The first two prove `one-home-for-the-live-change` and the third proves
  // `one-producer-of-the-overview-aggregate`. All three edit
  // `market-overview.ts`, because that is where the next author of an
  // aggregate over this seam will be standing.
  {
    name: "the-proxies-do-their-own-arithmetic",
    proves:
      "Somebody with the live map and the stored closes in the same function " +
      "writes the subtraction inline. It is right for most of the day, and " +
      "on the evening the nightly backfill catches up the store's last " +
      "session and the live bar's session MEET \u2014 so every figure on the " +
      "screen reads \u22480.00%: well-formed, correctly-formatted, " +
      "correctly-coloured numbers saying the market did not move. " +
      "`changeFromClose`'s same-session branch is the thing that is lost, " +
      "and losing it is invisible (Task 4.2.3).",
    file: "apps/backend/src/market-overview.ts",
    find: "        change: changeFromClose(observed.bar, close),",
    replace:
      "        change: {\n" +
      "          percent:\n" +
      "            close === undefined\n" +
      "              ? null\n" +
      "              : ((observed.bar.close - close.close) / close.close) *\n" +
      "                100,\n" +
      "          basis: close?.session ?? null,\n" +
      "        },",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "never call `changeFromClose`",
  },
  {
    name: "a-second-join-in-a-second-file",
    proves:
      "**The defect the first draft of this guard walked straight past**, " +
      "and the shape Story 4.3 will actually write: a join in a file that " +
      "is not `market-overview.ts`, holding `LastClose` rather than the wire " +
      "type, with both operands INFERRED. The first version of " +
      "`one-home-for-the-live-change` selected on `SecurityLastClose` and " +
      "reported `32 invariants hold.` against exactly this. The other three " +
      "breaks all edit the file where the check already works; this one is " +
      "the second file (Task 4.2.3 review).",
    // `current-market-state.ts` and not a new file, because a break is a
    // substitution in a committed file — and it is the *right* second file
    // anyway: this module's own note says a derivation belongs beside it
    // rather than on it, which is precisely the line somebody crosses here.
    file: "apps/backend/src/current-market-state.ts",
    find: "export const snapshotOf = (",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function sectorMove(\n" +
      "  state: CurrentMarketState,\n" +
      "  closes: ReadonlyMap<Ticker, LastClose>,\n" +
      ") {\n" +
      "  const moves = [];\n" +
      "  for (const [symbol, observed] of state.all()) {\n" +
      "    const close = closes.get(symbol);\n" +
      "    if (close === undefined) continue;\n" +
      "    moves.push({\n" +
      "      symbol,\n" +
      "      percent:\n" +
      "        ((observed.bar.close - close.close) / close.close) * 100,\n" +
      "    });\n" +
      "  }\n" +
      "  return moves;\n" +
      "}\n\n" +
      "export const snapshotOf = (",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "can reach both halves of the join and never call",
  },
  {
    name: "a-second-basis-is-read",
    proves:
      "The basis field is read outside the one function that chooses a " +
      "basis. `previousClose` is not a price, it is the answer to *measure " +
      "from what* \u2014 and a second module asking that question is a second " +
      "same-session policy that nothing holds to the first. Clause one of " +
      "`one-home-for-the-live-change` (Task 4.2.3).",
    file: "apps/backend/src/market-overview.ts",
    find: "    const close = closes.get(symbol);",
    replace:
      "    const close = closes.get(symbol);\n" +
      "    // pnpm break: reverted automatically\n" +
      "    const basis = close?.previousClose ?? close?.close ?? null;\n" +
      "    void basis;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "read it as a basis",
  },
  // ## Story 4.4's two, both on the classifier (Task 4.4.2)
  //
  // One per clause of `one-classifier-for-the-direction-of-a-move`, because
  // the two clauses recognise the defect by different means and a single
  // break would leave one of them unproven. The first edits
  // `market-overview.ts` — where the next author of an aggregate over
  // this seam is standing — and the second edits `sector-ranking.ts`,
  // which is where clause three's population lives.
  //
  // **Neither of these is the break that found the real defect in the check.**
  // `CLAUDE.md`: *a break proves the check works on the code you were looking
  // at.* The first draft of clause two required a character BEFORE the word,
  // so it matched `changePercent` and missed `percent` — and both breaks
  // below would have gone red anyway, because both name a property. It was
  // found by writing the file the next author would write, in
  // `apps/backend/src/market-breadth.ts`, and keeping the transcript of
  // `40 invariants hold.`
  {
    name: "breadth-counted-on-the-raw-sign",
    proves:
      "A breadth count beside the join classifies each figure itself, with a " +
      "comparison rather than through `directionOf`. Two things go wrong and " +
      "neither looks wrong: a +0.004% move is counted an advancer while its " +
      "own row prints `0.00%` — the three-channels-disagreeing defect " +
      "`PriceChange` exists to prevent, expressed as a total — and " +
      "`NaN > 0` and `NaN < 0` are both false, so every non-finite figure " +
      "lands in the final `else`. In a count that is the sentence *518 " +
      "unchanged, 0 advancing, 0 declining*: a confident, well-formed claim " +
      "that the market did not move. Clause two (Task 4.4.2).",
    file: "apps/backend/src/market-overview.ts",
    find: "export function buildMarketOverview(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function countBreadth(entries: readonly { change: " +
      "{ percent: number | null } }[]) {\n" +
      "  let advancing = 0;\n" +
      "  let declining = 0;\n" +
      "  let unchanged = 0;\n" +
      "  for (const entry of entries) {\n" +
      "    const percent = entry.change.percent;\n" +
      "    if (percent === null) continue;\n" +
      "    if (percent > 0) advancing += 1;\n" +
      "    else if (percent < 0) declining += 1;\n" +
      "    else unchanged += 1;\n" +
      "  }\n" +
      "  return { advancing, declining, unchanged };\n" +
      "}\n\n" +
      "export function buildMarketOverview(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "classify a move by comparing it against zero",
  },
  {
    name: "breadth-rounded-then-counted",
    proves:
      "The same count written by somebody who HAS read " +
      "`price-direction.ts`: they reach for `displayedPercent`, which fixes " +
      "the +0.004% half, bind it to a short local and compare that — so " +
      "clause two's pattern cannot see it, and the non-finite half is still " +
      "open, because `displayedPercent(NaN)` is `NaN` and compares false " +
      "both ways. Clause three, which is keyed on the rounding helper's own " +
      "call sites rather than on an identifier's name (Task 4.4.2).",
    file: "packages/shared/src/sector-ranking.ts",
    find: "export function rankSectorFigures(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function countBreadth(moves: readonly number[]) {\n" +
      "  let advancing = 0;\n" +
      "  let declining = 0;\n" +
      "  let unchanged = 0;\n" +
      "  for (const value of moves) {\n" +
      "    const shown = displayedPercent(value);\n" +
      "    if (shown > 0) advancing += 1;\n" +
      "    else if (shown < 0) declining += 1;\n" +
      "    else unchanged += 1;\n" +
      "  }\n" +
      "  return { advancing, declining, unchanged };\n" +
      "}\n\n" +
      "export function rankSectorFigures(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "round a percentage to the displayed precision and then compare",
  },
  {
    name: "a-second-pairing-of-a-sector-and-its-benchmark",
    proves:
      "The inverse of `SECTOR_ETFS` is written by hand, in the module that " +
      "renders eleven rows \u2014 which is where an author is standing when " +
      "they need a label for the symbol the frame carries. One wrong key puts " +
      "XLV's figure on the Financials row and **every number on the screen is " +
      "still right**: it satisfies every arithmetic guard here, passes every " +
      "state grid and is invisible in greyscale. The only thing on the row " +
      "that can contradict it is the printed ticker (Task 4.3.4).\n\n" +
      "**The first version of the check required the ticker to be QUOTED and " +
      'passed green on this exact defect** \u2014 `{ XLK: "Technology", ' +
      "\u2026 }` has eleven bare identifier keys and not one string literal. " +
      "It was found by writing the file Task 4.3.5 would write rather than by " +
      "reading the check, and the substitution below is a bare key for that " +
      "reason.",
    // **The surface that already renders the relationship**, rather than the
    // module that derives it. `UniverseTable.tsx`'s own docblock says
    // *`SECTOR_ETFS` is the table that says XLK is what Technology is measured
    // against, and this page is the first thing in the product to render it* —
    // so a component reaching for a local copy is this file's own temptation
    // and not a hypothetical one. It is also the honest target under the rule
    // that a break editing the file the check was written around proves the
    // least.
    file: "apps/frontend/src/components/UniverseTable/UniverseTable.tsx",
    find: 'const NOT_APPLICABLE = "\u2014";',
    replace:
      "// pnpm break: reverted automatically\n" +
      "const BENCHMARK_LABELS: Record<string, string> = {\n" +
      '  XLK: "Technology",\n' +
      '  XLV: "Health Care",\n' +
      "};\n" +
      "void BENCHMARK_LABELS;\n\n" +
      'const NOT_APPLICABLE = "\u2014";',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "name more than one sector benchmark ticker",
  },
  {
    name: "a-second-overview-aggregate",
    proves:
      "A second call to the builder, added **in the file that already has " +
      "one** \u2014 which is the shape the real regression takes, and the " +
      "shape a count of FILES cannot see. " +
      "`one-subscriber-on-the-upstream-socket` learned that the expensive " +
      "way; this entry is what stops the same check being written twice " +
      "(Task 4.2.3).\n\n" +
      "**Strengthened 2026-09-26 by Task 4.2.4, which added the first " +
      "legitimate call site.** The entry used to add TWO calls at once, " +
      "because there were none; it now adds exactly ONE, which is the real " +
      "regression and the weaker signal \u2014 a counter that has to notice " +
      "1 \u2192 2 rather than 0 \u2192 2.",
    file: "apps/backend/src/market-overview.ts",
    find: "export function buildMarketOverview(\n  inputs: MarketOverviewInputs,\n): readonly MarketOverviewEntry[] {",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function overviewOrEmpty(\n" +
      "  inputs: MarketOverviewInputs,\n" +
      "): readonly MarketOverviewEntry[] {\n" +
      "  return buildMarketOverview(inputs);\n" +
      "}\n\n" +
      "export function buildMarketOverview(\n" +
      "  inputs: MarketOverviewInputs,\n" +
      "): readonly MarketOverviewEntry[] {",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "call sites build the market overview",
  },
  // ## Task 4.2.6's two, on the strip's honest states
  {
    name: "a-second-staleness-sentence",
    proves:
      "The strip's staleness claim gets a second home in the component that " +
      "draws it \u2014 which is where it would be written, because that is " +
      "where an author is standing when they decide a cell should say it " +
      "too. `last prices of the session` is the only sentence on the landing " +
      "page that says a figure is NOT CURRENT, and Story 3.10 settled that a " +
      "degradation is announced in exactly one place; two copies can be " +
      "corrected apart, and the half that rots is the one nobody produced.",
    file: "apps/frontend/src/components/MarketProxyStrip/MarketProxyStrip.tsx",
    find: "        <p className={cx(styles.note)}>{note}</p>",
    replace:
      "        // pnpm break: reverted automatically\n" +
      "        <p className={cx(styles.note)}>\n" +
      "          {note} \u00b7 last prices of the session\n" +
      "        </p>",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "should be written only in",
  },
  {
    name: "the-landing-spec-stops-driving-the-frame",
    proves:
      "The one browser spec that drives an `overview` frame stops driving it " +
      "\u2014 which is how the landing route lost its only figure assertion " +
      "once already. Task 4.2.8 wrote this spec, ran it green, and recorded " +
      "it in its task file, in `docs/GAPS.md` and in a commit message; the " +
      "commit staged `planning` and `docs` only, so `main` received three " +
      "documents describing a mechanism and not the mechanism. `pnpm verify` " +
      "and `pnpm e2e` were both green without it, because a suite cannot miss " +
      "a file it has never heard of, and `landing-route.spec.ts` asserting " +
      "the seven region NAMES passes long before any region holds a number.\n\n" +
      "The substitution is the surviving half of that failure: the file is " +
      "present and no longer exercises the wire. It is keyed on the FRAME " +
      "rather than the filename, so renaming the spec is not a regression " +
      "and deleting its reason for existing is.",
    file: "e2e/specs/overview-proxy-live-update.spec.ts",
    find: '      type: "overview",',
    replace:
      "      // pnpm break: reverted automatically\n" + '      type: "bars",',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "drives an `overview` frame and asserts the figure",
  },
  {
    name: "a-staleness-threshold-in-milliseconds",
    proves:
      "`LIVE-DATA.md` \u00a711.2 refused a per-security staleness threshold " +
      "with a measurement behind it \u2014 an ordinary maximum gap of 187 " +
      "minutes between one security's bars, p50 one minute \u2014 and the " +
      "regression is not a verdict word but the CALENDAR being replaced by " +
      "arithmetic. `if (age > FIVE_MINUTES)` reads as a repair, is one line, " +
      "and is invisible in a green suite because every fixture in the file " +
      "is inside whatever window its author picked.\n\n" +
      "**Repointed 2026-09-26 in the same change that deleted the check's " +
      "second half.** It used to add a `const STALE_AFTER_MS` and prove a " +
      "no-numeric-literal rule \u2014 a tripwire that `3e5` walked straight " +
      "through and that a trailing comment with a digit in it would have " +
      "turned red for nothing. It now performs the actual substitution: the " +
      "calendar read replaced by a duration comparison, which is what the " +
      "surviving clause sees.",
    file: "apps/frontend/src/market/market-proxies.ts",
    find: "    const state = marketSessionStateAt(new Date(now));",
    replace:
      "    // pnpm break: reverted automatically\n" +
      '    const state = { status: now - at.getTime() < 300_000 ? "open" : "x" };',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no longer CALLS",
  },
  {
    name: "the-region-grid-is-capped-again",
    proves:
      "Task 4.1.3's fixed grid comes back \u2014 `height: 82vh` with three " +
      "proportional rows \u2014 and `Sector performance` is capped at 265 px " +
      "with eleven rows, a printed ladder and a two-line footer inside it. " +
      "Because `Region` passes `scrollable` unconditionally the page does not " +
      "look broken: the box reads correct and is SHORT BY SIX ROWS, with the " +
      "weakest sectors below a fold nobody can see the edge of. Measured " +
      "under the break: 264.5 px of box against 443 px of content.",
    // **The defect somebody else will write, rather than the one I just fixed.**
    // Task 4.1.3 argued for a fixed `height` in as many words, for Epic 6's
    // WebGL canvas, and the first person to give the topology a resolved box
    // will reach for it again. Nothing about that edit looks wrong.
    //
    // **One substitution has to land both halves, because either alone is
    // harmless** — which is the shipped repair being belt and braces rather
    // than a weakness in the break. With `min-height` the `fr` rows size to
    // max-content whatever their minimum is (measured: still 461 px with
    // `minmax(0, 1fr)`), and with `minmax(min-content, 1fr)` the tracks hold
    // their content even against a definite height. It takes the pair to cap
    // the region, so the `replace` writes the pair.
    //
    // **Restart the dev server before running this one.** The target is a CSS
    // module and `CLAUDE.md` records the symptom under `pnpm break`: a guard
    // reported as absent when it is there.
    //
    // **Repointed by Task 5.4.1 (2026-10-15), and the mechanism is unchanged.**
    // The re-area gave the grid a fourth row, so the `repeat()` no longer ends
    // the declaration and the old `find` matched nothing —
    // `every-break-can-still-land` caught it in the same `pnpm verify`.
    //
    // **Repointed again by Task 6.2.1 (2026-10-31), same reason, same catch.**
    // Story 6.2's grid reversion collapsed the `repeat(2, …)` of two identical
    // proportional rows into a single middle row — there is now one filled
    // region row rather than two — and gave the topology a resolved box
    // through `Panel.body`/`Region.content` rather than through this row's own
    // `calc()`. The defect this break proves is unchanged: a developer who
    // reaches for a fixed `height` plus a floor-less `1fr` to size a canvas
    // reproduces Task 4.1.3's original cap. `every-break-can-still-land`
    // caught the stale `find` in the same `pnpm invariants` run.
    file: "apps/frontend/src/routes/MarketOverview.module.css",
    find: "  grid-template-rows: auto minmax(min-content, 1fr) auto;",
    replace: "  grid-template-rows: auto minmax(0, 1fr) auto;\n  height: 82vh;",
    command: ["pnpm", "e2e", "overview-sector-region.spec.ts", "--anyway"],
    expect: "does not scroll them",
  },
  {
    name: "a-figure-lands-on-the-wrong-row",
    proves:
      "The permutation with the MAP INNOCENT \u2014 the residual half, and " +
      "the one no grep can reach. `SECTOR_ETFS` is right, the derived " +
      "inverse is right, it is read correctly, and the renderer pairs a row " +
      "with its neighbour's move: rows 5 and 6 exchange figures and every " +
      "other row is untouched. Produced under the break: `5 / Financials / " +
      "XLF / \u25b2 up / +0.12%` \u2014 a real figure for a real sector, on " +
      "the wrong row, with the printed ordinals still ascending and the " +
      "figures no longer descending.",
    // **This is the break the new assertion actually owes, and the one beside
    // it is not.** `two-sectors-swap-their-benchmarks` goes red against the
    // spec Task 4.3.5 shipped, which already asserted the label beside the
    // ticker; what 4.3.7 added is the **figure** in the triple, and this is
    // the defect that separates them. Recorded because it was produced:
    // against the 4.3.5 spec this substitution passes **3 of 3**, green, with
    // two sectors wearing each other's moves.
    //
    // Rows 5 and 6 rather than 1 and 2 on purpose: the old spec asserted the
    // first and last rows' figures by hand, so a transposition at either end
    // was already covered and a break there would prove less than it looked.
    file: "apps/frontend/src/market/sector-performance.ts",
    find: "    rows: figures.map((figure) => {\n      const move = moveOf(figure);",
    replace:
      "    rows: figures.map((figure, index) => {\n" +
      "      const move = moveOf(\n" +
      "        (index === 4 ? figures[5] : index === 5 ? figures[4] : figure) ??\n" +
      "          figure,\n" +
      "      );",
    command: ["pnpm", "e2e", "overview-sector-region.spec.ts", "--anyway"],
    expect: "OWN label, ticker and figure",
  },
  {
    name: "two-sectors-swap-their-benchmarks",
    proves:
      "The permutation \u2014 the one defect class where every individual " +
      "number on the screen is correct. One transposition in the sector " +
      "\u2192 benchmark map and XLF's figure carries the Health Care label: " +
      "it compiles, it lints, it satisfies every arithmetic guard, it sums " +
      "correctly, it appears in no state grid and it survives greyscale. " +
      "Produced under the break: `5 / Health Care / XLF / \u25b2 up / " +
      "+0.31%` \u2014 the rank, the ticker and the figure all XLF's own, and " +
      "the word wrong. `one-pairing-of-a-sector-and-its-benchmark` cannot " +
      "see it, because there is still exactly one table and it is still read " +
      "correctly; only a browser spec that asserts the LABEL beside the " +
      "TICKER beside the FIGURE, over eleven distinguishable figures, can.",
    // **The defect somebody else will write.** Nobody hand-writes an inverse
    // any more \u2014 the invariant refuses one \u2014 so what is left is a
    // transposition in the one table, which is what a twelfth sector, a fund
    // change or an alphabetical tidy-up produces. The substitution is a swap
    // rather than an edit for that reason: one wrong key would leave a ticker
    // unmapped and the row would label itself with its own symbol, which is a
    // visibly different failure and an easier one.
    //
    // **The assertion this proves is only as good as its figures.** A shared
    // or repeated value passes against any permutation, so the spec asserts
    // eleven distinct figures BEFORE it asserts the triple; if that
    // distinctness assertion is ever weakened this break goes green with the
    // map still transposed.
    file: "packages/shared/src/security.ts",
    find: '  health_care: toTicker("XLV"),\n  financials: toTicker("XLF"),',
    replace: '  health_care: toTicker("XLF"),\n  financials: toTicker("XLV"),',
    command: ["pnpm", "e2e", "overview-sector-region.spec.ts", "--anyway"],
    expect: "OWN label, ticker and figure",
  },
  {
    name: "the-settle-becomes-a-delay-plus-a-duration",
    proves:
      "The sector list's two events \u2014 a figure changing and a position " +
      "changing \u2014 are separated in TIME: one settle of stillness, then " +
      "one settle of travel. Written as a literal in the delay position it " +
      "looks identical on screen and is a different product under " +
      "`prefers-reduced-motion`: `tokens.css` resolves the token to `0ms` at " +
      "the one layer that answers the preference, so a literal leaves the " +
      "reader who asked for LESS motion waiting 240\u00a0ms in front of a " +
      "list that is not moving.",
    // **The defect the next author writes, rather than the one just fixed.**
    // `transition: transform 240ms ease 240ms` is what anybody reaches for
    // first, and the token spelling looks like pedantry until you read the
    // `@media` block in `tokens.css`. Nothing about the edit looks wrong: the
    // gesture is byte-identical for every reader without the preference set,
    // which is every reviewer.
    //
    // **The same substitution also turns `overview-sector-order.spec.ts`'s
    // reduced-motion half red**, at `expect(await transformsSeen(page)).toBe(0)`
    // \u2014 the row is held under its inverse transform for 240\u00a0ms with
    // nothing happening, which is the whole defect, sampled every animation
    // frame. The registered command is the invariant because it needs no pair
    // running.
    //
    // No dev-server restart is needed for this one although its target is a CSS
    // module: the command reads the file, not the page.
    file: "apps/frontend/src/components/RankedList/RankedList.module.css",
    find: "    var(--motion-ease-standard) var(--motion-duration-settle);",
    replace: "    var(--motion-ease-standard) 240ms;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "not twice",
  },
  {
    name: "a-break-that-can-no-longer-land",
    proves:
      "A break whose `find` no longer matches proves nothing, and nothing " +
      "says so: breaks are deliberately outside `pnpm verify` because several " +
      "need a browser or a database. Two arrival-rule entries rotted this way " +
      "on 2026-09-21 — Task 3.5.4 gave `useArrival` a third argument, " +
      "Prettier wrapped the call, and both entries silently stopped landing.",
    // **The registry breaking itself**, which is the only honest target: the
    // claim is about `breaks.mjs`, so the defect has to live there.
    //
    // **The find spans two lines on purpose.** A single-line literal taken
    // from this file appears twice the moment it is written down here — once
    // where it belongs and once inside this entry — and the harness refuses a
    // substitution that matches more than once. Writing it as a concatenation
    // puts a `\n` ESCAPE in this file's source where the target has a real
    // newline, so the entry cannot match itself.
    file: "scripts/breaks.mjs",
    find:
      '    find: "  const liveSymbols = useMemo(() => {",\n' + "    replace:",
    replace:
      "    // pnpm break: reverted automatically\n" +
      '    find: "  const liveSymbols = useMemoNOPE(() => {",\n' +
      "    replace:",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "can no longer land",
  },
  {
    name: "the-producer-forgets-to-rank-the-sectors",
    proves:
      "The sector ranking actually runs between the server and the screen. " +
      "`rankSectorFigures` is called in exactly one place in shipped code \u2014 " +
      "`toWireMarketOverview`, which is handed the eleven in `SECTORS`' " +
      "declared order \u2014 and **nothing in the browser ranks**, so a frame " +
      "that arrives unranked is drawn faithfully, in the wrong order, with " +
      "every figure on it correct and every printed ordinal ascending. The " +
      "three sector specs that serve their own already-ranked frames all stay " +
      "green under this substitution, which is why this one exists: it is the " +
      "only spec in the suite that reads a frame the real gateway produced. " +
      "Produced under the break: the drawn figures came back " +
      "`1.32, -0.18, 0.67, 0.89, 0.99, 1.07, 0.35, 0.32, -0.31, 0.86, 0.37` " +
      "against a descending expectation \u2014 an assertion failure with the " +
      "file's other test still passing.",
    // **The defect the next author writes.** Nobody deletes a comparator; what
    // happens is that a second section is added to the aggregate and the new
    // one is encoded without going through the rank \u2014 which is this exact
    // line with `rankSectorFigures` missing. The clause is the **call**, not
    // the function, for that reason.
    //
    // **`build: true` is load-bearing here and the reason cost a diagnosis.**
    // `pnpm e2e` drives the running dev pair, which serves `dist/`, and the
    // backend's watch loop did **not** rebuild on the restore during Task
    // 4.3.8 \u2014 leaving a byte-identical source beside a broken `dist/`,
    // which is a red suite that looks exactly like a flake. The harness builds
    // both ways, so the tree and the process it drives cannot disagree.
    file: "apps/backend/src/market-overview.ts",
    find: "sectors === undefined ? undefined : rankSectorFigures(encode(sectors));",
    replace: "sectors === undefined ? undefined : encode(sectors);",
    command: ["pnpm", "e2e", "overview-sector-ranking.spec.ts", "--anyway"],
    expect: "strongest first, keyless last",
    build: true,
  },
  {
    name: "the-population-is-stated-as-a-literal",
    proves:
      "No shipped sentence states the size of the tracked universe as a " +
      "figure. Every surface naming the population reads it off the frame, " +
      "so this product cannot say *503* on a screen where the frame said " +
      "something else \u2014 which it did, for a day, in the one story whose " +
      "entire subject is the denominator. `MarketOverview.tsx` read " +
      '*"among the 503 companies we track"* in the state where the frame ' +
      "arrived and its breadth section was REFUSED, which is precisely the " +
      "state with no readable denominator; Task 4.4.8's produced state grid " +
      "drew a frame carrying `tracked: 400`, its section refused, and the " +
      "region saying 503. The repair was NO number rather than a different " +
      "one \u2014 ADR 0029's defer rule applied to a clause.",
    // **The clause is `we track`, not the number**, because `CLAUDE.md` says to
    // prefer one the re-implementer cannot avoid writing. A grep for `503`
    // rots the day the curation changes size, says nothing about `518`, and
    // would fire on an HTTP status — of which this frontend discusses
    // several. `we track` is this product's own phrase for the population,
    // written identically in the ledger's heading, in its spoken claim and in
    // the region's sentence.
    //
    // **The break is deliberately in a DIFFERENT file from the defect that
    // shipped**, and a different number. The real defect was in
    // `MarketOverview.tsx` and said 503; this one is in the view builder's
    // heading and says 518 — because a break that edits the file the check
    // was written around proves only that the check sees that file. Both were
    // run at the time this entry was added and both went red.
    file: "apps/frontend/src/market/market-breadth.ts",
    find: "    setHeading: `Of the ${String(tracked)} we track`,",
    replace:
      "    // pnpm break: reverted automatically\n" +
      '    setHeading: "Of the 518 we track",',
    command: ["pnpm", "invariants"],
    expect: "state the population as a figure rather than reading it off",
    // No `build:` \u2014 unlike its neighbour this check reads SOURCE, so the
    // bundle is irrelevant and a rebuild either side would be four minutes
    // spent proving nothing.
  },
  {
    name: "the-breadth-buckets-are-transposed",
    proves:
      "The breadth count's one translation is wrong. `directionOf` answers " +
      "`positive | negative | unchanged` about a NUMBER and the market's words " +
      "for the same three facts are *advancing*, *declining* and *unchanged*, " +
      "so `bucketOf` is the single place the two vocabularies meet \u2014 and a " +
      "transposition there is a count that is individually well-formed in " +
      "every field: the identity still holds, `measured` is still the sum of " +
      "its own accumulators, `tracked` is still the set, the screen still " +
      "agrees with the frame, and the headline's glyph, word and sign all " +
      "still agree with each other. Nothing in a browser can see it from the " +
      "frame alone, because breadth is a REDUCTION and the frame carries no " +
      "recoverable input. Produced under the break: `advancing: 166, " +
      "declining: 335` against a recount of `advancing: 335, declining: 166` " +
      "taken from `GET /securities`' own closes \u2014 an assertion failure " +
      "with the file's other two tests still passing, which is the design: a " +
      "partition claim is not a direction claim.",
    // **The defect the next author writes**, and it is why the clause is the
    // translation rather than the tally: nobody inverts an accumulator, but the
    // three wire names are not the three direction names, and this `switch` is
    // the one place somebody has to write the pairing out. Its own docblock
    // says so.
    //
    // **It only goes red on a store that holds closes.** The recount reads
    // `GET /securities`' `lastCloses`, so on CI's store \u2014 518 securities,
    // zero bars \u2014 the test SKIPS with its reason printed rather than
    // passing vacuously, and this break is unprovable there. That is the same
    // shape as `the-producer-forgets-to-rank-the-sectors`, which needs a ranked
    // order no gated machine can produce.
    //
    // `build: true` for that entry's recorded reason: `pnpm e2e` drives the dev
    // pair, which serves `dist/`, and a watch loop that rebuilds on the break
    // and not on the restore leaves byte-identical source beside a broken
    // `dist/` \u2014 a red suite that reads exactly like a flake.
    file: "apps/backend/src/market-breadth.ts",
    find:
      '    case "positive":\n      return "advancing";\n' +
      '    case "negative":\n      return "declining";',
    replace:
      "    // pnpm break: reverted automatically\n" +
      '    case "positive":\n      return "declining";\n' +
      '    case "negative":\n      return "advancing";',
    command: ["pnpm", "e2e", "overview-breadth-counts.spec.ts", "--anyway"],
    expect: "recounted from the store's own closes",
    build: true,
  },
  {
    name: "the-landing-page-subscribes-to-nothing",
    proves:
      "The landing route's subscription is the full tracked universe " +
      "since Task 6.7.1 — `useSecurities()`'s own fetch, read directly " +
      "rather than rebuilt from the overview frame's sections — because " +
      "Story 6.7's Gate 1 widened it so that selecting ANY of the 516 " +
      "nodes has a live fact to show, not only the ~25–30 the old " +
      "per-section key ever named. A regression back to a narrower " +
      'subscription drops `observations.get("XLK")` to permanently ' +
      "`undefined`, and the sector arrival mark Story 4.3 designed, drew " +
      "and tested cannot fire. Produced under the break: `the page has " +
      "not subscribed to XLK — it asked for `.",
    // **Supersedes `the-landing-page-asks-only-for-the-proxies`, retired by
    // this same task.** That entry proved a narrowing mechanism — a
    // per-section key collapsing to `figures` alone — that Task 6.7.1
    // deleted outright: there is no section union left to collapse, so its
    // `find` could never match again and repointing it would have been
    // dishonest about what regressed. The REAL regression this design can
    // still suffer is the one this entry proves: `liveSymbols` stops
    // reading the universe fetch. **The defect somebody else will write**
    // is the most innocent-looking one — a conditional that looks
    // unchanged but no longer resolves to the mapped array on the happy
    // path, which is why the substitution keeps the `useMemo` and its
    // dependency intact and only changes what it RETURNS.
    file: "apps/frontend/src/routes/MarketOverview.tsx",
    find:
      '      universe.state === "loaded"\n' +
      "        ? universe.securities.map((security) => security.symbol)\n" +
      "        : EMPTY_LIVE_SYMBOLS,\n",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      EMPTY_LIVE_SYMBOLS,\n",
    command: ["pnpm", "e2e", "overview-frame-sections.spec.ts", "--anyway"],
    expect: "has not subscribed to XLK",
  },
  {
    name: "the-graph-level-mark-is-keyed-on-the-score",
    proves:
      "The topology's graph-level live-update mark (Task 6.7.2) is fired " +
      "from an effect watching `liveFeed.observations` — a reference that " +
      "changes only when a bar genuinely arrived — never `overview`, " +
      "whose own identity changes on every one of the gateway's up-to-" +
      "16-a-minute recomputes whether or not a price moved " +
      "(`sameLiveFeedView`'s own docblock). `an-arrival-mark-is-keyed-on-" +
      "the-arrival` (Task 6.7.4) widens to see this call site, never a " +
      "second, parallel check — the same shape the `arrival:`/`useArrival`" +
      " clauses already forbid for a value, applied to an effect's own " +
      "dependency array since `markBurst()` itself takes no argument to " +
      "key. Produced under the break: the mark fires on every recompute, " +
      "up to sixteen times a minute, which is exactly the shape Decision " +
      "1's own reversal trigger (`--motion-duration-decay`'s docblock: " +
      '"the first surface where it fires more than once a second") exists ' +
      "to catch.",
    // **Confirmed to pass WRONGLY before this task widened the check**:
    // before Task 6.7.4, nothing in `an-arrival-mark-is-keyed-on-the-
    // arrival` mentioned `markBurst` at all — the check's own two existing
    // clauses match only an `arrival:`/`arrival={…}` assignment or a
    // `useArrival(…)` call, neither of which a zero-argument
    // `TopologyRenderer` method is. So this exact substitution, applied to
    // the tree as it stood before this task's own widening, left `pnpm
    // invariants` reporting a clean run — proving the gap this task closes
    // was real rather than theoretical.
    file: "apps/frontend/src/routes/MarketOverview.tsx",
    find: "    topology.current?.markBurst();\n  }, [observations]);",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    topology.current?.markBurst();\n  }, [overview]);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect:
      "markBurst() called from an effect whose own dependency array is [overview]",
  },
  {
    name: "the-proxy-section-is-taken-negatively",
    proves:
      "The proxy section of the overview frame is defined as the COMPLEMENT " +
      "of the sector set rather than as the proxy set. It is observationally " +
      "identical today — the join is handed fifteen symbols — and it " +
      "is a loaded gun: Story 4.4's breadth count widens the join to the 503 " +
      "equities, and a complement then puts every one of them in " +
      "`overview.figures`. Hundreds of cells in a strip built for four, a " +
      "~56 KB frame, and `market-proxies.ts`' five folds (`newest`, " +
      "`sharedBasis`, `sharedClosingSession`) computing over 507 entries, " +
      "with no compile error, no failing test and every individual number on " +
      "screen correct. Story 4.3's comment there warned against a SLICE and " +
      "could not cover this, because the sector predicate was positive and " +
      "the proxy one was not.",
    // **No browser can see this one and that is why the grep exists.** The
    // two filters return identical arrays until the join widens, so the
    // pass-through assertion in `overview-frame-sections.spec.ts` is green
    // under both — verified by hand before this entry was written, and
    // recorded in Task 4.4.1. The check is therefore over the SHAPE of the
    // split rather than over its output, and this is the substitution it is
    // written around.
    file: "apps/backend/src/index.ts",
    find: "    proxies: entries.filter((entry) => isProxySymbol.has(entry.symbol)),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    proxies: entries.filter((entry) => !isSectorSymbol.has(entry.symbol)),",
    command: ["pnpm", "invariants"],
    expect: "does not name its own set",
  },
  // ## The fourth section — Task 5.4.2, and the break that pays for widening
  // ## `each-overview-section-names-its-own-set` to see a WRAPPED property
  //
  // That check read each section's property **to the end of its line** until
  // 2026-10-15, and a section whose value is a call no longer fits on one. Two
  // measured failures, both transcripts in `TASK-02`:
  //
  //   - with a fourth section on disk built from a hand-rolled pass of its own
  //     and no row covering it, the run reported `60 invariants hold.`;
  //   - with a naive row added to the **line-keyed** matcher, the run was red
  //     on the CORRECT code, reading the value as `unusualActivity({` — which
  //     is the failure mode where the honest-looking repair is to make the
  //     check say less.
  //
  // The substitution below is the first of those: the file the next story
  // writes, which calls `eligibleMoves` **nowhere** so the one-pass clause in
  // `breadth-is-counted-over-the-equities-alone` stays green.
  {
    name: "a-section-is-built-from-a-pass-of-its-own",
    proves:
      "A fourth overview section builds its own eligibility pass inline " +
      "rather than reading the shared one — `moves: equities.flatMap(…)` — " +
      "which typechecks, runs, and calls `eligibleMoves` nowhere, so the " +
      "one-pass clause is intact. What it loses is the **window**: an author " +
      "writing their own pass has no reason to remember a freshness cutoff, " +
      "so the region's three counts are taken over every equity with a " +
      "measurable move while `Market breadth` and `Movers` twenty-four " +
      "pixels away are taken over the ones heard from in the last five " +
      "minutes. Three denominators, two populations, every figure " +
      "well-formed. It is also the shape the line-keyed matcher could not " +
      "read at all, which is why this break exists (Task 5.4.2).",
    file: "apps/backend/src/index.ts",
    find: "      moves: eligible,\n",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      moves: {\n" +
      '        qualifier: { basis: "observed", windowMinutes: 5 },\n' +
      "        moves: equities.flatMap((entry) =>\n" +
      '          entry.state === "live" && entry.change.percent !== null\n' +
      "            ? [{ entry, percent: entry.change.percent }]\n" +
      "            : [],\n" +
      "        ),\n" +
      "        tracked: equities.length,\n" +
      "      },\n",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "`unusual:` section does not name its own set",
  },
  {
    name: "a-section-is-handed-the-join-whole",
    proves:
      "A section of the overview frame is handed the join's whole answer " +
      "instead of its own members — which is the shortest thing to write " +
      "when the next story needs the whole answer for a count, and it is " +
      "wrong in the one direction nobody looks: the SECTION, not the " +
      "aggregate. The strip then draws every security the join saw. This is " +
      "the half `each-overview-section-names-its-own-set` cannot prove on its " +
      "own, because what goes wrong is a number on the wire rather than a " +
      "shape in a file.",
    // **`build: true` for `the-producer-forgets-to-rank-the-sectors`' reason**,
    // which cost a diagnosis there: `pnpm e2e` drives the dev pair, the pair
    // serves `dist/`, and the backend's watch loop did not rebuild on the
    // restore — a byte-identical source beside a broken build, which
    // reads exactly like a flake.
    file: "apps/backend/src/index.ts",
    find: "entries.filter((entry) => isProxySymbol.has(entry.symbol))",
    replace: "entries",
    command: ["pnpm", "e2e", "overview-frame-sections.spec.ts", "--anyway"],
    expect: "exactly the four index proxies",
    build: true,
  },
  {
    name: "the-breadth-count-includes-the-funds",
    proves:
      "Breadth is counted over the join's WHOLE answer rather than over the " +
      "503 equities — which since Task 4.4.4 widened the join to 518 is the " +
      "shortest thing to write, because `entries` is sitting there already " +
      "in the right shape. The count then includes `SPY` and the eleven " +
      "sector SPDRs ALONGSIDE their own constituents, which makes " +
      "`Market breadth` and `Market proxies` non-independent: in a " +
      "one-sided market all fifteen fall the same way as the names inside " +
      "them, shifting the figure by up to ~2.9 points toward the majority. " +
      "No compile error, no failing test, three plausible counts, and every " +
      "number on screen individually correct.",
    // **This check's own first draft was green on this substitution**, and
    // that is why the clause it tests is the SET rather than the derivation:
    // a draft asserting the section was taken from `entries` is satisfied by
    // the defect being the defect. Task 4.4.4 kept the transcript.
    //
    // A grep rather than a browser, deliberately: the counts are
    // well-formed in both states and the difference is fifteen out of ~500,
    // so nothing a spec can assert tells them apart — and on CI, with zero
    // bars, every figure is `unknown` and both states count zero.
    //
    // **Repointed 2026-10-08 by Task 4.5.4**, which extracted the eligibility
    // pass so the movers could be a selection from the same array this count
    // is a tally of. The substitution is the same defect written the new
    // shortest way — the pass taken over the join's whole answer — and it is
    // now red for two reasons rather than one: the `breadth:` line stops
    // naming the binding, and `index.ts` holds two eligibility passes.
    file: "apps/backend/src/index.ts",
    find: "    breadth: marketBreadth(eligible),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    breadth: marketBreadth(eligibleMoves(entries, { asOf, marketOpen })),",
    command: ["pnpm", "invariants"],
    expect: "does not name",
  },
  // ## Task 4.5.4's one, on the population a RANKING is taken over
  //
  // **The defect is a second eligibility pass, not a wrong filter**, and that
  // is what the substitution had to be: `topMovers` takes `EligibleMoves`, so
  // `movers: equities` does not compile and the type system already holds that
  // door. What compiles, runs and looks right is a second **pass** — over the
  // join's whole answer, because `entries` is sitting there in the right
  // shape and the line reads like the one above it.
  //
  // What it costs is two things at once. The ranked list then holds `SPY` and
  // `XLE` — drawn a third time, twenty-four pixels from a sector row and a
  // proxy cell asserting the same figures, which is one fact with three homes
  // — and its denominator becomes 518 beside a breadth count of 503 **on the
  // same screen**, two regions apart. Both lists are well-formed, correctly
  // ordered and individually correct.
  //
  // **Confirmed passing WRONGLY first**, which is the procedure `CLAUDE.md`
  // added on 2026-09-26: the three-link chain in
  // `breadth-is-counted-over-the-equities-alone` and the two-row `SECTIONS`
  // table were both green against this exact line. The transcript is in
  // `TASK-04`.
  {
    name: "a-mover-ranked-over-the-whole-universe",
    proves:
      "The movers are ranked over a SECOND eligibility pass, taken over the " +
      "join's whole answer rather than over the one the breadth count is a " +
      "tally of. The list then carries `SPY` and the sector SPDRs beside " +
      "their own constituents — the same figures two other regions are " +
      "already asserting, twenty-four pixels away — and states a denominator " +
      "of 518 beside a breadth count of 503 on the same screen. It " +
      "typechecks, it runs, every row is ordered correctly and every number " +
      "on it is individually right (Task 4.5.4).",
    file: "apps/backend/src/index.ts",
    find: "    movers: eligible,",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    movers: eligibleMoves(entries, { asOf, marketOpen }),",
    command: ["pnpm", "invariants"],
    expect: "the one eligibility pass",
  },
  // **The ranking's denominator — Task 4.5.6, two breaks for two halves.**
  //
  // The first is the half nothing below a real browser's accessibility tree
  // can see; the second is the half that is numerically invisible in every
  // state anybody photographs. Both were produced against the shipped files
  // before they were registered, and the **first draft** of the check they
  // prove reported `46 invariants hold.` against a third variant — the route
  // handing `breadth.claim` in as a prop — which is why the check now requires
  // every rendering of the clause to be rooted at `view.claim`. The transcript
  // is in `TASK-06`.
  {
    name: "the-rankings-denominator-is-silenced",
    proves:
      "The movers region's footer — the only place on that surface that says " +
      "what the two lists were ranked over — is swept into the accessibility " +
      "tree's blind spot by an `aria-hidden` it inherits from the siblings it " +
      "sits among. `RankedList`'s `.rules` and `.ladder` both carry one " +
      "legitimately, so the edit reads as tidying. The region draws NO " +
      "ladder and prints no denominator anywhere, so after it a listener " +
      "gets ten ranked rows with nothing to measure the selection against — " +
      "a top five over 446 of 503 that looks exactly as confident as one " +
      "over all of them. The DOM is correct, every component test passes, " +
      "every browser spec that reads text passes, and axe is silent.",
    file: "apps/frontend/src/components/Movers/Movers.tsx",
    find: "      <p className={cx(styles.claim)}>",
    replace: '      <p className={cx(styles.claim)} aria-hidden="true">',
    command: ["pnpm", "invariants"],
    expect: "hides the region's only denominator",
  },
  {
    name: "the-ranking-reads-the-breadth-denominator",
    proves:
      "The ranked region's sentence is built from the BREADTH section's " +
      "count rather than from the movers section's own `eligible`. The two " +
      "are the same number by construction — one eligibility pass over one " +
      "array, consumed twice — so every state anybody photographs is " +
      "byte-identical and no test can tell. It is still wrong: " +
      "`encodeBreadth` drops the whole breadth section on one non-finite " +
      "count (ADR 0031), and the ranked region then states no denominator at " +
      "all in precisely the state `WireMoverLists.eligible` was added to " +
      "survive — which is a ranked list with no denominator, the one thing " +
      "Story 4.5 must not ship.",
    file: "apps/frontend/src/market/movers.ts",
    find: "    count: movers.eligible,",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    count: breadth.measured,",
    command: ["pnpm", "invariants"],
    expect: "reaches the breadth section",
  },
  {
    name: "the-denominator-is-drawn-and-not-spoken",
    proves:
      "The breadth region's footer carries two renderings of one sentence in " +
      "one `<p>` — a drawn method clause and a visually-hidden denominator " +
      "sentence — and the next reader deletes the second as a duplicate. It " +
      "reads like one. The ladder that prints N is `aria-hidden`, so after " +
      "that edit the denominator this story exists to put on screen reaches " +
      "NO LISTENER: the three counts arrive with nothing to measure them " +
      "against. The DOM is correct either way, every component test passes, " +
      "every browser spec passes, and axe is silent — the only instrument " +
      "that can see it is `Accessibility.getFullAXTree` in a real browser.",
    // **Chosen over the two other plausible edits**, both of which this check
    // also refuses and both of which were produced before it was registered:
    // `aria-hidden` swept onto the spoken span from the drawn sibling beside
    // it, and `.spoken` "simplified" from the clip-rect idiom to
    // `display: none`. This one is the likeliest, because it is the one a
    // reader makes while believing they are removing a duplicate — the other
    // two need somebody to be editing accessibility deliberately.
    file: "apps/frontend/src/components/BreadthLedger/BreadthLedger.tsx",
    find:
      "            <span className={cx(styles.spoken)}>" +
      "{view.claim.spoken}</span>\n",
    replace: "            {/* pnpm break: reverted automatically */}\n",
    command: ["pnpm", "invariants"],
    expect: "expected exactly 1",
  },
  // **The narrow grid is re-laid and the DOM is not — Task 4.4.7.**
  //
  // The landing route's six regions each name a grid area, so source order and
  // drawn order are two independent facts: the stylesheet can be re-laid
  // without touching the route. Task 4.4.7's decision is that the DOM holds the
  // **≤860 order**, because that is the layout where sequence *is* the
  // hierarchy — and there are six tab stops inside the grid, so the order is a
  // keyboard reader's route through the screen rather than a detail of markup.
  //
  // The substitution is the edit the next author makes: **two lines of
  // `grid-template-areas` swapped at ≤860**, which is `CLAUDE.md`'s own
  // *every breakpoint that narrows a grid must restate its areas* arriving one
  // step later — the areas get restated and the DOM does not follow. It is
  // chosen over re-ordering the JSX deliberately: a reverted JSX order is
  // caught by the spec's *names* assertion, which is the half already proved by
  // construction, while this reaches the **geometric** half, which only a
  // browser can see. jsdom computes no layout, so every unit and component test
  // in this repository passes against it.
  {
    name: "the-narrow-grid-is-re-laid-without-the-dom",
    proves:
      "The landing route's \u2264860 reading order stops matching its source " +
      "order, so a keyboard reader and a screen reader meet the regions in an " +
      "order the screen does not show \u2014 a WCAG 1.3.2 / 2.4.3 defect that is " +
      "structurally invisible below a real browser (Task 4.4.7).",
    file: "apps/frontend/src/routes/MarketOverview.module.css",
    find: '      "breadth"\n      "sectors"',
    replace: '      "sectors"\n      "breadth"',
    command: ["pnpm", "e2e", "overview-region-order.spec.ts", "--anyway"],
    expect: "is not below Market breadth",
  },
  // **The narrow row inherits its tracks — Task 4.5.1.**
  //
  // `every-row-variant-restates-its-tracks` holds rule 2 of
  // `RankedList.module.css`: every selector stating an explicit track list
  // above 37rem states one below it, even where the two come out identical.
  //
  // The substitution deletes the **movers** row's narrow restatement and
  // leaves its wide one, which is the file's own measured defect one step
  // further on: the five-track list would then apply at 390, where the row
  // draws four cells into a 342 px region, and the two that no longer fit grow
  // implicit tracks — inside a `subgrid`, which cannot grow columns beyond the
  // range it adopts, that is a **second row of the `<li>`**. The same omission
  // on `.bar` made every row 33 px instead of 26 and the region 503 instead of
  // 461, and was found by `pnpm probe` and by nothing else.
  //
  // **The check was proved on a different defect first**, which is the half a
  // break cannot reach: a break edits the file the check was written around,
  // so it cannot tell a check that works from one that was fitted to this
  // text. The first draft — a grep for `.movers` inside the narrow block —
  // was green against a third variant added to the wide block and forgotten in
  // the narrow one, which is the defect the *next* story writes rather than
  // this one. The shipped check keys on the division instead: a row variant
  // **is** a `grid-template-columns` declaration, and the pairing is what the
  // re-implementer cannot avoid.
  {
    name: "the-narrow-row-inherits-its-tracks",
    proves:
      "A row variant states its tracks at one width and inherits them at " +
      "another, so a cell with nowhere to go grows an implicit track and " +
      "every row of the list changes height — invisible to jsdom, to axe " +
      "and to every test below `pnpm probe` (Task 4.5.1).",
    file: "apps/frontend/src/components/RankedList/RankedList.module.css",
    find:
      "  .movers {\n" +
      "    grid-template-columns: 2ch 64px minmax(0, 1fr) 68px;\n" +
      "    column-gap: var(--space-8);\n" +
      "  }\n",
    replace: "  /* pnpm break: reverted automatically */\n",
    command: ["pnpm", "invariants"],
    expect: "state a track list above 37rem and none below it",
  },
  // ## Task 4.5.2's two, both on the order of a move
  //
  // One per clause of `one-comparator-for-the-order-of-a-move`, because the
  // two clauses recognise the defect by different means and a single break
  // would leave one unproven. Both edit `market-overview.ts` — where the next
  // author of an aggregate over this seam is standing, and the honest target
  // under the rule that a break editing the module the check was written
  // around proves the least.
  //
  // **Neither of these is what found the real defect in the check.** That was
  // `apps/backend/src/market-movers.ts`, the file the next story would write,
  // run against `docs/GAPS.md`'s own candidate clause — *the subtraction of
  // two displayed percentages* — which reported `45 invariants hold.` with
  // that file in the walked population of 60. The next author subtracts two
  // ranking keys and rounds nothing, and the narrow clause had no anchor in
  // the home and never could have had one.
  {
    name: "movers-ranked-by-a-second-comparator",
    proves:
      "A top-N beside the join ranks the figures itself, with a subtraction " +
      "rather than through `compareByMove`. Two things go wrong and neither " +
      "looks wrong on screen: the `?? 0` places a security we have heard " +
      "nothing about among the genuinely flat ones — ADR 0029's false " +
      "impression expressed as a RANK POSITION — and the raw subtraction " +
      "un-holds *two figures equal at displayed precision never swap*, so a " +
      "list whose members are 0.003% apart and both print `+0.41%` " +
      "re-orders up to ~16 times a minute with nothing on it changing. " +
      "Clause two (Task 4.5.2).",
    file: "apps/backend/src/market-overview.ts",
    find: "export function buildMarketOverview(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function topMovers(\n" +
      "  figures: readonly WireOverviewFigure[],\n" +
      "  limit: number,\n" +
      "): readonly WireOverviewFigure[] {\n" +
      "  return [...figures]\n" +
      "    .sort(\n" +
      "      (left, right) =>\n" +
      "        (right.changePercent ?? 0) - (left.changePercent ?? 0),\n" +
      "    )\n" +
      "    .slice(0, limit);\n" +
      "}\n\n" +
      "export function buildMarketOverview(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "order one move against another outside the one comparator",
  },
  {
    name: "movers-rounded-then-sorted",
    proves:
      "The same top-N written by somebody who HAS read `sector-ranking.ts`: " +
      "they reach for `displayedPercent`, which fixes the displayed-tie " +
      "half, bind it to a short local and sort on that — so clause two's " +
      "pattern cannot see it, because neither operand names a move. The " +
      "absent-key half is still open, and so is the tie's direction: the " +
      "rounding makes two display-equal figures compare 0, and whether the " +
      "arrival order survives then depends on this author's comparator " +
      "rather than on the one home's. Clause three, which is keyed on the " +
      "rounding helper's own call sites rather than on an identifier's name " +
      "(Task 4.5.2).\n\n" +
      "`displayedPercent` is deliberately left unimported by the " +
      "substitution: the clause is a grep over the file's text, and an " +
      "import line is exactly the incidental a re-implementer might write " +
      "differently.",
    file: "apps/backend/src/market-overview.ts",
    find: "export function buildMarketOverview(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function topMovers(\n" +
      "  figures: readonly WireOverviewFigure[],\n" +
      "  limit: number,\n" +
      "): readonly WireOverviewFigure[] {\n" +
      "  const scored = figures.map((figure) => ({\n" +
      "    figure,\n" +
      "    at: displayedPercent(readMove(figure)),\n" +
      "  }));\n" +
      "  scored.sort((left, right) => right.at - left.at);\n" +
      "  return scored.slice(0, limit).map(({ figure }) => figure);\n" +
      "}\n\n" +
      "export function buildMarketOverview(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "round a percentage to the displayed precision and sort",
  },
  // ## Task 5.4.2's one, on the order of a PERCENTILE
  //
  // A sibling of the two above rather than a third clause of them: a
  // percentile comparator keyed on `rank` — the wire field's own name —
  // matches none of `one-comparator-for-the-order-of-a-move`'s words and slips
  // past it entirely, which ADR 0043's lesson predicts one quantity over.
  //
  // **The substitution is the file the next story writes**, not a dent in the
  // module the check was written around: a second top-N over the ordinals,
  // written inline in `market-unusual.ts`' own builder, with **no sort call
  // and no import from the home**. It was produced as a whole planted file
  // first — `apps/backend/src/market-unusual-top.ts` — and against the obvious
  // draft of the check (one declaration of each name, in the home) the run
  // reported `60 invariants hold.` with the second order on disk. The
  // transcript is in `TASK-02`.
  {
    name: "unusual-ranked-by-a-second-comparator",
    proves:
      "A top-N over the price percentile ranks the rows itself, by comparing " +
      "two ordinals in a hand-rolled insertion rather than through " +
      "`compareByPercentile`. Nothing on screen looks wrong: both orders are " +
      "ordinal-descending, and what the second one loses is the **declared " +
      "tie-break**. Integer ordinals over 501 securities make ties routine — " +
      "at most 100 distinct values for 501 candidates — and a comparator " +
      "that leaves a tie in the array's arrival order leaves it in the " +
      "JOIN's, which re-orders under a live feed up to ~16 times a minute, " +
      "so two securities on one ordinal swap under a reader with nothing " +
      "having changed. It carries no sort call and imports nothing, so a " +
      "`.sort(`-keyed or name-keyed clause passes on it (Task 5.4.2).",
    file: "apps/backend/src/market-unusual.ts",
    find: "export function unusualActivity(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "function mostUnusual(\n" +
      "  scored: readonly WireUnusualRow[],\n" +
      "  limit: number,\n" +
      "): readonly WireUnusualRow[] {\n" +
      "  const top: WireUnusualRow[] = [];\n" +
      "  for (const candidate of scored) {\n" +
      "    let at = top.length;\n" +
      "    while (at > 0) {\n" +
      "      const above = top[at - 1];\n" +
      "      if (above === undefined) break;\n" +
      "      if (above.rank >= candidate.rank) break;\n" +
      "      at -= 1;\n" +
      "    }\n" +
      "    if (at >= limit) continue;\n" +
      "    top.splice(at, 0, candidate);\n" +
      "    if (top.length > limit) top.pop();\n" +
      "  }\n" +
      "  return top;\n" +
      "}\n\n" +
      "export function unusualActivity(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "order one ordinal against another outside the one comparator",
  },
  // **The hold at two lists — Task 4.5.7, three breaks.**
  //
  // All three were produced against the shipped files before they were
  // registered, and each transcript is in `TASK-07`. The first two were run by
  // hand rather than through `pnpm break`, because the tree was already dirty
  // with the change they prove — a `break-verify` run refuses a dirty target,
  // correctly.
  {
    name: "the-hold-is-scoped-to-one-list",
    proves:
      "The hold is wired to one of the region's two lists. This is the " +
      "edit the next author makes without noticing: `Movers` draws two " +
      "`RankedList`s from two arrays, so the pin has to be applied twice, " +
      "and applying it once leaves a region whose head says `ORDER HELD` " +
      "over a list that is re-ordering. It is `docs/GAPS.md` entry 13's " +
      "sibling — two speakers, one contradiction — and it is the exact " +
      "failure the region-scoped hold exists to prevent: the losers list " +
      "moving out from under a pointer that is APPROACHING it diagonally " +
      "across the region.\n\n" +
      "Nothing below a browser can see it. jsdom has no pointer, so a " +
      "component test can only pass the pin in as a prop — and " +
      "`Movers.test.tsx` does, which is why it stays green against a region " +
      "wired to one list only if the test happens to assert the other. The " +
      "spec hovers one list and asserts the ORDER of both.",
    file: "apps/frontend/src/components/Movers/Movers.tsx",
    find: "          rows={withHeldRows(rowsInPinnedOrder(view.losers, pinned))}",
    replace:
      "          /* pnpm break: reverted automatically */\n" +
      "          rows={withHeldRows(view.losers)}",
    command: ["pnpm", "e2e", "overview-movers-hold.spec.ts", "--anyway"],
    expect: "a pointer in EITHER list holds BOTH",
  },
  {
    name: "a-new-member-is-swept-to-the-bottom",
    proves:
      "A member the pin has never seen is drawn after the whole pinned " +
      "block instead of in its ranked position — which is **the arithmetic " +
      "this repository shipped** until Task 4.5.7, correct for eleven fixed " +
      "sectors and wrong the moment a list's membership can change. A new " +
      "#1 gainer is then drawn at #5 with `1` printed beside it, under four " +
      "rows printing `2`-`5`.\n\n" +
      "It is the plausible re-write rather than an invented defect: " +
      "`?? pinned.length + index` is three tokens, it reads as obviously " +
      "safe, and every other assertion about the hold passes with it in " +
      "place. The state it is wrong in occurs 0.22-0.45 times a minute " +
      "(measured over three real sessions), so it is rare enough that " +
      "nobody meets it while developing and common enough that a reader " +
      "does.",
    file: "apps/frontend/src/market/sector-performance.ts",
    find: "    at: positions.get(row.symbol) ?? insertionPoint(index),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    at: positions.get(row.symbol) ?? pinned.length + index,",
    command: ["pnpm", "e2e", "overview-movers-hold.spec.ts", "--anyway"],
    expect: "drawn in its ranked position",
  },
  {
    name: "the-held-badge-grows-the-head",
    proves:
      "The movers head's slot reserves less room than the badge needs, so " +
      "the slot GROWS when the badge replaces `Top 5 each way` on pointer " +
      "enter. This is not a hypothetical: `min-width: 100px` is the figure " +
      "Task 4.5.3 measured against the slot's own content (98 x 16) and " +
      "carried over from the sector region, and the badge measures " +
      "**100.33 x 22** — so the shipped reserve was 0.33 px short of the " +
      "thing it exists to hold, for one task in this region and from Task " +
      "4.3.6 in the other.\n\n" +
      "It is invisible everywhere else. The region title's own box does not " +
      "move at 1440, because the header has slack and the title is " +
      "`flex: 0 1 auto`; jsdom computes no layout at all; and a screenshot " +
      "of either state alone is correct. The assertion reads the slot's box " +
      "with each string in it and requires them equal.\n\n" +
      "**Restart the dev server before running this one.** It edits a CSS " +
      "module, and a `composes` change does not reliably hot-reload — under " +
      "`pnpm break` the symptom is a guard reported as ABSENT when it is " +
      "there, which is the one direction that wastes a repair.",
    file: "apps/frontend/src/components/Movers/Movers.module.css",
    find: "  min-width: 101px;",
    replace: "  min-width: 100px; /* pnpm break: reverted automatically */",
    command: ["pnpm", "e2e", "overview-movers-hold.spec.ts", "--anyway"],
    expect: "a pointer in EITHER list holds BOTH",
  },
  // ## Task 4.8.10's one, on Epic 14's second condition made mechanical
  //
  // The defect is the one the next story writes rather than an invented one:
  // Epic 5 fills the `Unusual activity` region, its own `EPIC.md` says *every
  // tracked security scored 0-100, ranked*, and the cheapest version of that
  // is a list over the universe. The plant is that list, in that region, in
  // the markup a reader would write, and it typechecks.
  {
    name: "a-row-per-security-on-the-landing-page",
    proves:
      "A surface on `/` renders one element per tracked security \u2014 Epic " +
      "14's SECOND reversal condition, adopted 2026-10-09 and worded " +
      "exactly for this. The plant is the shape Epic 5 is most likely to " +
      "write: the `Unusual activity` region, which is `reserved` today, " +
      "drawing an `<li>` per entry of the universe it already holds. The " +
      "landing document goes from 491 elements to 1,009 on a 518-security " +
      "store, and `/` joins `/securities` in `PRODUCT_SPEC.md` \u00a728's " +
      "exception list \u2014 Task 4.8.6 priced it at a worst animation frame " +
      "of 24.7 ms becoming roughly 60-75.\n\n" +
      "**Nothing cheaper can see it.** jsdom computes no layout, but that " +
      "is not even the obstacle: the claim is about the whole document the " +
      "route produces, which only a real page has, and `pnpm invariants` " +
      "is a grep over text. A node CEILING would be a figure somebody has " +
      "to re-measure every time a reserved region is filled, so the " +
      "assertion is an EQUALITY between the full universe and a 27-row " +
      "sample of the same body.\n\n" +
      "**Two things this entry records because they cost a draft each.** " +
      "The `<tr>` half of that spec is GREEN on this plant \u2014 the planted " +
      "list is `<li>`, so a check that only forbade a table on `/` would " +
      "pass wrongly, and the printed `rowsAtFullUniverse: 0` beside the " +
      "failure is that transcript. And the spec's FIRST draft settled on " +
      "three regions being visible, which happens long before " +
      "`GET /securities` is answered: the untrimmed arm read 491 with the " +
      "plant drawing nothing yet, the two arms differed by the TRIMMED " +
      "arm's 27 rows, and the shipped tree was green for a reason that had " +
      "nothing to do with the claim. Both arms now prove the body arrived " +
      "and read the count only once it has stopped moving.",
    //
    // **Repointed 2026-10-16 by Task 5.4.3, and the move is the entry's own
    // subject arriving.** The plant was the `Unusual activity` region,
    // *which is `reserved` today* — and it stopped being reserved, which is
    // precisely the condition Epic 14's second trigger is written against.
    // `every-break-can-still-land` is what said so.
    //
    // The plant then sat on `Current investigations`, *which is Epic 7's and
    // is still reserved* — and **that stopped being true on 2026-12-02 (Task
    // 7.6.1), which is the second time this entry's own anchor has been the
    // thing that moved**, both times because a reserved region got filled and
    // both times reported by `every-break-can-still-land` rather than by
    // anybody reading it.
    //
    // **There is no reserved region left on `/` to hide a plant in**, so the
    // anchor is now a filled region's own children and the substitution
    // **keeps the found text and appends the list beside it** — which is
    // `CLAUDE.md`'s own 2026-10-16 rule arriving here for the first time: a
    // substitution that deletes its `find` goes red twice, once from
    // `every-break-can-still-land` about the break and once from a different
    // clause of the check under test, and that reads exactly like a thorough
    // proof while establishing nothing. Appending also makes the plant
    // STRONGER than its two predecessors: the region's own five rows are still
    // drawn, so the 516 `<li>` are an addition to a working page rather than a
    // replacement for an empty one — which is the shape a next author
    // actually ships.
    //
    // **The claim is unchanged and so is its arithmetic**: the plant draws one
    // `<li>` per tracked security on `/`, from the universe the route already
    // holds, and the assertion is an EQUALITY between the full universe and a
    // 27-row sample of the same body — so it does not care which region grew
    // the list.
    file: "apps/frontend/src/routes/MarketOverview.tsx",
    // **Re-pointed 2026-12-02 by Task 7.6.2**, which gave this region its own
    // failure treatment and therefore gave the call site a second prop. The
    // plant is unchanged in substance — it still appends one `<li>` per
    // tracked security beside a region that is drawing correctly — and the
    // `find` had to move with the JSX, which is `every-break-can-still-land`'s
    // whole subject.
    find:
      "          {investigationRows === undefined ? (\n" +
      "            <CurrentInvestigationsReservation />\n" +
      "          ) : (\n" +
      "            <CurrentInvestigations\n" +
      "              view={investigationRows}\n" +
      "              onRetry={investigations.retry}\n" +
      "            />\n" +
      "          )}",
    replace:
      "          {investigationRows === undefined ? (\n" +
      "            <CurrentInvestigationsReservation />\n" +
      "          ) : (\n" +
      "            <CurrentInvestigations\n" +
      "              view={investigationRows}\n" +
      "              onRetry={investigations.retry}\n" +
      "            />\n" +
      "          )}\n" +
      "          {/* pnpm break: reverted automatically */}\n" +
      "          <ul>\n" +
      "            {[...names.keys()].map((symbol) => (\n" +
      "              <li key={symbol}>{symbol}</li>\n" +
      "            ))}\n" +
      "          </ul>",
    command: [
      "pnpm",
      "e2e",
      "overview-no-element-per-security.spec.ts",
      "--anyway",
    ],
    expect: "does not grow with the tracked universe",
  },
  // ## Task 4.5.8's three, on what a RANKED frame can be checked against
  //
  // All three were produced against the shipped files before they were
  // written down, under `CLAUDE.md`'s procedure: the file the next story
  // would write, run first, with the transcript of it passing kept. The
  // transcripts are in `TASK-08`.
  //
  // The instrument for all three is `overview-movers-ranking.spec.ts`, which
  // is a **pass-through** — `ws.connectToServer()`, every frame forwarded
  // verbatim, no stub at all — because four overview specs in Story 4.3
  // passed against a server with the ranking deleted, each furnishing the
  // order it then checked.
  {
    name: "the-movers-population-is-the-join-whole",
    proves:
      "The movers are ranked over the 503 EQUITIES rather than over the " +
      "join's whole answer. The join sees all 518 since Task 4.4.4, so the " +
      "whole universe is sitting there in the right shape, and a ranking " +
      "over it puts `SPY` and the eleven sector SPDRs in the lists " +
      "**beside their own constituents** \u2014 every figure on the row " +
      "correct, the order correct, and a denominator that disagrees with " +
      "the count directly above it on screen.\n\n" +
      "**It is deliberately a substitution the three-link chain in " +
      "`breadth-is-counted-over-the-equities-alone` cannot see**, which is " +
      "a finding rather than a convenience: that chain runs " +
      "`breadth:` \u2192 `const eligible =` \u2192 `const equities =` " +
      "\u2192 the identifier `isEquitySymbol`, and it stops at the " +
      "binding's NAME. What the binding is built FROM is unchecked, so " +
      "`new Set(trackedTickers())` keeps every link intact and widens the " +
      "population to 518. `pnpm invariants` reports all clauses holding " +
      "under this break. What catches it is a figure read from an " +
      "independent source: `GET /securities` says 503 active equities and " +
      "the frame says 518.\n\n" +
      "Produced under the break: `expect(movers.tracked).toBe(population." +
      "length)` read `Expected: 503 / Received: 518`, and the second " +
      "test's `expect(movers.eligible).toBe(moves.length)` read the " +
      "same pair \u2014 two assertion failures, no page error, and " +
      "`pnpm invariants` reporting every clause holding except " +
      "`every-break-can-still-land`, which fires on any applied break. " +
      "`overview-breadth-counts." +
      "spec.ts` goes red on the same substitution and for the same reason, " +
      "which is two instruments rather than a redundancy: the count and " +
      "the ranking are one array and a defect in the set is visible in " +
      "both.",
    // `build: true` for `the-producer-forgets-to-rank-the-sectors`' recorded
    // reason: `pnpm e2e` drives the dev pair, which serves `dist/`, and a
    // watch loop that rebuilds on the break and not on the restore leaves
    // byte-identical source beside a broken `dist/` \u2014 a red suite that
    // reads exactly like a flake.
    file: "apps/backend/src/index.ts",
    find: "const isEquitySymbol = new Set<string>(equityTickers());",
    replace:
      "// pnpm break: reverted automatically\n" +
      "const isEquitySymbol = new Set<string>(trackedTickers());",
    command: ["pnpm", "e2e", "overview-movers-ranking.spec.ts", "--anyway"],
    expect: "the population is the set the universe says it is",
    build: true,
  },
  {
    name: "the-movers-lists-are-direction-swapped",
    proves:
      "Each list holds the rows whose direction matches its own heading. " +
      "The swap below is the one transposition that is **invisible to every " +
      "structural check on the wire**: `readMovers` verifies that each list " +
      "is in the comparator's own order and that the two are disjoint, and " +
      "both survive \u2014 a `GAINERS` list of falls, inserted " +
      "un-reversed, is descending by key and passes `isRankedByMove`, and a " +
      "`LOSERS` list of rises, inserted reversed, is ascending and passes " +
      "`isRankedByMove(\u2026, true)`. So the frame is accepted, the " +
      "region draws, every figure is individually correct, every ordinal " +
      "ascends, and the screen says the day's five biggest falls are the " +
      "gainers.\n\n" +
      "**It cannot be caught by a sign assertion**, which is why the spec " +
      "does not write one as the wrong-end check: under a " +
      "`sorted.slice(0, 5)` / `sorted.slice(-5)` implementation a one-sided " +
      "market puts the same sign at both ends. What catches it is the " +
      "relation BETWEEN the lists \u2014 the weakest gainer is strictly " +
      "stronger than the strongest loser, which fails under a " +
      "transposition and under a reversal and holds in every one-sided " +
      "state.\n\n" +
      "Produced under the break: `expect(Math.min(...shownGainers))." +
      "toBeGreaterThan(Math.max(...shownLosers))` read " +
      "`Expected: > 0.04 / Received: -0.03` \u2014 the swapped `GAINERS` " +
      "drew `-0.02, -0.02, -0.02, -0.02, -0.03`, least-negative first, " +
      "and the swapped `LOSERS` drew the five smallest rises. Both tests " +
      "in the file went red, with assertion failures and other tests " +
      "still collecting.",
    file: "packages/shared/src/sector-ranking.ts",
    find:
      '    if (direction === "positive") keepBounded(gainers, { item, key }, limit);\n' +
      '    if (direction === "negative")\n' +
      "      keepBounded(losers, { item, key }, limit, true);",
    replace:
      "    // pnpm break: reverted automatically\n" +
      '    if (direction === "negative") keepBounded(gainers, { item, key }, limit);\n' +
      '    if (direction === "positive")\n' +
      "      keepBounded(losers, { item, key }, limit, true);",
    command: ["pnpm", "e2e", "overview-movers-ranking.spec.ts", "--anyway"],
    expect: "disjoint from the other",
    build: true,
  },
  {
    name: "the-cut-keeps-the-first-five-it-meets",
    proves:
      "**The cut** \u2014 that nothing outside a list outranks the " +
      "smallest thing inside it, which is the whole difference between a " +
      "ranking and ten plausible rows. The substitution stops the bounded " +
      "insert the moment the list is full rather than when the candidate " +
      "fails to overtake anything, so each list becomes the first five " +
      "qualifying securities **in population order**, ranked among " +
      "themselves.\n\n" +
      "Every other property survives it: five rows, five distinct symbols, " +
      "both lists disjoint, every row keyed, each list in the comparator's " +
      "own order at displayed precision, every direction matching its " +
      "heading, `eligible` and `tracked` unchanged, and the two lists " +
      "interleaving in exactly one way. `readMovers` accepts the frame and " +
      "the region draws it. **Nothing on the screen or on the wire is " +
      "wrong except which five securities they are** \u2014 which is why " +
      "the only instrument that can see it is one that recomputes the " +
      "population's moves from a second source.\n\n" +
      "**Produced under the break, and the transcript is the reason this " +
      "entry is the most useful of the three: the FIRST test PASSED.** " +
      "Every frame-checkable claim \u2014 the bound, the keys, the two " +
      "orders, the disjointness, the interleave, the directions, the " +
      "population and the screen\u2019s agreement with the frame \u2014 " +
      "was green on a top five that was not the top five, which is " +
      "`CLAUDE.md`\u2019s *confirm the check passes WRONGLY first* " +
      "produced rather than reasoned about. The second test read " +
      "`Expected [12.44, 11.98, 8.54, 8.51, 8.4] / Received " +
      "[3.37, 1.94, 1.55, 1.37, 0.37]`, and **271 of the 503 eligible " +
      "securities outranked the weakest row the region drew**.\n\n" +
      "It goes red in `pnpm test` too, at `sector-ranking.test.ts`' " +
      "*agrees with the full sort it replaces*. That is the point rather " +
      "than a redundancy: the unit test proves the rule against a corpus " +
      "**we wrote**, and this spec proves the shipped producer applied it " +
      "to the 503 securities in the store.",
    file: "packages/shared/src/sector-ranking.ts",
    find: "  if (at >= limit) return;",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  if (kept.length >= limit) return;",
    command: ["pnpm", "e2e", "overview-movers-ranking.spec.ts", "--anyway"],
    expect: "recomputed from the store's own closes",
    build: true,
  },
  // ## Task 4.5.8's two, both on the width of a ticker
  //
  // One per side of `the-universe-holds-no-ticker-wider-than-the-track`: the
  // claim is an arithmetic relation between a **curated file** and a
  // **stylesheet**, and a check on either half alone passes the day the other
  // moves. So the data half is broken by curating a row and the geometry half
  // by narrowing the track back to the value the defect shipped with.
  //
  // **Neither target is the file the check was written around**, which is the
  // rule a break is worth the least for breaking: the check reads two files
  // and both breaks edit one of the two rather than the check.
  {
    name: "a-seven-character-ticker-is-curated",
    proves:
      "A row is added to the tracked universe whose symbol is wider than " +
      "the movers row's ticker track \u2014 which is what a curator does, " +
      "not what a programmer does, and is why the claim needed a mechanism " +
      "at all. It compiles, it lints, `pnpm test` is green, every browser " +
      "spec is green, and on one row of one region the ticker paints over " +
      "the 8 px mark slot and, at 390 where the gap is 4 px, over the " +
      "company name. `.symbol` is `white-space: nowrap` with no `overflow` " +
      "and a grid item does not clip, so nothing below `pnpm probe` can " +
      "see it \u2014 and `pnpm probe` can only see it on a day the symbol " +
      "happens to be in the top five.\n\n" +
      "The substitution adds a **triple**, which is the form the next row " +
      "takes whatever the constructor around it is called \u2014 rather " +
      "than lengthening an existing symbol, which is a thing nobody does.",
    file: "apps/backend/src/universe.ts",
    find: '    ["IWM", "iShares Russell 2000 ETF", "ARCA"],',
    replace:
      '    ["IWM", "iShares Russell 2000 ETF", "ARCA"],\n' +
      "    // pnpm break: reverted automatically\n" +
      '    ["GOOGL.X", "Alphabet Inc. Class A, when issued", "NASDAQ"],',
    command: ["pnpm", "invariants"],
    expect: "longer than 5 characters",
  },
  {
    name: "the-movers-ticker-track-narrows-to-the-sector-rows",
    proves:
      "The movers row's ticker track is set back to the 52 px the sector " +
      "row states \u2014 which is the defect Task 4.5.8 repaired, written " +
      "the way it was written the first time: by reaching for the value one " +
      "rule further down the same stylesheet. 52 px leaves the symbol 36, " +
      "and `GOOGL`, `CMCSA` and `BRK.B` measure 44.20 in the shipped face " +
      "and 50.73 in the cold-load one.\n\n" +
      "It is the half a check on the curated file alone cannot see: the " +
      "data is unchanged and every symbol is five characters or fewer, so " +
      "the only thing that has moved is the room they are drawn in.",
    file: "apps/frontend/src/components/RankedList/RankedList.module.css",
    find: "  grid-template-columns: 2ch 68px minmax(0, 1fr) 80px 78px;",
    replace:
      "  /* pnpm break: reverted automatically */\n" +
      "  grid-template-columns: 2ch 52px minmax(0, 1fr) 80px 78px;",
    command: ["pnpm", "invariants"],
    expect: "narrower than a five-character ticker needs",
  },

  // ## The two sticky reservations, and why they are two breaks rather than one
  //
  // Task 4.6.1. Each edge is reserved by its own declaration, each is exercised
  // by a walk in **one** direction — forward Tab brings an off-screen target to
  // the bottom edge, Shift+Tab to the top — so a single break would leave the
  // other declaration's clause unproven. The substitution in both is the
  // *defect as it shipped*: the chrome's height reserved exactly, with the
  // focus ring left outside it.
  //
  // **`base.css` is Vite-served**, and this repository has a recorded false
  // all-clear from a CSS break run against a dev server that had been up for
  // hours. `pnpm invariants` reads the file from disk rather than the server, so
  // these two are immune to it — but the browser walk the same defect fails is
  // not, and if it is run by hand the server is restarted first.
  {
    name: "the-top-reservation-forgets-the-ring",
    proves:
      "`scroll-padding-top` reserves the sticky chrome exactly and leaves " +
      "the focus ring outside it \u2014 which is what shipped from " +
      "2026-09-11 to 2026-10-08 and is `docs/GAPS.md`'s own entry. Every " +
      "stop the browser scrolls flush to the masthead then has 4 px of a " +
      "2 px outline behind it, at every width and on every route.\n\n" +
      "It is invisible to everything below a browser \u2014 jsdom computes " +
      "no layout and axe reads zero violations throughout \u2014 and it " +
      "was invisible to the browser spec that walked for it, because that " +
      "spec compared the same border box the declaration reserved. " +
      "`overview-focus-ring.spec.ts` goes red at -4.00 px on the Shift+Tab " +
      "walk at all four widths; this is the half that runs with no server.",
    file: "apps/frontend/src/styles/base.css",
    find:
      "  scroll-padding-top: calc(\n" +
      "    var(--sticky-chrome-height, 0px) + var(--focus-reach) +\n" +
      "      var(--scroll-overshoot)\n" +
      "  );",
    replace:
      "  /* pnpm break: reverted automatically */\n" +
      "  scroll-padding-top: calc(\n" +
      "    var(--sticky-chrome-height, 0px) + var(--scroll-overshoot)\n" +
      "  );",
    command: ["pnpm", "invariants"],
    expect: "does not name `--focus-reach`",
  },
  {
    name: "the-bottom-reservation-is-a-typed-length",
    proves:
      "The footer's reservation is written as a length rather than as its " +
      "terms \u2014 `calc(33px + 4px)`, which is the status bar's height at " +
      "1440 and the ring's reach, both correct at the width the author had " +
      "open. The bar wraps to two rows at 768 and three at 390, where its " +
      "height is 53 and 73, so a typed length is right at one viewport and " +
      "20 to 40 px short at the others \u2014 and the narrow ones are the " +
      "ones a development machine never shows.\n\n" +
      "The arithmetic still reads as the repair, which is what makes it the " +
      "likelier re-implementation than deleting a term: the numbers are " +
      "both real, and both were measured \u2014 once.",
    file: "apps/frontend/src/styles/base.css",
    find:
      "  scroll-padding-bottom: calc(\n" +
      "    var(--sticky-footer-height, 0px) + var(--focus-reach) +\n" +
      "      var(--scroll-overshoot)\n" +
      "  );",
    replace:
      "  /* pnpm break: reverted automatically */\n" +
      "  scroll-padding-bottom: calc(33px + 4px);",
    command: ["pnpm", "invariants"],
    expect: "does not name `--sticky-footer-height`",
  },

  // The next region that makes a row clickable will not be written in any of
  // the four directories Task 4.6.4's own brief names, because a new region is
  // a new directory by this repository's convention. So the break is performed
  // on a **fifth** surface on the same screen, which is the clause that matters:
  // the check walks the shipped trees, and a directory list — which is what
  // the first draft of it was, and which was GREEN on a
  // `components/UnusualActivity/` written to prove it — cannot see a file
  // that does not exist yet.
  {
    name: "a-row-handler-moves-the-address",
    proves:
      "A surface that draws rows resolves its destination at ACTIVATION " +
      "rather than at render. The frame that re-orders the list lands " +
      "between the key press and the handler — 0.4 order changes and 0.3 " +
      "membership changes a minute, measured over three sessions — and " +
      "the wrong security opens with every number on screen right " +
      "throughout, which is the one thing a reader cannot undo with their " +
      "eyes. With a `<Link to={securityPath(symbol)}>` the defect is not " +
      "representable; the check is what keeps it that way (Task 4.6.4).",
    file: "apps/frontend/src/components/BreadthLedger/BreadthLedger.tsx",
    find: "}: BreadthLedgerProps) {\n  const quietHeadingId = useId();",
    replace:
      "}: BreadthLedgerProps) {\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const open = (symbol: string) => {\n" +
      "    globalThis.location.href = `/securities/${symbol}`;\n" +
      "  };\n" +
      "  void open;\n" +
      "  const quietHeadingId = useId();",
    command: ["pnpm", "invariants"],
    expect: "`location.href`",
  },
  // **The guard axe can no longer give — Task 4.6.6, ADR 0039.**
  //
  // `Region` passes `Panel`'s `scrollable`, which is `overflow: auto` **and**
  // `tabIndex={0}` on one element, because a box that scrolls and cannot be
  // reached by keyboard is a WCAG 2.1.1 failure. That property was held by
  // axe's `scrollable-region-focusable` and **cannot be any more**: the rule
  // does not fire while the scrolling box contains something focusable — which
  // is why the original defect stood five stories — and Story 4.6 put links
  // inside the rows of three of the landing route's regions. The replacement is
  // `expectEveryRegionIsATabStop`, on both routes that draw regions.
  //
  // The substitution deletes the prop, which is the loudest form of the defect
  // and the one the axe gate would have caught before Story 4.6. **The defect
  // the next author actually writes was tried first, per `CLAUDE.md`'s
  // 2026-09-26 rule**: `scrollable={children !== undefined}` — a stop only
  // where there is content, which is the better of the two conditions ADR 0039
  // rejects. It goes red on `/` at both widths, naming `Market topology`,
  // `Unusual activity` and `Current investigations` at `tabIndex -1`.
  //
  // **And the `/securities` half passed wrongly against it**, which is why the
  // command below runs both: all eight of that route's regions have content, so
  // the conditional form is invisible there. The landing route is the only
  // surface in this product that draws a `reserved` region, and it is therefore
  // the only one that can see the condition a re-implementer reaches for.
  {
    name: "a-region-stops-being-a-tab-stop",
    proves:
      "A region keeps `overflow: auto` and loses its `tabIndex`, so a pointer " +
      "user can see content a keyboard user cannot reach — WCAG 2.1.1, the " +
      "defect Task 1.13.4 found on this product's first CI browser run. From " +
      "Story 4.6 onwards axe is structurally unable to report it, because " +
      "`scrollable-region-focusable` does not fire while the scrolling box " +
      "contains something focusable and three of the landing route's regions " +
      "now hold links (Task 4.6.6, ADR 0039).",
    file: "apps/frontend/src/components/Region/Region.tsx",
    find: "      className={className}\n      scrollable\n      title={name}",
    replace: "      className={className}\n      title={name}",
    command: [
      "pnpm",
      "e2e",
      "overview-region-order.spec.ts",
      "securities-route.spec.ts",
      "-g",
      "DOM order|keyboard stop",
      "--anyway",
    ],
    expect: "tabIndex -1",
  },

  // --- Task 4.6.5: the states where there is nothing to open ---
  //
  // The check these three prove is **a browser query rather than a grep**, and
  // that is the decision worth reading before adding a fourth:
  //
  //   > Every `<a>` on `/` whose href matches `/securities/` has, as its
  //   > accessible name, exactly a ticker the frame carried.
  //
  // Task 4.6.4's invariant was green on the exact defect it forbids because
  // its corpus was four directories, and *a new region is a new directory by
  // this repository's convention*. A query over the rendered page has no
  // corpus to be wrong about: the next author's region is on the page or it is
  // not on the screen. The transcript of it catching a stranger's file —
  // `<Link to={securityPath("advancing")}>` written into `BreadthLedger.tsx`,
  // a fifth surface in neither ranked directory — is in Task 4.6.5's record,
  // and the clause was re-ordered ahead of the link **count** because of it:
  // with the count leading, the same defect reads `Expected length: 22,
  // Received length: 23`, which is true and says nothing.
  {
    name: "the-reservation-links-its-slugs",
    proves:
      "`RESERVED_SECTORS`' eleven rows stop being `held`, so " +
      "`RankedList` builds each one a destination from its `symbol` \u2014 " +
      "which is the sector's own SLUG. The first paint of every load then " +
      "carries `/securities/technology` and ten more addresses that are " +
      "not securities. `visibility: hidden` and `aria-hidden` keep them " +
      "off the screen and out of the accessibility tree and do nothing " +
      "whatever to an `href`, which is why this shipped for a fortnight " +
      "with every check green (Task 4.6.5).",
    file: "apps/frontend/src/market/sector-performance.ts",
    find: "    held: true,\n  })),\n};",
    replace: "    // pnpm break: reverted automatically\n  })),\n};",
    command: ["pnpm", "e2e", "overview-nothing-to-open.spec.ts", "--anyway"],
    expect: "/securities/technology",
  },
  {
    name: "the-quiet-group-forgets-a-held-row",
    proves:
      "`RankedList`'s trailing group hard-codes `held={undefined}` instead " +
      "of asking the row. It read as sound \u2014 *a quiet row is one we are " +
      "refusing to RANK, which is the opposite of a row that is not " +
      "there* \u2014 and it was true when it was written. Every row of " +
      "`RESERVED_SECTORS` is rankless, so the reservation's eleven held " +
      "rows arrive in exactly that group and the line throws their `held` " +
      "away: the producer-side repair one file over is undone from here, " +
      "with nothing in that file changed (Task 4.6.5).",
    file: "apps/frontend/src/components/RankedList/RankedList.tsx",
    find: "              held={row.held}\n            />\n          ))}\n        </ul>",
    replace:
      "              /* pnpm break: reverted automatically */\n" +
      "              held={undefined}\n            />\n          ))}\n        </ul>",
    command: ["pnpm", "e2e", "overview-nothing-to-open.spec.ts", "--anyway"],
    expect: "/securities/technology",
  },
  // The third is the composition defect rather than the link, and the edit is
  // the one somebody plausibly writes: a guard that still READS as a guard.
  // `document.activeElement` after React removes the focused element is
  // `<body>`, which is not `null` \u2014 so `active !== null` returns early
  // every time and the recovery never runs, while the line looks like it is
  // checking that focus went somewhere.
  {
    name: "a-dropped-row-drops-the-focus",
    proves:
      "The region's hold pins the ORDER and Story 4.5.7 deliberately left " +
      "the MEMBERSHIP moving under it, at 0.21\u20130.44 changes a minute. So " +
      "the `<li>` holding a reader's focus unmounts with their hands " +
      "still on it, focus falls to `<body>`, the document's tab order " +
      "restarts at the top and their next press is six regions from " +
      "where they were reading. Two correct decisions; the defect exists " +
      "only where they meet, and no unit test drives the frame that " +
      "produces it (Task 4.6.5).",
    file: "apps/frontend/src/components/RankedList/RankedList.tsx",
    find: "    if (active !== null && active !== document.body) return;",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    if (active !== null) return;",
    command: ["pnpm", "e2e", "overview-nothing-to-open.spec.ts", "--anyway"],
    expect: "does not drop focus to the body",
  },
  // **The repair that looks like a tidy-up — Task 4.8.7.**
  //
  // The substitution is the file the next author writes, and it is not a
  // mangling: `return marketWallClockAt(instant).date;` is what
  // `marketDateAt` was until 2026-10-09, reads as one fact with one home, and
  // is what a reviewer would ask for. What it costs is **two
  // `Intl.formatToParts` calls per answer that are then discarded** — the
  // offset is computed and thrown away — measured at 1,554 calls for 518
  // conversions and 3.37 ms against 1.29 ms.
  //
  // The draft check this defect defeated is recorded in `check-invariants.mjs`
  // beside the invariant: a file-level grep for `marketDateFromParts` reports
  // `50 invariants hold.` against the line below, because `marketWallClockAt`
  // still calls the helper.
  {
    name: "the-market-date-takes-the-offset-path-again",
    proves:
      "`marketDateAt` goes back to being `marketWallClockAt(instant).date`, " +
      "which reads the market formatter's parts three times for an answer " +
      "that needs one and computes a UTC offset it discards. It was 93% of " +
      "the overview join's pre-repair 3.44 ms over 518 securities (the join " +
      "is 1.521 ms since — Task 4.8.11 — and this function's share of that " +
      "is unmeasured), which runs once per " +
      "applied batch plus three times per cold load of `/`, and 518 calls a " +
      "tick in the browser's own universe table. Nothing on any screen " +
      "changes, which is the whole reason the check has to be structural " +
      "(Task 4.8.7).",
    file: "packages/shared/src/market-time.ts",
    find: "  return marketDateFromParts(wallClockParts(instant));",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  return marketWallClockAt(instant).date;",
    command: ["pnpm", "invariants"],
    expect: "routes through the offset path",
  },
  // **A fourth path to the aggregate — Task 4.8.8.**
  //
  // The condition Epic 14's repaired 2026-10-07 clause rests on is a
  // **call-site count**, and a condition keyed on a count reads identically
  // whether anything holds it or not. The substitution is the file the next
  // story writes rather than a mangling: a timer that refreshes the overview
  // so a browser whose market has gone quiet is not left on a stale
  // aggregate. It is a plausible feature, it compiles, and nothing on any
  // screen looks wrong.
  //
  // **It was produced and run BEFORE the invariant existed**, which is the
  // 2026-09-26 rule: `pnpm invariants` reported `50 invariants hold.` against
  // exactly this line. `the-overview-frame-is-not-a-heartbeat` misses it
  // because the timer sits **outside the keepalive slice** — by one line — and
  // adds no `type: "overview"` encode site; `one-producer-of-the-overview-
  // aggregate` misses it because `buildMarketOverview` gains no call site.
  // The join is reached through `overview()`, which is unmemoised.
  //
  // `}, KEEPALIVE_INTERVAL_MS);` is the anchor rather than the `return {`
  // below it, because *outside the keepalive slice* is the whole point of the
  // defect and that marker is the slice's own end marker.
  {
    name: "a-fourth-path-to-the-aggregate",
    proves:
      "A fourth cadence for the overview aggregate, from a timer of its " +
      "own, placed one line outside the keepalive slice. Every existing " +
      "guard here is green on it: no new encode site, no new " +
      "`buildMarketOverview` call site, and the word `overview` in none of " +
      "the four feed-path regions. `overview()` is unmemoised, so each " +
      "call is a full join over all 518 securities — 1.521 ms a batch " +
      "(Task 4.8.11, re-taken after Task 4.8.7's repair and superseding " +
      "Task 4.8.3's 3.72 ms). Epic 14's 2026-10-07 clause fires on this " +
      "count, and before 2026-10-09 nothing read it (Task 4.8.8). **The " +
      "three paths are no longer three joins** — Task 4.7.3 made the " +
      "snapshot pair serve `lastBroadcastOverview` — which is why the " +
      "substitution passes `overview()` explicitly: a fourth path that " +
      "computes is exactly the shape the memo was introduced to stop " +
      "reappearing.",
    file: "apps/backend/src/market-gateway.ts",
    find: "  }, KEEPALIVE_INTERVAL_MS);",
    replace:
      "  }, KEEPALIVE_INTERVAL_MS);\n\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const overviewRefresh = setTimer(() => {\n" +
      "    if (clients.size > 0) broadcast(overviewMessage(overview().frame));\n" +
      "  }, 30_000);",
    command: ["pnpm", "invariants"],
    expect: "sit outside both known producers",
  },

  // **The one break in this file whose first draft went GREEN on the defect,
  // and the transcript is in Task 4.8.11.** The obvious assertion is that *no
  // overview frame is sent with nobody attached* — and it passes against
  // the unguarded gateway, because `broadcast` iterates an empty map and no
  // frame reaches anybody either way. The join ran regardless. So the subject
  // had to be the PRODUCER being called, which is why the command below is a
  // process test with a `vi.fn()` in it rather than a grep.
  {
    name: "the-join-runs-with-nobody-attached",
    proves:
      "The 518-join runs on a deployment with nobody looking. " +
      "`overviewMessage()` is evaluated as an ARGUMENT to `broadcast`, so " +
      "removing this guard puts the join back in front of the client map " +
      "read \u2014 1.521 ms p50 a batch with zero clients (re-measured " +
      "2026-10-10, n = 298, tight, calibrator reference 1.217 ms), which is " +
      "10.3 ms of script a minute at the 6.8-batch midday floor and 24.5 ms " +
      "at the close's 16.1, for an aggregate sent to nobody " +
      "(`PRODUCT_SPEC.md` \u00a79.1's idle-rate condition). **Nothing on the " +
      "wire can see it**: no frame is sent either way, so only the producer " +
      "being called says so (Task 4.8.11).",
    file: "apps/backend/src/market-gateway.ts",
    find: "      if (clients.size === 0) return;",
    replace: "      // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "run",
      "test:process",
      "src/market-gateway.process.test.ts",
    ],
    expect: "does NOT build the aggregate when no browser is attached",
  },
  // **The figures that do not survive a fresh join — Task 4.7.3.**
  //
  // The substitution is the **omission** a re-implementer makes rather than an
  // inversion: the `??` goes and the call keeps computing, which is what every
  // line of this gateway did until 2026-10-10 and what the next author will
  // write if they are reading the three paths rather than the memo. It
  // compiles, it typechecks, and on a healthy feed nothing on any screen looks
  // wrong — the aggregate a reconnect recomputes is the same one it was holding
  // **while bars are arriving**.
  //
  // **Three weaker drafts of this assertion were produced first and all three
  // were GREEN on the defect**, which is Task 4.8.11's lesson on this exact
  // surface, met a second time: *the reloaded tab receives an overview frame*,
  // *it carries as many figures as the first tab's*, and *it decodes and names
  // the symbol*. A poorer aggregate is a well-formed aggregate. The transcript
  // is in Task 4.7.3's record. What goes red is an assertion on **which of two
  // aggregates the gateway served**, with a producer whose answer changes
  // between the broadcast and the join.
  {
    name: "the-fresh-join-recomputes-the-aggregate",
    proves:
      "A reconnecting or subscribing browser is served a freshly computed " +
      "aggregate instead of the last broadcast one. Reachable with a " +
      "**reload** during an outage, and routine: breadth and movers come " +
      "from one eligibility pass over a **5-minute** window on each bar's " +
      "own `startsAt`, while a proxy or sector entry is marked `live` with " +
      "no expiry at all — so the top of `/` draws four live prices and " +
      "eleven ranked sectors and the middle says `none were heard from in " +
      "the last 5 minutes`. Two true halves, one contradiction (Task " +
      "3.4.9), by a fifth door. Nothing on the wire tells a served " +
      "aggregate from a recomputed one, so the assertion is on WHICH of " +
      "two the gateway sent.",
    file: "apps/backend/src/market-gateway.ts",
    // **Repointed 2026-10-23 (Task 5.6.4)**: the producer answers an
    // `OverviewPass` now, so the memo holds a pass and the send reads its
    // `frame`. The defect is unchanged — a browser joining during an outage is
    // served a recomputed aggregate — and so is the shape of the edit: the
    // `??` is what is deleted.
    // **Repointed again 2026-11-19 (Task 7.2.5)**: the retained value moved
    // out of this file and into the producer's own holder, so the `??` lives
    // in `passForAJoin` rather than at the send. The defect is unchanged and
    // the edit is the same omission — the retained arm goes and the call
    // keeps computing.
    find: "  const passForAJoin = (): OverviewPass => latestOverviewPass() ?? overview();",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const passForAJoin = (): OverviewPass => overview();",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "run",
      "test:process",
      "src/market-gateway.process.test.ts",
    ],
    expect: "serves a NEW browser what was last broadcast",
  },

  // **A second writer of the retained pass — Task 7.2.5.**
  //
  // The substitution is the one somebody adds rather than an inversion: a
  // second `recordPass(` **beside** the producer's own, in the place it is
  // most tempting — the gateway's broadcast path, which is where this value
  // lived until this task and which still holds the pass in a local. It
  // compiles, it typechecks, every test passes, and on a healthy feed nothing
  // looks wrong, because the two writes record the same pass.
  //
  // What it costs is only visible from a reader that is not a browser: the
  // breadth tool and `/`'s own region would be reading a value with two
  // authors, and the day one of them records a pass the other did not — a
  // diagnostics route, a scheduled job, a replay — *the latest pass* means
  // two things and the two surfaces report two counts for one market with
  // both individually correct.
  //
  // **Note WHICH way the check must fail**: a write COUNT, not a file count.
  // The plant below is in a file that already contains no write at all, so a
  // check that counted files would be green on it — which is
  // `one-subscriber-on-the-upstream-socket`'s own recorded lesson, and the
  // reason this entry plants beside rather than instead.
  {
    name: "a-second-writer-of-the-retained-pass",
    proves:
      "The retained overview pass has exactly one writer. A second one is " +
      "a second answer to *what did this process last compute*, and the two " +
      "disagree the moment anything records a pass the other did not — " +
      "at which point `get_market_breadth`'s figure and `/`'s own " +
      "`Market breadth` region are two counts about one market, both " +
      "individually correct. The count is of write SITES rather than of " +
      "files, so a second write added BESIDE the first is what goes red.",
    file: "apps/backend/src/index.ts",
    // The substitution KEEPS the found line and appends the second write
    // beside it, which is `CLAUDE.md`'s own rule — and is also exactly the
    // shape of the real regression.
    find: "      gateway.publishObservations(observed.applied);",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      latestOverviewPass.recordPass(marketOverview());\n" +
      "      gateway.publishObservations(observed.applied);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "site(s) write the retained overview pass, expected exactly 1",
  },

  // **A breadth count outside the one producer — Task 7.2.5, and it is the
  // defect the next tool author writes rather than one this task invented.**
  //
  // `get_market_breadth` needs `marketBreadth`, which needs `eligibleMoves`,
  // which needs the join's entries. The obvious implementation computes them,
  // and until this task **every clause of
  // `breadth-is-counted-over-the-equities-alone` read `index.ts` alone** — so
  // a count in a tool file satisfied all four of them by never being looked
  // at. The plant below is that implementation, in the tool's own file.
  //
  // It typechecks, it runs, it produces three plausible counts, and the
  // figure an investigation reports can then differ from the one `/` draws at
  // the same instant with both individually correct. It is also the one call
  // shape Epic 13's replay has to refuse, because a join filters on
  // `status = 'active'` — the market we track NOW.
  {
    name: "a-breadth-count-in-a-tool-file",
    proves:
      "`eligibleMoves` and `marketBreadth` are called in exactly one place " +
      "in shipped backend code. The four clauses above this one read " +
      "`index.ts` and say nothing whatever about a second counter in " +
      "another file — which is precisely where Story 7.2's own breadth " +
      "tool would have put one.",
    file: "apps/backend/src/tool-market-breadth.ts",
    // The substitution KEEPS the found line and appends beside it, which is
    // `CLAUDE.md`'s own rule after a 2026-10-16 break deleted its anchor and
    // went red twice from neither the check nor the plant.
    //
    // **The plant's `asOf` is a spelled instant rather than `new Date()`,
    // and that is this entry's own small finding.** The first draft used a
    // zero-argument `new Date()` and `a-tool-reads-no-clock` fired on it
    // too — a second red, from a guard this break is not about, which is
    // exactly the *red for the wrong reason* this repository has recorded
    // twice. One plant, one clause.
    find: "      const counts = pass.frame.breadth;",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      const counts = pass.frame.breadth;\n" +
      "      void marketBreadth(\n" +
      "        eligibleMoves([], {\n" +
      '          asOf: new Date("2026-11-19T14:02:00.000Z"),\n' +
      "          marketOpen: true,\n" +
      "        }),\n" +
      "      );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "site(s) outside the producer count the market's breadth",
  },

  // **An INDUSTRY breadth count outside its own homes — Task 8.6.1, and the
  // clause above cannot see it.**
  //
  // That clause counts `eligibleMoves(` and `marketBreadth(`. `industryBreadth`
  // is a third counting function with a third home — `market-overview.ts`
  // delegates to it in one line — and a name no check can see is the defect
  // shape this repository records most often. So the check gained a **per-name
  // home map** rather than a widened allowlist, and this entry is the half of
  // it the old break cannot prove: the two market-wide names are untouched by
  // the plant below, so a red here is a red about the new name alone.
  //
  // **The plant is the defect the next tool author writes.** `get_industry_
  // breadth` has a membership set and an eligibility pass within reach, and
  // tallying them itself is one line shorter than asking the pass. It
  // typechecks, it runs, it produces four plausible figures — and it bypasses
  // the pass's own memo, so two reads of one group in one pass can disagree,
  // and a group count can be taken over an eligibility pass the frame's own
  // `Market breadth` section was not tallied from.
  {
    name: "an-industry-breadth-count-in-a-tool-file",
    proves:
      "`breadth-is-counted-over-the-equities-alone` goes red on a third " +
      "counting function called outside its own homes. The corpus clause " +
      "before this one reads `eligibleMoves` and `marketBreadth` and says " +
      "nothing whatever about `industryBreadth` — which is precisely where " +
      "Story 8.6's own tool would have put one.\n\n" +
      "**Nothing else sees it.** `pnpm test` passes: a tally over a " +
      "furnished pass is arithmetic with a correct answer. `pnpm e2e` passes " +
      "too — CI's store has zero bars, so the drawn count is three zeroes " +
      "over a stated denominator either way.\n\n" +
      "**The plant names ONE of the three counters**, deliberately: a plant " +
      "reaching for `eligibleMoves(` as well would go red twice, once from a " +
      "clause this entry is not about, which is the *red for the wrong " +
      "reason* this repository has recorded twice. The eligibility pass is " +
      "spelled as a literal for the same reason `a-breadth-count-in-a-tool-" +
      "file`'s `asOf` is a spelled instant rather than `new Date()`.\n\n" +
      "**The substitution KEEPS the found line and appends beside it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break.",
    file: "apps/backend/src/tool-industry-breadth.ts",
    find: "      const pass = latestOverviewPass();",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      const pass = latestOverviewPass();\n" +
      "      void industryBreadth(\n" +
      "        {\n" +
      '          qualifier: { basis: "observed", windowMinutes: 5 },\n' +
      "          moves: [],\n" +
      "          tracked: 0,\n" +
      "        },\n" +
      "        membership.members,\n" +
      "      );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "site(s) outside the producer count the market's breadth",
  },

  // **Two entries for one invariant, like `the-send-instant-is-not-a-clock`'s
  // pair, and for the same reason: the check has two conjuncts and they fail
  // differently.** The first is the word's presence, which the obvious revert
  // trips. The second is the parse's argument, and it is the conjunct that
  // earns its place — Task 4.8.12 ran the browser-side fold against a version
  // of the check carrying only the first conjunct and it reported
  // `52 invariants hold.` with the defect in the file.
  {
    name: "the-overview-note-dates-the-arithmetic",
    proves:
      "The landing page's source note draws the instant the JOIN ran. The " +
      "gateway reaches the producer on every connect and every subscribe " +
      "— three joins per cold load of `/`, counted off the wire — " +
      "so on a feed that has stopped the sentence reads the minute the " +
      "reader opened the tab, under a term saying it describes the figures " +
      "above it. Invariant 6 implied rather than displayed, and it shipped " +
      "that way from 2026-09-26 to 2026-10-10 (Task 4.8.12).",
    file:
      "apps/frontend/src/components/OverviewSourceNote/" +
      "overview-source-note.ts",
    find: "  const instant = Date.parse(overview.observedAt);",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const instant = Date.parse(overview.computedAt);",
    command: ["pnpm", "invariants"],
    expect: "reads `computedAt`",
  },
  {
    name: "the-overview-note-folds-the-instant-in-the-browser",
    proves:
      "The note dates the screen from the figures the FRAME carries rather " +
      "than from the join's whole answer — the rejected alternative, " +
      "and it fails in two directions at once. The sections are selections " +
      "(four proxies, eleven benchmarks, the top five either way) while " +
      "breadth's counts and the movers' denominator are taken over 503 " +
      "equities whose own instants never travel: so the drawn instant is " +
      "older than the truth, and it is **absent altogether** on a frame " +
      "whose proxies are yesterday's closes while five hundred equities are " +
      "live, which is the ordinary state of IEX. The word `computedAt` is " +
      "nowhere in the file, so the first conjunct is green on it " +
      "(Task 4.8.12).",
    file:
      "apps/frontend/src/components/OverviewSourceNote/" +
      "overview-source-note.ts",
    find: "  const instant = Date.parse(overview.observedAt);",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const instant = Date.parse(overview.figures[0].at);",
    command: ["pnpm", "invariants"],
    expect: "is not the aggregate's observation instant",
  },
  // **Task 4.7.1's, and it restores the harness exactly as it behaved for a
  // fortnight** — the strongest kind, because the check is proved against the
  // defect it was written for rather than a synthetic one.
  //
  // The substitution is the omission a re-implementer makes rather than an
  // inverted condition: the refusal branch, the option and both docblocks stay
  // exactly where they are, read correctly, and the one line that ever makes
  // `dropped` true is gone. That is the shape of the original defect too —
  // Task 3.10.9 fixed this in `scripts/state-grid.mjs`, which was deleted, and
  // nobody carried the fix into the shared harness.
  //
  // **Two of the three tests go red and they fail on different claims**, which
  // is what makes this a proof rather than a crash: the first on the chrome no
  // longer being byte-identical either side of the retry, the third on the
  // poorer aggregate never being served. The second test — the one that
  // asserts the DEFAULT still answers the retry — stays green, because the
  // break is the default.
  {
    name: "the-harness-answers-the-browsers-own-retry",
    proves:
      "A produced `disconnected` HEALS ITSELF about two seconds after " +
      "`drop()`, because the harness answers the browser's own retry with a " +
      "fresh `live` snapshot \u2014 `ABNORMAL_FIRST_MS` in " +
      "`reconnect-policy.ts`. A real outage does not answer the retry, so " +
      "every assertion about a stopped feed becomes a race with it: the " +
      "state is read inside a two-second window rather than held, and a spec " +
      "that asserts it one line later reads the HEALED screen and says " +
      "nothing at all about the outage.\n\n" +
      "It is Task 3.10.9's fourth instrument error, whose own write-up names " +
      "the tell \u2014 *one state giving two readings from one drive*. Nothing " +
      "below a browser can see it: the thresholds have unit tests and the " +
      "retry has unit tests, and what neither can do is lose a socket and " +
      "then be asked for another one.",
    file: "e2e/support/feed.ts",
    find:
      "      // **Set before the close, and it is what `reconnect` and\n" +
      "      // `overviewOnReconnect` key on** \u2014 see `dropped` above for why a\n" +
      "      // connection count was the wrong thing to key on.\n" +
      "      dropped = true;",
    replace:
      "      // pnpm break: reverted automatically \u2014 the harness as it\n" +
      "      // behaved until 2026-10-10, answering every retry.",
    command: ["pnpm", "e2e", "overview-held-outage.spec.ts", "--anyway"],
    expect: "a produced disconnection is held",
  },
  // **The stops that vanish when an aggregate empties — Task 4.7.6.**
  //
  // The substitution is the one `RankedList`'s own recovery records as
  // invisible when it is wrong, now at a second site: **`<body>` is not
  // `null`**, so `if (active !== null) return;` reads exactly like a guard
  // against stealing focus from somewhere else and disables the recovery
  // entirely. It compiles, it typechecks, and the only way to see it is to
  // remove a focused reader's content and ask a browser where focus went.
  //
  // **The defect that was written FIRST is a different one and the spec was
  // GREEN on it** (`CLAUDE.md`'s 2026-09-26 rule, and the fourth task in this
  // story to need it): `Region` already listens for `focusin` on this box
  // inside the `onReaderWithin` effect, so the obvious draft remembers the
  // target there and saves a listener — which gates the recovery on a prop
  // **six of the seven landing regions do not pass**. All five tests passed,
  // because the only region that can reach the state today is one of the two
  // that hold an order. That substitution therefore cannot be made red here
  // and is not registered; the transcript is in Task 4.7.6's record.
  {
    name: "a-region-does-not-catch-its-dropped-focus",
    proves:
      "A region's own `<section>` is a tab stop in every state (ADR 0039) " +
      "and its CONTENT is not: a ranked row's anchor exists because an " +
      "aggregate selected that security. When the movers SECTION goes away " +
      "— a rollback pinning a previous image, or a section `readOverview` " +
      "could not read, which it turns into the same absence on purpose — the " +
      "whole `Movers` component unmounts, and Task 4.6.5's recovery unmounts " +
      "with it because it lives inside `useRovingStop`. A keyboard reader on " +
      "a mover row is then dropped to `<body>` and their next press is six " +
      "regions from where they were reading, which is ADR 0039's own wording " +
      "for the alternative it rejected. Nothing below `pnpm e2e` can see it: " +
      "the DOM is identical either way and the difference is where a " +
      "browser's focus went (Task 4.7.6).",
    file: "apps/frontend/src/components/Region/Region.tsx",
    find: "    if (active !== null && active !== document.body) return;",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    if (active !== null) return;",
    command: ["pnpm", "e2e", "overview-degraded-stops.spec.ts", "--anyway"],
    expect: "when the movers SECTION goes away",
  },
  // **The age beside the denominator** (Task 4.7.4), and the substitution is
  // the **omission** a re-implementer makes rather than an inversion: the
  // interval goes and the clause keeps formatting the instant the wire sent,
  // which is what every surface in this product that prints a *through* does
  // today — `OverviewSourceNote`'s `Observed through` and `FeedIndicator`'s
  // `Showing data through` both draw a bar's own `startsAt` raw.
  //
  // It cannot be verified by reading the check: the first draft of the
  // invariant was *the builder reads `observedAt`*, and the defect that
  // matters — a second producer folding its own instant off
  // `overview.figures` — passed it green. That transcript is in Task 4.7.4's
  // record; this break proves the half a one-file grep can see.
  {
    name: "the-footer-age-drops-its-interval",
    proves:
      "The age two regions state beside their denominator is drawn from a " +
      "bar's own `startsAt`, which is the **start** of the minute the bar " +
      "describes. Measured with a control (`LIVE-DATA.md` §7.3): one " +
      "stamped `14:01:00Z` arrives at `14:02:00.5Z`, so the data reaches " +
      "through 14:02 and the raw read says 14:01 — under-stating the " +
      "reach by a minute, in the direction that makes a healthy feed look " +
      "behind. Task 3.3.4 made the same correction in `feed-liveness.ts`, " +
      "where leaving it out made `live` structurally unreachable during a " +
      "session, silently, with every test green.",
    file: "apps/frontend/src/market/measured-set.ts",
    find: "  const closedAt = new Date(startsAt + OBSERVATION_INTERVAL_MS);",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const closedAt = new Date(startsAt);",
    command: ["pnpm", "invariants"],
    expect: "without adding `OBSERVATION_INTERVAL_MS`",
  },
  // **The feed frame's rate** (Task 4.7.7), and the substitution is the tree
  // as it stood until this task rather than an invention: `publishFeedState`
  // broadcast on every call, and every advance of the vendor connection — once
  // per item of an inbound message and again on its `ping` — was a call.
  // Measured on the deployed gateway in session: **~332 frames a minute**,
  // 119 bytes each uncompressed, ≈15.4 MB a session per attached browser.
  //
  // **Nothing on any screen looks wrong under the break**, which is why it
  // survived a whole epic: `sameLiveFeedView` collapses the no-op render, so
  // the mitigation for the symptom predated any count of the cause. The
  // command is therefore a process test with a real socket, counting frames —
  // no unit level can see a rate, and no local stream can produce one
  // (`fixture-stream.ts` applies once per tick, `replay-stream.ts` once per
  // slice).
  {
    name: "the-feed-frame-is-a-heartbeat-again",
    proves:
      "A `feed` frame is broadcast to every attached browser on every " +
      "`publishFeedState()` rather than only when the PUBLISHED view " +
      "changes \u2014 three primitives, compared by `sameWireFeedState`. What " +
      "moves 332 times a minute is the watchdog's private bookkeeping " +
      "(`lastInboundAt`), which is not on the wire at all, and the browser " +
      "re-derives nothing from it. It is a bytes-and-battery defect rather " +
      "than a render one, so no screen and no render count can see it.",
    file: "apps/backend/src/market-gateway.ts",
    find:
      "      const state = feedState();\n" +
      "      const last = lastPublishedFeedState;\n" +
      "\n" +
      "      if (last !== undefined && sameWireFeedState(state, last)) return;\n" +
      "\n" +
      "      lastPublishedFeedState = state;\n" +
      "      broadcast(feedMessage(state));",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      broadcast(feedMessage(feedState()));",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "run",
      "test:process",
      "src/market-gateway.process.test.ts",
    ],
    expect: "sends ONE frame for 332 publishes of an unchanged state",
  },
  // **The keepalive's derivation** (Task 4.7.7). The substitution is the value
  // it held until this task, and the point of the entry is that reverting it
  // is exactly the edit that looks harmless: 120 s is *half the 240 s ingress
  // ceiling*, which is a true sentence about a ceiling that is no longer the
  // binding constraint. Once the gate above removed the vendor's 54 s
  // heartbeat from the browser's inbound stream, the browser's idle floor
  // became this timer, and at 120 s the 165 s `DISCONNECTED_AFTER_MS` is
  // **1.375** keepalives \u2014 one delayed message puts a healthy browser on
  // `DISCONNECTED`.
  {
    name: "the-keepalive-stops-being-three-missed-heartbeats",
    proves:
      "`KEEPALIVE_INTERVAL_MS` is derived from the threshold that READS " +
      "it \u2014 `DISCONNECTED_AFTER_MS / 3`, ADR 0036's three-missed-" +
      "heartbeats rule applied to our own heartbeat rather than Alpaca's. " +
      "A literal passes every other check in the tree and keeps clearing " +
      "the 240 s ingress ceiling, so nothing else notices that the margin " +
      "against the disconnection threshold has gone from 3\u00d7 to 1.375\u00d7.",
    file: "apps/backend/src/market-gateway.ts",
    find: "export const KEEPALIVE_INTERVAL_MS = DISCONNECTED_AFTER_MS / 3;",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export const KEEPALIVE_INTERVAL_MS = 120_000;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/market-gateway.test.ts",
    ],
    expect: "is three missed heartbeats of OUR OWN heartbeat",
  },

  // --- Task 4.7.5: the name track, and the head that outlives its content ---
  //
  // **The first of the two is a restoration rather than an invention**, which
  // is what makes it the defect the next author writes: `?? figure.symbol`
  // read as obviously right for two months, it is still right one file over
  // for the sector rows, and the repair leaves a visibly empty column that
  // invites exactly this edit back.
  //
  // **The plausible first draft of the check was green against it, and the
  // transcript is in Task 4.7.5's record.** `not.toContainText("NVDA NVDA")`
  // is what a person writes, and it **passed** with the defect applied —
  // Playwright normalises `textContent` across the cell boundary with no
  // separator at all, so the row reads `1NVDANVDA189.42▲up +3.41%` and
  // the spaced substring is never present. The shipped assertion compares the
  // row's whole `innerText` against a measured string instead.
  {
    name: "a-mover-stands-its-ticker-in-for-its-name",
    proves:
      "A mover row whose company name has not arrived falls back to its " +
      "own ticker, so the identifier is drawn in two ADJACENT tracks — " +
      "and at 390 the price column between them is dropped, leaving " +
      "`3 NVDA NVDA +4.2%` with nothing between the copies and a listener " +
      "hearing the identifier twice. It is not an outage state: " +
      "`GET /securities` measured 124 ms against first-frame times of " +
      "174–277 ms, so an ordinary cold load paints it.",
    file: "apps/frontend/src/market/movers.ts",
    find: "        label: names.get(figure.symbol) ?? NAME_NOT_ARRIVED,",
    replace:
      "        // pnpm break: reverted automatically\n" +
      "        label: names.get(figure.symbol) ?? figure.symbol,",
    command: ["pnpm", "e2e", "overview-movers-name-race.spec.ts", "--anyway"],
    expect: "1 NVDA NVDA",
  },

  // **The second is the repair being undone from the one line that holds
  // it**, and the substitution is the shape the component had for nine months
  // rather than a mangling: `meta` passed straight through, outside the
  // boundary that contains the content it describes.
  //
  // Its own first draft passed wrongly too, and for a reason worth reading
  // before adding a third clause here: a check that asserts only *the head is
  // silent while the content is a fallback* is satisfied by a `Region` that
  // suppresses the head **permanently**, which is the repair a reader reaches
  // for first and which leaves `Try again` restoring the figures under a head
  // that never comes back. The walk therefore carries the retry.
  {
    name: "the-region-head-outlives-its-content",
    proves:
      "`Region` passes `meta` to `Panel` outside the `ErrorBoundary` that " +
      "wraps its content, so a thrown region keeps a head claiming figures " +
      "that are gone — `Top 5 each way`, or `ORDER HELD`, over a box " +
      "saying the region could not be displayed. Story 4.6 established that " +
      "a tripped boundary keeps its name, its landmark and its tab stop, " +
      "which is correct; nobody noticed it also keeps a CLAIM.",
    file: "apps/frontend/src/components/Region/Region.tsx",
    find: "      meta={children === undefined ? tag : caught ? undefined : meta}",
    // No `pnpm break: reverted automatically` marker on this one: the target
    // is an attribute inside a JSX opening tag, where neither comment syntax
    // is legal — and a break that turns its file into a parse error fails
    // loudly and certifies nothing (`CLAUDE.md`, 2026-09-26).
    replace: "      meta={children === undefined ? tag : meta}",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/frontend",
      "test",
      "Region.test",
    ],
    expect: "head claims something its content no longer has",
  },

  // --- Task 4.7.9: the degraded grid's declared collisions ---
  //
  // **The grid is the check, so the break is a defect in the PRODUCT rather
  // than in the grid.** `overview-degraded-grid.spec.ts` produces seventeen
  // states at four widths, reads eight surfaces off each, and asserts that the
  // partition of rows **by drawn string** equals the partition **by declared
  // class** — which fails in both directions, and did so for real twice
  // during the task that wrote it:
  //
  //   - *accidental collapse* — CI's store and a replica restarted mid-session
  //     read identically over all five content surfaces, which nothing had
  //     named. The class `one-aggregate-the-empty-join` is that finding
  //     written down.
  //   - *a documented collision that has stopped holding* — the class the
  //     brief itself proposed, `one-aggregate-two-joins`, is **false over the
  //     whole screen**: the proxy strip reads `computedAt` through the trading
  //     calendar and adds `last prices of the session`. It is now a declared
  //     PARTIAL collision, with the five surfaces that must agree and the one
  //     that must differ named separately, and both halves asserted.
  //
  // The substitution below is the **defect somebody else writes**, and it is
  // the one this product has already made once: Task 4.8.12 found the source
  // note drawing `computedAt` under a term claiming to describe the figures,
  // so on a dead feed it advanced with no market data behind it and told a
  // reader the numbers were from the minute they opened the tab. Task 4.7.4
  // then put a second instant on the screen, in `Market breadth`'s and
  // `Movers`' footers, from the same frame — and an author adding a third has
  // two fields to choose between, one of which is always present.
  //
  // What the grid sees that nothing else does: the two instants are **equal**
  // in every single-frame test, because a fixture that stamps `observedAt` and
  // `computedAt` a few minutes apart is a fixture somebody chose to write that
  // way. This spec produces the SAME aggregate twice with the join instant
  // moved and the observation instant fixed, which is what a reconnecting tab
  // genuinely receives — so the two fields are forced apart by the state set
  // rather than by a chosen literal.
  {
    name: "the-footer-age-reads-the-join-instead-of-the-market",
    proves:
      "`Market breadth`'s age clause is built from the frame's `observedAt` " +
      "— the newest observation the aggregate contains, a bar's own instant, " +
      "stamped by the market — and never from `computedAt`, which is when " +
      "this process last ran the join and advances on every connect and " +
      "every subscribe. With the join instant substituted, two tabs opened " +
      "on one dead feed state `Nothing newer than …` three hours apart about " +
      "the same four prices, and the one opened later looks fresher. The " +
      "grid catches it because it produces one aggregate joined twice; a " +
      "single-frame test cannot, because in a single frame somebody chose " +
      "both literals.",
    file: "apps/frontend/src/market/market-breadth.ts",
    find: "    claim: claimOf(breadth, overview?.observedAt),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    claim: claimOf(breadth, overview?.computedAt),",
    command: ["pnpm", "e2e", "overview-degraded-grid.spec.ts", "--anyway"],
    // **The grid catches it TWICE and this is the message that arrives
    // first**, which is worth knowing before editing this line. The pairwise
    // class walk runs before the partial-collision walk, and
    // `one-aggregate-the-empty-join` holds two rows whose join instants
    // differ — CI's store and a restarted replica — so substituting the field
    // makes a documented collision stop holding before it makes a documented
    // agreement stop holding. Either is the right red; only one is the text.
    expect: "the documented exception has stopped holding",
  },

  // --- Task 5.4.6: the grid's EIGHTH surface ---
  //
  // **The same defect one region over, and the pair is the whole evidence that
  // naming a region as a surface is what does the work.** `Unusual activity`
  // was not in either of this grid's keys until Task 5.4.6 — the grid keys on
  // the text of named surfaces, so Task 5.4.1 re-areaed the entire landing
  // page and the spec passed 4 of 4 with nothing changed, and Task 5.4.4 added
  // two footer strings and it passed again.
  //
  // So this break was performed by hand **twice**, against the same
  // substitution, before it was written down:
  //
  //   - against the spec as it stood at `HEAD` — thirteen states, seven
  //     surfaces — which **passed, 1 passed (25.7s)**. A check green on the
  //     exact defect it forbids, which is the four-consecutive-tasks lesson in
  //     CLAUDE.md with the roles swapped: here the guard was not wrong, it was
  //     simply not looking at this region.
  //   - against the spec with the eighth surface in the key, which went red on
  //     an assertion with the two rows named.
  //
  // The defect itself is the one this product has now made twice — Task 4.8.12
  // found the source note drawing `computedAt` under a term describing the
  // figures, and `the-footer-age-reads-the-join-instead-of-the-market` holds
  // the same line in `market-breadth.ts`. An author adding a third region with
  // an age clause has two fields to choose between and one of them is always
  // present, so the wrong one never looks absent.
  {
    name: "the-unusual-footer-age-reads-the-join-instead-of-the-market",
    proves:
      "`Unusual activity`'s age clause is built from the frame's " +
      "`observedAt` — the newest observation the aggregate contains, a bar's " +
      "own instant — and never from `computedAt`, which is when this process " +
      "last ran the join. And it proves the thing the figure above cannot: " +
      "that the REGION IS IN THIS GRID'S KEY AT ALL. The identical " +
      "substitution was performed against the spec as it stood before Task " +
      "5.4.6 and that spec passed, because the region was not one of its " +
      "seven surfaces — so the red below is evidence about the eighth " +
      "surface and not only about the field.",
    file: "apps/frontend/src/market/unusual-activity.ts",
    find: "    claim: claimOf(unusual, overview?.observedAt),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    claim: claimOf(unusual, overview?.computedAt),",
    command: ["pnpm", "e2e", "overview-degraded-grid.spec.ts", "--anyway"],
    // **Which red arrives first, measured rather than predicted** — the
    // sibling break's note, confirmed on this one: the pairwise class walk
    // runs before the partial-collision walk, and `one-aggregate-the-empty-
    // join` holds two rows whose join instants differ (CI's store at `AT`, a
    // restarted replica at `LATER`) while BOTH hold no observation instant at
    // all. So substituting the field gives those two rows an age sentence
    // they should not have, in two different spellings, and the message is
    // `03-ci-shape-nothing-at-all and 09-restarted-replica-on-reconnect share
    // the content class one-aggregate-the-empty-join and no longer read
    // identically`. The 05/06 agreement on this surface is the second red and
    // is never the text.
    expect: "the documented exception has stopped holding",
  },
  {
    name: "a-compose-carries-an-override",
    proves:
      "A declaration written under a `composes:` loses to the composed " +
      "stylesheet's own, because `composes` concatenates class names rather " +
      "than cascading and the winner at equal specificity is bundle order. " +
      "Two of these shipped unseen: `MarketProxyStrip`'s heading, uppercase " +
      "for a day against a `text-transform: none` written under the " +
      "compose, and `AppHeader`'s descriptor, which rendered at 11px/16px " +
      "against a declared 9px/1 for the life of the 2026 refresh and " +
      "inflated the 201 px that decided what wraps at 390. Nothing else " +
      "can see it: jsdom applies no stylesheet, no test in this product " +
      "asserts a font size, and a screenshot shows only the states that " +
      "exist.",
    file: "apps/frontend/src/components/AppHeader/AppHeader.module.css",
    find: "  font-size: 9px;\n  line-height: 1;\n  letter-spacing: var(--letter-spacing-micro);\n  text-transform: uppercase;",
    replace:
      "  /* pnpm break: reverted automatically */\n" +
      '  composes: microLabel from "../../styles/type.module.css";\n' +
      "  font-size: 9px;\n  line-height: 1;",
    command: ["pnpm", "invariants"],
    expect: "and re-declares",
  },

  // **The registry's own parse — Task 4.7.11, 2026-10-12.**
  //
  // This file is 4,300 lines of sibling object literals, and the edit a merge
  // makes to it is a **lost closing brace between two entries** — a
  // `SyntaxError` rather than a wrong entry. It happened **three times inside
  // Story 4.7**, and each time it was caught by somebody running
  // `node --check scripts/breaks.mjs` by hand.
  //
  // The substitution is that edit exactly: the `  },` that closes the entry
  // before `a-compose-carries-an-override` is deleted and nothing else moves,
  // which is what a merge leaves behind. It carries **no** `pnpm break:
  // reverted automatically` marker, deliberately — the point of the
  // substitution is a file that does not parse, and a comment inside it would
  // be as unreadable as the rest.
  {
    name: "the-break-registry-stops-parsing",
    proves:
      "`every-break-can-still-land` IMPORTS this registry, so a lost brace " +
      "between two entries reaches `pnpm invariants` as an unhandled " +
      "module-loader `SyntaxError`: before 2026-10-12 the run exited 1 with " +
      "17 lines of Node's own stack, NO invariant named and no summary, so " +
      "the other 53 checks were neither run nor reported and the red read " +
      "as a fault in the harness. The two clauses ahead of the import " +
      "cannot see it — a lost brace removes no `name:` line, and the " +
      "export-shape clause is inside the `then` the import never reaches.",
    file: "scripts/breaks.mjs",
    find: '\n  },\n  {\n    name: "a-compose-carries-an-override",',
    replace: '\n  {\n    name: "a-compose-carries-an-override",',
    command: ["pnpm", "invariants"],
    expect: "does not parse",
  },
  {
    name: "a-failed-fetch-explains-a-gap",
    proves:
      "The gate's figure counts a trailing session as accounted for only when " +
      "the vendor ANSWERED and had nothing to send \u2014 `ok` in the " +
      "attempt log. Accepting any recorded attempt lets a backfill that " +
      "cannot reach the vendor at all quieten the one check that would say " +
      "so: every session it timed out on would read as the market's silence " +
      "rather than as ours (Task 2.8.13). The substitution is the one " +
      "somebody writes while simplifying a filter, not a deleted line.",
    file: "apps/backend/src/store-freshness.ts",
    find: '      .filter((attempt) => attempt.outcome === "ok")',
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      .filter((attempt) => attempt.outcome !== undefined)",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/store-freshness.test.ts",
    ],
    expect: "treats a FAILED attempt as no answer at all",
  },
  {
    name: "the-silence-is-measured-over-covered-sessions-only",
    proves:
      "`no-recent-bars` counts the sessions we KNOW ABOUT after the last bar " +
      "\u2014 the covered ones and the empty-answered ones together. " +
      "Counting the covered ones alone makes the finding structurally unable " +
      "to fire on a security that has stopped printing, which is the only " +
      "thing it exists for: an empty answer extends the ledger by nothing, " +
      "so there are no covered sessions after the last bar however long the " +
      "silence runs. It shipped that way and was silent on `WBD` and `PSKY` " +
      "for four days while the deployed gate shouted about the same two " +
      "securities in the wrong words (Task 2.8.13). Needs a database, so it " +
      "lives outside `verify`.",
    file: "apps/backend/src/bar-completeness.ts",
    find:
      "  const known = new Set<MarketDate>([\n" +
      "    ...covered.map((session) => session.date),\n" +
      "    ...emptyAnswered,\n" +
      "  ]);",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const known = new Set<MarketDate>(covered.map((session) => session.date));",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/bar-attempts.database.test.ts",
    ],
    expect: "finds WBD and PSKY",
  },
  // **A second observation window — Task 4.9.10, ADR 0040.**
  //
  // The target is `market-overview.ts` rather than `market-breadth.ts`, for
  // the movers breaks' reason one screen over: a break that edits the module
  // the check was written around proves the least, and this is where the next
  // author of an aggregate over this seam is standing.
  //
  // **Neither this break nor any break is what found the defect in the
  // check.** That was `apps/backend/src/market-unusual.ts` — the file Epic 5
  // writes — run against a draft keyed on the constant's NAME rather than on
  // the cutoff, which reported `55 invariants hold.` and exit 0 with a second
  // five-minute window on disk. The transcript is in Task 4.9.10.
  {
    name: "a-second-observation-window",
    proves:
      "A second aggregate over the live map derives freshness itself, with " +
      "its own minute constant and its own cutoff. Nothing looks wrong: the " +
      "count is well-formed, the ranking is plausible, and the sentence " +
      "beside each one states a window that is no longer the window its own " +
      "figure was taken with — two definitions of `current` on one screen, " +
      "which is ADR 0040's whole subject and the shape of Task 4.7.3's " +
      "shipped contradiction between four live prices and `none were heard " +
      "from in the last 5 minutes`.",
    file: "apps/backend/src/market-overview.ts",
    find: "export function buildMarketOverview(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "const RECENT_MINUTES = 5;\n\n" +
      "export function countRecentlyActive(\n" +
      "  entries: readonly MarketOverviewEntry[],\n" +
      "  asOf: Date,\n" +
      "): number {\n" +
      "  const since = asOf.getTime() - RECENT_MINUTES * 60_000;\n\n" +
      "  return entries.filter(\n" +
      "    (entry) =>\n" +
      '      entry.state === "observed" && entry.asOf.getTime() >= since,\n' +
      "  ).length;\n" +
      "}\n\n" +
      "export function buildMarketOverview(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "A SECOND observation window is a second definition of",
  },
  {
    name: "the-return-is-fabricated-rather-than-refused",
    proves:
      "A gateway with nothing in its trailing window sends a figure of " +
      "0.00% instead of refusing, and the browser draws it faithfully \u2014 " +
      "which is the state every gated run and every provider-less " +
      "deployment is permanently in. The page agreeing with the frame " +
      "cannot see it, and the assertion that can is the one reaching " +
      "outside the frame to `GET /market-data`.",
    // **The defect a pass-through is blind to by construction**, which is why
    // this break exists rather than one that edits a renderer. The spec's main
    // claim — *the indicator draws what the server sent* — is green either way,
    // because the browser draws the fabricated figure exactly as faithfully as
    // it drew the refusal. What goes red is the one assertion reaching an
    // independent source: with no market-data provider configured nothing has
    // ever been observed (there is no store-backed fill, Gate 1 decision 3),
    // so a measured 5-minute return from such a process is fabricated.
    //
    // The edit is the one somebody plausibly makes: not deleting the refusal,
    // but **answering the empty case with a zero**, which reads like a
    // courtesy and renders as the most confident thing on the page.
    //
    // `build: true` for the recorded reason: `pnpm e2e` drives the dev pair,
    // which serves built output, and a watch loop that rebuilds on the break
    // and not on the restore leaves byte-identical source beside a broken
    // build \u2014 a red suite that reads exactly like a flake.
    file: "apps/backend/src/five-minute-return.ts",
    find:
      "  if (newer === undefined) {\n" +
      '    return { measured: false, refusal: "nothing-observed", seen: undefined };\n' +
      "  }",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  if (newer === undefined) {\n" +
      "    const nothing: ReturnEndpoint = {\n" +
      "      startsAt: options.asOf,\n" +
      "      close: 0,\n" +
      "      source: {\n" +
      '        provider: "alpaca",\n' +
      '        feed: "iex",\n' +
      "        retrievedAt: options.asOf.toISOString(),\n" +
      "        barCount: 0,\n" +
      "      },\n" +
      "    };\n" +
      "    return {\n" +
      "      measured: true,\n" +
      "      percent: 0,\n" +
      "      from: nothing,\n" +
      "      to: nothing,\n" +
      "      observed: 0,\n" +
      "      spanMinutes: RETURN_SPAN_MINUTES,\n" +
      "    };\n" +
      "  }",
    command: ["pnpm", "e2e", "security-abnormal-move.spec.ts", "--anyway"],
    expect: "so a measured 5-minute return is fabricated",
    build: true,
  },
  {
    name: "the-percentile-is-fabricated-rather-than-refused",
    proves:
      "A gateway with no baseline for a security answers with a confident " +
      "`99th percentile` instead of saying why it cannot, and the browser " +
      "draws it faithfully. This is the sibling of " +
      "`the-return-is-fabricated-rather-than-refused` one field along, and " +
      "it is WORSE: a wrong five-minute return can be checked against the " +
      "chart beside it, and a percentile is the one figure on this page " +
      "nobody \u2014 no reader, no spec and no screen-reader pass \u2014 can " +
      "recompute from anything on screen.",
    // **The claim that catches it is outside the frame**, and on this machine
    // and on CI it is the provider's: the trailing window is filled by live
    // observations and by nothing else (Story 5.2's Gate 1 decision 3), so a
    // process with `provider=none` has observed nothing and **a measured
    // return — and therefore any percentile beside one — is fabricated**.
    //
    // The edit is at the **join**, which is the one site holding both halves,
    // and it is the edit somebody plausibly makes: not deleting the refusal,
    // but answering the empty window with a figure and the absent baseline
    // with a plausible rank. `comparableBaseline`'s refused arm has no
    // distribution member, so the only way to reach a rank here is to write
    // one out — which is exactly what this break does.
    //
    // `build: true` for the recorded reason: `pnpm e2e` drives the dev pair,
    // which serves built output.
    file: "apps/backend/src/index.ts",
    //
    // **Repointed 2026-10-23 (Task 5.6.4)**: `symbolReturn` no longer returns
    // early on an unmeasured figure — it computes both figures and a composite
    // score and returns once — so the anchor is the `asOf` the fabrication
    // dates itself with, and the plant is an early return **beside** it. The
    // found line is kept and the defect appended, so the `find` survives its
    // own break.
    //
    // **Repointed 2026-11-19 (Task 7.2.2)**: the four calls this site made
    // inline — the window read, `fiveMinuteReturn`, the baseline read and its
    // narrowing, and `returnPercentileOf` — moved into one shared producer
    // (`price-anomaly.ts`), because `calculate_return_percentile` reads the
    // identical assembly and a second copy would be two homes for one figure.
    // The join is still this site and the plant is unchanged; only the anchor
    // moved, to the statement that now produces `figure`.
    find:
      "  const { figure, comparison, percentile } = readPriceAnomaly(\n" +
      "    priceAnomalySources,\n" +
      "    symbol,\n" +
      "    asOf,\n" +
      "  );",
    replace:
      "  const { figure, comparison, percentile } = readPriceAnomaly(\n" +
      "    priceAnomalySources,\n" +
      "    symbol,\n" +
      "    asOf,\n" +
      "  );\n" +
      "  // pnpm break: reverted automatically\n" +
      "  if (!figure.measured) {\n" +
      "    const invented = {\n" +
      "      at: asOf.toISOString(),\n" +
      "      price: 100,\n" +
      '      feed: "iex",\n' +
      "    } as const;\n" +
      "    const fabricated = {\n" +
      "      measured: true,\n" +
      "      percent: 0.42,\n" +
      "      from: invented,\n" +
      "      to: invented,\n" +
      "      observed: 5,\n" +
      "      spanMinutes: SAMPLE_SPAN_MINUTES,\n" +
      "      percentile: {\n" +
      "        ranked: true,\n" +
      "        rank: 99,\n" +
      "        aboveSample: false,\n" +
      "        sampleCount: 4620,\n" +
      "        spanMinutes: SAMPLE_SPAN_MINUTES,\n" +
      "        feed: BASELINE_FEED,\n" +
      "      },\n" +
      "    } as const;\n" +
      "    return {\n" +
      "      return: fabricated,\n" +
      "      volume: {\n" +
      "        measured: false,\n" +
      '        refusal: "no-same-tape-baseline",\n' +
      "        sampleCount: 0,\n" +
      "        observed: 0,\n" +
      "        spanMinutes: RETURN_SPAN_MINUTES,\n" +
      "      },\n" +
      "      score: null,\n" +
      "    };\n" +
      "  }",
    command: ["pnpm", "e2e", "security-abnormal-move.spec.ts", "--anyway"],
    expect: "so a measured 5-minute return is fabricated",
    build: true,
  },
  // ## Task 5.4.3's, on the one figure a reader cannot check
  {
    name: "a-second-speller-for-the-ordinal",
    proves:
      "`one-home-for-the-ordinal-suffix` goes red on a SECOND surface " +
      "spelling `st` / `nd` / `rd` / `th` for itself rather than calling " +
      "`percentileOrdinal`. The plant is the file Story 5.6 writes \u2014 a " +
      "second region drawing an ordinal \u2014 with the suffix inline and no " +
      "import at all.\n\n" +
      "**The naive draft passed WRONGLY on this exact plant**, and the " +
      "transcript is in the invariant's own docblock: a check that " +
      "`percentileOrdinal` is declared once, in the home, reported `NAIVE " +
      "DRAFT GREEN` and exit 0 with the second speller on disk. It is about " +
      "an identifier, and the defect is an author who never reaches for the " +
      "identifier \u2014 so the shipped clause is the **suffix beside a " +
      "number**, which a re-implementer cannot avoid writing.\n\n" +
      "What it protects is `one fact, two renderings`: `Unusual activity` " +
      "draws `99th` on a 308 px row and hands a listener `99th percentile`, " +
      "while the security page draws the whole phrase. A drift between those " +
      "is a disagreement between what a reader SEES and what a listener " +
      "HEARS, and each surface is correct about itself \u2014 so no " +
      "screenshot, no axe run and no `textContent` assertion over one of " +
      "them can see it. The teens are the arithmetic at stake: `11st`, " +
      "`12nd` and `13rd` are what a `% 10` alone produces.",
    // **The plant sits at the most likely site rather than in a new file.**
    // The harness substitutes text in an existing file, so the *new region*
    // form — which is what was actually produced and is quoted in the
    // invariant's docblock — cannot be a registry entry. This is the same
    // defect at the other surface that draws this figure:
    // `AbnormalMove` renders `percentileReading`'s string today and the
    // plant has it build the ordinal for itself, which is the edit a reader
    // makes when they want the short form on the security page too.
    //
    // **The corpus claim is therefore proved by hand rather than here**, and
    // the transcript is in the invariant: the produced plant was
    // `apps/frontend/src/components/Unusual/UnusualTrend.tsx`, a file that
    // did not exist, and `shippedSourceFiles()` saw it by walking the tree.
    file: "apps/frontend/src/components/AbnormalMove/AbnormalMove.tsx",
    // **The `find` is the three-line form Prettier produces** (Task 5.6.1).
    // It was one line until the local `band` became `indicator` and the span
    // crossed 80 columns, which is the quiet half of a rename: the registry
    // keys on the parameter's NAME, so `every-break-can-still-land` is the
    // only thing standing between a rename and an unprovable check.
    find:
      "            <span className={cx(styles.percentile)}>\n" +
      "              {indicator.percentile}\n" +
      "            </span>",
    // **The `find` text SURVIVES the substitution**, which is this registry's
    // convention and which this entry did not honour until Task 5.6.1. It
    // replaced the figure outright, so the found text matched 0 times with the
    // plant on disk and `every-break-can-still-land` went red **about the
    // break** beside the clause under test — two reds, one of them from
    // neither the check being proved nor the defect being planted, which is
    // `CLAUDE.md`'s 2026-10-16 trap and reads exactly like a thorough proof.
    // The plant is now a **second** speller beside the correct one, which is
    // also the truer defect: a reader adding the short form on this page does
    // not delete the long one.
    replace:
      "            <span className={cx(styles.percentile)}>\n" +
      "              {indicator.percentile}\n" +
      "            </span>\n" +
      "            {/* pnpm break: reverted automatically */}\n" +
      "            <span className={cx(styles.percentile)}>\n" +
      "              {`${String(indicator.rank ?? 0)}th percentile`}\n" +
      "            </span>",
    command: ["pnpm", "invariants"],
    expect: "spell an ordinal suffix",
  },
  // **Task 5.4.4's cut, and the registry entry is the SECOND conjunct**
  // because the first cannot be expressed as a substitution in an existing
  // file: the defect it catches is a *region* that imports the shared
  // builder and appends the cut in its own template literal, which is a new
  // statement in `Unusual.tsx` rather than an edit to a line that is there.
  //
  // **That half was proved by hand on 2026-10-16** and the transcript is in
  // the invariant's own record: with the plant in `Unusual.tsx`
  // (`const alsoTheCut = \`${String(view.rows.length)} have a long enough
  // history to rank\`;`) and the check absent, `pnpm invariants` reported
  // `61 invariants hold.`; with the check added it reported
  // `The cut phrase is written in 2 shipped file(s)` and
  // `1 of 62 invariants failed`.
  //
  // What this entry proves is the conjunct that fires on the likelier later
  // edit: a count typed into the call site rather than read off the section.
  // The numbers all nest and all move — 516 securities today and 518 a month
  // ago, a cut that changes every night — so a literal is wrong with every
  // figure on screen well-formed.
  {
    name: "the-cut-is-spelled-rather-than-read",
    proves:
      "A population in the `Unusual activity` footer is typed at the call " +
      "site instead of read off the frame's own section. The three counts " +
      "nest and all three move: a literal `501` is a lie with no symptom " +
      "the day a constituent is delisted, and a literal cut is a lie about " +
      "a figure the nightly baseline job changes. The sentence on screen " +
      "stays well-formed either way, which is why nothing else catches it " +
      "(Task 5.4.4, AC 3).",
    file: "apps/frontend/src/market/unusual-activity.ts",
    // **The `find` text survives the substitution**, which is this registry's
    // convention and is load-bearing twice over: `every-break-can-still-land`
    // asserts the text is still there, and a replacement that *removed* the
    // read would trip the check's first clause (*never reads `.tracked`*)
    // rather than the one this entry is about. Measured on 2026-10-16: the
    // deleting version went red with the wrong message, which is the
    // *red for the wrong reason* this repository records as reading exactly
    // like proof.
    find: "    tracked: unusual.tracked,",
    replace:
      "    tracked: unusual.tracked,\n" +
      "    // pnpm break: reverted automatically\n" +
      "    ranked: 455,",
    command: ["pnpm", "invariants"],
    expect: "A population spelled rather than read",
  },
  // **Task 5.4.5's basis, and the defect is the code this task replaced.**
  //
  // `claimOf` built its own qualifier — `{ basis: "observed", windowMinutes:
  // unusual.windowMinutes }` — which was correct while the producer refused
  // the session basis outright, and became a lie for about 80% of the week
  // the moment the section could carry the last completed session's stored
  // closing figures. The region draws *466 were heard from in the last 5
  // minutes* over figures measured at Friday's close: well-formed, confidently
  // dated, and wrong about which measurement it is describing.
  //
  // **The `find` text survives the substitution**, which is this registry's
  // convention since Task 5.4.4's break went red twice and established
  // nothing: a replacement that removed the read would trip the check's
  // *anchor* clause rather than the one this entry is about.
  //
  // The spread is what makes the plant compile AND express the defect: a
  // property after a spread of the same key loses, so the constructed
  // qualifier is the one `describeMeasuredSet` receives.
  {
    name: "the-basis-is-spelled-rather-than-read",
    proves:
      "A region states what it counted over using a basis the RENDERER " +
      "chose rather than the one the producer sent. The two grammars are " +
      "*heard from in the last five minutes* and *had a move into the close " +
      "on 2026-10-15*, and the first is false about a session that has " +
      "ended — which is about 80% of the week. The sentence stays " +
      "well-formed, the counts stay the frame's own and every unit test " +
      "furnishing an observed section stays green, which is why nothing " +
      "else catches it (Task 5.4.5).",
    file: "apps/frontend/src/market/unusual-activity.ts",
    find: "    qualifier: unusual,",
    replace:
      "    qualifier: unusual,\n" +
      "    // pnpm break: reverted automatically\n" +
      "    ...{\n" +
      "      qualifier: {\n" +
      '        basis: "observed",\n' +
      "        windowMinutes: unusual.windowMinutes,\n" +
      "      },\n" +
      "    },",
    command: ["pnpm", "invariants"],
    expect: "spell a counted basis rather than reading the section's own",
  },
  // **The two entries below are the first in this registry whose subject is a
  // root SCRIPT rather than shipped application code, and the first whose
  // command is `pnpm test:scripts`.** Both guard the same defect class, which
  // this repository has produced three times in a fortnight: a pipeline check
  // that goes red on a healthy deployment. `deploy` 38704668224 and
  // 38861268104 and `probe-deployed` 38778595130 were all red with the
  // deployment itself green, and the cost is not the red tick — it is that the
  // one check which can see failures nothing else can stops being believed.
  //
  // **Neither substitution keeps its `find` text, and that is deliberate
  // rather than a departure from the convention above.** The convention exists
  // because a *deleting* break against a multi-clause grep can trip a
  // different clause and go red for the wrong reason. These two commands are
  // unit tests over one named behaviour each, so a deletion fails exactly the
  // assertion the entry is about — and `every-break-can-still-land` is
  // satisfied either way, because the committed file is the unbroken one.
  {
    name: "a-quiet-feed-is-not-waited-for",
    proves:
      "Somebody tidies `probeFeed`'s retry predicate back to the one line it " +
      "had before 2026-10-16, which is the shape a merge favours and reads as " +
      "the simpler code. `DISCONNECTED_GRACE_MS` then reaches `disconnected` " +
      "and nothing else, so a CONNECTED iex socket that has printed nothing " +
      "for 60 s — ordinary on IEX at 65.1% median per-symbol coverage, " +
      "and the exact state `probe-deployed` run 38778595130 went red on at " +
      "13:35 ET — is called a fault at the first attempt. Nothing else " +
      "can see it: the deployment is healthy, every other probe passes, and " +
      "the failure is a check crying wolf.",
    file: "scripts/check-deployed.mjs",
    find:
      "      attempt.ok ||\n" +
      "      (attempt.disconnected !== true && attempt.retryable !== true)\n" +
      "    )\n" +
      "      return attempt;",
    replace:
      "      // pnpm break: reverted automatically\n" +
      "      attempt.ok ||\n" +
      "      attempt.disconnected !== true\n" +
      "    )\n" +
      "      return attempt;",
    command: ["pnpm", "run", "test:scripts"],
    expect: "retries a connected iex that has printed nothing",
  },
  {
    name: "readiness-prints-the-series-without-gating-on-it",
    proves:
      "The series probe is added, printed in the report, and left out of the " +
      "readiness gate — which is the defect the next author writes, " +
      "because `backend.ok && frontend.ok` is what the loop said for two " +
      "years and the line reads complete without the third term. " +
      "`checkDeployed` then returns green the instant `/health` answers, " +
      "exactly as it did when `deploy` 38704668224 and 38861268104 handed " +
      "the browser suite a container at `up 91.6s` that could not yet serve " +
      "`GET /market-data/bars`. The report still prints a `✗ series` " +
      "line, so the output looks like a check that is watching it.",
    file: "scripts/check-deployed.mjs",
    find: "    const ready = backend.ok && frontend.ok && series?.ok === true;",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    const ready = backend.ok && frontend.ok;",
    command: ["pnpm", "run", "test:scripts"],
    expect: "is RED when the series never arrives",
  },
  {
    name: "the-baseline-window-ends-on-the-ledger-again",
    proves:
      "The window the nightly baseline is stamped and labelled for is ended " +
      "on `bar_coverage`'s covered end again — the tape-blind ledger the " +
      "live IEX writer advances from pre-market and after-hours minutes the " +
      "backfill never asks for. The defect is not hypothetical: it ran in " +
      "production on 2026-10-15, stamping a generation with an `observed_at` " +
      "four hours in the future at 09:04 ET and labelling 59 sessions of " +
      "data 60, and the same tape-blindness then made the evening fill print " +
      "`0 fetches, 0 sessions fetched, 10 already held` for a session that " +
      "holds 318 `iex` bars and zero `sip` bars to this day.",
    // **The found line is KEPT and the defect appended beside it**, which is
    // the shape this registry needs here: the check's first conjunct asks
    // whether a window builder takes `tapeCoveredEnd()` and its second asks
    // whether it also reads the ledger, so a substitution that DELETED the
    // good call would go red on the first clause and prove nothing about the
    // second. Appending is also what the next author actually writes — the
    // store exposes no tape-blind frontier any more and `market-bars.ts` is
    // right there, so the reflex is one extra line rather than an edit.
    //
    // **Proved green on the defect first, 2026-10-17.** A draft asserting
    // that `return-baseline-store.ts` still mentions `tapeCoveredEnd` and
    // `baselineTapeFrontier` reported `64 invariants hold.` against exactly
    // this planted line: both files were still *mentioning* the right names,
    // and nothing was looking at where the argument came from.
    //
    // **Re-anchored 2026-12-29 by Task 8.7.1, in the same change that moved
    // the line it named.** `const frontier = await store.tapeCoveredEnd();` is
    // now one arm of a ternary — `--session` replaces the derivation and
    // nothing else — so a plant appended to it would land inside an unfinished
    // expression. The anchor moved **one statement down**, to the window build
    // itself, which is what the check is actually about; the found line is
    // still kept and the defect still appended beside it, so the registry's
    // own `find` survives its own break.
    file: "apps/backend/src/compute-baselines.ts",
    find: "    const window = baselineWindowEndingAt(frontier.coveredEnd);",
    replace:
      "    const window = baselineWindowEndingAt(frontier.coveredEnd);\n" +
      "    // pnpm break: reverted automatically\n" +
      '    const ledgerFrontier = await bars.readCoveredEnd("1m");',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-baseline-window-ends-on-a-tape",
  },
  {
    name: "the-nightly-baseline-names-a-session",
    proves:
      "The SCHEDULED baseline pass names its own session instead of taking " +
      "the window from `bar_coverage`'s per-tape frontier. A literal date " +
      "pins every future run to one session for ever; a date built from the " +
      "runner's clock is the 2026-10-15 production defect exactly — a " +
      "generation stamped and labelled for a session that had not closed, " +
      "because a runner's clock and the fill's own frontier are different " +
      "facts. That defect ran twice in one day.",
    // **This break exists because the rule shipped as PROSE** (2026-12-29,
    // reviewing Task 8.7.1). That task added `--session` and wrote into
    // `backfill.yml` a comment saying never to add the flag there — a claim
    // about a mechanism, in the same change that created the hazard, with no
    // mechanism behind it.
    //
    // **The naive draft was confirmed green on this defect first**, which is
    // the half of the procedure that is easy to skip. The obvious check — the
    // one the comment itself invites — is *does the workflow still state the
    // rule*, and against a nightly job carrying
    // `pnpm baselines --session "$(date -u +%F)"` it reported
    // `naive draft verdict: PASS`, because the paragraph forbidding the flag
    // was still sitting directly above the line using it. Guarding the prose
    // guards the one thing that cannot go wrong.
    //
    // **The plant APPENDS a second invocation rather than editing the real
    // one**, so the registry's own `find` survives its own break (the
    // 2026-10-16 rule) — and it is also the likelier defect of the two: a
    // "catch-up" step added beside the nightly run, rather than the existing
    // line being rewritten.
    file: ".github/workflows/backfill.yml",
    find: "          pnpm baselines | tee /tmp/baselines.txt",
    replace:
      "          pnpm baselines | tee /tmp/baselines.txt\n" +
      "          # pnpm break: reverted automatically\n" +
      '          pnpm baselines --session "$(date -u +%F)"',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-nightly-baseline-names-no-session",
  },
  // ## Task 5.5.2's three, and the first is the one the task was written for
  //
  // **Hand-performed rather than through `pnpm break`**, because the subject
  // was uncommitted at the time and `break-verify.mjs` refuses a dirty target;
  // the task record carries the checksums either side and the transcripts. They
  // are registered here so the next person can re-run them for free, and
  // because `every-break-can-still-land` then holds the anchors against drift.
  {
    name: "the-volume-share-is-computed-unconditionally",
    proves:
      "`GET /diagnostics/baseline-cost` answers `biasOverAllSipMinutes: 0` " +
      "on a store that holds no `iex` row at all — which is CI's store " +
      "and every developer's, permanently. `Σiex / Σsip` is a " +
      "well-formed `0` there, and `0` is the single most misleading answer " +
      "this surface can give: *IEX carries none of the volume*, a claim " +
      "about a venue, rather than *this store has never heard IEX*. It is " +
      "`STORY.md`'s own single unconditional ratio, which is why it is the " +
      "defect a re-implementer writes.",
    // **The found line is KEPT and the condition neutered**, the opposite of
    // Task 5.5.1's entry beside it and for the mirror reason: there the check
    // had two conjuncts and deleting the good call would have tripped the
    // first; here the subject is a single behaviour and a deleted gate is
    // exactly the defect, so the shortest edit that expresses it is the
    // condition.
    //
    // **Proved green on the defect first, 2026-10-19, against the wrong
    // instrument rather than against a weak check.** With this gate dead the
    // whole of `volume-share.database.test.ts` — the hand-built two-tape
    // store this task calls its highest-value instrument — reported
    // `10 passed`, because its fixture HAS two tapes and never visits the
    // refusal. A two-tape fixture cannot see a zero-tape defect.
    //
    // **And a one-`if`-per-refusal draft could not be broken at all.** The
    // first shape had `twoTapeMinutes === 0` and `sipVolume === 0 ||
    // sipVolumeOnBoth === 0` as separate early returns, and because the first
    // condition IMPLIES the second, neutering either one left the other
    // refusing — red at `expected 'no-sip-volume' to be
    // 'no-two-tape-minute'`, which proves a word and not a number. One gate
    // is what makes the `0.0` reachable in one edit.
    file: "apps/backend/src/volume-share.ts",
    find: "  if (refusal !== undefined) {",
    replace: "  if (false) { // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/volume-share.test.ts",
    ],
    expect: "REFUSES rather than answering 0.0",
  },
  {
    name: "an-absent-iex-bar-becomes-a-zero-sample",
    proves:
      "An `iex` bar that does not exist is counted as a **0.0 sample** in " +
      "the per-minute ratio distribution, which is AC 4 reintroduced at the " +
      "one place it is invisible: the counts stay right, the bias stays " +
      "right, and only the distribution moves — from a median of 0.20 " +
      "to 0.05 on the fixture. A `0.0` there is not an observation of a " +
      "venue's share, it is the coverage shortfall smuggled into the one " +
      "figure that exists to be free of it, which collapses the two " +
      "quantities the pair of ratios was built to keep apart.",
    file: "apps/backend/src/volume-share.ts",
    find: "    if (iex === undefined) continue;",
    replace:
      "    if (iex === undefined) {\n" +
      "      perMinuteRatios.push(0); // pnpm break: reverted automatically\n" +
      "      continue;\n" +
      "    }",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/volume-share.test.ts",
    ],
    expect: "in the distribution not at all",
  },
  {
    name: "the-exposure-cutoff-is-dropped",
    proves:
      "A session before 2026-09-23 — the day `live-bar-writer.ts` " +
      "landed — is counted in the bias denominator, where an `iex` row " +
      "could never have existed. The figure then measures **how much " +
      "history this store holds** rather than IEX's share of volume, and it " +
      "moves towards zero as the backfill reaches further back: 0.031 " +
      "instead of 0.10 on the fixture, and on the deployed store ~18 exposed " +
      "sessions inside a 60-session window would divide the answer by " +
      "roughly three. `exposedSessions` and `firstExposedSession` move with " +
      "it, which is what the assertion reads.",
    file: "apps/backend/src/volume-share.ts",
    find: "    if (placed.date < LIVE_WRITER_FIRST_SESSION) continue;",
    replace: "    // pnpm break: reverted automatically",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/volume-share.test.ts",
    ],
    expect: "excludes a session before the live writer existed",
  },
  {
    name: "the-volume-share-is-declared-a-bare-number",
    proves:
      "An unmeasured volume share reaches the wire as **`0`** rather than " +
      "`null`. `fast-json-stringify` coerces a `null` under a bare " +
      '`"number"`, so declaring one field without the `["number", ' +
      '"null"]` treatment turns *we could not measure IEX\'s reach* into ' +
      "*IEX carries none of the volume* — a claim about a venue, made " +
      "by a serialiser, on the one endpoint whose whole subject is how much " +
      "of the tape we can see. Every arithmetic test stays green: " +
      "`volume-share.test.ts` reported `15 passed` under this defect, " +
      "because the producer is right and nothing it can observe is wrong.",
    file: "apps/backend/src/routes/diagnostics.ts",
    find: '  biasOverAllSipMinutes: { type: ["number", "null"] },',
    replace:
      '  biasOverAllSipMinutes: { type: "number" }, // pnpm break: reverted automatically',
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/routes/diagnostics.test.ts",
    ],
    expect: "rather than coercing it to 0",
  },
  {
    name: "a-volume-read-that-names-no-tape",
    proves:
      "The volume baseline's window read admits BOTH tapes, and the mapper " +
      "keyed on the bar's instant then keeps whichever row the planner " +
      "returned last. `market_bars` holds up to two rows a minute (ADR 0035) " +
      "and the IEX numerator this baseline is divided into is a single " +
      "venue's prints, so a distribution holding consolidated minutes too is " +
      "wrong by the whole quantity rather than by a margin \u2014 against " +
      "the two-tape fixture, a bucket median **30,000\u00d7** too large.",
    // **The break is the tidy-looking edit, and it typechecks and lints
    // clean.** Spelling both feeds reads as *be explicit about the tapes* and
    // is the opposite: `readMinuteVolumes` one module over legitimately takes
    // both, because it pairs them per minute and hands them back side by side.
    // This read reduces a minute to one number, so admitting two rows means
    // taking one arbitrarily.
    //
    // **Proved green on the defect first, 2026-10-20.** A draft of the check
    // asserting that the store module still *names* `VOLUME_BASELINE_FEED`
    // reported `65 invariants hold.` against this exact tree, because the
    // constant is still named by the row's own `feed` column and by the
    // `none` refusal's message \u2014 neither of which is a predicate. The
    // database suite reported `4 failed | 11 passed` throughout, which is the
    // half a browser-blind grep cannot see.
    file: "apps/backend/src/volume-baseline-store.ts",
    find: '.where("market_bars.feed", "=", VOLUME_BASELINE_FEED)',
    replace: '.where("market_bars.feed", "in", ["iex", "sip"])',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-volume-baseline-reads-one-tape-by-name",
  },
  // ## Task 5.5.4's, on the glyph that makes a figure a multiple
  //
  // **The naive draft passed WRONGLY on the plant and the transcript is in
  // the invariant's own docblock**: a check that `formatMultiple` is declared
  // exactly once, in its home, reported `66 invariants hold.` against
  // `apps/frontend/src/market/composite-score.ts` — the file Story 5.6
  // plausibly writes — holding `` `${ratio.toFixed(1)}\u00d7 normal` ``
  // and no import at all. It is about an **identifier**, and the defect is an
  // author who never reaches for the identifier.
  //
  // **This entry's plant is the likelier later edit**: not a second module,
  // but the RENDERER appending the glyph the formatter already returned. That
  // is how a `<sup>`, a smaller suffix or a second ink gets written — each
  // of which is correct-looking in isolation and invisible to every test, to
  // every screenshot of one state, and to axe. The five channels that tell a
  // multiple from a percentage are decided together or not at all.
  {
    name: "a-second-multiple-glyph",
    proves:
      "`one-home-for-the-multiple-glyph` goes red on a SECOND shipped file " +
      "drawing the `\u00d7`. No other figure in this product ends in one, " +
      "which is the whole of its value: it is the channel that says *this is " +
      "a ratio and not a percentage*, twenty pixels under a tinted " +
      "`+0.42%`. A second speller is where the superscript, the smaller " +
      "suffix, the lowercase `x` and the `+4.1\u00d7` get written.",
    // **The `find` text survives the substitution**, which is this registry's
    // convention: `every-break-can-still-land` asserts the text is still
    // there, and a replacement that removed the figure would trip a different
    // clause than the one this entry is about.
    file: "apps/frontend/src/components/AbnormalMove/AbnormalMove.tsx",
    find: "<span className={cx(styles.multiple)}>{indicator.multiple}</span>",
    replace:
      "<span className={cx(styles.multiple)}>{indicator.multiple}</span>\n" +
      "            {/* pnpm break: reverted automatically */}\n" +
      "            <sup className={cx(styles.comparand)}>\u00d7</sup>",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-multiple-glyph",
  },
  // ## Task 5.5.4's second, on the figure that is checkable against NOTHING
  //
  // The volume multiple is further out of a reader's reach than the percentile
  // beside it: its inputs are 60 sessions of a table no browser ever reads, on
  // a tape only the deployment has ever heard. So a producer that invents one
  // is drawn faithfully by a pass-through and *the page agrees with the frame*
  // is green either way \u2014 `MARKET-OVERVIEW.md` \u00a79's trap 8, which is
  // why the assertion this break is pointed at is grounded OUTSIDE the frame.
  {
    name: "the-volume-multiple-is-fabricated-rather-than-refused",
    proves:
      "A gateway with no `iex` rows in the window answers with a confident " +
      "`4.1\u00d7 typical` instead of saying why it cannot, and the browser " +
      "draws it faithfully. The claim that catches it is " +
      "`GET /diagnostics/baseline-cost`'s `iexRows`: the nightly pass writes " +
      "no row at all for a security with no `iex` bar, so on every machine " +
      "that is not Azure a same-tape baseline cannot exist and any multiple " +
      "is fabricated by construction.",
    // The edit is at the **join**, which is the one site holding both halves,
    // and it is the edit somebody plausibly makes: not deleting the refusal,
    // but answering the absent generation with a plausible figure.
    // `comparableVolumeBaseline`'s refused arm has no `median` member, so the
    // only way to reach a multiple here is to write one out.
    file: "apps/backend/src/index.ts",
    //
    // **Repointed 2026-10-23 (Task 5.6.4)**: the join holds the DOMAIN answer
    // now and maps it once at the `return`, because the composite's producer is
    // handed what `volumeRateOf` said rather than a re-read of what was
    // encoded. So the plant fabricates at the mapping, which is the same one
    // site and the same plausible edit.
    find: "    volume: toWireVolume(volume),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    volume: {\n" +
      "      ...toWireVolume(volume),\n" +
      "      measured: true,\n" +
      "      ratio: 4.1,\n" +
      "      sampleCount: 2500,\n" +
      "      lookbackSessions: 60,\n" +
      "      bucketMinutes: 5,\n" +
      "      spanMinutes: 5,\n" +
      '      feed: "iex",\n' +
      '    } as SymbolFigures["volume"],',

    command: [
      "pnpm",
      "e2e",
      "security-abnormal-move.spec.ts",
      "-g",
      "multiple or refusal",
      "--anyway",
    ],
    expect: "so a drawn IEX multiple is fabricated",
    build: true,
  },
  // ## Task 5.6.2's, on a rule that had no exemption mechanism and no eyes
  //
  // `docs/GAPS.md` recorded this one as a blind spot found by walking into it:
  // *has no floating-point column anywhere* reads
  // `information_schema.columns.data_type`, which returns **`ARRAY`** for a
  // `double precision[]`, so three approximate array columns sat inside the
  // rule **by their type's shape rather than by anybody's leave**. The fourth
  // arriving is what made it worth closing.
  //
  // The plant is the defect the next author writes rather than the one this
  // task wrote: not deleting the allowlist, but adding a column and not the
  // line. It **keeps the found line and appends beside it**, so the registry's
  // own `find` survives its own break — the repair `CLAUDE.md` records
  // after two entries went red twice from neither the check nor the plant.
  {
    name: "an-approximate-array-escapes-the-allowlist",
    proves:
      "A migration gains a `double precision[]` column and nobody adds it to " +
      "the stated exemption list. Before 2026-10-21 the rule forbidding " +
      "floating-point columns could not see it at all — `data_type` says " +
      "`ARRAY` whatever the element type — so the column shipped past a " +
      "check that would have refused the same type as a scalar, and the next " +
      "author would reasonably believe the rule permits it.",
    file: "apps/backend/migrations/0016_excess_move_baselines.sql",
    find: "    breakpoints double precision[],",
    replace:
      "    breakpoints double precision[],\n" +
      "    -- pnpm break: reverted automatically\n" +
      "    breakpoints_smoothed double precision[],",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test:database",
      "src/migrate.database.test.ts",
    ],
    expect: "APPROXIMATE ARRAY column outside the stated allowlist",
  },
  // ## Task 5.6.3's three, on the composite score
  //
  // All three plants are the **file the next story writes** rather than an
  // edit to the file the check was written around: `apps/backend/src/market-
  // composite.ts`, a producer that scores the universe and ranks it. Each
  // plant was run against the naive draft of its own check first and the
  // transcript is in that invariant's own docblock — **the clause was green
  // while the two beside it were red on the same plant**, every time. The
  // plant file is created by the substitution and removed with it, which is
  // why the `find`/`replace` pair below hangs off a file that already exists:
  // `pnpm break` restores one file, so a break that created a second would
  // leave it behind.
  {
    name: "an-imputed-zero-reaches-a-figure",
    proves:
      "`no-imputed-zero-in-a-figure` goes red on a `?? 0` that defaults an " +
      "absent measurement to zero. Four consecutive anomaly stories wrote " +
      "*no `?? 0`* into their criteria and nothing looked for one anywhere; " +
      "Story 5.5's close found three live instances in code that story " +
      "itself shipped, one of them on a median, and Task 5.6.3 found three " +
      "more by writing this check — a breakpoint of zero, a tape count, and " +
      "a chart coverage edge dated from 1970.",
    // **The found line survives the substitution and the defect is appended
    // beside it** — this registry's convention, and the repair `CLAUDE.md`
    // records after two entries went red twice from neither the check nor the
    // plant.
    // **The plant is in a FACTOR module rather than in the scorer**, and that
    // is where the measurement says the next one will be: every factor in this
    // product lives in `apps/backend/src`, and the naive draft that scoped this
    // check to `packages/shared/src` was green on exactly this shape — the
    // transcript is in the invariant's own docblock.
    file: "apps/backend/src/return-percentile.ts",
    find: "  const minimumSampleCount = BASELINE_MINIMUM_SAMPLE;",
    replace:
      "  const minimumSampleCount = BASELINE_MINIMUM_SAMPLE;\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const held = stored?.sampleCount ?? 0;\n" +
      "  void held;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-imputed-zero-in-a-figure",
  },
  {
    name: "a-third-mint-site-for-an-anomaly-score",
    proves:
      "`two-mint-sites-for-an-anomaly-score` goes red on a third route into " +
      "the branded type. The brand's symbol is not exported, so a forged " +
      "clause is impossible and the only way in is a type assertion — which " +
      "the compiler permits and which checks none of the fields beside it. " +
      "AC 5's *cannot be constructed without its explanation* is a compile " +
      "error about which module minted the value; this is what keeps that " +
      "true when a producer reaches for a cast instead of the scorer.",
    file: "apps/backend/src/excess-move-factor.ts",
    find: "export function excessMoveFactor(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function brandedScoreFor(parts: unknown): AnomalyScore {\n" +
      "  return parts as unknown as AnomalyScore;\n" +
      "}\n" +
      "\n" +
      "export function excessMoveFactor(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "two-mint-sites-for-an-anomaly-score",
  },
  {
    name: "a-second-order-for-a-composite-score",
    proves:
      "`one-comparator-for-the-order-of-a-composite-score` goes red on a " +
      "second ranking of two scores. Neither existing comparator guard can " +
      "see one: the percentile guard keys on " +
      "`.(?:rank|ordinal|percentile)` and the move guard on " +
      "`(?:percent|change|move)`, and `a.score - b.score` matches neither. " +
      "A second order silently un-holds the declared tie-break — score " +
      "descending, then ticker ascending — and the shipped two-factor scale " +
      "holds 76 values for ~484 scored securities, so a comparator " +
      "answering `0` for a tie re-orders the region under a reader up to " +
      "~16 times a minute, which ADR 0041 forbids.",
    file: "apps/backend/src/market-unusual.ts",
    find: "import {\n  BASELINE_MINIMUM_SAMPLE,",
    replace:
      "// pnpm break: reverted automatically\n" +
      "const byScore = (a: { score: number }, b: { score: number }) =>\n" +
      "  b.score - a.score;\n" +
      "void byScore;\n" +
      "\n" +
      "import {\n  BASELINE_MINIMUM_SAMPLE,",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-comparator-for-the-order-of-a-composite-score",
  },
  {
    name: "a-ranked-score-list-with-no-cohort",
    proves:
      "`a-ranked-score-list-is-one-cohort` goes red on a second ranked " +
      "composite surface that orders scores without partitioning them by " +
      "factor set first. Nothing else can see it: the list is in the " +
      "comparator's own order, `isRankedByScore` passes, every nesting check " +
      "passes, and the region draws it with total confidence — while " +
      "systematically lifting the WORST-COVERED securities into the top-N, " +
      "because a score computed from fewer factors has the higher variance. " +
      "And a test over the shipped fixtures is green with the partition " +
      "deleted, because `{price, excess}` is the sole cohort on every " +
      "machine that exists (485 of 485 stored rows, 0 single-factor " +
      "scores) — which is exactly why this is a check and not a test.\n" +
      "The plant is the file the NEXT story writes: a second top-N over " +
      "composite scores, in the module that already holds this product's " +
      "other top-N, with no cohort question asked anywhere in it.",
    file: "apps/backend/src/market-movers.ts",
    find: 'import { MOVERS_PER_SIDE, selectMoversBy } from "@marketpulse/shared";',
    replace:
      'import { MOVERS_PER_SIDE, selectMoversBy } from "@marketpulse/shared";\n' +
      "// pnpm break: reverted automatically\n" +
      'import { selectByScore } from "@marketpulse/shared";\n' +
      "export const topScored = (rows: { score: number; symbol: string }[]) =>\n" +
      "  selectByScore(rows, 10);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-ranked-score-list-is-one-cohort",
  },
  // ## Task 5.6.4's, on the two figures that are SUBTRACTED from each other
  //
  // Both of these are about a defect that is invisible to every other level:
  // the wire carries a well-formed answer either way, and
  // `readAnomalyScore`'s five checks are green on a score built from two
  // instants, because such a score re-adds to itself.
  {
    name: "a-second-instant-for-the-benchmark",
    proves:
      "`one-instant-for-a-subject-and-its-benchmark` goes red on a producer " +
      "that reads the benchmark's five-minute return against its OWN clock. " +
      "The plant is the shape the next author reaches for — the leg is three " +
      "lines, so write the three lines — and the result is a difference " +
      "between a return measured over one five minutes and a return measured " +
      "over another.\n\n" +
      "**Replaces `a-second-pass-for-the-benchmark` (2026-10-26)**, whose " +
      "plant resolved the benchmark's **wire figure** from a second " +
      "`OverviewPass`. That pairing was real and the quantity it paired was " +
      "wrong: a wire figure's move is the move since the basis close, and " +
      "`0016`'s distribution is of five-minute excesses. A wire figure can no " +
      "longer reach the factor at all — `tsc` holds that half — so the plant " +
      "moves with the numerator.\n\n" +
      "**Every other guard is green on it.** The types agree: both legs are " +
      "`FiveMinuteReturn`s. `one-producer-of-the-overview-aggregate` counts " +
      "`buildMarketOverview(` call sites and this adds none. And the symptom " +
      "is not a wrong number, which is what makes it worse: the factor " +
      "refuses a pair whose endpoints disagree, so the region goes quietly " +
      "`mixed-basis` and a reader sees an honest-looking absence for ever.\n\n" +
      "**Repointed 2026-11-19 (Task 7.2.4) from `index.ts` to " +
      "`peer-comparison.ts`**, which is where both legs now sit: " +
      "`compare_securities` needs the same assembly `symbolReturn` was " +
      "making inline, so the pair moved behind one producer rather than " +
      "being copied. The plant is unchanged in substance — the benchmark's " +
      "leg read on a clock of its own — and the file it lands in is now the " +
      "only shipped file holding both reads.",
    file: "apps/backend/src/peer-comparison.ts",
    find: "  const reference = referenceOf.applies",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const onItsOwnClock = referenceOf.applies\n" +
      "    ? fiveMinuteReturn(sources.windowOf(referenceOf.symbol), {\n" +
      "        asOf: new Date(),\n" +
      "      })\n" +
      "    : undefined;\n" +
      "  void onItsOwnClock;\n" +
      "  const reference = referenceOf.applies",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-instant-for-a-subject-and-its-benchmark",
  },
  {
    name: "a-second-instant-for-the-subject",
    proves:
      "`one-instant-for-a-subject-and-its-benchmark`'s 2026-11-19 arm goes " +
      "red on a SUBJECT leg read through the shared producer against its own " +
      "clock. It is the sibling of `a-second-instant-for-the-benchmark` with " +
      "the legs swapped, and it exists because Task 7.2.2 moved the " +
      "subject's own read behind `readPriceAnomaly` — so the shape the " +
      "next author reaches for is a second producer call, with its own " +
      "`new Date()`, rather than a second `fiveMinuteReturn`.\n\n" +
      "**The naive widening would have passed wrongly on the correct code " +
      "instead**, which is the other direction and is what actually " +
      "happened: with the producer invisible to the check, the shipped, " +
      "correct `symbolReturn` was reported as reading only ONE leg. The " +
      "keys are therefore compared on the `asOf` expression — so " +
      "`{ asOf }` and `asOf` are one interval — and this break is what " +
      "proves the normalisation did not also flatten `new Date()` into it.\n\n" +
      "**Repointed 2026-11-19 (Task 7.2.4), and the plant changed shape with " +
      "the code.** The subject's leg moved AGAIN — out of `readPriceAnomaly` " +
      "in `index.ts` and into `peer-comparison.ts`, because " +
      "`compare_securities` needs both legs and a second copy of the pair is " +
      "the one defect this check exists for. So no shipped file now calls " +
      "both `readPriceAnomaly` and `excessMoveFactor`, which leaves that " +
      "check's own 2026-11-19 `PRODUCER_READ` arm with no live call site: it " +
      "is kept because it is the shape `symbolReturn` would take again the " +
      "day the subject's percentile and its excess are assembled together, " +
      "and the arm this break now proves is the direct one, with the legs " +
      "still swapped against its sibling.",
    file: "apps/backend/src/peer-comparison.ts",
    find: "  const subject = fiveMinuteReturn(sources.windowOf(symbol), { asOf });",
    replace:
      "  const subject = fiveMinuteReturn(sources.windowOf(symbol), { asOf });\n" +
      "  // pnpm break: reverted automatically\n" +
      "  void fiveMinuteReturn(sources.windowOf(symbol), { asOf: new Date() });",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-instant-for-a-subject-and-its-benchmark",
  },
  {
    name: "an-unspanned-excess-numerator",
    proves:
      "`the-excess-numerator-spans-its-baseline` goes red when the excess " +
      "factor stops comparing the numerator's span with the distribution's " +
      "stride — which is the defect this factor SHIPPED WITH, found in " +
      "merged code on 2026-10-26.\n\n" +
      "It ranked a session-to-date excess against a distribution of " +
      "five-minute excesses. Measured on the local store: 496 measured " +
      "baselines, p50 breakpoint 0.0856 points, mean 99th 0.6893. A " +
      "session-to-date excess clears the 99th routinely, so the factor paid " +
      "its full 35 of 100 for most of the universe and the inflation grew " +
      "through the session.\n\n" +
      "**Nothing else can see it, and that is measured rather than argued.** " +
      "With the guard defeated, `node scripts/check-invariants.mjs` reports " +
      "`72 invariants hold.` and the backend's 1,318 other tests pass: the " +
      "types agree (both legs are `FiveMinuteReturn`s of the right shape), " +
      "the percentile arithmetic is correct about the number it is given, " +
      "the score re-adds to itself so `readAnomalyScore`'s five checks are " +
      "green, and `pnpm e2e` cannot produce a figure at all — CI's store is " +
      "516 securities and zero bars.\n\n" +
      "**The plant KEEPS the comparison and defeats it**, which is the only " +
      "way to plant a deletion while the registry's own `find` has to " +
      "survive its own substitution (the 2026-10-16 lesson). `&& false` is " +
      "the mechanical stand-in for the line the next author removes.",
    file: "apps/backend/src/excess-move-factor.ts",
    find: "subject.spanMinutes !== comparison.distribution.spanMinutes",
    replace:
      "subject.spanMinutes !== comparison.distribution.spanMinutes && false",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "excess-move-factor",
    ],
    expect: "the-excess-numerator-spans-its-baseline",
  },
  {
    name: "a-second-site-builds-the-no-distribution-arm",
    proves:
      "`one-site-builds-the-no-distribution-arm` goes red when a SECOND " +
      "factor reaches for the payload-free arm — here the price " +
      "factor, answering a failed baseline read with it. That is a lie in " +
      "the one direction a reader cannot detect: the arm carries no word, " +
      "no count and no bound, so the explanation would say *measured, but " +
      "no history to rank it against* about a security whose " +
      "`0 of 2,500 returns` is both true and available, and nothing on " +
      "screen would contradict it. Nothing else can see this: the arm is a " +
      "legal member of the union, the score still re-adds to itself, and " +
      "`readAnomalyScore` reads the clause happily.",
    file: "apps/backend/src/market-composite.ts",
    // **The substitution plants INSIDE the found line rather than beside a
    // copy of it**, which is the 2026-10-16 lesson: a plant that duplicates
    // its own `find` goes red twice — once from
    // `every-break-can-still-land`, about the break — and two reds, one of
    // them from a check that is not under test, read exactly like a thorough
    // proof. Produced here before it was fixed.
    find: "  if (!figure.measured) {",
    replace:
      "  if (!figure.measured) {\n" +
      "    // pnpm break: reverted automatically\n" +
      '    return { state: "no-distribution" };',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-site-builds-the-no-distribution-arm",
  },
  {
    name: "the-score-is-tinted-to-match-its-chip",
    proves:
      "`amber-appears-once-in-the-rail` goes red when a SECOND stylesheet " +
      "spends the anomaly ramp — here the score itself, tinted to match the " +
      "chip beside it, which is the edit the next author makes in good " +
      "faith because `61 / 100` beside an `ELEVATED` chip looks unfinished. " +
      "It is the risk-meter reading AC 11's two channels exist to refuse, " +
      "delivered in the one channel a reader cannot argue with, and it puts " +
      "a ramp measured UNDER 2.2:1 on both page grounds into the ink. " +
      "Nothing else can see it: no stylesheet is applied in the test " +
      "environment, so `getTokens()` throws there and *do not assert on " +
      "colour* is structural rather than a discipline; jsdom computes no " +
      "layout, axe reads the chip rather than the figure, and the drawn " +
      "page is a correct-looking amber number.",
    file: "apps/frontend/src/components/AbnormalMove/AbnormalMove.module.css",
    // **The substitution KEEPS the found line and appends the defect beside
    // it**, which is the 2026-10-16 rule: a plant that replaces its own
    // `find` goes red twice — once from `every-break-can-still-land`, about
    // the break — and two reds, one of them from a check that is not under
    // test, read exactly like a thorough proof.
    find: "  font-weight: var(--font-weight-strong);",
    replace:
      "  font-weight: var(--font-weight-strong);\n" +
      "  /* pnpm break: reverted automatically */\n" +
      "  color: var(--anomaly-high);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "amber-appears-once-in-the-rail",
  },
  {
    name: "the-band-chip-puts-its-ramp-in-the-ink",
    proves:
      "`amber-appears-once-in-the-rail`'s SECOND clause goes red on its own. " +
      "The first clause counts stylesheets and is silent here, because this " +
      "defect is in the one file that is allowed to spend the ramp — so " +
      "without this clause the chip could put amber in `color` and the " +
      "check would report that all invariants hold. It is below the " +
      "contrast floor on both page grounds at under 2.2:1, which is a " +
      "measurement no test in this product can take: no stylesheet is " +
      "applied in the test environment, and a browser is the only level " +
      "that can see contrast.",
    file: "apps/frontend/src/components/AnomalyBadge/AnomalyBadge.module.css",
    find: "  background: var(--anomaly-high);",
    replace:
      "  background: var(--anomaly-high);\n" +
      "  /* pnpm break: reverted automatically */\n" +
      "  color: var(--anomaly-extreme);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "amber-appears-once-in-the-rail",
  },
  {
    name: "a-second-typescript-file-reads-the-anomaly-ramp",
    proves:
      "`amber-appears-once-in-the-rail`'s TypeScript-side clause (Task " +
      "6.3.4) goes red when a SECOND `.ts`/`.tsx` file reads the amber ramp " +
      'via `tokens["--anomaly-…"]`, beside `topology/palette.ts`\'s own ' +
      "`anomalyHigh`/`anomalyExtreme` fields. Nothing else can see this: the " +
      "CSS-only half of the check (the original clause) is textually blind " +
      "to a `.ts` file — it filters to `.module.css` before it ever reads a " +
      "line — so without this clause a second canvas-drawing surface could " +
      "spend amber in TypeScript and every invariant would still read " +
      "green, exactly the gap `styles/tokens.ts`'s own docblock predicted " +
      "before Task 6.3.2 proved it real.",
    file: "apps/frontend/src/components/AbnormalMove/AbnormalMove.tsx",
    find: 'import { memo } from "react";',
    replace:
      'import { memo } from "react";\n' +
      "// pnpm break: reverted automatically\n" +
      'const plantedAmberRead = (tokens: Record<string, string>) => tokens["--anomaly-high"];',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "amber-appears-once-in-the-rail",
  },
  {
    name: "the-stored-score-is-read-rather-than-minted",
    proves:
      "`a-stored-composite-is-minted-from-its-answers` goes red on a reader " +
      "of `session_composite_scores` that returns the row's own `score`, " +
      "`band` and `max` columns instead of minting them from the three factor " +
      "answers the row carries.\n\n" +
      "**That is the defect of the next weight change, not of today.** The " +
      "store ships both halves because `0017` §5 asks for both: the answers " +
      "ARE the row's content and the minted figures are stored **as well**, " +
      "so a producer/reader split is detectable. A reader that returns the " +
      "stored column makes the table authoritative about a figure that is a " +
      "function of `FACTOR_WEIGHTS` and `ANOMALY_BAND_FLOORS` — both of which " +
      "carry reversal triggers — so the day either moves, 60 sessions of rows " +
      "keep their old scores: well-formed integers in range, each with a band " +
      "that agrees with the floors that produced it, every `check` constraint " +
      "satisfied.\n\n" +
      "**Nothing else can see it.** The database cannot: the row is legal. " +
      "The wire cannot: a stale score re-adds to itself from its own stale " +
      "clauses, so all five of `readAnomalyScore`'s checks are green. `pnpm " +
      "e2e` cannot: CI's store is 516 securities, zero bars and no nightly " +
      "runner, so `readNewestSession` is `undefined` there for ever. And the " +
      "screen cannot, because the figure it would contradict is the figure it " +
      "is drawing.\n\n" +
      "**The plant APPENDS and keeps the found line**, which is why the check " +
      "has a second conjunct at all. Conjunct 1 is *the file calls " +
      "`scoreAnomaly`*, and a substitution that deleted the call would also " +
      "delete the registry's own `find` — two reds, one of them from " +
      "`every-break-can-still-land` about the break rather than from the " +
      "check under test, which is the 2026-10-16 lesson. Conjunct 2 is the " +
      "assignment, and an assignment can be appended beside a mint that is " +
      "still there.",
    file: "apps/backend/src/session-composite-store.ts",
    find: "        scores.push({ symbol: toTicker(row.symbol), outcome, answers });",
    replace:
      "        scores.push({ symbol: toTicker(row.symbol), outcome, answers });\n" +
      "        // pnpm break: reverted automatically\n" +
      "        void { score: row.score, band: row.band, max: row.max };",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-stored-composite-is-minted-from-its-answers",
  },
  {
    name: "a-second-session-for-the-benchmark",
    proves:
      "`one-instant-for-a-subject-and-its-benchmark`'s WIDENED arm goes red " +
      "on a nightly pass that reads one leg of the excess over a different " +
      "session from the other.\n\n" +
      "**It is the stored producer's half of the 2026-10-26 defect**, and the " +
      "arm exists because that check knew one producer and the composite now " +
      "has two. `a-second-instant-for-the-benchmark` plants an `asOf` on the " +
      "live path, where the interval is fixed by a clock; here it is fixed by " +
      "a **session**, because `sessionClosingReturn` walks ~24,000 stored " +
      "`sip` closes keyed by instant and may not be `fiveMinuteReturn` — " +
      "`session-percentile.ts` records that forging 24,000 `LiveObservation`s " +
      "with a `BarSource` nobody retrieved is what ADR 0031 exists to " +
      "refuse.\n\n" +
      "**Every other guard is green on it.** The types agree: both legs are " +
      "`ExcessLeg`s of the right shape. `the-excess-numerator-spans-its-" +
      "baseline` is green, because both legs are five-minute returns and the " +
      "span matches the distribution's stride — the defect is WHICH five " +
      "minutes, not how long. And the symptom is not a wrong number, which " +
      "is what makes it worse: the factor refuses a pair whose endpoints " +
      "disagree, so every equity goes quietly `mixed-basis` and 60 sessions " +
      "of stored composites become price-only scores capped at 40, each one " +
      "an honest-looking `1 of 3`.\n\n" +
      "**The plant APPENDS beside the found line** rather than replacing it, " +
      "so the registry's own `find` survives its own break (2026-10-16).",
    file: "apps/backend/src/compute-baselines.ts",
    find: "  const scored = window.sessions[window.sessions.length - 1];",
    replace:
      "  const scored = window.sessions[window.sessions.length - 1];\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const onItsOwnSession = window.sessions[0];\n" +
      "  void (onItsOwnSession === undefined\n" +
      "    ? undefined\n" +
      "    : sessionClosingReturn({\n" +
      "        session: onItsOwnSession,\n" +
      "        closes: new Map(),\n" +
      "      }));",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-instant-for-a-subject-and-its-benchmark",
  },
  // ## Task 5.7.6's, on the purity a lint rule cannot reach
  {
    name: "a-factor-that-reads-the-clock",
    proves:
      "`a-factor-reads-no-clock` goes red on an anomaly factor module that " +
      "reads the process clock instead of taking its instant as an " +
      "argument. **Nothing else in the repository can**: the four " +
      "`no-restricted-syntax` clock rules in `eslint.config.mjs` are scoped " +
      "to `packages/shared/src/**`, and this file is " +
      "`apps/backend/src/return-percentile.ts` — so `pnpm lint` is green on " +
      "the plant, `tsc` is green on it, and every unit test is green on it " +
      "because a test furnishes the instant it then asserts on. The score " +
      "it produces re-adds to its own contributions, so all five of " +
      "`readAnomalyScore`'s wire checks pass too.\n\n" +
      "The defect is invariant 4's leak in the one place that invariant " +
      "promises it is structurally impossible: a factor reading *now* while " +
      "the generation it answers for is addressed as-of a past session makes " +
      "Epic 13 replay a session and get today's answer.\n\n" +
      "**What this break does NOT prove, and was proved separately.** It " +
      "lands inside the corpus, so it exercises the clause and not the " +
      "corpus's DERIVATION. The derivation was proved by a one-off plant " +
      "(Task 5.7.6): a fourth factor module, " +
      "`apps/backend/src/breadth-factor.ts` holding " +
      "`const asOf = new Date();`, imported into `market-composite.ts` as " +
      "the type its answer mapper needs. The draft keyed on the five " +
      "filenames `docs/GAPS.md` prints reported `75 invariants hold.` on " +
      "it; the shipped clause reported the file and the line.",
    file: "apps/backend/src/return-percentile.ts",
    find: "  const { breakpoints, sampleCount, spanMinutes, feed } = baseline;",
    replace:
      "  const { breakpoints, sampleCount, spanMinutes, feed } = baseline;\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const rankedAt = new Date();\n" +
      "  void rankedAt;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-factor-reads-no-clock",
  },

  {
    name: "a-renormalised-score",
    proves:
      "`no-renormalised-score` goes red on a score divided by its own " +
      "maximum **where nothing is being ordered** — a `%`-of-maximum label " +
      "beside the figure, which is the shape the next author actually " +
      "reaches for.\n\n" +
      "**Every other guard is green on it, and one of them SAYS it is not.** " +
      "`one-comparator-for-the-order-of-a-composite-score`'s own failure " +
      "message asserts that `score / max` is *the order that is NOT " +
      "permitted anywhere*, and that check holds only lines putting two " +
      "`.score` reads either side of a relational or subtraction operator — " +
      "so a renormalisation that orders nothing was outside it entirely. " +
      "Measured before this clause existed (Task 5.7.6): with " +
      "`Math.round((100 * score.score) / score.max)` live in " +
      "`anomaly-score.ts`, the run reported `75 invariants hold.`\n\n" +
      "What ships wrong if it lands: `ANOMALY_BAND_FLOORS` are measured " +
      "quantiles of a **max-75** scale, so a ratio rescaled to 100 moves " +
      "every band a reader sees — `32 / 63 / 73` were taken over 34,318 " +
      "two-factor scores — and nothing on the screen contradicts anything " +
      "else. The plant is in the **view builder** rather than in a " +
      "comparator for exactly that reason.",
    file: "apps/frontend/src/market/anomaly-score.ts",
    find: "    summary: summaryOf(score.contributing.length, score.max),",
    replace:
      "    summary: summaryOf(score.contributing.length, score.max),\n" +
      "    // pnpm break: reverted automatically\n" +
      "    percentOfMaximum: Math.round((100 * score.score) / score.max),",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-renormalised-score",
  },

  {
    name: "a-var-read-with-no-declared-token",
    proves:
      "`a-var-read-resolves-to-a-declared-token` goes red on a rule that " +
      "spends a custom property this product does not declare — the shape a " +
      "renamed token leaves behind in the consumer nobody grepped for.\n\n" +
      "**Nothing else in the repository can see it.** An undeclared `var()` " +
      "is invalid at computed-value time, so the declaration is DROPPED and " +
      "the property inherits: the rule is there, reads correctly, and does " +
      "nothing. `styles/tokens.ts` throws only for the names in its own " +
      "hand-maintained `TOKEN_NAMES`, and two of Epic 5's five ambers — " +
      "`--service-degraded`, `--provenance-synthetic` — are not in it. jsdom " +
      "applies no stylesheet, `getTokens()` throws in the test environment " +
      "so no test can assert a colour, and axe reads a DOM.\n\n" +
      "Measured before this clause existed (Task 5.7.6): with " +
      "`--service-degraded` renamed in `market.css` and three consumers " +
      "left reading the old name — one of them a `background` — the run " +
      "reported `76 invariants hold.` Writing the clause found a live " +
      "instance: `SourceNote.module.css`' `.live` read " +
      "`--color-ink-secondary`, a name this product has never declared, in " +
      "a file that spells `--ink-secondary` six times.",
    file: "apps/frontend/src/components/AbnormalMove/AbnormalMove.module.css",
    find: '  composes: dataCell from "../../styles/type.module.css";\n  margin-left: var(--space-12);',
    replace:
      '  composes: dataCell from "../../styles/type.module.css";\n' +
      "  margin-left: var(--space-12);\n" +
      "  /* pnpm break: reverted automatically */\n" +
      "  background: var(--anomaly-score-fill);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-var-read-resolves-to-a-declared-token",
  },

  {
    name: "an-arrival-mark-keyed-on-the-figure",
    proves:
      "`an-arrival-mark-is-keyed-on-the-arrival` goes red on a row whose " +
      "arrival disc is keyed on its **score** rather than on the " +
      "observation — Story 5.4's AC 6, which had no mechanical holder at all " +
      "until 2026-10-29 and whose only instrument was a grep over one " +
      "file.\n\n" +
      "The plant is the defect the next author actually writes, and since " +
      "Task 5.6.7 it is the shortest thing available: the score is the " +
      "row's ONLY figure. It type-checks — an arrival key is a " +
      "`string | undefined`, because what it does is restart a React " +
      "`key` — so `tsc`, `pnpm lint` and every test are green on it, and so " +
      "is the browser suite: a disc that fires on the wrong event is a disc, " +
      "and no spec can tell a mark that lied from a quiet minute.\n\n" +
      "What ships wrong is wrong in BOTH directions. A revision that " +
      "corrects a bar without moving the figure draws no mark (§7.8: 14 " +
      "revisions in one session, **three** changed the close), and a " +
      "re-ranking or a basis change that moves the figure with no bar " +
      "behind it draws one — which is the inverse of the decision taken " +
      "three times, most recently in the motion vocabulary: *a fact " +
      "arriving DECAYS*, and `▲` is what says the number moved.\n\n" +
      "**The corpus was proved separately and is the load-bearing half.** " +
      "The draft keyed on the four row-drawing directories plus " +
      "`src/market/` reported `78 invariants hold.` against a one-off plant " +
      "in `components/AnomalyHistory/AnomalyHistory.tsx` — a region is a " +
      "directory by this repository's convention, so a directory list is " +
      "green on the file the next story writes, exactly as the first " +
      "`one-home-for-imperative-navigation` was.",
    file: "apps/frontend/src/market/unusual-activity.ts",
    find: "  absent: undefined,\n  basis,",
    replace:
      "  absent: undefined,\n" +
      "  basis,\n" +
      "  // pnpm break: reverted automatically\n" +
      "  arrival: String(row.score),",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "an-arrival-mark-is-keyed-on-the-arrival",
  },
  {
    name: "a-random-source-in-the-shared-model",
    proves:
      "`no-random-in-the-shared-model` goes red on a layout that reaches " +
      "`Math.random` — and the plant is the shape that got past the FIRST " +
      "draft of the check, not the shape the check was written around.\n\n" +
      "**`Math.random()` was unguarded anywhere in this repository until " +
      "2026-10-30**, and a jitter is what a reader reaches for the moment two " +
      "nodes look too close together on one screen. Measured before the " +
      "clause existed (Task 6.1.1): with\n" +
      "`const { random } = Math; const jitter = () => (random() - 0.5) * 2;`\n" +
      "live in `topology-layout.ts`, `pnpm invariants` reported `78 " +
      "invariants hold.`, `pnpm lint` was green, and all 22 topology tests " +
      "passed. The FIRST draft of the clause — keyed on the literal " +
      "`Math.random` — then reported `79 invariants hold.` against the same " +
      "plant, which is why the shipped clause covers a member read, a " +
      "computed read, a `random` lifted off `Math`, and `crypto`'s " +
      "generators.\n\n" +
      "What ships wrong if it lands is three things and none is visible on " +
      "screen. Story 6.1's two renderer candidates stop comparing drawing " +
      "and start comparing two different pictures — the exact confound the " +
      "story's shaping found in a force-directed layout. Epic 7's " +
      "`highlight_graph_nodes` reasons server-side about coordinates that " +
      "are not the ones on screen, so the highlight lands on the wrong node " +
      "with nothing raised. And every structural test over the layout stays " +
      "green: a jittered layout still places every node once, still clears " +
      "the 16-unit footprint, still bounds correctly — the one assertion " +
      "that catches it is deep equality of two runs, which is the one a " +
      "re-implementer deletes first because it looks like a tautology.",
    file: "packages/shared/src/topology-layout.ts",
    find: "  const placements: TopologyPlacement[] = [];",
    replace:
      "  const placements: TopologyPlacement[] = [];\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const { random } = Math;\n" +
      "  const jitter = (): number => (random() - 0.5) * 2;\n" +
      "  void jitter;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-random-in-the-shared-model",
  },

  {
    name: "a-renderer-type-in-the-graph-model",
    proves:
      "`no-renderer-type-in-the-graph-model` goes red on the shared layout " +
      "growing a viewport-fitting helper — Story 6.1's acceptance criterion " +
      "2, which was unguarded entirely until 2026-10-30.\n\n" +
      "**The plant is the temptation rather than an absurdity.** The layout " +
      "emits abstract units and `bounds`, and fitting them to a box is " +
      "two lines of arithmetic the frontend has to write — so the obvious " +
      "'helpful' move is to do it here, which drags an `HTMLElement` and a " +
      "`devicePixelRatio` into a package a **Fastify server** consumes. " +
      "`tsc` is happy (the DOM lib is in scope through a transitive " +
      "reference), `pnpm lint`'s browser-boundary rules are scoped to " +
      "`apps/frontend/src/**` and do not reach this package, and no test at " +
      "any level can see it.\n\n" +
      "What ships wrong: a model typed in terms of a drawing host decides " +
      "the renderer comparison **before it is run**, by making one " +
      "candidate the model's own vocabulary — and the measurement is " +
      "supposed to decide even against `PRODUCT_SPEC.md` §27's stated WebGL " +
      "intent.\n\n" +
      "**The CORPUS was proved separately and is the load-bearing half**, " +
      "because a break edits the file the check was written around. The " +
      "commissioning task specified the corpus as " +
      "`packages/shared/src/topology*.ts`, and that glob was measured green " +
      "(`80 invariants hold.`) against the file Story 6.3 would write — a " +
      "`graph-marks.ts` carrying `host: HTMLElement | null`, a `#1a1a1a` " +
      "and a `var(--chart-volume)`, imported by `topology.ts`. A marks " +
      "module is named for what it does rather than for the epic it belongs " +
      "to, so the shipped corpus is the model's own import CLOSURE and a new " +
      "file is in it by being reachable.",
    file: "packages/shared/src/topology-layout.ts",
    find: "export const TOPOLOGY_NODE_FOOTPRINT = 16;",
    replace:
      "export const TOPOLOGY_NODE_FOOTPRINT = 16;\n" +
      "\n" +
      "// pnpm break: reverted automatically\n" +
      "export function fitToHost(host: HTMLElement, extent: number): number {\n" +
      "  return host.clientWidth / extent / devicePixelRatio;\n" +
      "}",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-renderer-type-in-the-graph-model",
  },
  {
    name: "angle-proportional-wedge-allocation-returns",
    proves:
      "Task 6.2.2's whole fix was allocating each sector's wedge by ARC " +
      "LENGTH along the elliptical ring rather than by angle — the stretch " +
      "alone is not the fix, the allocation rule is. This plant reverts " +
      "`buildTopologyLayout`'s `turn` to the OLD angle-proportional formula " +
      "algebraically (re-derived from the in-scope arc-length variables, so " +
      "it needs no other line changed), and confirms a dedicated unit test " +
      "catches it.\n\n" +
      "**The shipped default (`800×340`) does not distinguish the two " +
      "allocation rules** — angle-proportional there still clears by 42.94 " +
      "units, measured — so a break on the shipped radii alone would prove " +
      "nothing. The test this proves is built around the canvas's own first " +
      "elliptical recommendation, `540×185`, where the two rules diverge: " +
      "angle-proportional produces the design work's own `−53.2-unit` " +
      "`health_care`/`financials` overlap, and arc-length allocation (the " +
      "SHIPPED `buildTopologyLayout`, called with those radii) does not. " +
      "This plant also turns the real 1440 label-clearance box negative, " +
      "which is a second, independent symptom of the same defect.",
    file: "packages/shared/src/topology-layout.ts",
    find: "      const turn = bearingAtArcLength(arcTable, (startArc + endArc) / 2);",
    replace:
      "      // pnpm break: reverted automatically — algebraically equal to the\n" +
      "      // OLD angle-proportional turn, since (startArc+endArc)/totalArcLength\n" +
      "      // is the same cumulative-radius fraction the arc-length table was\n" +
      "      // built to replace.\n" +
      "      const turn = (Math.PI * (startArc + endArc)) / totalArcLength;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/shared",
      "test",
      "topology-layout",
    ],
    expect:
      "is the arc-length allocation that fixes disjointness, not the stretch alone",
  },
  {
    name: "the-ring-shrinks-under-the-label-threshold",
    proves:
      "`TOPOLOGY_SECTOR_LABEL_MIN_SCALE` (`renderer-canvas.ts`, duplicated " +
      "as a number in `topology-layout.test.ts` for the same reason " +
      "`FIT_MARGIN` already is) only does its job while the three narrower " +
      "real content boxes `/` resolves to (1024, 768, 390) stay BELOW it. " +
      "Shrinking the ring is the ordinary-looking change that would silently " +
      "break that precondition: a smaller extent raises every box's fit " +
      "scale, and nothing before this test would have noticed one crossing " +
      "the threshold — the renderer would simply start drawing a sector " +
      "label at a box this story proved negative.\n\n" +
      "`TOPOLOGY_RING_RADIUS_X: 800 → 600` is the plant: 1024's real " +
      "content box (`570×425`) crosses from 0.3033 to 0.3852, above " +
      "`SECTOR_LABEL_MIN_SCALE`. The test this proves is the shared-package " +
      "half of Decision 8 — the frontend's own draw loop is Canvas2D and " +
      "unreachable below `pnpm probe`, which is why this precondition is " +
      "what is mechanically guarded rather than the pixels themselves.",
    file: "packages/shared/src/topology-layout.ts",
    find: "export const TOPOLOGY_RING_RADIUS_X = 800;",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export const TOPOLOGY_RING_RADIUS_X = 600;",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/shared",
      "test",
      "topology-layout",
    ],
    expect: "draws no sector label at all below SECTOR_LABEL_MIN_SCALE",
  },
  {
    name: "a-topology-pan-with-no-way-back",
    proves:
      "`panBy` clamps, so a reader cannot drag the market off-canvas with no " +
      "way back except a page reload (Task 6.2.3) — built for an isolated " +
      "Storybook iframe with nothing to scroll past, where an unclamped pan " +
      "cost nothing, and found by shaping before this renderer reached `/`. " +
      "This plant reverts `panBy` to that pre-task shape: the raw, unbounded " +
      "`view.panX + deltaX` / `view.panY + deltaY` it was before " +
      "`clampPan` existed.",
    file: "apps/frontend/src/topology/fit.ts",
    find: "    ...clampPan(view, view.panX + deltaX, view.panY + deltaY),",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    panX: view.panX + deltaX,\n" +
      "    panY: view.panY + deltaY,",
    command: ["pnpm", "--filter", "@marketpulse/frontend", "test", "fit.test"],
    expect: "clamps a pan that would take the market off screen entirely",
  },
  {
    name: "a-second-affordance-on-a-topology-node",
    proves:
      "`no-second-affordance-on-a-topology-node` goes red on an " +
      "`Investigate` control appearing beside the topology's one anchor — " +
      "Story 6.4's acceptance criterion 6, which is an unwritable negative " +
      "as stated and is split into three bounded claims, of which this is " +
      "the only one that can see a control somebody ADDS later.\n\n" +
      "**The plant is the temptation rather than an absurdity.** Epic 7 is " +
      "the deterministic-investigations epic and Epic 10 makes it agentic, " +
      "and a graph node is the most natural place in this product to hang " +
      "*investigate this* off. Nothing else would catch it: `tsc` is happy, " +
      "`pnpm lint` has no opinion, and the component-level enumeration test " +
      "counts controls in `MarketTopology`'s own subtree — so a second " +
      "affordance written into the RENDERER, where the click that produces " +
      "a selection already lives, is invisible to it.\n\n" +
      "**The CORPUS was proved separately and is the load-bearing half**, " +
      "because a break edits the file the check was written around. This " +
      "entry plants in `components/MarketTopology/`; the corpus covers " +
      "`topology/` as well, and that half was proved by hand at Task 6.4.2 " +
      "with a `const INVESTIGATE_HOTSPOT_RADIUS = 10;` in " +
      "`renderer-canvas.ts` — reported at `renderer-canvas.ts:39`, one " +
      "failure, with the `/** … */` line above it correctly NOT reported, " +
      "because comments are stripped. The two trees are one surface by this " +
      "repository's own convention and a check over either alone is green " +
      "on the other.\n\n" +
      "**The second conjunct was proved too, and it is the one that stops a " +
      "vacuous pass.** Rewriting the plate's `<Link to={securityPath(…)}>` " +
      "to a `<span>` goes red on the positive anchor instead: a ban on a " +
      "SECOND affordance is worth nothing over a surface with none at all, " +
      "which is what this one was until this task.",
    file: "apps/frontend/src/components/MarketTopology/MarketTopology.tsx",
    find: 'const TOPOLOGY_READOUT_IDLE =\n  "Point at a security, or press Tab and the arrow keys.";',
    replace:
      'const TOPOLOGY_READOUT_IDLE =\n  "Point at a security, or press Tab and the arrow keys.";\n' +
      "\n" +
      "// pnpm break: reverted automatically\n" +
      'const TOPOLOGY_SELECTED_ACTION = "Investigate this security";',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-second-affordance-on-a-topology-node",
  },
  {
    name: "a-statistic-recomputed-over-the-correlation-weights",
    proves:
      "`nothing-under-the-topology-recomputes-a-correlation` goes red on a " +
      "second reader of `TopologyCorrelationEdge.weight` appearing under " +
      "`apps/frontend/src/topology/` — Story 6.6's acceptance criterion 5, " +
      "*edge strength is drawn from the stored weight and nothing else is " +
      "recomputed in the renderer*.\n\n" +
      "**The plant is this story's own temptation rather than an " +
      "absurdity.** Story 6.6's first Open Decision is *size a node by " +
      "what?*, settled as **refuse** — and the nearest thing to a quantity " +
      "this renderer already holds is the weights of a node's own edges. " +
      "The planted line is the first half of exactly that: collect the " +
      "measured magnitudes in the renderer, which is where a mean, a max or " +
      "a renormalisation against the batch's own extremes would then be " +
      "taken. Nothing else would catch it: `tsc` is happy with an " +
      "arithmetic mean of 1,860 coefficients, `pnpm lint` has no opinion " +
      "about one, and a test over today's fixtures is green either way, " +
      "because a recomputed statistic produces a number and a number drawn " +
      "in a stroke width looks exactly as deliberate as the right one.\n\n" +
      "**It plants in the renderer rather than in the reader, on purpose**, " +
      "because the corpus conjunct is the load-bearing half: the check is a " +
      "COUNT of files that can see the field, and a check written only " +
      "about `edge-strength.ts` would be green on the file a later story " +
      "writes. The other two conjuncts were proved by hand at Task 6.6.1 " +
      "and both went red on the clause they were written for: a " +
      "`batch.reduce((total, each) => total + Math.abs(each), 0)` inside " +
      "`correlationStrength` reported `edge-strength.ts:185 (\\`.reduce(\\`)` " +
      "from the arithmetic clause, and replacing `Math.abs(weight)` with a " +
      "constant reported the POSITIVE anchor instead — *nothing under this " +
      "tree reads the model's weight at all*, which is what this tree was " +
      "between 2026-11-06, when the field shipped, and 2026-11-09, when " +
      "this task first read it. A ban on recomputing a correlation is worth " +
      "nothing over a tree that draws none.\n\n" +
      "**The substitution KEEPS the found line and appends beside it**, " +
      "which is `CLAUDE.md`'s own rule after a hand-performed break deleted " +
      "its own `find` text and went red twice from neither the check nor " +
      "the plant. And the plant deliberately spells the absent branch `: 0` " +
      "rather than `?? 0`: a `?? 0` here trips " +
      "`no-imputed-zero-in-a-figure` as well, and two reds from two checks " +
      "read exactly like a thorough proof while establishing nothing about " +
      "either.",
    file: "apps/frontend/src/topology/renderer-canvas.ts",
    find: "  const correlation: DrawableEdge[] = [];",
    replace:
      "  const correlation: DrawableEdge[] = [];\n" +
      "\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const measuredWeights = graph.edges.map((edge) =>\n" +
      '    edge.kind === "return_correlation" ? Math.abs(edge.weight) : 0,\n' +
      "  );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "nothing-under-the-topology-recomputes-a-correlation",
  },
  {
    name: "the-strongest-n-keeps-the-weakest",
    proves:
      "`selectStrongestCorrelations` keeps the union of each node's " +
      "**strongest** N (Task 6.5.1, Story 6.5's acceptance criterion 8). " +
      "This plant reverses one subtraction in `compareForNode` — " +
      "`Math.abs(right.r) - Math.abs(left.r)` becomes " +
      "`Math.abs(left.r) - Math.abs(right.r)` — so every node keeps its " +
      "**weakest** five correlations and `PRODUCT_SPEC.md` §10's *retain " +
      "only the strongest N relationships per node* is inverted.\n\n" +
      "**The plant is a sign slip in a comparator, which is the defect this " +
      "repository has three separate invariants about** " +
      "(`one-comparator-for-the-order-of-a-move`, `…-of-a-percentile`, " +
      "`…-of-a-composite-score`) — and a FOURTH quantity that none of their " +
      "patterns can see, because they key on `percent|change|move`, " +
      "`.rank|ordinal|percentile` and `.score` while this comparator reads " +
      "`.r`. Which is also why the guard here is a test rather than a " +
      "grep.\n\n" +
      "**Nothing else can see it, and that was CONFIRMED rather than " +
      "assumed.** With the plant applied: `pnpm typecheck` green, " +
      "`pnpm lint` green, and `return-correlations.database.test.ts` " +
      "**24 of 24 green** — the rows " +
      "are well-formed, canonically ordered, individually correct and " +
      "refused by no constraint in `0018`; only the SET is wrong. There is " +
      "no pass-through wire check to confirm stays green because at this " +
      "task's stage **nothing reads these rows at all** (Task 6.5.2 builds " +
      "the first reader), which is the strongest form of `docs/GAPS.md`'s " +
      "*the wire cannot see a defect in the producer*.\n\n" +
      "`pnpm invariants` is the one check that DOES go red with the plant " +
      "applied, and it is worth saying why it proves nothing: it fails on " +
      "`every-break-can-still-land`, because this entry's own substitution " +
      "replaces the line its `find` names, so while the plant is standing " +
      "the registry cannot find it. That is the registry's self-check " +
      "reporting the break, not a guard catching the defect — read which " +
      "invariant failed, which is `CLAUDE.md`'s *red for the wrong reason " +
      "reads exactly like proof* in its mildest form. `pnpm break` restores " +
      "the tree, so the committed tree holds 81 of 81.\n\n" +
      "**A first draft of this entry planted the missing CUT instead — " +
      "`ordered.slice(0, n)` → `ordered` — and it was WITHDRAWN on its own " +
      "transcript.** That plant makes the parameter `n` unused, so " +
      "`pnpm lint` catches it at `return-correlation-selection.ts:108:3` " +
      "with `'n' is defined but never used`: the break would have gone red " +
      "for a reason that is not the defect, which is `CLAUDE.md`'s *red for " +
      "the wrong reason reads exactly like proof*. The arithmetic it was " +
      "written around is kept, because it is what the cut is worth: the " +
      "union of every node's WHOLE list is every candidate, so 122,760 " +
      "candidate pairs − 20,752 below significance = **102,008 retained** " +
      "against the **1,860** the cut produces at N = 5 — a 55× edge layer " +
      "on a canvas `PRODUCT_SPEC.md` §28 sizes for *several thousand " +
      "edges*.\n\n" +
      "**A second companion plant was proved by hand in the same sitting**, " +
      "because it is the other half of the mechanism and a break edits one " +
      "line: deleting the second `fileUnder(candidate.high, candidate)` — " +
      "a pair filed under one endpoint only, which is 'top N per node' " +
      "written by somebody who did not notice a pair has two ends. It went " +
      "red on **five of twelve** assertions — verbatim, the two that name " +
      "the mechanism were *recovers an ASYMMETRIC node's exact top 2 from " +
      "the stored union* (`expected [ 'BBB-DDD', 'CCC-DDD' ] to deeply " +
      "equal [ 'AAA-DDD', 'BBB-DDD' ]`, which is precisely the asymmetry " +
      "the union exists for) and *returns the same object references it was " +
      "given* (`expected { low: 'BBB', high: 'CCC', … } to be { low: " +
      "'AAA', high: 'DDD', … }`). So the two plants are caught by " +
      "different assertions rather than by one, and `recovers every node's " +
      "top N, for every N` named the node and the N it failed at — `CCC " +
      "at N = 1` — which is the clause-level reading " +
      "`CLAUDE.md` asks for rather than *the run was red*.",
    file: "apps/backend/src/return-correlation-selection.ts",
    find: "  const byStrength = Math.abs(right.r) - Math.abs(left.r);",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const byStrength = Math.abs(left.r) - Math.abs(right.r);",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/return-correlation-selection.test.ts",
    ],
    expect: "is the union of each node's own top 2, in canonical order",
  },
  {
    name: "a-landmark-forms-a-correlation-pair",
    proves:
      "`accumulateCorrelationInput` admits the **equities and nothing " +
      "else** (Task 6.5.4, Story 6.5's resolved Open Decision 4: *no " +
      "landmark node ever forms a correlation pair*). The plant widens the " +
      "population the gate reads — `for (const security of UNIVERSE) " +
      "EQUITY_SUBJECTS.add(security.symbol);` beside its own declaration — " +
      "so the eleven sector SPDRs, the four proxies and the hub feed their " +
      "return grids into the pair pass and `SPY` draws as a starburst " +
      "through ~500 edges, which is the picture §10's own constraint exists " +
      "to prevent.\n\n" +
      "**The plant is the temptation rather than an absurdity**, and it is " +
      "the shape a widening actually arrives in: the fifteen landmarks ARE " +
      "tracked securities, they have security pages, and the volume " +
      "baseline a few lines down is deliberately computed over all 516 — so " +
      "*the correlation pass should see the whole universe too* is a " +
      "one-line change somebody makes while fixing something else. It is a " +
      "WIDENING rather than a deletion for this registry's own reason: the " +
      "substitution keeps the line its `find` names, so the `find` survives " +
      "its own break and `every-break-can-still-land` stays green while " +
      "the plant is standing.\n\n" +
      "**Nothing else can see it, and that was CONFIRMED rather than " +
      "assumed.** With the plant applied: `pnpm typecheck` green, " +
      "`pnpm lint` green, and the backend's whole fast suite green except " +
      "this one file — **1 failed file of 71, 3 failed tests of 1,388**, " +
      "all three in `accumulateCorrelationInput`. " +
      "`return-correlations.database.test.ts` stays green too — **31 of 31**, " +
      "run against a real server with the plant standing — which is the " +
      "point of the extraction: its landmark assertion is a property of " +
      "`equityTickers()` and of `UNIVERSE`, and both are still true with " +
      "the gate widened — the rows a widened pass writes are well-formed, " +
      "canonically ordered and refused by no constraint in `0018`, and " +
      "`withCorrelationEdges` would draw every one of them, because it " +
      "deliberately does not filter on node kind (a second home for one " +
      "judgement). Before this task the first thing to notice would have " +
      "been a person looking at a drawn graph.\n\n" +
      "**Which assertion, rather than that the run was red** — verbatim: " +
      "*admits no landmark, whatever its own outcome says* " +
      "(`expected [ 'SPY', 'QQQ', 'DIA', 'IWM', …(2) ] to deeply equal []`, " +
      "the series map holding what it must never hold), *does not even " +
      "build a landmark's series* (`expected 1 to be +0`, the thunk that " +
      "proves the gate runs before the walk) and *partitions the equities " +
      "it admits by the price pass's own verdict* (`expected 4 to be 3`, " +
      "the pass row's own `trackedEquities` counting a security that formed " +
      "no pair).",
    file: "apps/backend/src/compute-baselines.ts",
    find: "const EQUITY_SUBJECTS = new Set<string>(equityTickers());",
    replace:
      "const EQUITY_SUBJECTS = new Set<string>(equityTickers());\n" +
      "// pnpm break: reverted automatically\n" +
      "for (const security of UNIVERSE) EQUITY_SUBJECTS.add(security.symbol);",
    command: [
      "pnpm",
      "--filter",
      "@marketpulse/backend",
      "test",
      "src/compute-baselines.test.ts",
    ],
    expect: "admits no landmark, whatever its own outcome says",
  },
  {
    name: "an-edge-read-in-the-topology-layout",
    proves:
      "`the-topology-layout-reads-no-edge` goes red on a within-cluster " +
      "spiral offset keyed on a member's own correlation weight — " +
      "ADR 0048's own rejected hybrid alternative, arriving as code rather " +
      "than staying a rejected paragraph (Task 6.6.3).\n\n" +
      "**The plant is the realistic next temptation, not an absurdity.** " +
      "The spiral offset this file already computes — `distance` and " +
      "`ordinal * TOPOLOGY_GOLDEN_ANGLE` — is exactly the geometry a " +
      "within-cluster weight-responsive displacement would modify: shrink " +
      "`distance` for a member with a strong retained correlation to its " +
      "neighbours, so strongly-correlated securities sit visibly closer " +
      "together inside their own sector wedge. ADR 0048's 2026-11-09 " +
      "amendment names this exact shape as the alternative it rejects, " +
      "with its own measured figure (the honest displacement available " +
      "inside the 16-unit footprint is ~1.8 units) — the plant is that " +
      "rejected alternative's first line, not a strawman.\n\n" +
      "**Nothing else would catch it.** `tsc` is happy with a `graph.edges` " +
      "read inside a function that already takes `graph` as a parameter; " +
      "`pnpm lint` has no opinion; every structural test over the layout " +
      "stays green, because a weight-keyed `distance` still places every " +
      "node once, still clears the footprint, still bounds correctly — " +
      "the same shape `no-random-in-the-shared-model`'s own docblock " +
      "found true of a jittered layout. The ONE test that would notice — " +
      "`apps/frontend/src/topology/graph-source.test.ts`'s layout-identity " +
      "case, asserting a correlation set and no correlation set give the " +
      "SAME layout — lives in `apps/frontend` and is never run by Epic " +
      "7's server-side reader, which calls `buildTopologyLayout` directly. " +
      "That gap is this break's own reason to exist: a corpus clause in " +
      "`packages/shared` itself, reachable from wherever the function is " +
      "called.",
    file: "packages/shared/src/topology-layout.ts",
    find: "    const offset = fromTwelve(ordinal * TOPOLOGY_GOLDEN_ANGLE, distance);",
    replace:
      "    // pnpm break: reverted automatically\n" +
      "    const strongestRetained = graph.edges\n" +
      '      .filter((edge) => edge.kind === "return_correlation")\n' +
      "      .filter(\n" +
      "        (edge) => edge.from === node.symbol || edge.to === node.symbol,\n" +
      "      )\n" +
      "      .reduce((max, edge) => Math.max(max, Math.abs(edge.weight)), 0);\n" +
      "    const correlationAdjustedDistance =\n" +
      "      distance * (1 - strongestRetained * 0.1);\n" +
      "    const offset = fromTwelve(\n" +
      "      ordinal * TOPOLOGY_GOLDEN_ANGLE,\n" +
      "      correlationAdjustedDistance,\n" +
      "    );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-topology-layout-reads-no-edge",
  },
  {
    name: "the-graph-level-mark-does-not-self-re-arm",
    proves:
      "The graph-level live-update mark's own loop — `markBurst()` " +
      "starts it, and `draw()` is supposed to call `invalidate()` again " +
      "every frame the mark is still live, stopping on its own the first " +
      "time `shape` reaches 0. Remove the re-arming call and the mark " +
      "PAINTS but never ANIMATES: `markBurst()`'s own `invalidate()` " +
      "schedules exactly one frame, that frame draws the mark at " +
      "whatever `shape` the clock gives it in that instant, and then " +
      "nothing schedules a next one — so the wash freezes at its first " +
      "painted alpha and stays there forever rather than fading. " +
      "Produced under the break: a browser spec sampling the canvas six " +
      "times across the decay window sees one distinct value rather than " +
      "several.",
    file: "apps/frontend/src/topology/renderer-canvas.ts",
    find:
      "        invalidate();\n" +
      "      } else {\n" +
      "        // The mark finished sometime before this frame drew",
    replace:
      "        // pnpm break: reverted automatically\n" +
      "      } else {\n" +
      "        // The mark finished sometime before this frame drew",
    // Vite serves this file from source, so no build is needed.
    command: [
      "pnpm",
      "e2e",
      "overview-market-topology-live-mark.spec.ts",
      "--anyway",
    ],
    expect: "distinct).toBeGreaterThan(2)",
  },
  {
    name: "the-topology-view-reads-an-arrival",
    proves:
      "`apps/frontend/src/topology/fit.ts` — the affine transform between " +
      "layout units and screen pixels — reads nothing about an arrival, " +
      "an observation or a bar's own instant (Task 6.7.4, AC 6). The " +
      'defect this plants is the one a future author chasing "make a ' +
      'freshly-arrived node pop on screen" would actually reach for: a ' +
      "recency read inside `worldToScreen` itself, which would move a " +
      "node's drawn POSITION on a live batch — breaking the server/" +
      "browser coordinate agreement Epic 7's `highlight_graph_nodes` " +
      "needs, since the server's own `buildTopologyLayout` call has no " +
      "live feed to read a recency from in the first place.",
    file: "apps/frontend/src/topology/fit.ts",
    find: "  const unit = view.scale * view.zoom;\n\n  return {\n    x: (x - view.centreX) * unit",
    replace:
      "  const unit = view.scale * view.zoom;\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const recencyNudge = node?.lastBar?.startsAt ?? 0;\n\n" +
      "  return {\n    x: (x - view.centreX) * unit",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-topology-view-reads-no-arrival",
  },
  {
    name: "the-topology-layout-is-built-from-a-filtered-universe",
    proves:
      "`the-topology-layout-is-built-from-the-whole-universe`'s second and " +
      "third clauses go red on the defect Story 6.8's own Open Decision 2 " +
      "names: narrow the universe in `graph-source.ts`, so a filtered " +
      "sector is laid out fresh and re-arranges itself to fill the frame " +
      "(Task 6.8.1).\n\n" +
      "**The plant is the next author's own temptation rather than an " +
      "absurdity.** A sector of 21 equities drawn at the full market's " +
      "scale is a small cluster in a big frame, and the obvious repair " +
      'to "it looks tiny" is to lay out what is drawn instead of what is ' +
      "tracked \u2014 one line, in the one file that already holds both the " +
      "array and the builder.\n\n" +
      "**Nothing else would catch it, and it LOOKS better.** `tsc` is " +
      "happy: the filtered array is a `readonly Security[]` like any " +
      "other. Every structural test over the layout stays green, because a " +
      "layout over 36 nodes still places each one once, still clears the " +
      "footprint and still bounds correctly. What breaks is a reader's pan " +
      "and zoom (every press becomes a jump), the single-picture-under-" +
      "absence property (CI's filtered graph and production's would differ " +
      "in SHAPE rather than only in ink), and the server/browser " +
      "coordinate agreement Epic 7's `highlight_graph_nodes` needs \u2014 " +
      "none of which any assertion in this repository reads.\n\n" +
      "**The substitution APPENDS and keeps the found line**, which is " +
      "`CLAUDE.md`'s own rule added 2026-10-16: a break whose replacement " +
      "deletes its own `find` goes red twice, from neither the check being " +
      "proved nor the defect planted.",
    file: "apps/frontend/src/topology/graph-source.ts",
    find: "  const universe = buildTopologyGraph(securities);",
    replace:
      "  const universe = buildTopologyGraph(securities);\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const drawnUniverse = buildTopologyGraph(\n" +
      "    securities.filter((security) => security.sector !== null),\n" +
      "  );\n" +
      "  void drawnUniverse;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-topology-layout-is-built-from-the-whole-universe",
  },
  {
    name: "a-second-topology-layout-call-site",
    proves:
      "`the-topology-layout-is-built-from-the-whole-universe`'s FIRST " +
      "clause \u2014 the call-site count \u2014 goes red on the same defect " +
      "arriving at the other end: a fresh `buildTopologyLayout` inside the " +
      "renderer's own `setFilter`, over the narrowed graph it has just " +
      "computed (Task 6.8.1).\n\n" +
      "**A second break for a second clause, because they catch different " +
      "authors.** The entry above is somebody editing the module that owns " +
      "the layout; this is somebody editing the module that owns the " +
      "filter, who has a narrowed graph in hand and a frame that does not " +
      "re-fit to it. The positive clause " +
      "(`buildTopologyGraph(securities)` by bare name) cannot see this one " +
      "at all \u2014 `graph-source.ts` is untouched by it \u2014 which is why " +
      "the check counts call sites across the whole module as well as " +
      "reading the one file.",
    file: "apps/frontend/src/topology/renderer-canvas.ts",
    // **Repointed 2026-11-11 by Task 6.8.2**, which moved the narrowing out of
    // `setFilter` into `renarrow` — the one path a criterion change and a live
    // band update now share. `every-break-can-still-land` caught the rot in
    // the same run that introduced it, which is the whole of what that check
    // is for.
    find: "    walkGraph = narrowing.graph;",
    replace:
      "    walkGraph = narrowing.graph;\n" +
      "    // pnpm break: reverted automatically\n" +
      "    void buildTopologyLayout(walkGraph);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-topology-layout-is-built-from-the-whole-universe",
  },
  {
    name: "the-topology-walk-reads-a-band",
    proves:
      "`apps/frontend/src/topology/walk.ts` — the tree walk — reads " +
      "nothing a feed moves (Task 6.8.2, AC 3). The defect this plants is " +
      'the one a future author chasing "walk the unusual securities first" ' +
      "would actually reach for: a band-keyed sort of a cluster's own " +
      "members, inside `groupOf`, which is the function `ArrowLeft` and " +
      "`ArrowRight` step through.\n\n" +
      "**It is the next author's own temptation rather than an absurdity.** " +
      "Task 6.8.2 put a band criterion in the address and a treatment map in " +
      "the renderer, so the material is now in hand; and once a reader has " +
      "narrowed to `extreme`, ordering what is left by score reads like a " +
      "courtesy. `ArrowRight` through the ten most unusual first is a " +
      "perfectly sensible-sounding feature request.\n\n" +
      "**Nothing else would catch it.** `tsc` is happy. Every assertion in " +
      "`walk.test.ts` passes a graph and a layout and asserts over the " +
      "graph's own `members`, so a sort keyed on a map that file never " +
      "builds is invisible to all 24 of them. What breaks is a reader's " +
      "POSITION: the map is replaced 6.8–16.1 times a minute on a live " +
      "page, so two presses of `ArrowRight` a second apart step through two " +
      "different orders and land somewhere nobody chose — Story 6.4's " +
      "Gate 1 decision, and the reason this walk is keyed on a ticker rather " +
      "than on an index in the first place.\n\n" +
      "**The substitution APPENDS and keeps the found line**, which is " +
      "`CLAUDE.md`'s own rule added 2026-10-16: a break whose replacement " +
      "deletes its own `find` goes red twice, from neither the check being " +
      "proved nor the defect planted.\n\n" +
      "**The planted map is declared inline so the defect COMPILES AND " +
      "RUNS**, which is what lets the *passes wrongly* half of this " +
      "repository's own procedure be demonstrated rather than asserted: " +
      "with the plant applied, `pnpm --filter @marketpulse/frontend test " +
      "walk.test` is green on all 24 tests. A plant referencing an " +
      "undeclared `treatments` would have gone red at `ReferenceError`, " +
      "which reads like proof and is not.",
    file: "apps/frontend/src/topology/walk.ts",
    find:
      "  const cluster = graph.clusters.find(\n" +
      "    (candidate) => candidate.id === node.cluster,\n" +
      "  );\n" +
      "  return { members: cluster?.members ?? [], wraps: false };",
    replace:
      "  const cluster = graph.clusters.find(\n" +
      "    (candidate) => candidate.id === node.cluster,\n" +
      "  );\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const bands = new Map<Ticker, string>();\n" +
      "  const unusualFirst = [...(cluster?.members ?? [])].sort(\n" +
      "    (left, right) =>\n" +
      '      (bands.get(right) === "extreme" ? 1 : 0) -\n' +
      '      (bands.get(left) === "extreme" ? 1 : 0),\n' +
      "  );\n" +
      "  void unusualFirst;\n" +
      "  return { members: cluster?.members ?? [], wraps: false };",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-topology-walk-reads-no-band",
  },

  {
    name: "the-topology-walk-sorted-by-highlight",
    proves:
      "`apps/frontend/src/topology/walk.ts` reads no HIGHLIGHT either (Task " +
      "7.4.3, Story 7.4's AC 8) — a sibling of the entry above rather than " +
      "the same plant, because the two defects are reached by different " +
      "authors for different reasons. That one is somebody ordering a " +
      "cluster by live score; this is somebody walking an investigation's " +
      "own peers first, which is the obvious courtesy the moment a " +
      "highlight exists on this canvas at all.\n\n" +
      "**The plant is inside `step`** — the function `ArrowLeft` and " +
      "`ArrowRight` go through — rather than inside `groupOf`, so the two " +
      "breaks do not share an anchor and neither can quietly land the " +
      "other's defect.\n\n" +
      "**It is the next author's own temptation.** Task 7.4.2 put a drawn " +
      "set in the renderer and Task 7.4.3 put a command in the host, so the " +
      "material is in hand; and once ~70 nodes are drawn loudly and the rest " +
      "are dimmed, stepping through the loud ones first reads like help. " +
      "What it would actually do is move a keyboard reader's position " +
      "because a DIFFERENT PAGE finished a step — and a highlight is " +
      "withdrawn by a dead channel with no gesture at all, so the reader's " +
      "group would re-order under stationary hands with nothing on this " +
      "screen that could have warned them.\n\n" +
      "**Nothing else would catch it, and that was produced rather than " +
      "argued.** With this plant applied by hand, `tsc -b` is clean and " +
      "`pnpm --filter @marketpulse/frontend test walk.test` is green on all " +
      "24 tests — every one of them passes a graph and a layout and asserts " +
      "over the graph's own `members`, so a sort keyed on a set that file " +
      "never builds is invisible to the lot. Story 7.4's AC 4 is the rule " +
      "it breaks: a highlight changes HOW an equity is drawn and nothing " +
      "about which equities are drawn, hit-testable or walkable.\n\n" +
      "**The substitution APPENDS and keeps the found line**, per " +
      "`CLAUDE.md`'s 2026-10-16 rule, and the planted set is declared inline " +
      "so the defect COMPILES AND RUNS rather than going red at a " +
      "`ReferenceError`, which would read like proof and be none.",
    file: "apps/frontend/src/topology/walk.ts",
    find:
      "  const at = group.members.indexOf(from);\n" +
      "  if (at < 0) return null;",
    replace:
      "  const at = group.members.indexOf(from);\n" +
      "  if (at < 0) return null;\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const highlighted = new Set<string>();\n" +
      "  const peersFirst = [...group.members].sort(\n" +
      "    (left, right) =>\n" +
      "      (highlighted.has(right) ? 1 : 0) - (highlighted.has(left) ? 1 : 0),\n" +
      "  );\n" +
      "  void peersFirst;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-topology-walk-reads-no-highlight",
  },

  {
    name: "a-second-reader-for-the-investigation-stream",
    proves:
      "A second place in the frontend that opens the investigation SSE " +
      "stream is a connection nothing above it holds state for, and a " +
      "second place that knows the events route's own query suffix is a " +
      "second place that can be pointed at the wrong one — " +
      "`one-home-for-the-socket`'s own reasoning, for this product's " +
      "second transport. The plant is the plausible one: the hook that " +
      "consumes the stream reaching for a raw reader of its own instead " +
      "of going through `streamInvestigationEvents`.",
    file: "apps/frontend/src/investigations/use-investigation.ts",
    find: "export function useInvestigation(symbol: string): UseInvestigationResult {",
    replace:
      "// pnpm break: reverted automatically\n" +
      "const peekAtBody = (body: ReadableStream<Uint8Array>) =>\n" +
      "  body.getReader();\n" +
      "void peekAtBody;\n" +
      "\n" +
      "export function useInvestigation(symbol: string): UseInvestigationResult {",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-investigation-stream",
  },

  {
    name: "a-hand-assembled-investigation-event",
    proves:
      "This route declares no response schema for its SSE 200 — " +
      "`reply.hijack()` (Task 7.1.3) takes it out of Fastify's pipeline " +
      "entirely, so `fast-json-stringify` never sees it either — and " +
      "`toWireInvestigationEvent` is what stands in that backstop's place. " +
      "The plant is the realistic one: a second, hand-assembled frame " +
      "beside the real one, the shape a future author reaches for to add " +
      "a slimmer debug line without routing it through the serialiser.",
    file: "apps/backend/src/routes/investigations.ts",
    find: "            raw.write(`data: ${JSON.stringify(payload)}\\n\\n`);",
    replace:
      "            raw.write(`data: ${JSON.stringify(payload)}\\n\\n`);\n" +
      "            // pnpm break: reverted automatically\n" +
      "            raw.write(\n" +
      "              `data: ${JSON.stringify({ seq: event.seq, type: event.type })}\\n\\n`,\n" +
      "            );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "an-investigation-event-is-minted-by-its-serialiser",
  },

  {
    name: "a-tool-reads-the-process-clock",
    proves:
      "A tool that reads `Date.now()` instead of its own `ToolContext.asOf` " +
      "answers with TODAY's clock for a session Epic 13 is replaying in " +
      "the past — `analytical-tool.ts`'s own docblock states the rule " +
      "and this check is what makes it structural. The plant is the " +
      "realistic one: a staleness figure computed inline, the kind of " +
      "thing a tool author reaches for without routing it through the " +
      "context it was already handed.",
    file: "apps/backend/src/tool-security-snapshot.ts",
    find: "    run({ symbol }): Promise<ToolOutcome<SecuritySnapshot>> {",
    replace:
      "    run({ symbol }): Promise<ToolOutcome<SecuritySnapshot>> {\n" +
      "      // pnpm break: reverted automatically\n" +
      "      const staleAfter = Date.now() + 5 * 60 * 1000;\n" +
      "      void staleAfter;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-tool-reads-no-clock",
  },

  {
    name: "a-tool-takes-a-prior-steps-outcome",
    proves:
      "Story 7.2's AC4 independence is a property of the tool contract's " +
      "own `run` SIGNATURE, not of the order the orchestrator dispatches " +
      "in — all three of that story's technical shaping passes kept " +
      "sequential execution on exactly that ground. The plant is the one a " +
      "tool author actually writes: an optional `previousOutcomes` " +
      "parameter, added so a later tool can 'reuse' a figure an earlier " +
      "one already measured, which is also how the " +
      "LLM-never-calculates boundary gets crossed — the second tool then " +
      "derives rather than measures. Staged BESIDE the real contract " +
      "rather than edited into it, which is both how a widening like this " +
      "actually lands (add the new shape, migrate the call sites, delete " +
      "the old) and what keeps this entry's own `find` text alive through " +
      "its own break — a substitution that deletes its anchor goes red " +
      "twice, from neither the check nor the plant.",
    file: "apps/backend/src/analytical-tool.ts",
    find: "export interface RunnableTool {",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export interface ChainedRunnableTool {\n" +
      "  readonly name: ToolName;\n" +
      "  readonly description: string;\n" +
      "  readonly run: (\n" +
      "    subjectSymbols: readonly Ticker[],\n" +
      "    context: ToolContext,\n" +
      "    previousOutcomes: readonly ToolOutcome<unknown>[],\n" +
      "  ) => Promise<ToolOutcome<Readonly<Record<string, JsonValue>>>>;\n" +
      "}\n" +
      "\n" +
      "export interface RunnableTool {",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-tool-takes-no-channel-to-another-step",
  },
  // ## Task 7.2.4's, on the third `ToolOutcome` kind and the decoder that
  // ## silently drops one it does not know
  {
    name: "a-fourth-tool-outcome-kind-the-decoder-ignores",
    proves:
      "`the-tool-outcome-decoder-branches-on-every-kind` goes red when the " +
      "shared `ToolOutcome` union grows an arm the frontend's " +
      "`readToolOutcome` whitelist does not handle.\n\n" +
      "**The plant is the defect this task's own decision would have " +
      "shipped.** `investigation-event.ts` duplicates the wire shape by " +
      "deliberate decision (it describes JSON, not the domain), so `tsc -b` " +
      "cannot see the drift — and the drift is silent in the worst " +
      "direction: `readToolOutcome` answers `undefined` for a kind it does " +
      "not know, `readInvestigationEvent` reports the WHOLE " +
      "`TOOL_CALL_COMPLETED` event as `unreadable`, and " +
      "`use-investigation.ts` drops an unreadable frame without a word. The " +
      "step still completes on screen; its outcome is simply gone. Had this " +
      "check not landed with the `inapplicable` arm, that is exactly what " +
      "would have happened to the first inapplicable outcome this product " +
      "ever produced, with every test green.\n\n" +
      "**Nothing else sees it.** `pnpm test` passes: no frontend test " +
      "furnishes a kind the decoder does not know, because the fixtures are " +
      "written from the decoder. `pnpm e2e` passes: CI's store has zero " +
      "bars, and in any case the checklist draws a step's status rather " +
      "than its outcome (Task 7.1.4's own decision). And a reader sees a " +
      "completed row either way.\n\n" +
      "**The plant APPENDS a member and keeps the found line**, so the " +
      "registry's own `find` survives its own break (2026-10-16): a " +
      "substitution that deleted the declaration would go red twice, once " +
      "from `every-break-can-still-land` about the break rather than from " +
      "the check under test.",
    file: "packages/shared/src/investigation.ts",
    find: "export type ToolOutcome<T> =",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export type ToolOutcome<T> =\n" +
      '  | { readonly kind: "deferred"; readonly until: string }',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-tool-outcome-decoder-branches-on-every-kind",
  },
  // ## Task 7.2.7's, on the one number that crosses the wire by hand
  {
    name: "a-seventh-tool-the-checklist-never-paints",
    proves:
      "`the-checklist-seeds-one-row-per-tool` goes red when a tool is added " +
      "to the pipeline without moving the client's own seeded row count.\n\n" +
      "**The plant is the defect the NEXT story writes, not this one.** " +
      "Story 7.3 adds findings and Story 7.4 a topology step; the first " +
      "author to add ONE MORE entry to `investigationTools` has no reason " +
      "to think about a constant in a frontend module on the other side of " +
      "the wire, and nothing downstream complains: the backend emits seven " +
      "steps' events, the reducer APPENDS the row it has no seed for " +
      "(`updateStep`'s own `-1` branch), and the checklist simply grows a " +
      "row mid-run — which is precisely the 1-then-grows sequence this task " +
      "existed to remove, and it moves everything beneath it inside a panel " +
      "measured against a 390px tab-stop budget.\n\n" +
      "**Nothing else sees it.** `pnpm test` passes: no unit test knows how " +
      "many tools the pipeline holds, because `investigationTools` lives in " +
      "`index.ts`, which no runner instruments. `pnpm e2e` passes too — it " +
      "asserts the rows that DO appear, and a row that appears late still " +
      "appears.\n\n" +
      "**The NAME is historical and the entry needs no re-pointing when a " +
      "tool is added** (established 2026-12-23 by Task 8.6.1, whose own task " +
      "file predicted the opposite). The plant APPENDS relative to whatever " +
      "the array holds, so with seven real tools it makes eight against a " +
      "seeded seven — still red, for the same reason. The name is left " +
      "alone, because a break name is an address that " +
      "`every-break-can-still-land` and three documents resolve through.\n\n" +
      "**The plant APPENDS a tool and keeps the found line** (2026-10-16's " +
      "rule), so the registry's own `find` survives its own break. It " +
      "duplicates the volume tool deliberately: a second `createVolumeRatioTool()` " +
      "compiles, needs no new import, and is an eighth `toRunnableTool(` " +
      "inside the array — the clause a re-implementer cannot avoid writing.",
    file: "apps/backend/src/index.ts",
    find: "const investigationTools = [",
    replace:
      "// pnpm break: reverted automatically\n" +
      "const investigationTools = [\n" +
      "  toRunnableTool(\n" +
      "    createVolumeRatioTool(),\n" +
      "    (subjectSymbols) => ({ symbol: theSubjectSymbol(subjectSymbols) }),\n" +
      "    toWireVolumeRatio,\n" +
      "  ),",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-checklist-seeds-one-row-per-tool",
  },
  {
    name: "the-spec-undercounts-the-pipeline",
    proves:
      "`the-spec-lists-every-shipped-tool` goes red when §17's own stated " +
      "count of shipped tools disagrees with the pipeline's real length.\n\n" +
      "**The plant edits the SPEC rather than the registry, and that is the " +
      "deliberate half.** The registry-side defect — an eighth tool added " +
      "with nothing in the spec moved — is the one the next author writes, " +
      "and `a-seventh-tool-the-checklist-never-paints` already plants it; " +
      "run with this check in place it goes red on BOTH checks at once, " +
      "which is proof of two things and a clean read of neither. Editing " +
      "the count instead isolates this clause, and it is itself a real " +
      "defect somebody writes: §17's own first paragraph still says *Epic 7 " +
      "built six tools* three screens above, left standing as a dated " +
      "record, and a reader reconciling the two by hand would reach for " +
      "exactly this edit.\n\n" +
      "**Nothing else sees it.** `pnpm links` reads the links and not the " +
      "prose; `pnpm test` instruments no Markdown at all; and the spec's " +
      "own two `text` blocks have never listed this tool, so a reader who " +
      "checks the list against the count finds them agreeing on a number " +
      "that is wrong.\n\n" +
      "**The substitution keeps the found text** (2026-10-16's rule) — it " +
      "rewrites the digit inside the sentence this check greps for, so the " +
      "`find` string still matches the file after the break lands and " +
      "`every-break-can-still-land` keeps holding.",
    file: "planning/PRODUCT_SPEC.md",
    find: "the pipeline runs 7 tools",
    replace: "the pipeline runs 6 tools",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-spec-lists-every-shipped-tool",
  },
  // ## Task 7.3.1's two: the finding's brand, and the event type a decoder
  // ## never learnt
  {
    name: "a-third-mint-site-for-a-finding",
    proves:
      "`two-mint-sites-for-a-finding` goes red on a third route into one of " +
      "`Finding`'s branded types — a cast, which is the only route the " +
      "compiler leaves open once the brand's symbol is not exported.\n\n" +
      "**The plant is the file the NEXT author writes.** Story 7.4 adds a " +
      "topology step and Epic 10 lets a model choose tools; the first author " +
      "to add an eighth tool has a typed `Output` and a claim to make, and " +
      "the shortest way to a `Finding` is to assemble the record and assert " +
      "it. Nothing downstream complains: it compiles, the wire carries a " +
      "well-formed finding, the decoder reads it, and the row draws the " +
      "claim. What is lost is the one guarantee the type exists for — AC 2's " +
      "non-empty evidence tuple — because a cast checks none of the fields " +
      "beside it, so `evidence: []` reaches a surface that reads `.length` " +
      "off it and draws *no evidence gathered* for a step that gathered " +
      "nothing because there was nothing to gather.\n\n" +
      "**Nothing else sees it.** `pnpm test` passes: every test that builds " +
      "a finding goes through the mint, because the mint is the only thing " +
      "exported. `tsc -b` passes by construction — an `as unknown as` is a " +
      "legal assertion. And `pnpm e2e` passes: CI's store has zero bars, so " +
      "every step refuses and no evidenced finding is drawn there at all.\n\n" +
      "**The naive draft that passed WRONGLY, with its transcript** " +
      "(2026-11-23). The obvious draft counts declarations of " +
      "`createEvidencedFinding` and `createUnevidencedFinding` and asserts " +
      "there is one of each, in the home — the shape " +
      "`one-classifier-for-the-direction-of-a-move`'s clause one takes. Run " +
      "against this very plant it reported `NAIVE DRAFT GREEN — both mints " +
      "are declared once, in packages/shared/src/finding.ts.` and exit 0, " +
      "with a third mint site on disk. Nothing in that draft is about " +
      "minting; it is about two identifiers, and the defect is precisely an " +
      "author who never reaches for either. The shipped check keys on the " +
      "**assertion** instead, and went red on the same plant naming the " +
      "file and the line.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break: a substitution that replaced the declaration would go red " +
      "twice, once from `every-break-can-still-land` about the break rather " +
      "than from the check under test.",
    file: "apps/backend/src/tool-security-snapshot.ts",
    find: 'const brand = Symbol("security-snapshot");',
    replace:
      'const brand = Symbol("security-snapshot");\n' +
      "// pnpm break: reverted automatically\n" +
      "export const plantedFinding = (): Finding =>\n" +
      '  ({ evidenced: true, claim: "planted", evidence: [] }) as unknown as Finding;',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "two-mint-sites-for-a-finding",
  },
  {
    name: "an-event-type-the-decoder-never-learnt",
    proves:
      "`every-serialised-event-type-has-a-decoder-case` goes red when the " +
      "backend's serialiser gains a case the frontend's " +
      "`readInvestigationEvent` whitelist does not handle.\n\n" +
      "**This is the defect that was ALREADY ON `main` when the check was " +
      "written, which is how it found its own first one.** " +
      "`INVESTIGATION_FAILED` had a serialiser case from Task 7.2.1 " +
      "(2026-11-18) and no decoder case until Task 7.3.1 (2026-11-23), so a " +
      "thrown tool decoded as `unsupported`, `use-investigation.ts` dropped " +
      "it, the stream then ended with no terminal event the reducer had " +
      "seen, and `withConnectionLost` drew the **dropped-connection** " +
      "sentence over a run that had actually failed. Verified by removing " +
      "the new decoder case and re-running: `1 serialised event type(s) " +
      "have no case in readInvestigationEvent: INVESTIGATION_FAILED`.\n\n" +
      "**It is a SIBLING of `the-tool-outcome-decoder-branches-on-every-" +
      "kind`, not a widening**, and the plant is why: an unhandled outcome " +
      "KIND makes a whole `TOOL_CALL_COMPLETED` event `unreadable`, while " +
      "an unhandled event TYPE is `unsupported` — the arm deliberately " +
      "written for *a frame from a type this bundle predates*, which is a " +
      "legitimate state a tab left open across a deploy is really in. So " +
      "the drop is not merely quiet, **it looks correct**.\n\n" +
      "**Nothing else sees it.** `pnpm test` passes: no frontend test " +
      "furnishes an event type the decoder does not know, because the " +
      "fixtures are written from the decoder. `tsc -b` cannot see it either " +
      "— `investigation-event.ts` describes the wire by deliberate decision " +
      "(a `startedAt` is a `string` there, not a `Date`), so the two shapes " +
      "are two types with nothing joining them.\n\n" +
      "**The plant is anchored on the SERIALISER rather than on " +
      "`INVESTIGATION_EVENT_TYPES`**, which is the check's own decision: " +
      "that vocabulary legitimately holds payload-free names a decoder " +
      "correctly has no case for (`EVIDENCE_ADDED`, `WORKSPACE_COMMAND`), " +
      "so a check over the list would be red on a correct tree for ever. " +
      "The plant therefore gives one of those names a serialiser case — " +
      "which is exactly what the story that ships it will do — and keeps " +
      "the found line (2026-10-16's rule).",
    file: "packages/shared/src/investigation.ts",
    find: '    case "STEP_COMPLETED":\n      return toWire(stepCompletedFields, event);',
    replace:
      '    case "STEP_COMPLETED":\n' +
      "      return toWire(stepCompletedFields, event);\n" +
      "    // pnpm break: reverted automatically\n" +
      '    case "EVIDENCE_ADDED":\n' +
      "      return toWire(stepCompletedFields, event);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "every-serialised-event-type-has-a-decoder-case",
  },
  // ## Task 7.3.2's two: the confidence mark shares nothing with the band
  // ## chip, and spends no fill or colour
  {
    name: "confidence-mark-composes-the-band-chip",
    proves:
      "`confidence-and-band-never-share-a-component` goes red when " +
      "`ConfidenceMark.module.css` composes a class from `Badge` or " +
      "`AnomalyBadge`'s own stylesheet.\n\n" +
      "**The plant is the file the NEXT author writes.** Epic 8 puts an " +
      "evidence panel beside this checklist, and the shortest way to give " +
      "the confidence mark a rounded container to sit in is to reuse the " +
      "badge's own `.badge` class rather than draw a new one — one " +
      "`composes:` line, syntactically ordinary, and nothing downstream " +
      "complains: it builds, it lints (`composes:` is a legal CSS Modules " +
      "idiom this product uses throughout), and the mark now has a fill " +
      "and a border box it was built specifically not to have.\n\n" +
      "**Nothing else sees it.** No test in this component's own suite " +
      "renders a stylesheet — jsdom applies none — so a shared `composes:` " +
      "target is invisible to `pnpm test`; it is readable only as text, " +
      "which is what this check is.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** (2026-10-" +
      "16's rule): a second `composes:` is not how this component would " +
      "really end up with one, but the registry's own `find` survives " +
      "its own break either way, and the check's clause is a crossing " +
      "reference, not a count of them.",
    file: "apps/frontend/src/components/ConfidenceMark/ConfidenceMark.module.css",
    find: "  color: var(--ink-secondary);\n}",
    replace:
      "  color: var(--ink-secondary);\n" +
      "  /* pnpm break: reverted automatically */\n" +
      '  composes: badge from "../Badge/Badge.module.css";\n' +
      "}",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "confidence-and-band-never-share-a-component",
  },
  {
    name: "the-confidence-mark-grows-a-fill",
    proves:
      "`the-confidence-mark-spends-no-fill-and-no-colour` goes red when " +
      "`ConfidenceMark.module.css` grows a `background` — the mark's own " +
      "header names this exact defect: *a figure tinted to match the chip " +
      "beside it is the risk-meter reading the band's own rule exists to " +
      "refuse*.\n\n" +
      "**The plant is the file the NEXT author writes.** `61 / 100` beside " +
      "an `ELEVATED` chip already tempted one author to tint the score to " +
      "match it (`amber-appears-once-in-the-rail`'s own finding); the same " +
      "pull applies here the day the mark looks unfinished beside a filled " +
      "lozenge, and `background: var(--surface-raised);` is one line that " +
      "reads as polish rather than as the chip's own fill moved one " +
      "component over.\n\n" +
      "**Nothing else sees it.** No stylesheet is applied in the test " +
      "environment (`getTokens()` throws there by design), so a background " +
      "on this component is invisible to every unit, component and " +
      "integration test — a browser or the workshop is the only level that " +
      "could see it, which is why it needs to be a check over the text.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** (2026-10-" +
      "16's rule), so the registry's own `find` survives its own break.",
    file: "apps/frontend/src/components/ConfidenceMark/ConfidenceMark.module.css",
    find: "  color: var(--ink-secondary);\n}",
    replace:
      "  color: var(--ink-secondary);\n" +
      "  /* pnpm break: reverted automatically */\n" +
      "  background: var(--surface-raised);\n" +
      "}",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-confidence-mark-spends-no-fill-and-no-colour",
  },
  // ## Task 7.4.1's three. TWO for the layout check, because its two clauses
  // ## catch different authors — `the-topology-layout-is-built-from-the-whole-
  // ## universe`'s own precedent, for the same reason: a multi-clause guard
  // ## proved by one plant is a guard with an unproven clause, and
  // ## `CLAUDE.md`'s own 2026-10-16 rule is to check WHICH clause failed.
  {
    name: "a-layout-constant-respelled-on-the-server",
    proves:
      "`the-server-places-a-node-only-through-the-shared-layout` goes red " +
      "when a backend file spells a topology layout constant for itself.\n\n" +
      "**The plant is the defect Story 7.4's own AC 2 invites.** That " +
      'criterion says the highlight *"respects `TOPOLOGY_NODE_FOOTPRINT` ' +
      'when deciding how close is close"*, and the obvious server-side ' +
      "reading of it is a proximity test in the permission stage — where " +
      "the layout is already in hand. A next author with no import to " +
      "reach for writes the figure down, which is a SECOND home for a " +
      "constant `packages/shared/src/topology-layout.ts` owns, and the two " +
      "then drift at the next ring re-derivation.\n\n" +
      "**Nothing else sees it.** `tsc -b` is happy: 16 is a number. No " +
      "test can see it either — the only assertion a unit test can make " +
      "about a position is one it computed from the same wrong constant, " +
      "and `pnpm e2e` draws from the BROWSER's own layout, so a " +
      "server-side disagreement lands the highlight beside the right node " +
      "with every photograph looking plausible. That silence is the whole " +
      "reason ADR 0051 keeps coordinates off the wire.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** (2026-10-" +
      "16's rule), so the registry's own `find` survives its own break.",
    file: "apps/backend/src/workspace-command-permission.ts",
    find: "  const placed = new Set<string>(",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const TOPOLOGY_NODE_FOOTPRINT = 16;\n" +
      "  void TOPOLOGY_NODE_FOOTPRINT;\n" +
      "  const placed = new Set<string>(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-server-places-a-node-only-through-the-shared-layout",
  },
  {
    name: "a-coordinate-computed-on-the-server",
    proves:
      "The SECOND clause of " +
      "`the-server-places-a-node-only-through-the-shared-layout` — the " +
      "trigonometry one — goes red on a hand-rolled position, which names " +
      "no constant at all and would therefore pass the first clause.\n\n" +
      "**Why this is a separate break rather than a second line in the one " +
      "above.** The two defects come from different authors. The first is " +
      "somebody who knows the shared constant exists and cannot import it; " +
      "this one is somebody re-deriving a bearing from scratch, which " +
      "imports nothing and spells nothing — `topology-layout.ts`'s own " +
      "`fromTwelve` is eleven characters of arithmetic and is exactly what " +
      "gets re-typed. A single plant would have left this clause " +
      "unproven, which is a clause that has never failed.\n\n" +
      "**Nothing else sees it**, for the reason the entry above gives: a " +
      "server-side coordinate is checkable only against another " +
      "server-side coordinate.",
    file: "apps/backend/src/workspace-command-permission.ts",
    find: "  for (const symbol of command.symbols) {",
    replace:
      "  // pnpm break: reverted automatically\n" +
      "  const bearing = Math.atan2(1, 1);\n" +
      "  void bearing;\n" +
      "  for (const symbol of command.symbols) {",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-server-places-a-node-only-through-the-shared-layout",
  },
  {
    name: "a-producer-that-mints-its-own-permission",
    proves:
      "`a-permitted-command-is-minted-only-by-the-permission-stage` goes red " +
      "on a `WorkspaceCommand` producer that builds its own " +
      '`{ kind: "permitted" }` outcome instead of returning ' +
      "`permitWorkspaceCommand(...)` — invariant 2's second stage skipped.\n\n" +
      "**The plant is the defect Epic 10's author writes, and it is the one " +
      "this check was added for because the argument against needing a check " +
      "at all was FALSE.** `workspace-command-pipeline.ts`' first draft " +
      'claimed a producer skipping the permission stage "would have to ' +
      "construct that union member by hand, and `tsc -b` is what makes it " +
      'visible". It does not: `WorkspaceCommandOutcome` is a plain ' +
      "structural union with **no brand** — correctly, since a command has no " +
      "explanation to protect (ADR 0051 Decision 1) — so " +
      '`{ kind: "permitted", command }` compiles anywhere. Proved rather ' +
      "than argued on review: the same plant was written as a whole second " +
      "producer module and `pnpm typecheck` was **completely clean** on it, " +
      "while this check named the file. Story 7.4's AC 6 promises " +
      "`pnpm invariants` confirms no call site bypasses the pipeline, so the " +
      "claim is now checked rather than owned as a gap.\n\n" +
      "**Nothing else sees it.** `tsc -b` is clean, as above. `pnpm test` " +
      "passes: a hand-minted permitted outcome is INDISTINGUISHABLE from a " +
      "permission-checked one on the wire — that is the whole point of the " +
      "`permitted` arm carrying the command — so every *the event carries the " +
      "command* assertion stays green, which is `CLAUDE.md`'s own " +
      "pass-through lesson arriving on a gate. And `pnpm e2e` passes because " +
      "CI's store has zero bars, and in any case a highlight drawn on the " +
      "wrong node still draws.\n\n" +
      "**The plant is a second producer in THIS file rather than a new one**, " +
      "because the harness performs a find/replace in a committed file and " +
      "cannot create one — the defect is identical either way (a producer " +
      "minting its own permission), and the corpus clause is what makes the " +
      "new-file version red too, demonstrated by hand on review. It " +
      "**prepends above the found line and keeps it** (2026-10-16's rule), so " +
      "the registry's own `find` survives its own break, and it reuses " +
      "`Ticker`/`WorkspaceCommandOutcome`, already imported as types here, so " +
      "the plant needs no second edit.",
    file: "apps/backend/src/workspace-command-pipeline.ts",
    find: "export function createHighlightPeersProducer(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function createAgentChosenProducer(\n" +
      "  chosen: () => readonly Ticker[],\n" +
      "): WorkspaceCommandProducer {\n" +
      "  return {\n" +
      '    afterTool: "get_market_breadth",\n' +
      "    propose: (subjectSymbols) => {\n" +
      "      const [subject] = subjectSymbols;\n" +
      "      const [first, ...rest] = chosen();\n" +
      "      if (subject === undefined || first === undefined) {\n" +
      "        return Promise.resolve(undefined);\n" +
      "      }\n" +
      "      const outcome: WorkspaceCommandOutcome = {\n" +
      '        kind: "permitted",\n' +
      "        command: {\n" +
      '          type: "highlightNodes",\n' +
      "          symbols: [first, ...rest],\n" +
      '          relations: ["sector_membership"],\n' +
      "          subject,\n" +
      "        },\n" +
      "      };\n" +
      "      return Promise.resolve(outcome);\n" +
      "    },\n" +
      "  };\n" +
      "}\n" +
      "\n" +
      "export function createHighlightPeersProducer(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-permitted-command-is-minted-only-by-the-permission-stage",
  },
  {
    name: "a-surface-mints-its-own-highlight-command",
    proves:
      "`a-highlight-command-is-minted-only-where-the-wire-is-decoded` goes " +
      "red on a frontend surface that builds its own `highlightNodes` " +
      "command and could hand it straight to " +
      "`MarketTopologyHandle.setHighlight` — the entry above's own defect, " +
      "on the other side of the wire, which that check cannot see at all " +
      "because its corpus is `apps/backend/src` (Task 7.4.3).\n\n" +
      "**The plant is where the next author would write it**: the landing " +
      "route, beside the effect that already applies the one real command, " +
      "which is the file somebody reaches for to answer *draw these peers* " +
      "without an investigation — a demo state, a Storybook arg lifted into " +
      "the route, a `?highlight=` parameter.\n\n" +
      "**Nothing else sees it, and that was produced rather than argued.** " +
      "With this plant applied by hand, `pnpm typecheck` is **completely " +
      "clean**: `WorkspaceHighlightCommand` is a plain structural interface " +
      "with no brand — correctly, since a command has no explanation to " +
      "protect (ADR 0051 Decision 1) — so the literal compiles anywhere in " +
      "the bundle. Every test stays green too, for `CLAUDE.md`'s own " +
      "pass-through reason: a highlight drawn from an invented peer set is " +
      "indistinguishable on screen and in the DOM from one the permission " +
      "stage answered, so *the note names the subject and counts the set* " +
      "holds either way. What is lost is that anybody measured or permitted " +
      "the set at all.\n\n" +
      "**The substitution APPENDS and keeps the found line** (2026-10-16's " +
      "rule), and the planted object is a plain literal needing no import, " +
      "so the defect compiles and runs rather than going red at a type " +
      "error — which would read like proof and be none.",
    file: "apps/frontend/src/routes/MarketOverview.tsx",
    find:
      "  useEffect(() => {\n" +
      "    topology.current?.setHighlight(workspaceCommand ?? null);\n" +
      "  }, [workspaceCommand]);",
    replace:
      "  useEffect(() => {\n" +
      "    topology.current?.setHighlight(workspaceCommand ?? null);\n" +
      "  }, [workspaceCommand]);\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const relatedToHere = {\n" +
      '    subject: "NVDA",\n' +
      '    symbols: ["AAPL", "MSFT"],\n' +
      '    relations: ["sector_membership"],\n' +
      "  };\n" +
      "  void relatedToHere;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-highlight-command-is-minted-only-where-the-wire-is-decoded",
  },
  {
    name: "an-analytical-tool-reached-outside-the-pipeline",
    proves:
      "`the-analytical-tool-registry-is-one-class` goes red on an " +
      "`AnalyticalTool` factory that exists and is wired into " +
      "`investigationTools` by nothing.\n\n" +
      "**The plant is the defect this task was literally commissioned to " +
      "write.** Task 7.4.1's own brief described " +
      '`get_related_securities` as *"a real `AnalyticalTool` reached from ' +
      '`runSteps` without being one of the six `toRunnableTool(` calls"* — ' +
      "a second, undeclared class of registry member. It is not one, for " +
      "three structural reasons `related-securities.ts`' header gives, the " +
      "first of which is fatal: `FINDING_TYPE_FOR_TOOL` is " +
      "`satisfies Record<ToolName, FindingType>`, a TOTAL map checked in " +
      "both directions by `finding.test.ts`, so a tool in `TOOL_NAMES` " +
      "that makes no claim needs a `FindingType` with no real producer. The " +
      "next author reaching for a second orchestrator-called tool has none " +
      "of that in front of them.\n\n" +
      "**Nothing else sees it.** `tsc -b` is happy — the factory " +
      "typechecks and nothing requires it to be called. `pnpm test` is " +
      "happy: no runner instruments `index.ts`, which is where the array " +
      "lives. And `the-checklist-seeds-one-row-per-tool` is happy too, " +
      "which is the interesting half: that check counts " +
      "`toRunnableTool(` calls against the client's seeded row count, and " +
      "an unwired factory changes neither. The two checks fail in " +
      "different directions and neither subsumes the other.\n\n" +
      "**The plant APPENDS a factory above the found line and keeps it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break. It reuses `AnalyticalTool`, already imported as a type in " +
      "this file, so the plant needs no second edit.",
    file: "apps/backend/src/tool-volume-ratio.ts",
    find: "export function createVolumeRatioTool(",
    replace:
      "// pnpm break: reverted automatically\n" +
      "export function createOrphanTool(): AnalyticalTool<\n" +
      "  VolumeRatioInput,\n" +
      "  VolumeRatioReading\n" +
      "> {\n" +
      "  return createVolumeRatioTool();\n" +
      "}\n" +
      "\n" +
      "export function createVolumeRatioTool(",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-analytical-tool-registry-is-one-class",
  },

  {
    name: "run-outcome-sentence-twice",
    proves:
      "The run-level outcome sentence reworded for the EAR inside " +
      "`liveRegionText`, beside the one the checklist draws, puts the " +
      "sentence in a second home — the drift a screen and a screen reader " +
      "diverge through with nothing to notice — and " +
      "`one-home-for-the-run-outcome-sentence` catches it.\n\n" +
      "**The plant is the change somebody would actually make.** The spoken " +
      "sentence and the drawn one have different readers, and a listener's " +
      "author rewording *their* copy is the obvious, locally-correct edit: " +
      "it never touches the component, so the screen is unchanged and the " +
      "component's own tests stay green. The hook's tests assert the spoken " +
      "string and would simply be updated to the new wording — which is why " +
      "two copies that disagree are TWO green suites, and why the grep has " +
      "to be over the words rather than over the import.\n\n" +
      "**The plant KEEPS the found line and appends beside it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break and the red that follows is the invariant rather than a " +
      "missing anchor.",
    file: "apps/frontend/src/investigations/use-investigation.ts",
    find: "    const outcome = describeRunOutcome(checklist);",
    replace:
      "    const outcome = describeRunOutcome(checklist);\n" +
      "    // pnpm break: reverted automatically\n" +
      '    if (checklist.runState === "cancelled")\n' +
      "      return `Stopped after ${String(checklist.steps.length)} steps.`;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-home-for-the-run-outcome-sentence",
  },

  // **Two entries for one check, because two different authors write the two
  // clauses** — `CLAUDE.md`'s own *write the defect somebody ELSE will write*
  // rule. An SDK import is written by whoever is wiring Epic 10's provider and
  // reaches for the shortest path to an answer; a hand-rolled HTTP call is
  // written by whoever has already met the import ban and routed around it.
  // A break on one proves nothing about the other.
  {
    name: "a-model-sdk-imported-inside-a-tool",
    proves:
      "`no-model-sdk-inside-the-investigation-seam`'s FIRST clause goes red " +
      "on a tool importing a vendor SDK — Epic 7's own exit criterion's last " +
      "clause (*no LLM is involved yet*), which was asserted by nobody " +
      "having written one and checked by nothing at all until 2026-12-05.\n\n" +
      "**The plant is the temptation rather than an absurdity.** The snapshot " +
      "tool already refuses when the store has nothing to say — zero bars on " +
      "CI, for ever — and *ask a model to fill the gap* is a two-line edit " +
      "that makes the refusal go away. `tsc` is happy the moment the package " +
      "is installed, `pnpm lint` has no rule against it (the browser-boundary " +
      "rules are scoped to `apps/frontend/src/**`), and every test at every " +
      "level stays green, because a tool's tests assert what its own outcome " +
      "says rather than where the number came from.\n\n" +
      "What ships wrong is invariant 1 and invariant 7 together: a figure a " +
      "reader sees produced by a model rather than by deterministic code, " +
      "and a vendor SDK inside the seam `AgentProvider` exists to be the " +
      "only crossing of.\n\n" +
      "**The plant KEEPS the found import and appends beside it** " +
      "(2026-10-16's rule), so the check's own corpus anchor survives its own " +
      "break and the red that follows is the clause rather than a missing " +
      "seed.",
    file: "apps/backend/src/tool-security-snapshot.ts",
    find: 'import { untrackedRefusal } from "./tool-universe.js";',
    replace:
      'import { untrackedRefusal } from "./tool-universe.js";\n' +
      "// pnpm break: reverted automatically\n" +
      'import OpenAI from "openai";',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-model-sdk-inside-the-investigation-seam",
  },

  {
    name: "a-model-endpoint-called-by-hand",
    proves:
      "`no-model-sdk-inside-the-investigation-seam`'s SECOND clause goes red " +
      "on the orchestrator reaching a model's own HTTP endpoint with no SDK " +
      "anywhere in the import graph — which is the obvious way around the " +
      "first clause and needs no `package.json` change at all, so it is " +
      "cheaper to write than the SDK import and invisible to any check that " +
      "reads only dependencies.\n\n" +
      "**The plant is the shape somebody would actually reach for.** `fetch` " +
      "is global in Node 24, the orchestrator already narrates a run as typed " +
      "events, and *ask a model to narrate it better* is one call. Nothing " +
      "mechanical in this repository would otherwise see it: there is no " +
      "dependency to review, no type to notice, and the deterministic " +
      "pipeline's own tests assert the event sequence, which is unchanged.\n\n" +
      "**The plant KEEPS the found line and appends beside it** " +
      "(2026-10-16's rule).",
    file: "apps/backend/src/scripted-agent-provider.ts",
    find: "    const { id, title, subjectSymbols, mode, asOf } = context;",
    replace:
      "    const { id, title, subjectSymbols, mode, asOf } = context;\n" +
      "    // pnpm break: reverted automatically\n" +
      '    void fetch("https://api.anthropic.com/v1/messages");',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "no-model-sdk-inside-the-investigation-seam",
  },

  {
    name: "a-workspace-command-told-to-a-reader-off-the-log",
    proves:
      "`a-workspace-command-is-recorded-only-through-the-event-log` goes red " +
      "on a `WORKSPACE_COMMAND` named anywhere but inside a " +
      "`store.appendEvent(` call — invariant 2's FOURTH stage, **record**, " +
      "skipped (Task 7.7.3, closing Story 7.4's own AC 6, which Phase 3 had " +
      'corrected to say this stage was "real and tested but not yet ' +
      'invariant-held").\n\n' +
      "**The plant is a second channel for the same fact, which is what the " +
      "record stage has no symbol to defend itself with.** " +
      "`workspace-command-pipeline.ts`' own stage-4 docblock is right that " +
      "nothing should be exported for this stage — the record IS the event " +
      "log, and a function there would be a second home for `appendEvent` — " +
      "but the cost is that there is no type to fail and no name to grep, so " +
      "a producer telling a reader about a command down any other channel is " +
      "invisible.\n\n" +
      "**Nothing else sees it.** `tsc -b` is clean: the plant is a plain " +
      "object expression, and `WorkspaceCommandOutcome` carries no brand on " +
      "purpose (ADR 0051 Decision 1). `pnpm test` passes: every assertion in " +
      "this epic reads the event log back through `eventsFrom`, so a SECOND " +
      "writer beside it adds a frame nobody asserts the absence of. And " +
      "`pnpm e2e` passes because CI's store has zero bars and the highlight " +
      "is never drawn there at all.\n\n" +
      "**The plant KEEPS the found line and appends beside it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break, and it sits in the one file the check anchors on — so a green " +
      "run would mean the second conjunct (the enclosing `appendEvent` call) " +
      "has stopped being read, not merely the one-file clause.",
    file: "apps/backend/src/scripted-agent-provider.ts",
    find: "        for (const producer of workspaceCommands) {",
    replace:
      "        for (const producer of workspaceCommands) {\n" +
      "          // pnpm break: reverted automatically\n" +
      '          void { type: "WORKSPACE_COMMAND", toldElsewhere: true };',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-workspace-command-is-recorded-only-through-the-event-log",
  },

  {
    name: "a-source-file-stops-being-greppable",
    proves:
      "`a-source-file-stays-greppable` goes red on a RAW control byte written " +
      "into a source file instead of its escape sequence — the defect " +
      "`packages/shared/src/topology.ts` carried for eleven weeks " +
      "(`1a616de3`, Story 6.5's correlation-pair key) and " +
      "`e2e/specs/overview-degraded-grid.spec.ts` carried beside it, both " +
      "repaired by Task 7.7.3 in the change that added this check.\n\n" +
      "**The plant is the byte in the place it was actually written**: the " +
      "pair key, where an author wants an unambiguous separator and a raw " +
      "`NUL` is what a copy-paste or an editor's own insertion produces. The " +
      "runtime string is IDENTICAL to the escaped form, which is why nothing " +
      "downstream can see it.\n\n" +
      "**Nothing else sees it, and that is the whole point.** `tsc -b` is " +
      "clean, `pnpm lint` is clean, `pnpm test` is clean (the key is a `Set` " +
      "member, never printed), `pnpm format:check` is clean — and every other " +
      "`pnpm invariants` entry stays green, because they all " +
      '`readFileSync(path, "utf8")` rather than shelling out to `grep`. ' +
      "What breaks is every HUMAN sweep of the file: `grep` without `-a` " +
      "treats a file containing a NUL as binary and refuses to search it with " +
      "no error and no warning, so `grep -c buildTopologyGraph " +
      "packages/shared/src/topology.ts` returned nothing where `grep -ac` " +
      "returned 7.\n\n" +
      "**This check must never shell out to `grep`**, for the reason the " +
      "plant demonstrates — the thing being checked for is precisely what " +
      "makes `grep` lie. **The plant KEEPS the found line and appends beside " +
      "it** (2026-10-16's rule).",
    file: "packages/shared/src/topology.ts",
    find: "    const key = `${from}\\0${to}`;",
    replace:
      "    const key = `${from}\\0${to}`;\n" +
      "    // pnpm break: reverted automatically\n" +
      "    const unsearchable = `${from}\u0000${to}`;\n" +
      "    void unsearchable;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-source-file-stays-greppable",
  },

  // **Two entries for one check, because two different authors write the two
  // clauses** — `CLAUDE.md`'s own *write the defect somebody ELSE will write*
  // rule. The lift is written by somebody making two routes agree about a
  // window; the direct context import is written by somebody who has already
  // met the component and reaches past it for the frame. A break on one proves
  // nothing about the other.
  {
    name: "a-chart-axis-lifted-above-the-routes",
    proves:
      "`one-chart-axis-per-route` goes red on a `<ChartAxis>` rendered " +
      "outside any route — Story 8.5's AC 5 (*the chart's " +
      "`ChartAxisProvider` is scoped to this route*), which that criterion " +
      "itself says cannot be left to a browser assertion because *scoped to " +
      "this route* reads identically whether the scoping is there or not.\n\n" +
      "**The plant is the repair somebody would actually make.** Since Task " +
      "8.5.3 two routes draw a chart, and a reader moving from " +
      "`/securities/NVDA?sessions=21` to that run's workspace loses the " +
      "window they picked. One `<ChartAxis>` in `App.tsx`, above `<Routes>`, " +
      "is the obvious fix: it is where `AppHeader` and the one market socket " +
      "already live, for stated reasons, so the file reads as the right " +
      "home.\n\n" +
      "**Nothing else sees it.** `tsc -b` is clean — the element typechecks " +
      "wherever it is rendered. Every component test passes: none of them " +
      "mounts two routes, and `renderAt` puts one route under a " +
      "`MemoryRouter` with no `App` above it. `pnpm e2e` passes because a " +
      "browser visits one route at a time. What breaks is visible only to a " +
      "person moving between both screens — two plots of different widths " +
      "reporting into one `price` slot, so the shared width is whichever " +
      "route rendered last and one chart draws its marks at the other's " +
      "pixels.\n\n" +
      "**The plant KEEPS the found line and appends beside it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break and the red that follows is the clause rather than a missing " +
      "anchor.",
    file: "apps/frontend/src/App.tsx",
    find: "            <Routes>",
    replace:
      "            <Routes>\n" +
      "            {/* pnpm break: reverted automatically */}\n" +
      '            {void (<ChartAxis view={{ state: "loading" }} />)}',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-chart-axis-per-route",
  },

  {
    name: "a-route-reaching-the-axis-context",
    proves:
      "`one-chart-axis-per-route`'s THIRD clause goes red on a route " +
      "importing the axis context itself rather than rendering the component " +
      "that owns it — which is the cheaper way to the same defect and needs " +
      "no second provider at all.\n\n" +
      "**The plant is what an author reaches for when they want the frame " +
      "rather than the wrapper**: `useChartAxis()` in the route, to read the " +
      "window for a sentence beside the chart, or `ChartAxisProvider` to " +
      "assemble a value of its own with something extra on it. The first " +
      "throws outside a provider — loudly, and only at runtime on a surface " +
      "whose own tests mount it inside one — and the second is a second home " +
      "for the axis that looks like one line of wiring.\n\n" +
      "**It is spelled with the `.js` extension on purpose**, because the " +
      "clause keys on the specifier rather than on the words: this route's " +
      "own docblock NAMES `chart-axis-context.ts` while explaining why it " +
      "does not reach it, and the check's first run reported that prose as a " +
      "defect. An import must spell the emitted filename (`nodenext`'s own " +
      "rule), so the extension is what tells a reference from a reach — and " +
      "a break that planted the bare words would go red for the wrong reason, " +
      "which reads exactly like proof.\n\n" +
      "**The plant KEEPS the found line and appends beside it** " +
      "(2026-10-16's rule).",
    file: "apps/frontend/src/routes/InvestigationRun.tsx",
    find: 'import { ChartAxis } from "../components/PriceChart/ChartAxis.js";',
    replace:
      'import { ChartAxis } from "../components/PriceChart/ChartAxis.js";\n' +
      "// pnpm break: reverted automatically\n" +
      "import { useChartAxis } from " +
      '"../components/PriceChart/chart-axis-context.js";',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "one-chart-axis-per-route",
  },
  {
    name: "a-synthesis-with-a-borrowed-step-id",
    proves:
      "`a-finding-names-a-step-that-was-started` goes red when a composed " +
      "finding is given somewhere to receive a `stepId` — the mint's stamp " +
      'widened from `Pick<FindingStamp, "findingId">` back to the whole ' +
      "stamp.\n\n" +
      "**The plant is the repair the NEXT author reaches for.** A composed " +
      "claim that does not appear on screen looks exactly like a claim with " +
      "nowhere to land, and the shortest fix is to give it a step id *so it " +
      "has somewhere to land*. It then lands: `updateStep`'s fallback " +
      "matches `step.id === undefined` — **the earliest row still holding " +
      "room** — so the composed claim is painted onto an unrelated **queued** " +
      "row, under that row's own description, with nothing on screen saying " +
      "so.\n\n" +
      "**Nothing else sees it, and CI structurally cannot.** The collision " +
      "needs a run where a row is still queued when the synthesis arrives, " +
      "and the synthesis is composed after the whole pipeline has settled — " +
      "so on CI (zero bars, every step refusing fast) all seven rows are " +
      "full before it exists. `pnpm test` passes because every fixture that " +
      "builds a composed finding goes through the mint, and the mint would " +
      "then accept the id. `tsc -b` passes once the stamp is widened, which " +
      "is the whole point of the plant.\n\n" +
      "**Three clauses, and each was confirmed red on its own plant** " +
      "(2026-12-27): this one on the mint's stamp; a second `toStepId` call " +
      "in the shipped backend; and the reducer reaching `updateStep` before " +
      'it tests `"composed" in finding`. A multi-clause guard needs its ' +
      "clause read, not only its verdict line — check WHICH one failed.\n\n" +
      "**The plant REPLACES the found line rather than appending beside it, " +
      "and that is a stated exception to 2026-10-16's rule rather than an " +
      "oversight.** The substitution deletes the `find` text, so " +
      "`every-break-can-still-land` would be the thing that went red if the " +
      "restore ever failed — it does not, because `break-verify.mjs` restores " +
      "from the file's own recorded text and checksums both sides, and the " +
      "entry lands clean. It is an exception because the defect IS the type " +
      "being different: there is no version of this plant that keeps the " +
      "narrowed stamp and still widens it. **Corrected 2026-12-27 — this " +
      "paragraph previously claimed the plant keeps the found line, which is " +
      "the opposite of what it does, while quoting the rule it breaks.**",
    file: "packages/shared/src/finding.ts",
    find: '  stamp: Pick<FindingStamp, "findingId">,\n): SynthesisFinding {',
    replace: "  stamp: FindingStamp,\n): SynthesisFinding {",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-finding-names-a-step-that-was-started",
  },
  {
    name: "a-figure-in-the-composed-claim",
    proves:
      "`the-synthesis-claim-states-no-figure` goes red when the composed " +
      "claim's builder is given a second parameter — a reading it can take a " +
      "figure from.\n\n" +
      "**The plant is the change that reads as an improvement in review.** " +
      "AC 3 was corrected twice before settling on *no figure at all*, and " +
      "the next author's instinct is that a summary sentence ought to carry " +
      "the numbers it summarises. It would put the subject's move and the " +
      "group's counts a **second** time on a screen that already draws both " +
      "a hundred pixels below, where two copies read at different instants " +
      "can disagree — ADR 0029's *one fact has one home*.\n\n" +
      "**The ARITY clause is the one that cannot be routed around, and that " +
      "is a measured property rather than a claim** (2026-12-27). Three " +
      "plants were run: a literal (`over 5 min`) — caught by the digit " +
      "clause; a `formatCount` import — caught by the import clause; and " +
      "`${String(counts.advancing)}`, which contains **no digit and needs no " +
      "import** and was caught by the arity clause **alone**. A check with " +
      "only the first two would have been green on the third.\n\n" +
      "**Nothing else sees it.** `comparison-absence.test.ts`'s precedent " +
      "— a test that the produced sentence does not match `/\\d/` — is green " +
      "the moment the new parameter is optional or the caller passes a " +
      "zero-count reading, which on CI's zero-bar store is every call.",
    file: "packages/shared/src/synthesis-claim.ts",
    find: "  relation: SynthesisRelation,\n): string =>",
    replace:
      "  relation: SynthesisRelation,\n" +
      "  // pnpm break: reverted automatically\n" +
      "  counts: { readonly advancing: number },\n" +
      "): string =>",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-synthesis-claim-states-no-figure",
  },
  {
    name: "a-synthesiser-registered-as-a-tool",
    proves:
      "`the-synthesiser-is-not-a-tool` goes red when a synthesiser is added " +
      "to `TOOL_NAMES`.\n\n" +
      "**Half of this is already covered and the record says so rather than " +
      "claiming a new guard does all the work.** " +
      "`a-tool-takes-no-channel-to-another-step` holds the **channel** — a " +
      "tool's `run` takes its own input and a `ToolContext` and nothing else, " +
      "on the contract file itself — so a function receiving a list of " +
      "findings cannot be an `AnalyticalTool` without that check going red " +
      "first. What it cannot see is the **registration**, which is a " +
      "different file and a different failure: the checklist gains an eighth " +
      "row for a producer that measures nothing, seeded by " +
      "`INVESTIGATION_STEP_COUNT`, and the thing acquires a `stepId` the " +
      "composed arm deliberately has no member for.\n\n" +
      "**The second clause is the positive half, and its first draft passed " +
      "WRONGLY** (2026-12-27). It scanned the whole of " +
      "`finding-synthesiser.ts` for `findings: readonly Finding[]`; the " +
      "module's own private `claimOfKind` helper takes exactly that, so a " +
      "plant that changed the SEAM's parameter to a `ReadonlyMap` left the " +
      "run reporting `110 invariants hold.` and exit 0 with the channel gone. " +
      "The shipped clause is anchored on the `FindingSynthesiser` interface's " +
      "own `compose` signature instead, and went red on the same plant " +
      "naming the file and the member.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break.",
    file: "packages/shared/src/investigation.ts",
    find: '  "get_industry_breadth",',
    replace:
      '  "get_industry_breadth",\n' +
      "  // pnpm break: reverted automatically\n" +
      '  "synthesize_finding",',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-synthesiser-is-not-a-tool",
  },
  {
    name: "a-second-channel-into-the-synthesiser",
    proves:
      "`the-synthesiser-is-not-a-tool`'s NEGATIVE clause goes red on a second " +
      "channel into `FindingSynthesiser.compose` — the widening the positive " +
      "clause beside it cannot see.\n\n" +
      "**This break exists because the guard did not hold shut** (found " +
      "2026-12-27 by this task's own review). The clause that shipped first " +
      "asserted `compose` HAS `findings: readonly Finding[]`; it said nothing " +
      "whatever about a **second** parameter beside it, so the widening it " +
      "was written to prevent — the orchestrator handing this producer the " +
      "step list, or a tool's own `ToolOutcome` — left the run reporting " +
      "`110 invariants hold.` and exit 0.\n\n" +
      "**The plant is the obvious widening, and it is obvious for a good " +
      "reason.** The composed claim needs each side's own direction, and the " +
      "first place an author looks for one is the step whose tool measured " +
      "it. The shipped answer is the opposite door — `Finding.direction`, the " +
      "machine-readable half of a sign the source claim already prints, which " +
      "needs no second channel at all — so this plant is the road not taken " +
      "rather than a hypothetical.\n\n" +
      "**Nothing else sees it.** `tsc -b` is happy with a parameter the one " +
      "call site supplies, every test that constructs a synthesiser passes " +
      "its own fake, and no suite anywhere asserts the seam's arity.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule).",
    file: "apps/backend/src/finding-synthesiser.ts",
    find: "    findings: readonly Finding[],\n    stamp:",
    replace:
      "    findings: readonly Finding[],\n" +
      "    // pnpm break: reverted automatically\n" +
      "    steps: readonly Step[],\n" +
      "    stamp:",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-synthesiser-is-not-a-tool",
  },
  {
    name: "a-sentence-in-the-anomaly-record-that-says-history",
    proves:
      "`the-anomaly-record-never-says-history`' FIRST clause goes red on the " +
      "sentence the next author writes in good faith.\n\n" +
      "**The plant is the road not taken rather than a hypothetical.** " +
      "`No scoring history here yet.` is shorter than the shipped " +
      "`No session has been scored here yet.`, it reads naturally under a " +
      "heading that says `Anomaly history`, and it is what anybody filling " +
      "this band from the region's own name would type. The Product Owner " +
      "kept that name knowing `history` already carries three reader-facing " +
      "senses on this same screen — the stored bars the chart draws, how deep " +
      "our IEX listening goes (`too little IEX history`, ~100 px up), and the " +
      "60-session baseline sample — and made the mitigation binding, which is " +
      "why this is a check rather than a note.\n\n" +
      "**Nothing else sees it.** `tsc -b` is happy, `eslint` is happy, the " +
      "region renders, and the component test's own " +
      '`not.toContain("history")` covers only the four states it drives — ' +
      "which was itself the defect Task 8.7.2 shipped and 8.7.3 corrected: " +
      "that assertion was green against a state drawing **no prose at all**.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break.",
    file: "apps/frontend/src/market/scored-sessions.ts",
    find: 'export const NOTHING_SCORED_YET = "Our nightly pass has never run.";',
    replace:
      'export const NOTHING_SCORED_YET = "Our nightly pass has never run.";\n' +
      "// pnpm break: reverted automatically\n" +
      'export const NOTHING_SCORED_SHORT = "No scoring history here yet.";',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-anomaly-record-never-says-history",
  },
  {
    name: "a-sentence-typed-into-the-anomaly-records-markup",
    proves:
      "`the-anomaly-record-never-says-history`' SECOND clause — the positive " +
      "half — goes red on a sentence typed straight into the region's JSX.\n\n" +
      "**This break exists because the first clause cannot see that route " +
      "at all in the general case.** A sentence in markup is not a string " +
      "literal, is imported from nowhere, and would be invisible to a grep " +
      "over the modules the moment somebody adds a fourth file. The clause " +
      "that closes it is *the component draws no literal text of its own*, " +
      "which is what makes *every sentence here is built in " +
      "`scored-sessions.ts`* a fact rather than a convention.\n\n" +
      "**The plant deliberately does NOT contain the word `history`** — " +
      "`No scored sessions yet.` — because the component is in the first " +
      "clause's own corpus, so a plant carrying the word would go red from " +
      "that clause and establish nothing about this one. Red for the wrong " +
      "reason reads exactly like proof; check **which** clause the failure " +
      "names.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule).",
    file: "apps/frontend/src/components/AnomalyHistory/AnomalyHistory.tsx",
    find: "    <div className={cx(styles.region)}>",
    replace:
      "    <div className={cx(styles.region)}>\n" +
      "      {/* pnpm break: reverted automatically */}\n" +
      "      <p>No scored sessions yet.</p>",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-anomaly-record-never-says-history",
  },
  {
    name: "a-refusal-vocabulary-imported-into-the-anomaly-record",
    proves:
      "`the-anomaly-record-never-says-history`' THIRD clause goes red when " +
      "this region reaches for the one neighbouring vocabulary that says the " +
      "forbidden word.\n\n" +
      "**This break exists because the guard's own widening condition had " +
      "already fired inside the change that wrote it** (found by review, " +
      "2026-12-31). The first two clauses read three files and said the " +
      "condition for widening them was *the first sentence this region draws " +
      "that is built outside `scored-sessions.ts`* — which the landmark " +
      "sentence already was: `notScoredBecause` and `INAPPLICABLE_REASONS` " +
      "both live in `anomaly-score.ts`, a FOURTH module, which carries " +
      "`too little IEX history`, `no IEX volume history` and `no history to " +
      "rank it` in the record next door.\n\n" +
      "**The plant is the obvious next feature on this surface rather than a " +
      "hypothetical.** Saying *why* a non-landmark security has no score — " +
      "through the same composition the landmark sentence already uses — " +
      "needs exactly this import, and would have printed " +
      "`Not scored · too little IEX history.` in this region with both " +
      "earlier clauses green and `pnpm invariants` reporting 113.\n\n" +
      "**It goes red at the IMPORT, before any sentence exists**, which is " +
      "the point of pinning names rather than adding the module to the " +
      "corpus: that module's `REFUSAL_REASONS` is correct code belonging to " +
      "a different region ~400 px up this same screen, so a word-grep over " +
      "it would go red on work that is right.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break.",
    file: "apps/frontend/src/market/scored-sessions.ts",
    find: 'import { INAPPLICABLE_REASONS, notScoredBecause } from "./anomaly-score.js";',
    replace:
      "import {\n" +
      "  INAPPLICABLE_REASONS,\n" +
      "  // pnpm break: reverted automatically\n" +
      "  REFUSAL_REASONS,\n" +
      "  notScoredBecause,\n" +
      '} from "./anomaly-score.js";',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-anomaly-record-never-says-history",
  },
  {
    name: "a-landmark-reason-that-says-history",
    proves:
      "`the-anomaly-record-never-says-history`' third clause goes red on the " +
      "OTHER half of the same hole: the words themselves changing, in the " +
      "one record this region draws verbatim.\n\n" +
      "**A different author from the break above.** That one is somebody " +
      "widening this region's reach into a neighbouring vocabulary; this one " +
      "is somebody editing that vocabulary without knowing a second region " +
      "spends it. `INAPPLICABLE_REASONS` belongs to the factor ledger on " +
      "`/securities/:symbol`, where `no sector history to compare` would read " +
      "perfectly well — and `Anomaly history` draws those same words " +
      "verbatim for the fifteen landmarks, where it would be the fourth " +
      "sense of `history` on one screen.\n\n" +
      "**Nothing else sees it.** The word-grep above reads three files and " +
      "this is correctly not one of them; `tsc -b`, `eslint` and every test " +
      "that asserts the landmark sentence by its current spelling would move " +
      "with the change.\n\n" +
      "**The plant replaces the value and keeps the key**, so the registry's " +
      "own `find` survives its own break.",
    file: "apps/frontend/src/market/anomaly-score.ts",
    find: '  "no-sector": "no sector to compare",',
    replace:
      '  "no-sector": "no sector to compare",\n' +
      "  // pnpm break: reverted automatically — the line above is the real one\n" +
      '  "no-sector-history": "no sector history to compare",',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "the-anomaly-record-never-says-history",
  },
  {
    name: "a-history-reader-that-skips-the-pass-policy",
    proves:
      "`a-history-of-scores-reads-the-policy-that-minted-them` goes red on the " +
      "THIRD reader of `session_composite_scores` — the one that selects the " +
      "score rows and never asks what minted them.\n\n" +
      "**The plant is the next real reader rather than a hypothetical.** Both " +
      "shipped readers happen to read the pass row, so the defect cannot be " +
      "planted in either of them — a file that already names the pass table is " +
      "green however much you add to it. It is planted in a **different store " +
      "in the same directory**, which is exactly the shape the next one takes: " +
      "a tool for Epic 10's agent, an export, a second surface drawing a " +
      "security's own record, written by someone reading a 25-column table and " +
      "selecting what they need from it.\n\n" +
      "**It MINTS, and that line is the whole reason the break is worth " +
      "running** (found by running it, 2026-12-31). A first draft planted the " +
      "query alone and went red **twice** — from this check and from " +
      "`a-stored-composite-is-minted-from-its-answers`, which already puts " +
      "every file querying that table in its corpus and requires a " +
      "`scoreAnomaly(` call in it. Two reds establish nothing about which " +
      "guard was needed, and it would have been fair to conclude the new one " +
      "was redundant. The plant therefore calls the mint: it is the author who " +
      "read `0017` §5's minting rule and not its policy rule, which is the " +
      "**only** uncovered defect of this shape and is now the one this break " +
      "proves — a single red, naming this check alone.\n\n" +
      "**Nothing else sees it.** Every figure such a reader draws is correct; " +
      "what it cannot do is say over what span its figures are comparable, " +
      "because the weights and the band floors live on the pass row " +
      "(`0017` §5) and a stored score is a **cache of a policy** rather than a " +
      "record of an observation (§1). `tsc -b` is happy, every test is green, " +
      "and the surface looks finished.\n\n" +
      "**The plant APPENDS beside the found block and keeps it** " +
      "(2026-10-16's rule), so the registry's own `find` survives its own " +
      "break. It does not typecheck — neither statement has arguments or an " +
      "`.execute()` — and does not need to: the command this break runs is " +
      "`check-invariants.mjs` alone.",
    file: "apps/backend/src/session-percentile-store.ts",
    find:
      "  const db = new Kysely<Database>({\n" +
      "    dialect: new PostgresDialect({ pool }),\n" +
      "  });",
    replace:
      "  const db = new Kysely<Database>({\n" +
      "    dialect: new PostgresDialect({ pool }),\n" +
      "  });\n" +
      "  // pnpm break: reverted automatically\n" +
      '  void db.selectFrom("session_composite_scores");\n' +
      "  void scoreAnomaly();",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-history-of-scores-reads-the-policy-that-minted-them",
  },
  {
    name: "a-broken-session-filtered-out-of-the-record",
    proves:
      "`a-broken-session-is-counted-never-dropped`' FIRST clause goes red on " +
      "the one-line repair the next author makes in good faith.\n\n" +
      "**The plant is the obvious reading of the feature.** *Don't draw " +
      "figures we cannot compare* sounds like care, and " +
      "`sessions.filter((session) => session.policyBreak !== true)` is how it " +
      "gets written. What it produces is a **shortened record that looks " +
      "complete**: sixty slots with a hole in them, a depth sentence counted " +
      "off the survivors, and nothing anywhere saying a session was removed. " +
      "The shipped behaviour is the opposite — every carried session is drawn " +
      "and the footer states that the figures changed.\n\n" +
      "**Nothing else sees it.** It typechecks, it lints, the region renders, " +
      "and every *the page agrees with the frame* assertion stays green, " +
      "because the frame still carries every session and only the drawing is " +
      "short — `CLAUDE.md`'s own pass-through rule.\n\n" +
      "**It must NOT trip the second clause**, which is about comparing the " +
      "flag to `false`: the plant compares to `true` and would otherwise go " +
      "red from the wrong clause, which reads exactly like proof. Check which " +
      "clause the failure names.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule).",
    file: "apps/frontend/src/market/scored-sessions.ts",
    find: "  let broken = 0;",
    replace:
      "  let broken = 0;\n" +
      "  // pnpm break: reverted automatically\n" +
      "  const drawn = sessions.filter(\n" +
      "    (session) => session.policyBreak !== true,\n" +
      "  );",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-broken-session-is-counted-never-dropped",
  },
  {
    name: "a-policy-break-compared-to-false",
    proves:
      "`a-broken-session-is-counted-never-dropped`' SECOND clause goes red on " +
      "a reader that treats agreement as a value rather than as an absence.\n\n" +
      "**A different author from the break above.** That one is somebody " +
      "acting on the flag; this one is somebody who has not noticed which " +
      "state is the default. `policyBreak` is `true` **or absent** — " +
      "`isAnomalyHistorySession` refuses a `false` outright, because a " +
      "producer spelling *they agree* explicitly would give agreement two " +
      "spellings — so `=== false` is a branch that can never be taken, reading " +
      "as live code beside one that can.\n\n" +
      "**Nothing else sees it.** A dead branch typechecks, lints and renders; " +
      "no test drives a state that cannot exist, and the sentence it would " +
      "build is never built, so the component test's own assertions are all " +
      "green.\n\n" +
      "**It must NOT trip the first clause**: the plant is a loop and a " +
      "counter, with no `filter` anywhere, for the reason the break above " +
      "states in reverse. Check which clause the failure names.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule).",
    file: "apps/frontend/src/market/scored-sessions.ts",
    find: "  for (const session of sessions) if (session.policyBreak === true) broken += 1;",
    replace:
      "  for (const session of sessions) if (session.policyBreak === true) broken += 1;\n" +
      "  // pnpm break: reverted automatically\n" +
      "  let agreed = 0;\n" +
      "  for (const session of sessions)\n" +
      "    if (session.policyBreak === false) agreed += 1;",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-broken-session-is-counted-never-dropped",
  },
  {
    name: "a-ranked-cohort-check-with-no-longitudinal-sibling",
    proves:
      "`a-ranked-score-list-is-one-cohort`' third clause goes red when the " +
      "sibling it claims carries the longitudinal half of its own rule is " +
      "renamed out from under it.\n\n" +
      "**This is the first break in this registry whose target is " +
      "`check-invariants.mjs` itself**, and it exists because the clause it " +
      "proves is a claim about a mechanism — *the cross-sectional half is " +
      "here, the longitudinal half is there* — which reads identically whether " +
      "the mechanism is there or not. `CLAUDE.md`'s own rule: when you write " +
      "that something is guarded, write the check in the same change.\n\n" +
      "**The plant is a rename rather than a deletion**, because that is the " +
      "edit somebody actually makes: an id is a string nothing else in this " +
      "repository depends on, and tidying one is a one-line change that leaves " +
      "the renamed check running and green while the cohort check's own " +
      "reference goes stale. A deletion is caught the same way.\n\n" +
      "**Read which check fails.** The renamed invariant still runs and still " +
      "passes; the single failure is `a-ranked-score-list-is-one-cohort`, " +
      "which is the whole point — a guard going red about a guard that is " +
      "fine.\n\n" +
      "**This plant REPLACES rather than appends, and it puts the found text " +
      "back INSIDE A COMMENT** — which is 2026-10-16's rule honoured by a " +
      "route that rule did not anticipate. The defect IS the absence of the " +
      "id, so an append cannot express it; but `every-break-can-still-land` " +
      "counts occurrences of the `find` in the raw file, and while this break " +
      "is applied that file is the broken one. Without the comment the run " +
      "goes red **twice** — once correctly and once because the break is " +
      "self-targeting — which is *red for the wrong reason reads exactly like " +
      "proof* arriving from the one direction a self-referential break has. " +
      "The commented copy restores the count to one and is inert to the " +
      "clause itself, which reads `INVARIANTS` at runtime rather than the " +
      "file's text. Measured both ways before it was written this way.",
    file: "scripts/check-invariants.mjs",
    find: '    id: "a-history-of-scores-reads-the-policy-that-minted-them",',
    replace:
      '    id: "a-history-of-scores-reads-the-policy-that-minted-them-renamed",\n' +
      "    // pnpm break: reverted automatically — the real line is\n" +
      '    //     id: "a-history-of-scores-reads-the-policy-that-minted-them",',
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-ranked-score-list-is-one-cohort",
  },
  {
    name: "a-database-suite-pointed-at-a-store-somebody-reads",
    proves:
      "`a-database-test-creates-its-own-database` goes red on a suite that " +
      "creates, migrates, writes to and drops a store a person is looking " +
      "at.\n\n" +
      "**The plant is not a typo and does not look wrong.** Sixteen suites " +
      "under `apps/backend/src` each stand up their own database; the next " +
      "author copies one, and the line that decides which store gets written " +
      "is a template literal in the middle of a `beforeAll` nobody reads " +
      "twice. `loadConfig` has already resolved `DATABASE_NAME`, so pointing " +
      "at it reads as *use the configured database*, which is exactly the " +
      "thing that must never happen.\n\n" +
      "**The damage is silent and permanent.** " +
      "`session_composite_scores` has no `synthetic` column and no " +
      "provenance flag, and `recorded_at` does not tell a seeded row from a " +
      "generated one — so a seeded score is indistinguishable from a real one " +
      "in every column this schema has, `/`'s `Unusual activity` ranks it, " +
      "and `Anomaly history` draws it. There is no `afterAll` that can undo " +
      "it either: the drop runs against whatever name the suite chose.\n\n" +
      "**Nothing else sees it.** It typechecks, it lints, and the suite " +
      "**passes** — it is a correct test against the wrong database, which is " +
      "the one outcome a green run cannot distinguish from the right one.\n\n" +
      "**The plant APPENDS beside the found line and keeps it** " +
      "(2026-10-16's rule), so the `find` survives its own break.",
    file: "apps/backend/src/security-anomaly-history.database.test.ts",
    find: "  await adminPool.query(`create database ${TEST_DATABASE_NAME}`);",
    replace:
      "  await adminPool.query(`create database ${TEST_DATABASE_NAME}`);\n" +
      "  // pnpm break: reverted automatically\n" +
      "  await adminPool.query(`create database marketpulse`);",
    command: ["node", "scripts/check-invariants.mjs"],
    expect: "a-database-test-creates-its-own-database",
  },
];
