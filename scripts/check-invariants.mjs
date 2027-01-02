// The claims that used to be prose. This is the check that says they hold.
//
// It was seven when it was written and is ten now — the count is in the
// output rather than in this sentence, because a number in a comment beside
// a list is a second spelling of `INVARIANTS.length`.
//
// ## Why this exists
//
// `CLAUDE.md` keeps a list called *What `pnpm verify` does not cover*: claims
// that are true today and checked by nothing, each with a `Re-measure:`
// one-liner a reader is meant to run by hand. That list is 64 entries long, and
// the file itself states the migration it wants:
//
// > a prose entry with a re-measure command is a check nobody runs, and a
// > `verify` step is one that cannot be skipped.
//
// **The list had already started to rot when this was written (2026-09-14).**
// The five-minute-ceiling entry said to run
// `grep -n "CLOSED_ANSWER" apps/backend/src/http-cache.ts`. That returns
// nothing — the constants moved to `series-cache.ts` — and a re-measure that no
// longer resolves is indistinguishable from one that passes, because nobody
// runs either. It is check 7 below for exactly that reason.
//
// Seven entries were a single grep over checked-in files. They are these, plus
// everything later stories have added the same way — Story 2.14's string pass
// added two (`PROVENANCE.md` §11), which is `CLAUDE.md`'s rule doing its job:
// an entry that can be made mechanical should be.
//
// ## What this proves
//
// That a set of specific, named properties of the tree hold right now. Each is
// a *shape* — a string present, a string absent, a count — and each replaces a
// gap-list entry that is deleted in the same change.
//
// ## What it does NOT prove, and must not be described as proving
//
//   1. **That the property it names is the property that matters.** Check 2
//      asserts there is no `@media` in `PriceChart.module.css`; what it is
//      *for* is that the density breakpoint has one home. A second copy spelled
//      some other way passes here. These are the cheapest honest proxy for a
//      claim, not the claim.
//   2. **That the other 57 gap-list entries hold.** They stayed prose because
//      they need a browser, a live store, a human performing a break, or a
//      judgement. `docs/GAPS.md` is still the list; this is the part of it that
//      became mechanical.
//   3. **Anything about behaviour.** Nothing here runs the application.
//
// ## The rule every check here obeys
//
// **A "must find nothing" assertion needs an anchor, or it passes vacuously
// the day its target moves** — which is precisely how check 7's prose version
// rotted. So every check asserts its subject *exists and is non-empty* before
// asserting anything about the contents, and reports a missing subject as a
// failure rather than as a pass. This is `check-stories.mjs`'s empty-set guard,
// applied seven times.
//
// ## Where it runs
//
// In `pnpm verify`, **after `pnpm run build`**, because check 1 reads
// `apps/frontend/dist/`. A run against a stale or absent `dist/` is caught by
// that check's own anchor rather than passing quietly.
//
// Dependency-free, like every script in this directory.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import process from "node:process";

const REPO_ROOT = resolve(import.meta.dirname, "..");

const BUNDLE_DIR = resolve(REPO_ROOT, "apps/frontend/dist/assets");

// Task 4.8.7: the one module allowed to convert between UTC and market time.
const MARKET_TIME_MODULE = "packages/shared/src/market-time.ts";
const CHART_DIR = resolve(REPO_ROOT, "apps/frontend/src/components/PriceChart");

/**
 * Read a file that must be there.
 *
 * Returns its text, or throws an {@link InvariantFailure} naming the path. A
 * check whose subject has moved must go red: a missing file is the failure
 * mode this whole script exists to catch, not an excuse to skip a check.
 */
function readAnchored(path) {
  let text;

  try {
    text = readFileSync(path, "utf8");
  } catch {
    throw new InvariantFailure(
      `${relative(REPO_ROOT, path)} is not there — has it moved?`,
    );
  }

  if (text.trim() === "") {
    throw new InvariantFailure(`${relative(REPO_ROOT, path)} is empty.`);
  }

  return text;
}

/** A check that did not hold. Carries the sentence a reader sees. */
class InvariantFailure extends Error {}

/** Every `.js` file the frontend bundle ships, as one string per file. */
function bundleFiles() {
  let entries;

  try {
    entries = readdirSync(BUNDLE_DIR).filter((name) => name.endsWith(".js"));
  } catch {
    throw new InvariantFailure(
      `${relative(REPO_ROOT, BUNDLE_DIR)} is not there. This check reads the ` +
        "BUILT frontend, so it must run after `pnpm run build`.",
    );
  }

  if (entries.length === 0) {
    throw new InvariantFailure(
      `${relative(REPO_ROOT, BUNDLE_DIR)} holds no .js files — the bundle did ` +
        "not build, and 'the fixtures are absent' would pass vacuously.",
    );
  }

  return entries.map((name) => {
    const path = resolve(BUNDLE_DIR, name);
    const text = readFileSync(path, "utf8");

    if (statSync(path).size === 0) {
      throw new InvariantFailure(`${name} is a zero-byte bundle file.`);
    }

    return { name, text };
  });
}

/**
 * Every `.ts`, `.tsx` and `.css` file under a directory, recursively.
 *
 * Used by the checks that assert a string appears in exactly one place, where
 * the interesting failure is a *second* home somebody added.
 */
function sourceFilesUnder(directory) {
  const found = [];

  const walk = (path) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = resolve(path, entry.name);

      if (entry.isDirectory()) {
        walk(child);
      } else if (/\.(?:tsx?|css)$/u.test(entry.name)) {
        found.push({ path: child, text: readFileSync(child, "utf8") });
      }
    }
  };

  walk(directory);

  if (found.length === 0) {
    throw new InvariantFailure(
      `No source files under ${relative(REPO_ROOT, directory)} — has it moved?`,
    );
  }

  return found;
}

/**
 * **Every shipped source file in the workspace, comments removed** — the
 * corpus for *where is this sentence written* (Task 4.2.7).
 *
 * Three trees, tests and stories excluded, read through {@link withoutComments}
 * because this repository writes more prose than code and a check a comment can
 * trip is a check nobody can keep green.
 *
 * **It exists because a hard-coded file list is a check that cannot see the
 * file the claim is about.** `one-home-for-the-feed-words` walked the trees
 * from the day it was written; `the-consolidated-word-has-one-producer` and
 * `the-market-claiming-sentence-has-one-home` each carried a hand-written
 * array of the files that happened to discuss their literal at the time, so a
 * component added afterwards was outside both — and both stayed green while
 * spelling the words. Task 4.2.7 proved that with a defect before repairing
 * it. One corpus, one place, and a new file is in it by existing.
 */
function shippedSourceFiles() {
  return [
    resolve(REPO_ROOT, "apps/frontend/src"),
    resolve(REPO_ROOT, "apps/backend/src"),
    resolve(REPO_ROOT, "packages/shared/src"),
  ].flatMap((directory) =>
    sourceFilesUnder(directory)
      .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
      .map(({ path, text }) => ({ path, text: withoutComments(text) })),
  );
}

/**
 * The seven recorded market bodies, by a string distinctive to each.
 *
 * These are the *names* `CLAUDE.md`'s entry gives, kept as names rather than
 * collapsed into one pattern, because the point of the list is that each body
 * is separately identifiable in a failure message. `holiday-week` is the
 * largest at 357 kB; `securities/` is the whole recorded universe.
 */
/**
 * A source file with its **whole-line** comments removed.
 *
 * For the checks that ask *where is this sentence written*, and it exists
 * because this repository writes more prose than code: six shipped files
 * discuss the feed vocabulary and the coverage sentence at length in comments,
 * and a check a comment can trip is a check nobody can keep green. The first
 * version of `one-home-for-the-coverage-phrase` went red on a doc comment
 * quoting the sentence it guards, which is the check being wrong rather than
 * the tree.
 *
 * **It strips block comments and lines that are only a comment, and nothing
 * else** — never a trailing `//` after code. That asymmetry is deliberate and
 * is the safe direction: a stripper that cut a line short could *hide* a real
 * second copy, and a missed copy looks exactly like a pass. Leaving code lines
 * whole means the worst this can do is report a match that a reader then reads
 * for themselves.
 *
 * Every caller pairs it with an anchor — the literal must still be **found** in
 * its one expected home — so over-stripping is loud rather than silent.
 */
function withoutComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//gu, "")
    .replace(/^[ \t]*\/\/.*$/gmu, "");
}

/**
 * A **trailing** `//` comment removed as well — for the checks that read text
 * and would otherwise be exempted by a comment.
 *
 * `withoutComments` deliberately leaves these, and its own note argues the
 * asymmetry is the safe direction because *the worst it can do is report a
 * match*. That judgement **inverts** the moment a check treats the presence of
 * a token as a PASS: `return { percent: null }; // cf. changeFromClose(a, b)`
 * is then an exemption written in a comment. Task 4.2.1 hit the same asymmetry
 * from the other side, in front of a brace matcher, and solved it with a local
 * stripper; this is that stripper, promoted to a second consumer rather than
 * copied.
 *
 * **`https://` is not a comment**, so the `//` must not be preceded by a `:`.
 * A stripper that cuts a line at a URL inside a string would hide a real match,
 * which is the direction that costs something.
 */
function withoutTrailingComments(text) {
  return withoutComments(text).replace(/(^|[^:])\/\/[^\n]*/gu, "$1");
}

// **One entry per epic that keeps rows in `LIVE-REHEARSAL.md`.**
//
// The ledger is one file for the whole product — it was written for Epic 3 and
// Epic 4 added its rows to the same table — so what varies per epic is three
// things: which rows are its rows, where its close story's `**Status:**` line
// lives, and how many rows the file holds today. The last one is the anchor,
// and it is **per epic rather than global** on purpose: a "must find nothing"
// assertion over a table passes vacuously the day the table moves, and a
// global floor is satisfied by one epic's rows while another's have vanished.
//
// `rowFloor` is taken from the file as it stands, never argued. Both read 7 on
// 2026-10-12 (Epic 3: 3.3–3.10, seven of eleven stories; Epic 4: 4.2–4.8).
const REHEARSAL_LEDGER_EPICS = [
  {
    epic: "3",
    rowPattern: /^\|\s*3\.\d+\s*\|/u,
    rowFloor: 7,
    closeStoryPath:
      "planning/epic-03-live-market-data/" +
      "story-11-cost-performance-and-the-epic-close/STORY.md",
  },
  {
    epic: "4",
    rowPattern: /^\|\s*4\.\d+\s*\|/u,
    rowFloor: 7,
    closeStoryPath:
      "planning/epic-04-market-overview/" +
      "story-09-the-rehearsal-the-sweep-and-the-epic-close/STORY.md",
  },
  // **Epic 5, added 2026-10-13 by Story 5.1's close with ONE row and that row
  // unwatched.** The gate is added at the epic's first story rather than at its
  // close, which is the opposite of how the other two arrived — both were added
  // by the close that discovered it needed them. The reason is Epic 4's own
  // finding: a ledger row written at the close is a row written after the only
  // sittings that could have filled it, and the row this epic owes
  // (`Relative performance` against a real feed) is unobtainable from anything
  // but a session.
  //
  // **`rowFloor` was 1 and is 6 since 2026-10-29 (Task 5.7.6).** It was taken
  // from the file as it stood when Story 5.1 wrote it — one row — and nothing
  // raised it as 5.2 through 5.6 added theirs, so **five of Epic 5's six rows
  // could have been deleted and this anchor would still have passed**, which
  // is the exact state it exists to refuse: *a reformatted or relocated table
  // makes this check pass without reading anything.* Six is the count in the
  // file today (5.1–5.6, one per story that owes a sitting), and Epic 3 and
  // Epic 4 both carry 7 against seven rows for the same reason. **A floor is
  // raised in the change that adds the row** — the only reason this one went
  // stale is that each story added its row and left the anchor alone.
  {
    epic: "5",
    rowPattern: /^\|\s*5\.\d+\s*\|/u,
    rowFloor: 6,
    closeStoryPath:
      "planning/epic-05-anomaly-detection/" +
      "story-07-the-rehearsal-the-sweep-and-the-epic-close/STORY.md",
  },
  // **Epic 6, added 2026-11-13 by Task 6.9.3's own close.** The epic reached
  // its close with this entry still missing, which is exactly the gap this
  // list's own comment names — a story that measured a constraint for its
  // epic's own close and never wrote it into the mechanism that enforces it.
  // One row exists (6.7), and it is waived rather than watched: Task 6.9.3
  // wrote the dated, owned waiver in the same change that adds this entry,
  // so the first run of `pnpm invariants` against this epic sees a waiver
  // already in place rather than a row the gate would otherwise refuse.
  {
    epic: "6",
    rowPattern: /^\|\s*6\.\d+\s*\|/u,
    rowFloor: 1,
    closeStoryPath:
      "planning/epic-06-market-topology/" +
      "story-09-the-rehearsal-the-sweep-and-the-epic-close/STORY.md",
  },
  // **Epic 7, added 2026-12-07 by Task 7.7.3 — and this is the first entry
  // added BEFORE the epic's own close rather than by it.** Epic 6 reached its
  // close with its entry still missing and Task 6.9.3 wrote it in the same
  // breath as the waiver it needed; Story 7.7's own `STORY.md` names that as a
  // lesson and says to register this epic "from this story, not after
  // discovering the gate cannot see it."
  //
  // **`rowFloor` is 4, and the fourth row was written in this change.** Three
  // rows existed before it (7.4, 7.5 and 7.6, each written at its own story's
  // Gate 2 close) and all three cover surfaces this epic DECORATES rather than
  // the pipeline it exists to build — the peer-highlight, cancellation, and
  // `/`'s list. Task 7.7.3 added the row for Stories 7.1–7.3's own
  // `Investigate` pipeline, labelled `7.1`, and raised the floor in the same
  // change: Epic 5's entry above is the recorded cost of not doing that, where
  // five of six rows could have been deleted with the anchor still passing.
  //
  // All four rows are **unwatched** as this lands, which the gate correctly
  // tolerates while this epic's close story is not yet marked complete —
  // whether the 7.1 row is taken or waived is Task 7.7.4's Gate 2 question,
  // and this entry is what will refuse the close if neither happens.
  {
    epic: "7",
    rowPattern: /^\|\s*7\.\d+\s*\|/u,
    rowFloor: 4,
    closeStoryPath:
      "planning/epic-07-deterministic-investigation-engine/" +
      "story-07-the-rehearsal-the-sweep-and-the-epic-close/STORY.md",
  },
];

/**
 * Is a rehearsal ledger row still unwatched? Returns why, or `null`.
 *
 * **Two shapes, because the file has produced two.** Epic 3's unwatched rows
 * were literally **empty** — every cell an em-dash or nothing — and the first
 * version of this predicate tested exactly that. Epic 4's seven unwatched rows
 * are **written but unwatched**: the Date column reads `**OPEN**` and every
 * prose cell is full, saying in detail what the sitting would need. Measured
 * 2026-10-12: all seven pass an empty-cells-only predicate, so parameterising
 * the epic without widening the predicate leaves the check green on the whole
 * of Epic 4.
 *
 * So the load-bearing clause is the one a re-implementer cannot avoid writing:
 * **a watched row carries the date it was watched on.** `**OPEN**`, a blank, an
 * em-dash, `TBD` and `pending` are then all unwatched without this function
 * having to know the file's current spelling for "not yet". The empty-cells
 * test is kept beside it rather than replaced, because a row can carry a date
 * and say nothing, and that is a different lie.
 *
 * ## The waiver, added 2026-10-13, and why it is not a hole
 *
 * This check's own argument for keying on the **epic close** is that the close
 * is "where the constraint must be cleared **or consciously waived**". It said
 * that from the day it was written and had no way to express the second half,
 * so the only available waiver was deleting the check or lying in the row —
 * and this repository has already recorded where that leads: *going red on a
 * constraint nobody can clear is how a check gets deleted.* Epic 3 closed with
 * Story 3.3's row empty for a reason the epic accepted, and nothing recorded
 * that as a decision.
 *
 * **A waived row is one whose Date cell reads `WAIVED YYYY-MM-DD` and which
 * carries a reason and an owner**, and it costs more to write than a watched
 * row rather than less. The three conjuncts are the point: a date, so a waiver
 * is a dated decision rather than a standing state; a stated **reason**, so
 * "we ran out of time" has to be typed rather than implied; and an **owner**,
 * so the obligation moves somewhere rather than evaporating. A bare `WAIVED`,
 * a `WAIVED` with no owner, an `**OPEN**` and an empty row all still fail.
 *
 * **And a waiver is printed by the run rather than passing silently** — see the
 * caller. A waiver nobody sees in the output is the hole; a waiver named in
 * every `pnpm invariants` run until somebody clears it is a standing
 * invitation to clear it.
 */
function unwatchedRehearsalRow(row) {
  const cells = row.split("|").slice(1, -1);
  const date = (cells[1] ?? "").trim();
  const account = cells.slice(1).map((cell) => cell.trim());
  const bare = date.replaceAll("*", "").trim();

  if (/^WAIVED\b/.test(bare)) {
    if (!/^WAIVED \d{4}-\d{2}-\d{2}/.test(bare)) {
      return `its date cell reads \`${date}\` — a waiver carries the date it was taken`;
    }

    const prose = account.slice(1).join(" ");

    if (!/\bOwner:/.test(prose)) {
      return `it is waived and names no \`Owner:\`, so the obligation has nowhere to go`;
    }

    if (prose.replace(/\s+/g, " ").length < 120) {
      return "it is waived and states no reason, so the decision is not recorded";
    }

    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}/.test(bare)) {
    return `its date cell reads \`${date}\` rather than a date`;
  }

  if (account.every((cell) => cell === "" || cell === "—")) {
    return "every cell after the story number is empty or an em-dash";
  }

  return null;
}

/** Is a rehearsal row a dated, owned waiver? Used only to REPORT it. */
function waivedRehearsalRow(row) {
  const cells = row.split("|").slice(1, -1);
  const bare = (cells[1] ?? "").trim().replaceAll("*", "").trim();

  return /^WAIVED \d{4}-\d{2}-\d{2}/.test(bare)
    ? { story: (cells[0] ?? "").trim(), on: bare }
    : null;
}

/**
 * Every epic directory that has stories on disk, as `{ epic, path, stories }`.
 *
 * The corpus for `every-story-states-one-dependency`, and the corpus is the
 * part that matters: a hard-coded list of four epics is green on the file
 * Epic 5 writes, which is this repository's own recorded failure (the first
 * `one-home-for-imperative-navigation` was four tokens over four directories
 * and passed on the next story's new directory). An epic joins this list by
 * acquiring a `story-NN-…` directory, which is a thing nobody can avoid doing.
 */
function epicsWithStories() {
  const planning = resolve(REPO_ROOT, "planning");

  return readdirSync(planning, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^epic-\d+-/.test(entry.name))
    .map((entry) => {
      const path = resolve(planning, entry.name);
      const stories = readdirSync(path, { withFileTypes: true })
        .filter(
          (story) => story.isDirectory() && /^story-\d+-/.test(story.name),
        )
        .map((story) => resolve(path, story.name, "STORY.md"));

      return {
        epic: String(Number(/^epic-(\d+)-/.exec(entry.name)[1])),
        name: entry.name,
        path,
        stories,
      };
    })
    .filter((epic) => epic.stories.length > 0);
}

/**
 * The `N.M` identifiers in a stated dependency that belong to `epic`.
 *
 * Trailing prose after an em-dash is cut first — a dependency is restated with
 * its history beside it (`4.8 — **re-ordered 2026-09-27**, see below`) and the
 * history is not part of the claim. What survives the cut is matched for
 * `N.M`; everything else (`nothing`, `—`, `Epic 3`) contributes nothing, which
 * is why the cross-epic conjunct below exists separately.
 */
function statedDependencies(text, epic) {
  const stated = text.split("—")[0];
  const found = new Set();

  for (const match of stated.matchAll(/\b(\d+)\.(\d+)\b/gu)) {
    if (match[1] === epic) found.add(`${match[1]}.${match[2]}`);
  }

  return found;
}

/** The `Epic N` numbers a stated dependency names, as a sorted list. */
function statedEpics(text) {
  return [
    ...new Set(
      [...text.split("—")[0].matchAll(/\bEpic\s+(\d+)\b/gu)].map(
        (match) => match[1],
      ),
    ),
  ].sort();
}

const RECORDED_BODIES = [
  { fixture: "bar-series/default", pattern: /2026-09-04T13:3[0-9]/u },
  { fixture: "securities/universe", pattern: /Agilent Technologies/u },
  { fixture: "bar-series/dense", pattern: /2026-08-31T13:3[0-9]/u },
  { fixture: "bar-series/uncovered", pattern: /2026-09-03T13:3[0-9]/u },
  { fixture: "bar-series/holiday-week", pattern: /2026-11-27T18:5[0-9]/u },
  { fixture: "bar-series/daily", pattern: /2026-06-12T04:00/u },
  { fixture: "bar-series/daily-year", pattern: /2025-09-11T04:00/u },
];

const INVARIANTS = [
  {
    id: "the-workspace-package-reaches-the-bundle",
    claim:
      "The frontend bundle contains a value that can only have come from " +
      "`@marketpulse/shared`, so the workspace dependency resolves through " +
      "the bundler and not only through `tsc`.",
    check() {
      // **This replaces a component — 2026-09-25, Task 4.1.4.**
      //
      // Story 1.4's render check sat on the landing route for five epics, and
      // the route file said in its own comment that the `@marketpulse/shared`
      // import in it was *the only thing proving the workspace dependency
      // resolves through the bundler as well as through `tsc`, and the two use
      // entirely different resolvers*. That sentence was the reason nobody
      // deleted a component gallery from the product's landing page.
      //
      // **Two things were wrong with it, and only the second matters.** It had
      // stopped being the *only* proof somewhere around Epic 2 — 27 files in
      // this application now carry a value import from that package. But
      // nothing ever **asserted** any of it, which is the half that counts: a
      // proof that depends on somebody keeping a demo alive is a claim, not a
      // mechanism.
      //
      // **The anchor is the live feed's own sentence**, and it is chosen
      // rather than convenient: `MARKET_FEED_DESCRIPTIONS` in
      // `packages/shared/src/market-provenance.ts` is its one home, and
      // `one-home-for-the-feed-words` below is what keeps it one — the name
      // matters, because `feed-words-in-a-renderer` is the BREAK that proves
      // that invariant rather than the invariant itself, and Task 4.1.5 found
      // this comment naming the wrong one. So a bundle
      // containing that sentence contains it **because shared was bundled** —
      // there is no second way for it to get there, which is the property an
      // anchor needs and a component never had.
      //
      // It is also a string this product would notice losing for its own
      // sake: it is the sentence that stops `IEX` implying every US exchange,
      // which is `CLAUDE.md`'s invariant 6 and `PRODUCT_SPEC.md` §7.1.
      //
      // What it does not prove is the same as what the render check did not
      // prove: that every export resolves, or that the types agree. It proves
      // the package is in the graph.
      const anchor =
        "Trades reported by the IEX exchange only \u2014 not the full US " +
        "consolidated tape.";
      const files = bundleFiles();

      if (!files.some((file) => file.text.includes(anchor))) {
        throw new InvariantFailure(
          "The live feed's honest sentence is not in the frontend bundle. " +
            "It is spelled once, in `packages/shared/src/market-provenance.ts`, " +
            "so either the workspace package stopped reaching the bundler — " +
            "which `tsc` cannot see, because it resolves through an entirely " +
            "different mechanism — or the sentence that stops `IEX` implying " +
            "every US exchange has been edited, which is `CLAUDE.md`'s " +
            "invariant 6 and a larger problem wearing the same symptom.",
        );
      }
    },
  },

  {
    id: "no-fixture-reaches-the-bundle",
    claim: "No recorded market body reaches the shipped frontend bundle.",
    check() {
      const files = bundleFiles();
      const leaked = [];

      for (const { fixture, pattern } of RECORDED_BODIES) {
        for (const file of files) {
          if (pattern.test(file.text)) {
            leaked.push(`${fixture} is in assets/${file.name}`);
          }
        }
      }

      if (leaked.length > 0) {
        throw new InvariantFailure(
          `A recorded market body is being served to every visitor:\n      ` +
            leaked.join("\n      "),
        );
      }
    },
  },

  {
    id: "one-home-for-the-density-breakpoint",
    claim:
      "The chart's density breakpoints are spelled once, in chart-density.ts.",
    check() {
      const path = resolve(CHART_DIR, "PriceChart.module.css");
      const text = readAnchored(path);

      if (text.includes("@media")) {
        throw new InvariantFailure(
          "PriceChart.module.css has a @media query. The density boundary " +
            "lives in market/chart-density.ts and the stylesheet keys on the " +
            "class it produces — a media query here is a second copy of a " +
            "number nothing compares.",
        );
      }
    },
  },

  {
    id: "three-dash-rhythms-and-they-differ",
    claim:
      "The session seam, the coverage edge and the reference rule are three " +
      "distinct rhythms, two of them in the shared stylesheet.",
    check() {
      const declarations = [];

      for (const name of ["PriceChart.module.css", "chart-marks.module.css"]) {
        const text = readAnchored(resolve(CHART_DIR, name));

        for (const match of text.matchAll(/stroke-dasharray:\s*([^;]+);/gu)) {
          declarations.push({ file: name, rhythm: match[1].trim() });
        }
      }

      if (declarations.length !== 3) {
        throw new InvariantFailure(
          `Expected 3 stroke-dasharray declarations, found ` +
            `${String(declarations.length)}: ` +
            declarations.map((d) => `${d.rhythm} (${d.file})`).join(", ") +
            ". A fourth is the duplication this check is about.",
        );
      }

      const shared = declarations.filter(
        (d) => d.file === "chart-marks.module.css",
      );

      if (shared.length !== 2) {
        throw new InvariantFailure(
          "The seam and the coverage edge have two consumers each and belong " +
            "in chart-marks.module.css; the reference rule has one and " +
            `belongs beside it. Found ${String(shared.length)} in the shared ` +
            "stylesheet rather than 2.",
        );
      }

      const rhythms = new Set(declarations.map((d) => d.rhythm));

      if (rhythms.size !== 3) {
        throw new InvariantFailure(
          "Two of the three dash rhythms are identical: " +
            declarations.map((d) => d.rhythm).join(" / ") +
            ". The coverage edge is legible only because it differs from the " +
            "seam it coincides with on most answers.",
        );
      }
    },
  },

  {
    id: "one-home-for-the-readout-reservation",
    claim: "Both readout strips reserve their height from one stylesheet.",
    check() {
      const needle = "min-height: var(--chart-readout-height)";
      const homes = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter((file) => file.text.includes(needle))
        .map((file) => relative(REPO_ROOT, file.path));

      if (homes.length === 0) {
        throw new InvariantFailure(
          `Nothing declares \`${needle}\`. The reservation is what stops a ` +
            "page jumping under the hand of somebody reading a number.",
        );
      }

      const expected = "chart-readout.module.css";

      if (homes.length !== 1 || !homes[0].endsWith(expected)) {
        throw new InvariantFailure(
          `\`${needle}\` should live only in ${expected}, and is in:\n      ` +
            homes.join("\n      ") +
            "\n      A third plot must compose that stylesheet rather than " +
            "restate it.",
        );
      }
    },
  },

  {
    id: "initiallycollapsed-stays-unused",
    claim: "`initiallyCollapsed` is honest API that no route seeds.",
    check() {
      const needle = "initiallyCollapsed";
      const users = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter((file) => file.text.includes(needle))
        .map((file) => relative(REPO_ROOT, file.path));

      if (users.length === 0) {
        throw new InvariantFailure(
          `\`${needle}\` is gone. This check guards a prop that exists and is ` +
            "deliberately unused; if it was removed on purpose, remove this " +
            "check in the same change.",
        );
      }

      const inRoutes = users.filter((path) =>
        path.startsWith("apps/frontend/src/routes/"),
      );

      if (inRoutes.length > 0) {
        throw new InvariantFailure(
          `A route seeds \`${needle}\`:\n      ` +
            inRoutes.join("\n      ") +
            "\n      That reintroduces the collapse-by-default Task 2.11.8 " +
            "declined, and nothing else would go red.",
        );
      }
    },
  },

  {
    id: "one-axis-behind-the-words-and-the-wash",
    claim:
      "The chart's text alternative and its uncovered wash count the same axis.",
    check() {
      const required = ["timeAxis", "positionOfInstant"];
      const missing = [];

      for (const name of ["chart-alternative.ts", "chart-geometry.ts"]) {
        const text = readAnchored(resolve(CHART_DIR, name));

        for (const symbol of required) {
          // A CALL, not a mention. Both of these files discuss both functions
          // at length in prose, so `includes(symbol)` would be satisfied by the
          // comments alone — and a check a comment can satisfy is not a check.
          const called = new RegExp(String.raw`\b${symbol}\(`, "u").test(text);

          if (!called) missing.push(`${symbol}() is never called in ${name}`);
        }
      }

      if (missing.length > 0) {
        throw new InvariantFailure(
          `Both files must derive from both functions. Missing:\n      ` +
            missing.join("\n      ") +
            "\n      A clause recomputed from elapsed time reports a gap " +
            "across a weekend the axis draws no width for, and the words then " +
            "disagree with the picture about a fact neither can check.",
        );
      }
    },
  },

  {
    id: "the-five-minute-ceiling-stays-derived",
    claim:
      "The cache's TTL is derived from the header's max-age rather than " +
      "spelled a second time.",
    check() {
      const path = resolve(REPO_ROOT, "apps/backend/src/series-cache.ts");
      const text = readAnchored(path);

      if (!/CLOSED_ANSWER_SECONDS\s*=\s*300\b/u.test(text)) {
        throw new InvariantFailure(
          "CLOSED_ANSWER_SECONDS is not 300 in series-cache.ts. If the " +
            "ceiling moved, move it here too — this check is the only thing " +
            "holding the two spellings together.",
        );
      }

      if (
        !/CLOSED_ANSWER_TTL_MS\s*=\s*CLOSED_ANSWER_SECONDS\s*\*\s*1_?000/u.test(
          text,
        )
      ) {
        throw new InvariantFailure(
          "CLOSED_ANSWER_TTL_MS is no longer derived from " +
            "CLOSED_ANSWER_SECONDS. Five minutes is the ceiling on how long " +
            "anything here serves an invalidated body, and it is spelled " +
            "twice — in the Cache-Control header and in the cache. Derivation " +
            "is what keeps them equal.",
        );
      }
    },
  },

  {
    id: "one-home-for-the-empty-explanation",
    claim:
      "Each of the four sentences explaining an empty plot is written in " +
      "exactly one source file.",
    check() {
      // The sentence moved out of `BarSeriesPanel` and into the plot on
      // 2026-09-14 (`VOLUME-AND-WINDOW.md` §78). **Moved, not copied**, and the
      // difference is not tidiness: `e2e/support/app.ts`'s `readable()` does not
      // filter `aria-hidden`, and two of the specs that locate a settled answer
      // by this phrase build their locator without `.first()`. A second copy
      // inside the Price region is a Playwright strict-mode failure — on CI, in
      // every spec, because CI's store holds 518 securities and zero bars so
      // every chart there is a correct `empty`.
      //
      // That is a six-minute round trip to discover and a grep to prevent.
      //
      // **Anchored on literals that must be FOUND**, not on ones that must be
      // absent: a check whose passing condition is "no matches" passes just as
      // happily when the string it looks for has been renamed, which is how one
      // of the original seven invariants rotted. If a sentence is reworded, this
      // check goes red and names its new home rather than going quiet.
      //
      // ## Four rather than one, since Task 2.14.6
      //
      // `PROVENANCE.md` §6 tells the two empty answers apart — *we hold nothing
      // for this security* and *we hold nothing in this window* — and there are
      // two plots under one axis, each naming its own subject. So the product
      // has four of these sentences, all four are located by the browser suite
      // or could be, and all four carry the same duplication hazard.
      //
      // **Two of them interpolate the symbol**, because naming the security is
      // the whole encoding of case one, so each is anchored on the longest
      // fragment a grep can see — and the two fragments are deliberately
      // distinct from each other. `No volume stored for ` would have been a
      // prefix of the window sentence, so the check could not have told the two
      // homes apart and would have stayed green with the sentence deleted.
      //
      // **Read through `withoutComments`**, for the reason
      // `one-home-for-the-coverage-phrase` learned first: these sentences are
      // quoted in prose in more than one file — `chart-alternative.ts` and
      // `series-announcement.ts` both explain why their own wording differs —
      // and a check a correct doc comment can trip is a check nobody can keep
      // green.
      const SENTENCES = [
        "No bars stored for this window.",
        "No volume stored for this window.",
        "No history stored for ",
        "No volume history stored for ",
      ];

      const expected =
        "apps/frontend/src/components/PriceChart/ChartVacancy.tsx";

      const files = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({ path, text: withoutComments(text) }));

      for (const sentence of SENTENCES) {
        const homes = files
          .filter(({ text }) => text.includes(sentence))
          .map(({ path }) => relative(REPO_ROOT, path));

        if (homes.length === 0) {
          throw new InvariantFailure(
            `No source file contains ${JSON.stringify(sentence)}. Either the ` +
              "sentence was reworded — in which case reword it here too, and " +
              "check the browser specs that match on it — or one of the two " +
              "empty answers stopped explaining itself, which is the defect " +
              "this guards.",
          );
        }

        if (homes.length > 1 || homes[0] !== expected) {
          throw new InvariantFailure(
            `${JSON.stringify(sentence)} should be written only in ` +
              `${expected}, and is in:\n      ` +
              homes.join("\n      ") +
              "\n      Two visible copies inside one region is a Playwright " +
              "strict-mode failure in every browser spec that locates a " +
              "settled answer by this phrase, and CI's store makes every " +
              "chart there an `empty`.",
          );
        }
      }
    },
  },

  {
    id: "one-home-for-the-coverage-phrase",
    claim:
      "The sentence saying how far a short answer reaches is written in one " +
      "source file, and nothing draws a second copy of it.",
    check() {
      // **The drift this prevents is the one Story 2.14 spends most of its
      // time on**, and it is invisible to every other instrument here: a
      // visible sentence and a spoken sentence about the same fact, written
      // separately, that agree on the day they are written and diverge on the
      // day one of them is reworded. Nothing renders both at once, no test that
      // reads one reads the other, and a reader who can see the screen never
      // hears the other copy.
      //
      // `PROVENANCE.md` §3.2 settled it as **one function, two readers**. This
      // is that arrangement as a grep.
      //
      // **There is one reader since 2026-09-16** — the drawn sentence came off
      // the rail and only the announcement's clause remains (§3.2's amendment)
      // — and the check is unchanged and still earns its place, for two
      // reasons that are easy to miss. It still catches somebody re-inlining
      // the phrase in the announcement, which is the edit `pnpm break
      // coverage-sentence-twice` performs and the one that looks like tidying
      // up a layering mistake. And its `homes.length === 0` branch is now the
      // *more* interesting half: with no drawn copy, the spoken clause is the
      // only thing telling a listener a short answer is short, and deleting it
      // would leave nothing on any channel.
      //
      // **Anchored on a literal that must be FOUND.** A "no second copy"
      // assertion passes just as happily when the phrase has been renamed,
      // which is how one of the original seven rotted.
      //
      // Read through `withoutComments`, because `chart-alternative.ts` quotes
      // this exact sentence in prose to explain why *its* coverage clause says
      // something different — which is the rule being honoured, not broken.
      const PHRASE = "of a window running to";

      const homes = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/frontend/src"),
      ).filter(
        ({ path, text }) =>
          !/\.(?:test|stories)\.tsx?$/u.test(path) &&
          withoutComments(text).includes(PHRASE),
      );

      const expected =
        "apps/frontend/src/components/BarSeriesPanel/series-facts.ts";

      if (homes.length === 0) {
        throw new InvariantFailure(
          `No source file contains ${JSON.stringify(PHRASE)}. Either the ` +
            "coverage sentence was reworded — in which case reword it here " +
            "too — or a partial answer stopped saying how far it reaches, " +
            "which is the only fact about a short answer the session-ordinal " +
            "axis cannot carry.",
        );
      }

      const paths = homes.map(({ path }) => relative(REPO_ROOT, path));

      if (paths.length !== 1 || paths[0] !== expected) {
        throw new InvariantFailure(
          `The coverage sentence should be written only in ${expected}, and ` +
            `is in:\n      ` +
            paths.join("\n      ") +
            "\n      A second copy is two vocabularies for one fact: the " +
            "rail and the announcement must read one function, or the screen " +
            "and the screen reader can come to disagree with nothing to " +
            "notice.",
        );
      }
    },
  },

  {
    id: "a-sector-named-on-a-route-carries-its-curation-date",
    claim:
      "Every route that renders a component naming a curated sector also " +
      "renders a source note, so the date that classification was last " +
      "checked is on the same screen as the sector it describes.",
    check() {
      // **AC 4's mechanism, and the reason it is one** (Story 5.1, Gate 1
      // decision 11). `classification.checkedOn` reads `2026-09-08` and has
      // not moved; `UNIVERSE.md` §5's drift table names Epic 5 by name —
      // *"Epic 5 compares it against the wrong benchmark … indefinitely, and
      // correctly-looking"* — and the **visible date is the only mitigation**
      // this product has for a sector that went stale. A security moved
      // between sectors by its issuer is compared against the wrong benchmark
      // for ever, and nothing about the screen looks wrong.
      //
      // The original criterion read *visible wherever a sector is named*,
      // which a reader took to mean a date beside every sector label. The
      // owner amended it on 2026-10-13: the source note already carries the
      // date once per screen, ADR 0029's one-home rule forbids a second copy,
      // and what was actually owed was a check that the two cannot be
      // separated. This is that check.
      //
      // **Both halves are DERIVED rather than listed**, which is the clause a
      // re-implementer cannot avoid writing. The sector-naming set is every
      // component whose own text reaches `SECTOR_LABELS` or `SECTOR_ETFS` —
      // so a new region drawing a sector is covered on the day it is written,
      // and a hard-coded list would have been green on it. And the note is any
      // component whose name ends `SourceNote`, because there are two of them
      // (`SourceNote` on the security page, `OverviewSourceNote` on `/`) and
      // naming either one would make this check a fact about one route.
      const componentsDir = resolve(REPO_ROOT, "apps/frontend/src/components");
      const routesDir = resolve(REPO_ROOT, "apps/frontend/src/routes");

      const shipped = (file) =>
        !/\.(?:test|stories)\.tsx?$/u.test(file.path) &&
        /\.tsx$/u.test(file.path);

      // **One hop of resolution, because the constants are not where the
      // component is.** `RelativePerformance.tsx` and `SectorPerformance.tsx`
      // both draw a benchmark and neither mentions `SECTOR_ETFS`: the pairing
      // is resolved in `src/market/`, which is `one-pairing-of-a-sector-and-
      // its-benchmark`'s whole point. So the set is built from the modules
      // that read the constants, through the identifiers they export, to the
      // components that use one.
      const sectorExports = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/frontend/src/market"),
      )
        .filter(
          ({ path, text }) =>
            /\.ts$/u.test(path) &&
            !/\.test\.ts$/u.test(path) &&
            /\bSECTOR_(?:LABELS|ETFS)\b/u.test(withoutComments(text)),
        )
        .flatMap(({ text }) =>
          [
            ...withoutComments(text).matchAll(
              /^export\s+(?:async\s+)?(?:function|const)\s+(\w+)/gmu,
            ),
          ].map((match) => match[1]),
        );

      const namesASector = sourceFilesUnder(componentsDir)
        .filter(shipped)
        .filter(({ text }) => {
          const body = withoutComments(text);
          return (
            /\bSECTOR_(?:LABELS|ETFS)\b/u.test(body) ||
            sectorExports.some((name) =>
              new RegExp(`\\b${name}\\b`, "u").test(body),
            )
          );
        })
        .map(({ path }) => basename(path, ".tsx"));

      // **Anchored on a member that must be FOUND.** An assertion that every
      // route carrying a sector also carries a note passes just as happily
      // when the set is empty — which is what a rename of the two shared
      // constants would produce, silently, leaving the date detached from
      // every sector in the product.
      if (!namesASector.includes("RelativePerformance")) {
        throw new InvariantFailure(
          "`RelativePerformance` no longer reads `SECTOR_LABELS` or " +
            "`SECTOR_ETFS`, so this check can no longer see the region it was " +
            "written for. Either the benchmark is being resolved somewhere " +
            "else — in which case widen the pattern — or the region stopped " +
            "naming a sector, which is AC 3 rather than this one.\n      " +
            `Found: ${namesASector.join(", ") || "nothing at all"}`,
        );
      }

      const detached = sourceFilesUnder(routesDir)
        .filter(shipped)
        .filter(({ text }) => {
          const body = withoutComments(text);
          const draws = namesASector.some((component) =>
            new RegExp(`<${component}\\b`, "u").test(body),
          );
          return draws && !/<\w*SourceNote\b/u.test(body);
        })
        .map(({ path }) => relative(REPO_ROOT, path));

      if (detached.length > 0) {
        throw new InvariantFailure(
          `${String(detached.length)} route(s) name a curated sector and ` +
            "render no source note:\n      " +
            detached.join("\n      ") +
            "\n      A sector on this product's screens is OUR classification " +
            "rather than market data, it was last checked on a date that has " +
            "not moved, and a security its issuer has re-sectored is compared " +
            "against the wrong benchmark indefinitely and correctly-looking. " +
            "The date is the only mitigation and it has to be on the same " +
            "screen.",
        );
      }
    },
  },

  {
    id: "one-home-for-the-cap-weighting-clause",
    claim:
      "The clause saying a benchmark ETF is capitalisation-weighted is " +
      "written in exactly one source file, and both regions that state it " +
      "read that one string.",
    check() {
      // **Two regions state this clause and they are 600 px apart on two
      // different screens**, which is exactly the shape that drifts: `Sector
      // performance` on `/` says it of eleven rows, and `Relative performance`
      // on `/securities/:symbol` says it of two references (Task 5.1.3). The
      // sentences around it legitimately differ — eleven rows against two
      // named references — and the **invariant** inside them is one fact: a
      // benchmark fund is capitalisation-weighted, so its move is not the
      // average of its members' moves.
      //
      // So the repair that was taken is a split constant rather than a shared
      // sentence, and this is the half of it that cannot be honoured by
      // discipline. A second author writing the second region writes the
      // clause out, it agrees on the day it is written, and the day somebody
      // corrects one of them the two screens make different claims about the
      // same fund with nothing to notice. `BarSeriesPanel` shipped exactly
      // that for two years with a feed line a hundred pixels above the
      // surface that owned the fact.
      //
      // **Anchored on a literal that must be FOUND**, for
      // `one-home-for-the-coverage-phrase`'s reason: an assertion that
      // nothing has a second copy passes just as happily when the clause has
      // been reworded out of existence, and then neither region states the
      // caveat its own story is named for.
      //
      // Read through `withoutComments`, because both regions' docblocks
      // discuss the clause at length — and this file's own prose above quotes
      // it twice.
      const CLAUSE = "capitalisation-weighted, not the average of its members";

      const homes = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/frontend/src"),
      ).filter(
        ({ path, text }) =>
          !/\.(?:test|stories)\.tsx?$/u.test(path) &&
          withoutComments(text).includes(CLAUSE),
      );

      const expected = "apps/frontend/src/market/sector-performance.ts";

      if (homes.length === 0) {
        throw new InvariantFailure(
          `No source file contains ${JSON.stringify(CLAUSE)}. Either the ` +
            "clause was reworded — in which case reword it here too — or " +
            "both ranked surfaces stopped saying what their reference " +
            "actually is, which is the one caveat a reader needs to know " +
            "that a mega-cap is largely being compared with itself.",
        );
      }

      const paths = homes.map(({ path }) => relative(REPO_ROOT, path));

      if (paths.length !== 1 || paths[0] !== expected) {
        throw new InvariantFailure(
          `The weighting clause should be written only in ${expected}, and ` +
            "is in:\n      " +
            paths.join("\n      ") +
            "\n      Two copies is two claims about one fund, on two " +
            "screens, which agree today and diverge the day either is " +
            "corrected. `CAP_WEIGHTED_CLAUSE` is the home and both footers " +
            "interpolate it.",
        );
      }
    },
  },

  {
    id: "one-apostrophe-in-the-product-voice",
    claim:
      "Every apostrophe a reader sees is the typographic one, so two " +
      "sentences on one screen are not set in two typefaces' worth of " +
      "punctuation.",
    check() {
      // **Found by looking at the screen, and invisible from anywhere else**
      // (Task 2.14.7). With the backend unreachable, `/securities/NVDA` drew
      // *Nothing answered at the service’s address* four inches under *How
      // unusual this security's behaviour is right now* — one curly, one
      // straight, in the same size and colour. The same sentence existed twice
      // in the tree, once each way: `BackendIndicator`'s *the service's
      // address* against `UniverseTable`'s *the service’s address*.
      //
      // Nothing mechanical could see it. It typechecks, it lints, it renders,
      // and every assertion about it matched whichever glyph the spec was
      // written with. This product already sets curly double quotes (search's
      // *No security matches “NVDA”*), em dashes and a real ellipsis, so the
      // house style was settled and only the apostrophes had escaped it.
      //
      // **Scoped to what renders.** `.tsx` under `components/` and `routes/`,
      // which is every file that returns markup — **stories included**, which
      // is the one place this check departs from the others of its shape. The
      // workshop is where a person reviews the language side by side, and nine
      // of the fourteen straight apostrophes in the tree were in story captions
      // and in copy the stories quote from the product. Excluding them would
      // have left the grid a reviewer reads set in both.
      //
      // Deliberately not `.ts`: the one straight apostrophe left is in
      // `market/bar-series-view.ts`'s `console.error`, which is written for a
      // developer reading a devtools panel and is not the product's voice.
      // Curated company names — *Domino's Pizza Inc* — are backend data and
      // are outside this directory entirely, which is the right side of the
      // line: they are what a vendor calls itself, not something we wrote.
      const RENDERERS = [
        resolve(REPO_ROOT, "apps/frontend/src/components"),
        resolve(REPO_ROOT, "apps/frontend/src/routes"),
      ];

      const offenders = RENDERERS.flatMap((directory) =>
        sourceFilesUnder(directory)
          .filter(({ path }) => /\.tsx$/u.test(path))
          .filter(({ path }) => !/\.test\.tsx$/u.test(path))
          .flatMap(({ path, text }) =>
            [
              ...withoutComments(text).matchAll(
                /"([^"\\\n]*[a-z]'[a-z][^"\\\n]*)"/gu,
              ),
            ].map((match) => `${relative(REPO_ROOT, path)}: ${match[1]}`),
          ),
      );

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `A straight apostrophe in a rendered string:\n      ` +
            offenders.join("\n      ") +
            "\n      This product sets ’, and a screen that mixes the two " +
            "reads as two documents pasted together. Only a person looking " +
            "at the page can see it, which is why it is a check.",
        );
      }
    },
  },
  {
    id: "search-and-the-universe-share-no-words",
    claim:
      "Search and the tracked universe describe one failure on one screen, " +
      "and no clause of either appears in the other.",
    check() {
      // **The rule was written in 2026-09-11 and broken in the same file**
      // (`SecuritySearch.tsx`'s `hintFor` header; the breaches are recorded
      // there). Task 2.14.7 found both by producing the state and reading the
      // screen, and this check exists because neither was reachable any other
      // way: a browser locator sees *one* node for a clause that sits inside a
      // longer sentence, and sees two different strings where one says *a
      // service starting up* and the other *a service that is starting up*.
      //
      // Search and the table render from **one fetch**, so every failure of it
      // puts both surfaces on screen at the same moment, inches apart. The rule
      // this enforces is `PROVENANCE.md` §12's, and it is narrower than *say it
      // once*: the **cause** belongs to the surface that owns the data, and the
      // **prospect** is owed by both — search's hint is the input's
      // `aria-describedby` and has to stand alone for a listener who never
      // reaches the table. What neither may do is say it in the other's words.
      //
      // **Four words, measured across both trees rather than argued.** The
      // first version of this check used six, from reasoning rather than
      // measurement, and went green on the tree it was written to catch —
      // `CLAUDE.md`'s *a tolerance is measured, never argued*, and *a break
      // that does not go red is not evidence the check works*, both arriving
      // in one afternoon. What the measurement says, over the historical tree
      // and the repaired one:
      //
      //   6 — neither breach fires. `starting up looks exactly like this` is
      //       six words but the two copies differ by *that is*, so no window
      //       of six is shared.
      //   5 — only `would produce the same answer` fires.
      //   4 — both breaches fire, and the repaired tree is clean.
      //   3 — `holds no securities` fires, and that is two surfaces sharing a
      //       vocabulary rather than a sentence.
      //
      // So four is the only window that fails the real duplication and passes
      // the real tree, and the two neighbours are recorded so the next person
      // to reach for this number can see what is either side of it.
      const WINDOW = 4;

      // **A headline names the failure and both surfaces must; a cause or a
      // prospect explains it and only one may.** That distinction is the whole
      // of the rule, and the cheapest honest way to draw it turns out to be a
      // length: the table's four headlines are 33–48 characters (*The tracked
      // universe could not be read.*) and its causes and prospects are 60–115.
      // Search legitimately repeats a headline — a reader told search is
      // unavailable is owed the name of the thing that is — and may not repeat
      // the explanation or the prospect, because the table owns the fetch and
      // the control.
      //
      // The cut is stated rather than tuned: if a fifth failure arrives with a
      // 60-character headline this check goes red on correct copy, and the
      // repair then is to name the two halves in the source rather than to
      // raise the number.
      const SEARCH = {
        path: "apps/frontend/src/components/SecuritySearch/SecuritySearch.tsx",
        shortest: 24,
      };

      const UNIVERSE = {
        path: "apps/frontend/src/components/UniverseTable/UniverseTable.tsx",
        shortest: 55,
      };

      // Whole sentences only, and from **string literals** rather than from the
      // file: JSX text and identifiers would put `securities tracked` and every
      // sector name into the comparison, which is two surfaces sharing a
      // vocabulary rather than sharing a sentence.
      const clausesIn = ({ path, shortest }) => {
        const text = withoutComments(readAnchored(path));
        // **Single-line literals only.** A `[^"]` class matches a newline, so
        // the first version of this matched from one string's opening quote to
        // another's, swallowed forty lines of JSX between them and reported
        // `view securitiesview string switch view state` as a shared clause —
        // a check that goes red on two files that merely both switch on a union.
        const literals = [...text.matchAll(/"([^"\\\n]+)"/gu)]
          .filter((match) => match[1].length >= shortest)
          .map((match) => match[1])
          .filter(
            (literal) => / [a-z]/u.test(literal) && !/[<>{}]/u.test(literal),
          );

        const windows = new Map();

        for (const literal of literals) {
          const words = literal
            .toLowerCase()
            .replace(/[^a-z0-9 ]/gu, " ")
            .split(/\s+/u)
            .filter(Boolean);

          for (let at = 0; at + WINDOW <= words.length; at += 1)
            windows.set(words.slice(at, at + WINDOW).join(" "), literal);
        }

        return windows;
      };

      const search = clausesIn(SEARCH);
      const universe = clausesIn(UNIVERSE);

      const shared = [...search.keys()].filter((phrase) =>
        universe.has(phrase),
      );

      if (shared.length > 0) {
        throw new InvariantFailure(
          `Search and the tracked universe both write:\n      ` +
            shared
              .map(
                (phrase) =>
                  `${JSON.stringify(phrase)}\n        search:   ${JSON.stringify(search.get(phrase))}\n        universe: ${JSON.stringify(universe.get(phrase))}`,
              )
              .join("\n      ") +
            "\n      One fetch feeds both, so both are on screen for one " +
            "failure, inches apart. Both are entitled to say whether waiting " +
            "helps — search's hint is the input's description and has to " +
            "stand alone for a listener who never reaches the table — but " +
            "neither may say it in the other's words. See PROVENANCE.md §12.",
        );
      }
    },
  },
  {
    id: "every-spec-named-in-the-suite-exists",
    claim:
      "A browser spec named in the suite's own prose or comments is a file " +
      "that exists.",
    check() {
      // **A rename breaks this graph silently, and it did** (Task 3.3.6). The
      // e2e package cross-references itself heavily — one spec explaining what
      // another owns is how `e2e/README.md`'s "one failure, one surface" rule
      // stays legible — and **31 distinct spec filenames** are named across it
      // with nothing resolving any of them. Renaming
      // `market-feed-degrades.spec.ts` to `market-connection.spec.ts` left a
      // comment pointing at a file that no longer existed, and every check in
      // this repository stayed green.
      //
      // `pnpm links` is the precedent and deliberately not the answer: it
      // resolves relative **Markdown links**, and these are backticked
      // filenames in TypeScript comments.
      //
      // **Scoped to `e2e/` on purpose.** A task file under `planning/` records
      // what was true when it was written, and `CLAUDE.md` is explicit that
      // correcting those destroys the record — so a check that forced a rename
      // through history would be worse than the defect. This directory is code
      // and its own README: both describe the tree as it is now.
      const SPEC_DIRECTORIES = ["e2e/specs", "e2e/specs-deployed"];

      const shipped = new Set(
        SPEC_DIRECTORIES.flatMap((directory) =>
          readdirSync(resolve(REPO_ROOT, directory)).filter((name) =>
            name.endsWith(".spec.ts"),
          ),
        ),
      );

      if (shipped.size === 0) {
        throw new InvariantFailure(
          `No specs under ${SPEC_DIRECTORIES.join(" or ")} — have they moved? ` +
            "A check that finds nothing to check looks exactly like one that " +
            "passes.",
        );
      }

      const named = [];

      const walk = (path) => {
        for (const entry of readdirSync(path, { withFileTypes: true })) {
          const child = resolve(path, entry.name);
          if (entry.name === "test-results" || entry.name === "node_modules") {
            continue;
          }
          if (entry.isDirectory()) {
            walk(child);
            continue;
          }
          if (!/\.(?:tsx?|md)$/u.test(entry.name)) continue;

          const text = readFileSync(child, "utf8");
          for (const [, name] of text.matchAll(
            /`(?:[a-z0-9-]+\/)?([a-z0-9-]+\.spec\.ts)`/gu,
          )) {
            named.push({ name, in: relative(REPO_ROOT, child) });
          }
        }
      };

      walk(resolve(REPO_ROOT, "e2e"));

      const missing = named.filter(({ name }) => !shipped.has(name));

      if (missing.length > 0) {
        throw new InvariantFailure(
          "Named in the suite and not on disk:\n      " +
            missing
              .map(({ name, in: where }) => `${name} — named in ${where}`)
              .join("\n      ") +
            "\n      A spec that explains what another one owns is how this " +
            "suite stays legible, and a rename that leaves the reference " +
            "behind is invisible to every other check here.",
        );
      }
    },
  },
  {
    id: "one-home-for-the-socket",
    claim:
      "One module in the frontend opens the market socket and knows its " +
      "address; nothing else in the application does either.",
    check() {
      // **`api-client.ts` is the only file that calls `fetch`, and a socket is
      // a second network boundary** (Task 3.3.4). The rule is the same and so
      // is the reason: a second place that knows the address is a second place
      // that can be pointed at the wrong one, and a second place that opens a
      // socket is a connection nothing above it is holding state for.
      //
      // Two literals, because there are two ways to break it — spelling the
      // address, and constructing the socket.
      const TRANSPORT = "apps/frontend/src/market/market-stream-client.ts";

      const LITERALS = ["MARKET_STREAM_PATH", "new WebSocket("];

      // **Through `withoutComments`, for the reason the feed words are**: this
      // repository discusses its own seams at length in prose, and a check a
      // doc comment can trip is a check nobody can keep green.
      const shipped = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({ path, text: withoutComments(text) }));

      for (const literal of LITERALS) {
        const homes = shipped
          .filter(({ text }) => text.includes(literal))
          .map(({ path }) => relative(REPO_ROOT, path));

        if (homes.length === 0) {
          throw new InvariantFailure(
            `No shipped frontend file contains ${JSON.stringify(literal)}. ` +
              `The market socket's transport is ${TRANSPORT}; if it moved, ` +
              "move this check with it — a grep that matches nothing looks " +
              "exactly like a grep that passes.",
          );
        }

        if (homes.length !== 1 || homes[0] !== TRANSPORT) {
          throw new InvariantFailure(
            `${JSON.stringify(literal)} should appear only in ${TRANSPORT}, ` +
              "and is in:\n      " +
              homes.join("\n      ") +
              "\n      A second place that knows the socket's address is a " +
              "second place that can be pointed at the wrong one, and a " +
              "second place that opens one is a connection nothing above it " +
              "holds state for.",
          );
        }
      }
    },
  },
  {
    id: "the-send-instant-is-not-a-clock",
    claim:
      "Neither of the wire's process clocks — `sentAt` and `computedAt` — is " +
      "read by any liveness or staleness rule, on either side of the socket. " +
      "They are third and fourth clock readings, for measurement and for " +
      "dating an aggregate.",
    check() {
      // **Task 3.6.4 put a server-stamped instant on every frame** so that
      // `PRODUCT_SPEC.md` §28's p95 could be taken at all, and the constraint
      // that travelled with it (`docs/GAPS.md` entry 12, ADR 0033) is that it
      // must never reach `feed-liveness.ts`.
      //
      // The reason is a measured defect rather than a taste: `STREAM-SEAM.md`
      // §3 records that the 165 s disconnection threshold is monotonic and
      // the 60 s staleness threshold is wall clock, and that using one for
      // both made `stale` unreachable — silently, with every test green. A
      // server's wall clock read on a browser's machine is a THIRD reading,
      // and it is worse than either for a threshold: it is skew as readily as
      // latency, so a rule keyed on it fires on a viewer whose clock is a
      // minute out and never on a feed that has stopped.
      //
      // Three files, because the rule has one home and two adapters — the
      // shared rule, the backend's collapse of a vendor handshake into it,
      // and the browser's derivation of the chrome's word from it. Read
      // through `withoutComments`, because the field is discussed in prose in
      // at least one of them.
      const GUARDED = [
        "packages/shared/src/feed-liveness.ts",
        "apps/backend/src/stream-connection.ts",
        "apps/frontend/src/market/live-feed.ts",
      ];

      // **Two words since 2026-09-26 (Task 4.2.4), and the second is the one
      // with a live defect behind it.** `computedAt` says when the overview
      // aggregate was TRUE, and it is worse than `sentAt` for a threshold
      // rather than merely as bad: the frame is rebuilt on connect, on
      // subscribe and on every applied batch, so it moves whenever a browser
      // opens a tab. A staleness rule keyed on it would read a **dead feed as
      // `LIVE`** for as long as the gateway kept recomputing — the exact
      // inversion the 60 s rule exists to prevent, and it is also why the
      // browser's `observedIn` returns `NOTHING_OBSERVED` for an overview.
      //
      // Both words are one list because they are one rule: a clock reading
      // about THIS PROCESS is never evidence about the MARKET.
      //
      // ## The field this list PERMITS, written down 2026-10-12 (Task 4.7.11)
      //
      // `observedAt` is the only wire instant a liveness rule may read, and
      // until this note nothing said so in either direction. It is **a bar's
      // own `startsAt`** — stamped by the market rather than by any process —
      // which is why `feedStatusFrom`'s 60 s wall-clock arm reads it and why
      // all three files below mention it legitimately. Two mechanics travel
      // with the permission: it is the **start** of the interval a bar
      // describes, so anything comparing it to now adds
      // `OBSERVATION_INTERVAL_MS` (Task 3.3.4's defect, met again by Task
      // 4.7.4 one surface over), and it is **absent** when nothing has been
      // observed, which is why `feedStatusFrom` returns `stale` on absence
      // rather than inventing a now.
      //
      // **What is deliberately unguarded, and it is a `docs/GAPS.md` entry:**
      // the aggregate's `observedAt` is the same FIELD NAME folded over 518
      // securities, so a grep cannot tell the per-security observation
      // instant this rule is built on from the universe-wide one it must not
      // be. Story 4.7 refused feeding the aggregate's instant into
      // `feedStatusFrom` with a measurement (it would make every gated run
      // and every no-provider deployment read `stale` during a session, and
      // make `/`'s connection word computed over 518 securities while
      // `/securities/:symbol`'s is computed over one). Nothing mechanical
      // holds that refusal; this comment is the record.
      const CLOCKS = [
        {
          word: "sentAt",
          what:
            "the send instant. It is a measurement field (Task 3.6.4, ADR " +
            "0033) and a server clock read on a browser's machine, so it is " +
            "skew as readily as latency",
        },
        {
          word: "computedAt",
          what:
            "the aggregate's own instant (Task 4.2.4). It moves every time " +
            "the gateway rebuilds the overview — once per applied batch, and " +
            "on a cold start also on connect and subscribe (Task 4.7.3 " +
            "narrowed those two to a served memo on 2026-10-10) — so a rule " +
            "keyed on it reports a dead feed as live",
        },
      ];

      for (const path of GUARDED) {
        const text = withoutComments(
          readFileSync(resolve(REPO_ROOT, path), "utf8"),
        );
        for (const { word, what } of CLOCKS) {
          if (text.includes(word)) {
            throw new InvariantFailure(
              `${path} reads \`${word}\` — ${what}. It must not become a ` +
                "clock a status is derived from: `STREAM-SEAM.md` §3 is what " +
                "happened last time two clocks were merged (ADR 0033).",
            );
          }
        }
      }
    },
  },
  {
    id: "one-home-for-the-feed-words",
    claim:
      "The words for a market feed, and for the connection behind it, are " +
      "written once in the shipped vocabulary and never in a renderer.",
    check() {
      // **`PRODUCT_SPEC.md` §7.1 and invariant 6, as a grep** — and it guards
      // both directions of Story 2.14's acceptance criterion 2, which is why
      // it takes two literals rather than one:
      //
      //  - `All US exchanges` is the most coverage-claiming string in the
      //    product. Since Task 2.14.3 it reaches the *page* rather than only
      //    the chrome. A renderer writing those four words itself is a claim of
      //    full US coverage that no vocabulary decided.
      //  - the IEX sentence is the same hazard in the other direction: a
      //    disclaimer copied onto a surface whose bars are the consolidated
      //    tape disclaims coverage the plan actually has, and criterion 2 read
      //    literally asks for exactly that mistake.
      //
      // Both live in `MARKET_FEED_DESCRIPTIONS`, and every renderer reads
      // `.label` / `.sentence` from there. The check is that they are the only
      // spellings.
      //
      // **Read through `withoutComments`**, because at least four shipped
      // files discuss these words at length in prose — `BarSeriesPanel` and
      // `chart-alternative` both name them in doc comments, correctly — and a
      // check a comment can trip is a check nobody can keep green.
      const FEED_VOCABULARY = "packages/shared/src/market-provenance.ts";

      // **The connection words joined this check in Task 3.3.3**, and they are
      // a second home rather than an extension of the first: *which venues are
      // in these numbers* and *is data arriving right now* are two facts that
      // fail independently, so they are two records — Task 1.12.4's
      // two-indicators argument, applied a fourth time.
      //
      // What is guarded is the **sentences** and the one multi-word label. The
      // connection labels themselves are `live` / `stale` / `disconnected`,
      // which are the union's own members and appear legitimately in every
      // file that switches on a `FeedStatus`; a grep for those would be a check
      // nobody can keep green, and a renderer writing `live` has not invented a
      // claim the way a renderer writing a sentence has.
      const CONNECTION_VOCABULARY = "packages/shared/src/feed-words.ts";

      const LITERALS = [
        { literal: "All US exchanges", home: FEED_VOCABULARY },
        {
          literal: "Trades reported by the IEX exchange only",
          home: FEED_VOCABULARY,
        },
        { literal: "not configured", home: CONNECTION_VOCABULARY },
        {
          literal: "No market-data provider is configured.",
          home: CONNECTION_VOCABULARY,
        },
        {
          literal: "Connected, but no new data has arrived.",
          home: CONNECTION_VOCABULARY,
        },
        {
          literal:
            "The live feed is not connected. Prices shown are the last known.",
          home: CONNECTION_VOCABULARY,
        },
        // **`Replaying a past session. Not the live market.` left this list on
        // 2026-09-21 by ceasing to exist** (Task 3.4.9), and the check is what
        // made that deliberate rather than quiet: deleting the string turned
        // this invariant red with *no shipped source file writes it*.
        //
        // It was removed because the moment the feed cell beside it became
        // reachable, the pair read `Real bars from a past US session,
        // replayed. Not the live market.` three words from `Replaying a past
        // session. Not the live market.` — **a shared four-word run**, which
        // is the defect `search-and-the-universe-share-no-words` guards one
        // surface over. `REPLAYING` now carries no sentence, which is what
        // `LIVE` does and what the canvas drew.

        // **Task 3.4.6's two, and they are the same hazard one surface in.**
        // `pre-market` and `after-hours` are claims about *when a price is
        // from*, derived from the bar's own instant against the calendar —
        // §7.7 measured that **nothing on the frame distinguishes** an
        // extended-hours bar, so the words are entirely ours and a renderer
        // writing one is a claim no vocabulary decided. Stories 3.6, 3.8 and
        // 3.9 consume them, which is what makes a second spelling expensive
        // rather than untidy.
        { literal: "pre-market", home: CONNECTION_VOCABULARY },
        { literal: "after-hours", home: CONNECTION_VOCABULARY },
      ];

      // The corpus is `shippedSourceFiles`' since Task 4.2.7 — this check
      // built it inline and was the only one that walked, which is how its
      // two array-driven neighbours went unnoticed.
      const shipped = shippedSourceFiles();

      for (const { literal, home: VOCABULARY } of LITERALS) {
        const homes = shipped
          .filter(({ text }) => text.includes(literal))
          .map(({ path }) => relative(REPO_ROOT, path));

        if (homes.length === 0) {
          throw new InvariantFailure(
            `No shipped source file writes ${JSON.stringify(literal)}. The ` +
              `feed vocabulary lives in ${VOCABULARY}; if the words changed, ` +
              "change them here too — and read §7.1 first, because both of " +
              "these are claims about which venues are in a number.",
          );
        }

        if (homes.length !== 1 || homes[0] !== VOCABULARY) {
          throw new InvariantFailure(
            `${JSON.stringify(literal)} should be written only in ` +
              `${VOCABULARY}, and is in:\n      ` +
              homes.join("\n      ") +
              "\n      A renderer with its own words for a feed is a claim " +
              "about market coverage that no vocabulary decided, which is " +
              "the defect invariant 6 exists for.",
          );
        }
      }
    },
  },

  {
    id: "the-live-stream-has-a-consumer",
    claim:
      "The process feeds live observations into the current market state, " +
      "rather than discarding them.",
    check() {
      const path = resolve(REPO_ROOT, "apps/backend/src/index.ts");
      const text = readAnchored(path);

      // **This repository has shipped this exact defect three times**, and
      // every one had `pnpm verify` green throughout: Story 3.2's three
      // implementations with no construction site, Task 3.4.3's three
      // implementations constructed and none self-driving, Task 3.4.9's
      // published grid row nothing could reach. Each is *something that exists
      // in one layer and cannot be reached from the next*.
      //
      // The current market state is the fourth candidate: a module with a full
      // unit suite that passes whether or not the process ever calls it. So
      // the check is on the WIRING rather than on the object.
      // **Updated by Task 3.5.2 rather than deleted.** That task collapsed two
      // subscriptions into one and moved the wiring inside this same file, so
      // the grep still holds — but the expression it looks for changed shape,
      // and a check whose subject moved must be re-read rather than assumed.
      if (!text.includes("currentMarketState.observe(")) {
        throw new InvariantFailure(
          "index.ts does not feed the market stream into the current market " +
            "state. Before Task 3.5.1 this line read `onObservations: () => " +
            "undefined` and every observation was discarded — a unit suite " +
            "over the state object passes either way, which is what makes " +
            "this invisible.",
        );
      }

      if (/onObservations:\s*\(\)\s*=>\s*undefined/.test(text)) {
        throw new InvariantFailure(
          "index.ts is discarding live observations again.",
        );
      }
    },
  },

  {
    id: "the-store-takes-what-is-true-not-what-is-news",
    claim:
      "`index.ts` hands the live bar writer the TRACKED list, not the applied one.",
    check() {
      // **The two lists have different owners, and one line decides which
      // reader gets which** (Task 3.8.7). `currentMarketState.observe` drops a
      // revision for a minute already passed — correctly, because applying it
      // would walk the latest observation backwards and every reader would see
      // the price jump. That is a statement about what is NEWS. It is not a
      // statement about what is TRUE, and §14.1 measured 35.3% of revisions
      // changing the close.
      //
      // Story 3.5's close put the consequence in terms worth repeating: if the
      // store does not get them, this product's stored history is permanently
      // and knowably wrong for a fraction of bars **and nothing will ever
      // report it**, because the frame that would have corrected it was
      // dropped a story earlier.
      //
      // A grep rather than a test because `index.ts` is the process: no runner
      // instruments a spawned child, so this wiring is at 0% coverage by
      // construction and the only mechanical guard is the text.
      const path = resolve(REPO_ROOT, "apps/backend/src/index.ts");
      const text = readAnchored(path);

      if (!text.includes("liveBarWriter.store(observed.tracked)")) {
        throw new InvariantFailure(
          "index.ts does not hand the live bar writer `observed.tracked`. " +
            "If it is handing it `observed.applied`, every revision for a " +
            "minute the live path has already moved past is dropped on the " +
            "floor and the store is quietly wrong for those bars.",
        );
      }

      if (!text.includes("gateway.publishObservations(observed.applied)")) {
        throw new InvariantFailure(
          "index.ts does not broadcast `observed.applied`. A browser must " +
            "never receive an observation the current market state rejected " +
            "(Task 3.5.2).",
        );
      }
    },
  },

  {
    id: "one-subscriber-on-the-upstream-socket",
    claim: "Shipped serving code subscribes to the market stream exactly once.",
    check() {
      // **Two subscribers is not untidy, it is two policies** (Task 3.5.2).
      // `market-gateway.ts` used to subscribe alongside `index.ts` and
      // broadcast the RAW batch, while the current market state drops a
      // revision for a minute already passed so the latest observation never
      // walks backwards. They disagreed about what had happened and nothing
      // said which was authoritative — invisible until something read both.
      //
      // The free plan also allows ONE connection, so "how many things think
      // they own this socket" is a question with a real bill attached.
      const sources = [];

      const walk = (dir) => {
        for (const child of readdirSync(dir)) {
          const path = resolve(dir, child);
          if (statSync(path).isDirectory()) {
            if (child !== "fixtures") walk(path);
            continue;
          }
          if (!child.endsWith(".ts")) continue;
          if (child.endsWith(".test.ts")) continue;
          sources.push({ path, text: readFileSync(path, "utf8") });
        }
      };

      walk(resolve(REPO_ROOT, "apps/backend/src"));

      // **Count CALL SITES, not files.** Counting files was the first version
      // and `pnpm break a-second-subscriber-on-the-upstream-socket` caught it
      // immediately: a second subscription added to the file that already had
      // one left the count at 1 and the check green. That is the likeliest
      // shape of the real regression, too — somebody adds a subscriber next to
      // the existing one rather than in a new module.
      const sites = [];

      for (const source of sources) {
        const matches =
          source.text.match(/\.subscribe\(\s*(?:STREAM_SYMBOLS|\[)/g) ?? [];
        for (let i = 0; i < matches.length; i += 1) {
          sites.push(relative(REPO_ROOT, source.path));
        }
      }

      if (sites.length !== 1) {
        throw new InvariantFailure(
          `${String(sites.length)} call sites subscribe to the market stream, ` +
            "expected exactly 1:\n      " +
            sites.join("\n      "),
        );
      }
    },
  },

  {
    id: "stored-sources-only-through-the-merge",
    claim:
      "A served series' `sources` are built by `toSeriesProvenance` and " +
      "joined by `mergeSeriesProvenance`, never written out as an array; " +
      "and the ledger's withdrawn `feed` column is read by nothing.",
    check() {
      // **Two halves of Story 3.7's read path, both greps (Task 3.7.5).**
      //
      // The first: `mergeSeriesProvenance` is the only route to a
      // multi-source record and its adjustment check fires whether or not
      // anybody read the rule — so a `sources:` literal in the repository
      // module is a second route that skips it. Criterion 2 says *through
      // the merge rather than around it*, and a test cannot see which of
      // two identical arrays came through a function, so the file is read.
      //
      // The second: Task 3.7.4 withdrew `bar_coverage.feed` from every
      // decision (the tape the window was OPENED with, a fact one column
      // cannot keep once a window holds two tapes) and Task 3.7.5 took it
      // off `BarCoverage`. It is still written on insert, on purpose, so
      // the database default stays unreachable; what must not come back is
      // a read. `schema.ts` describes the column and `extendCoverage` writes
      // it — everything else is a reader.
      const path = "apps/backend/src/market-bars.ts";
      const text = withoutComments(
        readFileSync(resolve(REPO_ROOT, path), "utf8"),
      );

      if (/\bsources\s*:/.test(text)) {
        throw new InvariantFailure(
          `${path} writes a \`sources:\` array by hand. A served series' ` +
            "sources are one `toSeriesProvenance` per stretch joined by " +
            "`mergeSeriesProvenance`, whose adjustment check is the point " +
            "(Task 3.7.5, criterion 2).",
        );
      }
      if (!text.includes("mergeSeriesProvenance(")) {
        throw new InvariantFailure(
          `${path} no longer calls \`mergeSeriesProvenance\`; a two-tape ` +
            "window has no route to two sources (Task 3.7.5).",
        );
      }

      // Only the column select: `BarCoverage` no longer has a `feed` to read,
      // so a domain-level reader is a compile error and needs no grep — and
      // `.source.feed` is also how a *series'* source is spelled, which is
      // exactly the read this file should be doing.
      const reads = text.match(/"bar_coverage\.feed"/g) ?? [];
      if (reads.length > 0) {
        throw new InvariantFailure(
          `${path} reads the ledger's \`feed\` column ${String(reads.length)} ` +
            "time(s). It is the tape the window was opened with and nothing " +
            "else — withdrawn by Task 3.7.4, off `BarCoverage` since 3.7.5, " +
            "written on insert only (`TAPE.md` §7).",
        );
      }

      // **And the reason one file is enough** (Task 3.7.6). The grep above
      // scopes to `market-bars.ts`, which is only sound while that module is
      // the one place `bar_coverage` is queried — the seam `market-bars.ts`'s
      // header states and `DATA-LAYER.md` requires, since a module that built
      // its own query could select the withdrawn column and pass every check
      // above. Measured on 2026-09-23: eleven files mention `bar_coverage`
      // and **none of them but this one builds a query against it**. So the
      // scope is asserted rather than assumed.
      const LEDGER_QUERY =
        /(?:selectFrom|insertInto|updateTable|deleteFrom)\(\s*"bar_coverage"/u;
      for (const file of sourceFilesUnder(
        resolve(REPO_ROOT, "apps/backend/src"),
      )) {
        if (file.path.endsWith("market-bars.ts")) continue;
        if (/\.test\.tsx?$/u.test(file.path)) continue;
        if (LEDGER_QUERY.test(withoutComments(file.text))) {
          throw new InvariantFailure(
            `${relative(REPO_ROOT, file.path)} builds a query against ` +
              "`bar_coverage`. The ledger has one reader — `market-bars.ts` — " +
              "and that is what lets the check above scope its grep to one " +
              "file; a second querier could select the withdrawn `feed` and " +
              "pass it (Task 3.7.6, `TAPE.md` §7).",
          );
        }
      }
    },
  },
  {
    id: "the-epic-close-cannot-outrun-the-rehearsal-ledger",
    claim:
      "No epic with rows in LIVE-REHEARSAL.md can be closed while one of " +
      "its stories is still unwatched — neither an empty row nor a row " +
      "written up as still OPEN.",
    check() {
      // **This check exists because the file already claimed it.**
      // `LIVE-REHEARSAL.md`'s rules said, in as many words, that the ledger is
      // *"checkable rather than promised: `pnpm invariants` asserts every
      // story marked complete in EPIC.md has a row here"* — and nothing
      // asserted anything. Story 3.5's close found it by grepping for the
      // subject rather than by reading the sentence, which is the only way
      // this class is ever found: a claim about a mechanism reads exactly the
      // same whether the mechanism exists or not.
      //
      // The claim is narrowed to what the file can actually support. `EPIC.md`
      // marks *visibility*, not completion — there is no "complete" column to
      // key on — and a per-story check would go red today on Story 3.3, which
      // closed on 2026-09-19 with an empty row for a reason the epic accepted:
      // the deployed backend holds the free plan's one Alpaca connection, so
      // no developer machine can watch a live session at all. Going red on a
      // constraint nobody can clear is how a check gets deleted.
      //
      // So it keys on the **epic close**, which is where the file puts the
      // deadline and where the constraint must be cleared or consciously
      // waived. That reasoning is unchanged and it generalises: every epic
      // that keeps rows here gets the same treatment, keyed on its own close
      // story's `**Status:**` line and on nothing else.
      //
      // ## Widened 2026-10-12 by Task 4.9.5, and it had TWO defects
      //
      // **It could not see Epic 4 at all.** The row filter was the literal
      // `3.\d+` and the close path was Story 3.11's, so Epic 4 — closing with
      // seven unwatched rows in the same table — was outside the check's
      // sight. That is parameterised now: `REHEARSAL_LEDGER_EPICS` above, one
      // entry per epic, each with its own row pattern, its own close story
      // and its own row floor.
      //
      // **And the predicate would have stayed green after the widening**,
      // which is the defect that mattered and the one a reader of the sweep
      // would not have found. The test for an unwatched row was *every cell
      // empty or an em-dash*, because Epic 3's unwatched rows were literally
      // empty. Epic 4's seven are **written but unwatched** — `**OPEN**` in
      // the Date column and full prose beside it — and all seven pass that
      // predicate. Measured before anything was built. So the predicate moved
      // to `unwatchedRehearsalRow`, keyed on the clause a re-implementer
      // cannot avoid writing: a watched row carries the date it was watched
      // on.
      const ledger = readAnchored(
        resolve(
          REPO_ROOT,
          "planning/epic-03-live-market-data/LIVE-REHEARSAL.md",
        ),
      ).split("\n");

      for (const epic of REHEARSAL_LEDGER_EPICS) {
        // The anchor, per epic. A "must find nothing" assertion over a table
        // passes vacuously the day the table moves or is reformatted, so the
        // rows are counted before anything is concluded from their contents —
        // and the floor is this epic's rather than the whole table's, because
        // a global floor is satisfied by one epic's rows while another's have
        // silently gone.
        const rows = ledger.filter((line) => epic.rowPattern.test(line));

        if (rows.length < epic.rowFloor) {
          throw new InvariantFailure(
            `LIVE-REHEARSAL.md's ledger has ${String(rows.length)} rows for ` +
              `Epic ${epic.epic}; it had ${String(epic.rowFloor)} when this ` +
              "check last read the file and the list only grows. A " +
              "reformatted or relocated table makes this check pass without " +
              "reading anything.",
          );
        }

        const closeStatus = /^\*\*Status:\*\*(.*)$/m.exec(
          readAnchored(resolve(REPO_ROOT, epic.closeStoryPath)),
        );

        if (closeStatus === null) {
          throw new InvariantFailure(
            `${epic.closeStoryPath} has no \`**Status:**\` line, so there ` +
              "is no way to tell whether the epic has closed.",
          );
        }

        // **A waiver is REPORTED rather than passed over.** The hole in a
        // waiver is not that it exists — this check's own comment always
        // contemplated one — it is a waiver nobody sees. So every dated,
        // owned waiver is named on stdout in every run until somebody clears
        // it, which turns the cheapest possible silence into a standing
        // invitation. `pnpm invariants` still exits 0: the claim holds,
        // because a waived row is a decision and not an omission.
        for (const row of rows) {
          const waived = waivedRehearsalRow(row);

          if (waived !== null) {
            process.stdout.write(
              `    ⚠ Epic ${epic.epic}'s rehearsal row ${waived.story} is ` +
                `${waived.on} — a dated, owned waiver rather than a watch.\n`,
            );
          }
        }

        if (!/\b(complete|closed)\b/i.test(closeStatus[1])) continue;

        const unwatched = rows
          .map((row) => ({
            story: (row.split("|")[1] ?? "").trim(),
            why: unwatchedRehearsalRow(row),
          }))
          .filter((entry) => entry.why !== null);

        if (unwatched.length > 0) {
          throw new InvariantFailure(
            `Epic ${epic.epic}'s close story is marked complete and ` +
              `${String(unwatched.length)} rehearsal rows are still ` +
              "unwatched:\n      " +
              unwatched
                .map((entry) => `${entry.story} — ${entry.why}`)
                .join("\n      ") +
              "\n    A row written retrospectively at the epic close is a " +
              "row about a memory — the file says so. Either the " +
              "rehearsal was done and the row is owed, or it was not and " +
              "the close is early.",
          );
        }
      }
    },
  },

  {
    id: "every-story-states-one-dependency",
    claim:
      "Every story's dependency is stated twice — once in its epic's " +
      "table and once in its own STORY.md — and the two agree.",
    check() {
      // **This is Task 4.9.4's finding, and it was red on `main`.** Epic 4's
      // `EPIC.md` table said Story 4.9 depended on 4.8 while 4.9's own
      // `STORY.md` said 4.7, and the table's rows for 4.7 and 4.8 had been
      // swapped against the stories' own lines by the 2026-09-27 re-order.
      // Nothing noticed for ten days.
      //
      // **Why `pnpm links` cannot see it, and why the obvious check cannot
      // either.** Every number involved named a real story whose file was on
      // disk and whose link resolved: `4.8` exists, `4.7` exists, and a check
      // that asks *does the named story exist* is green on the exact defect.
      // So is a check keyed on the **directory name**, because the directory
      // numbering and the headings agreed throughout — the disagreement was
      // between two statements of the dependency, not between a name and a
      // file. The clause that catches it is the one no re-implementer can
      // avoid writing: **the two statements are compared against each
      // other.**
      //
      // The story's identity is read from its `# Story N.M` heading rather
      // than from its directory name, because the directory is what a reader
      // would key on and it is the weaker fact — a renumbering moves the
      // heading first and the directory later, and the window between is
      // exactly when this check has to be right.
      //
      // ## What is compared, and the hole it leaves
      //
      // The sets of `N.M` identifiers **belonging to this epic**, plus the
      // `Epic N` numbers where both sides name one. Everything else is prose:
      // `nothing`, `—` and a bare `Epic 3` carry no identifier and are not
      // compared as literals, because all four first stories in this
      // repository disagree literally and all four are defensible — Epic 4's
      // table says 4.1 depends on `Epic 3` while 4.1's own line says
      // `nothing — this is the epic's first story`, and both are true.
      // **So the hole is a first story**: a disagreement about which earlier
      // epic a story follows is invisible here unless both sides name one. It
      // is named rather than hidden, because the defect this check exists for
      // is intra-epic ordering.
      //
      // Deliberately NOT extended to the `Depends on:` line on every
      // `TASK-*.md`. Their forms are heterogeneous and, decisively, no second
      // statement of a task's dependency exists anywhere to compare against —
      // two statements of one fact is the whole mechanism.
      const epics = epicsWithStories();

      if (epics.length < 4) {
        throw new InvariantFailure(
          `Only ${String(epics.length)} epic directories under planning/ ` +
            "hold stories; there were 4 on 2026-10-12 and the count only " +
            "grows. A moved or renamed planning tree makes this check pass " +
            "without reading anything.",
        );
      }

      const disagreements = [];
      let compared = 0;

      for (const epic of epics) {
        const lines = readAnchored(resolve(epic.path, "EPIC.md")).split("\n");
        const headers = lines.filter(
          (line) => line.startsWith("|") && line.includes("Depends on"),
        );

        if (headers.length !== 1) {
          throw new InvariantFailure(
            `${epic.name}/EPIC.md has ${String(headers.length)} table ` +
              "headers carrying a `Depends on` column; it must have exactly " +
              "one, because that table is the second statement every " +
              "story's own line is compared against.",
          );
        }

        const column = headers[0]
          .split("|")
          .slice(1, -1)
          .findIndex((cell) => cell.includes("Depends on"));

        // Every table row beneath that header, to the end of the table.
        const table = new Map();

        for (const line of lines.slice(lines.indexOf(headers[0]) + 1)) {
          if (!line.startsWith("|")) break;

          const cells = line.split("|").slice(1, -1);
          const story = /^\**(\d+\.\d+)\**$/.exec((cells[0] ?? "").trim());

          if (story !== null) table.set(story[1], (cells[column] ?? "").trim());
        }

        if (table.size !== epic.stories.length) {
          throw new InvariantFailure(
            `${epic.name}/EPIC.md's table has ${String(table.size)} story ` +
              `rows and the epic has ${String(epic.stories.length)} ` +
              "`story-*/` directories. One of them is missing a row or a " +
              "directory, and a story with no row in the table has nothing " +
              "to agree with.",
          );
        }

        for (const storyPath of epic.stories) {
          const story = readAnchored(storyPath);
          const heading = /^# Story (\d+\.\d+)\b/m.exec(story);

          if (heading === null) {
            throw new InvariantFailure(
              `${relative(REPO_ROOT, storyPath)} has no \`# Story N.M\` ` +
                "heading, so its identity could only be read from its " +
                "directory name — which is the weaker fact and the one " +
                "this check must not key on.",
            );
          }

          const stated = /^\*\*Depends on:\*\*(.*)$/m.exec(story);

          if (stated === null) {
            throw new InvariantFailure(
              `${relative(REPO_ROOT, storyPath)} has no ` +
                "`**Depends on:**` line. Every story states its dependency " +
                "in its own file as well as in its epic's table.",
            );
          }

          const row = table.get(heading[1]);

          if (row === undefined) {
            throw new InvariantFailure(
              `${epic.name}/EPIC.md's table has no row for Story ` +
                `${heading[1]}, which ${relative(REPO_ROOT, storyPath)} ` +
                "declares itself to be.",
            );
          }

          const mine = [...statedDependencies(stated[1], epic.epic)].sort();
          const theirs = [...statedDependencies(row, epic.epic)].sort();
          const myEpics = statedEpics(stated[1]);
          const theirEpics = statedEpics(row);
          compared += 1;

          if (
            mine.join(", ") !== theirs.join(", ") ||
            (myEpics.length > 0 &&
              theirEpics.length > 0 &&
              myEpics.join(", ") !== theirEpics.join(", "))
          ) {
            disagreements.push(
              `Story ${heading[1]}: EPIC.md says \`${row}\`, its own ` +
                `STORY.md says \`${stated[1].trim()}\``,
            );
          }
        }
      }

      if (compared < 47) {
        throw new InvariantFailure(
          `Only ${String(compared)} stories were compared; 47 were on ` +
            "2026-10-12 and the count only grows. A check that compares " +
            "nothing agrees with everything.",
        );
      }

      if (disagreements.length > 0) {
        throw new InvariantFailure(
          `${String(disagreements.length)} of ${String(compared)} stories ` +
            "state a dependency their epic's table disagrees with:\n      " +
            disagreements.join("\n      ") +
            "\n    Both statements name real stories whose files exist and " +
            "whose links resolve, which is why `pnpm links` was green " +
            "through ten days of this (Task 4.9.4). Repair the one that is " +
            "wrong; do not delete either, because the second statement is " +
            "the whole mechanism.",
        );
      }
    },
  },

  {
    id: "one-caller-of-the-live-feed-hook",
    claim:
      "Shipped frontend code calls `useLiveFeed` exactly once, so a screen " +
      "showing 518 securities holds one subscription rather than 518.",
    check() {
      // **The naive wiring for a live table is one subscription per row**, and
      // this repository has already produced the counterfactual for exactly
      // that choice: `useMarketClock` placed in `AppHeader` gives **0**
      // whole-route re-renders in 20 s where the same hook in `App` gives
      // **40**. At 518 rows that is not a wasted render, it is 518 sockets'
      // worth of subscription bookkeeping behind one socket.
      //
      // Task 3.6.1's done-when asks for this check by name. It is on the
      // CALL SITES rather than on the files, because the defect it guards
      // against is a second `useLiveFeed()` inside a row component — which
      // would live in one file and could be called 518 times from it.
      //
      // `UniverseTable` takes its observations as a **prop** for the same
      // reason it takes everything else as one: a component that subscribes is
      // a component the workshop cannot render, and every state of that table
      // is reviewable with no backend running precisely because it does not.
      const shipped = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({ path, text: withoutComments(text) }));

      // The hook's own module defines it; every other mention is a call.
      const DEFINITION = "apps/frontend/src/market/use-live-feed.ts";

      const sites = [];

      for (const { path, text } of shipped) {
        const where = relative(REPO_ROOT, path);
        if (where === DEFINITION) continue;

        for (const match of text.matchAll(/\buseLiveFeed\s*\(/gu)) {
          sites.push(`${where} (offset ${String(match.index)})`);
        }
      }

      if (sites.length !== 1) {
        throw new InvariantFailure(
          `${String(sites.length)} shipped call sites use \`useLiveFeed\`, ` +
            "expected exactly 1:\n      " +
            (sites.length === 0
              ? "(none — if the hook was renamed, rename it here too: a grep " +
                "that matches nothing looks exactly like a grep that passes)"
              : sites.join("\n      ")) +
            "\n    One subscription lives in `App` and every screen declares " +
            "what it needs through `onLiveSymbols`. A second caller is a " +
            "second socket's worth of state that nothing above it is holding.",
        );
      }
    },
  },

  {
    id: "one-caller-of-the-market-clock",
    claim:
      "Shipped frontend code calls `useMarketClock` exactly once, so there " +
      "is one clock on screen and it is the chrome's.",
    check() {
      // **The landing screen is the surface most likely to grow a second
      // clock, and `PRODUCT_SPEC.md` §9's own sketch is why** — it draws
      // `LIVE   10:42:16 ET` across the top of the Market Overview, and a
      // reader building from that sketch reaches for a clock in the route.
      //
      // Both halves of that line already exist and neither is the route's.
      // The market clock shipped in Story 2.5 and the feed cell in Story 2.6,
      // with the connection word added by Epic 3; Epic 4's `EPIC.md` says it
      // in as many words — *live market status indicators here means the
      // CONNECTION state Epic 3 adds beside them, not a second clock.*
      //
      // **Two reasons, and the second is measured rather than tidy.**
      //
      //  - *One home.* A page where two surfaces answer *what time is it in
      //    the market* is a page where they can disagree — and this product
      //    has produced the two-surfaces defect four times on one screen
      //    already (ADR 0029's fourth rule; Tasks 3.10.3, 3.10.5 and 3.10.8).
      //  - *Render cost.* `useMarketClock` ticks, so its caller re-renders
      //    every second. In `AppHeader` that is **0** whole-route re-renders
      //    in 20 s; lifted to `App` it was **40**. A second caller in a route
      //    puts that cost on a screen that is about to hold four aggregates
      //    over 518 securities, which is Epic 14's trigger by condition.
      //
      // Written in the shape of `one-caller-of-the-live-feed-hook` above,
      // deliberately: the two are the same rule about different subjects, and
      // a reader meeting one should recognise the other.
      const shipped = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({ path, text: withoutComments(text) }));

      // The hook's own module defines it; every other mention is a call.
      const DEFINITION = "apps/frontend/src/use-market-clock.ts";

      const sites = [];

      for (const { path, text } of shipped) {
        const where = relative(REPO_ROOT, path);
        if (where === DEFINITION) continue;

        for (const match of text.matchAll(/\buseMarketClock\s*\(/gu)) {
          sites.push(`${where} (offset ${String(match.index)})`);
        }
      }

      if (sites.length !== 1) {
        throw new InvariantFailure(
          `${String(sites.length)} shipped call sites use ` +
            `\`useMarketClock\`, expected exactly 1:\n      ` +
            (sites.length === 0
              ? "(none — if the hook was renamed, rename it here too: a grep " +
                "that matches nothing looks exactly like a grep that passes)"
              : sites.join("\n      ")) +
            "\n    The clock is the chrome's, in `AppHeader`, on every route. " +
            "A second caller is a second answer to *what time is it in the " +
            "market* and a per-second re-render of whatever holds it.",
        );
      }
    },
  },

  {
    id: "one-provenance-note-on-the-landing-route",
    claim:
      "The Market Overview renders exactly one source note, and its clause " +
      "terms are produced in one place — so a region cannot grow a second.",
    check() {
      // **`PROVENANCE.md` §1.3's one-note-per-screen rule, as a check** (Task
      // 4.2.7), in the shape of `one-caller-of-the-market-clock`: the two are
      // the same rule about different subjects, and a reader meeting one
      // should recognise the other.
      //
      // **Why the rule needs a mechanism here specifically.** Three regions
      // on this screen are still deferrals and each of 4.3, 4.4 and 4.5
      // lands one with figures in it — so the screen is about to grow three
      // surfaces, each of which has a true and correct provenance fact to
      // state. Five correct additions made one at a time is exactly how a
      // footnote pile is built, and Task 3.10.9 deleted a duplicate ledger
      // that got there that way.
      //
      // **Two conjuncts, because there are two ways to get a second note and
      // `one-home-for-the-feed-words` catches neither.** That check stops a
      // second renderer inventing the feed *labels*; it says nothing about a
      // second note assembled out of the shared vocabulary, which is the
      // likelier shape — a region reading `MARKET_FEED_DESCRIPTIONS` and
      // drawing its own caption spells no literal of its own at all.
      //
      //  - the note is **rendered** in exactly one place, and that place is
      //    the route rather than a component inside it;
      //  - its **terms** are written in exactly one place, so a second note
      //    that says the same things in the same words goes red even if it
      //    imports nothing from here.
      const RENDERER = "apps/frontend/src/routes/MarketOverview.tsx";
      const WORDS =
        "apps/frontend/src/components/OverviewSourceNote/" +
        "overview-source-note.ts";

      const shipped = shippedSourceFiles();

      const renders = [];
      for (const { path, text } of shipped) {
        const where = relative(REPO_ROOT, path);
        for (const match of text.matchAll(/<OverviewSourceNote[\s/>]/gu)) {
          renders.push(`${where} (offset ${String(match.index)})`);
        }
      }

      if (renders.length !== 1 || !renders[0].startsWith(RENDERER)) {
        throw new InvariantFailure(
          `The landing screen's source note is rendered in ` +
            `${String(renders.length)} place(s), expected exactly 1 in ` +
            `${RENDERER}:\n      ` +
            (renders.length === 0
              ? "(none — if the component was renamed, rename it here too: a " +
                "grep that matches nothing looks exactly like a grep that " +
                "passes)"
              : renders.join("\n      ")) +
            "\n    One note for the SCREEN, at the foot of the region group " +
            "(`PROVENANCE.md` §1.3). A second one inside a region is the " +
            "footnote pile that rule exists to prevent.",
        );
      }

      // **A term, not a phrase** — and the distinction was measured rather
      // than anticipated. The first version matched the bare substring and
      // went red on `UniverseTable.tsx`, which says *"Closing prices are from
      // the 2026-09-11 session."* — a different sentence about the same
      // subject, correctly owned by the surface that draws the column. So a
      // term is matched in the two shapes a term can take: a quoted constant
      // and inline JSX text.
      //
      // **What that cannot see, stated rather than discovered**: a second note
      // whose terms are assembled rather than written — a template literal, a
      // concatenation, a record keyed elsewhere. This check is the cheapest
      // honest proxy for *one note per screen*, not the claim itself, and the
      // conjunct above it is what covers the likelier shape.
      for (const term of [
        "Observed prices",
        "Closing prices",
        // Added 2026-10-10 by Task 4.8.12, which replaced `Computed` with it.
        // `Computed` was never in this list and could not be: it is a word
        // half the product could legitimately use. This one names a subject.
        "Observed through",
        // Added 2026-10-16 by Task 5.4.4 with the third source class — the
        // tape the `Unusual activity` ordinals are ranked **against**, whose
        // numerator is the other one. A term naming a subject, like the three
        // above it, and the same hazard: a region drawing its own feed line
        // is the `BarSeriesPanel` duplicate this product deleted.
        "Baselines",
      ]) {
        const spellings = [`"${term}"`, `>${term}<`];
        const homes = shipped
          .filter(({ text }) =>
            spellings.some((spelling) => text.includes(spelling)),
          )
          .map(({ path }) => relative(REPO_ROOT, path));

        if (homes.length !== 1 || homes[0] !== WORDS) {
          throw new InvariantFailure(
            `${JSON.stringify(term)} should be written only in ${WORDS}, ` +
              `and is in:\n      ` +
              (homes.join("\n      ") || "(nowhere — was a term renamed?)") +
              "\n    A second surface saying what this note says, in this " +
              "note's words, is a second note however it was assembled.",
          );
        }
      }
    },
  },

  {
    id: "the-overview-note-dates-an-observation",
    claim:
      "The landing screen's source note derives its drawn instant from the " +
      "frame's `observedAt` — the newest observation the aggregate contains " +
      "— and never from `computedAt`, which advances every time a reader " +
      "opens a tab.",
    check() {
      // **Invariant 6 displayed rather than implied, as a grep** (Task
      // 4.8.12).
      //
      // The defect: the note drew `COMPUTED hh:mm` from `computedAt`, which
      // is when the **join ran** — and the gateway reached the producer on
      // every connect and every subscribe, three joins per cold load of `/`
      // (Task 4.8.3; **amended 2026-10-10 by Task 4.7.3 — the connect and
      // the subscribe serve the last BROADCAST aggregate now, so a cold load
      // pays one join and `computedAt` no longer advances when somebody
      // opens a tab on a process that has broadcast. The repair below is
      // unchanged: a drawn instant must say when the data was true whatever
      // produced it, and the cold-start arm still computes**). So on a feed
      // that had stopped, the sentence a reader
      // takes as *when this data was true* was in fact the minute they opened
      // the tab. ADR 0038 had anticipated the instant moving with no market
      // data behind it and concluded only that it must never reach
      // `feed-liveness.ts`; nobody had written down that it reached a drawn
      // sentence.
      //
      // **Two conjuncts, and the second is the one the next author cannot
      // avoid tripping.** The word's absence is the cheap half and a
      // destructure would slip past a reader. What a re-implementer *must*
      // write to draw an instant off this frame is the parse — so every
      // `Date.parse` in this file has to name the observation field. That is
      // `CLAUDE.md`'s rule about preferring the clause nobody can avoid
      // writing: the division, not the type name.
      //
      // **Deliberately NOT a fourth file in
      // `the-send-instant-is-not-a-clock`.** That check's subject is a
      // *liveness or staleness rule*, and this surface derives no status: it
      // draws an age, with no threshold and no connection word. Widening that
      // list would have made it green here for a reason it was not written
      // for, which is this repository's named way of losing a guard.
      //
      // Read through `withoutComments`, because the argument for the repair
      // discusses `computedAt` at length in this file's own prose — and the
      // argument is the part worth keeping.
      const NOTE =
        "apps/frontend/src/components/OverviewSourceNote/" +
        "overview-source-note.ts";

      const text = withoutComments(
        readFileSync(resolve(REPO_ROOT, NOTE), "utf8"),
      );

      // The anchor: a grep that matches nothing looks exactly like a grep
      // that passes, so the subject has to be present before anything is
      // asserted about it.
      if (!text.includes("observedAt")) {
        throw new InvariantFailure(
          `${NOTE} does not read \`observedAt\` at all. Either the field was ` +
            "renamed — rename it here too — or the note has stopped stating " +
            "how old its figures are, which is the whole of Task 4.8.12.",
        );
      }

      if (text.includes("computedAt")) {
        throw new InvariantFailure(
          `${NOTE} reads \`computedAt\`, which is when the JOIN ran. The ` +
            "gateway runs it on every connect and every subscribe, so a " +
            "sentence written from it dates a stopped feed's figures to the " +
            "minute the reader opened the tab — invariant 6 implied rather " +
            "than displayed (Task 4.8.12, ADR 0038's 2026-10-10 amendment).",
        );
      }

      const parses = [...text.matchAll(/Date\.parse\(([^)]*)\)/gu)].map(
        (match) => match[1],
      );

      if (parses.length === 0) {
        throw new InvariantFailure(
          `${NOTE} parses no instant at all. The clause draws one, so either ` +
            "the parse moved — move this check with it — or the clause has " +
            "stopped drawing it.",
        );
      }

      for (const argument of parses) {
        if (!argument.includes("observedAt")) {
          throw new InvariantFailure(
            `${NOTE} parses \`${argument.trim()}\`, which is not the ` +
              "aggregate's observation instant. The only instant this note " +
              "may date its figures from is `observedAt` — the newest " +
              "observation the aggregate contains, stamped by the market " +
              "rather than by this process (Task 4.8.12).",
          );
        }
      }
    },
  },

  {
    id: "the-consolidated-word-has-one-producer",
    claim:
      "`All US exchanges` is produced by exactly one place — `sip`'s label in " +
      "`MARKET_FEED_DESCRIPTIONS` — so no live stretch can be given Epic 2's " +
      "word.",
    check() {
      // **Criterion 3's harder half, walked at the producers** (Task 3.9.7).
      //
      // `PRODUCT_SPEC.md` §7.1 forbids implying coverage the plan does not
      // have, and the concrete failure is one venue's bars labelled as the
      // whole consolidated tape. Rendering a state cannot prove the absence:
      // it proves that ONE state does not say it. What can be proved is that
      // the string has a single producer and every consumer reads through it.
      //
      // So: the literal appears in exactly one place that produces a value —
      // `sip`'s `label` — and a second occurrence anywhere in shipped source
      // is either a second producer or a hard-coded copy. Comments are read
      // out first, because the argument for the words is worth keeping and is
      // not a producer.
      //
      // **A WALK, since 2026-09-26, and it was a seven-path array until then**
      // (Task 4.2.7). The list named the files that happened to discuss the
      // word on the day it was written, so a component added afterwards was
      // outside it and **this check stayed green while spelling the most
      // coverage-claiming string in the product** — which is this
      // repository's named recurring defect, a claim about a mechanism
      // reading identically whether the mechanism covers the new case or not.
      // Verified rather than suspected: the landing page's note was written
      // with the literal in it, and the run reported `1 of 34 invariants
      // failed` with this one **passing**.
      //
      // The walk is the same corpus `one-home-for-the-feed-words` reads, and
      // the overlap is deliberate rather than accidental — see the note under
      // `pnpm break a-second-component-spells-the-consolidated-word`.
      const HOME = "packages/shared/src/market-provenance.ts";

      const producers = shippedSourceFiles()
        .filter(({ text }) => text.includes("All US exchanges"))
        .map(({ path }) => relative(REPO_ROOT, path));

      if (producers.length !== 1 || producers[0] !== HOME) {
        throw new InvariantFailure(
          `\`All US exchanges\` is produced in ${producers.length} place(s) ` +
            `(${producers.join(", ") || "none"}), and it must be produced in ` +
            "exactly one: `sip`'s label. A second one is how a live stretch " +
            "acquires Epic 2's word, which is the coverage claim " +
            "`PRODUCT_SPEC.md` §7.1 forbids (Task 3.9.7).",
        );
      }
    },
  },

  {
    id: "the-market-claiming-sentence-has-one-home",
    claim:
      "`No shares changed hands` is produced by exactly one place — " +
      "`describeSilence` in `market-provenance.ts` — so the drawn strip and " +
      "its spoken twin cannot be corrected apart.",
    check() {
      // **The only sentence this product ships that claims something about
      // the MARKET rather than about our store** (Task 3.9.8), and it had two
      // homes: a literal in `VolumeReading.tsx` and a second literal in
      // `chart-alternative.ts`, each carrying a comment saying it was
      // deliberately said in the other's words *because it is the same fact*.
      //
      // That is ADR 0029's `one fact has one home` broken with a note
      // explaining the break, and the cost is specific rather than tidy: the
      // sentence's SCOPE — `anywhere`, against one named venue — is a fact
      // about the series' tapes, so a correction applied to one copy leaves
      // the other reporting one exchange's silence as the whole market's.
      //
      // Walked at the producers for `the-consolidated-word-has-one-producer`'s
      // reason: rendering a state proves that ONE state does not say it.
      // Comments are read out first, because the argument for the words is
      // worth keeping and is not a producer.
      //
      // **A WALK, since 2026-09-26** (Task 4.2.7), for its neighbour's reason
      // and with a sharper edge here: `All US exchanges` has a second guard
      // in `one-home-for-the-feed-words` and this sentence has **none**, so
      // for this literal the five-path array was the only thing standing
      // between the product and a second copy — and it could not see a file
      // added after the day it was written.
      const HOME = "packages/shared/src/market-provenance.ts";

      const producers = shippedSourceFiles()
        .filter(({ text }) => text.includes("No shares changed hands"))
        .map(({ path }) => relative(REPO_ROOT, path));

      if (producers.length !== 1 || producers[0] !== HOME) {
        throw new InvariantFailure(
          `\`No shares changed hands\` is produced in ${producers.length} ` +
            `place(s) (${producers.join(", ") || "none"}), and it must be ` +
            "produced in exactly one: `describeSilence`. A second one is a " +
            "copy that can be corrected alone, and the fact it carries is " +
            "how wide a claim the series' feeds entitle it to make " +
            "(Task 3.9.8).",
        );
      }
    },
  },

  {
    id: "the-two-feed-state-comes-from-a-recorded-body",
    claim:
      "The frontend's two-feed fixture is a RECORDED body, not a recorded " +
      "body with a field changed: `twoFeedStitchView` does not come back.",
    check() {
      // **The state this product's provenance design exists for, and for two
      // epics nothing could produce it** (Task 3.9.7).
      //
      // `twoFeedStitchView()` took `stitched.json` — two `sip` stretches, both
      // halves from Alpaca's historical API — and changed the second's `feed`
      // to `iex`. It was admissible when it was written and it asserted
      // something by construction: that a two-FEED record looks exactly like a
      // two-`sip` one with a different letter in it. Nothing checked that.
      //
      // Since 2026-09-24 there is a real one. `two-feed.json` was recorded from
      // this product's own `GET /market-data/bars` reading its own store: 60
      // `sip` minutes then 30 `iex`, with the stretches started by
      // `toStoredSeries` where the tape changed and joined through
      // `mergeSeriesProvenance`. Every byte of its provenance is the read
      // path's work.
      //
      // The grep is the cheap half of keeping it that way: a fixture module
      // that reintroduces a view built by editing a recorded one is the same
      // mistake wearing the same name.
      const path = "apps/frontend/src/fixtures/bar-series.ts";
      const text = readFileSync(resolve(REPO_ROOT, path), "utf8");

      // **The DECLARATION, not the name.** The first draft grepped for the
      // name and went red on the fixture's own comment explaining why the
      // function is gone — which is the paragraph most worth keeping. A check
      // that forbids its own explanation is a check that gets deleted.
      if (/function\s+twoFeedStitchView\b/u.test(text)) {
        throw new InvariantFailure(
          `${path} names \`twoFeedStitchView\` again. The two-feed state has ` +
            "a RECORDED body since Task 3.9.7 — `two-feed.json`, 60 sip bars " +
            "then 30 iex, read off this product's own server — and a view " +
            "built by changing one field of another body asserts by " +
            "construction the thing it is supposed to demonstrate.",
        );
      }

      if (!text.includes("two-feed.json")) {
        throw new InvariantFailure(
          `${path} no longer imports \`two-feed.json\`. That body is the ` +
            "only two-TAPE answer this repository holds; without it the " +
            "source note's split-series states are drawn from nothing a " +
            "server has ever sent (Task 3.9.7).",
        );
      }
    },
  },

  {
    id: "every-prepared-index-has-its-adopter",
    claim:
      "Every entry in `prepare-indexes.ts`'s `PREPARED` list names a " +
      "migration file that exists.",
    check() {
      // **The silent half of a two-step index build (raised 2026-09-23 by
      // Task 3.8.2, mechanised at Story 3.8's close).**
      //
      // `market_bars` is too large for a migration to build an index inside
      // `deploy.yml`'s `timeout 120`, so `pnpm index:prepare` builds it
      // CONCURRENTLY in a step of its own and the migration only ADOPTS it
      // (`migrations/README.md` §9). That splits one change across two files,
      // and the two failure modes are not symmetric:
      //
      //   - **An adopter with no entry** fails a deploy once and loudly — the
      //     migration renames an index that was never built.
      //   - **An entry with no adopter** is SILENT. The prepare step builds
      //     the index on every deploy, reports `waiting for <migration>`, and
      //     waits forever for a file that was renamed or never written. The
      //     store carries an unadopted index and the message reads like
      //     progress.
      //
      // The second is the one worth a grep, and it is one `existsSync`.
      const path = "apps/backend/src/prepare-indexes.ts";
      const text = readFileSync(resolve(REPO_ROOT, path), "utf8");
      const adopters = [...text.matchAll(/adoptedBy:\s*"([^"]+)"/g)].map(
        (match) => match[1],
      );

      if (adopters.length === 0) {
        throw new InvariantFailure(
          `${path} names no \`adoptedBy\` migration. Either the list is ` +
            "empty — in which case this check and the step are both dead — " +
            "or the field was renamed and nothing now ties a prepared index " +
            "to the migration that adopts it (Task 3.8.2).",
        );
      }

      const missing = adopters.filter(
        (name) =>
          !existsSync(
            resolve(REPO_ROOT, `apps/backend/migrations/${name}.sql`),
          ),
      );

      if (missing.length > 0) {
        throw new InvariantFailure(
          `${missing.length} prepared index adopter(s) name a migration that ` +
            `does not exist: ${missing.join(", ")}. \`pnpm index:prepare\` ` +
            "would build the index on every deploy and wait for an adopter " +
            "that is never going to run — which reads as progress rather " +
            "than as a fault (migrations/README.md §9).",
        );
      }
    },
  },

  {
    id: "the-deploy-reads-the-provider",
    claim:
      "`deploy.yml` asserts the deployed provider before it rolls an image — " +
      "ADR 0030 §7b, the only preventive replay guard.",
    check() {
      // **This exists because the mechanism did not.** ADR 0030 §7b has said
      // since 2026-09-16 that the deploy reads `MARKET_DATA_PROVIDER` off the
      // container app and refuses to roll on anything but `alpaca`, and
      // `docs/GAPS.md` called it *the only preventive mechanism*. Task 3.11.7
      // went to break it and found there was no such step: nine days of two
      // documents asserting a guard that was never written.
      //
      // Every other ADR 0030 mechanism has a `pnpm break` entry over a source
      // file. This one lives in a workflow, which nothing in `pnpm verify`
      // parses and no local command exercises — so the thing that rots is the
      // step being deleted or renamed in a refactor, with both documents still
      // asserting it. That is precisely the failure this check answers, and it
      // is the cheap half: it proves the assertion is there, not that Azure
      // answers it.
      const workflow = readFileSync(
        resolve(REPO_ROOT, ".github/workflows/deploy.yml"),
        "utf8",
      );

      const required = [
        "MARKET_DATA_PROVIDER",
        "NON_LIVE_MARKET_DATA",
        '[ "$provider" != "alpaca" ]',
      ];

      const missing = required.filter((needle) => !workflow.includes(needle));

      if (missing.length > 0) {
        throw new InvariantFailure(
          "`deploy.yml` no longer reads the configured provider before it " +
            `rolls (missing: ${missing.join(", ")}). ADR 0030 §7b is the ` +
            "ONLY preventive guard — 7c and 7d are detective and bound the " +
            "duration of a wrong state rather than its existence. Without " +
            "this step a container app edited by hand to serve a replay or a " +
            "fixture rolls a new image over the top and serves invented " +
            "prices to a real user until the next check-deployed run.",
        );
      }
    },
  },

  {
    id: "the-overview-frame-is-not-a-heartbeat",
    claim:
      "The overview frame is built in at most one place in " +
      "`market-gateway.ts`, and the word `overview` appears nowhere in " +
      "`feedMessage`, `publishFeedState`, the keepalive callback, or " +
      "`index.ts`'s `onConnectionChange` handler.",
    check() {
      // **Written BEFORE the frame it guards** (Task 4.2.1), which is the only
      // ordering in which it can be proved against the real defect rather
      // than against a memory of one.
      //
      // ## The defect it forbids, measured
      //
      // Task 4.1.6 measured `alpaca-stream.ts` calling `apply()` inside the
      // per-vendor-item loop and `index.ts` answering `onConnectionChange`
      // with `publishFeedState()` — **~332 `feed` frames a minute, broadcast
      // to every browser regardless of subscription**. The `feed` frame is
      // 119–127 bytes and `sameLiveFeedView` collapses the render, which is
      // why it survived a whole epic unnoticed.
      //
      // **Repaired 2026-10-11 by Task 4.7.7**, at the send site:
      // `publishFeedState` compares the published view and sends nothing when
      // it has not changed. **This check is unchanged and still load-bearing**
      // — `publishFeedState` is still CALLED ~332 times a minute, so a frame
      // put on this path still inherits the rate unless it is gated too, and
      // the gate is keyed on `WireFeedState` rather than on an aggregate.
      //
      // **An overview frame on that path inherits the rate and none of the
      // mercy.** It would be sent ~332 times a minute instead of once, it
      // carries an aggregate over 518 securities rather than three enum
      // fields, `sameLiveFeedView` does not cover it, and `sameWireFeedState`
      // — which gates the `feed` frame — compares three primitives and would
      // not see it either.
      //
      // ## Why the rule is about the WORD and the FRAME rather than a name
      //
      // The symbol does not exist yet, so a check keyed on one name would be
      // a check whose target the implementing task is free to spell
      // differently — and it would then pass for ever. What is guarded
      // instead is the **frame** (`type: "overview"`, which the wire fixes)
      // and the **regions** it may not appear in.
      //
      // ## Why the regions are sliced by their PRETTIER SHAPE, not by braces
      //
      // **The first draft counted braces from the next `{` after a marker,
      // and a review demonstrated three ways through it** — all of them
      // ordinary rather than adversarial:
      //
      //  1. A destructured parameter. `onConnectionChange: ({ phase }) => {`
      //     made the "body" the destructuring pattern, so a publish on the
      //     line after `publishFeedState()` passed.
      //  2. A `}` in a trailing comment, a string, a template or a regex
      //     literal truncated the region. `withoutComments` leaves trailing
      //     `//` deliberately — its own note argues the asymmetry is the safe
      //     direction because *the worst this can do is report a match* — and
      //     that judgement **inverts** in front of a brace matcher.
      //  3. `indexOf("publishFeedState()")` found the method only because no
      //     call site precedes it in the file.
      //
      // So there is no parser here. Every region is delimited by a **start
      // marker and an end marker taken from the file's Prettier-formatted
      // indentation**, which no parameter list, comment or string can move —
      // and each region must contain a **sentinel** proving the slice is the
      // block meant rather than a shorter one that happened to terminate
      // early. A missing marker or a missing sentinel is a FAILURE, because a
      // grep that matches nothing looks exactly like a grep that passes.
      //
      // ## The zero case, which is today's case
      //
      // Nothing matches `overview` yet and that is expected. The anchors
      // above are what make that non-vacuous.

      /**
       * The text between two markers, or a reason it could not be taken.
       *
       * One helper rather than the two identical copies the first draft had:
       * four rotted breaks in one week is what a second copy of a hand-rolled
       * matcher costs here.
       */
      const regionBetween = (text, { from, to }) => {
        const start = text.indexOf(from);
        if (start === -1) return { missing: `start marker \`${from}\`` };

        const rest = start + from.length;
        const stop = text.indexOf(to, rest);
        if (stop === -1) return { missing: `end marker \`${to}\`` };

        return { body: text.slice(start, stop + to.length) };
      };

      /**
       * Trailing `//` comments removed, **for this consumer only**.
       *
       * `withoutComments` deliberately leaves them and that is right for
       * every other check; here a comment saying *the overview does not ride
       * this path* inside `publishFeedState` would otherwise fail the build
       * for saying the true thing.
       */
      const withoutTrailingComments = (body) =>
        body.replace(/\/\/[^\n]*/gu, "");

      const REGIONS = [
        {
          where: "apps/backend/src/market-gateway.ts",
          name: "feedMessage",
          from: "\n  const feedMessage = ",
          to: "\n    });",
          sentinel: "encodeMarketStreamMessage(",
        },
        {
          where: "apps/backend/src/market-gateway.ts",
          name: "the keepalive callback",
          from: "\n  const keepalive = setTimer(",
          to: "\n  }, KEEPALIVE_INTERVAL_MS);",
          sentinel: "broadcast(",
        },
        {
          // **`\n    publishFeedState() {` rather than `publishFeedState()`.**
          // The leading newline and four spaces pin it to a method definition
          // in the returned object literal, and the trailing ` {` is
          // something no call site can be followed by — so a call added above
          // this point cannot retarget the region.
          where: "apps/backend/src/market-gateway.ts",
          name: "publishFeedState",
          from: "\n    publishFeedState() {",
          to: "\n    },",
          sentinel: "broadcast(",
        },
        {
          // **The parameter list is inside the slice and that is harmless
          // now**, because nothing here looks for a brace: a destructured
          // handler reads the same as a named one.
          where: "apps/backend/src/index.ts",
          name: "the `onConnectionChange` handler",
          from: "\n    onConnectionChange:",
          to: "\n    },",
          sentinel: "publishFeedState()",
        },
      ];

      const sources = new Map();
      const readOnce = (where) => {
        const cached = sources.get(where);
        if (cached !== undefined) return cached;
        const text = withoutComments(readAnchored(resolve(REPO_ROOT, where)));
        sources.set(where, text);
        return text;
      };

      for (const { where, name, from, to, sentinel } of REGIONS) {
        const taken = regionBetween(readOnce(where), { from, to });

        if (taken.body === undefined) {
          throw new InvariantFailure(
            `${where}: cannot delimit \`${name}\` — no ${taken.missing}. ` +
              "This check refuses a path, so it must be able to find the " +
              "path: a grep that matches nothing looks exactly like a grep " +
              "that passes. If the feed broadcast was renamed or " +
              "reformatted, repoint this check in the same change.",
          );
        }

        if (!taken.body.includes(sentinel)) {
          throw new InvariantFailure(
            `${where}: the slice taken for \`${name}\` does not contain ` +
              `\`${sentinel}\`, so the end marker \`${to}\` matched earlier ` +
              "than the block it delimits. The region is shorter than the " +
              "code it is meant to refuse, which is the silent-pass shape.",
          );
        }

        if (/overview/iu.test(withoutTrailingComments(taken.body))) {
          throw new InvariantFailure(
            `${where}: \`${name}\` mentions the overview frame. The feed ` +
              "broadcast runs ~332 times a minute (Task 4.1.6, measured on " +
              "the deployed gateway), it goes to every browser regardless " +
              "of subscription, and `sameLiveFeedView` does not suppress an " +
              "overview change the way it suppresses an unchanged `feed`. " +
              "The overview rides the `bars` path, on its own publish.",
          );
        }
      }

      // **One place builds the frame.** Counting encode sites rather than
      // files is `one-subscriber-on-the-upstream-socket`'s recorded lesson:
      // counting files left a second subscriber added beside the first
      // invisible, and a second publish added beside the first is the same
      // shape. Zero is the state until Story 4.2 adds the frame.
      const gateway = "apps/backend/src/market-gateway.ts";
      const built = [...readOnce(gateway).matchAll(/type:\s*"overview"/gu)].map(
        (match) => `offset ${String(match.index)}`,
      );

      if (built.length > 1) {
        throw new InvariantFailure(
          `${String(built.length)} places in ${gateway} build an ` +
            "`overview` frame, expected at most 1:\n      " +
            built.join("\n      ") +
            "\n    One computation for every browser (Task 4.1.1's decision " +
            "1). A second encode is a second cadence nobody chose.",
        );
      }
    },
  },

  {
    id: "one-home-for-the-live-change",
    claim:
      "`previousClose` is read as a change BASIS in exactly one module — " +
      "`packages/shared/src/live-change.ts` — and no shipped file that can " +
      "reach both halves of the join, or that divides by a SESSION close, " +
      "computes the move itself instead of calling `changeFromClose`. One " +
      "named exemption, `five-minute-return.ts`, which divides a minute " +
      "bar's close by another minute bar's and reads no stored close at all.",
    check() {
      // **A producer walk, not a call-site count** (Task 4.2.3), in
      // `the-consolidated-word-has-one-producer`'s family. More callers of
      // `changeFromClose` is the DESIRED state here — it is now called by two
      // processes — so counting them would be a check that goes red when the
      // thing it protects is working.
      //
      // ## What the defect actually looks like
      //
      // Not a second copy of the function. A backend author who needs *the
      // change since the previous close*, has the live map and has the stored
      // closes, writes `(live.close - close.close) / close.close` and gets a
      // correct-looking number for most of the day. What they do not write is
      // the **same-session branch**: the nightly backfill writes today, so
      // between it and the next open the store's last session and the live
      // bar's session MEET, and that expression reports ≈0.00% for every
      // security on the screen — well-formed, correctly-formatted,
      // correctly-coloured numbers saying the market did not move.
      //
      // So there are two clauses, and the second is the one that catches it:
      // a re-implementation that reads only `close.close` never mentions
      // `previousClose` at all.
      const SOURCE_ROOTS = [
        "apps/backend/src",
        "apps/frontend/src",
        "packages/shared/src",
      ];

      // `.stories.` is excluded with the tests: a story builds a
      // `SecurityLastClose` literal to render a state, which is a fixture
      // rather than a producer.
      const shipped = [];

      const walk = (dir) => {
        for (const child of readdirSync(dir)) {
          const path = resolve(dir, child);
          if (statSync(path).isDirectory()) {
            if (child !== "fixtures" && child !== "node_modules") walk(path);
            continue;
          }
          if (!/\.tsx?$/u.test(child)) continue;
          if (/\.(?:test|process|database|stories)\.tsx?$/u.test(child))
            continue;
          shipped.push({
            path: relative(REPO_ROOT, path),
            // `withoutTrailingComments`, not `withoutComments`: every clause
            // below treats the PRESENCE of `changeFromClose(` as a pass, so a
            // trailing comment naming it is an exemption anybody can write.
            text: withoutTrailingComments(readFileSync(path, "utf8")),
          });
        }
      };

      for (const root of SOURCE_ROOTS) walk(resolve(REPO_ROOT, root));

      // ## Clause one — where the basis field may be READ
      //
      // Three modules, and only one of them is reading it for its VALUE. The
      // other two carry the field across a boundary and are named with the
      // reason, because a bare "exactly one module" is not true of this tree
      // and never was: the shaping note for this task recorded *zero
      // occurrences outside `last-close.ts`*, and the measured answer on
      // 2026-09-26 was five modules. A check written from that premise would
      // have been red on the day it landed.
      //
      // `previousClose:` as a property — the type declaration in
      // `securities-response.ts` and `market-bars.ts`, the response schema,
      // the row mapper — is deliberately NOT counted. Declaring and writing a
      // field is carriage; `.previousClose` is somebody deciding what to
      // measure from.
      const BASIS_READERS = [
        {
          path: "packages/shared/src/live-change.ts",
          why: "the one basis choice",
        },
        {
          path: "packages/shared/src/securities-response.ts",
          why: "the wire predicate, which checks the field's TYPE",
        },
        {
          path: "apps/backend/src/routes/securities.ts",
          why: "the row-to-wire mapper, which copies the field untouched",
        },
        {
          // Added 2026-09-26 by Task 4.2.4. The same kind as the entry above
          // and for the same reason: `toSecurityLastClose` is a row-to-wire
          // mapper that copies the field untouched so `changeFromClose` can
          // choose a basis from it later. It is the SECOND such mapper in the
          // tree, which is recorded beside it as a condition — a third is the
          // trigger to merge them.
          path: "apps/backend/src/last-closes-cache.ts",
          why: "the cache's row-to-wire mapper, which copies it untouched",
        },
      ];

      const readers = shipped.filter((file) =>
        /\.previousClose\b/u.test(file.text),
      );

      // The anchor. Every named reader must still contain a read, or this
      // check is asserting the absence of something that has simply moved —
      // `CLAUDE.md`'s *a grep that matches nothing looks exactly like a grep
      // that passes*.
      for (const { path, why } of BASIS_READERS) {
        if (!readers.some((file) => file.path === path)) {
          throw new InvariantFailure(
            `${path} no longer reads \`.previousClose\`, and it is this ` +
              `check's anchor for ${why}. If the basis moved, repoint this ` +
              "check in the same change; a list of expected readers that " +
              "matches nothing passes vacuously.",
          );
        }
      }

      const extra = readers
        .map((file) => file.path)
        .filter((path) => !BASIS_READERS.some((known) => known.path === path));

      if (extra.length > 0) {
        throw new InvariantFailure(
          `${String(extra.length)} shipped module(s) outside the named ` +
            "carriers of `previousClose` read it as a basis:\n      " +
            extra.join("\n      ") +
            "\n    The basis choice is `changeFromClose`'s and it is one " +
            "function for both processes. A second reader is a second " +
            "same-session branch, or — far likelier — the absence of one.",
        );
      }

      // ## Clause two — anything that can REACH both halves must call it
      //
      // **Rewritten 2026-09-26 after a review demonstrated the defect walking
      // straight through the first version.** That one selected on
      // `SecurityLastClose`, the WIRE type. The backend's own closes type is
      // `LastClose` (`market-bars.ts`), returned by `readLastCloses` — same
      // shape, no `session`, different name. So the file Story 4.3 will
      // actually write:
      //
      //     const observations = currentMarketState.all();
      //     const closes = await readLastCloses("1d");
      //     …((observed.bar.close - close.close) / close.close) * 100
      //
      // held neither name — `close` and `observed` are INFERRED — mentioned
      // `previousClose` nowhere, and the run said `32 invariants hold.` The
      // author of that file is also the likeliest re-implementer, because
      // holding a `LastClose` they cannot call `changeFromClose` without
      // converting first.
      //
      // So the population is keyed on the READERS of the closes rather than
      // on a type name, and there is a second, independent clause below keyed
      // on the arithmetic itself — because F2 is unfixable by greps: nothing
      // requires an author to write either type name anywhere.
      //
      // **What this therefore cannot see**, stated so the next reader does
      // not over-trust it: a join whose closes arrive through a parameter of
      // an inferred type, from a helper in a third file, with no mention of
      // `readLastCloses`, `closesAsOf`, `LastClose` or a division by a
      // `close`. That file is invisible here and always will be.
      const CLOSES_SIDE =
        /\b(?:SecurityLastClose|LastClose|readLastCloses|closesAsOf)\b/u;
      const LIVE_SIDE = /\b(?:Bar|CurrentObservation|currentMarketState)\b/u;

      const joins = shipped.filter(
        (file) => CLOSES_SIDE.test(file.text) && LIVE_SIDE.test(file.text),
      );

      // Raised from 3 to the measured figure, because a floor well under the
      // population lets two sites stop matching unnoticed.
      const JOIN_SITES_ON_2026_09_26 = 6;

      if (joins.length < JOIN_SITES_ON_2026_09_26) {
        throw new InvariantFailure(
          `Only ${String(joins.length)} shipped file(s) can reach both ` +
            "halves of the join, and there were " +
            `${String(JOIN_SITES_ON_2026_09_26)} on 2026-09-26. Either the ` +
            "types and readers were renamed or this walk stopped finding the " +
            "tree; both look identical to a pass.",
        );
      }

      /**
       * The functions a wiring site may hand both halves to.
       *
       * Both of them delegate to `changeFromClose` and neither performs any
       * arithmetic of its own; `buildMarketOverview`'s call count is held at
       * one by `one-producer-of-the-overview-aggregate`, and
       * `relativePerformance` is a pure read in `apps/frontend/src/market/`
       * whose own file matches clause two directly.
       */
      const PRODUCERS = ["buildMarketOverview", "relativePerformance"];

      /**
       * Is this file exempt from clause two, and why?
       *
       * Two exemptions, both written as SHAPES rather than filenames so a
       * future file of the same kind is covered — and both tightened after a
       * review slipped a full inline implementation through the first draft.
       */
      const exemption = (file) => {
        // **A pure re-export barrel.** The first draft exempted any file
        // matching `export { … changeFromClose … }`, which exempts the WHOLE
        // FILE: a re-export line at the top and a complete `sectorMove`
        // underneath was green. A barrel has no statement body at all, so
        // that is what is required — no arrow, no `function`, no `return`.
        // True of `packages/shared/src/index.ts`, the only intended
        // beneficiary.
        //
        // **`\breturn\b` was too wide and `index.ts` tripped on a FILENAME**
        // (corrected 2026-10-14, Task 5.3.2). `\b` treats the hyphen in
        // `./return-baseline.js` as a word boundary, so adding a module named
        // for the thing it computes — a *return* baseline — made the one
        // intended beneficiary of this exemption look like a file with a
        // statement body, and the run reported `packages/shared/src/index.ts`
        // as a re-implementer of `changeFromClose`. The clause's intent is *no
        // statement body*, so it keys on a `return` that is a **statement** —
        // followed by whitespace or a semicolon — rather than on the letters.
        // `return;`, `return x`, `return (` and `return{` are all covered;
        // `return-baseline.js` and `returnBaselineOf` are not.
        if (
          /export\s*\{[^}]*\bchangeFromClose\b/u.test(file.text) &&
          !/=>/u.test(file.text) &&
          !/\bfunction\b/u.test(file.text) &&
          !/\breturn(?=[\s;({])/u.test(file.text)
        ) {
          return "a re-export barrel with no statement body";
        }

        // **The closes PRODUCER.** `market-bars.ts` declares `LastClose` and
        // implements `readLastCloses`; it supplies one half of the join and
        // performs none of it. Detected by the declaration rather than by
        // name, so the exemption moves if the type does.
        if (/export\s+interface\s+LastClose\b/u.test(file.text)) {
          return "the module that DECLARES the closes type";
        }

        // **A file that hands both halves to the one producer** (added
        // 2026-09-26 by Task 4.2.4, which is the task this clause was written
        // one task ahead of). `index.ts` holds `currentMarketState` and
        // constructs the closes cache, so it matches both sides — and it
        // performs no arithmetic at all: it passes them to
        // `buildMarketOverview`, whose own call count is held at one by
        // `one-producer-of-the-overview-aggregate`. Delegating to the one
        // implementation is the DESIRED state, and a clause that goes red on
        // it is a clause that goes red when the thing it protects is working.
        //
        // **It is safe because clause three does not honour it.** A file that
        // called the builder and also divided by a close would still be
        // caught there, by the arithmetic itself, whatever it is named.
        //
        // **It must not cover the module that DECLARES the builder**, which
        // is how the first version of this exemption was written and what
        // `pnpm break the-proxies-do-their-own-arithmetic` caught in the same
        // session: `market-overview.ts` contains `buildMarketOverview(` in
        // its own signature, so the exemption swallowed the one file the
        // break targets and the substitution went red on clause three alone.
        //
        // **Widened to a SET of producers on 2026-10-13 (Task 5.1.3), and the
        // set is named rather than inferred.** `RelativePerformance.tsx` is
        // the second wiring site of this exact kind: it holds a `Bar` and a
        // `SecurityLastClose` because its props are the route's, performs no
        // arithmetic at all, and hands both to `relativePerformance`, whose
        // own module calls `changeFromClose`. A list of producers keeps the
        // exemption a **named** one — a generic *passes both halves to some
        // function* would exempt the re-implementation too, since an inline
        // join is also a function call.
        if (
          PRODUCERS.some(
            (producer) =>
              new RegExp(`\\b${producer}\\(`, "u").test(file.text) &&
              !new RegExp(`function\\s+${producer}\\b`, "u").test(file.text),
          )
        ) {
          return "a wiring site that hands both halves to a named producer";
        }

        return undefined;
      };

      const reimplementers = joins
        .filter(
          (file) =>
            !file.text.includes("changeFromClose(") &&
            exemption(file) === undefined,
        )
        .map((file) => file.path);

      if (reimplementers.length > 0) {
        throw new InvariantFailure(
          `${String(reimplementers.length)} shipped file(s) can reach both ` +
            "halves of the join and never call `changeFromClose`:\n      " +
            reimplementers.join("\n      ") +
            "\n    That is the shape of the re-implementation: it reads " +
            "`close.close`, it is right for most of the day, and on the " +
            "evening the backfill catches up it reports ≈0.00% for " +
            "everything. The arithmetic is " +
            "`packages/shared/src/live-change.ts`'s, for both processes.",
        );
      }

      // ## Clause three — a division by a close is this arithmetic
      //
      // Independent of the two type names, because an author writes neither
      // and TypeScript never asks them to. What they cannot avoid writing is
      // the division, and a percentage move whose denominator is a close is
      // the thing `changeFromClose` exists to be.
      //
      // Anchored on the one legitimate site: if `live-change.ts` stops
      // matching, the pattern has rotted and this clause is asserting the
      // absence of a shape it can no longer recognise.
      const CLOSE_DENOMINATOR =
        /\/\s*(?:[A-Za-z_$][\w$]*\.)?(?:close|previousClose|previous|basis\w*)\b/u;

      const dividers = shipped.filter((file) =>
        CLOSE_DENOMINATOR.test(file.text),
      );

      const ARITHMETIC_ANCHOR = "packages/shared/src/live-change.ts";

      if (!dividers.some((file) => file.path === ARITHMETIC_ANCHOR)) {
        throw new InvariantFailure(
          `${ARITHMETIC_ANCHOR} no longer divides by a close, and it is this ` +
            "clause's anchor. The pattern that recognises the arithmetic has " +
            "rotted, and a pattern matching nothing passes vacuously.",
        );
      }

      // ## One named exemption, added 2026-10-13 by Task 5.2.2 — and it is
      // ## named AND shaped, because either alone is too wide
      //
      // **The clause caught a real thing and the answer is not a rename.**
      // `fiveMinuteReturn` divides a minute bar's close by **another minute
      // bar's close, five minutes apart on one live tape**. Neither operand
      // is a stored session close, there is no `SecurityLastClose` in the
      // module, and `changeFromClose` cannot express the figure: its whole
      // body is *which session's close is the basis*, and a bar-to-bar return
      // inside one session has no session basis to choose. The ≈0.00% failure
      // this clause exists to catch — the store's last session meeting the
      // live bar's — is structurally unreachable where no stored close is
      // read at all.
      //
      // **Why it is written down rather than left to the pattern.** The
      // clause fired only because the denominator was bound to a variable
      // called `basis`; spelled `older.bar.close` it would not have matched
      // at all, since `CLOSE_DENOMINATOR` allows one `ident.` prefix and that
      // has two. So the exemption exists to make this a **decision on the
      // record** instead of a property of a local's name.
      //
      // **The shape half is what keeps it narrow.** The exemption lapses the
      // moment the module reads anything from the closes side, so a later
      // author who adds a stored close to it — the store-backed fill Gate 1
      // decision 3 defers, with its own reversal trigger — is caught here
      // again, by this clause, in that change.
      const BAR_TO_BAR = [
        {
          path: "apps/backend/src/five-minute-return.ts",
          why: "a minute bar's close against another minute bar's close, five minutes apart on one live tape",
        },
        {
          // **Added 2026-12-22 by Task 8.5.3, on the same reasoning and found
          // the same way** — by this clause going red on the commit that
          // introduced it, which is this check working rather than this check
          // being in the way.
          //
          // `comparisonFrame` normalises every bar in a window against **the
          // first bar of that same window**, so both operands are closes out of
          // one fetched series on one tape and no stored session close is read
          // anywhere in the module. `changeFromClose` cannot express it: its
          // whole body is *which session's close is the basis*, and a
          // first-bar-to-every-bar normalisation inside one window has no
          // session basis to choose. The ≈0.00% failure this clause exists to
          // catch — the store's last session meeting a live bar — is
          // structurally unreachable here.
          //
          // It fired because the denominator is bound to a local called
          // `basis`, exactly as `five-minute-return.ts`' did; spelled
          // `points[0].bar.close` it would not have matched at all. So, for
          // that entry's stated reason, this is a decision on the record rather
          // than a property of a local's name — and the shape half still binds:
          // the exemption lapses the moment this module reads anything from the
          // closes side.
          path: "apps/frontend/src/components/PriceChart/chart-geometry.ts",
          why: "every bar's close against the FIRST bar's close of the same fetched window, for a normalised comparison series",
        },
      ];

      // The anchor: a named exemption whose file no longer divides by a close
      // is an exemption that has outlived its subject, and an exemption list
      // matching nothing is indistinguishable from a pass.
      for (const { path, why } of BAR_TO_BAR) {
        if (!dividers.some((file) => file.path === path)) {
          throw new InvariantFailure(
            `${path} no longer divides by a close, and it is exempt from ` +
              `this clause as ${why}. Delete the exemption in the same ` +
              "change that removed the arithmetic; an exemption nothing " +
              "uses is a hole nobody is watching.",
          );
        }
      }

      const CLOSES_SIDE_READ =
        /\b(?:SecurityLastClose|LastClose|readLastCloses|closesAsOf|previousClose)\b/u;

      const dividing = dividers
        .filter(
          (file) =>
            !file.text.includes("changeFromClose(") &&
            !(
              BAR_TO_BAR.some(({ path }) => path === file.path) &&
              !CLOSES_SIDE_READ.test(file.text)
            ),
        )
        .map((file) => file.path);

      if (dividing.length > 0) {
        throw new InvariantFailure(
          `${String(dividing.length)} shipped file(s) divide by a close ` +
            "without calling `changeFromClose`:\n      " +
            dividing.join("\n      ") +
            "\n    A percentage move measured from a close is " +
            "`changeFromClose`, whatever the operands are named. The branch " +
            "an inline version omits is the same-session one, and omitting " +
            "it is invisible until the evening the backfill catches up.",
        );
      }
    },
  },

  {
    id: "one-pairing-of-a-sector-and-its-benchmark",
    claim:
      "Which ETF is a sector's benchmark is written down in exactly one " +
      "place — `SECTOR_ETFS` in `packages/shared/src/security.ts` — and no " +
      "other shipped file pairs those tickers with anything.",
    check() {
      // **The defect is a PERMUTATION, and it is invisible** (Task 4.3.4).
      // `SECTOR_ETFS` is `Record<Sector, Ticker>`; the overview frame carries a
      // `symbol`, so somebody needs the inverse. A hand-written one — the
      // obvious thing to write, in the module that renders eleven rows — puts
      // XLV's figure on the Financials row with **every number on the screen
      // still right**: it satisfies every arithmetic guard in this repository,
      // passes every state grid, and is invisible in greyscale. The only thing
      // on the row that can contradict it is the printed ticker.
      //
      // ## Keyed on the tickers, because they are what cannot be avoided
      //
      // A re-implementer writes neither `SECTOR_ETFS` nor `Sector`, and
      // TypeScript never asks them to. What they cannot avoid writing is the
      // **symbols themselves**, more than one of them — an inverse map, a
      // `switch`, a lookup array and an `if` chain all do. So the clause is:
      // **no shipped file outside the one home names two or more of the
      // eleven.** One is an example (`sectorOfEtf("XLK")` in a docblock is not
      // a pairing); two is a table.
      //
      // **The first version of this clause required the ticker to be QUOTED,
      // and it passed green on the exact defect it forbids.** The file Task
      // 4.3.5 would write is
      // `Record<string, string> = { XLK: "Technology", XLV: "Health Care", … }`
      // — eleven bare identifier keys, not one of them a string literal, and
      // `pnpm break` would have proved nothing because a break edits the file
      // the check was written around. Produced and kept: `37 invariants hold.`
      // against all eleven pairings sitting in
      // `apps/frontend/src/components/SectorList/`. So the scan is over the
      // **word**, on comment-stripped text — a bare `XLK` token in code is a
      // key, an identifier or a string, and all three are the table.
      //
      // ## The corpus is derived, never a list here
      //
      // The eleven tickers are read out of `SECTOR_ETFS`' own literal. A
      // hard-coded list in this file would be the twelfth home of the thing
      // the check forbids, and `CLAUDE.md` records a check whose corpus was a
      // hard-coded file list as one of four guards that shipped green on the
      // defect they forbade.
      const HOME = "packages/shared/src/security.ts";
      const homeText = readFileSync(resolve(REPO_ROOT, HOME), "utf8");

      const record = /export const SECTOR_ETFS[^=]*=\s*\{([\s\S]*?)\n\};/u.exec(
        homeText,
      );

      if (record === null) {
        throw new InvariantFailure(
          `${HOME} no longer declares \`SECTOR_ETFS\` in the shape this ` +
            "check reads, so the corpus of tickers is empty and every clause " +
            "below would pass vacuously. Repoint it.",
        );
      }

      const tickers = [...record[1].matchAll(/"([A-Z]{2,5})"/gu)].map(
        (match) => match[1],
      );

      const sectors = /export const SECTORS = \[([\s\S]*?)\] as const;/u.exec(
        homeText,
      );
      const declared =
        sectors === null ? 0 : [...sectors[1].matchAll(/"[a-z_]+"/gu)].length;

      // The anchor: as many benchmarks as sectors, or the parse has rotted.
      if (declared === 0 || tickers.length !== declared) {
        throw new InvariantFailure(
          `read ${String(tickers.length)} benchmark ticker(s) against ` +
            `${String(declared)} declared sector(s) in ${HOME}. The two must ` +
            "agree — `SECTOR_ETFS` is total over the union by construction — " +
            "so a mismatch means this check is reading the wrong text.",
        );
      }

      // Word boundaries rather than quotes, so a bare object key counts —
      // and `\bXLE\b` does not match inside `XLRE`, which is the one pair in
      // this set where a substring match would double-count.
      const named = new RegExp(`\\b(?:${tickers.join("|")})\\b`, "gu");

      const offenders = [];

      const walk = (dir) => {
        for (const child of readdirSync(dir)) {
          const path = resolve(dir, child);
          if (statSync(path).isDirectory()) {
            if (child !== "fixtures" && child !== "node_modules") walk(path);
            continue;
          }
          if (!/\.tsx?$/u.test(child)) continue;
          // Tests and stories are excluded with the fixtures: a test naming
          // three ETFs is a fixture, and `one-home-for-the-live-change` draws
          // the same line for the same reason.
          if (/\.(?:test|process|database|stories)\.tsx?$/u.test(child)) {
            continue;
          }

          const relativePath = relative(REPO_ROOT, path);
          if (relativePath === HOME) continue;

          // Comments stripped, trailing ones included: this file's own
          // docblocks name `XLK` and `XLV` in prose, `universe.ts` explains at
          // length why it does not type them out, and `UniverseTable.tsx`
          // quotes an accessible name containing one. None of those is a
          // pairing, and this clause treats two occurrences as proof.
          const text = withoutTrailingComments(readFileSync(path, "utf8"));
          const found = new Set([...text.matchAll(named)].map((m) => m[0]));

          if (found.size > 1) {
            offenders.push(`${relativePath} (${[...found].sort().join(", ")})`);
          }
        }
      };

      for (const root of [
        "apps/backend/src",
        "apps/frontend/src",
        "packages/shared/src",
      ]) {
        walk(resolve(REPO_ROOT, root));
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} shipped file(s) name more than one ` +
            "sector benchmark ticker:\n      " +
            offenders.join("\n      ") +
            `\n    Two or more of those symbols in one file is a second copy ` +
            `of ${HOME}'s table, whatever it is spelled as. Derive it: ` +
            "`SECTOR_BY_ETF` in `packages/shared/src/sector-ranking.ts` is " +
            "the inverse, built once by mapping over `SECTORS`. A " +
            "hand-written pairing is where a permutation comes from, and a " +
            "permutation leaves every figure on the screen correct.",
        );
      }
    },
  },

  {
    id: "one-producer-of-the-overview-aggregate",
    claim:
      "`buildMarketOverview` has at most one call site in shipped backend " +
      "code — one PLACE the join is written, which is not one call per " +
      "batch: Task 4.8.3 counted three per browser opening `/`, because the " +
      "gateway reaches this producer on every connect and every subscribe.",
    check() {
      // **Task 4.1.1's decision 1, held mechanically**: the aggregate is
      // computed once where `currentMarketState` already lives, not
      // recomputed per page and not recomputed twice on the way out.
      //
      // ## It guards a symbol with no caller yet, on purpose
      //
      // Task 4.2.3 builds the join; Task 4.2.4 wires it to a frame. So the
      // count today is **zero**, and the claim is *at most one* rather than
      // *exactly one*. A check that only becomes meaningful after the code it
      // guards is written is a check that is written after the defect.
      //
      // What makes the zero case non-vacuous is the anchor below: the
      // DEFINITION must exist, exactly once. If the builder is renamed and
      // this is not repointed, the check fails rather than passing on an
      // absence.
      //
      // ## Call sites, never files
      //
      // `one-subscriber-on-the-upstream-socket` recorded this lesson the
      // expensive way: its first version counted files, and
      // `pnpm break a-second-subscriber-on-the-upstream-socket` caught it
      // immediately, because a second subscription added BESIDE the first one
      // left the count at 1 and the check green. That is also the likeliest
      // shape of the real regression here — a second publish added next to
      // the existing one.
      const sources = [];

      const walk = (dir) => {
        for (const child of readdirSync(dir)) {
          const path = resolve(dir, child);
          if (statSync(path).isDirectory()) {
            if (child !== "fixtures" && child !== "node_modules") walk(path);
            continue;
          }
          if (!child.endsWith(".ts")) continue;
          // **Widened past `.test.ts`, deliberately.** `index.process.test.ts`
          // and `market-bars.database.test.ts` both end in `.test.ts` today,
          // so the narrow test would have covered them — and the naming is a
          // convention nothing enforces (`CLAUDE.md`: a process-style test
          // named `foo.test.ts` runs in the fast suite). Spelling all three
          // means a `market-overview.database.ts` cannot quietly add a
          // counted call site.
          if (/\.(?:test|process|database)\.ts$/u.test(child)) continue;
          sources.push({
            path: relative(REPO_ROOT, path),
            // Trailing comments too. Today the count is 0 against a bound of
            // "at most 1", so a phantom call site in a comment is absorbed —
            // and the day Task 4.2.4 adds the real one, a comment naming
            // `buildMarketOverview(` would turn this red for nothing.
            text: withoutTrailingComments(readFileSync(path, "utf8")),
          });
        }
      };

      walk(resolve(REPO_ROOT, "apps/backend/src"));

      // ## Classifying every occurrence, after a review walked past the
      // first version
      //
      // That one matched `buildMarketOverview\s*\(` and split on a
      // `function ` lead. **A second exported `const buildMarketOverview =
      // (…) => …` in a new backend file was invisible to both branches** —
      // neither a definition nor a call site — so it neither disturbed the
      // real definition's count nor added one of its own. Green.
      //
      // So the scan is over the NAME, and every occurrence is classified.
      // Anything the classifier does not recognise is ignored (an import
      // specifier, a type position, an `export {}` line), and the two shapes
      // that hide call sites are refused outright.
      const definitions = [];
      const sites = [];
      const aliases = [];

      for (const source of sources) {
        for (const match of source.text.matchAll(/\bbuildMarketOverview\b/gu)) {
          const at = match.index;
          const before = source.text.slice(Math.max(0, at - 24), at);
          const after = source.text.slice(at + "buildMarketOverview".length);
          const where = `${source.path} offset ${String(at)}`;

          // `import { buildMarketOverview as build }` — every call site is
          // then spelled `build(` and this check cannot see one. Refused
          // rather than counted, because the alternative is a count that is
          // silently wrong.
          if (/^\s+as\s+\w/u.test(after)) {
            aliases.push(where);
            continue;
          }

          // `function buildMarketOverview(`, `const buildMarketOverview = (`,
          // and `buildMarketOverview = ` (a reassignment is a redefinition).
          // `==` and `=>` are excluded so a comparison is not a definition.
          if (
            /(?:function|const|let|var)\s+$/u.test(before) ||
            /^\s*=[^=>]/u.test(after)
          ) {
            definitions.push(where);
            continue;
          }

          if (/^\s*\(/u.test(after)) sites.push(where);
        }
      }

      if (aliases.length > 0) {
        throw new InvariantFailure(
          `${String(aliases.length)} place(s) rename \`buildMarketOverview\` ` +
            "on import:\n      " +
            aliases.join("\n      ") +
            "\n    An alias spells every call site as some other name, which " +
            "this check cannot count. A count that is silently wrong is " +
            "worse than no count, so the alias is refused rather than " +
            "followed.",
        );
      }

      if (definitions.length !== 1) {
        throw new InvariantFailure(
          `${String(definitions.length)} definitions of ` +
            "`buildMarketOverview` in apps/backend/src, expected exactly 1" +
            (definitions.length === 0
              ? ". This check refuses a second CALL site, so it must be able " +
                "to find the thing being called: a grep that matches nothing " +
                "looks exactly like a grep that passes. If the builder was " +
                "renamed or moved, repoint this check in the same change."
              : `:\n      ${definitions.join("\n      ")}`),
        );
      }

      if (sites.length > 1) {
        throw new InvariantFailure(
          `${String(sites.length)} call sites build the market overview, ` +
            "expected at most 1:\n      " +
            sites.join("\n      ") +
            "\n    One computation for every browser (Task 4.1.1's decision " +
            "1). A second is a second answer to one question, and the two " +
            "disagree the moment anything reads both.",
        );
      }
    },
  },

  {
    id: "one-writer-of-the-latest-overview-pass",
    claim:
      "The retained overview pass has exactly ONE writer in shipped backend " +
      "code — the producer's own `return`, through " +
      "`latestOverviewPass.recordPass(`. A second write site is a second answer " +
      "to *what did this process last compute*, and the two disagree the " +
      "moment anything reads both.",
    check() {
      // **Task 7.2.5, and the shape of the regression it guards is written
      // down twice already in this file.** `one-subscriber-on-the-upstream-
      // socket` counted FILES in its first version and `pnpm break
      // a-second-subscriber-on-the-upstream-socket` caught it immediately: a
      // second subscription added BESIDE the first left the count at 1 and
      // the check green. `one-producer-of-the-overview-aggregate` records the
      // same lesson. So this counts write SITES.
      //
      // ## What a second writer actually costs
      //
      // `get_market_breadth` reads this holder, and `/`'s own `Market
      // breadth` region reads the frame the same pass carries. A second
      // `record(` — a diagnostics route recording a pass of its own, a
      // scheduled job, a test helper promoted into shipped code — makes *the
      // latest pass* mean two things, and the investigation step and the
      // landing page then report two counts for one market with both
      // individually correct. That is Task 4.7.3's *two true halves, one
      // contradiction* with the halves one process apart.
      //
      // ## No match is a FAILURE
      //
      // A grep whose anchor has moved returns nothing and reads exactly like
      // a pass, so the DEFINITION is asserted to exist too: if the holder is
      // renamed or its method is, this check fails rather than passing on an
      // absence.
      const sources = [];

      const walk = (dir) => {
        for (const child of readdirSync(dir)) {
          const path = resolve(dir, child);
          if (statSync(path).isDirectory()) {
            if (child !== "fixtures" && child !== "node_modules") walk(path);
            continue;
          }
          if (!child.endsWith(".ts")) continue;
          // All three suffixes, for `one-producer-of-the-overview-aggregate`'s
          // recorded reason: the naming is a convention nothing enforces, so
          // a `latest-overview-pass.database.ts` must not quietly add a
          // counted write site.
          if (/\.(?:test|process|database)\.ts$/u.test(child)) continue;
          sources.push({
            path: relative(REPO_ROOT, path),
            text: withoutTrailingComments(readFileSync(path, "utf8")),
          });
        }
      };

      walk(resolve(REPO_ROOT, "apps/backend/src"));

      // The anchor: the holder's own declaration of the method, in the one
      // module that owns it.
      const declarations = sources.filter((source) =>
        /readonly recordPass: \(pass: OverviewPass\) => OverviewPass;/u.test(
          source.text,
        ),
      );

      if (declarations.length !== 1) {
        throw new InvariantFailure(
          `${String(declarations.length)} module(s) declare the retained ` +
            "pass's `recordPass`, expected exactly 1. This check refuses a " +
            "second write site, so it must be able to find the thing being " +
            "written: a grep that matches nothing looks exactly like a pass. " +
            "If `latest-overview-pass.ts` was renamed or its method was, " +
            "repoint this check in the same change.",
        );
      }

      // **The write sites, by the call rather than by the identifier.** A
      // re-implementer cannot avoid writing `.recordPass(` — they can rename
      // the binding freely, which is why the clause keys on the method and
      // not on `latestOverviewPass`.
      //
      // **And the method is named `recordPass` BECAUSE of this clause**,
      // which is the one finding this check produced while being written. Its
      // first draft counted `.record(` and reported **two** write sites: the
      // second is `trailingWindows.record(`, a different structure with a
      // different subject, twenty lines of `index.ts` away. A guard that
      // keyed on a method name this repository already spends elsewhere would
      // be red on the desired state and would be "fixed" by exempting a file
      // — so the method was renamed instead, and the clause now matches
      // exactly what it is about.
      const writes = sources.flatMap((source) =>
        [...source.text.matchAll(/\.recordPass\(/gu)].map(
          (match) => `${source.path} offset ${String(match.index)}`,
        ),
      );

      if (writes.length !== 1) {
        throw new InvariantFailure(
          `${String(writes.length)} site(s) write the retained overview ` +
            "pass, expected exactly 1:\n      " +
            writes.join("\n      ") +
            "\n    The producer records by RETURNING (`index.ts`'s " +
            "`marketOverview`), so there is no way to compute a pass this " +
            "process then does not hold — and exactly one answer to what it " +
            "last computed. A second write beside the first is the " +
            "regression this counts, not a second file.",
        );
      }
    },
  },

  {
    id: "the-aggregate-has-three-producer-paths",
    claim:
      "`overviewMessage(…)` is reached by at most THREE paths in " +
      "`market-gateway.ts` — on connect and on every readable `subscribe` " +
      "message, both through `sendSnapshot()`, and once per applied batch " +
      "from `publishObservations` — the third of them only when a browser " +
      "is attached, since Task 4.8.11, and the first two serving the LAST " +
      "BROADCAST aggregate rather than a join of their own since Task " +
      "4.7.3. Three is NOT endorsed as correct; a fourth is a decision " +
      "somebody has to take rather than a defect to discover.",
    check() {
      // **The count a condition rests on** (Task 4.8.8). Epic 14's repaired
      // 2026-10-07 clause fires on *the aggregate being produced from a call
      // site the three existing on 2026-10-09 do not include* — and a
      // condition keyed on a call-site count reads identically whether
      // anything holds it or not.
      //
      // ## Two checks already stand here and NEITHER counts this
      //
      //  - `the-overview-frame-is-not-a-heartbeat` holds the **feed path**
      //    (four regions that may not mention the word) and the single
      //    **encode site** (`type: "overview"`, at most one).
      //  - `one-producer-of-the-overview-aggregate` holds one call site of
      //    **`buildMarketOverview`**.
      //
      // A fourth *send* of the one encoded frame, from a timer of its own,
      // adds no encode site, mentions the overview in none of those four
      // regions, and calls `buildMarketOverview` not once. **Produced before
      // this check was written**: a `setTimer(() => { if (clients.size > 0)
      // broadcast(overviewMessage()); }, 30_000)` placed immediately after the
      // keepalive — outside its slice by one line — ran against the shipped
      // invariants and reported `50 invariants hold.` That is the file the
      // next story writes, and it was green.
      //
      // ## Why PATHS rather than call sites, and why that is not a timing
      //
      // There are two textual call sites and three ways in, because
      // `sendSnapshot()` has two callers: the connect and the `message`
      // listener. Task 4.8.3 counted it off the wire — a cold `/` receives
      // three `overview` frames and pays three joins, because `overview()` is
      // unmemoised. So the honest count is **callers of `sendSnapshot()` plus
      // direct calls outside it**, and every term in it is read off the text.
      //
      // ## Three is a number this check reports, not a number it defends
      //
      // The claim says so in as many words. Two of the three are arguably one
      // too many already (Task 4.8.3's 11.2 ms of server script per browser
      // opening `/` — **superseded 2026-10-10 by Task 4.8.11, which re-took
      // the per-batch join at 1.521 ms after Task 4.8.7's repair; the count
      // of three is what this check holds and it did not move**).
      //
      // **And the third was conditioned on 2026-10-10 rather than removed**
      // (Task 4.8.11, ADR 0038's dated amendment). `publishObservations` now
      // returns early on `clients.size === 0`, so the per-batch path runs the
      // join only when somebody is listening — re-measured at 1.521 ms a
      // batch with zero clients, 10.3 ms of script a minute at the 6.8-batch
      // midday floor. **This check cannot see that condition and is not
      // asked to**: it counts PATHS, and a guarded path is still a path. What
      // holds the guard is a behavioural assertion in
      // `market-gateway.process.test.ts`, because nothing on the wire can —
      // `broadcast` to an empty map sends no frame either way.
      //
      // **And the first two stopped being joins on 2026-10-10** (Task 4.7.3,
      // ADR 0038's second dated amendment). `sendSnapshot()` serves
      // `lastBroadcastOverview` where there is one, so a cold `/` pays
      // **one** join rather than three once any batch has been broadcast, and
      // the two snapshot paths pay none. The count this check holds is
      // **three paths** and it did not move — a path that serves a
      // remembered value is still a send of the aggregate, and a fourth one
      // is still a fourth cadence. The aggregate is now an **argument** to
      // `overviewMessage`, which is the only reason the sentinel below reads
      // `overviewMessage(` rather than `overviewMessage()`. As with the
      // guard above, **this check cannot see which arm of the `??` ran and is
      // not asked to**: what holds that is a behavioural assertion in
      // `market-gateway.process.test.ts`, because a served aggregate and a
      // recomputed one are the same frame type on the wire.
      //
      // What this check refuses is a **fourth arriving unnoticed** — not a
      // fourth existing.
      const WHERE = "apps/backend/src/market-gateway.ts";
      const text = withoutComments(readAnchored(resolve(REPO_ROOT, WHERE)));

      /**
       * Every occurrence of `name` as a definition or as a call.
       *
       * Deliberately not a parser. `one-producer-of-the-overview-aggregate`'s
       * recorded lesson is that an unclassified occurrence is where a second
       * site hides, so each one is sorted into exactly one bucket and anything
       * unrecognised is ignored by name rather than by accident.
       */
      const occurrencesOf = (name) => {
        const definitions = [];
        const calls = [];

        for (const match of text.matchAll(new RegExp(`\\b${name}\\b`, "gu"))) {
          const at = match.index;
          const before = text.slice(Math.max(0, at - 24), at);
          const after = text.slice(at + name.length);

          if (/(?:function|const|let|var)\s+$/u.test(before)) {
            definitions.push(at);
            continue;
          }

          if (/^\s*\(/u.test(after)) calls.push(at);
        }

        return { definitions, calls };
      };

      const message = occurrencesOf("overviewMessage");
      const snapshot = occurrencesOf("sendSnapshot");

      // **The anchor.** Both names must still be defined exactly once, or this
      // check is counting the absence of something that has simply moved —
      // `CLAUDE.md`'s *a grep that matches nothing looks exactly like a grep
      // that passes*.
      for (const [name, found] of [
        ["overviewMessage", message],
        ["sendSnapshot", snapshot],
      ]) {
        if (found.definitions.length !== 1) {
          throw new InvariantFailure(
            `${WHERE}: ${String(found.definitions.length)} definitions of ` +
              `\`${name}\`, expected exactly 1. This check counts the paths ` +
              "to the overview aggregate, so it must be able to find them. " +
              "If the gateway was restructured, repoint this check in the " +
              "same change — and re-count the paths while you are there.",
          );
        }
      }

      /**
       * A block delimited by its **Prettier-formatted indentation**, with a
       * sentinel proving the slice is the block meant.
       *
       * The same shape as `the-overview-frame-is-not-a-heartbeat`'s regions
       * and for the same recorded reason: a brace matcher is walked past by a
       * destructured parameter, a brace in a string, or a brace in a trailing
       * comment, and three such routes were demonstrated in review.
       */
      const regionOf = ({ name, from, to, sentinel }) => {
        const start = text.indexOf(from);
        if (start === -1) {
          throw new InvariantFailure(
            `${WHERE}: cannot delimit \`${name}\` — no start marker ` +
              `\`${from.trim()}\`. A grep that matches nothing looks ` +
              "exactly like a grep that passes.",
          );
        }

        const stop = text.indexOf(to, start + from.length);
        if (stop === -1) {
          throw new InvariantFailure(
            `${WHERE}: cannot delimit \`${name}\` — no end marker ` +
              `\`${to.trim()}\` after it.`,
          );
        }

        const region = { name, start, end: stop + to.length };

        if (!text.slice(region.start, region.end).includes(sentinel)) {
          throw new InvariantFailure(
            `${WHERE}: the slice taken for \`${name}\` does not contain ` +
              `\`${sentinel}\`, so the end marker matched earlier than the ` +
              "block it delimits. The region is shorter than the code it is " +
              "meant to bound, which is the silent-pass shape.",
          );
        }

        return region;
      };

      const sendSnapshotBody = regionOf({
        name: "sendSnapshot",
        from: "\n      const sendSnapshot = (): void => {",
        to: "\n      };",
        sentinel: "overviewMessage(",
      });

      const publishObservationsBody = regionOf({
        name: "publishObservations",
        from: "\n    publishObservations(observations) {",
        to: "\n    },",
        sentinel: "overviewMessage(",
      });

      const within = ({ start, end }, at) => at > start && at < end;

      // ## The three paths, each named with its cadence
      //
      // Named rather than totalled, because the failure message has to tell
      // the next reader which cadence they added rather than only that the
      // count moved.
      const strays = message.calls.filter(
        (at) =>
          !within(sendSnapshotBody, at) && !within(publishObservationsBody, at),
      );

      if (strays.length > 0) {
        throw new InvariantFailure(
          `${WHERE}: ${String(strays.length)} call(s) to ` +
            "`overviewMessage()` sit outside both known producers:\n      " +
            strays.map((at) => `offset ${String(at)}`).join("\n      ") +
            "\n    The three paths to the aggregate are: on CONNECT and on " +
            "every readable SUBSCRIBE message (both through " +
            "`sendSnapshot()`), and once per APPLIED BATCH from " +
            "`publishObservations`. A fourth is a fourth cadence, and " +
            "`overview()` is unmemoised — every call runs a full join over " +
            "all 518 securities (Task 4.8.11, re-taken after Task 4.8.7's " +
            "`marketDateAt` repair: 1.521 ms a batch, superseding Task " +
            "4.8.3's 3.72 ms; and amended 2026-10-10 by Task 4.7.3 — a cold " +
            "`/` pays ONE join rather than three once any batch has been " +
            "broadcast, because the two snapshot paths serve " +
            "`lastBroadcastOverview`. The PATH count did not move and the " +
            "per-load product is now an estimate of a different thing). " +
            "Epic 14's " +
            "2026-10-07 clause fires on this. Three is not endorsed as " +
            "correct; a fourth is a DECISION, so take it in the epic's own " +
            "file and then repoint this check.",
        );
      }

      // **Both known producers must still hold exactly one call each.** Two
      // calls inside `sendSnapshot` is two sends per connect, which the stray
      // test above cannot see.
      for (const region of [sendSnapshotBody, publishObservationsBody]) {
        const here = message.calls.filter((at) => within(region, at));

        if (here.length !== 1) {
          throw new InvariantFailure(
            `${WHERE}: \`${region.name}\` calls \`overviewMessage()\` ` +
              `${String(here.length)} times, expected exactly 1. Each of ` +
              "the three paths sends the aggregate once; a second send on " +
              "one path is a second join on that path.",
          );
        }
      }

      // **And the two callers of `sendSnapshot()`**, which is what makes the
      // count three rather than two. A third caller is a fourth path even
      // though `overviewMessage()` gained no call site.
      const callers = snapshot.calls.filter(
        (at) => !within(sendSnapshotBody, at),
      );

      if (callers.length !== 2) {
        throw new InvariantFailure(
          `${WHERE}: \`sendSnapshot()\` has ${String(callers.length)} ` +
            "callers, expected exactly 2 — the connect and the `message` " +
            "listener. It sends the aggregate beside the snapshot, so a " +
            "third caller is a fourth path to the join with no new call to " +
            "`overviewMessage()` anywhere. Count the paths, not the call " +
            "sites.",
        );
      }
    },
  },

  // ## Task 4.2.6's two, both on the proxy strip's honest states
  //
  // The first keeps the staleness sentence in one place; the second keeps the
  // rule that produces it keyed on a calendar rather than on a duration. They
  // are separate because they fail separately: a second copy of the words is a
  // sentence that can be corrected alone, and a number in that file is a
  // threshold `LIVE-DATA.md` §11.2 refused with a measurement behind it.

  {
    id: "one-home-for-the-strip-staleness-sentence",
    claim:
      "`last prices of the session` is written in exactly one shipped " +
      "source file — `market-proxies.ts` — so the strip's staleness claim " +
      "cannot be corrected in one place and left standing in another.",
    check() {
      // **This is a CLAIM rather than a noun, which is why it is guarded and
      // `closing prices` is not.** The strip's other new words — `close`,
      // `closing prices` — are domain nouns this product already writes in
      // four files (`chart-alternative.ts`, `UniverseTable.tsx`,
      // `SecurityIdentity.tsx`), and a grep for one of those is a check
      // nobody can keep green: `one-home-for-the-feed-words` declines to
      // grep `live` for exactly that reason, and says so.
      //
      // `last prices of the session` is different in kind. It is a statement
      // that the figures beside it are **not current**, derived from the
      // calendar rather than read off the wire, and it is the only such
      // statement on a screen whose other surfaces are all silent about
      // staleness by decision (Story 3.10's one-home rule, five surfaces,
      // each with a measurement behind it). A second surface writing it is a
      // second staleness verdict on the landing page.
      const HOME = "apps/frontend/src/market/market-proxies.ts";
      const LITERAL = "last prices of the session";

      const homes = [
        resolve(REPO_ROOT, "apps/frontend/src"),
        resolve(REPO_ROOT, "apps/backend/src"),
        resolve(REPO_ROOT, "packages/shared/src"),
      ]
        .flatMap((directory) => sourceFilesUnder(directory))
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .filter(({ text }) => withoutComments(text).includes(LITERAL))
        .map(({ path }) => relative(REPO_ROOT, path));

      if (homes.length === 0) {
        throw new InvariantFailure(
          `No shipped source file writes "${LITERAL}". It is the strip's ` +
            "only staleness claim and it lives in " +
            `${HOME}; if the wording changed, change it here too — and read ` +
            "Task 4.2.6 first, because the sentence is the absolute rule the " +
            "universe table is deliberately not being given.",
        );
      }

      if (homes.length !== 1 || homes[0] !== HOME) {
        throw new InvariantFailure(
          `"${LITERAL}" should be written only in ${HOME}, and is in:\n      ` +
            homes.join("\n      ") +
            "\n      A second surface saying a figure is not current is a " +
            "second staleness verdict on the landing page, and Story 3.10 " +
            "settled that a degradation is announced in one place.",
        );
      }
    },
  },

  {
    id: "the-proxy-strip-dates-a-figure-from-a-calendar",
    claim:
      "The strip decides whether a figure is current by READING THE TRADING " +
      "CALENDAR: `market-proxies.ts` calls `marketSessionStateAt`, which is " +
      "ADR 0028's instrument and the only thing here that is not a duration.",
    check() {
      // **`LIVE-DATA.md` §11.2 refused a per-security staleness threshold
      // with a measurement behind it**: the ordinary maximum gap between one
      // security's bars is **187 minutes**, with a p50 of one minute, so a
      // surface reporting silence as a fault cries wolf on thin names all
      // day. Story 3.10 held that line and `ProxyReading.note` says so in as
      // many words — *an age, never a verdict*.
      //
      // The regression is not a verdict word, it is the calendar being
      // **replaced** by arithmetic: `if (now - instant > FIVE_MINUTES)`. That
      // reads as a repair, it is one line, and it is invisible in a green
      // suite because every fixture in this file is inside whatever window
      // its author picked. What is left behind is a file with no calendar
      // read in it, which is what this asserts and what the break performs.
      //
      // ## What this DOESN'T assert, and why the second half was deleted
      //
      // It shipped for one review round with a second clause: *and the file
      // holds no numeric literal but `0` and `1`*. That was a tripwire with a
      // hole at both ends and it is gone.
      //
      // It **missed** the thing it was for — `3e5` and `0x493e0` are 300,000
      // and neither matches `\b\d[\d_]*\b` as a bare integer, so
      // `const STALE_AFTER_MS = 3e5;` satisfied it. And it would have gone
      // **red for nothing**, repeatedly: `withoutComments` strips only
      // full-line `//`, so a trailing comment carrying a digit — this file's
      // house style — trips it, as do `slice(0, 10)`, `toFixed(2)`, a
      // `/\d{4}-\d{2}/` regex and any string containing a year. Its own
      // first version went red on `figures.length > 0`.
      //
      // A check that fires on an innocent edit long before it fires on the
      // defect is a check somebody eventually deletes in a hurry, and the
      // honest version is the clause above: the calendar is read here, and a
      // reviewer reads what it is read FOR.
      const path = "apps/frontend/src/market/market-proxies.ts";
      const text = withoutComments(
        readFileSync(resolve(REPO_ROOT, path), "utf8"),
      );

      // **The CALL rather than the name**, so an import left behind by a
      // substitution does not satisfy it — which is exactly the residue the
      // break leaves and the shape the real regression takes.
      if (!text.includes("marketSessionStateAt(")) {
        throw new InvariantFailure(
          `${path} no longer CALLS \`marketSessionStateAt\`. The absolute ` +
            "staleness rule is keyed on ADR 0028's instrument — the last " +
            "session whose bell has rung — and nothing else in this " +
            "repository answers that question without a clock in the browser " +
            "(`a-second-clock-on-the-landing-page` refuses one on this " +
            "route). A rule that has stopped reading the calendar is reading " +
            "a duration, and `LIVE-DATA.md` §11.2 refused one with a " +
            "measurement behind it: an ordinary maximum gap of 187 minutes " +
            "between one security's bars.",
        );
      }
    },
  },

  {
    id: "the-landing-route-has-a-spec-that-drives-a-figure",
    claim:
      "A browser spec drives an `overview` frame and asserts the figure it " +
      "carries — because a spec that only checks the seven regions are NAMED " +
      "passes long before any of them holds a number.",
    check() {
      // **Written because the spec it guards went missing from the PR named
      // after it.** Story 4.2's close, 2026-09-26. Task 4.2.8 wrote a 584-line
      // spec, ran it green, and recorded it in its task file, in
      // `docs/GAPS.md` and in a commit message — and the commit staged
      // `planning` and `docs` only, so `main` received the prose and not the
      // mechanism. `pnpm verify` and `pnpm e2e` were both green without it,
      // because a suite cannot miss a file it has never heard of.
      //
      // That is `CLAUDE.md`'s own shape: a claim about a mechanism reads
      // identically whether the mechanism is there or not.
      //
      // **It keys on the FRAME rather than on a filename or a test id.** A
      // filename makes a rename look like a regression; a `data-testid` is not
      // how this spec locates anything (it reaches the cell through the row
      // holding the symbol). Driving `type: "overview"` is the one thing only a
      // spec that actually exercises this wire can do — `landing-route.spec.ts`
      // scores zero on it, which is the discrimination this check needs.
      // `sourceFilesUnder` returns `{ path, text }` and throws an
      // InvariantFailure of its own if the directory is empty or gone — so the
      // "a glob that matches nothing looks like a pass" case is already
      // covered upstream and is not re-implemented here.
      const specs = sourceFilesUnder(resolve(REPO_ROOT, "e2e/specs")).filter(
        ({ path }) => path.endsWith(".spec.ts"),
      );

      const driving = specs.filter(({ text }) => {
        const body = withoutComments(text);
        return (
          body.includes('type: "overview"') &&
          /toHaveText|toContainText|innerText|textContent/u.test(body)
        );
      });

      if (driving.length === 0) {
        throw new InvariantFailure(
          "no spec under e2e/specs drives an `overview` frame and asserts the " +
            "figure it carries. Asserting the seven region NAMES is not this: " +
            "a region is named long before it holds a number, and the spec " +
            "that asserted a proxy figure was once written, run green, " +
            "recorded in three documents and never committed.",
        );
      }
    },
  },

  {
    id: "each-overview-section-names-its-own-set",
    claim:
      "The join's answer is split into sections by POSITIVE membership — each " +
      "section names the set it is about, and the movers section names the " +
      "one eligibility pass — so widening the join cannot flood a section " +
      "that was defined as `everything else`.",
    check() {
      // **Task 4.4.1, and it is a defect found by shaping Story 4.4 rather
      // than by anything mechanical.** The proxy section was
      // `entries.filter((entry) => !isSectorSymbol.has(entry.symbol))` — true
      // of exactly the four index proxies while the join is handed fifteen
      // symbols, and true of **every non-sector security in the universe** the
      // moment Story 4.4's breadth count widens it to 503 equities. Hundreds
      // of cells in a strip built for four, a ~56 KB frame, and
      // `market-proxies.ts`' five folds (`newest`, `sharedBasis`,
      // `sharedClosingSession`) computing over 507 entries. **No compile
      // error, no failing test**, and every individual number on the screen
      // correct.
      //
      // Story 4.3's comment there warned against a *slice* and could not cover
      // this, because the sector predicate is positive and the proxy one was
      // not — so the two sections looked symmetrical and were not.
      //
      // ## Why the claim is "names its own set" rather than "has no `!`"
      //
      // A negation is the shape the defect took, not the thing that is wrong
      // with it. What is wrong is that *not a sector* is a definition of
      // **everything else**, and a section of a frame is never everything
      // else. So the check asserts the positive form: the `proxies:` predicate
      // must consult a proxy set and the `sectors:` predicate a sector set,
      // which is a clause the re-implementer cannot avoid writing — the
      // property names are the wire's and the call is
      // `toWireMarketOverview`'s.
      //
      // Three failure modes, and all three are red rather than absent: a
      // negated predicate, a section handed the answer **whole**
      // (`proxies: entries`), and a section taken by `.slice()`, which Story
      // 4.3's own comment already argued against in prose with nothing
      // checking it.
      //
      // ## No match is a FAILURE
      //
      // A grep whose anchor has moved returns nothing and reads exactly like a
      // pass — `CLAUDE.md`'s own note about a prose re-measure rotting
      // silently. So a missing `proxies:` or `sectors:` property, or more than
      // one of either, is reported rather than tolerated.
      const path = resolve(REPO_ROOT, "apps/backend/src/index.ts");
      const text = withoutTrailingComments(readFileSync(path, "utf8"));

      // ## The `movers` row, added 2026-10-08 by Task 4.5.4
      //
      // **It names a BINDING rather than a membership set, and that is the
      // shape taken from `breadth-is-counted-over-the-equities-alone` rather
      // than from the two rows above.** Two reasons it cannot be theirs: a
      // top-N legitimately *is* a slice, which the refusal below forbids
      // outright; and the movers section is not a subset of the join's answer
      // picked by symbol, it is the **eligibility pass** over the equity
      // subset — one array, shared with the breadth count, which is what makes
      // `movers.eligible` and `breadth.measured` the same number rather than
      // two filters agreeing.
      //
      // So the two halves live in two checks, deliberately: this one asserts
      // the section names the one binding, and
      // `breadth-is-counted-over-the-equities-alone` asserts that binding is
      // one pass over the 503 equities. The defect this row refuses is
      // `movers: eligibleMoves(entries, …)` — a **second** pass over the whole
      // universe, which typechecks, runs, and draws five plausible rows
      // including `SPY` and `XLE` beside the two regions already asserting
      // those same figures, with a denominator that disagrees with the count
      // directly above it on screen.
      /**
       * What each section's predicate must name, by the section's own name.
       *
       * `what` is the noun the failure message uses, because the three rows
       * fail for two different reasons.
       */
      const SECTIONS = [
        ["proxies", /\bisProxySymbol\b/u, "a POSITIVE membership test"],
        ["sectors", /\bisSectorSymbol\b/u, "a POSITIVE membership test"],
        ["movers", /\beligible\b/u, "the one eligibility pass"],
        // ## The `unusual` row, added 2026-10-15 by Task 5.4.2
        //
        // **It names the BINDING, the `movers` row's shape rather than the two
        // above it**, and for the same reason doubled: this section is not a
        // subset of the join's answer picked by symbol either, it is a SECOND
        // PASS over the eligibility pass's own array — a narrower predicate
        // computed downstream, which is what makes `unusual.tracked` and
        // `movers.tracked` the same number rather than two filters agreeing.
        //
        // The defect it refuses is the one Story 5.4's Gate 1 struck the word
        // *split* out for: a hand-rolled pass of this region's own
        // (`moves: equities.flatMap(…)`), which calls `eligibleMoves` nowhere,
        // leaves the one-pass clause intact, typechecks, runs — and loses the
        // **window**, because an author writing their own pass has no reason
        // to remember one. Three counts on one screen over two populations,
        // every figure well-formed.
        ["unusual", /\beligible\b/u, "the one eligibility pass"],
      ];

      /**
       * **One section property's whole VALUE, by a balanced walk** — added
       * 2026-10-15 by Task 5.4.2, because the first version read the property
       * **to the end of its line** and a section no longer fits on one.
       *
       * ## Why the line version had to go, which is not a formatting detail
       *
       * `unusual: unusualActivity({` wraps under Prettier, so a line-keyed
       * clause reads the value as `unusualActivity({` — which contains no set,
       * no negation and no slice. That is red on the **desired state** as well
       * as on the defect, and the honest-looking repair when a check is red on
       * the desired state is to make the check say less. Both failures are this
       * repository's named decay mode: a guard whose corpus silently excludes
       * the section the next story adds is
       * `one-home-for-imperative-navigation`'s first version, which was green
       * on the file Epic 5 writes.
       *
       * ## The walk, and the hazard `CLAUDE.md` records
       *
       * It tracks all three delimiter kinds from the colon and stops at the
       * first **depth-0** comma or at the closing delimiter of the object the
       * property sits in. It is deliberately not *the first `{` to its matching
       * `}`*: that is the shape `the-overview-frame-is-not-a-heartbeat` records
       * being **walked past by a destructured parameter**, and every section's
       * value here contains one (`(entry) => …`, `({ symbol }) => …`). A value
       * that does not start with a brace at all — `movers: eligible` — is the
       * common case and the walk handles it by the same rule.
       *
       * **The residue, stated rather than implied.** A depth-0 comma inside a
       * **string literal** would truncate the value early; the text is
       * comment-stripped already, no section's value holds a string today, and
       * a truncation makes the positive clause **fail** rather than pass, which
       * is the one direction a reader can afford.
       */
      const sectionValues = (where, name) => {
        const values = [];
        const property = new RegExp(String.raw`\b${name}\s*:`, "gu");

        for (const match of where.matchAll(property)) {
          const from = match.index + match[0].length;
          let depth = 0;
          let index = from;

          for (; index < where.length; index += 1) {
            const char = where[index];

            if (char === "(" || char === "{" || char === "[") {
              depth += 1;
            } else if (char === ")" || char === "}" || char === "]") {
              // Depth 0 and a closing delimiter: the object this property sits
              // in has ended, so the value has too.
              if (depth === 0) break;
              depth -= 1;
            } else if (char === "," && depth === 0) {
              break;
            }
          }

          values.push(where.slice(from, index));
        }

        return values;
      };

      for (const [section, owns, what] of SECTIONS) {
        const found = sectionValues(text, section);

        if (found.length !== 1) {
          throw new InvariantFailure(
            `apps/backend/src/index.ts has ${String(found.length)} ` +
              `\`${section}:\` properties, expected exactly 1. This check ` +
              "reads the one place the overview aggregate is split into " +
              "sections; it cannot read a split that has moved or been " +
              "duplicated, and a grep that matches nothing looks exactly " +
              "like a pass.\n    **Zero also means the section is passed by " +
              "SHORTHAND** — `unusual,` rather than `unusual: …` — which is " +
              "how a section hides from this check entirely: there is no " +
              "value beside the name to read. Name the derivation at the " +
              "section.",
          );
        }

        const predicate = found[0];

        if (!owns.test(predicate)) {
          throw new InvariantFailure(
            `the overview's \`${section}:\` section does not name its own ` +
              `set:\n      ${section}:${predicate}\n    It must consult ` +
              `${String(owns)} — ${what}. A section ` +
              "defined as the complement of another one, or handed the " +
              "join's answer whole, is correct only for as long as nobody " +
              "widens the join: Story 4.4's breadth count asks it about 503 " +
              "equities, and a complement then puts all of them in the proxy " +
              "strip with no compile error and no failing test.",
          );
        }

        if (/!/u.test(predicate) || /\.slice\(/u.test(predicate)) {
          throw new InvariantFailure(
            `the overview's \`${section}:\` section is taken by negation or ` +
              `by position:\n      ${section}:${predicate}\n    Positive ` +
              "membership only. A negation is the complement of some other " +
              "set and grows when the join does; a slice silently shifts the " +
              "day a fifth index proxy or a twelfth sector is tracked.",
          );
        }
      }
    },
  },

  {
    id: "breadth-is-counted-over-the-equities-alone",
    claim:
      "Breadth is counted over the EQUITIES ALONE, by positive membership " +
      "from `UNIVERSE` by `kind` — never over the join's whole answer, " +
      "which holds the four index proxies and the eleven sector SPDRs " +
      "beside their own constituents. How many that is comes from " +
      "`UNIVERSE.md` §17, never from a literal: this check is structural " +
      "and gates on the SET, not on a count. All THREE counting functions — " +
      "`eligibleMoves`, `marketBreadth` and `industryBreadth` — are named in " +
      "exactly two files, with no per-file and no per-name exemption " +
      "anywhere.",
    check() {
      // **The owner's Gate 1 decision 2 for Story 4.4, and the defect it
      // guards is the shortest thing to write.** Task 4.4.4 widened the join
      // to all 518 because breadth is the first consumer that needs the whole
      // universe — so `entries` is now sitting there, already the right shape,
      // and `marketBreadth(entries, …)` compiles, runs, and produces three
      // plausible counts over the wrong set.
      //
      // What is wrong with it is not an error anybody can see: a count that
      // includes `SPY` and the eleven sector SPDRs **alongside their own
      // constituents** makes this region and `Market proxies` non-independent
      // — in a one-sided market all fifteen fall the same way as the names
      // inside them, shifting the figure by up to ~2.9 points toward the
      // majority. Every number on screen is individually correct and the
      // region answers a question no reader asked.
      //
      // **This check's own first draft passed wrongly on exactly that**, and
      // the transcript is in Task 4.4.4: it asserted the `breadth:` section
      // was derived from `entries`, which the defect satisfies by being the
      // defect. The clause that catches it is the one the re-implementer
      // cannot avoid writing — the SET, named positively — so the check is in
      // two halves: the section must name the binding, and the binding must
      // name the set.
      //
      // ## No match is a FAILURE, for `each-overview-section-names-its-own-set`'s
      // reason
      //
      // A grep whose anchor has moved returns nothing and reads exactly like a
      // pass. Both halves are therefore "exactly one, or report it".
      const path = resolve(REPO_ROOT, "apps/backend/src/index.ts");
      const text = withoutTrailingComments(readFileSync(path, "utf8"));

      /**
       * The two statements, each as a property or binding and everything to
       * the end of its line, with the clause that line must contain.
       *
       * The call is Prettier-formatted, so each is one line; a line that
       * wrapped would read short here and fail on its clause rather than pass
       * on a truncation.
       */
      /**
       * **Re-scoped 2026-10-08 by Task 4.5.4, and deliberately rather than by
       * widening a regex.**
       *
       * `marketBreadth` took the entries until that task extracted the
       * eligibility pass so the movers could be a selection from the **same
       * array** this count is a tally of. So `breadth:` no longer names
       * `equities` directly and the old two-link chain would have gone **red
       * on the desired state** — the failure mode where the honest repair is
       * to make the check say less. It says more instead: the chain is now
       * three links, and the middle one is the claim that was previously
       * free.
       *
       *   breadth:  →  the eligible binding  →  equities  →  isEquitySymbol
       *
       * Each link is *exactly one, or report it*, for the reason below: a grep
       * whose anchor has moved returns nothing and reads exactly like a pass.
       */
      const CLAUSES = [
        ["breadth:", /\bbreadth:([^\n]*)/gu, /\beligible\b/u],
        ["const eligible =", /\bconst eligible =([^\n]*)/gu, /\bequities\b/u],
        [
          "const equities =",
          /\bconst equities =([^\n]*)/gu,
          /\bisEquitySymbol\b/u,
        ],
      ];

      for (const [what, where, owns] of CLAUSES) {
        const found = [...text.matchAll(where)];

        if (found.length !== 1) {
          throw new InvariantFailure(
            `apps/backend/src/index.ts has ${String(found.length)} ` +
              `\`${what}\` statements, expected exactly 1. This check reads ` +
              "the one place the breadth count is taken and the one place " +
              "its set is derived; it cannot read either if it has moved or " +
              "been duplicated, and a grep that matches nothing looks " +
              "exactly like a pass.",
          );
        }

        if (!owns.test(found[0][1])) {
          throw new InvariantFailure(
            `\`${what}\` does not name ${String(owns)}:\n      ${what}` +
              `${found[0][1]}\n    Breadth is counted over the equities ` +
              "alone, derived from `UNIVERSE` by `kind` and tested " +
              "positively. The join has seen the whole universe since Task " +
              "4.4.4, so the whole answer is " +
              "sitting there in the right shape — and a count over it " +
              "includes the fifteen funds beside their own constituents, " +
              "which makes this region and `Market proxies` " +
              "non-independent and shifts the figure by up to ~2.9 points " +
              "with every number on screen individually correct.",
          );
        }
      }

      // And positively: a complement of the two fund sets is the same defect
      // spelled as a filter, and it grows the day a sixteenth fund is tracked.
      const binding = [...text.matchAll(/\bconst equities =([^\n]*)/gu)][0][1];

      if (/!/u.test(binding) || /\.slice\(/u.test(binding)) {
        throw new InvariantFailure(
          `the equity set is taken by negation or by position:\n      ` +
            `const equities =${binding}\n    Positive membership only — ` +
            "`equityTickers()` derives it from `UNIVERSE` by `kind`. *Not a " +
            "fund* is a definition of everything else, which is what the " +
            "proxy section already cost once.",
        );
      }

      // ## And exactly ONE eligibility pass — the clause the chain above
      // cannot hold on its own (Task 4.5.4)
      //
      // The three links say the breadth count is a tally of a pass over the
      // equities. They say nothing about a **second** pass: `movers:
      // eligibleMoves(entries, { asOf, marketOpen })` leaves every link
      // intact, typechecks, runs, and ranks over all 518 — which puts `SPY`
      // and `XLE` among the day's movers twenty-four pixels from two regions
      // already asserting those same figures, and gives the ranked list a
      // denominator that disagrees with the count directly below it.
      //
      // One pass is also the only thing that makes `movers.eligible` and
      // `breadth.measured` the same number **by construction** rather than by
      // two filters agreeing — and the thing that drifts between two filters
      // is never the loop, it is the predicate: the five-minute window, the
      // `state === "live"` test and the session filter all live inside it.
      const passes = [...text.matchAll(/\beligibleMoves\(/gu)];

      if (passes.length !== 1) {
        throw new InvariantFailure(
          `apps/backend/src/index.ts calls \`eligibleMoves(\` ` +
            `${String(passes.length)} time(s), expected exactly 1. The ` +
            "eligibility pass is shared: `Market breadth` tallies it and " +
            "`Movers` ranks it, so a second call is two populations with one " +
            "screen's worth of sentences about them. A pass over `entries` " +
            "rather than `equities` ranks the fifteen funds beside their own " +
            "constituents and still satisfies every clause above.",
        );
      }

      // ## And the CORPUS, because every clause above reads one file (Task
      // 7.2.5)
      //
      // Until this task the whole check was `index.ts`, which was right while
      // `index.ts` was the only place that could count. Story 7.2 adds a
      // **tool** that reports breadth to an investigation, and the obvious
      // implementation of it — the one the task file had to argue against —
      // is `marketBreadth(eligibleMoves(entries, …))` inside
      // `tool-market-breadth.ts`. That typechecks, runs, produces three
      // plausible counts, satisfies all four clauses above (they never look
      // at this file), and reports a figure that can differ from the one `/`
      // draws with both individually correct.
      //
      // **The clause a re-implementer cannot avoid is the CALL**, not the
      // name of a binding: a tool that wants a count has to reach one of
      // these two functions. So both are counted across every shipped backend
      // file, and the only places permitted to name them are the module that
      // DEFINES them and the one producer that calls them.
      //
      // `market-overview.ts` is deliberately NOT exempt — it declares the
      // entry type the count is taken over and must not acquire a count of
      // its own. **That sentence is literally true and was kept literally
      // true** (Task 8.6.1, amended at review): the third counting name's
      // first draft was imported by that module and needed a per-name
      // carve-out here, so the one file whose guard comment says it has no
      // exemption would have been the one file with one. The arithmetic is
      // injected into `overviewPassOf` as an argument instead, from
      // `index.ts`, which is already a home — so there is one home set for
      // all three names and no exemption anywhere.
      //
      // ## THREE names since Task 8.6.1
      //
      // `industryBreadth` is the same tally over one GICS industry group, and
      // a new name no check can see is this repository's most-recorded defect
      // shape — so it joins the corpus rather than sitting outside it. The
      // alternation is built from the list below so a name added there is a
      // name the walk counts; a regex spelled separately is the half that
      // goes stale.
      const COUNTING_NAMES = [
        "eligibleMoves",
        "marketBreadth",
        "industryBreadth",
      ];

      const COUNTERS = new RegExp(
        String.raw`\b(${COUNTING_NAMES.join("|")})\s*\(`,
        "gu",
      );

      const HOMES = new Set([
        // The definitions.
        "apps/backend/src/market-breadth.ts",
        // The one producer, whose clauses are asserted above.
        "apps/backend/src/index.ts",
      ]);

      const elsewhere = [];

      const walkBackend = (dir) => {
        for (const child of readdirSync(dir)) {
          const childPath = resolve(dir, child);
          if (statSync(childPath).isDirectory()) {
            if (child !== "fixtures" && child !== "node_modules")
              walkBackend(childPath);
            continue;
          }
          if (!child.endsWith(".ts")) continue;
          // All three suffixes, for `one-producer-of-the-overview-aggregate`'s
          // recorded reason — the naming is a convention nothing enforces.
          if (/\.(?:test|process|database)\.ts$/u.test(child)) continue;

          const where = relative(REPO_ROOT, childPath);
          if (HOMES.has(where)) continue;

          const body = withoutTrailingComments(readFileSync(childPath, "utf8"));
          for (const call of body.matchAll(COUNTERS)) {
            // The name is reported beside the offset: three functions share
            // this clause now, and *which one* is what a reader needs first.
            elsewhere.push(
              `${where} offset ${String(call.index)} — \`${call[1]}(\``,
            );
          }
        }
      };

      walkBackend(resolve(REPO_ROOT, "apps/backend/src"));

      if (elsewhere.length > 0) {
        throw new InvariantFailure(
          `${String(elsewhere.length)} site(s) outside the producer count ` +
            "the market's breadth:\n      " +
            elsewhere.join("\n      ") +
            "\n    `eligibleMoves`, `marketBreadth` and `industryBreadth` are " +
            "called in exactly two places — `market-breadth.ts`, which " +
            "defines them, and `index.ts`'s one pass over the equities, whose own " +
            "set and population are asserted by the clauses above. A second " +
            "count anywhere else (an investigation tool, a diagnostics " +
            "route, a scheduled job) is a second answer to one question at a " +
            "second instant, so the figure it reports and the figure `/` " +
            "draws can differ with both individually correct. Read the " +
            "retained pass instead (`latest-overview-pass.ts`) — and note " +
            "that a recomputed join is also the one call shape Epic 13's " +
            "replay has to refuse, because it filters on `status = " +
            "'active'`, the market we track NOW.",
        );
      }
    },
  },

  {
    id: "the-settle-is-one-token-twice",
    claim:
      "The sector list's travel states `--motion-duration-settle` TWICE — as " +
      "the delay and as the duration — with no time literal in the " +
      "stylesheet and no timer or `transitionend` in the component, so " +
      "`prefers-reduced-motion` collapses both halves together.",
    check() {
      // **The defect is a delay, and every re-implementation of this treatment
      // writes one.**
      //
      // The two events the sector region shows — a figure changing and a
      // position changing — are separated in **time**: one settle of stillness,
      // then one settle of travel. `LIVE-DATA.md` §7.4 is why (n=445 minutes,
      // intra-minute spread 243 ms p50 against a 900 ms decay, so all eleven
      // discs are lit together for ~650 ms however many frames carried them),
      // and the owner took it on 2026-09-27 against drawing them coincident.
      //
      // What makes it safe under `prefers-reduced-motion` is **one token in
      // both positions**: `tokens.css` resolves `--motion-duration-settle` to
      // `0ms` at the one layer that answers the preference, so the pause and
      // the travel vanish together. Any other spelling leaves a reader who
      // asked for less motion **waiting 240 ms for nothing** — a literal
      // `240ms` in the delay, a `transition-delay` of its own, a
      // `setTimeout` before the release, or a release hung off `transitionend`
      // (which at `0ms` may never fire at all, leaving the row under a
      // transform nobody cleared, on its neighbour's line, with every printed
      // ordinal correct).
      //
      // **Three clauses, because the delay has three homes and only one of
      // them is the obvious one.** A check over the stylesheet alone is green
      // against a `setTimeout` in the component, which is exactly where the
      // next author will put it: the sequencing reads as logic rather than as
      // style.
      const STYLES =
        "apps/frontend/src/components/RankedList/RankedList.module.css";
      const COMPONENT =
        "apps/frontend/src/components/RankedList/RankedList.tsx";

      const css = readFileSync(resolve(REPO_ROOT, STYLES), "utf8");

      // The declaration itself, whatever Prettier did to its line breaks.
      const declaration = /transition:[^;]*;/gu;
      const transitions = [...css.matchAll(declaration)].map(([text]) =>
        text.replaceAll(/\s+/gu, " "),
      );

      if (transitions.length !== 1) {
        throw new InvariantFailure(
          `${STYLES} holds ${String(transitions.length)} \`transition\` ` +
            "declarations; this check reads one. **One declaration for all " +
            "eleven rows is also what makes a stagger unrepresentable** — " +
            "refused twice, because it encodes an order the data does not " +
            "have and lengthens the gesture from 240 ms to 640.",
        );
      }

      const [travel = ""] = transitions;
      const settles = travel.split("var(--motion-duration-settle)").length - 1;

      if (settles !== 2) {
        throw new InvariantFailure(
          `${STYLES}'s travel names \`--motion-duration-settle\` ` +
            `${String(settles)} times, not twice:\n      ${travel}\n` +
            "    The stillness and the travel are the SAME token in the delay " +
            "and the duration. Anything else — a literal, a second token, a " +
            "`transition-delay` of its own — is a pause reduced motion cannot " +
            "collapse, and the reader who asked for less motion waits 240 ms " +
            "for nothing.",
        );
      }

      // A time literal anywhere in the declaration is the same defect wearing
      // the token's clothes: `240ms 240ms` reads identically on screen and is
      // 240 ms of nothing under the preference.
      if (/\d\s*m?s\b/u.test(travel)) {
        throw new InvariantFailure(
          `${STYLES}'s travel carries a time literal:\n      ${travel}\n` +
            "    Reduced motion is answered at the token layer, once. A " +
            "component that spells a duration is the only way to get that " +
            "wrong.",
        );
      }

      const source = readFileSync(resolve(REPO_ROOT, COMPONENT), "utf8");

      // **The call forms rather than the words**, so the comments that explain
      // why neither is used do not trip it: `withoutComments` here strips only
      // full-line `//`, and this file argues both traps in block comments.
      const timers = [
        ["setTimeout(", "a timer before the release"],
        ['transitionend"', "a release hung off `transitionend`"],
        ["onTransitionEnd", "a release hung off `transitionend`"],
        // **The Web Animations API is the re-implementation this check would
        // otherwise be green on**, and it is the likeliest one: a FLIP written
        // with `element.animate([...], { duration: 240, delay: 240 })` is a
        // textbook FLIP, it needs no stylesheet at all, and **it does not
        // consult `prefers-reduced-motion`** — so the reader who asked for less
        // motion gets the whole gesture, at full length, with nothing in the
        // tree saying so.
        [".animate(", "the Web Animations API, which reads no media query"],
      ].filter(([token = ""]) => source.includes(token));

      if (timers.length > 0) {
        throw new InvariantFailure(
          `${COMPONENT} reaches for ${timers
            .map(([, what]) => what)
            .join(" and ")}. The inverse and its release are written in ONE ` +
            "commit — applied with the transition suppressed, one forced " +
            "reflow, then removed — so the element's resting state is " +
            "`transform: none` before the effect returns and there is nothing " +
            "left to clear. A timer is a delay JavaScript owns, which reduced " +
            "motion cannot resolve to zero; `transitionend` at `0ms` may not " +
            "fire at all, and the row is left sitting on its neighbour's line " +
            "with every printed ordinal correct — which is what would make it " +
            "survive a review.",
        );
      }
    },
  },

  {
    id: "one-classifier-for-the-direction-of-a-move",
    claim:
      "Which of three buckets a move falls into is decided in exactly one " +
      "place — `directionOf` in `packages/shared/src/price-direction.ts` " +
      "— and no other shipped file classifies a percentage by comparing " +
      "it against zero.",
    check() {
      // **The three existing guards on this seam cannot see a second
      // classifier, and that is measured rather than assumed** (Task 4.4.2).
      //
      //   - `one-producer-of-the-overview-aggregate` counts join call sites
      //     and `type: "overview"` encodes;
      //   - `one-home-for-the-live-change`'s strongest clause keys on **a
      //     division by a close** — and a count classifies by
      //     **comparison**, so it has no division to match;
      //   - `one-pairing-of-a-sector-and-its-benchmark` is about the ticker
      //     table.
      //
      // So `percent > 0 ? "advancing" : percent < 0 ? "declining" :
      // "unchanged"` passes all three. Produced before this check existed, in
      // `apps/backend/src/market-breadth.ts`, and the run said
      // `39 invariants hold.`
      //
      // ## What the defect costs, which is why a comparison is worth a guard
      //
      // Two things, and the second is the one nothing else would catch.
      //
      // **It classifies on the raw sign.** A +0.004% move prints `0.00%` and
      // would be counted an advancer — a breadth figure reading *312
      // advancing* beside 312 rows reading `0.00%`, which is the same
      // three-channels-disagreeing defect `PriceChange` was built to prevent,
      // one level up and expressed as a total.
      //
      // **And `NaN > 0` and `NaN < 0` are both false**, so every non-finite
      // figure lands in the final `else`. In a renderer that is an em dash
      // beside `NaN%`; in a count it is the sentence *"518 unchanged, 0
      // advancing, 0 declining"* — a confident, well-formed claim that the
      // market did not move, which is ADR 0029's false impression as a total.
      // `directionOf` answers `undefined` and a count leaves the figure out of
      // every bucket.
      //
      // ## Keyed on the comparison, because it is what cannot be avoided
      //
      // A re-implementer writes neither `PriceDirection` nor `directionOf` and
      // TypeScript never asks them to — `CLAUDE.md`'s rule is to prefer a
      // clause the author cannot avoid writing, *the division, not the type
      // name*. Here it is the **comparison of a move against zero**. An `if`
      // chain, a ternary, a `switch (Math.sign(…))` and a `reduce` all
      // contain one.
      //
      // Narrowed to an operand that NAMES a move, because `> 0` on its own is
      // every length check in the tree. Measured on 2026-10-07: the pattern
      // matched **nothing** in `apps/backend/src`, `apps/frontend/src`,
      // `packages/shared/src` or `e2e` before the home was written —
      // including `formatChangePercent`, whose `percent > 0 ? "+" : MINUS` was
      // rewritten in the same task to read the classifier instead. That is the
      // whole reason this clause needs **no exemption list**: there is no
      // legitimate second site to exempt, so there is no escape hatch for the
      // next author to widen.
      //
      // **What it therefore cannot see**, stated so nobody over-trusts it: a
      // classifier whose operand is named `p`, `value` or `x`. Clause three
      // closes the one realistic version of that — rounding first and then
      // comparing a short-named local — and a bare `if (x > 0)` over a
      // percentage is invisible here and always will be.
      const HOME = "packages/shared/src/price-direction.ts";

      // The three SHIPPED roots, which is `one-home-for-the-live-change`'s
      // population and is deliberate rather than copied. **`e2e/specs` was in
      // this list for one run and came out**: the first red named
      // `overview-sector-region.spec.ts`, whose `shown()` helper spells a
      // figure from `percent > 0` under a docblock saying *written out here
      // rather than imported — importing it would assert that the
      // application agrees with itself*. A browser spec's job is to restate
      // the expected answer independently, so a guard against a second
      // implementation must not reach one. The finding is kept because it is
      // the distinction the check rests on: a second **producer** drifts, a
      // second **assertion** is the point.
      const SOURCE_ROOTS = [
        "apps/backend/src",
        "apps/frontend/src",
        "packages/shared/src",
      ];

      const shipped = [];

      const walk = (dir) => {
        for (const child of readdirSync(dir)) {
          const path = resolve(dir, child);
          if (statSync(path).isDirectory()) {
            if (child !== "fixtures" && child !== "node_modules") walk(path);
            continue;
          }
          if (!/\.tsx?$/u.test(child)) continue;
          if (/\.(?:test|process|database|stories)\.tsx?$/u.test(child))
            continue;
          shipped.push({
            path: relative(REPO_ROOT, path),
            // Comment-stripped, or the prose above — which spells the
            // defect out in full, twice — would be the first match.
            text: withoutTrailingComments(readFileSync(path, "utf8")),
          });
        }
      };

      for (const root of SOURCE_ROOTS) walk(resolve(REPO_ROOT, root));

      // ## Clause one — one declaration
      //
      // The cheap half, and it is not redundant: a second `directionOf` in a
      // second package would be imported by name and read as the one home at
      // every call site.
      const declarations = shipped.filter((file) =>
        /\bfunction\s+directionOf\b/u.test(file.text),
      );

      if (declarations.length !== 1 || declarations[0].path !== HOME) {
        throw new InvariantFailure(
          `\`directionOf\` is declared in ${String(declarations.length)} ` +
            "shipped file(s) and the one home is " +
            `${HOME}:\n      ` +
            (declarations.map((file) => file.path).join("\n      ") ||
              "(nowhere)") +
            "\n    A second declaration is a second rule, read as the first " +
            "one at every call site. A re-export is fine and is what " +
            "`apps/frontend/src/market/price-format.ts` does.",
        );
      }

      // ## Clause two — the comparison
      // **The first draft of this pattern read
      // `[A-Za-z_$][\w$]*(?:percent|change|move)` and passed green on the
      // probe file — `40 invariants hold.` against
      // `if (percent > 0) advancing += 1;`** It required at least one
      // character BEFORE the word, so it matched `changePercent` and
      // `sessionChangePercent` and missed the one identifier an author is
      // likeliest to use: `percent` itself. Kept here because it is
      // `CLAUDE.md`'s own warning arriving on the one check written to obey
      // it — a break would never have found it, since a break edits the
      // file the check was written around, and this was found by writing the
      // file the next author would write.
      //
      // The optional `(…)` is the call form: `displayedPercent(percent) > 0`
      // is the same classification with the rounding inlined.
      const CLASSIFY =
        /\b[\w$]*(?:percent|change|move)[\w$]*(?:\([^()]*\))?\s*[<>]=?\s*0\b/iu;
      const SIGN_OF = /\bMath\.sign\s*\(\s*[^)]*(?:percent|change|move)/iu;

      // The anchor. If the home stops matching, the pattern has rotted and
      // every clause below it passes vacuously — `CLAUDE.md`'s *a grep
      // that matches nothing looks exactly like a grep that passes*.
      const home = shipped.find((file) => file.path === HOME);

      if (home === undefined || !CLASSIFY.test(home.text)) {
        throw new InvariantFailure(
          `${HOME} no longer compares a named move against zero, and it is ` +
            "this check's anchor. Either the classifier moved or the pattern " +
            "that recognises one has rotted; repoint it in the same change.",
        );
      }

      const classifiers = shipped
        .filter(
          (file) =>
            file.path !== HOME &&
            (CLASSIFY.test(file.text) || SIGN_OF.test(file.text)),
        )
        .map((file) => file.path);

      if (classifiers.length > 0) {
        throw new InvariantFailure(
          `${String(classifiers.length)} shipped file(s) classify a move by ` +
            "comparing it against zero:\n      " +
            classifiers.join("\n      ") +
            "\n    Which bucket a move falls into is `directionOf`'s, for " +
            "both processes. A comparison on the RAW sign counts a +0.004% " +
            "move as an advancer while its own row prints `0.00%`, and it " +
            "counts every non-finite figure as unchanged — which in a " +
            "total is the sentence *518 unchanged, 0 advancing, 0 declining*.",
        );
      }

      // ## Clause three — rounded first, then compared
      //
      // The one realistic way to write the defect with a short-named local,
      // and the version an author who has READ `price-direction.ts` writes:
      //
      //     const shown = displayedPercent(percent);
      //     if (shown > 0) advancing += 1;
      //
      // Clause two cannot see `shown > 0`. But reaching for
      // `displayedPercent` and then comparing against zero is the
      // classification whatever the local is called, so the rounding helper's
      // own call sites are a second, independent population. Legitimate
      // callers compare moves against **each other** (`compareByMove`)
      // or take a magnitude (`fitSectorLadder`); none of them compares one
      // against zero.
      const rounders = shipped.filter(
        (file) =>
          file.path !== HOME && /\bdisplayedPercent\s*\(/u.test(file.text),
      );

      const ROUNDER_ANCHORS = [
        "packages/shared/src/sector-ranking.ts",
        "packages/shared/src/sector-ladder.ts",
      ];

      for (const path of ROUNDER_ANCHORS) {
        if (!rounders.some((file) => file.path === path)) {
          throw new InvariantFailure(
            `${path} no longer calls \`displayedPercent\`, and it is this ` +
              "clause's anchor: a population of zero rounders passes " +
              "vacuously whatever anybody writes.",
          );
        }
      }

      const roundThenCompare = rounders
        .filter((file) => /[<>]=?\s*0\b/u.test(file.text))
        .map((file) => file.path);

      if (roundThenCompare.length > 0) {
        throw new InvariantFailure(
          `${String(roundThenCompare.length)} shipped file(s) round a ` +
            "percentage to the displayed precision and then compare it " +
            "against zero:\n      " +
            roundThenCompare.join("\n      ") +
            "\n    That is `directionOf` written out with the guard left " +
            "off. Rounding first fixes the +0.004% half and leaves the " +
            "non-finite half: `displayedPercent(NaN)` is `NaN`, and it " +
            "compares false both ways.",
        );
      }
    },
  },
  {
    id: "one-comparator-for-the-order-of-a-move",
    claim:
      "The order two figures' moves put them in is decided in exactly one " +
      "place — `compareByMove` in `packages/shared/src/sector-ranking.ts`, " +
      "which `selectMovers` and `rankSectorFigures` both go through — and no " +
      "other shipped file subtracts or compares one move against another, or " +
      "rounds a percentage to the displayed precision and sorts.",
    check() {
      // **`docs/GAPS.md`'s second-comparator entry, discharged by Task
      // 4.5.2** — added 2026-09-27 by Task 4.3.7, which was asked to write
      // this guard and recorded three measured false starts instead. Story
      // 4.5 is the entry's named owner because it writes the second caller,
      // so it is the change that can say what the two have in common.
      //
      // ## What the three false starts were, and why none of them is below
      //
      // The proposal was *no shipped file both imports the figure type and
      // calls `.sort(` outside the comparator module*. It is **red today**:
      // `apps/frontend/src/market/sector-performance.ts` imports
      // `WireOverviewFigure` and calls `held.sort((left, right) => left.at -
      // right.at)` — Task 4.3.6's hold, which sorts by a **position a reader
      // pinned** and reads no figure at all. A file-level clause over `.sort(`
      // plus a move-field name also flags
      // `components/UniverseTable/UniverseTable.tsx`, where `changePercent` is
      // an imported **function** rather than the wire field. And exempting a
      // file by name exempts the most likely site of the defect.
      //
      // So none of the three clauses below is file-level over `.sort(`.
      //
      // ## Keyed on the arithmetic, because it is what cannot be avoided
      //
      // `CLAUDE.md`: *prefer a clause the re-implementer cannot avoid writing
      // — the division, not the type name.* A second ranking over moves
      // cannot be written without putting **two moves either side of one
      // operator**: a subtraction in a comparator body, or an inequality in a
      // ternary. It needs neither `compareByMove` nor `WireOverviewFigure`
      // nor `.sort(` — `toSorted`, a heap, a `reduce` and a hand-rolled
      // insertion all qualify — but all of them contain that operator.
      //
      // Measured 2026-10-08 over the three shipped roots, comment-stripped:
      // clause two's pattern matched **nothing at all** before the home was
      // rewritten to return a sign, including `sector-performance.ts`' hold
      // and `UniverseTable.tsx`. That is why there is no exemption list: there
      // is no legitimate second site to exempt, so there is no escape hatch
      // for the next author to widen.
      //
      // ## The draft that passed WRONGLY, and the transcript
      //
      // `docs/GAPS.md`'s own candidate was narrower — *the subtraction of two
      // displayed percentages*, `displayedPercent(a) - displayedPercent(b)`.
      // Run against `apps/backend/src/market-movers.ts`, the file the next
      // story would write (a `[...figures].sort((left, right) =>
      // (moveRankingKey(right) ?? 0) - (moveRankingKey(left) ?? 0))` with a
      // `?? 0` in it and a `.slice` at each end), the run reported
      // `45 invariants hold.` with that file in the walked population of 60.
      //
      // **Two things were wrong with it and the second is worse.** The next
      // author subtracts two *ranking keys*, not two *rounded* ones — they
      // have no reason to round at all, which is the +0.004% half of the
      // defect. And the clause **had no anchor and could never have had one**:
      // the home binds the two rounded figures to locals before comparing
      // them, so `displayedPercent(a) - displayedPercent(b)` has never
      // appeared in this repository. A grep that matches nothing looks exactly
      // like a grep that passes.
      //
      // ## What it cannot see, stated so nobody over-trusts it
      //
      // A comparator whose operands are named `a`, `b`, `ka` or `x`:
      // `(left, right) => keyOf(right) - keyOf(left)` is invisible to clause
      // two and always will be. Clause three closes the realistic version of
      // that — reaching for the rounding helper and then sorting — and the
      // residue is an author who re-derives the field, rounds nothing and
      // names nothing after a move, which is a different defect from the one
      // this module exists to prevent.
      const HOME = "packages/shared/src/sector-ranking.ts";

      // The three SHIPPED roots — `one-classifier-for-the-direction-of-a-move`'s
      // population, for its recorded reason: `e2e/specs` is deliberately out,
      // because a browser spec's job is to restate the expected answer
      // independently and a guard against a second *producer* must not reach
      // a second *assertion*.
      const SOURCE_ROOTS = [
        "apps/backend/src",
        "apps/frontend/src",
        "packages/shared/src",
      ];

      const shipped = [];

      const walk = (dir) => {
        for (const child of readdirSync(dir)) {
          const path = resolve(dir, child);
          if (statSync(path).isDirectory()) {
            if (child !== "fixtures" && child !== "node_modules") walk(path);
            continue;
          }
          if (!/\.tsx?$/u.test(child)) continue;
          if (/\.(?:test|process|database|stories)\.tsx?$/u.test(child))
            continue;
          shipped.push({
            path: relative(REPO_ROOT, path),
            // Comment-stripped, or the prose above — which spells the defect
            // out in full — would be the first match.
            text: withoutTrailingComments(readFileSync(path, "utf8")),
          });
        }
      };

      for (const root of SOURCE_ROOTS) walk(resolve(REPO_ROOT, root));

      // ## Clause one — one declaration of each
      //
      // The cheap half, and not redundant: a second `compareByMove` or a
      // second `selectMovers` in another package would be imported by name and
      // read as the one home at every call site.
      for (const name of ["compareByMove", "selectMovers"]) {
        const declarations = shipped.filter((file) =>
          new RegExp(String.raw`\bfunction\s+${name}\b`, "u").test(file.text),
        );

        if (declarations.length !== 1 || declarations[0].path !== HOME) {
          throw new InvariantFailure(
            `\`${name}\` is declared in ${String(declarations.length)} ` +
              `shipped file(s) and the one home is ${HOME}:\n      ` +
              (declarations.map((file) => file.path).join("\n      ") ||
                "(nowhere)") +
              "\n    A second declaration is a second rule, read as the " +
              "first one at every call site. A re-export is fine.",
          );
        }
      }

      // ## Clause two — two moves either side of one operator
      //
      // Read line by line, so the 32-character window either side of the
      // operator cannot straddle a statement. The window is what makes
      // `(b.changePercent ?? 0) - (a.changePercent ?? 0)` match: the `?? 0`
      // sits between the operand and the operator, and the obvious regex —
      // two move-named operands adjacent to the operator — does not see it.
      //
      // **The whitespace around the operator is Prettier's**, which is a
      // `pnpm verify` step, so `b.changePercent-a.changePercent` cannot
      // survive a formatted tree. Requiring it is what keeps `=>` out of the
      // `>` alternative.
      const MOVE = "(?:percent|change|move)";
      const ORDER_BY_MOVE = new RegExp(
        `${MOVE}[\\w$]*[^\\n]{0,32}?\\s(?:-|<=?|>=?)\\s[^\\n]{0,32}?${MOVE}`,
        "iu",
      );

      const matchingLines = (file) =>
        file.text.split("\n").filter((line) => ORDER_BY_MOVE.test(line));

      // The anchor. If the home stops matching, the pattern has rotted and
      // the clause passes vacuously.
      const home = shipped.find((file) => file.path === HOME);

      if (home === undefined || matchingLines(home).length === 0) {
        throw new InvariantFailure(
          `${HOME} no longer puts two named moves either side of one ` +
            "operator, and it is this check's anchor. Either the comparator " +
            "moved or the pattern that recognises one has rotted; repoint it " +
            "in the same change.",
        );
      }

      const comparators = shipped
        .filter((file) => file.path !== HOME && matchingLines(file).length > 0)
        .flatMap((file) =>
          matchingLines(file).map((line) => `${file.path}: ${line.trim()}`),
        );

      if (comparators.length > 0) {
        throw new InvariantFailure(
          `${String(comparators.length)} shipped line(s) order one move ` +
            "against another outside the one comparator:\n      " +
            comparators.join("\n      ") +
            `\n    That order is \`compareByMove\`'s, in ${HOME}, and a ` +
            "second one silently un-holds the rule it carries: *two figures " +
            "equal at displayed precision never swap*. Eleven sector ETFs " +
            "cluster inside one displayed step, so a raw comparison " +
            "re-orders the list up to ~16 times a minute with nothing on it " +
            "changing. Rank through `compareByMove`, `rankSectorFigures` or " +
            "`selectMovers`.",
        );
      }

      // ## Clause three — rounded to the displayed precision, and sorted
      //
      // The realistic way to write the defect with short-named locals, and the
      // version an author who HAS read the module writes:
      //
      //     const left = displayedPercent(a);
      //     const right = displayedPercent(b);
      //     rows.sort(() => right - left);
      //
      // Clause two cannot see `right - left`. But rounding to the displayed
      // precision and sorting in one file is a ranking on the displayed move
      // whatever the locals are called. It is **not** file-level over `.sort(`
      // alone — that is false start one — because the second half is the
      // rounding helper's own call sites, which is a population of two:
      // this module and `sector-ladder.ts`, which takes a magnitude and sorts
      // nothing.
      const SORTS = /\.(?:sort|toSorted)\s*\(/u;

      const rounders = shipped.filter((file) =>
        /\bdisplayedPercent\s*\(/u.test(file.text),
      );

      if (!rounders.some((file) => file.path === HOME)) {
        throw new InvariantFailure(
          `${HOME} no longer calls \`displayedPercent\`, and it is this ` +
            "clause's anchor: a population with no rounder in it passes " +
            "vacuously whatever anybody writes.",
        );
      }

      const roundThenSort = rounders
        .filter((file) => file.path !== HOME && SORTS.test(file.text))
        .map((file) => file.path);

      if (roundThenSort.length > 0) {
        throw new InvariantFailure(
          `${String(roundThenSort.length)} shipped file(s) round a ` +
            "percentage to the displayed precision and sort:\n      " +
            roundThenSort.join("\n      ") +
            "\n    A ranking on the displayed move is `compareByMove`'s, " +
            `in ${HOME}. This clause is keyed on the rounding helper's own ` +
            "call sites rather than on an identifier's name, so it holds " +
            "whatever the comparator's locals are called.",
        );
      }
    },
  },
  {
    id: "the-denominator-reaches-a-listener",
    claim:
      "The breadth region's spoken denominator sentence is rendered, and is " +
      "rendered into the accessibility tree — the printed ladder that carries " +
      "N is `aria-hidden`, so that clause is the only route by which the " +
      "denominator reaches a listener.",
    check() {
      // **Task 4.4.6, and the finding it repairs is a defect in no file.**
      //
      // N is printed exactly once on this region — the ladder's right endpoint
      // — and the ladder is `aria-hidden`, which is `RankedList`'s decision at
      // its own ladder, inherited correctly. The counts are correctly labelled,
      // the heading names the set, nothing is missing from the DOM. Read from
      // the **accessibility tree** rather than from the DOM, a listener gets
      // the three counts with nothing to measure them against — which is the
      // exact shape `EPIC.md` was written to prevent, arriving by the one route
      // nobody checked, on the story whose whole subject is the denominator.
      //
      // So the repair is a second *rendering* of one string, and the thing that
      // must not quietly stop being true is that the second rendering is **in
      // the tree**. Three ways it stops, all of them plausible and all of them
      // invisible to every test below a browser reading the a11y tree:
      //
      //   1. the spoken span is deleted as a duplicate — the two renderings sit
      //      in one `<p>` and read as one string said twice;
      //   2. the spoken span gains `aria-hidden`, by being swept with the
      //      sibling it sits beside, which legitimately has it;
      //   3. `.spoken` is "simplified" from the clip-rect idiom to
      //      `display: none` or `visibility: hidden`, both of which take an
      //      element out of the accessibility tree as well as off the screen —
      //      `a11y.module.css`'s own warning, which it says has been copied
      //      into three components and would have been three chances to make
      //      it.
      //
      // **A grep rather than a spec**, because the DOM is correct in every one
      // of those states and the only instrument that can tell them apart is
      // `Accessibility.getFullAXTree` in a real browser.
      const component = resolve(
        REPO_ROOT,
        "apps/frontend/src/components/BreadthLedger/BreadthLedger.tsx",
      );
      const text = withoutComments(readFileSync(component, "utf8"));

      // Every JSX expression rendering the spoken clause, with the opening tag
      // it sits inside. The tag is everything back to the nearest `<`, which is
      // robust to Prettier wrapping the attributes across lines.
      const rendered = [
        ...text.matchAll(/<([^<>]*)>\s*\{\s*[\w.]*claim\.spoken\s*\}/gu),
      ];

      if (rendered.length !== 1) {
        throw new InvariantFailure(
          `BreadthLedger.tsx renders \`claim.spoken\` in ` +
            `${String(rendered.length)} elements, expected exactly 1. The ` +
            "printed ladder that carries N is `aria-hidden`, so this clause " +
            "is the only delivery of the denominator to a listener — and a " +
            "region that drops it is a story about a denominator with no " +
            "denominator in it for that audience. A grep that matches " +
            "nothing looks exactly like a pass, so a missing one is reported " +
            "rather than tolerated.",
        );
      }

      const tag = rendered[0][1];

      if (/aria-hidden/u.test(tag)) {
        throw new InvariantFailure(
          `BreadthLedger.tsx hides the spoken denominator clause from the ` +
            `accessibility tree:\n      <${tag}>\n    It is the only route ` +
            "by which N reaches a listener; the element beside it carries " +
            "`aria-hidden` because it is the drawn twin, and sweeping both " +
            "silences the region's denominator entirely.",
        );
      }

      if (!/styles\.spoken/u.test(tag)) {
        throw new InvariantFailure(
          `BreadthLedger.tsx renders the spoken denominator clause without ` +
            `the visually-hidden class:\n      <${tag}>\n    It must be in ` +
            "the accessibility tree and not on the screen — N is already " +
            "printed 24 px above it at the ladder's right endpoint, and the " +
            "same number twice inside 24 px reads as a mistake.",
        );
      }

      // And the class has to be the clip-rect idiom rather than either of the
      // two ways of hiding that take an element out of the tree with it.
      const stylesheet = resolve(
        REPO_ROOT,
        "apps/frontend/src/components/BreadthLedger/BreadthLedger.module.css",
      );
      const rule = /\.spoken\s*\{([^}]*)\}/u.exec(
        withoutComments(readFileSync(stylesheet, "utf8")),
      );

      if (rule === null) {
        throw new InvariantFailure(
          "BreadthLedger.module.css has no `.spoken` rule. It is the class " +
            "the spoken denominator clause is rendered with, and a CSS " +
            "module class name that resolves to nothing is completely " +
            "silent: it typechecks, lints, builds and renders unstyled — " +
            "which here means the sentence is drawn on the screen beside a " +
            "ladder that already prints the same number.",
        );
      }

      if (!/composes:\s*visuallyHidden/u.test(rule[1])) {
        throw new InvariantFailure(
          `BreadthLedger.module.css's \`.spoken\` does not compose ` +
            `\`visuallyHidden\`:\n      {${rule[1].trim()}}\n    ` +
            "`display: none` and `visibility: hidden` remove an element from " +
            "the accessibility tree as well as from the page, which is the " +
            "exact opposite of what this class is for. The clip-rect idiom " +
            "has one home, in `styles/a11y.module.css`.",
        );
      }
    },
  },

  {
    id: "one-comparator-for-the-order-of-a-percentile",
    claim:
      "The order two price percentiles put a list in is decided in exactly " +
      "one place — `compareByPercentile` in " +
      "`packages/shared/src/percentile-ranking.ts`, which " +
      "`selectByPercentile` goes through — and no other shipped file compares " +
      "or subtracts one ordinal against another.",
    check() {
      // **Task 5.4.2, and it is a SIBLING of
      // `one-comparator-for-the-order-of-a-move` rather than a widening of
      // it** — ADR 0043's lesson one quantity over: two quantities that share
      // a shape are not one quantity, and the check that cannot tell them
      // apart is the one that routes the next author wrongly.
      //
      // That check is keyed on `(?:percent|change|move)` either side of an
      // operator. A percentile comparator keyed on `rank` — which is the
      // **wire field's own name** — matches none of those words and slips
      // straight past it. (A comparator spelled `.percentile` would trip it,
      // and would be read as *Story 5.4 introduced a second ranking of
      // moves*, which is false.)
      //
      // ## The draft that passed WRONGLY, and the transcript
      //
      // The obvious draft is clause one alone: one declaration of
      // `compareByPercentile` and one of `selectByPercentile`, each in the
      // home. Run against `apps/backend/src/market-unusual-top.ts` — the file
      // the next story writes, a second top-N with the comparison written
      // inline, **no sort call and no import from the home** — the run
      // reported `60 invariants hold.` and exit 0 with the second order on
      // disk. Nothing in that draft is about an order; it is about an
      // identifier.
      //
      // A `.sort(`-keyed draft is worse in both directions and was measured
      // too: over the three trees it is **red on two innocent files**
      // (`market/sector-performance.ts`, which sorts by a position a reader
      // pinned, and `return-baseline.ts`, which sorts samples) and **blind to
      // the plant**, which sorts nothing — a bounded insertion is the shape a
      // top-N takes here, as `selectMovers` already demonstrates.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Two ordinals either side of one operator. A second ranking of these
      // figures needs neither `compareByPercentile` nor `WireUnusualRow` nor
      // `.sort(` — `toSorted`, a heap, a `reduce` and a hand-rolled insertion
      // all qualify — and every one of them contains that comparison.
      //
      // **Each side must be a member access ending in the ordinal's name**,
      // and that is a measurement rather than a preference: `rank` names
      // **three unrelated orderings** in this tree — `kindRank(a.kind) -
      // kindRank(b.kind)` in `UniverseTable.tsx`, `TIER_RANK[a.tier] -
      // TIER_RANK[b.tier]` in `security-match.ts`, and a breakpoint index in
      // `return-baseline.ts` — plus two bounds checks against literals
      // (`value.rank < 0 || value.rank > 99` in the decoder, and the ordinal
      // **suffix** arithmetic in `market/return-percentile.ts`). A clause over
      // the bare word is red on all five, and exempting five files by name
      // exempts the most likely sites of the next defect.
      //
      // The gap either side of the operator is bounded and refuses a comma, a
      // semicolon and both logical operators, which is what keeps the window
      // from straddling two comparisons — the residue
      // `one-comparator-for-the-order-of-a-move`'s own note names, met here as
      // `rank % 100 >= 11 && rank % 100 <= 13`.
      //
      // ## What it cannot see, stated so nobody over-trusts it
      //
      // A comparator whose operands are **locals**: `right > left` after
      // binding the two ordinals is invisible to this and always will be. The
      // home writes its comparison as two property reads on purpose, with a
      // comment saying so, because a copier copies — the same answer
      // `five-minute-return.ts` gives for its span cutoff. The second residue
      // is an author who ranks on the **move** instead and calls the result an
      // anomaly order; that is a different defect, and the one
      // `one-comparator-for-the-order-of-a-move` already covers.
      const HOME = "packages/shared/src/percentile-ranking.ts";

      // The three SHIPPED roots —
      // `one-comparator-for-the-order-of-a-move`'s population, for its
      // recorded reason: `e2e/specs` is deliberately out, because a browser
      // spec's job is to restate the expected answer independently and a guard
      // against a second *producer* must not reach a second *assertion*.
      //
      // `shippedSourceFiles()` rather than a list of the files that rank
      // something today, for `one-home-for-imperative-navigation`'s reason:
      // **a new region is a new file by this repository's convention**, so a
      // file list is a corpus that cannot see the next region. The plant above
      // sat in it by existing.
      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      // ## Clause one — one declaration of each
      //
      // The cheap half, and not redundant: a second `compareByPercentile` in
      // another package would be imported by name and read as the one home at
      // every call site.
      for (const name of ["compareByPercentile", "selectByPercentile"]) {
        const declarations = shipped.filter((file) =>
          new RegExp(String.raw`\bfunction\s+${name}\b`, "u").test(file.text),
        );

        if (declarations.length !== 1 || declarations[0].path !== HOME) {
          throw new InvariantFailure(
            `\`${name}\` is declared in ${String(declarations.length)} ` +
              `shipped file(s) and the one home is ${HOME}:\n      ` +
              (declarations.map((file) => file.path).join("\n      ") ||
                "(nowhere)") +
              "\n    A second declaration is a second rule, read as the " +
              "first one at every call site. A re-export is fine.",
          );
        }
      }

      // ## Clause two — two ordinals either side of one operator
      const ORDINAL = String.raw`\.(?:rank|ordinal|percentile)[\w$]*`;
      const SIDE = String.raw`[A-Za-z_$][\w$]*(?:\[[^\]\n]*\]|\.[\w$]+)*${ORDINAL}`;
      const ORDER_BY_ORDINAL = new RegExp(
        `${SIDE}[^,;&|\\n]{0,12}?\\s(?:-|<=?|>=?)\\s[^,;&|\\n]{0,4}?${SIDE}`,
        "u",
      );

      // Read line by line, so the bounded window either side of the operator
      // cannot straddle a statement. The whitespace around the operator is
      // Prettier's, which is a `pnpm verify` step, so `b.rank-a.rank` cannot
      // survive a formatted tree — and requiring it is what keeps `=>` out of
      // the `>` alternative.
      const matchingLines = (file) =>
        file.text.split("\n").filter((line) => ORDER_BY_ORDINAL.test(line));

      // The anchor. If the home stops matching, the pattern has rotted and
      // the clause passes vacuously.
      const home = shipped.find((file) => file.path === HOME);

      if (home === undefined || matchingLines(home).length === 0) {
        throw new InvariantFailure(
          `${HOME} no longer puts two ordinals either side of one operator, ` +
            "and it is this check's anchor. Either the comparator moved or " +
            "the pattern that recognises one has rotted — note that binding " +
            "the two ordinals to locals first is enough to rot it, which is " +
            "why the home spells them as property reads. Repoint it in the " +
            "same change.",
        );
      }

      const comparators = shipped
        .filter((file) => file.path !== HOME && matchingLines(file).length > 0)
        .flatMap((file) =>
          matchingLines(file).map((line) => `${file.path}: ${line.trim()}`),
        );

      if (comparators.length > 0) {
        throw new InvariantFailure(
          `${String(comparators.length)} shipped line(s) order one ordinal ` +
            "against another outside the one comparator:\n      " +
            comparators.join("\n      ") +
            `\n    That order is \`compareByPercentile\`'s, in ${HOME}, and ` +
            "a second one silently un-holds the rule it carries: **ordinal " +
            "descending, then ticker ascending**. Integer ordinals over 501 " +
            "securities make ties routine — at most 100 values for 501 " +
            "candidates — and a comparator that answers `0` for a tie " +
            "delegates the answer to the array's arrival order, which is the " +
            "join's and re-orders under a live feed up to ~16 times a " +
            "minute. Rank through `compareByPercentile` or " +
            "`selectByPercentile`. If the quantity genuinely is not a price " +
            "percentile — a security kind's rank, a search tier's — it is a " +
            "different ordering and owes its own name rather than an " +
            "exemption here.",
        );
      }
    },
  },

  {
    id: "every-break-can-still-land",
    claim:
      "Every entry in `scripts/breaks.mjs` substitutes text that still exists " +
      "exactly once in the file it names.",
    check() {
      // **A break whose `find` no longer matches proves nothing, and nothing
      // noticed for a day.**
      //
      // `pnpm break` refuses loudly when a substitution does not land — the
      // harness is not the problem. The problem is that **breaks are not in
      // `pnpm verify`**, deliberately: several of them run the browser suite or
      // a database, and `verify` has neither. So an entry rots in silence and
      // the first symptom is somebody running it months later and finding that
      // the check it was written to prove has been unprovable since.
      //
      // Found on 2026-09-21 by Task 3.6.2's sweep: Task 3.4.5's and 3.4.6's
      // entries both keyed on a single-line `useArrival(symbol, …)` call that
      // Task 3.5.4 had given a third argument, which Prettier then wrapped. Two
      // arrival-rule checks were unprovable and every run stayed green.
      //
      // **This asserts the cheap half — that the text is still there — which is
      // the half that rots.** It cannot assert that the substitution still
      // expresses the defect; that needs running the break, which is what
      // `pnpm break` is for.
      const registry = resolve(REPO_ROOT, "scripts/breaks.mjs");
      const text = readAnchored(registry);

      // The anchor: entries are objects with `name`, `file` and `find`, and a
      // parse that silently found none would pass vacuously.
      const names = [...text.matchAll(/^\s{4}name:\s*"([^"]+)"/gmu)];

      if (names.length < 10) {
        throw new InvariantFailure(
          `scripts/breaks.mjs parsed to ${String(names.length)} entries; it ` +
            "had far more when this check was written. If the registry's " +
            "shape changed, change this check with it — a parse that finds " +
            "nothing looks exactly like a parse that passes.",
        );
      }

      // Import the registry rather than re-parsing its string literals: `find`
      // is often a concatenation across several lines, and a regex over source
      // would have to re-implement JavaScript to read one.
      //
      // **And the import is the half that fails WITHOUT NAMING ANYTHING, added
      // 2026-10-12 by Task 4.7.11.** The registry is one 4,300-line file whose
      // entries are sibling object literals, so the edit a merge makes is a
      // **lost closing brace between two entries** — which is a `SyntaxError`
      // rather than a wrong entry. That happened **three times inside Story
      // 4.7 alone**, and every one of the three was caught by somebody running
      // `node --check scripts/breaks.mjs` by hand (Task 4.7.9 records the
      // third).
      //
      // Measured rather than argued, with the brace on the last entry deleted:
      // `node scripts/check-invariants.mjs` exits **1** with **17 lines of
      // output**, all of them Node's module-loader stack, **no invariant
      // named and no summary line at all** — so the 53 other checks are
      // neither run nor reported, and the red reads as a fault in the harness
      // rather than in the registry. `CLAUDE.md`'s _red for the wrong reason
      // reads exactly like proof_, in the direction that loses the rest of
      // the run.
      //
      // The two clauses above cannot see it: the `name:` regex still matches
      // every entry in a file that does not parse — a lost brace removes no
      // `name:` line — and the export-shape clause is inside the `then` the
      // import never reaches.
      return import(pathToFileURL(registry).href).then(
        ({ BREAKS }) => {
          if (!Array.isArray(BREAKS) || BREAKS.length !== names.length) {
            throw new InvariantFailure(
              "scripts/breaks.mjs does not export a `BREAKS` array matching its " +
                "own `name:` count. This check reads the export; if the module " +
                "stopped providing one, it is asserting nothing.",
            );
          }

          const rotted = [];

          for (const entry of BREAKS) {
            const target = resolve(REPO_ROOT, entry.file);
            let body;

            try {
              body = readFileSync(target, "utf8");
            } catch {
              rotted.push(`${entry.name}: ${entry.file} is not there`);
              continue;
            }

            const hits = body.split(entry.find).length - 1;
            if (hits !== 1) {
              rotted.push(
                `${entry.name}: its \`find\` matches ${String(hits)} times in ` +
                  `${entry.file}, not once`,
              );
            }
          }

          if (rotted.length > 0) {
            throw new InvariantFailure(
              `${String(rotted.length)} break entries can no longer land:\n      ` +
                rotted.join("\n      ") +
                "\n    A break that cannot be applied proves nothing, and " +
                "because breaks are not in `pnpm verify` nothing else will say " +
                "so. Repoint the entry, then run `pnpm break <name>` — this " +
                "check proves the text is still there, not that the " +
                "substitution still expresses the defect.",
            );
          }
        },
        // **The `node --check`-shaped half.** What this adds is that the
        // failure is a NAMED invariant, so the run finishes and the other
        // checks are still reported.
        //
        // **It does NOT reproduce `node --check`'s line number, and that was
        // measured rather than assumed.** A dynamic `import()` of a module that
        // does not compile rejects with a `SyntaxError` whose `stack` begins at
        // `compileSourceTextModule` — the `file:…:4263` / `  {` / `  ^` preamble
        // the uncaught version prints is the loader's own report and is not on
        // the error object. So the message quotes what there is and names the
        // one command that gives the line, rather than spawning a child here to
        // re-derive it.
        (cause) => {
          const stack = cause instanceof Error ? cause.stack : undefined;
          const first = (stack ?? String(cause))
            .split("\n", 6)
            .join("\n      ");

          throw new InvariantFailure(
            "scripts/breaks.mjs does not parse, so neither this check nor " +
              "`pnpm break` can read a single entry. Node's own reading of " +
              "it:\n      " +
              first +
              "\n    The registry is one file of sibling object literals and " +
              "the edit a merge makes is a LOST CLOSING BRACE between two " +
              "entries — three times inside Story 4.7, each caught by hand. " +
              "`node --check scripts/breaks.mjs` names the line.",
          );
        },
      );
    },
  },
  {
    id: "the-ranking-states-its-own-denominator",
    claim:
      "The movers region's footer clause is built from the MOVERS section's " +
      "own `eligible` / `tracked` / window, never from the breadth section " +
      "— and it is rendered into the accessibility tree, which is the only " +
      "route by which a denominator reaches a listener in a region that " +
      "prints none.",
    check() {
      // **Task 4.5.6, and both halves are defects that look exactly like
      // correct code.**
      //
      // ## Half one — the figures must be the movers section's
      //
      // `breadth.measured` and `movers.eligible` are **the same number by
      // construction**: one eligibility pass over one array, consumed twice,
      // which `breadth-is-counted-over-the-equities-alone` permits exactly one
      // of. So building the ranked region's sentence from the breadth section
      // is numerically identical, draws the same words in every state anybody
      // photographs, and is still wrong — `encodeBreadth` drops the **whole**
      // breadth section on one non-finite count (ADR 0031), and the region
      // then goes silent about its denominator in precisely the state
      // `WireMoverLists.eligible` was added to survive. That is a ranked list
      // with no denominator, which is the one thing Story 4.5 must not ship.
      //
      // The clause is the import rather than a field name, because a module
      // cannot read a section it cannot reach: `movers.ts` may not import from
      // a module named for breadth, and may not name the wire's `breadth`
      // property at all. Both are things the re-implementer **cannot avoid
      // writing** — the wire's field is called `breadth` and the only shipped
      // builder of the breadth clause lives in `market-breadth.ts`.
      //
      // The positive half is the anchor: the builder must read all four of the
      // section's own fields, so the window and the session are **read rather
      // than spelled**. A `5` typed into the sentence is the second home for a
      // number a rollback can move.
      //
      // ## Half two — the clause must reach the accessibility tree
      //
      // `the-denominator-reaches-a-listener` guards breadth's, where the
      // repair was a second rendering. This region's shape is different and
      // the hazard is sharper: it draws **no ladder and prints no
      // denominator**, so the footer is the only delivery of the figure to
      // **either** audience — and three of its siblings in the same region
      // legitimately carry `aria-hidden` (`RankedList`'s `.rules` and
      // `.ladder`). A sweep leaves the DOM correct, every component test
      // green, axe silent, and the region's only denominator unreachable.
      const reader = resolve(REPO_ROOT, "apps/frontend/src/market/movers.ts");
      const words = resolve(
        REPO_ROOT,
        "apps/frontend/src/market/measured-set.ts",
      );

      // **Three files and four fields, each "or report it"**: a grep whose
      // anchor has moved returns nothing and reads exactly like a pass.
      //
      // The split is the design: `movers.ts` reads the two **figures** off its
      // own section and hands the qualifier whole to `measured-set.ts`, which
      // is the one home for the WORDS both regions say. So the window and the
      // session are named in the builder rather than at either call site —
      // which is what makes them read and never spelled, and what makes the
      // two sentences unable to disagree about the basis.
      const ANCHORS = [
        [reader, "eligible", /\beligible\b/u, "the denominator"],
        [reader, "tracked", /\btracked\b/u, "the size of the set"],
        [
          reader,
          "describeMeasuredSet",
          /\bdescribeMeasuredSet\b/u,
          "the one builder of the clause both regions state",
        ],
        [
          words,
          "windowMinutes",
          /\bwindowMinutes\b/u,
          "the live grammar's window",
        ],
        [words, "session", /\bsession\b/u, "the session grammar's session"],
      ];

      for (const [path, field, pattern, what] of ANCHORS) {
        if (!pattern.test(withoutComments(readAnchored(path)))) {
          throw new InvariantFailure(
            `${relative(REPO_ROOT, path)} never names \`${field}\` — ` +
              `${what}. Every figure in the region's footer is **read** off ` +
              "the frame: a literal `503` is a lie with no symptom the day a " +
              "constituent is delisted, and a literal `5` is a second home " +
              "for a window a rollback can put two values apart from the " +
              "gateway's. And a second builder is two sentences 200 px apart " +
              "that can disagree about the window, the session, the set or " +
              "the count. If the clause moved, repoint this check in the " +
              "same change — a grep that matches nothing looks exactly like " +
              "a pass.",
          );
        }
      }

      // And it may not reach the breadth section, by either route.
      const movers = [
        reader,
        resolve(REPO_ROOT, "apps/frontend/src/components/Movers/Movers.tsx"),
      ];

      for (const path of movers) {
        const text = withoutComments(readAnchored(path));
        const reaching = text
          .split("\n")
          .filter((line) => /\bbreadth\b/iu.test(line));

        if (reaching.length > 0) {
          throw new InvariantFailure(
            `${relative(REPO_ROOT, path)} reaches the breadth section:\n` +
              `      ${reaching.map((line) => line.trim()).join("\n      ")}` +
              "\n    `breadth.measured` and `movers.eligible` are the same " +
              "number by construction — one eligibility pass, consumed " +
              "twice — so this is invisible in every state anybody " +
              "photographs. It is still wrong: `encodeBreadth` drops the " +
              "whole breadth section on one non-finite count, and the ranked " +
              "region then states no denominator at all in exactly the state " +
              "`WireMoverLists.eligible` exists for. Read the movers " +
              "section's own fields; the shared WORDS live in " +
              "`measured-set.ts`, which names neither region.",
          );
        }
      }

      // ## The footer element, and the attribute that silences it
      const component = withoutComments(
        readAnchored(
          resolve(REPO_ROOT, "apps/frontend/src/components/Movers/Movers.tsx"),
        ),
      );

      // The opening tag of every element carrying the footer's class. The tag
      // is everything back to the nearest `<`, which is robust to Prettier
      // wrapping attributes across lines.
      const footers = [
        ...component.matchAll(/<([^<>]*styles\.claim[^<>]*)>/gu),
      ];

      if (footers.length !== 1) {
        throw new InvariantFailure(
          `Movers.tsx has ${String(footers.length)} elements carrying ` +
            "`styles.claim`, expected exactly 1. It is the region's footer " +
            "and the only place a denominator is stated on this surface; a " +
            "grep that matches nothing looks exactly like a pass, so a " +
            "missing one is reported rather than tolerated.",
        );
      }

      // **And the string it renders is the VIEW's**, which is the escape the
      // import clause above cannot see: `MarketOverview.tsx` already holds a
      // `breadth` with a `claim` on it, so `<Movers view={movers}
      // claim={breadth.claim} />` reaches the breadth section without either
      // movers file ever naming it. Every rendering of the clause must be
      // rooted at `view.claim`, whose only producer is `marketMovers`, which
      // reads `overview.movers` — a closed path from the wire to the screen.
      const renderings = [
        ...component.matchAll(/([\w.]*)\bclaim\.(?:drawn|spoken)\b/gu),
      ];

      if (renderings.length === 0) {
        throw new InvariantFailure(
          "Movers.tsx renders neither `claim.drawn` nor `claim.spoken`. The " +
            "footer clause is the region's only denominator; a grep that " +
            "matches nothing looks exactly like a pass, so its absence is " +
            "reported rather than tolerated.",
        );
      }

      const foreign = renderings
        .filter((match) => match[1] !== "view.")
        .map((match) => match[0]);

      if (foreign.length > 0) {
        throw new InvariantFailure(
          `Movers.tsx renders the footer clause from something other than ` +
            `its own view:\n      ${foreign.join("\n      ")}\n    The ` +
            "only producer of a `MarketMovers` is `marketMovers`, which " +
            "reads `overview.movers` — so rooting every rendering at " +
            "`view.claim` is what makes the path from the wire to the screen " +
            "closed. `MarketOverview.tsx` holds a `breadth` with a `claim` " +
            "on it two lines away, and handing that in reaches the droppable " +
            "section without either movers file naming it.",
        );
      }

      if (/aria-hidden/u.test(footers[0][1])) {
        throw new InvariantFailure(
          `Movers.tsx hides the region's only denominator from the ` +
            `accessibility tree:\n      <${footers[0][1]}>\n    This ` +
            "region draws no ladder and prints no figure the clause could " +
            "defer to, so the footer is the whole delivery of *what the " +
            "lists were ranked over* — to a listener and to everybody else. " +
            "Three of its siblings legitimately carry `aria-hidden` " +
            "(`RankedList`'s `.rules` and `.ladder`), which is what makes " +
            "sweeping it the plausible edit; the DOM stays correct, every " +
            "component test stays green and axe stays silent.",
        );
      }
    },
  },
  {
    id: "the-cut-has-one-home-and-is-read-off-the-frame",
    claim:
      "The phrase stating how many securities got past the ranking's line " +
      "is written in exactly one shipped file — `measured-set.ts`, the one " +
      "builder all three counted regions state their populations from — " +
      "and the region that states it reads `tracked`, `eligible` and " +
      "`scored` off the frame's own section rather than spelling any of " +
      "them.",
    check() {
      // **Task 5.4.4, AC 3, and two conjuncts because one is green on the
      // defect that matters.**
      //
      // `Unusual activity` is the first region in this product with **three**
      // populations: the 501 equities, how many were heard from inside the
      // freshness cutoff, and how many of those had a baseline long enough to
      // rank. The third is **the cut** — the figure that tells a reader
      // whether a top ten was selected from 455 securities or from 3, which
      // `MARKET-OVERVIEW.md` §5.5 is a document about.
      //
      // ## Conjunct one — the words
      //
      // The obvious implementation is the defect: a region that **imports**
      // the shared builder for the first two populations and appends the
      // third in its own template literal, 200 px from the one home. One
      // import, two builders — and every test stays green, because the
      // sentence on screen reads perfectly. What goes wrong is later: the
      // grammar, the `none`-for-zero rule and the agreement now live in two
      // places, and the copy that drifts is the one nobody is looking at.
      //
      // ## Conjunct two — the figures
      //
      // A one-conjunct draft of the neighbouring check reported `52
      // invariants hold.` against a live defect, so the words alone are not
      // the guard. The second half is that the region's reader takes all
      // three counts from the **section**: a `501` typed into a call site is
      // a lie with no symptom the day a constituent is delisted
      // (`the-population-is-never-a-literal`'s rule, one surface over), and a
      // `455` typed beside it is a lie about a cut that moves every night.
      const WORDS = "apps/frontend/src/market/measured-set.ts";
      const READER = "apps/frontend/src/market/unusual-activity.ts";

      // The phrase a re-implementer cannot avoid writing: *what the region
      // says about the securities it could rank*. Matched without its count,
      // because the count is the part that is read.
      // **Re-pointed 2026-10-28 (Task 5.6.7), in the same change as the
      // sentence.** The cut used to read *N have a long enough history to
      // rank*, because the figure was a price percentile and a refused
      // baseline dropped the row. Under a composite a refused price factor is
      // an **absent factor**, so the clause now states how many got a score
      // **and the scale it is on** — the cohort, which is what makes a raw
      // comparison of two scores honest at all.
      //
      // A grep that matches nothing looks exactly like a pass, which is why
      // the check below counts to one rather than asking whether the phrase
      // is absent. The anchor is `a score on`, which is the clause's own
      // irreducible middle: the counts either side of it are interpolated and
      // the scale after it is three more, so a reworded sentence that still
      // says this is still one home.
      const CUT = /a score on \$\{/u;

      const homes = shippedSourceFiles()
        .filter(({ text }) => CUT.test(text))
        .map(({ path }) => relative(REPO_ROOT, path));

      if (homes.length !== 1 || homes[0] !== WORDS) {
        throw new InvariantFailure(
          `The cut phrase is written in ${String(homes.length)} shipped ` +
            `file(s), expected exactly 1 in ${WORDS}:\n      ` +
            (homes.join("\n      ") ||
              "(nowhere — if the sentence was reworded, reword this check in " +
                "the same change: a grep that matches nothing looks exactly " +
                "like a pass)") +
            "\n    Three populations, two sentences, ONE builder (AC 3). A " +
            "second home for the clause is two sentences that can disagree " +
            "about the grammar, about `none` for zero and about the " +
            "agreement — and the copy that drifts is the one nobody reads.",
        );
      }

      // **The counts, read and never spelled.** Each is named as a member of
      // the section rather than as a bare word, which is the shape a
      // re-implementer must write to get the figure at all — `tracked` alone
      // would be satisfied by a local holding a literal.
      const reader = readAnchored(resolve(REPO_ROOT, READER));
      const code = withoutComments(reader);

      for (const [field, what] of [
        ["tracked", "the size of the set"],
        ["eligible", "how many were heard from"],
        ["scored", "how many got past the line"],
      ]) {
        if (!new RegExp(`\\.${field}\\b`, "u").test(code)) {
          throw new InvariantFailure(
            `${READER} never reads \`.${field}\` — ${what}. Every figure in ` +
              "this region's footer comes off the section the gateway sent: " +
              "a literal `501` is a lie with no symptom the day a " +
              "constituent is delisted, and a literal cut is a lie about a " +
              "figure that moves every night. If the field was renamed, " +
              "repoint this check in the same change.",
          );
        }
      }

      const literals = [
        ...code.matchAll(/\b(?:tracked|eligible|scored|ranked):\s*(\d+)/gu),
      ].map((match) => `${READER} — ${match[0]}`);

      if (literals.length > 0) {
        throw new InvariantFailure(
          "A population spelled rather than read:\n      " +
            literals.join("\n      ") +
            "\n    The three counts nest — `tracked ⊇ eligible ⊇ scored` — " +
            "and they are the producer's, taken from one eligibility pass " +
            "over one array. A number typed here is a browser disagreeing " +
            "with the gateway about what was ranked, with every figure on " +
            "screen well-formed.",
        );
      }
    },
  },
  {
    id: "the-counted-basis-is-read-off-the-frame",
    claim:
      "No shipped frontend file constructs a measured-set qualifier. Every " +
      "region that states what it counted over hands `describeMeasuredSet` " +
      "the wire section whole, so the grammar is keyed on the producer's own " +
      "basis rather than on one a renderer chose.",
    check() {
      // **Task 5.4.5, and the defect is the code this task replaced.**
      //
      // `unusual-activity.ts` built its own qualifier:
      //
      //   qualifier: { basis: "observed", windowMinutes: unusual.windowMinutes }
      //
      // That was correct while the producer refused the session basis
      // outright, and it became a **lie for about 80% of the week** the moment
      // the section could carry the last completed session's stored closing
      // figures: the region would draw *466 were heard from in the last 5
      // minutes* over figures measured at Friday's close. Nothing else catches
      // it — the sentence is well-formed, the counts are the frame's own, the
      // date on the screen's source note is right, and every unit test that
      // furnishes an observed section stays green.
      //
      // `market-breadth.ts` and `movers.ts` already passed their sections
      // whole (`qualifier: breadth`, `qualifier: movers`), which is what makes
      // this a rule rather than a preference: two of the three regions had the
      // right shape and the third was one object literal away from a wrong
      // sentence.
      //
      // ## Two conjuncts, because either alone is green on a defect
      //
      // The first forbids the **literal** — a `basis: "observed"` anywhere in
      // shipped frontend source but the module that declares the union. The
      // second forbids **constructing a qualifier at all**, which catches the
      // shape the first cannot see: `qualifier: { basis: shut ? "session" :
      // "observed", … }` contains no basis literal in a property position and
      // is the same defect with a conditional in it.
      //
      // ## The blind spot, stated rather than left to be found
      //
      // A renderer that built a qualifier in a **named local** and passed the
      // local (`const q = basisOf(…); describeMeasuredSet({ qualifier: q })`)
      // trips conjunct one if it spells a basis and nothing if it does not.
      // What stands there instead is the type: `MeasuredQualifier`'s two
      // members carry different fields, so a renderer that invented one has
      // to invent a window or a session too, and both are figures
      // `the-cut-has-one-home-and-is-read-off-the-frame` already requires to
      // be read off the frame.
      const files = shippedSourceFiles().filter(({ path }) =>
        path.startsWith(resolve(REPO_ROOT, "apps/frontend/src")),
      );

      // The one permitted home: the module that DECLARES the union. Its own
      // declaration lines spell both members, which is why this is a file
      // exemption rather than a cleverer pattern.
      const home = resolve(
        REPO_ROOT,
        "apps/frontend/src/market/measured-set.ts",
      );

      const declaring = files.find(({ path }) => path === home);

      if (
        declaring === undefined ||
        !/basis: "observed"/u.test(declaring.text) ||
        !/basis: "session"/u.test(declaring.text)
      ) {
        throw new InvariantFailure(
          "`apps/frontend/src/market/measured-set.ts` no longer declares " +
            "both basis members, and this check is anchored on it. Either " +
            "the qualifier moved — in which case repoint this check at its " +
            "new home — or the two grammars were collapsed into one, which " +
            "is the thing they exist to keep apart: *heard from in the last " +
            "five minutes* is false about a closed market and *had a move " +
            "into the close* is false about a live one.",
        );
      }

      const spelling = files.filter(
        ({ path, text }) =>
          path !== home && /basis: "(?:observed|session)"/u.test(text),
      );

      if (spelling.length > 0) {
        throw new InvariantFailure(
          `${String(spelling.length)} shipped frontend file(s) spell a ` +
            "counted basis rather than reading the section's own:\n      " +
            spelling.map(({ path }) => path).join("\n      ") +
            "\n    A hard-coded `observed` draws *heard from in the last 5 " +
            "minutes* over the last session's stored figures, which is a " +
            "well-formed, confidently-dated wrong sentence for about 80% of " +
            "the week. Pass the wire section whole, as `market-breadth.ts` " +
            "and `movers.ts` do.",
        );
      }

      // **Conjunct two: a qualifier is never CONSTRUCTED.** The value after
      // `qualifier:` must be an expression rather than an object literal.
      const constructing = files.filter(
        ({ path, text }) => path !== home && /qualifier:\s*\{/u.test(text),
      );

      if (constructing.length > 0) {
        throw new InvariantFailure(
          `${String(constructing.length)} shipped frontend file(s) build a ` +
            "qualifier object instead of passing the section:\n      " +
            constructing.map(({ path }) => path).join("\n      ") +
            "\n    `MeasuredQualifier` is structurally satisfied by the wire " +
            "sections themselves, which is what makes the grammar the " +
            "producer's answer rather than a renderer's choice. A " +
            "constructed one is a second home for the basis, and the symptom " +
            "is a true-looking sentence about the wrong measurement.",
        );
      }

      // The anchor for conjunct two: the three regions that state a
      // denominator must still be reading one, or this clause is a rule over
      // an empty set.
      const reading = files.filter(({ text }) =>
        /qualifier:\s*[A-Za-z_$]/u.test(text),
      );

      if (reading.length < 3) {
        throw new InvariantFailure(
          `Only ${String(reading.length)} shipped frontend file(s) read a ` +
            "qualifier off a section, and three regions state a denominator " +
            "(`Market breadth`, `Movers`, `Unusual activity`). Either a " +
            "region stopped stating what it counted over, or the property " +
            "was renamed and this clause now guards nothing.",
        );
      }
    },
  },
  {
    id: "the-population-is-never-a-literal",
    claim:
      "No shipped sentence states the size of the tracked universe as a " +
      "literal. Every surface that names the population reads it off the " +
      "frame, so the phrase `we track` never appears in a string literal " +
      "beside a digit.",
    check() {
      // **Task 4.4.8, and it is a defect that shipped for a day in the one
      // story whose entire subject is the denominator.**
      //
      // `MarketOverview.tsx` read *"Advancing, declining and unchanged among
      // the 503 companies we track"* in the state where the frame arrived and
      // its breadth section was **refused** — which is precisely the state
      // where this screen has no readable denominator. The produced state grid
      // drew the consequence: a frame carrying `tracked: 400`, its section
      // refused, and the region saying **503**. Reachable by rollback.
      //
      // Everywhere else in Story 4.4 the set size is read off the frame,
      // because `BreadthClaim`'s own docblock says a literal is *a lie with no
      // symptom the day a constituent is delisted* — and a sentence is the one
      // place that rule has no compiler behind it. The repair was **no number**
      // rather than a different one, which is ADR 0029's defer rule applied to
      // a clause.
      //
      // ## Why the clause is `we track` rather than the number
      //
      // `CLAUDE.md`'s rule: prefer a clause the re-implementer **cannot avoid
      // writing**. A grep for `503` rots the day the universe changes size and
      // says nothing about `518`, `500` or whatever the next curation holds —
      // and it would fire on an HTTP status, of which this frontend discusses
      // several. **`we track` is this product's own phrase for the
      // population**, written identically in the ledger's heading, in its
      // spoken claim and in the region's sentence, and anybody stating the
      // population in words will write it. So the check is: a string or
      // template literal containing that phrase may not contain a digit.
      //
      // An interpolation is how the honest version is written and reads as no
      // digit at all — `` `Of the ${String(tracked)} we track` `` passes,
      // `"Of the 503 we track"` does not.
      const files = shippedSourceFiles();

      // Every string and template literal in shipped source, with its file.
      // Three quote styles, each refusing its own delimiter and honouring a
      // backslash escape — enough for this tree, and a literal spanning a
      // newline inside quotes is a syntax error in the two that could.
      const literals = files.flatMap(({ path, text }) =>
        [
          ...text.matchAll(
            /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/gu,
          ),
        ].map((match) => ({ path, literal: match[0] })),
      );

      const naming = literals.filter(({ literal }) =>
        /we track/u.test(literal),
      );

      // **The anchor.** A population of zero passes vacuously, and the phrase
      // moving or being reworded is exactly the change that would make this
      // check silent while the defect it forbids becomes writable again.
      if (naming.length === 0) {
        throw new InvariantFailure(
          "No shipped literal contains the phrase `we track`, and this " +
            "clause is anchored on it. Either the population sentence was " +
            "reworded — in which case repoint this check at the new phrase — " +
            "or it was deleted, and a region that counts over a universe no " +
            "longer says which universe.",
        );
      }

      const withDigits = naming.filter(({ literal }) => /\d/u.test(literal));

      if (withDigits.length > 0) {
        throw new InvariantFailure(
          `${String(withDigits.length)} shipped literal(s) state the ` +
            "population as a figure rather than reading it off the frame:\n      " +
            withDigits
              .map(({ path, literal }) => `${path}\n        ${literal}`)
              .join("\n      ") +
            "\n    A literal population is a lie with no symptom the day a " +
            "constituent is delisted — and in the state where the breadth " +
            "section is REFUSED there is no denominator to state at all, so " +
            "the honest sentence carries no number. Interpolate the frame's " +
            "own `tracked`, or say nothing.",
        );
      }
    },
  },
  {
    id: "every-row-variant-restates-its-tracks",
    claim:
      "In `RankedList.module.css`, every selector that states an explicit " +
      "`grid-template-columns` outside the narrow block states one inside it " +
      "too. No width inherits a track list.",
    check() {
      // **Rule 2 of that stylesheet, as a check rather than as a comment**
      // (Task 4.5.1), and it is the one claim the movers row left standing
      // that nothing guarded.
      //
      // The file's own header states it: *every width states its own track
      // list and none inherits*, because a grid item with nowhere to go is
      // placed in an implicit track — and inside a `subgrid`, which cannot
      // grow columns beyond the range it adopts, that implicit track is a
      // **second row of the `<li>`**. This repository has already paid for it
      // once: leaving `.bar` out of the narrow block's hide list made every
      // row 33 px instead of 26 and the region 503 instead of 461, found by
      // `pnpm probe` and by nothing else. jsdom computes no layout, so every
      // unit, component and integration test in this tree passes against it.
      //
      // ## Why the clause is the DIVISION rather than a class name
      //
      // `CLAUDE.md`: prefer a clause the re-implementer cannot avoid writing.
      // A grep for `.movers` inside the narrow block is keyed on today's
      // incidentals — it is green the day somebody adds a third variant and
      // forgets it, which is exactly the defect, and it is red the day the
      // class is renamed, which is not. What a re-implementer **cannot**
      // avoid is the shape: a row variant *is* a `grid-template-columns`
      // declaration, so the check pairs the declarations either side of the
      // narrow block and reports any that exist only outside it.
      //
      // `subgrid` is excluded deliberately and is not an exception to the
      // rule: a subgrid adopts the parent's tracks rather than stating any, so
      // it has nothing to restate — `.list`, `.quiet` and `.row` are correct
      // as they are, and a check that demanded their restatement would be
      // demanding the bug.
      const path = resolve(
        REPO_ROOT,
        "apps/frontend/src/components/RankedList/RankedList.module.css",
      );
      const css = readAnchored(path);

      // Comments first, so a brace inside prose cannot move the parser — the
      // file is mostly prose.
      const source = css.replaceAll(/\/\*[\s\S]*?\*\//gu, "");

      /** Every `prelude { body }` at one nesting level, brace-matched. */
      const blocksIn = (text) => {
        const blocks = [];
        let index = 0;
        let preludeStart = 0;

        while (index < text.length) {
          if (text[index] !== "{") {
            index += 1;
            continue;
          }

          let depth = 1;
          let end = index + 1;
          while (end < text.length && depth > 0) {
            if (text[end] === "{") depth += 1;
            else if (text[end] === "}") depth -= 1;
            end += 1;
          }

          blocks.push({
            prelude: text.slice(preludeStart, index).trim(),
            body: text.slice(index + 1, end - 1),
          });
          index = end;
          preludeStart = index;
        }

        return blocks;
      };

      /** The selectors in these blocks that state a real track list. */
      const statingTracks = (blocks) =>
        new Set(
          blocks
            .filter(({ prelude }) => !prelude.startsWith("@"))
            .filter(({ body }) => {
              const declared = /grid-template-columns\s*:\s*([^;]+);/u.exec(
                body,
              );
              return declared !== null && !declared[1].includes("subgrid");
            })
            .flatMap(({ prelude }) =>
              prelude.split(",").map((selector) =>
                // One space between combinators, whatever the formatter did.
                selector.trim().replaceAll(/\s+/gu, " "),
              ),
            ),
        );

      const top = blocksIn(source);

      const narrow = top.find(
        ({ prelude }) =>
          prelude.startsWith("@media") && /width\s*<\s*37rem/u.test(prelude),
      );

      // **The anchor.** No narrow block means either the breakpoint moved — in
      // which case this check must be repointed rather than passing — or the
      // row stopped changing shape at one column, which is a design change
      // nobody should make silently.
      if (narrow === undefined) {
        throw new InvariantFailure(
          "RankedList.module.css has no `@media (width < 37rem)` block. The " +
            "narrow row is where the bar, the rule overlay and the ladder " +
            "come off and the tracks are restated; if the breakpoint moved, " +
            "repoint this check at it.",
        );
      }

      const wide = statingTracks(top);
      const restated = statingTracks(blocksIn(narrow.body));

      // The second anchor: a stylesheet that states no track list at all
      // would satisfy the subset test vacuously.
      if (wide.size === 0) {
        throw new InvariantFailure(
          "No selector in RankedList.module.css states a `grid-template-" +
            "columns` outside the narrow block, so this check is asserting " +
            "nothing. The row's tracks are its whole geometry — if they have " +
            "moved to another file, this check moves with them.",
        );
      }

      const inherited = [...wide].filter((selector) => !restated.has(selector));

      if (inherited.length > 0) {
        throw new InvariantFailure(
          `${String(inherited.length)} row variant(s) state a track list ` +
            "above 37rem and none below it, so that width inherits one:\n      " +
            inherited.join("\n      ") +
            "\n    A grid item with nowhere to go grows an implicit track, " +
            "and inside a subgrid that implicit track is a second row of the " +
            "`<li>` — 33 px instead of 26, on every row, invisible to " +
            "everything below `pnpm probe`. Restate the tracks, even where " +
            "two widths come out identical.",
        );
      }
    },
  },
  {
    id: "the-universe-holds-no-ticker-wider-than-the-track",
    claim:
      "No symbol in the tracked universe is longer than five characters, and " +
      "the movers row's ticker track is wide enough to draw a five-character " +
      "one at both widths without clipping it.",
    check() {
      // **A claim about DATA, which is why it is here and not a comment**
      // (Task 4.5.8). `Movers` is the first region in the product to draw an
      // arbitrary equity ticker, and the width of its ticker track is sized to
      // the widest symbol the universe holds. The sector region's track was
      // sized the same way and its roster is eleven known funds; this one's
      // roster is whatever somebody curates next.
      //
      // The defect this exists to catch is **not a code change**. It is a row
      // added to `universe.ts` — `GOOGL.X`, a six-character symbol, a foreign
      // listing — which compiles, lints, passes every unit test and every
      // browser spec, and paints over the company name on one row of one
      // region at one width. `.symbol` is `white-space: nowrap` with no
      // `overflow`, and a grid item does not clip.
      //
      // ## The measurement, which is the only argument the numbers have
      //
      // Taken 2026-10-08 in the page's own `.symbol`, at `--font-size-dense`
      // (13 px) with `--letter-spacing-micro` (1.04 px): a five-glyph ticker
      // is **44.20 px** in the shipped face (`JetBrains Mono Variable`) and
      // **50.73 px** in `ui-monospace`, which is what a cold load renders
      // before the self-hosted face arrives and is the widest of the seven
      // families in `--font-data`. Beside the symbol sit the 8 px mark slot
      // and the flex gap before it — 8 px above 37rem, 4 below — so the track
      // floors are `50.73 + 8 + 8` and `50.73 + 4 + 8`.
      //
      // **The per-glyph arithmetic is deliberately not generalised.** The
      // cold-load face is proportional, not monospaced: `GOOGL` is 50.70 and
      // `BRK.B` is 43.86 at the same five characters. So the limit below is a
      // **character count** against a measured worst case, and a sixth
      // character is a re-measure rather than a multiplication.
      const MAX_TICKER_LENGTH = 5;

      // `50.73 + 8 + 8` and `50.73 + 4 + 8`, rounded down to the pixel.
      const TRACK_FLOOR = { wide: 66, narrow: 62 };

      const universe = readAnchored(
        resolve(REPO_ROOT, "apps/backend/src/universe.ts"),
      );

      // Every curated row is a `["SYM", "Name", "EXCHANGE"]` triple, and the
      // symbol is the first member. Keyed on the shape rather than on a
      // helper's name, because a row is added by typing a triple whatever the
      // constructor around it is called.
      // Measured 2026-10-08: **507** rows — the 503 equities and the four
      // index proxies — of which `1:10, 2:46, 3:285, 4:163, 5:3`, the three
      // being `BRK.B`, `CMCSA` and `GOOGL`. The eleven sector ETFs are not
      // triples here: they come from `SECTOR_ETFS` in
      // `packages/shared/src/security.ts`, they are the **sector** row's
      // roster, and that row has a track of its own — recorded so nobody
      // reads this population as the whole universe.
      const symbols = [
        ...universe.matchAll(/\[\s*"([^"]+)"\s*,\s*"[^"]*"\s*,/gu),
      ].map((found) => found[1]);

      // **The anchor.** The curated file is 500-odd rows; a population of a
      // handful means the shape changed and the check is asserting nothing.
      if (symbols.length < 100) {
        throw new InvariantFailure(
          `Only ${String(symbols.length)} curated row(s) were recognised in ` +
            "apps/backend/src/universe.ts, and the file holds the tracked " +
            'universe. The row shape this check reads — a `["SYM", ' +
            '"Name", "EXCHANGE"]` triple — has changed; repoint it in the ' +
            "same change rather than letting it pass over nothing.",
        );
      }

      const tooWide = symbols.filter(
        (symbol) => symbol.length > MAX_TICKER_LENGTH,
      );

      if (tooWide.length > 0) {
        throw new InvariantFailure(
          `${String(tooWide.length)} tracked symbol(s) are longer than ` +
            `${String(MAX_TICKER_LENGTH)} characters:\n      ` +
            tooWide.join(", ") +
            "\n    `Movers` draws the ticker in a fixed track sized to a " +
            "measured five-character worst case, and `.symbol` is " +
            "`white-space: nowrap` with no `overflow` — so a sixth character " +
            "paints over the mark slot and, at 390, over the company name. " +
            "Re-measure the symbol in the page's own `.symbol` in " +
            "`ui-monospace`, widen `.movers`' second track at BOTH widths, " +
            "and state the cost to the name — the arithmetic is in " +
            "RankedList.module.css beside `.movers`.",
        );
      }

      // The other side of the same claim: the track has to still be wide
      // enough. A check on the data alone is green the day somebody narrows
      // the track back to the sector row's 52.
      const css = readAnchored(
        resolve(
          REPO_ROOT,
          "apps/frontend/src/components/RankedList/RankedList.module.css",
        ),
      );

      const tracks = [
        ...css
          .replaceAll(/\/\*[\s\S]*?\*\//gu, "")
          .matchAll(
            /\.movers\s*\{[^}]*?grid-template-columns:\s*\S+\s+(\d+)px/gu,
          ),
      ].map((found) => Number(found[1]));

      // **The second anchor**, and it is the one that rots: two `.movers`
      // track lists exist because `every-row-variant-restates-its-tracks`
      // requires them, the wide one first in the file and the narrow one
      // inside the `@media` block. Anything else and the pairing below is
      // reading the wrong numbers.
      if (tracks.length !== 2) {
        throw new InvariantFailure(
          `${String(tracks.length)} \`.movers\` ticker track(s) were found ` +
            "in RankedList.module.css and there should be exactly two — the " +
            "wide one and the narrow restatement. Either the second track " +
            "stopped being a `px` length or a third variant arrived; " +
            "repoint this check at them.",
        );
      }

      const floors = [TRACK_FLOOR.wide, TRACK_FLOOR.narrow];
      const narrowed = tracks
        .map((track, at) => ({ track, floor: floors[at] }))
        .filter(({ track, floor }) => track < floor);

      if (narrowed.length > 0) {
        throw new InvariantFailure(
          `${String(narrowed.length)} \`.movers\` ticker track(s) are ` +
            "narrower than a five-character ticker needs:\n      " +
            narrowed
              .map(
                ({ track, floor }) =>
                  `${String(track)}px stated against a ${String(floor)}px floor`,
              )
              .join("\n      ") +
            "\n    A five-glyph symbol measures 50.73 px in the cold-load " +
            "face and the mark slot and its gap take 16 px above 37rem and " +
            "12 below. `GOOGL`, `CMCSA` and `BRK.B` then overflow a track " +
            "that does not clip — into the company name at 390, where the " +
            "gap is 4 px. The measurement is beside `.movers`.",
        );
      }
    },
  },
  {
    id: "one-subtraction-for-the-sticky-chrome",
    claim:
      "Both of `base.css`'s scroll paddings reserve the chrome, the FOCUS " +
      "RING and the browser's own overshoot by name rather than by a length " +
      "literal, the chrome's height has one reader, and every programmatic " +
      "scroll clears it through `stickyChromeClearance()` — one subtraction, " +
      "in one place.",
    check() {
      // **The defect this exists to catch is a reservation that clears the
      // ELEMENT and not the ring**, which is what shipped for a fortnight and
      // what `docs/GAPS.md` recorded at five stops. It is invisible to
      // everything below a browser — jsdom computes no layout, axe judges a DOM
      // — and it was *also* invisible to the one browser spec that walked for
      // it, because that spec compared the same border box the stylesheet
      // reserved. Measured 2026-10-08 (Task 4.6.1): a predicate with no ring
      // term is **green at -4.00 px of ring clearance** at all four widths.
      //
      // **Two sites, and only one of them was ever written down.** The
      // stylesheet answers every scroll the browser performs; `window.scrollTo`
      // ignores `scroll-padding` entirely, so `UniverseTable`'s `jumpToBand` —
      // the flow that carries `Collapse all`, *the real skip link* — had the
      // same deficit by a mechanism the stylesheet cannot reach. The entry next
      // door in `docs/GAPS.md` recorded that `scrollTo` ignores the property
      // without anyone connecting the two.
      //
      // So the clauses below are chosen to be the ones a re-implementer
      // **cannot avoid writing**: a scroll padding, a subtraction, and a reach
      // for the header element.
      const BASE = "apps/frontend/src/styles/base.css";
      const HOME = "apps/frontend/src/styles/sticky-clearance.ts";

      const css = readAnchored(resolve(REPO_ROOT, BASE));

      for (const edge of ["top", "bottom"]) {
        const declarations = [
          ...css.matchAll(
            new RegExp(String.raw`scroll-padding-${edge}:[^;]*;`, "gu"),
          ),
        ].map(([text]) => text.replaceAll(/\s+/gu, " "));

        if (declarations.length !== 1) {
          throw new InvariantFailure(
            `${BASE} holds ${String(declarations.length)} ` +
              `\`scroll-padding-${edge}\` declarations and this check reads ` +
              "one. The reservation for each sticky edge has exactly one " +
              "home; a second declaration is a second answer, and the loser " +
              "is decided by source order.",
          );
        }

        const [declaration = ""] = declarations;

        // The chrome, the ring and the engine's own pixel — each by name. The
        // ring is `--focus-width + --focus-offset` and the whole reason it is a
        // token is that **4 px is the ring's measured extent rather than a
        // cushion**: a ring drawn 3 px wide tomorrow must move both of these
        // declarations and the jump, and a literal in three places is three
        // things to forget.
        const chrome =
          edge === "top" ? "--sticky-chrome-height" : "--sticky-footer-height";

        for (const term of [chrome, "--focus-reach", "--scroll-overshoot"]) {
          if (!declaration.includes(`var(${term}`)) {
            throw new InvariantFailure(
              `${BASE}'s \`scroll-padding-${edge}\` does not name ` +
                `\`${term}\`:\n      ${declaration}\n` +
                "    All three terms are measured and all three are " +
                "forgettable: the chrome's published height, the focus ring's " +
                "reach (`tokens.css`), and the whole pixel Chromium lands a " +
                "focus target inside its own padding edge. Dropping the ring " +
                "leaves 4 px of outline behind the chrome and every DOM-level " +
                "check green.",
            );
          }
        }

        // A length literal in the reservation is the same defect wearing the
        // token's clothes — `calc(57px + 4px)` reads identically on screen and
        // is wrong at two of the four viewports the chrome has heights for. The
        // `var(--x, 0px)` fallbacks are legitimate and mean *nobody has said*.
        const typed = declaration.replaceAll(/var\([^)]*\)/gu, "");

        if (/\d+\s*(?:px|r?em|%)/u.test(typed)) {
          throw new InvariantFailure(
            `${BASE}'s \`scroll-padding-${edge}\` carries a length literal:` +
              `\n      ${declaration}\n` +
              "    Every term here exists at more than one value — the chrome " +
              "is 57 px at 1440 and 94 at 390, and the ring is whatever " +
              "`tokens.css` says. A typed length is a second copy of a number " +
              "that lives somewhere else.",
          );
        }
      }

      // ## The second site, and the two clauses that hold it
      //
      // Walked over the shipped trees rather than a file list, for
      // `shippedSourceFiles`' own reason: a hard-coded list cannot see the file
      // the next story writes.
      const sources = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text: withoutTrailingComments(text),
      }));

      const defines = sources.filter(({ text }) =>
        text.includes("export function stickyChromeClearance"),
      );

      if (defines.length !== 1 || defines[0]?.path !== HOME) {
        throw new InvariantFailure(
          `\`stickyChromeClearance\` is exported from ` +
            `${defines.length === 0 ? "nowhere" : defines.map(({ path }) => path).join(", ")}` +
            `, and it must be exported from ${HOME} alone. It is the one ` +
            "subtraction, so a second definition is a second answer to how " +
            "much room a focus ring needs.",
        );
      }

      // **Every programmatic scroll goes through it.** A new jump is welcome;
      // a new jump that subtracts a chrome height it measured itself is the
      // defect, and it is the one the next author writes, because the
      // arithmetic reads like three obvious lines.
      //
      // **The whole FAMILY, and that is a defect this check already passed
      // wrongly on.** Written against `scrollTo(` alone, it was green against
      // `window.scroll(0, top - chrome)` — the same subtraction through an
      // alias — with the chrome read from the published custom property so the
      // header clause below could not see it either. Produced as a file, run,
      // and recorded in Task 4.6.1 before it was widened. `scrollIntoView` is
      // deliberately **not** here: `scroll-padding` governs it, which is the
      // whole reason the stylesheet's half exists.
      const ABSOLUTE_SCROLL = /\bscroll(?:To|By)?\(|\bscrollTop\s*=[^=]/u;

      const scrollers = sources.filter(
        ({ path, text }) =>
          path !== HOME &&
          ABSOLUTE_SCROLL.test(text) &&
          !text.includes("stickyChromeClearance("),
      );

      if (scrollers.length > 0) {
        throw new InvariantFailure(
          `${scrollers.map(({ path }) => path).join(", ")} ` +
            "scrolls to an absolute offset without `stickyChromeClearance()` " +
            "— `scroll`, `scrollTo`, `scrollBy` or `scrollTop`. " +
            "`window.scrollTo` ignores `scroll-padding` entirely, so a " +
            "programmatic jump clears the chrome and the focus ring itself or " +
            "it parks a focused element behind the masthead — measured once " +
            "at 133 px of band and once at 4 px of ring.",
        );
      }

      // And the chrome's height has one reader, because the three lines above
      // begin with this one. `AppHeader` and `AppFooter` measure their own
      // elements through refs and publish them; anything else reaching for the
      // banner landmark by hand is re-deriving a fact that already has a home.
      const headerReaders = sources.filter(
        ({ path, text }) =>
          path !== HOME && /querySelector\(\s*["']header["']/u.test(text),
      );

      if (headerReaders.length > 0) {
        throw new InvariantFailure(
          `${headerReaders.map(({ path }) => path).join(", ")} ` +
            `reaches for the \`<header>\` element directly; ${HOME} is where ` +
            "the chrome's height is read. Two readers of one fact with no " +
            "link between them is how the ring term got into one of them and " +
            "not the other.",
        );
      }
    },
  },
  {
    id: "one-home-for-imperative-navigation",
    claim:
      "One file in the frontend may move the address in a handler, and it " +
      "is a route. Every surface that draws a row reaches its security " +
      "through a `<Link to={securityPath(symbol)}>` resolved at RENDER from " +
      "the row's own identity, so no frame can land between the key press " +
      "and the address.",
    check() {
      // ## This check was written with a hard-coded list of four directories,
      // ## and it passed on the defect it exists to refuse
      //
      // Task 4.6.4's own brief names the four — `RankedList/`, `Movers/`,
      // `SectorPerformance/`, `MarketProxyStrip/` — and a check over exactly
      // those four is the obvious implementation. **It is green on
      // `components/UnusualActivity/UnusualActivity.tsx`**, a `<button
      // onClick={() => navigate(securityPath(…))}>` in a new region's own
      // directory, which is the file Epic 5 writes on this same screen. The
      // transcript of it passing wrongly is in the task record: `49 invariants
      // hold.`, exit 0, with the defect on disk.
      //
      // That is this repository's recorded failure mode arriving for the
      // fifth time — *a corpus that was a hard-coded file list* — and the
      // reason it keeps arriving is that the defect is not written in the
      // files the author of the check had open. **A new region is a new
      // directory by this repository's own convention**, so a directory list
      // is a corpus that cannot see the next region by construction.
      //
      // So the corpus is `shippedSourceFiles()`, which walks the trees, and
      // the question becomes which files may navigate rather than which may
      // not. **One may**, and it is named below.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Not `<button>` and not `onClick`: those are a shape, and a shape has
      // a dozen spellings. It is the **call that performs the navigation** —
      // a hook, a function call, or an assignment to the address — because
      // whatever they build, something has to move the address, and a `<Link>`
      // is the only way to do it that resolves at render.
      const IMPERATIVE = [
        "useNavigate",
        "navigate(",
        "location.assign",
        "location.href",
      ];

      /**
       * **The one file in the application that may navigate imperatively, and
       * it is a route rather than a surface.**
       *
       * `SecurityExplorer` does it twice, and both are a reader's own
       * submitted answer rather than a row: the search field commits a symbol,
       * and the window control commits a session count. Neither resolves an
       * identity from a position in a list that moves, which is the whole
       * hazard this check is about.
       *
       * It is an allowance rather than a directory exclusion so that the next
       * route to want one has to come here and write down why.
       */
      const MAY_NAVIGATE = "apps/frontend/src/routes/SecurityExplorer.tsx";

      const sources = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text: withoutTrailingComments(text),
      }));

      // **Two anchors, because a ban passes vacuously in two ways.** The rows
      // must still be drawing links — a ban on the imperative alternative is
      // worth nothing over a screen with no destinations on it, which is what
      // this whole surface was until this task — and the allowance must still
      // be using the thing it is allowed, or it is a stale exemption the next
      // author inherits without arguing for it.
      //
      // The anchor is `RankedList` alone and not every surface that draws a
      // destination: the corpus below is the whole tree, so a surface is
      // covered by existing rather than by being listed, and a second name
      // here would be a second list to keep.
      const LINKED = "apps/frontend/src/components/RankedList/RankedList.tsx";

      if (!readAnchored(resolve(REPO_ROOT, LINKED)).includes("securityPath(")) {
        throw new InvariantFailure(
          `${LINKED} builds no destination with \`securityPath()\`. This ` +
            "check refuses the imperative alternative, and over a surface " +
            "with no links on it there is nothing to refuse — so the " +
            "absence is the failure rather than the pass.",
        );
      }

      const allowed = sources.find(({ path }) => path === MAY_NAVIGATE);

      if (
        allowed === undefined ||
        !IMPERATIVE.some((token) => allowed.text.includes(token))
      ) {
        throw new InvariantFailure(
          `${MAY_NAVIGATE} is named here as the one file that may navigate ` +
            "imperatively and it no longer does. Delete the allowance: an " +
            "exemption nobody uses is an exemption the next author inherits " +
            "without arguing for it.",
        );
      }

      const found = [];

      for (const { path, text } of sources) {
        if (path === MAY_NAVIGATE) continue;

        for (const token of IMPERATIVE) {
          if (text.includes(token)) {
            found.push(`${path} — \`${token}\``);
          }
        }
      }

      if (found.length > 0) {
        throw new InvariantFailure(
          "Imperative navigation in a surface that draws rows:\n      " +
            found.join("\n      ") +
            "\n    The row's destination is resolved at render from its own " +
            "identity. A handler resolves it at ACTIVATION, which is where " +
            "the frame that re-orders the list lands — and the wrong " +
            "security opens with every number on screen right throughout.",
        );
      }
    },
  },
  // **A computation removed, and nothing about the tree says it stayed
  // removed — Task 4.8.7.**
  //
  // `marketDateAt` was `marketWallClockAt(instant).date` until 2026-10-09,
  // which is **three** `Intl.formatToParts` calls per answer and uses one:
  // `wallClockParts` for the clock, then `marketOffsetAt` reading the same
  // parts again and the offset formatter's own parts a third time — and the
  // offset is then discarded. Instrumented at **1,554 calls for 518
  // conversions**, and measured at **3.366 ms → 1.288 ms** over 518 instants
  // (n = 398 after 300 warm-up, tight loop, calibrator reference 1.03–1.05 ms
  // either side). It is 93% of Story 4.2's 3.44 ms join, which runs
  // `batches + 3 × cold loads + resubscribes` times, and `UniverseTable` pays
  // the same 518 calls per live tick in the browser. **Both of those figures
  // are the pre-repair state** (Task 4.8.10, 2026-10-10): Task 4.8.11 re-took
  // the per-batch path at 1.521 ms afterwards, and this function's share of
  // that is unmeasured. The call COUNTS are unchanged and are what this check
  // is about.
  //
  // ## Why a check rather than a comment
  //
  // *This function reads the formatter once* is invisible the day somebody
  // re-expresses it as the delegation — which is the **better-looking** code,
  // reads as one fact with one home, and is what a reviewer would ask for.
  // `CLAUDE.md`: a claim about a mechanism reads identically whether the
  // mechanism is there or not.
  //
  // ## The draft that passed WRONGLY, and its transcript
  //
  // The first version asserted, at **file** level, that `market-time.ts`
  // declares and calls `marketDateFromParts`. Run against the file the next
  // author writes — the delegation above restored, everything else untouched —
  // it reported `50 invariants hold.` It is green because `marketWallClockAt`
  // still calls the helper: a file-level grep cannot see **which** function
  // does, and the whole defect is which one.
  //
  // ## The clause the re-implementer cannot avoid writing
  //
  // Not the helper's name and not `formatToParts`: it is **the offset, inside
  // this function's own body**. Any re-expression that recovers the discarded
  // computation has to name one of the four things that produce it —
  // `marketWallClockAt`, `marketOffsetAt`, `marketOffsetFromParts` or the
  // offset formatter — and any re-expression that reads the parts twice has
  // to call `wallClockParts` twice. So the body is extracted and both are
  // asserted of it, and `marketWallClockAt`'s own body is asserted to go
  // through the same helper, because *one fact, one home* is the other half of
  // the repair and a second copy of the assembly is the other way to lose it.
  //
  // **Reversal trigger:** the first market-date question whose answer depends
  // on the UTC offset in effect — a date derived by arithmetic on an instant
  // rather than read from the formatter's parts — at which point the two
  // functions stop being able to share one parts read and this check is wrong.
  {
    id: "market-date-reads-the-parts-once",
    claim:
      "`marketDateAt` reads the market formatter's parts exactly once and " +
      "computes no UTC offset — it is not `marketWallClockAt(instant).date`, " +
      "which is three `formatToParts` calls for one answer — and the " +
      "assembly it shares with `marketWallClockAt` has one home.",
    check() {
      const text = withoutTrailingComments(
        readAnchored(resolve(REPO_ROOT, MARKET_TIME_MODULE)),
      );

      /**
       * One function's body, braces balanced.
       *
       * The parameter list is **paren-matched first**, so a destructured
       * parameter's `{` cannot be mistaken for the body's opening brace —
       * `CLAUDE.md`'s own recorded brace-matcher defect, from Task 4.2.1.
       */
      const bodyOf = (name) => {
        const signature = `export function ${name}(`;
        const start = text.indexOf(signature);

        if (start === -1) {
          throw new InvariantFailure(
            `${MARKET_TIME_MODULE} no longer exports \`${name}\`. This check ` +
              "is about which of two functions reads the formatter, so a " +
              "missing subject is the failure rather than the pass.",
          );
        }

        let index = start + signature.length - 1;
        let parens = 0;

        do {
          const character = text[index];
          if (character === "(") parens += 1;
          else if (character === ")") parens -= 1;
          index += 1;
        } while (parens > 0 && index < text.length);

        const open = text.indexOf("{", index);
        let braces = 0;
        let cursor = open;

        do {
          const character = text[cursor];
          if (character === "{") braces += 1;
          else if (character === "}") braces -= 1;
          cursor += 1;
        } while (braces > 0 && cursor < text.length);

        if (braces !== 0) {
          throw new InvariantFailure(
            `Could not read \`${name}\`'s body out of ` +
              `${MARKET_TIME_MODULE} — the braces do not balance.`,
          );
        }

        return text.slice(open, cursor);
      };

      // **The anchor, and it is the half that rots.** A ban on the offset
      // path is worth nothing if the parts read it is an alternative to has
      // been renamed or removed: the check would then be refusing a spelling
      // nobody would write and certifying nothing.
      if (!text.includes("function wallClockParts(")) {
        throw new InvariantFailure(
          `${MARKET_TIME_MODULE} no longer has a \`wallClockParts\` — the ` +
            "one parts read this check is about. Rename it here too, or " +
            "this check is green against anything.",
        );
      }

      const date = bodyOf("marketDateAt");
      const wall = bodyOf("marketWallClockAt");

      // 1. The offset, inside `marketDateAt`'s own body. Every way of
      //    recovering the discarded computation names one of these.
      const OFFSET_PATH = [
        "marketWallClockAt",
        "marketOffsetAt",
        "marketOffsetFromParts",
        "getOffsetFormatter",
        "offsetFormatter",
      ];
      const routed = OFFSET_PATH.filter((token) => date.includes(token));

      if (routed.length > 0) {
        throw new InvariantFailure(
          `\`marketDateAt\` routes through the offset path — ` +
            `${routed.map((token) => `\`${token}\``).join(", ")}. A market ` +
            "date does not depend on the UTC offset in effect, and " +
            "computing one costs two extra `Intl.formatToParts` calls per " +
            "answer that are then thrown away: 1,554 calls for 518 " +
            "conversions, 3.37 ms against 1.29 ms over 518 instants, 93% of " +
            "the overview join and 518 calls a tick in the browser's table.",
        );
      }

      // 2. One parts read, counted. A body that reads them twice names
      //    nothing above, and is the same defect arrived at by hand.
      const reads = date.split("wallClockParts(").length - 1;

      if (reads !== 1) {
        throw new InvariantFailure(
          `\`marketDateAt\` calls \`wallClockParts\` ${String(reads)} times. ` +
            "One answer is one parts read; the whole finding was a function " +
            "that read them three times and used one.",
        );
      }

      // 3. One home for the assembly. The other way to lose the repair is a
      //    second copy of the parts-to-date arithmetic — at which point the
      //    two spellings of a market date can drift a whole day apart, which
      //    is this module's own opening warning.
      for (const [name, body] of [
        ["marketDateAt", date],
        ["marketWallClockAt", wall],
      ]) {
        if (!body.includes("marketDateFromParts(")) {
          throw new InvariantFailure(
            `\`${name}\` assembles the market date itself rather than ` +
              "through `marketDateFromParts`. Two copies of that arithmetic " +
              "is two spellings of one fact, and the failure mode is a date " +
              "wrong by a whole day in one of them.",
          );
        }
      }
    },
  },
  {
    id: "the-footer-age-is-the-intervals-end",
    claim:
      "The age `Market breadth` and `Movers` state beside their denominator " +
      "is built in ONE place, `measured-set.ts`, and the instant it draws is " +
      "the observation interval's END — `observedAt` plus " +
      "`OBSERVATION_INTERVAL_MS`, never a bar's own `startsAt` raw.",
    check() {
      // **Task 4.7.4, and both halves are somebody's measured defect.**
      //
      // ## Half one — the interval, which is Task 3.3.4 one surface over
      //
      // `WireMarketOverview.observedAt` is a bar's own `startsAt`, and §7.3
      // measured with a control that `t` marks the **start** of the minute a
      // bar describes: one stamped `14:01:00Z` arrives at `14:02:00.5Z`. So a
      // surface that draws it raw under-states how far the data reaches by
      // exactly one minute, in the direction that makes a healthy feed look
      // behind. The same omission in `feed-liveness.ts` made `live`
      // structurally unreachable during a session and shipped silently;
      // `OBSERVATION_INTERVAL_MS` exists because of it, is read from
      // `packages/shared` rather than spelled, and is a clause the
      // re-implementer **cannot avoid writing** — there is no other way to
      // get from the field on the wire to the instant on the screen.
      //
      // ## Half two — one producer, and the obvious check does not find it
      //
      // **Proved before it was repaired, with the 2026-09-26 procedure.** The
      // first draft of this check was *the builder reads `observedAt`*, and a
      // planted second producer in `market-breadth.ts` — folding the newest
      // instant off `overview.figures` and formatting it raw, which is the
      // shape Task 4.8.12 already found once on the source note — **passed
      // it**, because a defect that never touches the builder cannot be
      // caught by a grep of the builder. So the corpus is walked for the
      // sentence instead, and the two readers and their two components are
      // forbidden the **formatter**: nothing can draw an instant without
      // calling one, whatever it decides to call the variable.
      const builder = resolve(
        REPO_ROOT,
        "apps/frontend/src/market/measured-set.ts",
      );

      const SENTENCE = "has reached us";
      const text = withoutComments(readAnchored(builder));

      // The anchor first — a grep that matches nothing reads exactly like a
      // pass, and this one guards a sentence that could be reworded.
      if (!text.includes(SENTENCE)) {
        throw new InvariantFailure(
          "apps/frontend/src/market/measured-set.ts no longer builds the " +
            `age clause (\`${SENTENCE}\`). If the words changed, repoint ` +
            "this check in the same change: everything below it is a " +
            "comparison against this sentence, and a check whose anchor has " +
            "moved certifies nothing.",
        );
      }

      // **The ADDITION, never the name** — and the difference is a break
      // that did not go red. `OBSERVATION_INTERVAL_MS` appears on this
      // module's import line, so a first draft keyed on the identifier was
      // satisfied by the import alone and stayed green against a clause that
      // had dropped the arithmetic entirely. `CLAUDE.md`'s rule, met the hard
      // way: prefer a clause the re-implementer cannot avoid writing — the
      // division, not the type name. Both operand orders, because `a + b` and
      // `b + a` are the same correction.
      const ADDS_THE_INTERVAL =
        /(?:\+\s*OBSERVATION_INTERVAL_MS\b|\bOBSERVATION_INTERVAL_MS\s*\+)/u;

      if (!ADDS_THE_INTERVAL.test(text)) {
        throw new InvariantFailure(
          "The footer's age is built without adding " +
            "`OBSERVATION_INTERVAL_MS`, so " +
            "it draws a bar's `startsAt` — the **start** of the minute the " +
            "bar describes — as the instant the data reaches. Measured with " +
            "a control (`LIVE-DATA.md` §7.3): a bar stamped `14:01:00Z` " +
            "arrives at `14:02:00.5Z`, so the reach is 14:02 and the raw " +
            "read under-states it by a minute in the direction that makes a " +
            "healthy feed look behind. Task 3.3.4 made exactly this " +
            "correction in `feed-liveness.ts`, where the omission made " +
            "`live` unreachable during a session.",
        );
      }

      const elsewhere = shippedSourceFiles().filter(
        ({ path, text: body }) => path !== builder && body.includes(SENTENCE),
      );

      if (elsewhere.length > 0) {
        throw new InvariantFailure(
          `A second producer of the age clause:\n      ${elsewhere
            .map(({ path }) => relative(REPO_ROOT, path))
            .join("\n      ")}` +
            "\n    Two regions 200–300 px apart state this about one " +
            "aggregate, and a second copy is the one that drifts — by a " +
            "minute, if it skips the interval, or by a whole feed, if it " +
            "folds its own instant off the figures it can see. One builder, " +
            "two readings: `measured-set.ts`.",
        );
      }

      // And the formatter is the half a reworded sentence cannot escape.
      const SILENT = [
        "apps/frontend/src/market/market-breadth.ts",
        "apps/frontend/src/market/movers.ts",
        "apps/frontend/src/components/BreadthLedger/BreadthLedger.tsx",
        "apps/frontend/src/components/Movers/Movers.tsx",
      ];

      for (const path of SILENT) {
        const body = withoutComments(readAnchored(resolve(REPO_ROOT, path)));

        if (/\bformatBarInstant\b/u.test(body)) {
          throw new InvariantFailure(
            `${path} formats an instant of its own. Neither region may: the ` +
              "one age both of them state is `measured-set.ts`', and a " +
              "second instant drawn here is a second answer to *how old is " +
              "this* — which this screen already has one of, at the foot, " +
              "in `OverviewSourceNote`. Nothing can draw an instant without " +
              "calling a formatter, which is why this clause is the one a " +
              "re-implementer cannot route around.",
          );
        }
      }
    },
  },
  {
    id: "a-compose-never-carries-an-override",
    claim:
      "No CSS Module rule that `composes:` another class also declares a " +
      "property that class declares — because the declaration written under " +
      "the compose is the one that loses.",
    check() {
      // **Added 2026-10-11 by Task 4.7.8, after the second of these shipped.**
      //
      // `composes` concatenates class *names*. It does not inline the composed
      // rule and it does not cascade, so at equal specificity — two single
      // class selectors — the winner is decided by **stylesheet order in the
      // bundle**, which is the import graph and is nobody's intent.
      //
      // Both cases this repository has had were the same shape and both were
      // invisible to every other check:
      //
      //   * `MarketProxyStrip`, found 2026-09-26: `composes: microLabel` then
      //     `text-transform: none`, and `2026-09-11 · CLOSING PRICES` shipped
      //     uppercase at the top of the landing page.
      //   * `AppHeader.descriptor`, found by the same sweep and repaired here:
      //     `composes: microLabel` then `font-size: 9px; line-height: 1`,
      //     rendering at 11px/16px for the life of the 2026 refresh — and it
      //     inflated the 201 px that decided what wraps at 390.
      //
      // **Nothing else can see it.** A CSS Module class name typo is silent;
      // a losing declaration is worse, because the rule is *there* and reads
      // correctly. jsdom applies no stylesheet, no test in this product
      // asserts a font size, and a screenshot of the existing states shows
      // only the states that exist — the strip's version needed a rule that
      // had only ever held digits to be handed a **word**.
      //
      // The cure is `CLAUDE.md`'s: spell the properties rather than compose
      // them where a value must differ, which is what
      // `SecurityIdentity.qualifier` has always done.
      //
      // **Where an overlap is allowed, and it is one case.** Composing a
      // class declared EARLIER IN THE SAME FILE is fine: both rules are in
      // one stylesheet, the composing one lands after, and the order is
      // readable by whoever is editing it — `MarketProxyStrip.sentence`
      // composes `.qualifier` thirty lines above it and its `font-size` does
      // win. Composing from another file is never fine, because the order is
      // the import graph. Composing a class declared LATER in the same file
      // is the defect arriving by a reorder.
      //
      // **What this does NOT prove.** It compares property names exactly, so
      // a longhand under a composed shorthand (`font-size` under `font`) is
      // not seen; and it says nothing about which rule *would* win in the
      // cross-file case, because the honest answer is that the author cannot
      // know and should not have to. Any overlap there is the defect.

      const modules = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/frontend/src"),
      ).filter(({ path }) => path.endsWith(".module.css"));

      // The anchor, and it is two: a corpus with no modules, or a corpus with
      // no `composes` in it, would pass this vacuously for ever.
      if (modules.length === 0) {
        throw new InvariantFailure(
          "No `.module.css` files under apps/frontend/src — have they moved?",
        );
      }

      const composing = modules.filter(({ text }) => text.includes("composes"));

      if (composing.length === 0) {
        throw new InvariantFailure(
          "No CSS Module in apps/frontend/src uses `composes:` at all. " +
            "Either the idiom has gone — in which case delete this check in " +
            "the same change — or this check can no longer see it.",
        );
      }

      const byPath = new Map(
        modules.map(({ path, text }) => [
          path,
          // Comments first, and it is the whole reason a first draft of this
          // was green on the defect it was written for: a rule preceded by a
          // block comment has the comment inside the selector the brace
          // matcher hands back, so `.microLabel` never matched and every
          // composed class resolved to the empty set.
          text.replace(/\/\*[\s\S]*?\*\//gu, ""),
        ]),
      );

      /** Every `selector { body }` pair in one stylesheet. */
      const rulesIn = (text) =>
        [...text.matchAll(/([^{}]+)\{([^{}]*)\}/gu)].map((match) => ({
          // `@media (…) { .a { … } }` leaves the at-rule's own opening on the
          // front of the inner selector; the last line is the selector.
          selector: (match[1].trim().split("\n").at(-1) ?? "").trim(),
          body: match[2] ?? "",
        }));

      /** The property names a rule body declares, `composes` excluded. */
      const propertiesIn = (body) => {
        const names = new Set();

        for (const declaration of body.split(";")) {
          const colon = declaration.indexOf(":");
          if (colon < 0) continue;

          const name = declaration.slice(0, colon).trim().toLowerCase();
          if (name === "" || name === "composes" || name.startsWith("--")) {
            continue;
          }
          if (/[^a-z-]/u.test(name)) continue;

          names.add(name);
        }

        return names;
      };

      /** The `composes:` targets of one rule body, resolved to a file. */
      const composedBy = (body, path) =>
        [...body.matchAll(/composes\s*:\s*([^;]+)/gu)].flatMap((match) => {
          const specification = (match[1] ?? "").trim();
          const external = /^(.+?)\s+from\s+["'](.+?)["']$/u.exec(
            specification,
          );

          const names = (external?.[1] ?? specification).trim().split(/\s+/u);
          const file =
            external === null
              ? path
              : resolve(dirname(path), external[2] ?? "");

          return names
            .filter((name) => name !== "" && name !== "global")
            .map((name) => ({ name, file }));
        });

      /** Every property a class declares, following its own composes. */
      const declaredBy = (file, name, seen = new Set()) => {
        const key = `${file}|${name}`;
        if (seen.has(key)) return new Set();
        seen.add(key);

        const text = byPath.get(file);
        if (text === undefined) return new Set();

        const names = new Set();

        for (const rule of rulesIn(text)) {
          if (rule.selector !== `.${name}`) continue;

          for (const property of propertiesIn(rule.body)) names.add(property);
          for (const target of composedBy(rule.body, file)) {
            for (const property of declaredBy(target.file, target.name, seen)) {
              names.add(property);
            }
          }
        }

        return names;
      };

      const overrides = [];

      for (const { path } of modules) {
        const text = byPath.get(path) ?? "";

        const rules = rulesIn(text);

        for (const [index, rule] of rules.entries()) {
          const targets = composedBy(rule.body, path);
          if (targets.length === 0) continue;

          const inherited = new Set();
          for (const target of targets) {
            if (target.file !== path) {
              // Another stylesheet: the order is the import graph, so every
              // property it declares is one this rule cannot override.
              for (const property of declaredBy(target.file, target.name)) {
                inherited.add(property);
              }
              continue;
            }

            // Same file: only the occurrences BELOW this rule can win, and
            // the test is per occurrence rather than per class — a class
            // declared above and amended in a media query below (which
            // `MarketProxyStrip.qualifier` is) must be read as both.
            for (const [other, candidate] of rules.entries()) {
              if (other <= index) continue;
              if (candidate.selector !== `.${target.name}`) continue;

              for (const property of propertiesIn(candidate.body)) {
                inherited.add(property);
              }
            }
          }

          const clashes = [...propertiesIn(rule.body)].filter((property) =>
            inherited.has(property),
          );

          if (clashes.length > 0) {
            overrides.push(
              `${relative(REPO_ROOT, path)}  ${rule.selector} ` +
                `composes ${targets.map((t) => t.name).join(" ")} ` +
                `and re-declares ${clashes.join(", ")}`,
            );
          }
        }
      }

      if (overrides.length > 0) {
        throw new InvariantFailure(
          `A declaration written under a \`composes\` loses to the composed ` +
            `stylesheet's own:\n      ${overrides.join("\n      ")}\n    ` +
            "`composes` concatenates class names rather than cascading, so " +
            "the winner is bundle order and not the rule you wrote it in. " +
            "Spell the properties instead of composing them where a value " +
            "must differ — `SecurityIdentity.qualifier` is the idiom. Two " +
            "of these have shipped: the proxy strip's uppercase heading and " +
            "`AppHeader`'s descriptor at 11px against a declared 9px.",
        );
      }
    },
  },
  {
    id: "one-home-for-the-multiple-glyph",
    claim:
      "The `×` that makes a figure a MULTIPLE is written in exactly one " +
      "shipped file — `apps/frontend/src/market/volume-ratio.ts` — so there " +
      "is one answer to how this product draws one.",
    check() {
      // **No other figure in this product ends in `×`** (Task 5.5.4), and
      // that is the whole of the glyph's value: it is the channel that says
      // *this is a ratio and not a percentage*, on a screen where a tinted
      // `+0.42%` sits twenty pixels above it. A second speller is where the
      // superscript, the smaller suffix, the lowercase `x` and the `+4.1×`
      // get written — none of which any test, screenshot or axe run can see,
      // because each surface is correct about itself.
      //
      // ## The naive draft passed WRONGLY on the plant, and here is the
      // ## transcript
      //
      // The obvious check is *`formatMultiple` is declared exactly once, in
      // the home*. Run against `apps/frontend/src/market/composite-score.ts`
      // — the file Story 5.6 plausibly writes, with
      // `` `${ratio.toFixed(1)}× normal` `` in it and no import at all — it
      // reported, on 2026-10-20:
      //
      //     66 invariants hold.
      //
      // It is about an **identifier**, and the defect is an author who never
      // reaches for the identifier: Task 4.9.10's lesson, arriving for the
      // fourth time in this epic. The shipped clause is the **glyph**, which
      // a re-implementer cannot avoid writing — `4.1x` is the other defect
      // and is not this one.
      //
      // ## Read through `withoutComments`, and the corpus is the trees
      //
      // Four shipped files discuss this figure in prose and two unrelated
      // ones use `×` as a dimension (`36×36`, `212× under-estimate`), all in
      // comments — a check a comment can trip is a check nobody can keep
      // green. The corpus is `shippedSourceFiles()` rather than a file list,
      // for `one-home-for-imperative-navigation`'s reason: **a new region is
      // a new file by this repository's convention**, so the plant above sits
      // in it by existing.
      const HOME = "apps/frontend/src/market/volume-ratio.ts";

      const spellers = shippedSourceFiles()
        .filter(({ text }) => text.includes("×"))
        .map(({ path }) => relative(REPO_ROOT, path));

      // **No match is a failure.** A grep whose anchor has moved returns
      // nothing and reads exactly like a pass — and this one's subject is
      // three template literals in one function.
      if (!spellers.includes(HOME)) {
        throw new InvariantFailure(
          `${HOME} no longer draws the multiple's ×, and it is this ` +
            "check's anchor. Either the figure moved — in which case move " +
            "this anchor with it — or it stopped being drawn at all.\n      " +
            `Found: ${spellers.join(", ") || "nothing at all"}`,
        );
      }

      if (spellers.length !== 1) {
        throw new InvariantFailure(
          `${String(spellers.length)} shipped files draw a ×, expected ` +
            "exactly 1:\n      " +
            spellers.join("\n      ") +
            "\n    A second home for the glyph is a second answer to *how " +
            "does this product draw a multiple* — and the five channels that " +
            "tell one from a percentage are decided together: the glyph " +
            "glued to the digits at the same size and weight, no sign ever, " +
            "one decimal always, the comparand as a word beside it, and " +
            "untinted ink. Call `formatMultiple` rather than spelling one.",
        );
      }
    },
  },
  {
    id: "one-home-for-the-observation-window",
    claim:
      "The observation window has one producer home — " +
      "`BREADTH_WINDOW_MINUTES` in `apps/backend/src/market-breadth.ts`, " +
      "applied to each bar's own `startsAt` — and the browser READS it off " +
      "the frame as `windowMinutes` rather than spelling a window of its own. " +
      "Beside it, and ONLY beside it, exactly one measurement SPAN between " +
      "two named endpoints of one security, in " +
      "`apps/backend/src/five-minute-return.ts`, naming a constant of its own.",
    check() {
      // **What `current` means, held mechanically — ADR 0040, Task 4.9.10.**
      //
      // An aggregate over the live map counts only securities whose newest
      // observation falls inside a window measured in minutes, 5 today,
      // derived from Task 4.1.6's by-hour coverage curve. The constant is
      // spelled once and travels to the browser as `windowMinutes`, so the
      // screen states the window the count was taken with rather than a
      // second spelling of it — a rollback can put a gateway and a bundle two
      // values apart.
      //
      // ## The draft of this check passed on the defect, and the transcript
      // ## is in Task 4.9.10
      //
      // The obvious implementation is two clauses: the constant is assigned
      // exactly once, and every `measuredWindow(` call site names
      // `windowMinutes`. Both are true and neither is the claim. Run against
      // `apps/backend/src/market-unusual.ts` — the file Epic 5 writes, an
      // aggregate over the same entries with `const RECENT_MINUTES = 5` and
      // `asOf.getTime() - RECENT_MINUTES * 60_000` — it reported `55
      // invariants hold.` and exit 0 with the second window on disk. Nothing
      // in that draft is about a window; it is about an identifier.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Not the constant's name and not the word *window*: it is the
      // **cutoff**. Whatever they build, a window over observations is a
      // minute-scaled quantity subtracted from an instant, because the thing
      // being compared is a bar's own `startsAt` in milliseconds. So the
      // corpus is walked for that subtraction and exactly one is allowed.
      //
      // The corpus is `shippedSourceFiles()` rather than the files that
      // compute an aggregate today, for `one-home-for-imperative-navigation`'s
      // reason: **a new region is a new file by this repository's
      // convention**, so a file list is a corpus that cannot see the next
      // region. The plant above sits in it by existing.
      //
      // ## THREE things this cannot see, written down rather than implied
      // ## (the third found by Task 5.2.2, by walking into it)
      //
      // A cutoff spelled as an **addition** to the bar's instant rather than
      // a subtraction from `asOf` — `startsAt + window < asOf` — is the same
      // window the other way round and is outside the pattern. And a window
      // hard-coded in milliseconds with no minute factor
      // (`asOf.getTime() - 300_000`) is invisible to it. The shipped pass is
      // written as a minute-scaled subtraction and a copier copies; neither
      // residue is cheap to pattern-match without tripping on every instant
      // this product adds to another.
      //
      // **And a cutoff whose instant is already in a local.** `const at =
      // bar.startsAt.getTime()` on one line and `at - MINUTES *
      // MS_PER_MINUTE` on the next is the same window, is the natural way to
      // write a loop that reads the instant twice, and matches nothing here —
      // Task 5.2.2's first draft was exactly that and the run reported **0**
      // span cutoffs with the subtraction on disk. The shipped module
      // re-reads `.getTime()` at the subtraction on purpose, with a comment
      // saying so; there is no cheap pattern for the residue, because
      // `x - y * MS_PER_MINUTE` over any identifier matches far more than a
      // window.
      //
      // ## The third conjunct — a SPAN is not a cutoff, and this check could
      // ## not tell them apart (Task 5.2.2)
      //
      // ADR 0040's five minutes is an **eligibility cutoff over a
      // population**: *is this security's newest observation still about
      // now*. It filters, it has a denominator, and its whole point is that
      // one window qualifies the numerator and the denominator in one pass.
      //
      // Story 5.2's five minutes is a **measurement span between two named
      // endpoints of one security**. It takes no population, it filters
      // nothing, and it **refuses** rather than excluding — AC 3: a pair that
      // is not exactly the span apart produces no figure at all, because
      // `ERIE` at 2.1% minute coverage would otherwise draw "the 5-minute
      // return" between bars 47 minutes apart. Different subject, different
      // arity, different failure mode, and the same expression on disk.
      //
      // So the corpus is partitioned **by file** and each half is held to one
      // occurrence: the eligibility cutoff in `market-breadth.ts` naming
      // `BREADTH_WINDOW_MINUTES`, the span cutoff in `five-minute-return.ts`
      // naming a constant that is **not** that one. A third file with a
      // cutoff of either kind — Story 5.3's percentile lookback is the
      // plausible next one — lands in the eligibility half and fails there,
      // which is the original claim unchanged. A **second** cutoff inside
      // either home fails its own clause.
      //
      // The alternative was an exemption list keyed on the constant's name,
      // which is the shape Task 4.9.10 already proved passes on the defect:
      // nothing about an identifier is about a window.
      const HOME = "apps/backend/src/market-breadth.ts";

      /**
       * The one home for a **span** — the quantity between two endpoints of
       * one security's own series, which is not a freshness window over a
       * population and does not filter one.
       */
      const SPAN_HOME = "apps/backend/src/five-minute-return.ts";

      /**
       * **The fourth conjunct: a SESSION-scaled lookback, which the three
       * above cannot see at all** (Task 5.3.5).
       *
       * Story 5.2's close told Story 5.3 that this check _would refuse_ its
       * 60-trading-session lookback. **It did not, and that is worse than
       * refusing it**: `CUTOFF` matches a minute-scaled subtraction from an
       * instant's milliseconds, and a lookback resolved through the market
       * calendar has no `getTime()` and no minute factor anywhere, so it
       * matches neither half and the run prints its usual counts with a second
       * window on disk. **Proved rather than argued, 2026-10-14**: a planted
       * `volume-baseline.ts` with its own `VOLUME_LOOKBACK_SESSIONS = 40` —
       * the file Story 5.5 will plausibly write — passed with
       * `59 invariants hold.`
       *
       * **Keyed on the quantity rather than the name.** What makes a lookback
       * a *policy* is that its count is **fixed** — a module constant or a
       * literal — rather than handed in. The three other callers of
       * `lastMarketSessions` pass `wanted + 1`, `count` and `wanted`: a
       * backfill gap and a window the reader chose, neither of which is a
       * second definition of *how far back we look*. A re-implementer cannot
       * avoid writing a fixed count, whatever they name it.
       */
      const SESSION_LOOKBACK =
        /lastMarketSessions\(\s*(?:[A-Z][A-Z0-9_]*|\d+)\s*,/gu;

      const SESSION_HOME = "apps/backend/src/return-baseline.ts";

      const lookbacks = shippedSourceFiles()
        .filter(({ text }) => SESSION_LOOKBACK.test(withoutComments(text)))
        .map(({ path }) => relative(REPO_ROOT, path));
      SESSION_LOOKBACK.lastIndex = 0;

      if (!lookbacks.includes(SESSION_HOME)) {
        throw new InvariantFailure(
          `${SESSION_HOME} no longer fixes a session lookback, and it is this ` +
            "conjunct's anchor. Either the baseline's 60 sessions moved — in " +
            "which case move this anchor with them — or the lookback is now " +
            "handed in, which makes it a caller's policy and this clause " +
            "cannot see it.\n      " +
            `Found: ${lookbacks.join(", ") || "nothing at all"}`,
        );
      }

      if (lookbacks.length !== 1) {
        throw new InvariantFailure(
          `${String(lookbacks.length)} shipped files fix a session-scaled ` +
            "lookback, expected exactly 1:\n      " +
            lookbacks.join("\n      ") +
            "\n      A second fixed lookback is a second answer to *how far " +
            "back does this product look*, in sessions rather than in " +
            "minutes — which the three conjuncts above are blind to, because " +
            "a calendar walk has no `getTime()` and no minute factor. If the " +
            "new quantity genuinely is not the baseline's, it owns its own " +
            "constant, its own argument and its own conjunct here; if it is " +
            "the same 60 sessions, read `BASELINE_LOOKBACK_SESSIONS` rather " +
            "than spelling a number beside it.",
        );
      }

      /**
       * A **cutoff**: a minute-scaled quantity subtracted from an instant's
       * milliseconds.
       *
       * `[^;\n]` keeps the match inside one statement and one line, so a
       * subtraction and an unrelated multiplication two lines down are not
       * read as one expression.
       */
      const CUTOFF =
        /getTime\(\)\s*-\s*[^;\n]*?\*\s*(?:MS_PER_MINUTE|MINUTE_MS|ONE_MINUTE_MS|60_000|60\s*\*\s*1000|60000)/gu;

      /**
       * An hour- or day-scaled lookback is a different quantity and there are
       * four of them in the tree — the stream's week of sessions, the
       * freshness route's lookback, a session's 6.5 hours. Each is a span
       * over sessions rather than a freshness window over observations.
       */
      const COARSER = /\b24\s*\*|60\s*\*\s*60/u;

      const cutoffs = [];

      for (const { path, text } of shippedSourceFiles()) {
        for (const match of text.matchAll(CUTOFF)) {
          if (COARSER.test(match[0])) continue;

          cutoffs.push({
            path: relative(REPO_ROOT, path),
            expression: match[0].replaceAll(/\s+/gu, " ").trim(),
          });
        }
      }

      // Partitioned by file, for the reason in the third-conjunct note
      // above: the two quantities are the same expression and only their home
      // tells them apart.
      const spans = cutoffs.filter(({ path }) => path === SPAN_HOME);
      const eligibility = cutoffs.filter(({ path }) => path !== SPAN_HOME);

      // **No match is a failure.** A grep whose anchor has moved returns
      // nothing and reads exactly like a pass, and this one's subject is a
      // single expression in a single function.
      if (eligibility.length !== 1) {
        throw new InvariantFailure(
          `The tree holds ${String(eligibility.length)} observation-window ` +
            "cutoffs, expected exactly 1:\n      " +
            (eligibility.length === 0
              ? "(none)"
              : eligibility
                  .map(({ path, expression }) => `${path} — ${expression}`)
                  .join("\n      ")) +
            "\n    A SECOND observation window is a second definition of " +
            "`current` on one screen. ADR 0040: one window filters the " +
            "numerator and the denominator in a single pass whose output is " +
            "shared, and it travels on the frame as `windowMinutes` so the " +
            "sentence beside a count is always the window that count was " +
            "taken with. Two windows is two denominators — both well-formed, " +
            "both individually correct, disagreeing twenty-four pixels " +
            "apart. Consume `eligibleMoves` rather than re-deriving " +
            "freshness; if the new aggregate's honest window genuinely is " +
            "not breadth's, that is ADR 0040's reversal trigger and the " +
            "frame grain goes with it. If it is not a freshness window at " +
            "all but a SPAN between two endpoints of one security, it " +
            "belongs beside `fiveMinuteReturn` rather than in a third " +
            "module — one span, one home, and this check's third conjunct " +
            "is what permits it.",
        );
      }

      const [{ path, expression }] = eligibility;

      if (path !== HOME || !/\bBREADTH_WINDOW_MINUTES\b/u.test(expression)) {
        throw new InvariantFailure(
          `The one observation-window cutoff is \`${expression}\` in ` +
            `${path}. It must be in ${HOME} and must name ` +
            "`BREADTH_WINDOW_MINUTES` — the constant is the producer's half " +
            "of a sentence whose other half is drawn in a browser, and a " +
            "cutoff built from a literal is a window the frame cannot state.",
        );
      }

      // ## The span, which is a different quantity and gets exactly one home
      //
      // Held to its own file and its own constant. `BREADTH_WINDOW_MINUTES`
      // is refused here by name: a span that read the eligibility window
      // would tie *how far back a figure is measured* to *how recent an
      // observation has to be to count*, which are measured against different
      // things (Task 4.1.6's coverage curve, against a reader's question) and
      // would move together the day either is re-measured.
      if (spans.length !== 1) {
        throw new InvariantFailure(
          `${SPAN_HOME} holds ${String(spans.length)} measurement-span ` +
            "cutoffs, expected exactly 1:\n      " +
            (spans.length === 0
              ? "(none)"
              : spans
                  .map(({ path: where, expression: how }) =>
                    `${where} — ${how}`.trim(),
                  )
                  .join("\n      ")) +
            "\n    A 5-minute return is measured between two bars whose own " +
            "`startsAt` are exactly the span apart, and that span is spelled " +
            "once. Zero means the one subtraction has moved out of the " +
            "pattern — pre-multiplied into milliseconds is the residue this " +
            "check's own note names, and a span the pattern cannot see is a " +
            "second definition of the figure nobody can grep for. More than " +
            "one means two spans in one module, which is the 47-minute " +
            "figure arriving by arithmetic rather than by a stretch.",
        );
      }

      const [span] = spans;

      if (/\bBREADTH_WINDOW_MINUTES\b/u.test(span.expression)) {
        throw new InvariantFailure(
          `The measurement span is \`${span.expression}\` — it names ` +
            "`BREADTH_WINDOW_MINUTES`, which is the eligibility window over " +
            "a population rather than a span between two endpoints of one " +
            "security. One constant for both ties a reader's question to " +
            "Task 4.1.6's coverage curve: re-measuring the freshness window " +
            "would silently change which pair of bars every return is taken " +
            "between.",
        );
      }

      const named = /-\s*([A-Z][A-Z0-9_]*)\s*\*/u.exec(span.expression)?.[1];

      if (named === undefined) {
        throw new InvariantFailure(
          `The measurement span is \`${span.expression}\` — it is built ` +
            "from a literal rather than from a named constant. The span is " +
            "the denominator the surface draws beside the figure (*observed " +
            "k of 5*) and the value the trailing window's depth and \u03b5 " +
            "were chosen against; a literal is a window the surface cannot " +
            "state and the window cannot agree with.",
        );
      }

      const spanAssignments = shippedSourceFiles()
        .flatMap(({ path: where, text }) =>
          [...text.matchAll(new RegExp(`\\b${named}\\s*=[^=]`, "gu"))].map(() =>
            relative(REPO_ROOT, where),
          ),
        )
        .toSorted();

      if (spanAssignments.length !== 1 || spanAssignments[0] !== SPAN_HOME) {
        throw new InvariantFailure(
          `${named} is assigned in [${spanAssignments.join(", ") || "nowhere"}]` +
            `, expected exactly ${SPAN_HOME}. A second value is a window ` +
            "retaining four minutes while the return asks for five — the " +
            "figure refuses for ever and nothing on screen is wrong.",
        );
      }

      // ## And the constant has one assignment, which is the half the cutoff
      // ## clause cannot hold on its own
      //
      // `asOf.getTime() - BREADTH_WINDOW_MINUTES * MS_PER_MINUTE` is equally
      // satisfied by a second module exporting its own
      // `BREADTH_WINDOW_MINUTES = 15` and shadowing the import.
      const assignments = shippedSourceFiles()
        .flatMap(({ path: where, text }) =>
          [...text.matchAll(/\bBREADTH_WINDOW_MINUTES\s*=[^=]/gu)].map(() =>
            relative(REPO_ROOT, where),
          ),
        )
        .toSorted();

      if (assignments.length !== 1 || assignments[0] !== HOME) {
        throw new InvariantFailure(
          `BREADTH_WINDOW_MINUTES is assigned in ` +
            `[${assignments.join(", ") || "nowhere"}], expected exactly ` +
            `${HOME}. The window is measured (Task 4.1.6) and spelled once; ` +
            "a second value is a gateway and a bundle two windows apart with " +
            "every number on screen well-formed.",
        );
      }

      // ## The browser's half: it READS the window, and spells none
      //
      // Both grammars of the denominator sentence are built in
      // `measured-set.ts` from `qualifier.windowMinutes`. The defect is
      // `measuredWindow(5)` — or a sentence that never calls it at all and
      // writes the minutes into a string, which is the second clause.
      const frontend = shippedSourceFiles().filter(({ path: where }) =>
        relative(REPO_ROOT, where).startsWith("apps/frontend/src/"),
      );

      const calls = frontend.flatMap(({ path: where, text }) =>
        [...text.matchAll(/measuredWindow\(([^)]*)\)/gu)].map((match) => ({
          path: relative(REPO_ROOT, where),
          argument: match[1],
        })),
      );

      // The anchor: a ban on spelling the window is worth nothing over a
      // screen that never states one, and this screen's whole point is that
      // it states its own denominator.
      if (calls.length === 0) {
        throw new InvariantFailure(
          "No `measuredWindow(` call site in `apps/frontend/src/`. The " +
            "region states the window its count was measured over; a check " +
            "that the window is read rather than spelled passes vacuously " +
            "over a screen that says neither.",
        );
      }

      const spelled = calls.filter(
        ({ argument }) => !/\bwindowMinutes\b/u.test(argument),
      );

      if (spelled.length > 0) {
        throw new InvariantFailure(
          "A window stated from something other than the frame:\n      " +
            spelled
              .map(({ path: where, argument }) =>
                `${where} — measuredWindow(${argument})`.trim(),
              )
              .join("\n      ") +
            "\n    The producer's `windowMinutes` is on the frame for " +
            "exactly this sentence. A browser that computes or spells the " +
            "window states a figure the count beside it was not taken with, " +
            "and a rollback is all it takes for the two to differ.",
        );
      }

      const literals = frontend.flatMap(({ path: where, text }) =>
        [
          ...withoutTrailingComments(text).matchAll(/\b\d+\s*minutes?\b/giu),
        ].map((match) => `${relative(REPO_ROOT, where)} — "${match[0]}"`),
      );

      if (literals.length > 0) {
        throw new InvariantFailure(
          "A minute count spelled in the frontend:\n      " +
            literals.join("\n      ") +
            "\n    Every window a browser draws comes from " +
            "`windowMinutes` through `measuredWindow`. If this is a duration " +
            "that is genuinely not the observation window, it still owes a " +
            "home and a name rather than a literal in a sentence — exempt it " +
            "here by naming it, not by widening the pattern.",
        );
      }
    },
  },

  {
    id: "the-opening-bias-is-read-off-the-figure",
    claim:
      "The percentile's opening-bias clause is conditional on the FIGURE'S " +
      "own instants and never on a clock. The one shipped file holding its " +
      "words also holds the session read that decides it, and reads no " +
      "process clock — no `Date.now()`, no zero-argument `new Date()`, and " +
      "neither `computedAt` nor `sentAt`.",
    check() {
      // **Task 5.3.3, AC 8, and the defect it forbids is one this product has
      // already shipped once, one surface over.**
      //
      // The clause says *the open is the fattest-tailed bucket, so this
      // percentile reads high*. It is true of a figure **measured** in the
      // first thirty minutes of a session — which is a property of the two
      // bar instants on the frame, both of which are a bar's own `startsAt`.
      //
      // The cheap implementation asks the **wall clock** whether it is
      // currently between 09:30 and 10:00. It is wrong in two states a reader
      // reaches by doing nothing: a window that ENDED at 09:43 and is read at
      // 11:00 loses the clause exactly when it needs it, and a stale figure
      // from Friday gains it at 09:40 on Monday. It is also wrong under Epic
      // 13's replay in every state, which is invariant 4 — and it is Task
      // 4.8.12's defect in as many words: `computedAt` dated the landing
      // page's four closes by *when the page was opened*, and the repair was
      // to date the observation instead.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Not a filename and not a function name — `CLAUDE.md`'s rule, and
      // Task 4.9.10's transcript of a draft that passed on its own defect.
      // It is the **sentence**: whoever draws this bias has to write its
      // words, and wherever they write them, that file is the one that must
      // not reach for a clock. A later indicator moving the clause carries the
      // check with it.
      //
      // **And the second conjunct is why the first cannot be routed around.**
      // A file could keep its words clean and take a boolean from a hook that
      // reads `Date.now()`. So the decision has to live where the words do:
      // the file must itself read the session the instants fall in, which is
      // the only input that can answer *was this figure measured at the open*
      // without a clock. One home for the words and the condition together.
      const CLAUSE = "fattest-tailed";
      const SESSION_READ = /\bmarketSessionStateAt\s*\(/u;
      const CLOCK =
        /\bDate\.now\s*\(|new\s+Date\s*\(\s*\)|\bcomputedAt\b|\bsentAt\b/u;

      const holders = shippedSourceFiles().filter(({ text }) =>
        text.includes(CLAUSE),
      );

      // **No match is a failure.** A grep whose anchor has moved returns
      // nothing and reads exactly like a pass.
      if (holders.length !== 1) {
        throw new InvariantFailure(
          `${String(holders.length)} shipped files hold the opening-bias ` +
            `clause (\`${CLAUSE}\`), expected exactly 1:\n      ` +
            (holders.length === 0
              ? "(none — the sentence has moved or been reworded, and this " +
                "check is now green on a clause it cannot see)"
              : holders
                  .map(({ path }) => relative(REPO_ROOT, path))
                  .join("\n      ")) +
            "\n    Two homes for one sentence is two conditions to keep in " +
            "step, and ADR 0029's rule is one fact, one home.",
        );
      }

      const [holder] = holders;
      const where = relative(REPO_ROOT, holder.path);

      if (!SESSION_READ.test(holder.text)) {
        throw new InvariantFailure(
          `${where} draws the opening-bias clause without reading the ` +
            "session the figure's instants fall in. The condition has moved " +
            "out of the file that holds the words, so this check can no " +
            "longer see what decides it — and the thing it is written " +
            "against is precisely a boolean arriving from somewhere that " +
            "read a clock.",
        );
      }

      if (CLOCK.test(holder.text)) {
        throw new InvariantFailure(
          `${where} draws the opening-bias clause AND reads a process ` +
            `clock (\`${String(CLOCK.exec(holder.text)?.[0])}\`). The clause ` +
            "is true of a figure MEASURED at the open, which is a property " +
            "of the two bar instants on the frame — so a window that ended " +
            "at 09:43 and is read at 11:00 keeps it, a stale Friday figure " +
            "read on Monday morning does not gain it, and the indicator stays " +
            "correct under a replay. `computedAt` and `sentAt` are readings " +
            "of the server's own clock and are the same mistake arriving " +
            "over the wire.",
        );
      }
    },
  },
  {
    id: "one-home-for-the-ordinal-suffix",
    claim:
      "`st` / `nd` / `rd` / `th` after a number is written in exactly one " +
      "shipped file — `packages/shared/src/percentile-ranking.ts`, where " +
      "`percentileOrdinal` builds it and `percentileReading` is derived from " +
      "it — so the drawn short form, the spoken long form and the BACKEND's " +
      "own claim cannot drift.",
    check() {
      // **Repointed 2026-11-23 (Task 7.3.1), and one sentence of the note
      // below went FALSE in the same change rather than merely stale.** The
      // home was `apps/frontend/src/market/return-percentile.ts` until
      // Story 7.3 made the backend print an ordinal: a `Finding.claim` reads
      // `−4.20% over 5 min — 94th of 4,620`, which is the same ordinal
      // `Abnormal-move indicators` draws a few centimetres above the
      // checklist. So `percentileOrdinal` and `ordinalSuffix` moved —
      // function by function, into the module that already declares itself
      // the one home of the ordinal's own comparator — and the frontend file
      // re-exports `percentileOrdinal` so its public surface is unchanged.
      //
      // **The sentence that went false is this check's own.** Its last
      // paragraph read: *"a **backend** that formats an ordinal into a
      // string the browser prints whole … is a different defect with a
      // different owner."* That was true while the backend had no surface.
      // It now has one, by decision, and the division of labour is narrower
      // than *the renderer spells it*: a figure crossing the wire as **data**
      // is still raw and still spelled by a reader, and a **claim** is prose
      // by construction, built where the typed reading is — from the one
      // shared speller, which is what this check now holds across three
      // trees instead of one.
      // **Task 5.4.3.** `Unusual activity` draws `99th` on the row and hands
      // a listener `99th percentile` from a visually-hidden sibling, while
      // `Abnormal-move indicators` draws the whole phrase on the security
      // page. That is **one fact with two renderings** (ADR 0029) only for as
      // long as one function builds both: the day a second surface spells its
      // own suffix, the two are two strings that happen to agree, and the
      // disagreement they eventually produce is between a figure a reader
      // SEES and a figure a listener HEARS — which no screenshot, no axe run
      // and no `textContent` assertion over one surface can see, because each
      // is correct about itself.
      //
      // The teens are why this is a function rather than a `% 10`: `11st`,
      // `12nd` and `13rd` are what a `% 10` alone produces, and the rank this
      // product draws most often is in the nineties, where a `% 10` is right.
      // So a second speller is not merely duplication — it is duplication of
      // the one arithmetic in this figure that is easy to get wrong and
      // almost never visibly wrong.
      //
      // ## The draft that passed WRONGLY, and the transcript
      //
      // The obvious draft is **one declaration**: `percentileOrdinal` is
      // declared once and in the home. Run against the plant —
      // `apps/frontend/src/components/Unusual/UnusualTrend.tsx`, the file
      // Story 5.6 writes, a second surface rendering
      // `` `${String(rank)}th percentile` `` and importing nothing — it
      // reported `NAIVE DRAFT GREEN — \`percentileOrdinal\` is declared once,
      // in apps/frontend/src/market/return-percentile.ts.` and exit 0, with
      // the second speller on disk. Nothing in that draft is about a
      // **suffix**; it is about an identifier, and the defect is precisely an
      // author who never reaches for the identifier.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **The suffix itself, beside a number.** A second ordinal needs
      // neither `percentileOrdinal` nor `WireUnusualRow` nor an import — but
      // it cannot be produced without putting `st`, `nd`, `rd` or `th`
      // immediately after an interpolation, or returning one as a bare
      // string. Both forms are matched; `Intl.PluralRules` with an ordinal
      // table is the third and is caught by the second form, because its
      // table's values are exactly these four literals.
      //
      // Measured over the three shipped trees on the day it was written:
      // **five matches, all in the home**, and no false positive anywhere —
      // which is why this can be an exact-home rule rather than an
      // allowlist. Comments are stripped before matching, for
      // `one-home-for-the-coverage-phrase`'s recorded reason: this repository
      // writes more prose than code and a check a docblock can trip is a
      // check nobody can keep green.
      //
      // ## What it cannot see, stated so nobody over-trusts it
      //
      // A suffix assembled from parts (`"t" + "h"`) and a lookup keyed on
      // something other than a literal. ~~and a **backend** that formats an
      // ordinal into a string the browser prints whole … a different defect
      // with a different owner~~ — **struck 2026-11-23 (Task 7.3.1): the
      // backend formats one now, by decision, and this check's corpus
      // already covered `apps/backend/src` the whole time.** The struck text
      // is left standing because it is a prediction that came true in the
      // opposite direction from the one it feared: the second speller it
      // warned about would have been in `apps/backend/src`, and what
      // happened instead is that the one speller moved into
      // `packages/shared` and the backend calls it.
      const HOME = "packages/shared/src/percentile-ranking.ts";

      // The three SHIPPED roots, through `shippedSourceFiles()` rather than a
      // file list, for `one-comparator-for-the-order-of-a-percentile`'s
      // reason: **a new region is a new file by this repository's
      // convention**, so a list is a corpus that cannot see the next region.
      // The plant sat in it by existing.
      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      // Two forms, one pattern. `${…}th` is the template a renderer writes;
      // `"th"` is the branch a suffix function returns. The word boundary is
      // what keeps `${x}that` and `"st"`-inside-a-longer-token out.
      const SUFFIX = String.raw`(?:st|nd|rd|th)`;
      const ORDINAL_SUFFIX = new RegExp(
        String.raw`\$\{[^}\n]*\}${SUFFIX}\b|(["'])${SUFFIX}\1`,
        "u",
      );

      const spellers = shipped.filter((file) => ORDINAL_SUFFIX.test(file.text));

      // The anchor. If the home stops matching, the pattern has rotted and
      // this passes vacuously — which is how check 7's prose version rotted
      // and is the rule every check in this file obeys.
      if (!spellers.some((file) => file.path === HOME)) {
        throw new InvariantFailure(
          `${HOME} no longer spells an ordinal suffix, so this check can no ` +
            "longer see one anywhere. Either `percentileOrdinal` has moved " +
            "— repoint this check — or the pattern has rotted, in which " +
            "case it has been passing vacuously.",
        );
      }

      const others = spellers.filter((file) => file.path !== HOME);

      if (others.length > 0) {
        throw new InvariantFailure(
          `${String(others.length)} shipped file(s) besides ${HOME} spell ` +
            "an ordinal suffix:\n      " +
            others.map((file) => file.path).join("\n      ") +
            "\n    A second speller is a second copy of the teens rule " +
            "(`11st`, `12nd`, `13rd` are what a `% 10` alone produces), and " +
            "it breaks `one fact, two renderings`: the drawn `99th` and the " +
            "spoken `99th percentile` are one string derived short-from-long " +
            "precisely so they cannot drift. Call `percentileOrdinal` or " +
            "`percentileReading`.",
        );
      }
    },
  },
  {
    id: "the-baseline-window-ends-on-a-tape",
    claim:
      "The baseline's window end is derived from a PER-TAPE count and never " +
      "from `bar_coverage`. Every shipped file that builds a baseline window " +
      "takes its frontier from `tapeCoveredEnd()`; the ledger's `covered_end` " +
      "is read in exactly one file, which narrows it through " +
      "`baselineTapeFrontier`; and the count that narrows it filters on " +
      "`BASELINE_FEED`.",
    check() {
      // **Task 5.5.1, and the defect it forbids is one this product SHIPPED
      // and ran in production twice on 2026-10-15.**
      //
      // `bar_coverage` has no `feed` column (dropped at Task 3.7.5),
      // `extendCoverage` moves `covered_end` with `greatest(…)`, and
      // `live-bar-writer.ts` reaches it through `recordSeries` with `iex`
      // bars from the pre-market and after-hours minutes the backfill never
      // asks for. So `max(covered_end)` is the frontier the **IEX socket**
      // reached while every read beneath it filters on `sip`:
      //
      //   - run 38739602430, 2026-10-15T13:04Z (09:04 ET, before the bell):
      //     `return baselines for 2026-10-15 — 60 sessions`, `observed_at`
      //     four hours in the future, 59 sessions of data labelled 60.
      //   - run 38823003136 the same evening: `0 fetches, 0 sessions
      //     fetched, 10 already held` — the fill skipped the session the
      //     live writer had claimed, so `NVDA` holds 318 `iex` and **zero
      //     `sip`** bars for it to this day.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Not a file name and not a method name. Whoever ends a baseline window
      // has to call `baselineWindowEndingAt`, and the only question about
      // that call is **where its argument came from** — so the corpus is
      // every shipped file that makes one, and the clause is that such a file
      // takes the instant from the tape-aware frontier and does not reach for
      // the ledger itself.
      //
      // **Proved green on the defect first, and the first draft was.** A
      // draft asserting that `return-baseline-store.ts` still mentions
      // `tapeCoveredEnd` and `baselineTapeFrontier` reported
      // `64 invariants hold.` against a `compute-baselines.ts` carrying
      // `const ledgerFrontier = await bars.readCoveredEnd("1m")` two lines
      // under the good call — the exact edit the next author makes, because
      // the store no longer exposes a frontier and `market-bars.ts` is right
      // there. Both files were still *mentioning* the right names.
      //
      // The third conjunct is the one with no obvious defect behind it and it
      // is the one that keeps the other two from being decoration: a count
      // that has lost its `feed` predicate is tape-blind again, in a file
      // that still names every token above.
      const LEDGER_READ = /\.readCoveredEnd\s*\(/u;
      const TAPE_FRONTIER = /\.tapeCoveredEnd\s*\(/u;
      const BUILDS_A_WINDOW = /\bbaselineWindowEndingAt\s*\(/u;
      const DEFINES_THE_WINDOW = /export function baselineWindowEndingAt\s*\(/u;
      const NARROWS = /\bbaselineTapeFrontier\s*\(/u;
      const DEFINES_THE_NARROWING =
        /export async function baselineTapeFrontier\s*\(/u;
      // The tape the count counts and the tape the window read filters on are
      // one constant, spelled as the builder call so a re-wrap cannot hide it.
      const COUNTS_THE_TAPE =
        /filterWhere\(\s*"market_bars\.feed"\s*,\s*"="\s*,\s*BASELINE_FEED\s*\)/su;

      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      // **Conjunct 1: every window builder takes a tape-aware frontier.**
      //
      // Two files are exempt and both by their own DEFINITION rather than by
      // name: the module that declares `baselineWindowEndingAt`, and the one
      // that declares `baselineTapeFrontier` — which builds a candidate
      // window precisely in order to walk it, and is the thing the rest of
      // the corpus is required to go through. Keyed on the `export function`
      // so moving either derivation carries its exemption with it and a third
      // file cannot claim one.
      const builders = shipped.filter(
        (file) =>
          BUILDS_A_WINDOW.test(file.text) &&
          !DEFINES_THE_WINDOW.test(file.text) &&
          !DEFINES_THE_NARROWING.test(file.text),
      );

      // No match is a failure: a grep whose anchor has moved returns nothing
      // and reads exactly like a pass.
      if (builders.length === 0) {
        throw new InvariantFailure(
          "No shipped file calls `baselineWindowEndingAt`, so this check can " +
            "no longer see a baseline window being built anywhere. Either " +
            "the derivation was renamed — repoint this check — or it has " +
            "been passing vacuously.",
        );
      }

      for (const file of builders) {
        if (!TAPE_FRONTIER.test(file.text)) {
          throw new InvariantFailure(
            `${file.path} builds a baseline window without taking its ` +
              "frontier from `tapeCoveredEnd()`. The window's end decides " +
              "which session the generation is stamped and labelled for, " +
              "and the only instant that can answer it is one a per-tape " +
              "count produced.",
          );
        }

        if (LEDGER_READ.test(file.text)) {
          throw new InvariantFailure(
            `${file.path} builds a baseline window AND reads ` +
              "`bar_coverage`'s covered end. That ledger is tape-blind — the " +
              "live IEX writer advances it from minutes the backfill never " +
              "asks for — so a window ended on it can hold no `sip` rows in " +
              "its newest session and be stamped and labelled 60 anyway. It " +
              "was, in production, on 2026-10-15.",
          );
        }
      }

      // **Conjunct 2: one ledger reader, and it narrows what it reads.**
      const ledgerReaders = shipped.filter((file) =>
        LEDGER_READ.test(file.text),
      );

      if (ledgerReaders.length !== 1) {
        throw new InvariantFailure(
          `${String(ledgerReaders.length)} shipped files read ` +
            "`bar_coverage`'s covered end, expected exactly 1:\n      " +
            (ledgerReaders.map((file) => file.path).join("\n      ") ||
              "(none — `readCoveredEnd` has been renamed or removed, and " +
                "this check is now green on a ledger read it cannot see)") +
            "\n    The ledger's frontier is a CANDIDATE, not an answer, and " +
            "the one file allowed to hold it is the one that narrows it to a " +
            "session the tape is present in.",
        );
      }

      const [reader] = ledgerReaders;

      if (!NARROWS.test(reader.text)) {
        throw new InvariantFailure(
          `${reader.path} reads \`bar_coverage\`'s covered end and does not ` +
            "narrow it through `baselineTapeFrontier`. The instant it holds " +
            "is the frontier the IEX socket reached, which has differed from " +
            "the consolidated tape's by design since 2026-09-23.",
        );
      }

      // **Conjunct 3: the count that narrows it is per TAPE.**
      const counters = shipped.filter((file) =>
        COUNTS_THE_TAPE.test(file.text),
      );

      if (counters.length !== 1) {
        throw new InvariantFailure(
          `${String(counters.length)} shipped files count ` +
            "`market_bars.feed` against `BASELINE_FEED`, expected exactly " +
            "1.\n    The frontier is only tape-aware for as long as the " +
            "count under it filters on a tape, and on the baseline's own " +
            "constant rather than a literal beside it — a count that lost " +
            "that predicate would be tape-blind again in a file still " +
            "naming every token the two conjuncts above look for.",
        );
      }
    },
  },
  {
    id: "the-nightly-baseline-names-no-session",
    claim:
      "No workflow invokes `pnpm baselines` with an argument. The scheduled " +
      "pass takes its window from `bar_coverage`; `--session` exists for a " +
      "person repairing history by hand and never for a cron.",
    check() {
      // **Added 2026-12-29, reviewing Task 8.7.1, and it exists because the
      // rule was PROSE.** That task added `--session <YYYY-MM-DD>` and wrote
      // into `backfill.yml` a comment saying never to add the flag there — "a
      // claim about a mechanism reads identically whether the mechanism is
      // there or not", which is this repository's most-recorded defect class
      // and was sitting in the same change that created the hazard.
      //
      // ## The defect it forbids, and why a cron is the dangerous caller
      //
      // `--session` replaces the window-end derivation. On a person's machine
      // that is the point: they name a past session and the four refusals make
      // a wrong choice loud. In a **scheduled** job it is the opposite —
      // `bar_coverage`'s per-tape frontier is the ONE answer to *which session
      // has the backfill actually completed*, and a cron carrying a date is a
      // second home for that answer which cannot be right twice: a literal
      // date pins every future run to one session for ever, and a shell
      // expression (`$(date -u +%F)`, `--session "$(date …)"`) reintroduces
      // exactly the 2026-10-15 production defect — a generation stamped for a
      // session that had not closed, because the runner's clock and the fill's
      // own frontier are not the same fact. That defect ran twice in one day
      // and `baseline-frontier.ts` carries both transcripts.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Not the comment, and not `backfill.yml` by name. Whoever schedules
      // this pass has to **invoke the command**, so the corpus is every
      // workflow and the clause is that the invocation carries no flag — which
      // also closes the dodge of adding a second workflow rather than editing
      // the one the comment is in.
      const workflows = readdirSync(
        resolve(REPO_ROOT, ".github/workflows"),
      ).filter((name) => name.endsWith(".yml") || name.endsWith(".yaml"));

      // The invocation and the rest of its line. `pnpm baselines` rather than
      // the script path, because that is what a workflow writes.
      const INVOCATION = /pnpm\s+baselines(?<rest>[^\n]*)/gu;

      let invocations = 0;
      const offenders = [];

      for (const name of workflows) {
        const text = readFileSync(
          resolve(REPO_ROOT, ".github/workflows", name),
          "utf8",
        );

        for (const match of text.matchAll(INVOCATION)) {
          // A comment that merely MENTIONS the command is not an invocation —
          // `backfill.yml`'s own paragraph says "never add `--session` here"
          // and would otherwise be the thing that fails this check.
          const line = text.slice(
            text.lastIndexOf("\n", match.index) + 1,
            match.index,
          );
          if (line.trimStart().startsWith("#")) continue;

          invocations += 1;

          const rest = match.groups?.rest ?? "";
          // Everything up to a pipe or a redirect is the command's own
          // arguments; `| tee /tmp/baselines.txt` is the shipped form and its
          // own flags are `tee`'s, not ours.
          const own = rest.split(/[|>]/u)[0] ?? "";
          if (own.includes("--")) {
            offenders.push(`${name}: pnpm baselines${own.trimEnd()}`);
          }
        }
      }

      // **No match is a failure.** A grep whose anchor has moved returns
      // nothing and reads exactly like a pass — and the thing that moves this
      // one is somebody renaming the command or replacing the invocation with
      // a script, at which point this check is green on a workflow it can no
      // longer see.
      if (invocations === 0) {
        throw new InvariantFailure(
          "No workflow invokes `pnpm baselines`, so this check can no longer " +
            "see the scheduled pass being run anywhere. Either the nightly " +
            "job was removed — in which case the derived tables stop being " +
            "rebuilt and nothing else says so — or the invocation was " +
            "renamed and this check has been passing vacuously.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} scheduled invocation(s) of ` +
            `\`pnpm baselines\` carry an argument:\n      ` +
            offenders.join("\n      ") +
            "\n    The window a SCHEDULED pass computes over comes from " +
            "`bar_coverage`'s per-tape frontier and from nothing else. A " +
            "literal date pins every future run to one session; a date built " +
            "from the runner's clock is the 2026-10-15 defect exactly — a " +
            "generation stamped and labelled for a session that had not " +
            "closed, because a runner's clock and the fill's own frontier " +
            "are different facts. `--session` is for a person repairing " +
            "history by hand, where four refusals make a wrong choice loud.",
        );
      }
    },
  },
  {
    id: "the-volume-baseline-reads-one-tape-by-name",
    claim:
      "The volume baseline's window read spells `feed = 'iex'` in the " +
      "query's OWN `where`, built from `VOLUME_BASELINE_FEED`, which is " +
      "assigned exactly once. Every `market_bars` query in that module that " +
      "selects a volume carries a `feed` predicate, and nothing that " +
      "computes a volume baseline reaches `readBars` or `readSeries`.",
    check() {
      // **Task 5.5.3, and the defect it forbids is the one the two served
      // reads invite.** The volume baseline's numerator is the live IEX
      // socket's own volume, so Gate 1 decision 1 is same-tape or refusal —
      // and `market_bars` holds up to two rows a minute (ADR 0035), so a read
      // that does not restrict the tape produces a distribution holding both
      // in whatever proportion the hour and the planner supplied.
      //
      // Neither `readSeries` nor `readBars` **takes a feed parameter**, so
      // there is nothing to pass: the predicate has to be written where the
      // query is. `readSeries`' `distinct on (observed_at)` is correct only
      // because it is already filtered to one symbol — copied without that
      // predicate it collapses across securities — and `readBars`' own
      // docblock says it answers every row and does not answer the tape
      // question for you. `SERVED_TAPE_RANK` is a **preference** for serving
      // the best history available; this needs a **restriction**.
      //
      // ## Proved GREEN on the defect first, and the transcript is in the task
      //
      // The plant is the shape a re-implementer writes:
      // `.where("market_bars.feed", "in", ["iex", "sip"])` over a mapper that
      // keys a `Map` on the bar's instant with no tie-break, so whichever row
      // the planner returned last wins. It **typechecks and lints clean**, and
      // against the two-tape fixture it reads a bucket median 30,000× too
      // large. A draft of this check asserting that the store module still
      // *names* `VOLUME_BASELINE_FEED` reported `65 invariants hold.` against
      // exactly that tree — because the constant is still named by the row's
      // `feed` column and by the `none` refusal's message, neither of which is
      // a predicate. That draft conjunct was **deleted rather than kept**:
      // unlike Task 5.5.1's pair, there is no second behaviour for it to
      // guard, and a conjunct satisfied by an insert's column value can never
      // fail for the reason it was written.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Not a file name and not a method name: whoever builds this baseline
      // has to get minute volumes out of `market_bars`, and the only question
      // about that query is whether it says which tape. So the corpus is every
      // shipped file, the anchor is the predicate's own shape, and **no match
      // is a failure** — a grep whose subject has moved returns nothing and
      // reads exactly like a pass.
      const CONSTANT_HOME = "apps/backend/src/volume-baseline.ts";

      /** The predicate, in the query's own `where`, built from the constant. */
      const TAPE_PREDICATE =
        /\.where\(\s*"market_bars\.feed"\s*,\s*"="\s*,\s*VOLUME_BASELINE_FEED\s*,?\s*\)/su;

      /** Any `feed` predicate at all, for the second-query clause. */
      const ANY_FEED_PREDICATE = /\.where\(\s*"market_bars\.feed"/u;

      const SELECTS_VOLUME = /"market_bars\.volume"/u;
      const ASSIGNS = /\bVOLUME_BASELINE_FEED\s*=[^=]/gu;

      const COMPUTES = /\bvolumeBaselineOf\s*\(/u;
      const DEFINES = /export function volumeBaselineOf\s*\(/u;
      const SUPPLIES = /\breadWindowVolumes\s*\(/u;
      const SERVED_READS = /\.(?:readBars|readSeries)\s*\(/u;

      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      // **Conjunct 1: the tape is one constant, assigned once.**
      //
      // `asOf.getTime() - BREADTH_WINDOW_MINUTES * MS_PER_MINUTE`'s own
      // lesson, one check over: a predicate naming a constant is equally
      // satisfied by a second module exporting its own
      // `VOLUME_BASELINE_FEED = "sip"` and shadowing the import — at which
      // point the baseline and the row's `feed` column say different things
      // and the stored distribution is attributed to a tape it did not come
      // from, which is invariant 6 failing in a column.
      const assignments = shipped
        .flatMap((file) =>
          [...file.text.matchAll(ASSIGNS)].map(() => file.path),
        )
        .toSorted();

      if (assignments.length !== 1 || assignments[0] !== CONSTANT_HOME) {
        throw new InvariantFailure(
          `\`VOLUME_BASELINE_FEED\` is assigned in ` +
            `[${assignments.join(", ") || "nowhere"}], expected exactly ` +
            `${CONSTANT_HOME}.\n    Zero means the constant has been renamed ` +
            "or inlined, and a tape spelled as a literal in a `where` is one " +
            "the stored row's own `feed` column cannot be derived from. More " +
            "than one is two answers to *which tape is this baseline over*, " +
            "with Gate 1 decision 1's reversal trigger unable to move either.",
        );
      }

      // **Conjunct 2: exactly one shipped query restricts the tape by name.**
      const restrictors = shipped.filter((file) =>
        TAPE_PREDICATE.test(file.text),
      );

      if (restrictors.length !== 1) {
        throw new InvariantFailure(
          `${String(restrictors.length)} shipped files restrict a ` +
            "`market_bars` read to `VOLUME_BASELINE_FEED` in the query's own " +
            "`where`, expected exactly 1:\n      " +
            (restrictors.map((file) => file.path).join("\n      ") ||
              "(none at all)") +
            "\n    **Zero is the defect this check exists for.** `market_bars` " +
            "holds up to two rows a minute (ADR 0035) and neither " +
            "`readSeries` nor `readBars` takes a feed parameter, so a read " +
            "with no tape predicate hands a mapper keyed on the instant two " +
            "rows for one minute and it keeps whichever the planner returned " +
            "last. Against a two-tape fixture that is a bucket median " +
            "30,000× too large, from a query that typechecks, lints and runs. " +
            "More than one is a second volume baseline read, and the two " +
            "would answer the same question over different rows.",
        );
      }

      const [restrictor] = restrictors;

      // **Conjunct 3: in that module, EVERY volume read names a tape.**
      //
      // Conjunct 2 catches the predicate being removed; this catches a second
      // query being added beside it without one. The corpus is one file
      // deliberately: `market-bars.ts`' `readBars` and `readSeries` select a
      // volume and carry no `feed` predicate **by design** — that module is
      // the served-read seam and its docblock says it does not answer the tape
      // question — so the clause is scoped to the module that has taken the
      // restriction on, which is identified by conjunct 2 rather than named.
      const queries = restrictor.text.split(/\.selectFrom\(/u).slice(1);

      const blind = queries.filter(
        (query) =>
          SELECTS_VOLUME.test(query) && !ANY_FEED_PREDICATE.test(query),
      );

      if (queries.length === 0 || blind.length > 0) {
        throw new InvariantFailure(
          `${restrictor.path} holds ${String(queries.length)} ` +
            `\`market_bars\` queries, ${String(blind.length)} of which ` +
            "select a volume with no `feed` predicate in the same query.\n" +
            "    A second volume read in the one module that has taken the " +
            "tape restriction on is the restriction being quietly narrowed to " +
            "one query, and the row it writes says `iex` either way.",
        );
      }

      // **Conjunct 4: nothing that computes a baseline reaches a served read.**
      const consumers = shipped.filter(
        (file) => COMPUTES.test(file.text) && !DEFINES.test(file.text),
      );

      if (consumers.length === 0) {
        throw new InvariantFailure(
          "No shipped file calls `volumeBaselineOf`, so this check can no " +
            "longer see a volume baseline being computed anywhere. Either the " +
            "function was renamed — repoint this check — or it has been " +
            "passing vacuously.",
        );
      }

      for (const file of consumers) {
        if (!SUPPLIES.test(file.text)) {
          throw new InvariantFailure(
            `${file.path} computes a volume baseline without taking its ` +
              "minutes from `readWindowVolumes`. That is the one read that " +
              "restricts the tape; anything else hands the sampler whatever " +
              "rows a query returned, and a distribution mixing a single " +
              "venue's prints with the consolidated tape's is wrong by the " +
              "whole quantity rather than by a margin.",
          );
        }

        if (SERVED_READS.test(file.text)) {
          throw new InvariantFailure(
            `${file.path} computes a volume baseline AND reaches ` +
              "`readBars` or `readSeries`. `readBars` answers **every** row, " +
              "both tapes included, and its own docblock says it does not " +
              "answer the tape question for you; `readSeries` reduces a " +
              "minute under `SERVED_TAPE_RANK`, which is a preference for " +
              "serving the best history rather than a restriction to one " +
              "tape — and its `distinct on (observed_at)` collapses across " +
              "securities the moment it is copied without a symbol " +
              "predicate. Neither takes a feed parameter, so neither can be " +
              "told which tape to answer with.",
          );
        }
      }
    },
  },
  {
    id: "no-imputed-zero-in-a-figure",
    claim:
      "No shipped source file defaults an absent measurement to zero with " +
      "`?? 0`, outside three stated shapes — a cardinality, a tally " +
      "accumulation, and a third party's own JSON read by a diagnostic.",
    check() {
      // **Task 5.6.3, and it closes HALF of `docs/GAPS.md`'s *Nothing checks
      // for `?? 0`, and backend factor purity is held by prose*.** That entry
      // names *"the next story that adds a factor"* as its owner and this is
      // it. Its condition for becoming mechanical was *the first `?? 0` that
      // reaches a reader as a figure*; Story 5.5's close found **three live
      // instances in code that story itself shipped, one of them on a
      // median**, and this task found **three more** by writing the check:
      // `breakpointsOf`'s `sorted[lower] ?? 0`, which would have put a
      // magnitude of zero into a drawn percentile; `heldRowCounts`'
      // `Number(row?.sip ?? 0)`; and `live-series.ts`' coverage edge, which
      // would have dated a chart's coverage from **1970**. All three are
      // repaired in the same change as this check.
      //
      // **The other half of that entry stays open and is named as open**:
      // widening `eslint.config.mjs`' four clock rules from
      // `packages/shared/src/**` to `apps/backend/src` catches `index.ts` and
      // `market-gateway.ts`, which read the clock **legitimately**, so it
      // needs its own argued exemption list. The scorer being in
      // `packages/shared/src` is the part of that entry this story could
      // discharge without one.
      //
      // ## The three exempt shapes, each argued rather than listed
      //
      // Shapes rather than a file list, for
      // `one-comparator-for-the-order-of-a-percentile`'s recorded reason: a
      // new factor is a new file by this repository's convention, so a list is
      // a corpus that cannot see the next one. Measured on the day this
      // landed: **nine** exempt sites and **zero** residue.
      //
      // 1. **A cardinality — `.length ?? 0`.** *No collection* and *an empty
      //    collection* have the same size, so nothing is imputed: the zero is
      //    the true answer rather than a measurement substituted for an absent
      //    one. Three sites — `trailing-window.ts`' `size`, and
      //    `session-percentile-cache.ts`' two.
      // 2. **A tally accumulation — `(… .get(…) ?? 0) + …`.** The count of a
      //    key not yet seen is zero, and the zero is the identity of addition
      //    rather than a figure. One site, `load-universe.ts`' sector tally.
      // 3. **A third party's own JSON, read by a diagnostic — an optional
      //    bracket access with a STRING-LITERAL key.** Five sites, all
      //    `explainWindowRead` reading PostgreSQL's `EXPLAIN` output: the
      //    absent key is the planner's rather than ours, and a diagnostic that
      //    threw on a field a major upgrade renamed would break on the thing it
      //    exists to observe. **A string literal is what keeps this narrow** —
      //    an array index is never one, so `breakpoints[rank] ?? 0`, which is
      //    Story 5.5's own defect class, is **not** exempt.
      //
      // ## The clause a re-implementer cannot avoid, and the plant
      //
      // The operator itself. There is no way to default an absent figure to
      // zero without writing `?? 0`, `|| 0` or a ternary against `undefined` —
      // and the first is the shape four consecutive stories have written into
      // their criteria, so it is the one the next author reaches for.
      //
      // **The draft that passed wrongly, with its transcript.** The obvious
      // draft scopes to `packages/shared/src/**`, where this story's own
      // decision puts the scorer. Run against the file the next story writes —
      // `apps/backend/src/market-composite.ts`, a producer holding
      // `stored?.sampleCount ?? 0` and `clause?.contribution ?? 0` — **this
      // clause was green while the two checks beside it were red on the same
      // plant**, with two imputed figures on disk: *"2 of 69 invariants
      // failed"*, naming the other two. The reason is the measurement: **every
      // factor in this product lives in `apps/backend/src`** —
      // `five-minute-return.ts`, `return-percentile.ts`, `volume-ratio.ts`,
      // `excess-move-factor.ts` — and the scorer's siting in `shared` is the
      // exception rather than the rule. The corpus is all three trees for that
      // reason.
      //
      // **A second draft failed for the WRONG reason, which reads exactly like
      // proof and is worth the line.** The same narrowed scope *with this
      // check's anchor still in place* goes red — but on the anchor, saying
      // *no line matches one of the three exempt shapes*, because all nine
      // exempt sites are in `apps/backend`. A reader seeing red there would
      // record the check as proved and the scope as fine. `CLAUDE.md`'s rule:
      // read **which** assertion failed, not only that one did.
      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      // `?? 0` with the zero on its own — `?? 0.5` and `?? 01` are not this.
      const IMPUTED_ZERO = /\?\?\s*0\b(?!\s*\.\d)/u;

      // Shape 1: the left operand's last member access is `length`.
      const A_CARDINALITY = /\.length\s*\?\?\s*0\b/u;
      // Shape 2: a tally, where the zero is addition's identity.
      const A_TALLY = /\?\?\s*0\s*\)\s*\+/u;
      // Shape 3: an optional bracket access with a string-literal key.
      const A_FOREIGN_FIELD = /\?\.\[\s*(["'])[^"'\n]+\1\s*\]\s*\?\?\s*0\b/u;

      const offenders = [];
      let exempt = 0;

      for (const file of shipped) {
        for (const line of file.text.split("\n")) {
          if (!IMPUTED_ZERO.test(line)) continue;
          if (
            A_CARDINALITY.test(line) ||
            A_TALLY.test(line) ||
            A_FOREIGN_FIELD.test(line)
          ) {
            exempt += 1;
            continue;
          }
          offenders.push(`${file.path}: ${line.trim()}`);
        }
      }

      // **The anchor, for `one-comparator-for-the-order-of-a-percentile`'s
      // reason**: if the exempt shapes stop matching anything the clause
      // passes vacuously and nobody notices, which is how four breaks rotted
      // in silence once.
      if (exempt === 0) {
        throw new InvariantFailure(
          "No line in any shipped file matches one of this check's three " +
            "exempt `?? 0` shapes, and they are its anchor. Either the nine " +
            "sites the exemptions were argued for have gone — delete the " +
            "exemptions and this anchor in the same change — or the patterns " +
            "that recognise them have rotted, in which case this clause has " +
            "been passing vacuously.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} shipped line(s) default an absent ` +
            `measurement to zero (against ${String(exempt)} exempt by a ` +
            "stated shape):\n      " +
            offenders.join("\n      ") +
            "\n    `?? 0` on a figure is ADR 0029's false impression as " +
            'arithmetic: a `null` under a `"number"` reaches the wire as ' +
            "**`0`**, *a plausible price rather than a visibly empty " +
            "string*, and a zero magnitude, a zero volume or a zero close is " +
            "a wrong number with no symptom anywhere on screen. Write the " +
            "branch instead — `const held = stored === undefined ? 0 : " +
            "stored.sampleCount`, which is `excess-move-factor.ts`' shipped " +
            "idiom and says that the `0` is the TRUE figure — or throw, " +
            "which is `volume-baseline.ts`' answer where the absence is " +
            "structurally impossible. If the quantity genuinely is a " +
            "cardinality, a tally or a third party's field, it falls in one " +
            "of the three shapes above and this clause is already silent " +
            "about it; a fourth shape is an argument to add here, not an " +
            "exemption by file.",
        );
      }
    },
  },

  {
    id: "two-mint-sites-for-an-anomaly-score",
    claim:
      "The composite score's brand is minted in exactly two places — " +
      "`scoreAnomaly` and `readAnomalyScore`, both in " +
      "`packages/shared/src/composite-score.ts` — and no other shipped file " +
      "asserts its way into one of its branded types.",
    check() {
      // **Task 5.6.3.** AC 5 asks that *`AnomalyScore` cannot be constructed
      // without its explanation*, and the brand is what makes that a compile
      // error. Its whole strength is that the symbol is not exported — so the
      // failure mode is not a forged clause, which is impossible, but a
      // **second route in**: an `as unknown as AnomalyScore` somewhere else,
      // which is a cast the compiler permits and which checks none of the
      // fields beside it.
      //
      // Two sites rather than one, deliberately. The scorer mints from factor
      // answers; the reader mints from a wire body **after** re-adding the
      // published contributions and re-deriving each one from the published
      // weight — because `JSON.stringify` drops symbol keys, so a score that
      // crossed a socket has no brand and the type cannot be restored without
      // a claim about the **value**. That second check is stronger than the
      // brand it replaces, and the two mint sites are the two ends of it.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // A **type assertion naming one of the branded types**. A new producer
      // cannot put a score into `AnomalyScore` any other way: the brand is not
      // exported, so the only routes are a call to one of the two minters or a
      // cast. The pattern therefore keys on the cast rather than on the symbol,
      // which is invisible outside its module by construction.
      //
      // **The draft that passed wrongly, with its transcript.** The obvious
      // draft counts declarations of `scoreAnomaly` and `readAnomalyScore` and
      // asserts there is one of each in the home — the shape
      // `one-comparator-for-the-order-of-a-percentile`'s clause one takes. Run
      // against the file the next story writes,
      // `apps/backend/src/market-composite.ts`, holding
      // `return { … } as unknown as AnomalyScore;` and importing neither
      // minter, **this clause was green while the two checks beside it were
      // red on the same plant** — *"2 of 69 invariants failed"*, naming the
      // other two — with a third mint site on disk. Nothing in that draft is
      // about minting; it is about two identifiers.
      //
      // **And the first real draft went red on five innocent files**, which is
      // the other way to get this wrong: it scanned the whole corpus for the
      // brand KEY, and `ticker.ts`, `market-time.ts`, `time-range.ts`,
      // `bar-series.ts` and `market-provenance.ts` each declare a brand of
      // their own. The key is this check's **anchor on the home** and nothing
      // else.
      const HOME = "packages/shared/src/composite-score.ts";

      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      const BRANDED = [
        "AnomalyScore",
        "UnscoredAnomaly",
        "FactorClause",
        "AbsentClause",
      ];

      // `as AnomalyScore`, `as unknown as AnomalyScore`, `<AnomalyScore>`-style
      // assertions and a `satisfies` are all one shape: the type's name
      // preceded by an assertion keyword. A generic parameter — `Map<string,
      // AnomalyScore>` — is not, which is why the keyword is required.
      const ASSERTION = new RegExp(
        String.raw`\b(?:as|satisfies)\s+(?:unknown\s+as\s+)?(?:readonly\s+)?(?:${BRANDED.join("|")})\b`,
        "u",
      );

      // And the key itself, which is the mint when the symbol is in scope. It
      // is used **only as the home's anchor** and deliberately not scanned
      // across the corpus: five other modules declare brands of their own —
      // `Ticker`, `MarketDate`, `TimeRange`, `BarSeries`, `SeriesProvenance` —
      // and each writes `[brand]` as a type member of its own symbol, which is
      // none of this check's business. The first draft scanned for it
      // everywhere and went red on all five, which is the check being wrong
      // rather than the tree.
      const WRITES_THE_BRAND = /\[brand\]\s*:/u;

      const home = shipped.find((file) => file.path === HOME);
      if (home === undefined) {
        throw new InvariantFailure(
          `${HOME} is not in the shipped corpus, and it is this check's ` +
            "anchor. The scorer moved; repoint this check in the same change.",
        );
      }

      // The anchor: the home must still mint, or the clause below is vacuous.
      const mints = home.text
        .split("\n")
        .filter((line) => WRITES_THE_BRAND.test(line)).length;

      if (mints === 0) {
        throw new InvariantFailure(
          `${HOME} no longer writes the brand key anywhere, and it is this ` +
            "check's anchor. Either the brand was replaced by a type " +
            "assertion — which is the thing this check forbids, and the home " +
            "is now its own first offender — or the mint moved. Note that a " +
            "`declare const brand: unique symbol` cannot be written as a key " +
            "at all (it has no runtime value), so a module that switched to " +
            "one has switched to casts.",
        );
      }

      const elsewhere = [];
      for (const file of shipped) {
        if (file.path === HOME) continue;
        for (const line of file.text.split("\n")) {
          if (ASSERTION.test(line)) {
            elsewhere.push(`${file.path}: ${line.trim()}`);
          }
        }
      }

      if (elsewhere.length > 0) {
        throw new InvariantFailure(
          `${String(elsewhere.length)} shipped line(s) assert their way into ` +
            `a branded composite-score type outside ${HOME}:\n      ` +
            elsewhere.join("\n      ") +
            "\n    A score reaches that type through `scoreAnomaly` or " +
            "`readAnomalyScore` and through nothing else. Those are the two " +
            "places that have checked the arithmetic — the scorer because it " +
            "performed it, the reader because it re-added the published " +
            "contributions and re-derived each from the published weight — " +
            "and a cast checks none of the fields beside it, so a third mint " +
            "site is a score whose explanation does not add up to it, wearing " +
            "the type that was supposed to make that impossible. AC 5 is a " +
            "compile error about which module minted the value and a TEST " +
            "about the value; this is the half that keeps the first one true.",
        );
      }
    },
  },

  {
    id: "one-comparator-for-the-order-of-a-composite-score",
    claim:
      "The order two composite scores put a list in is decided in exactly " +
      "one place — `compareByScore` in `packages/shared/src/score-ranking.ts` " +
      "— and no other shipped file compares or subtracts one score against " +
      "another.",
    check() {
      // **Task 5.6.3, and a THIRD sibling rather than a widening of either of
      // the first two.** `one-comparator-for-the-order-of-a-percentile` keys
      // on `\.(?:rank|ordinal|percentile)` either side of an operator and
      // `one-comparator-for-the-order-of-a-move` on
      // `(?:percent|change|move)` — so `a.score - b.score` matches **neither**
      // and slips straight past both. ADR 0043's lesson a third quantity over.
      //
      // The rule the one home carries, and the reason a second one is
      // dangerous: **score descending, then ticker ascending**. An integer
      // score makes ties routine — the shipped two-factor scale holds 76
      // values for ~484 scored securities, so by the pigeonhole principle some
      // score is shared on every frame — and a comparator answering `0` for a
      // tie delegates the answer to the array's arrival order, which is the
      // join's and re-orders up to ~16 times a minute. ADR 0041 forbids a
      // ranked surface re-ordering under a reader with nothing having changed.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // Two scores either side of one operator. A second ranking needs neither
      // `compareByScore` nor `.sort(` — `toSorted`, a heap, a `reduce` and a
      // bounded insertion all qualify, and `selectMovers` already shows that a
      // top-N here is an insertion rather than a sort — and every one of them
      // contains that comparison.
      //
      // **Each side must be a member access ending in `score`**, which is a
      // measurement rather than a preference: the bare word appears in
      // `scoreAnomaly`, `scored`, `sessionScores` and `session-percentile`'s
      // stored rows, and a clause over it is red on all of them.
      //
      // **The draft that passed wrongly, with its transcript.** The obvious
      // draft is one declaration of `compareByScore` in the home. Run against
      // `apps/backend/src/market-composite.ts` — the file the next story
      // writes, a second top-N with `candidates.toSorted((a, b) => b.score -
      // a.score)` in it, no `.sort(` and no import from the home — **this
      // clause was green while the two checks beside it were red on the same
      // plant** (*"2 of 69 invariants failed"*, naming the other two), with a
      // second order on disk, one that answers `0` for every tie.
      const HOME = "packages/shared/src/score-ranking.ts";

      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      for (const name of ["compareByScore", "isRankedByScore"]) {
        const declarations = shipped.filter((file) =>
          new RegExp(String.raw`\bfunction\s+${name}\b`, "u").test(file.text),
        );

        if (declarations.length !== 1 || declarations[0].path !== HOME) {
          throw new InvariantFailure(
            `\`${name}\` is declared in ${String(declarations.length)} ` +
              `shipped file(s) and the one home is ${HOME}:\n      ` +
              (declarations.map((file) => file.path).join("\n      ") ||
                "(nowhere)") +
              "\n    A second declaration is a second rule, read as the " +
              "first one at every call site. A re-export is fine.",
          );
        }
      }

      // Two composite scores either side of one operator.
      const SCORE = String.raw`\.score\b`;
      const SIDE = String.raw`[A-Za-z_$][\w$]*(?:\[[^\]\n]*\]|\.[\w$]+)*${SCORE}`;
      const ORDER_BY_SCORE = new RegExp(
        `${SIDE}[^,;&|\\n]{0,12}?\\s(?:-|<=?|>=?)\\s[^,;&|\\n]{0,4}?${SIDE}`,
        "u",
      );

      // Line by line, so the bounded window either side of the operator cannot
      // straddle two statements. The whitespace around the operator is
      // Prettier's, which is a `pnpm verify` step, so `b.score-a.score` cannot
      // survive a formatted tree — and requiring it is what keeps `=>` out of
      // the `>` alternative.
      const matchingLines = (file) =>
        file.text.split("\n").filter((line) => ORDER_BY_SCORE.test(line));

      const home = shipped.find((file) => file.path === HOME);

      if (home === undefined || matchingLines(home).length === 0) {
        throw new InvariantFailure(
          `${HOME} no longer puts two composite scores either side of one ` +
            "operator, and it is this check's anchor. Either the comparator " +
            "moved or the pattern that recognises one has rotted — note that " +
            "binding the two scores to locals first is enough to rot it, " +
            "which is why the home spells them as property reads. Repoint it " +
            "in the same change.",
        );
      }

      const comparators = shipped
        .filter((file) => file.path !== HOME && matchingLines(file).length > 0)
        .flatMap((file) =>
          matchingLines(file).map((line) => `${file.path}: ${line.trim()}`),
        );

      if (comparators.length > 0) {
        throw new InvariantFailure(
          `${String(comparators.length)} shipped line(s) order one composite ` +
            "score against another outside the one comparator:\n      " +
            comparators.join("\n      ") +
            `\n    That order is \`compareByScore\`'s, in ${HOME}, and a ` +
            "second one silently un-holds the rule it carries: **score " +
            "descending, then ticker ascending**. Rank through " +
            "`compareByScore`. And note the order that is NOT permitted " +
            "anywhere: `score / max` — held since 2026-10-29 by " +
            "`no-renormalised-score`, which is keyed on the **division** " +
            "rather than on the order, because this message had been " +
            "claiming `anywhere` while this check could only see a " +
            "comparator. A reduced-factor score lives on a lower " +
            "scale deliberately (Story 5.6's Gate 1 decision 2), and ranking " +
            "on the ratio is AC 3's renormalisation arriving at the " +
            "comparator — it lifts the **worst-covered** securities into the " +
            "top ten, because a score computed from one factor has the higher " +
            "variance. `ScoreRanked` has no `max` member for that reason: a " +
            "comparator that wanted the ratio has nothing to divide by.",
        );
      }
    },
  },

  {
    id: "a-ranked-score-list-is-one-cohort",
    claim:
      "Every shipped file that ranks composite scores also partitions them " +
      "by cohort first — AC 3: two scores are comparable only if they were " +
      "computed over the same factor set. The corpus is RANKING and therefore " +
      "cross-sectional; the longitudinal half is the sibling this check names " +
      "and asserts the existence of (widened 2026-12-31, Task 8.7.4).",
    check() {
      // **Task 5.6.7, and the defect it refuses is a RANKING that is
      // well-formed, correctly ordered and systematically wrong.**
      //
      // `compareByScore` compares two integers **raw**, maxima deliberately
      // unreconciled — Story 5.6's Gate 1 decision 2, because ranking on
      // `score ÷ max` is AC 3's renormalisation arriving at the comparator.
      // That is only honest **over one scale**. A producer that ranks a
      // 1-of-3 score of 40 beside a 2-of-3 score of 73 produces a list in the
      // comparator's own order, passing `isRankedByScore`, passing every
      // nesting check, and drawn with total confidence — while
      // systematically promoting the **worst-covered** securities, because a
      // score from fewer factors has the higher variance. That is the exact
      // promotion `UNIVERSE.md` rule 4 spent ~19 discretionary curation slots
      // preventing, arriving at a different layer.
      //
      // ## Nothing else can see it
      //
      // Not the type — `ScoreRanked` is a score and a symbol, as it must be,
      // so a comparator cannot be told which scale it is on. Not the wire —
      // `readUnusual` checks the chain `rows ≤ cohort.scored ≤ scored`, and a
      // producer that ranked across cohorts while reporting the largest
      // cohort's count would satisfy it whenever the cohort is large enough,
      // which is every frame in this tree. Not a test over the shipped
      // fixtures — `{price, excess}` is the **sole** cohort on every machine
      // that exists (485 of 485 stored rows, 0 single-factor scores), so the
      // partition is a no-op today and a test asserting the shipped output
      // would be green with the partition deleted.
      //
      // **That last point is the whole reason this is a check rather than a
      // test.** The machinery is invisible until the day a volume
      // distribution exists, and a protection nothing exercises is one the
      // next author deletes as dead code.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **Ranking.** A second ranked composite surface — Epic 6's topology,
      // Epic 7's evidence list, a score column anywhere — reaches for
      // `selectByScore` or `compareByScore`, because
      // `one-comparator-for-the-order-of-a-composite-score` forbids writing
      // its own. So the clause is: a shipped file outside the home that
      // **orders** composite scores must also **partition** them.
      //
      // It deliberately does NOT check the shape of the partition — that the
      // selection's own `members` are what is ranked — because the expression
      // is a value a grep cannot follow, and a clause that tried would be red
      // on the honest shapes and green on a `cohort.members.concat(others)`.
      // What it holds is that a ranked surface has **asked the question**,
      // which is the thing a re-implementer skips.
      //
      // ## This corpus is CROSS-SECTIONAL, and that is a bound rather than an
      // ## oversight (recorded 2026-12-31, Task 8.7.4)
      //
      // `ORDERS` is *ranking*, so the corpus is securities compared **at one
      // instant** — and on that axis the policy is trivially constant, because
      // one pass applies one set of weights and floors to every row it writes.
      // `Anomaly history` turned the axis: it compares **one security across
      // sessions**, ordered by time and ranked by nothing, so not one of its
      // files reaches `selectByScore` or `compareByScore` and this check's
      // corpus clause cannot see them. The claim above is right; its reach is
      // the thing that needed saying.
      //
      // The comparability hazard is identical with the axis turned, and two
      // mechanisms carry the longitudinal half rather than this one: the
      // **factor-set** axis (ADR 0046's own cohort rule) reaches the reader as
      // the region's maximum clause, and the **combination** axis — the six
      // figures on the pass row — as its span clause, held by the sibling
      // asserted below. Widening `ORDERS` to admit a time order was rejected:
      // every surface in this product that draws a series orders by time, so
      // the corpus would become *every chart* and the required partition would
      // be meaningless on most of it.
      const SIBLING = "a-history-of-scores-reads-the-policy-that-minted-them";

      if (!INVARIANTS.some((invariant) => invariant.id === SIBLING)) {
        throw new InvariantFailure(
          `\`${SIBLING}\` is gone, and the paragraph above this clause claims ` +
            "it carries the LONGITUDINAL half of the rule this check holds " +
            "cross-sectionally. A claim about a mechanism reads identically " +
            "whether the mechanism is there or not — so the two are asserted " +
            "together rather than cross-referenced in prose. If the sibling " +
            "was renamed, rename it here; if the longitudinal surface is gone, " +
            "say so in both places.",
        );
      }
      const HOME = "packages/shared/src/score-ranking.ts";
      const COHORT = "packages/shared/src/composite-cohort.ts";

      const ORDERS = /\b(?:selectByScore|compareByScore)\s*\(/u;
      const PARTITIONS = /\bselectLargestCohort\s*\(/u;

      const offenders = [];
      let rankers = 0;

      for (const { path, text } of shippedSourceFiles()) {
        const file = relative(REPO_ROOT, path);
        if (file === HOME || file === COHORT) continue;

        // A declaration is not a call. `one-comparator-...` already holds the
        // home to one, so anything matching here is a **use**.
        if (!ORDERS.test(text)) continue;

        rankers += 1;
        if (PARTITIONS.test(text)) continue;

        offenders.push(file);
      }

      // The anchor. A check that is vacuous when the producer is deleted is a
      // check that reports a pass on the one state it cannot tolerate.
      if (rankers === 0) {
        throw new InvariantFailure(
          "No shipped file outside `packages/shared` ranks composite scores " +
            "at all, and this check has nothing to say. Either the ranked " +
            "surface lost its producer — which means `/`'s `Unusual " +
            "activity` ranks nothing — or the call moved behind a name this " +
            "pattern cannot see. Repoint it in the same change.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} shipped file(s) order composite ` +
            "scores without partitioning them by cohort first:\n      " +
            offenders.join("\n      ") +
            `\n    Two scores are comparable only if they were computed ` +
            "over the same factor set (AC 3). `compareByScore` compares them " +
            "**raw** on purpose — ranking on `score ÷ max` is the " +
            "renormalisation that criterion refuses — so a raw order over a " +
            "mixed set is a list in the right order over the wrong " +
            "population: it lifts the **worst-covered** securities into the " +
            `top-N, because a score from fewer factors has the higher ` +
            "variance.\n    Partition with `selectLargestCohort` from " +
            `${COHORT}, rank within its \`members\`, and state the cohort ` +
            "beside the list so the restriction is visible rather than " +
            "silent. Note that this is INVISIBLE in today's tree — " +
            "`{price, excess}` is the sole cohort on every machine that " +
            "exists — which is exactly why the partition is held by a check " +
            "and not by a test.",
        );
      }
    },
  },

  {
    id: "one-instant-for-a-subject-and-its-benchmark",
    claim:
      "Every file calling `excessMoveFactor` reads the subject's five-minute " +
      "return and its benchmark's from ONE of the two producers, over the " +
      "SAME interval expression — two reads, one interval.",
    check() {
      // **Task 5.6.4, re-pointed 2026-10-26 when the numerator was repaired.**
      //
      // The original claim was that both legs came from one `OverviewPass`, in
      // one argument list, as two `figureOf` reads off one receiver. That
      // pairing was real and the quantity it paired was **wrong**: a wire
      // figure's move is the move since the basis close, a session-to-date
      // number, and `0016`'s distribution is of FIVE-MINUTE excesses. The
      // factor now differences two `fiveMinuteReturn`s and a wire figure is a
      // compile error, so the pairing moves with the numerator: what has to be
      // one is no longer the pass, it is the **instant**.
      //
      // ## Why a check rather than a comment
      //
      // Nothing else can see it. Two legs read at two instants subtract to a
      // well-formed, correctly-signed figure that is **wrong**, and it
      // **re-adds to itself**, so `readAnomalyScore`'s five checks are all
      // green on it: the contributions sum to the score, each is
      // `round(w × rank / 100)` of the published weight, the maximum agrees
      // and the band is ours. Nothing on the wire distinguishes it, which is
      // Task 4.8.11's lesson — *the wire cannot see a defect in the producer*.
      //
      // The type now holds the half a check cannot: a `WireOverviewFigure`
      // cannot reach this function at all. What a type cannot hold is **which
      // clock each leg was read against**, and `new Date()` is a free
      // expression.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **The argument that fixes the interval.** A re-implementer who reads
      // the benchmark's leg on its own `new Date()`, or inside a helper with
      // its own clock, writes a `fiveMinuteReturn(…, { asOf: … })` whose
      // options text differs from the subject's — and that is the defect,
      // whatever the identifiers are called. Two reads sharing one interval
      // expression is the only shape that cannot be two intervals.
      //
      // ## WIDENED 2026-10-26 (Task 5.6.6): there are TWO producers, and a
      // ## check that knew one reported a correct pass as a defect
      //
      // The nightly pass stores the composite for the last completed session
      // (`0017_session_composite_scores.sql`), so it calls this factor over the
      // **stored** producer — `sessionClosingReturn`, which walks ~24,000 `sip`
      // closes keyed by instant. That is a second implementation on purpose:
      // `session-percentile.ts` records that handing the map to
      // `fiveMinuteReturn` would mean forging 24,000 `LiveObservation`s with a
      // `BarSource` nobody retrieved, which is what ADR 0031 exists to refuse.
      //
      // So the property is **one interval**, not one `asOf`, and what fixes an
      // interval differs by producer:
      //
      //   - `fiveMinuteReturn(window, OPTIONS)` — the `OPTIONS` argument,
      //     which carries `asOf`;
      //   - `sessionClosingReturn({ session: SESSION, closes })` — the
      //     `session` property, because the closes are per security by design
      //     and the session is the thing both legs must share.
      //
      // The two producers may **not** be mixed in one file, which is a
      // stricter clause than the original and is the one this widening owes: a
      // live figure differenced against a stored one is two intervals wearing
      // one expression, and that is the 2026-10-26 defect one layer up.
      // ## WIDENED 2026-11-19 (Task 7.2.2): the subject's leg moved behind a
      // ## shared producer, and a check that knew only the raw call reported a
      // ## correct pass as a defect
      //
      // `calculate_return_percentile` reads the identical assembly
      // `symbolReturn` reads — window, `fiveMinuteReturn`, baseline,
      // narrowing, `returnPercentileOf` — so that assembly moved into
      // `price-anomaly.ts`' `readPriceAnomaly` and `symbolReturn` now calls
      // THAT for the subject's leg while still calling `fiveMinuteReturn`
      // directly for the benchmark's. One interval, two reads, exactly as
      // before; one of the two reads simply has a different name.
      //
      // So `readPriceAnomaly` is a third read shape of the SAME producer, and
      // the expression that fixes its interval is its `asOf` **argument**
      // rather than an options object. Which means the keys have to be
      // compared on the `asOf` EXPRESSION rather than on the argument text:
      // `{ asOf }` and `asOf` are one interval and `{ asOf: new Date() }` is
      // not, which is what `asOfInterval` below normalises. Without that, the
      // two legs of a correct producer read as two intervals — and the first
      // run after the extraction reported exactly that.
      const CALL = /\bexcessMoveFactor\s*\(/gu;
      const READ = /\bfiveMinuteReturn\s*\(/gu;
      const PRODUCER_READ = /\breadPriceAnomaly\s*\(/gu;
      const SESSION_READ = /\bsessionClosingReturn\s*\(/gu;

      /** The argument list at `from`, by balanced parentheses. */
      const argumentsAt = (text, from) => {
        let depth = 0;
        let end = from;
        for (; end < text.length; end += 1) {
          const character = text[end];
          if (character === "(") depth += 1;
          else if (character === ")") {
            if (depth === 0) break;
            depth -= 1;
          }
        }
        return text.slice(from, end);
      };

      /**
       * The `session:` property's own expression, by balanced delimiters — the
       * stored producer's interval key. See the widening above.
       */
      const sessionArgument = (list) => {
        const at = list.search(/\bsession\s*:/u);
        if (at < 0) return "";
        const after = list.slice(list.indexOf(":", at) + 1);
        let depth = 0;
        for (let index = 0; index < after.length; index += 1) {
          const character = after[index];
          if (character === "(" || character === "{" || character === "[") {
            depth += 1;
          } else if (
            character === ")" ||
            character === "}" ||
            character === "]"
          ) {
            if (depth === 0) return after.slice(0, index).trim();
            depth -= 1;
          } else if (character === "," && depth === 0) {
            return after.slice(0, index).trim();
          }
        }
        return after.replace(/\s+/gu, " ").trim();
      };

      /**
       * The `asOf` expression itself, out of whichever shape carried it —
       * `{ asOf }`, `{ asOf: something }`, or a bare positional argument. See
       * the 2026-11-19 widening above: what has to be one is the INSTANT, and
       * two reads of one instant must not read as two intervals because one
       * of them spelled it inside an options object.
       */
      const asOfInterval = (text) => {
        const inner = text
          .trim()
          .replace(/^\{/u, "")
          .replace(/\}$/u, "")
          .trim();
        const labelled = /^asOf\s*:\s*([\S\s]+)$/u.exec(inner);
        return (labelled === null ? inner : (labelled[1] ?? ""))
          .trim()
          .replace(/,$/u, "")
          .trim();
      };

      /** Everything after the first top-level comma, whitespace-collapsed. */
      const secondArgument = (list) => {
        let depth = 0;
        for (let index = 0; index < list.length; index += 1) {
          const character = list[index];
          if (character === "(" || character === "{" || character === "[") {
            depth += 1;
          } else if (
            character === ")" ||
            character === "}" ||
            character === "]"
          ) {
            depth -= 1;
          } else if (character === "," && depth === 0) {
            return list
              .slice(index + 1)
              .replace(/\s+/gu, " ")
              .trim();
          }
        }
        return "";
      };

      const offenders = [];
      let callSites = 0;

      for (const { path, text } of shippedSourceFiles()) {
        const file = relative(REPO_ROOT, path);

        const calls = [...text.matchAll(CALL)].filter(
          (match) =>
            !/\bfunction\s+$/u.test(
              text.slice(
                Math.max(0, (match.index ?? 0) - 20),
                match.index ?? 0,
              ),
            ),
        );
        if (calls.length === 0) continue;
        callSites += calls.length;

        // Every five-minute-return read in this file, by the expression that
        // fixes the interval it was read over. The producer's name travels
        // inside the key, so a file mixing the two has two keys rather than one
        // that happens to collide.
        const intervals = new Map();
        const producers = new Set();

        const record = (pattern, producer, keyOf) => {
          for (const read of text.matchAll(pattern)) {
            const index = read.index ?? 0;
            if (
              /\bfunction\s+$/u.test(text.slice(Math.max(0, index - 20), index))
            ) {
              continue;
            }
            producers.add(producer);
            const key = `${producer}(${keyOf(
              argumentsAt(text, index + read[0].length),
            )})`;
            intervals.set(key, (intervals.get(key) ?? 0) + 1);
          }
        };

        // Both live reads key on the `asOf` EXPRESSION — the options object
        // for a direct read, the third positional argument for the shared
        // producer's — so one instant read two ways is one interval.
        record(READ, "fiveMinuteReturn", (list) =>
          asOfInterval(secondArgument(list)),
        );
        record(PRODUCER_READ, "fiveMinuteReturn", (list) =>
          asOfInterval(secondArgument(secondArgument(list))),
        );
        record(SESSION_READ, "sessionClosingReturn", sessionArgument);

        const reads = [...intervals.values()].reduce(
          (total, count) => total + count,
          0,
        );

        if (reads < 2) {
          offenders.push(
            `${file}: ${String(reads)} five-minute-return read(s) beside ` +
              `${String(calls.length)} \`excessMoveFactor\` call(s) — the ` +
              "benchmark's own five-minute return is not read here at all",
          );
          continue;
        }

        if (producers.size > 1) {
          offenders.push(
            `${file}: ${String(producers.size)} different producers — ` +
              [...producers].map((name) => `\`${name}\``).join(", ") +
              " — a live figure differenced against a stored one is two " +
              "intervals wearing one expression",
          );
          continue;
        }

        if (intervals.size > 1) {
          offenders.push(
            `${file}: ${String(intervals.size)} different intervals — ` +
              [...intervals.keys()].map((key) => `\`${key}\``).join(", "),
          );
        }
      }

      // The anchor. A check that is vacuous when the producer is deleted is a
      // check that reports a pass on the one state it cannot tolerate.
      if (callSites === 0) {
        throw new InvariantFailure(
          "No shipped file calls `excessMoveFactor` at all, and this check " +
            "has nothing to say. Either the factor lost its producer — which " +
            "means no composite carries a relative-move clause — or the call " +
            "moved behind a name this pattern cannot see. Repoint it in the " +
            "same change.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} file(s) calling \`excessMoveFactor\` ` +
            "do not read both legs at one instant:\n      " +
            offenders.join("\n      ") +
            "\n    The subject's five-minute return and its benchmark's are " +
            "SUBTRACTED from each other, so they have to be measured over the " +
            "same five minutes: read both with `fiveMinuteReturn(windows." +
            "read(symbol), { asOf })` off ONE `asOf`, or both with " +
            "`sessionClosingReturn({ session, closes })` off ONE session — " +
            "and never one of each. Two intervals — a second " +
            "`new Date()`, a second session, or a helper that reads its own " +
            "clock — produce a " +
            "figure that is well-formed, correctly signed and wrong, and " +
            "NOTHING on the wire can see it: a score from two instants " +
            "re-adds to itself, so every one of `readAnomalyScore`'s checks " +
            "passes on it. The factor refuses a pair whose endpoints " +
            "disagree, so the symptom is a region that is quietly `mixed-" +
            "basis` for ever rather than a wrong number — which is the one " +
            "failure mode nobody goes looking for.",
        );
      }
    },
  },

  {
    id: "one-site-builds-the-no-distribution-arm",
    claim:
      "`FactorAnswer`'s payload-free `no-distribution` arm is declared in " +
      "`packages/shared/src/composite-score.ts` and constructed in exactly " +
      "one other shipped place — the volume factor's answer-builder.",
    check() {
      // **Task 5.6.4, the owner's decision.** The arm means *the factor
      // produced a figure and there is nothing to rank it against*, which is
      // true of the volume factor for **every security at every instant**:
      // `0015` stores a median and a dispersion rather than a distribution.
      //
      // ## What a second construction site would be
      //
      // A **lie about a different fact**, in the one direction a reader cannot
      // detect. The arm is payload-free on purpose, so it carries no word, no
      // count and no bound — which is exactly why it must not stand in for a
      // refusal. A price factor reaching for it when a baseline read fails
      // would draw *Measured, but no history to rank it against* about a
      // security whose `0 of 2,500 returns` is the true and available
      // sentence, and no figure on screen would contradict it.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **The word itself, constructed outside its home.** There is no other
      // way into the arm: it has no constructor, the discriminant is a string
      // literal, and `FactorAnswer` is a union the scorer narrows. So the
      // count is the check — exactly one occurrence outside the declaring
      // module — and the site is additionally required to be the volume
      // factor's own builder, so that the *second* defect in the pair (a price
      // answer reaching for the arm **in the same file**) is a second
      // occurrence rather than a relocation.
      const HOME = "packages/shared/src/composite-score.ts";
      // **A CONSTRUCTION, not an occurrence of the word.** The arm's name is
      // legitimately read in two other shapes and a check over the bare string
      // is red on both: `Extract<WireAbsentClause, { state: "no-distribution"
      // }>`, which is the encoder's own field map narrowing a union by its
      // discriminant, and `clause.state === "no-distribution"`, which is every
      // reader that branches on it. Neither puts the arm into existence. So the
      // pattern is the **property assignment**, and a line that is a type
      // position (`Extract<`, `Exclude<`, or a `readonly` member declaration)
      // is skipped — a construction cannot be any of those, and the anchor
      // below is what keeps the skip honest.
      // **Not a `/g/` regex, and that is a defect this check had for one
      // run.** `RegExp.prototype.test` on a global pattern advances
      // `lastIndex` and carries it to the next call, so a line-by-line filter
      // over a `/g/` pattern skips every other match. The home's anchor needs
      // the global form and has its own.
      const ARM = /state:\s*"no-distribution"/u;
      const ARM_ANYWHERE = /state:\s*"no-distribution"/gu;
      const TYPE_POSITION = /\bExtract<|\bExclude<|\breadonly\s+state\b/u;
      const BUILDER = /\bfunction\s+volumeFactorAnswer\b/u;

      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      const home = shipped.find((file) => file.path === HOME);
      if (
        home === undefined ||
        [...home.text.matchAll(ARM_ANYWHERE)].length === 0
      ) {
        throw new InvariantFailure(
          `${HOME} no longer spells the \`no-distribution\` arm, and it is ` +
            "this check's anchor. Either the arm was deleted — which is the " +
            "shape its own reversal trigger asks for, in which case delete " +
            "this check and `ANOMALY_BAND_FLOORS`' trigger 1 fires in the " +
            "same commit — or it was renamed. Repoint it in the same change.",
        );
      }

      const sites = shipped
        .filter((file) => file.path !== HOME)
        .flatMap((file) =>
          file.text
            .split("\n")
            .filter((line) => ARM.test(line) && !TYPE_POSITION.test(line))
            .map((line) => ({
              path: `${file.path}: ${line.trim()}`,
              builder: BUILDER.test(file.text),
            })),
        );

      if (sites.length !== 1) {
        throw new InvariantFailure(
          `${String(sites.length)} shipped construction(s) of the ` +
            `\`no-distribution\` arm outside ${HOME}:\n      ` +
            (sites.map((site) => site.path).join("\n      ") || "(none)") +
            "\n    Exactly one is expected — the volume factor's own " +
            "answer-builder. ZERO means no factor uses the arm and it should " +
            "be deleted rather than kept as scaffolding; TWO or more means a " +
            "second factor is claiming *measured, but no history to rank it " +
            "against* about something else, and the arm is payload-free, so " +
            "it cannot say which factor or why. A factor that HAS a refusal " +
            "word and two counts owes the reader those instead.",
        );
      }

      if (sites[0] !== undefined && !sites[0].builder) {
        throw new InvariantFailure(
          `${sites[0].path} constructs the \`no-distribution\` arm and does ` +
            "not declare `volumeFactorAnswer`. The arm belongs to the one " +
            "factor that has a figure and no distribution of it; a site " +
            "elsewhere is some other factor borrowing a sentence that is not " +
            "about it.",
        );
      }
    },
  },

  {
    id: "a-stored-composite-is-minted-from-its-answers",
    claim:
      "Every shipped file that queries `session_composite_scores` mints its " +
      "score with `scoreAnomaly` from the row's stored factor answers, and " +
      "none of them returns the stored `score` column as the figure.",
    check() {
      // **Task 5.6.6.** `0017_session_composite_scores.sql` stores the three
      // factor **answers** as the row's content and the minted `score`, `band`
      // and `max` **as well** — §5 — and the whole value of the pair is that
      // the second set is read only to be **disagreed with**. A reader that
      // returned the stored column would make the table authoritative about a
      // figure that is a function of two policies, both of which carry
      // reversal triggers: `FACTOR_WEIGHTS`' is a measurement of two factors'
      // relative discriminating power, and `ANOMALY_BAND_FLOORS`' first is *the
      // first score computed over a factor set this derivation did not
      // measure*.
      //
      // ## What the defect looks like, and why nothing else sees it
      //
      // A weight change ships, the nightly pass re-runs tonight, and **60
      // sessions of rows keep their old scores** — well-formed integers in
      // range, each with a band that agrees with the floors that produced it,
      // every database constraint satisfied. `/`'s out-of-hours ranking would
      // then be by the old policy and its in-session ranking by the new one:
      // two quantities in one column on different days, which is the exact
      // thing this whole task exists to prevent. No test, no frame and no
      // `check` constraint can tell the two apart, because the arithmetic that
      // would disagree is the arithmetic that was not run.
      //
      // ## TWO conjuncts, and the first one alone is not provable
      //
      // **1. The call.** A reader that returns the stored column has no use for
      // `scoreAnomaly` at all — the whole point of the shortcut is that the
      // arithmetic is skipped — and `@typescript-eslint/no-unused-vars` kills a
      // mint whose result is never read, so the two halves of the defect are
      // mechanically coupled: you cannot keep the call and take the shortcut
      // without the lint failing.
      //
      // **2. The assignment, and it is here because conjunct 1 cannot be
      // broken by a substitution that keeps its own `find` text.** A break
      // whose `replace` deletes the line it found goes red **twice** — once
      // from `every-break-can-still-land` about the break and once from a
      // clause the plant was not written for — which is the 2026-10-16 lesson
      // and reads exactly like a thorough proof while establishing nothing. So
      // the clause a re-implementer cannot avoid is also expressed as
      // something a plant can **append**: a property named `score`, `band` or
      // `max` assigned from a member read of the same name, off anything that
      // is not a **minted outcome**. `score: row.score` is the defect;
      // `score: score.outcome.score` — the write path handing the minted figure
      // to the row — is not, and the discriminant is the identifier `outcome`,
      // which is the only thing in this product that holds a minted score.
      //
      // The corpus is **the query subject** rather than the table's name
      // anywhere: `"session_composite_scores"` complete with its closing quote
      // matches `selectFrom(…)` and `insertInto(…)` and does **not** match
      // `schema.ts`' docblocks, which spell it in backticks, or the select
      // list's `"session_composite_scores.score"`. A new reader is a new file
      // that issues a query, which is the shape this repository's convention
      // forces, and the anchor below is what keeps the corpus honest.
      const SUBJECT = '"session_composite_scores"';
      const MINT = /\bscoreAnomaly\s*\(/u;
      // `score: X.score`, `band: X.band`, `max: X.max` where `X` does not name
      // a minted outcome. Conjunct 2; see above.
      const STORED_FIGURE =
        /\b(score|band|max)\s*:\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\.\1\b/gu;

      const readers = shippedSourceFiles()
        .filter(({ text }) => text.includes(SUBJECT))
        .map(({ path, text }) => ({ path: relative(REPO_ROOT, path), text }));

      // The anchor. A check that is vacuous when the table loses its reader is
      // a check that reports a pass on the one state it cannot tolerate.
      if (readers.length === 0) {
        throw new InvariantFailure(
          "No shipped file queries `session_composite_scores`, and this " +
            "check has nothing to say. Either the stored composite lost its " +
            "store — in which case `0017`'s two tables are dead and should be " +
            "dropped rather than left to be found — or the query moved behind " +
            "a name this pattern cannot see. Repoint it in the same change.",
        );
      }

      const offenders = [];

      for (const { path, text } of readers) {
        if (!MINT.test(text)) {
          offenders.push(`${path}: never calls \`scoreAnomaly\``);
        }

        for (const read of text.matchAll(STORED_FIGURE)) {
          const receiver = read[2] ?? "";
          if (/\boutcome\b/u.test(receiver)) continue;
          offenders.push(`${path}: \`${read[0]}\` — not a minted outcome`);
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} site(s) querying ` +
            "`session_composite_scores` do not mint the figure they " +
            "return:\n      " +
            offenders.join("\n      ") +
            "\n    A stored composite is a CACHE OF A POLICY, not of a " +
            "measurement: the score is a function of `FACTOR_WEIGHTS` and " +
            "`ANOMALY_BAND_FLOORS`, both of which carry reversal triggers. So " +
            "the row's content is the three factor ANSWERS and the reader " +
            "mints from them — `0017` §5 — while the stored `score`, `band` " +
            "and `max` are read only to be disagreed with, which is what makes " +
            "a producer/reader split detectable at all. Returning the stored " +
            "column instead leaves a weight change with 60 sessions of stale " +
            "scores behind it, every one of them a well-formed integer in " +
            "range with a band that agrees with the floors that produced it, " +
            "and nothing in the database, on the wire or on the screen able to " +
            "say the meaning changed.",
        );
      }
    },
  },

  {
    id: "amber-appears-once-in-the-rail",
    claim:
      "The anomaly ramp has exactly two shipped readers — " +
      "`AnomalyBadge.module.css`, as the chip's fill behind its written band " +
      "name, and `topology/palette.ts`, as the topology's `high`/`extreme` " +
      "ring and the `extreme` node's own fill (Task 6.3.2, corrected here at " +
      "Task 6.3.4 from 'exactly one'). No other component may spend amber, " +
      "and no CSS rule may put it in `color`.",
    check() {
      // **Task 5.6.5, and what it holds is Story 5.1's close, item 3**:
      // *amber appears exactly ONCE in the rail — as the band's fill behind
      // its written band name. Not on a difference, not on a score, not on a
      // reference.*
      //
      // ## The defect the next author writes in good faith
      //
      // **Tinting the score to match its chip.** `61 / 100` beside an
      // `ELEVATED` chip looks unfinished to an eye that has just drawn the
      // chip, and `color: var(--anomaly-high)` on `.score` is one line that
      // reads as polish. It is the risk-meter reading the band's label and its
      // footer exist to refuse, delivered in the one channel a reader cannot
      // argue with — and it would put this product's own ramp into `color`,
      // where `AnomalyBadge.module.css`' header records it measures **under
      // 2.2:1** on both page grounds and is a fill-or-icon colour only.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **A `var(--anomaly-…)` or `var(--palette-amber…)` read in a
      // declaration.** There is no other way to spend the ramp: these tokens
      // are the only amber in this product, and `tokens.ts` throws at startup
      // for one missing from the stylesheet. So the check is a **count of the
      // stylesheets that spend it**, which is one, plus the property it is
      // spent on, which is never `color`.
      //
      // ## What this does NOT prove
      //
      // That the chip is the only amber *on screen*. An image, an SVG `fill`
      // attribute in markup or an inline style would each escape it — none of
      // which exists in this tree, and each of which is a conversation rather
      // than an edit.
      const frontendSource = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/frontend/src"),
      );
      const modules = frontendSource.filter(({ path }) =>
        path.endsWith(".module.css"),
      );

      if (modules.length === 0) {
        throw new InvariantFailure(
          "No `.module.css` files under apps/frontend/src — have they moved?",
        );
      }

      // A declaration rather than a mention: several files name these tokens
      // in prose, and the comment lines are excluded by the first test.
      const spends = (text) =>
        text
          .split("\n")
          .some(
            (line) =>
              !/^\s*(?:\*|\/\*|\/\/)/u.test(line) &&
              /var\(\s*--(?:anomaly-|palette-amber)/u.test(line),
          );

      const spending = modules.filter(({ text }) => spends(text));

      // Absolute, as `sourceFilesUnder` yields them; the reports below
      // relativise so a failure reads as a path in this repository.
      const HOME = resolve(
        REPO_ROOT,
        "apps/frontend/src/components/AnomalyBadge/AnomalyBadge.module.css",
      );

      // **The anchor.** A ramp nobody spends passes this vacuously, and the
      // chip ceasing to carry its fill is exactly the change that would make
      // the check silent while the prohibition became writable again.
      if (!spending.some(({ path }) => path === HOME)) {
        throw new InvariantFailure(
          `${relative(REPO_ROOT, HOME)} no longer reads the anomaly ramp, ` +
            "and this clause is " +
            "anchored on it. Either the chip stopped carrying its fill — in " +
            "which case the one amber position in the rail is gone — or the " +
            "tokens were renamed and this check now guards nothing.",
        );
      }

      const elsewhere = spending.filter(({ path }) => path !== HOME);

      if (elsewhere.length > 0) {
        throw new InvariantFailure(
          `${String(elsewhere.length)} stylesheet(s) besides the band chip ` +
            "spend the anomaly ramp:\n      " +
            elsewhere
              .map(({ path }) => relative(REPO_ROOT, path))
              .join("\n      ") +
            "\n    Amber appears exactly once in the rail — the chip's fill, " +
            "behind its written band name. Not the score, not a " +
            "contribution, not a weight: a tinted figure is the risk-meter " +
            "reading AC 11 exists to refuse, in the one channel a reader " +
            "cannot argue with.",
        );
      }

      // **And never in `color`.** The ramp measures under 2.2:1 against both
      // page grounds, so a rule putting it in the ink is below the contrast
      // floor whatever element it sits on — `AnomalyBadge.module.css`' own
      // header carries the measurement.
      const asInk = modules.flatMap(({ path, text }) =>
        text
          .split("\n")
          .filter(
            (line) =>
              !/^\s*(?:\*|\/\*|\/\/)/u.test(line) &&
              /(?:^|[^-])color:\s*var\(\s*--(?:anomaly-|palette-amber)/u.test(
                line,
              ),
          )
          .map(
            (line) => `${relative(REPO_ROOT, path)}\n        ${line.trim()}`,
          ),
      );

      if (asInk.length > 0) {
        throw new InvariantFailure(
          `${String(asInk.length)} rule(s) put the anomaly ramp in the ink:` +
            "\n      " +
            asInk.join("\n      ") +
            "\n    It measures under 2.2:1 on both page grounds and is a " +
            "fill-or-icon colour only. The band's name is what carries the " +
            "band; the fill is the redundancy behind it.",
        );
      }

      // **The TypeScript side, added at Task 6.3.4.** `styles/tokens.ts`'s
      // own docblock predicted this: a canvas reads colours in TypeScript,
      // never through `var()`, so the CSS-only scan above is structurally
      // blind to it. `topology/palette.ts` is the one shipped reader —
      // `tokens["--anomaly-high"]` and `tokens["--anomaly-extreme"]`, the
      // ring and the `extreme` fill — and this is a count of the OTHER
      // `.ts`/`.tsx` files that do the same, which must be zero.
      //
      // **The clause a re-implementer cannot avoid**: `tokens[` indexed by a
      // string naming the ramp. `tokens.ts`'s own `TOKEN_NAMES` array lists
      // `"--anomaly-high"` etc. as array ENTRIES (declaring the token exists,
      // for the startup-throw check) rather than as a `tokens[...]` READ, so
      // the pattern below does not also flag the one file that has to name
      // every token without spending any of them.
      const tsFiles = frontendSource.filter(({ path }) =>
        /\.tsx?$/u.test(path),
      );

      const spendsInTs = (text) =>
        text
          .split("\n")
          .some(
            (line) =>
              !/^\s*(?:\*|\/\/)/u.test(line) &&
              /\btokens\[\s*["'`]--(?:anomaly-|palette-amber)/u.test(line),
          );

      const spendingInTs = tsFiles.filter(({ text }) => spendsInTs(text));

      const TOPOLOGY_HOME = resolve(
        REPO_ROOT,
        "apps/frontend/src/topology/palette.ts",
      );

      if (!spendingInTs.some(({ path }) => path === TOPOLOGY_HOME)) {
        throw new InvariantFailure(
          `${relative(REPO_ROOT, TOPOLOGY_HOME)} no longer reads the ` +
            "anomaly ramp, and this clause's TypeScript half is anchored on " +
            "it. Either the topology stopped ringing `high`/`extreme` — in " +
            "which case its amber position is gone — or the tokens were " +
            "renamed and this half of the check now guards nothing.",
        );
      }

      const elsewhereInTs = spendingInTs.filter(
        ({ path }) => path !== TOPOLOGY_HOME,
      );

      if (elsewhereInTs.length > 0) {
        throw new InvariantFailure(
          `${String(elsewhereInTs.length)} TypeScript file(s) besides ` +
            "`topology/palette.ts` spend the anomaly ramp:\n      " +
            elsewhereInTs
              .map(({ path }) => relative(REPO_ROOT, path))
              .join("\n      ") +
            "\n    The ramp has exactly two shipped readers — the band " +
            "chip's fill and the topology's ring/extreme-fill. A third " +
            "reader is either a duplicate of one of those or a new surface " +
            "spending amber this invariant was never told about.",
        );
      }
    },
  },

  {
    id: "a-factor-reads-no-clock",
    claim:
      "Every anomaly factor module the composite's translation site imports " +
      "reads NO clock — `Date.now()` and a zero-argument `new Date()` appear " +
      "in none of them, so every instant a factor works from is an argument.",
    check() {
      // **Task 5.7.6, and it discharges the surviving half of a `docs/GAPS.md`
      // entry that had been open since Story 5.5's close**: *no backend factor
      // has ever been mechanically pure.* The four clock rules in
      // `eslint.config.mjs` are `no-restricted-syntax` entries scoped to
      // `packages/shared/src/**` — deliberately, that being the package both
      // sides of the wire share — and five of the six factors live in
      // `apps/backend/src`, where no rule reaches them. Their purity is real
      // and was held by **prose and unit tests**.
      //
      // ## Why the entry stayed open for nine days, and why that was avoidable
      //
      // Its own text says the repair is *widening the lint rules to
      // `apps/backend/src`*, which would catch `index.ts` and
      // `market-gateway.ts` — both of which read the clock **legitimately** —
      // and therefore *needs an argued, stated exemption list rather than a
      // blind widening, which is work, not a line*. That framing is what kept
      // it open, and it is a framing error: **the corpus does not have to be
      // the package.** A factor is not *a file in a directory*; it is a module
      // whose answer the composite translates. Keyed that way there is nothing
      // to exempt, because the gateway and the process entrypoint are not in
      // the corpus at all — they are the callers, not the factors.
      //
      // ## Why a clock in a factor is a defect nothing else can see
      //
      // Invariant 4: temporal isolation belongs in the data and tool layers so
      // future-information leakage is **structurally impossible**. A factor
      // that reads the process clock computes against *now* while the
      // generation it is answering for is addressed as-of a past session, so
      // Epic 13 replays a session and gets today's answer — correctly shaped,
      // correctly signed, re-adding to its own contributions, and wrong. Every
      // one of `readAnomalyScore`'s five wire checks passes on it, and so does
      // every unit test, because a test furnishes the instant it then asserts
      // on.
      //
      // ## The corpus is DERIVED, and the clause is the import
      //
      // `market-composite.ts` is the one translation site in front of the
      // mint: its `Record<CompositeFactor, FactorAnswer>` is keyed on the
      // factor union, so **a fourth factor is a compile error here naming the
      // missing member**, and its answer mapper has to import that factor's
      // vocabulary at the top of this file. That import is the clause a
      // re-implementer cannot avoid writing — unlike a filename, a directory
      // or a naming convention, none of which a new factor is obliged to
      // follow.
      //
      // **The draft this replaced was keyed on the five filenames
      // `docs/GAPS.md` prints**, which is the obvious draft precisely because
      // that list is printed. Proved rather than argued (Task 5.7.6): against
      // a plant — `apps/backend/src/breadth-factor.ts` holding
      // `const asOf = new Date();`, imported into the translation site as a
      // fourth factor's type — the filename draft reported `75 invariants
      // hold.` This clause reports the file.
      //
      // ## Its honest limit
      //
      // **The volume factor has no module in this corpus**, because
      // `volumeFactorAnswer()` takes **no argument** — Story 5.6's decision 1,
      // stated as a signature: `0015` stores a median and a dispersion rather
      // than a distribution, so the answer is `no-distribution` for every
      // security at every instant and depends on nothing. There is nothing to
      // import and so nothing to check. It joins the corpus on the day its arm
      // gains a distribution, which is the same commit as
      // `ANOMALY_BAND_FLOORS`' trigger 1, and it joins by the import that day
      // requires rather than by anybody remembering this comment.
      //
      // The imports read are **direct** rather than transitive: what this
      // holds is that the modules the composite translates are pure, not that
      // everything they reach is. Both baseline stores are clock-free today
      // (verified), and a store is where a legitimate clock read would first
      // be reasonable — which is why widening to the transitive closure would
      // re-introduce the exemption-list problem this keying exists to avoid.
      const SITE = "apps/backend/src/market-composite.ts";

      // Named, because they are the two factors with modules today and a
      // corpus that silently loses one is a corpus that checks nothing.
      const NAMED = ["return-percentile.ts", "excess-move-factor.ts"];

      const site = withoutComments(readAnchored(resolve(REPO_ROOT, SITE)));

      // Every `./`-relative module the translation site imports, as a path.
      // `import type` and a value import are the same thing here: a factor's
      // vocabulary arrives either way.
      const local = [
        ...new Set(
          [...site.matchAll(/from\s+"\.\/([\w.-]+)\.js"/gu)].map(
            (match) => `${match[1]}.ts`,
          ),
        ),
      ];

      // The anchor, and it has two conjuncts because a derived corpus fails
      // two ways. It can go EMPTY — the site renamed, moved, or its imports
      // rewritten to a bare specifier — in which case this check passes over
      // nothing. And it can go SHALLOW: resolve to one module while a factor
      // the composite still translates has dropped out of the pattern, which
      // reads exactly like a pass.
      if (local.length < 2) {
        throw new InvariantFailure(
          `${SITE} resolves to ${String(local.length)} local module(s), and ` +
            "this check needs at least two. The corpus is derived from that " +
            "file's own `./`-relative imports, so either the translation " +
            "site moved, or the factors it translates now arrive through a " +
            "specifier this pattern cannot see. Repoint it in the same " +
            "change — a corpus of nothing is a check that passes on every " +
            "clock in the tree.",
        );
      }

      const missing = NAMED.filter((name) => !local.includes(name));

      if (missing.length > 0) {
        throw new InvariantFailure(
          `${SITE} no longer imports ${missing.join(", ")}, which this ` +
            "check is anchored on. Either a factor lost its module — in " +
            "which case the composite is scoring something that is not that " +
            "factor — or the import moved. The anchor is here because a " +
            "derived corpus that quietly shrinks is indistinguishable from " +
            "a tree that holds.",
        );
      }

      // `Date.now()` and a zero-argument `new Date()` — `eslint.config.mjs`'
      // own two clock rules, in the same shape, over a corpus the lint rule
      // does not reach. A `new Date(instant)` is not a clock read: it is a
      // conversion of a value somebody passed in, which is the whole idiom
      // these factors use.
      const CLOCK = /\bDate\s*\.\s*now\s*\(\s*\)|\bnew\s+Date\s*\(\s*\)/u;

      const offenders = [];

      for (const file of [SITE, ...local.map((n) => `apps/backend/src/${n}`)]) {
        const path = resolve(REPO_ROOT, file);
        if (!existsSync(path)) continue;

        // Trailing comments stripped too: this check treats a MATCH as the
        // failure, so a `// new Date()` in prose is a false red. Blanked
        // rather than removed, newlines kept, so the line number reported is
        // the line in the file — `withoutComments` deletes whole lines, and
        // this repository writes more prose than code, so a position taken
        // after the cut sends a reader 70 lines short of the defect.
        const text = readFileSync(path, "utf8")
          .replace(/\/\*[\s\S]*?\*\//gu, (comment) =>
            comment.replace(/[^\n]/gu, " "),
          )
          .replace(/(^|[^:])\/\/[^\n]*/gu, "$1");
        const line = text
          .split("\n")
          .findIndex((candidate) => CLOCK.test(candidate));

        if (line >= 0) {
          offenders.push(`${file}:${String(line + 1)}`);
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} module(s) the composite translates ` +
            "read a clock:\n      " +
            offenders.join("\n      ") +
            "\n    A factor takes its instants as ARGUMENTS. One that reads " +
            "`Date.now()` or a zero-argument `new Date()` computes against " +
            "*now* while the generation it answers for is addressed as-of a " +
            "session, so Epic 13 replays a past session and gets today's " +
            "score — invariant 4's leak, in the one place that invariant " +
            "promises it is structurally impossible. Nothing downstream can " +
            "see it: the score re-adds to its own contributions, so all five " +
            "of `readAnomalyScore`'s checks pass, and a unit test furnishes " +
            "the instant it then asserts on.\n    Take the instant as a " +
            "parameter from the one caller that legitimately holds a clock " +
            "— `index.ts` or `market-gateway.ts`, which are the callers and " +
            "deliberately NOT in this corpus.",
        );
      }
    },
  },

  {
    id: "no-renormalised-score",
    claim:
      "No shipped file outside `composite-score.ts` divides a composite " +
      "score by its own maximum — ADR 0046 §2's no-renormalisation, held " +
      "wherever the division could be written rather than only in a " +
      "comparator.",
    check() {
      // **Task 5.7.6, and it exists because a failure message was claiming a
      // prohibition no check carried.**
      //
      // `one-comparator-for-the-order-of-a-composite-score` says, in as many
      // words, *note the order that is NOT permitted **anywhere**:
      // `score / max`*. What that check actually holds is lines putting two
      // `.score` reads either side of a relational or subtraction operator —
      // an ORDER. A renormalisation that orders nothing is outside it
      // entirely, which is this repository's own recorded class: *a claim
      // about a mechanism reads identically whether the mechanism is there or
      // not.* Proved rather than argued (Task 5.7.6): with
      // `Math.round((100 * score.score) / score.max)` live in
      // `apps/frontend/src/market/anomaly-score.ts`, every invariant was
      // green — `75 invariants hold.`
      //
      // ## Why renormalisation is a decision and not a taste
      //
      // ADR 0046 §2 gives it two independent arguments, and the second is the
      // one a reader does not expect.
      //
      //   1. **It promotes the worst-covered securities.** A score from fewer
      //      factors has the higher variance, so `score ÷ max` lifts a
      //      one-factor security's lucky rank over a three-factor security's
      //      measured one. `UNIVERSE.md` rule 4 spent ~19 discretionary
      //      curation slots preventing that promotion at a different layer.
      //   2. **`ANOMALY_BAND_FLOORS` are measured quantiles of a max-75
      //      scale.** `32 / 63 / 73` came from 34,318 scores taken on a
      //      two-factor tree. Renormalising to 100 invalidates **all three**
      //      floors the day it ships, silently: every drawn band moves, no
      //      figure contradicts another, and the words `extreme` and `normal`
      //      quietly stop meaning what they were measured to mean.
      //
      // Neither is visible downstream. A renormalised figure is a plausible
      // percentage, and `readAnomalyScore`'s five wire checks are about the
      // score's own re-addition, not about anything a reader divides it by
      // afterwards.
      //
      // ## The clause is THE DIVISION, and it is literal here
      //
      // This repository prefers a clause the re-implementer cannot avoid —
      // *the division, not the type name* — and for once the division IS the
      // defect rather than a proxy for it. `ScoreRanked` deliberately has no
      // `max` member, so anything wanting the ratio has to reach for
      // `AnomalyScore.max` **by name**: the divisor is the fingerprint.
      //
      // Three divisor shapes, because three are reachable: a `max` property
      // read (`score.max`, `outcome.max`, `value.max`); a constant whose name
      // pairs a maximum with a score (`MAX_SCORE`, `ANOMALY_SCORE_MAX`); and
      // a `FACTOR_WEIGHTS` total, which is the same quantity derived instead
      // of read.
      //
      // ## What it deliberately does NOT flag, so that it never cries wolf
      //
      // `Math.max(…)` as a divisor — a clamp, and `chart-time-axis.ts` and
      // `chart-geometry.ts` are full of them. And a division by a `max` whose
      // line says nothing about a score, because a chart axis legitimately
      // normalises a value against `bounds.max`: `MAX_HOURLY_TICKS` is
      // divided by in the shipped tree today, and a clause blind to the
      // subject would be red on an axis stride. The cost is a false negative
      // — a renormalisation written as `points / scale.max` with the word
      // `score` nowhere on the line — which is the direction that leaves a
      // reader reading rather than a check being disabled.
      const HOME = "packages/shared/src/composite-score.ts";
      const RANKED = "packages/shared/src/score-ranking.ts";

      // The anchor, and both conjuncts are the names the clause reaches for.
      // A "must find nothing" assertion over a division passes vacuously the
      // day the member it divides by is renamed.
      const home = readAnchored(resolve(REPO_ROOT, HOME));

      if (!/\breadonly max:\s*number;/u.test(home)) {
        throw new InvariantFailure(
          `${HOME} no longer declares a \`readonly max: number\` member, ` +
            "and this clause is keyed on the divisor a renormaliser reaches " +
            "for by name. Either the score stopped carrying its own maximum " +
            "— in which case `2 of 3 · max 75` is drawn from something else " +
            "and ADR 0046's reduced-factor account needs re-reading — or it " +
            "was renamed. Repoint this check in the same change.",
        );
      }

      const ranked = readAnchored(resolve(REPO_ROOT, RANKED));
      const scoreRanked = /export interface ScoreRanked\s*\{([^}]*)\}/u.exec(
        ranked,
      );

      if (!scoreRanked) {
        throw new InvariantFailure(
          `${RANKED} no longer declares \`ScoreRanked\`, which is the ` +
            "premise this check and its sibling's message both rest on: the " +
            "ranked row has no maximum to divide by.",
        );
      }

      if (/\bmax\b/u.test(withoutComments(scoreRanked[1]))) {
        throw new InvariantFailure(
          `${RANKED}'s \`ScoreRanked\` has grown a \`max\` member. That is ` +
            "the type ADR 0046 §2 kept narrow on purpose — a comparator " +
            "that wanted `score ÷ max` had nothing to divide by — and a row " +
            "carrying one makes the renormalisation a one-line edit at every " +
            "ranked surface. This check is still keyed on the division, but " +
            "the guard rail in front of it is gone.",
        );
      }

      // A `max` property read as the divisor, with `Math.max` excluded below.
      const BY_MAX = /\/\s*(?:[A-Za-z_$][\w$]*\s*(?:\?\.|\.)\s*)*max\b/u;
      const BY_MATH_MAX = /\/\s*Math\s*(?:\?\.|\.)\s*max\b/u;

      // A maximum named for the thing it bounds, and the weight total that
      // derives the same number instead of reading it.
      const BY_SCORE_MAX =
        /\/\s*(?:[A-Za-z_$][\w$]*\s*\.\s*)*(?:[A-Z0-9_]*(?:SCORE|ANOMALY)[A-Z0-9_]*MAX[A-Z0-9_]*|MAX[A-Z0-9_]*(?:SCORE|ANOMALY)[A-Z0-9_]*|[\w$]*FACTOR_WEIGHTS)\b/u;

      const SUBJECT = /score/iu;

      const offenders = [];

      for (const { path, text } of shippedSourceFiles()) {
        const file = relative(REPO_ROOT, path);
        if (file === HOME) continue;

        // Trailing comments too: a match is the failure here, so a `//
        // score / max` written in prose beside code would be a false red.
        const lines = withoutTrailingComments(text).split("\n");

        for (const [index, line] of lines.entries()) {
          const byScoreMax = BY_SCORE_MAX.test(line);
          const byMax = BY_MAX.test(line) && !BY_MATH_MAX.test(line);

          if (!byScoreMax && !(byMax && SUBJECT.test(line))) continue;

          offenders.push(
            `${file}:${String(index + 1)}\n        ${line.trim()}`,
          );
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} shipped line(s) divide a composite ` +
            "score by its own maximum:\n      " +
            offenders.join("\n      ") +
            "\n    ADR 0046 §2 refuses renormalisation for two independent " +
            "reasons and the second is the expensive one. It promotes the " +
            "WORST-COVERED securities, because a score from fewer factors " +
            "has the higher variance. And `ANOMALY_BAND_FLOORS` — " +
            "`32 / 63 / 73` — are measured quantiles of a **max-75** scale " +
            "over 34,318 scores, so a ratio scaled back to 100 invalidates " +
            "all three floors the day it ships: every band a reader sees " +
            "moves, and no figure on the screen contradicts another.\n    A " +
            "reduced-factor score means *at least this unusual, on the " +
            "evidence we have* — which is why the count AND the maximum " +
            "travel beside it rather than being folded into it. Draw the " +
            "two numbers (`61` and `max 75`); never their quotient. If what " +
            "you want is comparability, that is " +
            "`selectLargestCohort` — a partition, not a rescale.",
        );
      }
    },
  },

  {
    id: "a-var-read-resolves-to-a-declared-token",
    claim:
      "Every `var(--x)` read in a CSS Module resolves to a custom property " +
      "this product declares somewhere — a token layer, another module, or a " +
      "`setProperty` — so no rule can resolve to nothing.",
    check() {
      // **Task 5.7.6.** `styles/tokens.ts` throws at startup if a **declared**
      // token is missing from the stylesheet, and that is the only mechanism
      // this product has had in this direction. It is keyed on `TOKEN_NAMES`,
      // which is a **list**, and two of Epic 5's five ambers —
      // `--service-degraded` and `--provenance-synthetic` — are not in it
      // (verified 2026-10-29). So the throw does not reach them, and the
      // failure it cannot see is the one that matters: a `var()` naming a
      // property nothing declares is **invalid at computed-value time**, so
      // the declaration is dropped and the property takes its inherited or
      // initial value. A marker's fill becomes `transparent`; an ink becomes
      // whatever it inherited; `background: var(--service-degraded)` paints
      // nothing at all. Nothing in `pnpm verify` can see any of it — jsdom
      // applies no stylesheet, no test in this product asserts a colour
      // (structurally: `getTokens()` throws in the test environment), and axe
      // reads a DOM.
      //
      // ## Why this rather than two more names in `TOKEN_NAMES`
      //
      // Because the list is the defect. `TOKEN_NAMES` is maintained by hand
      // and names what a reader has to **read in JavaScript**, which is a
      // different and much smaller set than what the stylesheets **spend** —
      // so the two sets drift, in the direction of the list. Epic 6 adds a
      // topology palette and Epic 9 a filings surface; each is a tranche of
      // new properties and new consumers, and nobody adding one is obliged to
      // touch a TypeScript array. This is keyed on the **read** instead, so a
      // new token is covered by being spent and a renamed one is caught by
      // the consumer left behind.
      //
      // Proved rather than argued: with `--service-degraded` renamed to
      // `--service-degraded-ink` in `market.css` and three consumers left
      // reading the old name — one of them a `background` — the run reported
      // `76 invariants hold.` **Writing it found a live defect**:
      // `SourceNote.module.css`' `.live` read `--color-ink-secondary`, which
      // this product has never declared (the token is `--ink-secondary`, used
      // six times in that same file). It is invisible today only by luck —
      // `.note` sets the same ink and `.live` inherits it — which is the
      // shape `a-compose-never-carries-an-override` also found twice: a rule
      // that is **there**, reads correctly, and does nothing.
      //
      // ## Three declaration sources, and a fallback is not a defect
      //
      // A property is declared if a token layer declares it, if any module
      // declares it — four do, and two of those are set by a **parent**
      // component for a child's module to read (`--marker-color`,
      // `--metric-columns`), which is this product's idiom and not a smell —
      // or if a component publishes it with `setProperty`, which is how
      // `--sticky-footer-height` exists. And a read supplying a **fallback**
      // is exempt, because it resolves to the fallback: there is one in the
      // tree and it is the JS-published one, read before the effect that
      // publishes it has run.
      //
      // ## What it does not hold
      //
      // Reads inside `styles/*.css` itself, where a token legitimately
      // resolves another token, and reads assembled in JavaScript
      // (`var(${name})`), which a grep cannot follow. The corpus is the
      // modules because that is where a component spends a token, and it is
      // **derived** — a new module is in it by existing.
      const frontend = resolve(REPO_ROOT, "apps/frontend/src");
      const files = sourceFilesUnder(frontend);

      const modules = files.filter(({ path }) => path.endsWith(".module.css"));

      if (modules.length === 0) {
        throw new InvariantFailure(
          "No `.module.css` files under apps/frontend/src — have they moved?",
        );
      }

      const DECLARATION = /(--[\w-]+)\s*:/gu;

      const declared = new Set();

      // The token layers, and every module — the second because a parent
      // component declaring a property for a child's module to read is this
      // product's own idiom.
      for (const { path, text } of files) {
        if (
          !/[/\\]styles[/\\][^/\\]+\.css$/u.test(path) &&
          !path.endsWith(".module.css")
        ) {
          continue;
        }

        for (const match of text
          .replace(/\/\*[\s\S]*?\*\//gu, "")
          .matchAll(DECLARATION)) {
          declared.add(match[1]);
        }
      }

      // And anything a component publishes on an element at runtime.
      for (const { path, text } of files) {
        if (!/\.tsx?$/u.test(path)) continue;

        for (const match of text.matchAll(
          /setProperty\(\s*["'`](--[\w-]+)["'`]/gu,
        )) {
          declared.add(match[1]);
        }
      }

      // The anchor, and it is keyed on the READS rather than on the
      // declarations, because that is the direction that fails quietly: a
      // regex that stops matching `var(` reports a clean tree, while a token
      // layer that stops parsing reports a hundred offenders. Two conjuncts
      // — a floor taken from the tree as it stands (107 distinct names read
      // on 2026-10-29), and two named tokens every page spends, so a pattern
      // that half-works is loud.
      const READ = /var\(\s*(--[\w-]+)\s*([,)])/gu;

      const reads = [];

      for (const { path, text } of modules) {
        // Comments blanked rather than removed, newlines kept, so the line
        // number in the failure message is the line in the file — a reported
        // position that is off by the length of the file's prose is a
        // message that sends a reader to the wrong rule.
        const body = text.replace(/\/\*[\s\S]*?\*\//gu, (comment) =>
          comment.replace(/[^\n]/gu, " "),
        );

        for (const match of body.matchAll(READ)) {
          const before = body.slice(0, match.index ?? 0);
          reads.push({
            path,
            name: match[1],
            fallback: match[2] === ",",
            line: before.split("\n").length,
          });
        }
      }

      const names = new Set(reads.map((read) => read.name));

      if (names.size < 80) {
        throw new InvariantFailure(
          `Only ${String(names.size)} distinct custom properties are read ` +
            "across apps/frontend/src' CSS Modules, against 107 when this " +
            "check was written and a floor of 80. The modules do not spend " +
            "fewer tokens than they did, so this is the read pattern having " +
            "stopped matching — and a `var()` pattern that matches nothing " +
            "reports a clean tree. Repoint it in the same change.",
        );
      }

      for (const anchor of ["--ink-secondary", "--space-8"]) {
        if (!names.has(anchor)) {
          throw new InvariantFailure(
            `No CSS Module reads \`${anchor}\`, which every page in this ` +
              "product spends. Either the token was renamed — in which case " +
              "this check's own anchor needs moving with it — or the read " +
              "pattern only half-works, which is indistinguishable from a " +
              "tree that holds.",
          );
        }
      }

      const offenders = reads
        .filter((read) => !read.fallback && !declared.has(read.name))
        .map(
          (read) =>
            `${relative(REPO_ROOT, read.path)}:${String(read.line)}  ` +
            `var(${read.name})`,
        );

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} \`var()\` read(s) name a custom ` +
            "property nothing declares:\n      " +
            offenders.join("\n      ") +
            "\n    An undeclared `var()` is invalid at computed-value time, " +
            "so the whole declaration is DROPPED and the property takes its " +
            "inherited or initial value — a fill becomes `transparent`, an " +
            "ink becomes whatever it inherited, and the rule sits in the " +
            "file reading correctly. Nothing else in `pnpm verify` can see " +
            "it: `styles/tokens.ts` throws only for the names in its own " +
            "`TOKEN_NAMES` list, jsdom applies no stylesheet, and a test " +
            "cannot assert a colour at all.\n    Declare it in the layer " +
            "that owns the meaning (`tokens.css` → `brand.css` → " +
            "`market.css`), or spell the name the layer already uses. If it " +
            "is published at runtime, publish it with `setProperty` and " +
            "give the read a fallback.",
        );
      }
    },
  },

  {
    id: "an-arrival-mark-is-keyed-on-the-arrival",
    claim:
      "Every arrival mark in this product is keyed on `arrivalKey`'s or " +
      "`observationIdentity`'s answer — the observation's own content — and " +
      "never on a figure.",
    check() {
      // **Task 5.7.6, and it is Story 5.4's AC 6 given a holder.** The
      // criterion is *the arrival disc keeps its shipped meaning and is not
      // re-pointed at the figure*; it was mentioned by number nowhere in its
      // own story's directory, and the only instrument was a grep over one
      // file.
      //
      // ## The defect class, which this repository has met three times
      //
      // The disc means **a bar arrived for this security**, and it has been
      // decided three times that it does not mean *this number changed* —
      // `▲` already says that (Task 3.4.4, the motion vocabulary: *work in
      // progress LOOPS, a state PERSISTS, a fact arriving DECAYS*). Task
      // 3.4.6 then moved the key off `startsAt` onto the observation's
      // **content**, because §7.8 measured 14 revisions in one session of
      // which **three changed the close** — so a figure could move with
      // nothing marking it, the exact inverse of the decision.
      //
      // Keyed on a figure, the mark is wrong in both directions at once and
      // **neither direction is visible on screen**: a revision that corrects
      // a bar without changing the figure draws no mark, and a re-ranking,
      // re-render or basis change that moves the figure with no bar behind it
      // draws one. A reader cannot tell a mark that lied from a quiet minute.
      //
      // **And since Task 5.6.7 it is cheaper to write than when the AC was
      // drafted**: the score is the `Unusual activity` row's ONLY figure, so
      // `arrival: String(row.score)` is the shortest thing an author reaches
      // for, and it type-checks — the key is a `string | undefined`, which is
      // what makes a React `key` restart the decay.
      //
      // ## The corpus is every shipped file, and that is the load-bearing part
      //
      // A region is a directory by this repository's convention, so a
      // directory list is green on the file the next story writes — which is
      // not a hypothesis: the first `one-home-for-imperative-navigation` was
      // four tokens over the four directories that draw rows and passed on
      // Epic 5's new one. Proved again here (Task 5.7.6): the draft keyed on
      // the four row-drawing directories plus `src/market/` reported `78
      // invariants hold.` against
      // `apps/frontend/src/components/AnomalyHistory/AnomalyHistory.tsx`
      // holding `arrival: String(row.score)` — the region Epic 5 defers and
      // somebody writes next.
      //
      // ## Two clauses, because there are two ways to key one
      //
      // The **assignment** — a producer's `arrival:` property or a JSX
      // `arrival={…}` — and the **hook**, `useArrival`, which
      // `SecurityIdentity` needs because it must survive the route changing
      // symbol underneath it without re-mounting. A clause on the assignment
      // alone is green on `useArrival(symbol, String(price), …)`.
      //
      // Forwarding is permitted and has to be: `arrival={row.arrival}` and
      // `arrival={arrival}` are the shipped shape at every drawing site, and
      // the value they pass came from the producer this check already read.
      // So what is refused is an arrival **minted** from anything but the one
      // producer — which is the operation, and the thing a re-implementer
      // cannot avoid.
      const HOME = "apps/frontend/src/market/arrival.ts";

      const home = readAnchored(resolve(REPO_ROOT, HOME));

      if (
        !/export function arrivalKey\(/u.test(home) ||
        !/export const observationIdentity/u.test(home)
      ) {
        throw new InvariantFailure(
          `${HOME} no longer declares both \`arrivalKey\` and ` +
            "`observationIdentity`, which are the two names this clause " +
            "permits. Either the one home for *what counts as an arrival* " +
            "has moved — and the vocabulary now has two policies that agree " +
            "today and disagree invisibly, which is the shape Task 3.5.2 " +
            "removed from the subscription — or they were renamed. Repoint " +
            "this check in the same change.",
        );
      }

      // The minters, and a forwarding of a value already minted.
      const KEYED = /\barrivalKey\s*\(|\bobservationIdentity\s*\(/u;
      const FORWARDED = /^[\w$]+(?:\??\.[\w$]+)*$/u;

      const offenders = [];
      let assignments = 0;
      let hooks = 0;
      let markBurstCalls = 0;

      for (const { path, text } of shippedSourceFiles()) {
        const file = relative(REPO_ROOT, path);
        if (file === HOME) continue;

        // An `arrival:` property or an `arrival={…}` prop, and the expression
        // it is given. A JSX prop's value may run over several lines — every
        // shipped one does, because `arrivalKey` takes two arguments — so the
        // window runs to the end of the statement rather than the line.
        for (const match of text.matchAll(
          /(?<![\w$.])arrival(?::|=\{)([^;}\n]*)/gu,
        )) {
          const value = (match[1] ?? "").trim();
          const index = match.index ?? 0;
          const before = text.slice(Math.max(0, index - 12), index);

          // A TYPE is not an assignment. `readonly arrival: string |
          // undefined` is the prop's declaration at four drawing sites, and a
          // check that read it as a keying would be red on correct code.
          if (/readonly\s+$/u.test(before)) continue;
          if (/^(?:string|number|boolean|undefined|null)\b/u.test(value)) {
            continue;
          }

          assignments += 1;

          if (KEYED.test(value)) continue;
          if (FORWARDED.test(value) && /arrival$/iu.test(value)) continue;

          offenders.push(
            `${file}:${String(text.slice(0, index).split("\n").length)}  ` +
              `arrival ← ${value === "" ? "(nothing on this line)" : value}`,
          );
        }

        // And the hook, whose second argument is the key. Read to the call's
        // own closing paren rather than to a fixed window, so a call
        // reformatted over four lines is still one expression.
        for (const match of text.matchAll(/\buseArrival\s*\(/gu)) {
          const from = (match.index ?? 0) + match[0].length;
          let depth = 1;
          let at = from;

          while (at < text.length && depth > 0) {
            const character = text[at];
            if (character === "(") depth += 1;
            else if (character === ")") depth -= 1;
            at += 1;
          }

          const argumentList = text.slice(from, at - 1);

          // A declaration is not a call.
          if (
            /\bfunction\s+$/u.test(
              text.slice(
                Math.max(0, (match.index ?? 0) - 20),
                match.index ?? 0,
              ),
            )
          ) {
            continue;
          }

          hooks += 1;

          if (KEYED.test(argumentList)) continue;

          offenders.push(
            `${file}:${String(text.slice(0, match.index ?? 0).split("\n").length)}  ` +
              `useArrival(${argumentList.replace(/\s+/gu, " ").trim()})`,
          );
        }

        // **And the canvas renderer's own verb — Task 6.7.4, widening this
        // SAME check (not a second, parallel one) to see the one call site
        // neither clause above can: `TopologyRenderer.markBurst()` takes no
        // argument to key at all.** What decides whether a call means *an
        // arrival* is the EFFECT that makes it, not a value passed in — so
        // this reads FORWARD from each call to that effect's own closing
        // `}, [deps])` rather than to an argument list, and requires
        // `observations` in it. The defect this is written against is the
        // one the next author would actually reach for: re-pointing the
        // effect at `overview` (the aggregate the gateway recomputes up to
        // sixteen times a minute whether or not a price moved,
        // `sameLiveFeedView`'s own docblock) rather than at `observations`
        // (which changes reference only when a bar genuinely arrived,
        // Task 6.7.2's own finding) — keying the mark on the SCORE's own
        // recompute rather than on the arrival, the identical shape the
        // other two clauses forbid for a value.
        // **Excluding the renderer's own component file's single call.**
        // `MarketTopology.tsx` contains exactly one —
        // `markBurst: () => renderer.current?.markBurst()` inside
        // `MarketTopologyHandle`'s own `useImperativeHandle` factory — which
        // FORWARDS the verb and carries no arrival decision of its own, the
        // same reason `resetView`'s identical shape beside it is never
        // asked to be keyed on anything. The decision lives at the CALLER,
        // which is what this loop is for.
        const isRendererOwnForwarder =
          file ===
          "apps/frontend/src/components/MarketTopology/MarketTopology.tsx";

        for (const match of text.matchAll(/\.markBurst\s*\(\s*\)/gu)) {
          if (isRendererOwnForwarder) continue;

          const from = (match.index ?? 0) + match[0].length;
          // A window rather than a full parse: every shipped call site is
          // the last statement in its effect, so the effect's own closing
          // `}, [...])` is close by. 400 characters is generous against the
          // shipped call (under 40).
          const after = text.slice(from, from + 400);
          const deps = /\}\s*,\s*\[([^\]]*)\]\s*\)/u.exec(after);

          markBurstCalls += 1;

          if (deps !== null && /\bobservations\b/u.test(deps[1])) continue;

          offenders.push(
            `${file}:${String(text.slice(0, match.index ?? 0).split("\n").length)}  ` +
              "markBurst() called from an effect whose own dependency " +
              `array is ${deps === null ? "unreadable from here" : `[${deps[1].trim()}]`} ` +
              '— expected "observations" in it.',
          );
        }
      }

      // The anchor, and both counts are taken from the tree as it stands
      // (2026-10-29: eleven assignments across five surfaces and their four
      // producers, and one hook). A "must find nothing" clause over a
      // property name passes vacuously the day the property is renamed, and
      // the mark would then be keyed on anything at all with this check
      // reporting a clean tree.
      if (assignments < 8) {
        throw new InvariantFailure(
          `Only ${String(assignments)} arrival assignment(s) across the ` +
            "three shipped trees, against eleven when this check was " +
            "written and a floor of eight. Either the mark has left several " +
            "surfaces — in which case a decided piece of the motion " +
            "vocabulary has gone quiet — or the property was renamed and " +
            "this pattern no longer sees it.",
        );
      }

      if (hooks === 0) {
        throw new InvariantFailure(
          "No shipped file calls `useArrival`, and this check's second " +
            "clause has nothing to say. `SecurityIdentity` needs the hook " +
            "rather than the pure function because it must survive the " +
            "route changing symbol underneath it without re-mounting — so " +
            "either that surface stopped marking arrivals, or the hook was " +
            "renamed.",
        );
      }

      if (markBurstCalls === 0) {
        throw new InvariantFailure(
          "No shipped file calls `.markBurst()`, and this check's third " +
            "clause (Task 6.7.4) has nothing to say. Either the topology's " +
            "graph-level live-update mark stopped firing from anywhere, or " +
            "the method was renamed — repoint this check in the same " +
            "change rather than let it pass on an empty corpus.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} arrival mark(s) are keyed on ` +
            "something other than the arrival:\n      " +
            offenders.join("\n      ") +
            "\n    The disc means **a bar arrived for this security**, which " +
            "is a decision taken three times and never *this number " +
            "changed* — the `▲` already says that. Key it on " +
            `\`arrivalKey(bar, fromSnapshot)\` from ${HOME}, whose identity ` +
            "is the observation's own content " +
            "(`startsAt:close:volume`).\n    Keyed on a figure it is wrong " +
            "in both directions and neither is visible on screen: a " +
            "revision that corrects a bar without moving the figure draws " +
            "NO mark — §7.8 measured 14 revisions in one session, three of " +
            "them changing the close — and a re-render, a re-ranking or a " +
            "basis change that moves the figure with no bar behind it draws " +
            "one. A snapshot is not an arrival either, which is why " +
            "`fromSnapshot` is a parameter rather than an inference: without " +
            "it, 518 marks fire on first paint.",
        );
      }
    },
  },

  {
    id: "no-random-in-the-shared-model",
    claim:
      "No shipped file in `packages/shared/src` reaches a random source — " +
      "not `Math.random`, not a `random` lifted off `Math`, not `crypto`'s " +
      "generators — so a layout, a comparator or a score in the package both " +
      "processes share is a function of its input and nothing else.",
    check() {
      // **Task 6.1.1, and `Math.random()` was unguarded ANYWHERE in this
      // repository until this clause existed.**
      //
      // Story 6.1's acceptance criterion 3 wants the topology layout
      // deterministic and reproducible, and names this as the likeliest real
      // non-determinism source for a layout. It is not a hypothetical: the
      // first thing a reader reaches for when two nodes look too close
      // together on one screen is a jitter, and a jitter is three characters
      // of `random`.
      //
      // ## Why a random source in THIS package is a decision and not a taste
      //
      // Three independent consequences, and none of them is visible on screen:
      //
      //   1. **The renderer comparison stops measuring drawing.** Story 6.1
      //      compares Sigma.js against a hand-rolled Canvas2D renderer on
      //      frame rate at the real 516-node graph. Both read ONE layout, so a
      //      difference is the renderer — and a layout that answers
      //      differently each call makes the two candidates draw two different
      //      pictures, which is exactly the confound the story's shaping found
      //      in a force-directed layout.
      //   2. **Epic 7 answers from the server and the browser draws.** The
      //      model and the layout are in `packages/shared` precisely so
      //      `get_related_securities` and `highlight_graph_nodes` can read
      //      positions server-side. A random layout means the coordinates the
      //      tool reasons about are **not** the coordinates on screen, and the
      //      highlight lands on the wrong node with no error anywhere.
      //   3. **Every test over it becomes its own fixture.** A jittered layout
      //      still places every node once, still clears the footprint, still
      //      bounds correctly — all of this task's structural assertions stay
      //      green — and the one assertion that would catch it, deep equality
      //      of two runs, is the one a re-implementer removes first because it
      //      looks like a tautology.
      //
      // ## The clause is the READ, in four shapes, because the obvious one is
      // ## avoidable by accident
      //
      // **Proved rather than argued (Task 6.1.1).** A first draft keyed on the
      // literal `Math.random` was green on this plant, live in
      // `topology-layout.ts`:
      //
      //     const { random } = Math;
      //     const jitter = (): number => (random() - 0.5) * 2;
      //
      // The run reported `79 invariants hold.`, with `pnpm lint` and all 22
      // topology tests green beside it. Nothing about that destructure is
      // exotic — it is what a reader writes when the call appears twice — so
      // the clause covers a member read, a computed member read, a `random`
      // lifted off `Math` by destructuring or assignment, and `crypto`'s
      // generators, which are the other way to the same place.
      //
      // ## What it deliberately does NOT flag, so that it never cries wolf
      //
      // **The word `random` on its own.** A `random` passed IN as a parameter
      // is a determinism *seam* rather than a leak — the caller owns the
      // source and a test furnishes a fixed one, which is exactly what
      // `apps/backend/src/retry-provider.ts` does with
      // `random: policy.random ?? Math.random`. That file is outside this
      // corpus on purpose: a backend jitter on a retry schedule is correct,
      // and the claim here is about the package a Fastify server and a browser
      // SHARE. Widening this to `apps/backend` would be a different claim
      // needing a different argument.
      //
      // And a mention in prose: a match is the failure here, so trailing
      // comments are stripped as well as whole-line ones, which is the
      // `a-factor-reads-no-clock` asymmetry for the same reason.
      const CORPUS = "packages/shared/src";

      // The two modules this clause was written for. **The anchor, and it is
      // named rather than counted**: `sourceFilesUnder` already throws on an
      // empty directory, so the failure that would make this check silent is
      // not the corpus vanishing — it is the LAYOUT moving out of the shared
      // package, at which point this check passes over a tree that no longer
      // contains the thing it is about.
      const NAMED = ["topology.ts", "topology-layout.ts"];

      const files = sourceFilesUnder(resolve(REPO_ROOT, CORPUS)).filter(
        ({ path }) => !/\.test\.ts$/u.test(path),
      );

      const present = files.map(({ path }) => basename(path));
      const missing = NAMED.filter((name) => !present.includes(name));

      if (missing.length > 0) {
        throw new InvariantFailure(
          `${CORPUS} no longer holds ${missing.join(", ")}, which is what ` +
            "this clause was written for: a closed-form layout whose " +
            "determinism is a property of the function rather than of a " +
            "seed. Either the model and the layout left this package — in " +
            "which case this check is now passing over a tree that does not " +
            "contain its subject, and the two renderer candidates are no " +
            "longer reading one layout — or they were renamed. Repoint it in " +
            "the same change.",
        );
      }

      // Four shapes, and every one of them is a read of a random source.
      const SHAPES = [
        // `Math.random`, `Math?.random` — the one a first draft catches.
        {
          as: "Math.random",
          pattern: /\bMath\s*(?:\?\.|\.)\s*random\b/u,
        },
        // `Math["random"]` — the same read, spelled past a name-based grep.
        {
          as: 'Math["random"]',
          pattern: /\bMath\s*(?:\?\.)?\s*\[\s*["']random["']\s*\]/u,
        },
        // `const { random } = Math` and `const r = Math.random` — the read
        // moved one line away from its call, which is THE PLANT above.
        {
          as: "a `random` lifted off `Math`",
          pattern: /\{[^{}]*\brandom\b[^{}]*\}\s*=\s*Math\b/u,
        },
        // The other way to the same place. `crypto.randomUUID()` in a layout
        // is a key nobody can reproduce; `getRandomValues` is a jitter.
        {
          as: "a `crypto` generator",
          pattern:
            /\b(?:crypto\s*(?:\?\.|\.)\s*)?(?:getRandomValues|randomUUID|randomBytes|randomInt|randomFillSync)\s*\(/u,
        },
      ];

      const offenders = [];

      for (const { path, text } of files) {
        const file = relative(REPO_ROOT, path);

        // Comments BLANKED rather than removed, newlines kept, so the line
        // number reported is the line in the file. `withoutComments` deletes
        // whole lines, and this repository writes more prose than code — a
        // position taken after the cut sends a reader a hundred lines short of
        // the defect, which is `a-factor-reads-no-clock`' own finding.
        const lines = text
          .replace(/\/\*[\s\S]*?\*\//gu, (comment) =>
            comment.replace(/[^\n]/gu, " "),
          )
          .replace(/(^|[^:])\/\/[^\n]*/gu, "$1")
          .split("\n");

        for (const [index, line] of lines.entries()) {
          const shape = SHAPES.find(({ pattern }) => pattern.test(line));
          if (shape === undefined) continue;

          offenders.push(
            `${file}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
          );
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} shipped line(s) in \`${CORPUS}\` ` +
            "read a random source:\n      " +
            offenders.join("\n      ") +
            "\n    This is the package a Fastify server and a browser SHARE, " +
            "and a function in it that answers differently each call breaks " +
            "three things none of which is visible on screen. Story 6.1's " +
            "two renderer candidates stop comparing drawing and start " +
            "comparing two different pictures. Epic 7's " +
            "`highlight_graph_nodes` reasons about server-side coordinates " +
            "that are not the ones a reader is looking at, so the highlight " +
            "lands on the wrong node with no error raised. And every " +
            "structural assertion over the layout stays green — a jittered " +
            "layout still places every node once, still clears the " +
            "footprint, still bounds correctly.\n    If what you want is a " +
            "jitter, it is not random: derive it from the datum, which is " +
            "what `TOPOLOGY_GOLDEN_ANGLE` keyed on a stable sort by `symbol` " +
            "already is. If what you genuinely need is a random source, take " +
            "it as a PARAMETER from the caller — " +
            "`apps/backend/src/retry-provider.ts`' `random: policy.random ?? " +
            "Math.random`, deliberately outside this corpus — so a test can " +
            "furnish a fixed one and the seam is visible in the signature.",
        );
      }
    },
  },
  {
    id: "no-renderer-type-in-the-graph-model",
    claim:
      "Nothing the market-topology model reaches names a renderer — no " +
      "`sigma` or `graphology`, no canvas, WebGL or DOM host type, no colour " +
      "literal and no `var(--token)` read — so the graph and its layout are " +
      "domain data and the renderer is a reader of them.",
    check() {
      // **Task 6.1.1, Story 6.1's acceptance criterion 2.**
      //
      // ## Why this is a decision and not a taste
      //
      // `packages/shared` is consumed by a **Fastify server**. Candidate A of
      // Story 6.1's renderer comparison is Sigma.js + graphology, and
      // graphology is a browser-oriented *mutable* structure — so a model
      // typed in terms of it would (a) put a mutable graph in a process that
      // serves HTTP, (b) make Epic 7's `get_related_securities` and
      // `highlight_graph_nodes` depend on a drawing library to answer a
      // question about the market, and (c) **decide the renderer comparison
      // before it is run**, by making one candidate the model's own
      // vocabulary. The third is the expensive one: the measurement is
      // supposed to decide, *even against §27's stated WebGL intent*, and a
      // model that names one candidate has already voted.
      //
      // Colour is the second half and has its own settled rule.
      // `VISUAL-LANGUAGE.md`'s chain is **canvas → `VISUAL-LANGUAGE.md` →
      // `tokens.css` → components**, and `ANOMALY_BANDS`' own note draws the
      // line this clause enforces one package over: *the words are domain, the
      // `--anomaly-*` and `--price-*` tokens that present them are not and
      // have no business in a package a Fastify server consumes.* A `#1a1a1a`
      // here is outside the chain entirely — it answers to no canvas, fails no
      // contrast measurement, and is invisible to
      // `a-var-read-resolves-to-a-declared-token`, which reads CSS Modules.
      // A `var(--chart-volume)` string is worse rather than better: it is a
      // token read smuggled into a package with no stylesheet, where it
      // resolves to nothing at all.
      //
      // ## The corpus is the model's own import CLOSURE, never a glob
      //
      // **Proved rather than argued (Task 6.1.1).** The commissioning task
      // specified the corpus as `packages/shared/src/topology*.ts`. That glob
      // is green on the file Story 6.3 would write — a marks module named for
      // what it does rather than for the epic it belongs to:
      //
      //     // packages/shared/src/graph-marks.ts
      //     export interface GraphMark {
      //       readonly fill: string;
      //       readonly host: HTMLElement | null;
      //     }
      //     export const SECTOR_MARKS = {
      //       technology: { fill: "#1a1a1a", host: null }, …
      //     };
      //
      // imported by `topology.ts`. With that live in the tree the glob version
      // reported `80 invariants hold.` This repository has the lesson
      // already — four consecutive guards in one story shipped green on the
      // exact defect they forbade, one of them because its corpus was a
      // hard-coded file list — so the clause a re-implementer **cannot avoid**
      // is not the filename, it is that the model has to **import** whatever
      // it uses. The corpus is therefore the transitive closure of
      // `./`-relative imports from the two model modules, and a new file is
      // in it by being reachable.
      //
      // ## What it deliberately does NOT flag, so that it never cries wolf
      //
      // **Comments**, which is why the text is stripped: `topology.ts`'
      // docblock names graphology and `HTMLElement` in as many words, as the
      // argument for why they are absent, and `index.ts`' barrel comment does
      // the same. A check that a prose explanation of the prohibition can trip
      // is a check nobody can keep green.
      //
      // **A hex literal that is not a colour.** The pattern requires 3, 4, 6
      // or 8 hex digits — the CSS colour lengths — so a `0x` bitmask or a
      // `#1` is silent. The residual cost is a false positive on a `#`-prefixed
      // six-hex-digit identifier that means something else, which this
      // package has none of, and the direction that leaves is a reader reading
      // one line rather than a check being switched off.
      //
      // **`apps/frontend/src/topology/`.** That tree is where the renderer
      // belongs, and the frontend's own boundary is an
      // `eslint.config.mjs` `no-restricted-imports` entry rather than this.
      // Story 6.1's AC 6 wants a colour-literal clause over the **renderer's**
      // corpus; that is a different claim over a different tree, and it is
      // that story's to write once the renderer exists.
      const SEEDS = ["topology.ts", "topology-layout.ts"];
      const DIRECTORY = resolve(REPO_ROOT, "packages/shared/src");

      const all = new Map(
        sourceFilesUnder(DIRECTORY).map(({ path, text }) => [
          basename(path),
          { path, text },
        ]),
      );

      const missing = SEEDS.filter((name) => !all.has(name));

      if (missing.length > 0) {
        throw new InvariantFailure(
          `packages/shared/src no longer holds ${missing.join(", ")}, which ` +
            "are the seeds this check walks from. Either the graph model left " +
            "this package — in which case Story 6.1's acceptance criterion 2 " +
            "needs re-reading, because the model being here is what lets a " +
            "Fastify server answer questions about the graph — or it was " +
            "renamed. Repoint the seeds in the same change.",
        );
      }

      // The closure. Every `./`-relative specifier, `import type` included:
      // a renderer type arrives through a type-only import exactly as easily
      // as through a value one, and more quietly.
      const corpus = new Map();
      const queue = [...SEEDS];

      while (queue.length > 0) {
        const name = queue.shift();
        if (name === undefined || corpus.has(name)) continue;

        const entry = all.get(name);
        if (entry === undefined) continue;

        corpus.set(name, entry);

        for (const match of withoutComments(entry.text).matchAll(
          /from\s+"\.\/([\w.-]+)\.js"/gu,
        )) {
          queue.push(`${match[1]}.ts`);
        }
      }

      // **The anchor, and it is the one that matters.** A closure that
      // collapses back to the seeds is the naive glob wearing this check's
      // name: the import pattern broken, or the specifiers rewritten to
      // something it cannot see. Either way the file the next story adds
      // stops being in the corpus, which is precisely the failure this clause
      // was written to fix — and it reads exactly like a pass.
      const reached = [...corpus.keys()].filter(
        (name) => !SEEDS.includes(name),
      );

      if (reached.length === 0) {
        throw new InvariantFailure(
          "The graph model's import closure resolved to its two seeds and " +
            "nothing else, and this check needs it to reach further. " +
            "`topology.ts` imports `security.ts` and `ticker.ts` today, so " +
            "either those imports moved to a bare specifier this pattern " +
            "cannot follow, or the walk is broken. A closure that collapses " +
            "to the seeds is the `topology*.ts` glob this clause replaced — " +
            "which was measured green on a `HTMLElement` and a `#1a1a1a` " +
            "live in a module `topology.ts` imported.",
        );
      }

      const FORBIDDEN = [
        // The two libraries by name, and `sigma` as a whole word so a
        // `Sigma`-prefixed identifier is caught while `six-sigma` prose is
        // not (prose is stripped anyway).
        { as: "a renderer library", pattern: /\b(?:sigma|graphology)\b/iu },
        // The drawing surfaces. `canvas` covers `HTMLCanvasElement`,
        // `OffscreenCanvas` and a `canvas` field; `getContext` is the call
        // that obtains one either way.
        {
          as: "a drawing surface",
          pattern:
            /\bcanvas\b|\bwebgl\d?\b|\bgetContext\b|\bOffscreenCanvas\b/iu,
        },
        // A DOM or viewport host. A pixel is a fact about a viewport, and
        // `ResizeObserver` is how the frontend learns one — which is exactly
        // the knowledge this package must not have.
        {
          as: "a DOM or viewport host",
          pattern:
            /\bHTML[A-Z]\w*Element\b|\bHTMLElement\b|\bResizeObserver\b|\bdevicePixelRatio\b|\bCSSStyle\w*\b|\bgetComputedStyle\b/u,
        },
        // A colour, in every spelling this product's stylesheets use. The hex
        // lengths are the CSS ones, so a bitmask is silent.
        {
          as: "a colour literal",
          pattern:
            /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b|\brgba?\s*\(|\bhsla?\s*\(|\bcolor-mix\s*\(/u,
        },
        // A token read, which is worse than a literal rather than better:
        // this package has no stylesheet, so it resolves to nothing.
        { as: "a `var(--token)` read", pattern: /\bvar\(\s*--/u },
      ];

      const offenders = [];

      for (const [name, { path, text }] of corpus) {
        const file = relative(REPO_ROOT, path);
        if (/\.test\.ts$/u.test(name)) continue;

        // Blanked rather than removed, so the reported line is the line in
        // the file. `topology.ts` discusses graphology and `HTMLElement` at
        // length in its own docblock, 40 lines above any code.
        const lines = text
          .replace(/\/\*[\s\S]*?\*\//gu, (comment) =>
            comment.replace(/[^\n]/gu, " "),
          )
          .replace(/(^|[^:])\/\/[^\n]*/gu, "$1")
          .split("\n");

        for (const [index, line] of lines.entries()) {
          const shape = FORBIDDEN.find(({ pattern }) => pattern.test(line));
          if (shape === undefined) continue;

          offenders.push(
            `${file}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
          );
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) reachable from the graph ` +
            `model name a renderer concern (${String(corpus.size)} ` +
            "module(s) in the closure):\n      " +
            offenders.join("\n      ") +
            "\n    `packages/shared` is consumed by a Fastify server, so a " +
            "model typed in terms of a drawing library puts a mutable " +
            "browser structure in a process that serves HTTP — and it " +
            "decides Story 6.1's renderer comparison before it is run, by " +
            "making one candidate the model's own vocabulary. The " +
            "measurement is supposed to decide, even against " +
            "`PRODUCT_SPEC.md` §27's stated WebGL intent.\n    A colour is " +
            "the other half and has its own settled chain: canvas → " +
            "`VISUAL-LANGUAGE.md` → `tokens.css` → components. A hex literal " +
            "here answers to no canvas, fails no contrast measurement, and " +
            "is invisible to `a-var-read-resolves-to-a-declared-token`, " +
            "which reads CSS Modules — while a `var(--token)` string is " +
            "worse, because this package has no stylesheet and it resolves " +
            "to nothing at all.\n    The node's domain facts are `symbol`, " +
            "`label`, `kind` and `cluster`; shape, size and hue are the " +
            "renderer's, under `apps/frontend/src/topology/`, which is where " +
            "this belongs.",
        );
      }
    },
  },
  {
    id: "no-second-affordance-on-a-topology-node",
    claim:
      "A node in the market topology has exactly ONE activatable thing — the " +
      "readout plate's ticker anchor. No `Investigate` control and no second " +
      "affordance exists anywhere under `apps/frontend/src/topology/` or " +
      "`apps/frontend/src/components/MarketTopology/`.",
    check() {
      // **Task 6.4.2, Story 6.4's acceptance criterion 6.**
      //
      // ## Why this is a check rather than a sentence in a document
      //
      // AC 6 is a NEGATIVE — *no second affordance exists on a node* — and an
      // unwritable one as stated, because "affordance" has no spelling a grep
      // can look for. The task splits it into three bounded claims: an
      // enumeration of the region's controls (`MarketTopology.test.tsx`), a
      // determinism assertion on activating the one anchor
      // (`overview-market-topology-hover.spec.ts`), and this — the one that
      // can see the thing the other two cannot, which is a control somebody
      // ADDS later.
      //
      // The word is `Investigate` because that is the specific temptation:
      // Epic 7 is the deterministic-investigations epic, Epic 10 makes it
      // agentic, and a graph node is the most natural place in this product to
      // hang *investigate this* off. Epic 5's own Gate 1 settled exactly this
      // question for a list row and the same reasoning governs a node: a
      // reader who can activate two things on one mark has to choose before
      // they know what either does, and on a canvas — where there is no DOM
      // element to focus and no second tab stop to reach — a second affordance
      // cannot be reached by keyboard at all.
      //
      // ## The clause a re-implementer cannot avoid
      //
      // `/investigat/i` rather than a shape. Not `<button`, not `onClick`,
      // not `role="button"`: those are spellings of an implementation and a
      // second affordance can be any of them or none. Whatever gets built,
      // **it has to be named**, and in this product's vocabulary the name is
      // this word — `Investigate`, `onInvestigate`, `investigate(`,
      // `startInvestigation` all contain it. A control named something else
      // entirely escapes, which is why this is one of three claims and not
      // the only one: the enumeration test catches an unnamed control by
      // COUNTING, and this catches a named one by reading.
      //
      // ## Both directories, and comments stripped
      //
      // Two trees, because the surface is split across them by this
      // repository's own convention — the renderer and its interaction under
      // `topology/`, the component and its plate under
      // `components/MarketTopology/`. A check over one would be green on the
      // other, and `onSelect`'s handler lives in the component while the click
      // that produces it lives in the renderer, so a plausible author of an
      // `Investigate` control could reach for either.
      //
      // Comments are stripped for `no-renderer-type-in-the-graph-model`'s own
      // reason, and this file is the reason it matters: the paragraph you are
      // reading names the word nine times, as the argument for why it is
      // absent. **A check a prose explanation of the prohibition can trip is a
      // check nobody can keep green.**
      const DIRECTORIES = [
        "apps/frontend/src/topology",
        "apps/frontend/src/components/MarketTopology",
      ];

      /**
       * **The positive anchor, and it is the one that makes this check mean
       * something.** A ban on a SECOND affordance is worth nothing over a
       * surface with none at all — which is what this one was until Task
       * 6.4.2, and which is exactly how `one-home-for-imperative-navigation`
       * argues its own anchor. So the one anchor has to still be there: the
       * plate's ticker resolving a destination from the selected symbol's own
       * identity, at render.
       */
      const ANCHORED =
        "apps/frontend/src/components/MarketTopology/MarketTopology.tsx";

      const anchored = withoutComments(
        readAnchored(resolve(REPO_ROOT, ANCHORED)),
      );

      if (!anchored.includes("securityPath(") || !anchored.includes("<Link")) {
        throw new InvariantFailure(
          `${ANCHORED} no longer renders a \`<Link to={securityPath(…)}>\`, ` +
            "so the topology has no activatable thing on a node at all. This " +
            "check refuses a SECOND affordance, and over a surface with zero " +
            "of them there is nothing to refuse — the absence is the failure " +
            "rather than the pass.",
        );
      }

      const offenders = [];

      for (const directory of DIRECTORIES) {
        for (const { path, text } of sourceFilesUnder(
          resolve(REPO_ROOT, directory),
        )) {
          // Stories and tests are excluded for `shippedSourceFiles`' own
          // reason: neither reaches a reader. A story that drew an
          // `Investigate` control would still be caught, because the control
          // itself would have to live in a shipped file for the story to
          // render it.
          if (/\.(?:test|stories)\.tsx?$/u.test(path)) continue;

          // Comments BLANKED rather than removed, newlines kept, so the line
          // number reported is the line in the FILE — `withoutTrailingComments`
          // deletes a block comment's own newlines along with it, found on
          // review when a planted offender at a known line was reported over
          // 300 lines early. `no-random-in-the-shared-model`'s own idiom,
          // reused rather than re-derived.
          const lines = text
            .replace(/\/\*[\s\S]*?\*\//gu, (comment) =>
              comment.replace(/[^\n]/gu, " "),
            )
            .replace(/(^|[^:])\/\/[^\n]*/gu, "$1")
            .split("\n");

          for (const [index, line] of lines.entries()) {
            if (!/investigat/iu.test(line)) continue;
            offenders.push(
              `${relative(REPO_ROOT, path)}:${String(index + 1)}\n        ${line.trim()}`,
            );
          }
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) under the topology's own ` +
            "source name an investigation affordance:\n      " +
            offenders.join("\n      ") +
            "\n    A node in this graph has exactly ONE activatable thing " +
            "(Story 6.4's acceptance criterion 6), and it is the readout " +
            "plate's ticker anchor. Epic 5's Gate 1 settled the same " +
            "question for a list row: a reader who can activate two things " +
            "on one mark has to choose before they know what either does. " +
            "On a canvas it is worse than on a row — a node has no DOM " +
            "element of its own, so a second affordance has no focusable " +
            "home and cannot be reached by keyboard at all.\n    If Epic 7 " +
            "or Epic 10 genuinely needs this, the decision is a design one " +
            "(where does it live, how is it reached without a pointer, what " +
            "happens to the one anchor) and it is taken in a story rather " +
            "than by deleting this check.",
        );
      }
    },
  },
  {
    id: "nothing-under-the-topology-recomputes-a-correlation",
    claim:
      "Edge strength is drawn from the stored `weight` and nothing under " +
      "`apps/frontend/src/topology/` derives a statistic from it: exactly one " +
      "file reads the field, `edge-strength.ts`, and that file compares a " +
      "magnitude against two measured floors and does no arithmetic over the " +
      "set.",
    check() {
      // **Task 6.6.1, Story 6.6's acceptance criterion 5** — *edge strength is
      // drawn from the stored `weight` and nothing else is recomputed in the
      // renderer*.
      //
      // ## Why this is a check rather than a sentence in a document
      //
      // The criterion is a NEGATIVE over a tree, which is the shape nothing
      // mechanical in this repository could see before: `tsc` is happy with an
      // arithmetic mean of 1,860 coefficients, `pnpm lint` has no opinion
      // about one, and a test over today's fixtures is green either way —
      // because a recomputed statistic produces a number, and a number drawn
      // in a stroke width looks exactly as deliberate as the right one.
      //
      // **And the temptation is this story's own.** Story 6.6's first Open
      // Decision is *size a node by what?*, settled as **refuse** — and the
      // nearest thing to a quantity this renderer already holds is a node's
      // own edge weights. A mean, a sum or a max over them is a statistic
      // computed in a renderer over a selection (`retainedN = 5` per node)
      // that was never a sample of anything, and it would be invariant 1's own
      // prohibition — *every number a user sees comes from deterministic code
      // in the tool layer* — broken at the far end of the wire. The same shape
      // would arrive from renormalising the drawn widths against the batch's
      // own min and max, which reads as a reasonable scaling and is a second,
      // undocumented, per-frame distribution over the one the nightly pass
      // measured.
      //
      // ## The clause a re-implementer cannot avoid
      //
      // **Reading the field.** Not a function name, not a shape: whatever gets
      // built, it has to get at `TopologyCorrelationEdge.weight`, because that
      // is the only number about a relationship that reaches this tree at all
      // (`n` is on the route payload and deliberately not on the model). So
      // the corpus claim is a COUNT of readers — one — and the second conjunct
      // is what that one reader may contain.
      const DIRECTORY = "apps/frontend/src/topology";

      /**
       * **The one permitted reader**, and the positive anchor besides: a check
       * that nothing reads the weight is worth nothing if nothing draws it,
       * which is exactly what this tree was until this task — the field sat on
       * the model unread from 2026-11-06 to 2026-11-09. So the reader has to
       * still be there, still classifying.
       */
      const READER = `${DIRECTORY}/edge-strength.ts`;

      /**
       * Everything a statistic needs and a classifier does not. **Each one is
       * absent from this whole tree today**, verified before this check was
       * written, which is what makes the list a ban rather than an allowlist
       * with holes in it.
       *
       * `Math.hypot` is deliberately NOT here and is this check's known
       * escape: it is a Pearson denominator rearranged, and it is also how
       * every segment in this renderer measures its own length — three live
       * call sites in `renderer-canvas.ts`. The ban is on the one file that
       * holds the weight, where `hypot` has nothing to measure, and the corpus
       * conjunct is what stops the arithmetic moving to a file that may call
       * it.
       */
      const STATISTICS = [
        ".reduce(",
        "Math.sqrt",
        "Math.pow",
        "Math.log",
        "Math.exp",
        "Math.atanh",
        "Math.tanh",
        "Math.hypot",
        "/ count",
        "/ length",
        "+=",
      ];

      const readers = [];
      const offenders = [];

      for (const { path, text } of sourceFilesUnder(
        resolve(REPO_ROOT, DIRECTORY),
      )) {
        // Stories and tests are excluded for `shippedSourceFiles`' own reason:
        // neither reaches a reader, and `edge-strength.test.ts` asserts on the
        // floors with arithmetic of its own.
        if (/\.(?:test|stories)\.tsx?$/u.test(path)) continue;

        // Comments BLANKED rather than removed, newlines kept, so a reported
        // line number is the line in the FILE —
        // `no-second-affordance-on-a-topology-node`'s own idiom. It matters
        // more here than there: the paragraphs above and the docblocks in
        // `edge-strength.ts` discuss Pearson, Fisher-z and a mean at length,
        // as the argument for why none of them is computed. **A check a prose
        // explanation of the prohibition can trip is a check nobody can keep
        // green.**
        const lines = text
          .replace(/\/\*[\s\S]*?\*\//gu, (comment) =>
            comment.replace(/[^\n]/gu, " "),
          )
          .replace(/(^|[^:])\/\/[^\n]*/gu, "$1")
          .split("\n");

        const relativePath = relative(REPO_ROOT, path);
        const isReader = relativePath === READER;

        for (const [index, line] of lines.entries()) {
          if (/\bweight\b/u.test(line) && !isReader) {
            readers.push(
              `${relativePath}:${String(index + 1)}\n        ${line.trim()}`,
            );
          }

          if (!isReader) continue;

          for (const token of STATISTICS) {
            if (!line.includes(token)) continue;
            offenders.push(
              `${relativePath}:${String(index + 1)} (\`${token}\`)\n        ${line.trim()}`,
            );
          }
        }
      }

      if (readers.length > 0) {
        throw new InvariantFailure(
          `${String(readers.length)} line(s) outside \`${READER}\` read a ` +
            "correlation's stored weight:\n      " +
            readers.join("\n      ") +
            `\n    Story 6.6's acceptance criterion 5 is that edge strength ` +
            "is drawn from the stored weight and nothing is recomputed in " +
            "the renderer, and the way it is held is that exactly ONE file " +
            "under this tree can see the field at all — a classifier, with " +
            "two measured floors and no state. A second reader is where a " +
            "mean, a renormalisation against the batch's own extremes, or a " +
            "per-node aggregate would live, and every one of those is a " +
            "statistic computed over a top-5-per-node SELECTION that was " +
            "never a sample of anything.\n    If a surface genuinely needs a " +
            "second fact about a relationship, it comes from the tool layer " +
            "and over the wire (invariant 1), not from arithmetic in a " +
            "canvas renderer.",
        );
      }

      const reader = withoutComments(readAnchored(resolve(REPO_ROOT, READER)));

      if (
        !reader.includes("Math.abs(weight)") ||
        !reader.includes("CORRELATION_STRENGTH_FLOORS")
      ) {
        throw new InvariantFailure(
          `${READER} no longer classifies a stored weight against ` +
            "`CORRELATION_STRENGTH_FLOORS` with `Math.abs(weight)`, so " +
            "nothing under this tree reads the model's weight at all — and a " +
            "ban on recomputing a correlation is worth nothing over a tree " +
            "that draws none. That is what this tree WAS between 2026-11-06, " +
            "when `TopologyCorrelationEdge.weight` shipped, and 2026-11-09, " +
            "when Task 6.6.1 first read it: the absence is the failure " +
            "rather than the pass.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) in \`${READER}\` do ` +
            "arithmetic a classifier does not need:\n      " +
            offenders.join("\n      ") +
            "\n    This file's whole job is to decide which of three stroke " +
            "widths draws a stored coefficient — two comparisons against two " +
            "measured floors. An accumulation, a square root, a logarithm or " +
            "a division by a count is a statistic, and a statistic derived " +
            "here is one this product cannot explain: the band floors are " +
            "the tertiles of a measured distribution and are recorded with " +
            "their query, while a figure computed in a renderer has no " +
            "provenance and no home.\n    The tape-and-ratio rule (ADR 0045) " +
            "is the other half of why: before combining two market figures " +
            "somebody has to ask what they are figures OF, and a canvas " +
            "renderer is the one place in this product with no access to " +
            "the answer.",
        );
      }
    },
  },
  {
    id: "the-topology-layout-reads-no-edge",
    claim:
      "`packages/shared/src/topology-layout.ts` is a function of a graph's " +
      "nodes and clusters alone — it never reads `graph.edges`, never " +
      "destructures or imports `TopologyEdge`/`TopologyCorrelationEdge`, " +
      "and never reads a `.weight`. Node POSITION does not depend on edge " +
      "strength.",
    check() {
      // **ADR 0048's Decision 3, discharged 2026-11-09 by Task 6.6.3** — the
      // layout stays closed-form AND weight-blind, and edge strength lives
      // only in the renderer's stroke (Task 6.6.1). This is the mechanical
      // half that amendment is owed: a claim about a mechanism reads
      // identically whether the mechanism is there or not, and the
      // behavioural anchor that WOULD catch a weight-keyed displacement —
      // `apps/frontend/src/topology/graph-source.test.ts`'s *"gives a
      // correlation set and no correlation set the same LAYOUT"* — lives in
      // `apps/frontend` while the model it protects lives in
      // `packages/shared`. Epic 7's server-side reader calls
      // `buildTopologyLayout` directly and never goes through
      // `topologySource`, so it is covered by a test it does not run.
      //
      // ## Why this is a corpus clause rather than a function signature
      //
      // `buildTopologyLayout(graph: TopologyGraph, options?)` takes the
      // WHOLE graph, which structurally carries `.edges` — a type check
      // cannot see whether the function body reads that field, only
      // whether it compiles without doing so. The three reasons ADR 0048's
      // amendment gives (the server/browser coordinate agreement Epic 7's
      // tools need, the single-picture-under-absence property, zero
      // measured spatial slack at 390) all argue against a weight-keyed
      // offset SPECIFICALLY — so the clause is keyed on the read, the way
      // `no-random-in-the-shared-model` covers four shapes of one reach
      // rather than one literal.
      //
      // ## What it deliberately does NOT flag
      //
      // `graph.nodes` and `graph.clusters` are both read extensively and
      // correctly — this file's whole job is placing them. The ban is
      // narrow: `.edges`, the two edge-carrying type names, and `.weight`.
      // A mention in prose is still a match (this docblock itself would
      // trip the file-wide grep if it used the literal property-access
      // spelling, which is why it is paraphrased above as "the field" in
      // comments elsewhere in this repository's break registry) — but
      // trailing comments and block comments are stripped before matching
      // here regardless, so a docblock explaining the prohibition cannot
      // trip the check it documents.
      const FILE = "packages/shared/src/topology-layout.ts";
      const path = resolve(REPO_ROOT, FILE);
      const text = withoutComments(readAnchored(path));

      const SHAPES = [
        { as: "`.edges`", pattern: /\.edges\b/u },
        { as: "`TopologyEdge`", pattern: /\bTopologyEdge\b/u },
        {
          as: "`TopologyCorrelationEdge`",
          pattern: /\bTopologyCorrelationEdge\b/u,
        },
        {
          as: "`TopologyMembershipEdge`",
          pattern: /\bTopologyMembershipEdge\b/u,
        },
        { as: "`.weight`", pattern: /\.weight\b/u },
      ];

      const offenders = [];

      for (const [index, line] of text.split("\n").entries()) {
        const shape = SHAPES.find(({ pattern }) => pattern.test(line));
        if (shape === undefined) continue;

        offenders.push(
          `${FILE}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) in \`${FILE}\` read an ` +
            "edge, a weight, or an edge-carrying type:\n      " +
            offenders.join("\n      ") +
            "\n    ADR 0048's Decision 3 was amended 2026-11-09 specifically " +
            "to refuse this: node POSITION is a function of the curated " +
            "universe alone, never of a correlation's measured strength. A " +
            "weight-responsive layout makes CI's picture and production's " +
            "picture structurally different (CI never runs the correlation " +
            "pass), makes a late or failed correlation request re-arrange " +
            "nodes under a reader's stationary hands, and breaks the " +
            "server/browser coordinate agreement Epic 7's " +
            "`highlight_graph_nodes` depends on. If a node's SIZE or COLOUR " +
            "needs to read a weight, that is the renderer's job " +
            "(`apps/frontend/src/topology/edge-strength.ts` already does " +
            "exactly this for stroke width) — this file answers WHERE a " +
            "node sits, and where never depends on how strongly it " +
            "correlates with anything.",
        );
      }
    },
  },

  {
    id: "the-topology-view-reads-no-arrival",
    claim:
      "`apps/frontend/src/topology/fit.ts` is a function of the layout and " +
      "the viewport alone — it never reads `arrivalKey`, " +
      "`observationIdentity`, a `Bar`, or a `.startsAt`. A node's POSITION " +
      "does not depend on when it was last observed.",
    check() {
      // **`the-topology-layout-reads-no-edge`'s mechanical sibling (Task
      // 6.7.4, AC 6)** — the same shape, a different placement module and a
      // different forbidden read. That check protects node position from
      // CORRELATION STRENGTH; this one protects it from LIVE DATA. Both
      // exist for the identical reason ADR 0048's own amendment gives: the
      // server/browser coordinate agreement Epic 7's `highlight_graph_nodes`
      // needs breaks the moment a node's screen position depends on
      // something the SERVER's own `buildTopologyLayout` call cannot see —
      // and an observation instant is exactly that, doubly so, since it
      // changes up to sixteen times a minute on a live page and never on a
      // server that computes a layout once.
      //
      // `fit.ts`'s own module docblock already states the property this
      // check makes mechanical: *"pure arithmetic, no canvas, no WebGL, no
      // DOM"* — this file's whole job is the affine transform
      // (`screen = (world − centre) · scale · zoom + viewportCentre + pan`),
      // which takes a `TopologyLayout` and a viewport box and nothing about
      // the market. `renderer-canvas.ts` is deliberately NOT this file's
      // target: it legitimately reads `burstStartedAt`/the live-mark's own
      // clock to compute the WASH's alpha (Task 6.7.2) and a node's BAND
      // ring colour (Story 6.3) — this check would be red on correct code
      // if it covered that file, which is why the scope is the one module
      // that answers WHERE rather than the one that answers WHAT COLOUR.
      const FILE = "apps/frontend/src/topology/fit.ts";
      const path = resolve(REPO_ROOT, FILE);
      const text = withoutComments(readAnchored(path));

      const SHAPES = [
        { as: "`arrivalKey`", pattern: /\barrivalKey\b/u },
        { as: "`observationIdentity`", pattern: /\bobservationIdentity\b/u },
        { as: "`Bar`", pattern: /\bBar\b/u },
        { as: "`.startsAt`", pattern: /\.startsAt\b/u },
      ];

      const offenders = [];

      for (const [index, line] of text.split("\n").entries()) {
        const shape = SHAPES.find(({ pattern }) => pattern.test(line));
        if (shape === undefined) continue;

        offenders.push(
          `${FILE}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) in \`${FILE}\` read an ` +
            "arrival key, an observation, or a bar's own instant:\n      " +
            offenders.join("\n      ") +
            "\n    `fit.ts` answers WHERE a node sits on screen, and where " +
            "must not depend on WHEN its security was last heard from: a " +
            "position that shifts on a live batch would move a node under " +
            "a reader's stationary hands (Story 6.4's keyboard model keys " +
            "clamping and wrapping on this exact invariant holding), and " +
            "it would break the server/browser coordinate agreement Epic " +
            "7's `highlight_graph_nodes` needs — the server's own " +
            "`buildTopologyLayout` call has no live feed to read in the " +
            "first place. If something about an arrival or a staleness " +
            "instant needs to reach the picture, that is the RENDERER's " +
            "job (`renderer-canvas.ts`'s live-mark wash and the plate's " +
            "own staleness/direction lines already do exactly this) — " +
            "never this file's.",
        );
      }
    },
  },

  {
    id: "the-topology-layout-is-built-from-the-whole-universe",
    claim:
      "`buildTopologyLayout` is called from exactly one place under " +
      "`apps/frontend/src/topology/` — `graph-source.ts` — and that file " +
      "hands it a graph built from the WHOLE `securities` array, with no " +
      "filtering between the two. A reader's sector filter narrows what is " +
      "DRAWN; it never re-lays-out the market.",
    check() {
      // **Story 6.8's settled Open Decision 2, made mechanical** (Task
      // 6.8.1). The decision is *hide the excluded equities, hold the
      // full-universe layout*, and the defect it forbids is a single
      // plausible line: filter `securities` (or the graph) before building
      // the layout, so that a filtered sector is re-laid-out to fill the
      // frame.
      //
      // ## Why that defect is invisible to everything else
      //
      // It LOOKS better. A sector re-laid-out into the whole viewport is a
      // bigger, more legible picture, and every structural test over the
      // layout stays green because it still places every node once, still
      // clears the footprint and still bounds correctly. What it breaks is
      // three things no test here asserts together: a reader's pan and zoom
      // (every press becomes a jump), the single-picture-under-absence
      // property (CI's filtered graph and production's would differ in
      // SHAPE), and the server/browser coordinate agreement Epic 7's
      // `highlight_graph_nodes` needs — the server's own
      // `buildTopologyLayout` call has no reader's filter to apply.
      //
      // ## The two conjuncts, and why the first is a corpus clause
      //
      // `the-topology-layout-reads-no-edge`'s own shape: the call takes a
      // whole `TopologyGraph`, so a type check cannot see what was filtered
      // out of it before it arrived. The first conjunct therefore counts
      // CALL SITES over the whole module — a second one anywhere under
      // `topology/` is a second layout, by definition — and the second
      // reads the one legitimate site for the narrowing shapes an author
      // would reach for.
      //
      // **`securities` by bare name is the clause a re-implementer cannot
      // avoid.** Whatever they filter on — a sector, a band, a search
      // string — the parameter stops being passed whole, so
      // `buildTopologyGraph(securities)` stops matching. That is a stronger
      // anchor than a list of forbidden shapes, which is why both are here:
      // the positive clause catches an inline filter and the negative one
      // catches a narrowed local assigned a line earlier.
      const HOME = "apps/frontend/src/topology/graph-source.ts";
      const directory = resolve(REPO_ROOT, "apps/frontend/src/topology");

      const sites = sourceFilesUnder(directory)
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({
          path: relative(REPO_ROOT, path),
          calls: (withoutComments(text).match(/buildTopologyLayout\(/gu) ?? [])
            .length,
        }))
        .filter(({ calls }) => calls > 0);

      const total = sites.reduce((sum, site) => sum + site.calls, 0);

      if (total !== 1 || sites[0]?.path !== HOME) {
        throw new InvariantFailure(
          `\`buildTopologyLayout\` is called ${String(total)} time(s) under ` +
            "`apps/frontend/src/topology/`, expected exactly 1 in " +
            `\`${HOME}\`:\n      ` +
            (sites
              .map((site) => `${site.path}  ×${String(site.calls)}`)
              .join("\n      ") ||
              "(nowhere — if the builder was renamed, repoint this check in " +
                "the same change: a grep that matches nothing looks exactly " +
                "like a pass)") +
            "\n    One layout, over the whole 516-node universe, memoised on " +
            "the universe's own identity. A second call site is a second " +
            "layout — and the one a filter would produce re-arranges the " +
            "market under a reader's stationary hands on every press, " +
            "destroys their pan and zoom, and breaks the server/browser " +
            "coordinate agreement Epic 7's `highlight_graph_nodes` needs. " +
            "A filter narrows what is DRAWN (`topology/filter.ts`'s " +
            "`narrowTopologyGraph`, read by the renderer and the keyboard " +
            "walk); placements are looked up by symbol from this one " +
            "unfiltered layout.",
        );
      }

      const text = withoutComments(readAnchored(resolve(REPO_ROOT, HOME)));

      if (!/buildTopologyGraph\(\s*securities\s*\)/u.test(text)) {
        throw new InvariantFailure(
          `\`${HOME}\` no longer passes the whole \`securities\` array to ` +
            "`buildTopologyGraph` by name. Either a narrowing was " +
            "introduced between the parameter and the build — which is the " +
            "defect this clause exists to refuse — or the parameter was " +
            "renamed, in which case repoint this check in the same change.",
        );
      }

      const SHAPES = [
        { as: "`.filter(`", pattern: /\.filter\(/u },
        { as: "`narrowTopologyGraph`", pattern: /\bnarrowTopologyGraph\b/u },
        { as: "`TopologyFilter`", pattern: /\bTopologyFilter\b/u },
        { as: "`Sector`", pattern: /\bSector\b/u },
      ];

      const offenders = [];

      for (const [index, line] of text.split("\n").entries()) {
        const shape = SHAPES.find(({ pattern }) => pattern.test(line));
        if (shape === undefined) continue;

        offenders.push(
          `${HOME}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) in \`${HOME}\` narrow the ` +
            "universe or read a reader's criterion:\n      " +
            offenders.join("\n      ") +
            "\n    This file's whole job is *the graph and the layout for " +
            "ONE universe*, memoised on that universe's identity. A filter " +
            "reaching it would re-lay-out the market on every press — see " +
            "the call-site clause above for what that breaks — and would " +
            "also poison the memo, since the cache holds exactly one entry " +
            "keyed on `securities` and the correlation set.",
        );
      }
    },
  },
  {
    id: "the-topology-walk-reads-no-band",
    claim:
      "`apps/frontend/src/topology/walk.ts` is a function of the graph and " +
      "the layout alone — it never reads a treatment, a band, an arrival " +
      "key, or a bar's own instant. WHICH NODE IS NEXT does not depend on " +
      "anything that changes at feed cadence.",
    check() {
      // **`the-topology-view-reads-no-arrival`'s mechanical sibling (Task
      // 6.8.2, AC 3)** — the same shape, a third module and a third
      // forbidden read. Those two checks protect a node's POSITION from
      // correlation strength and from live data; this one protects a
      // reader's own POSITION IN THE TREE from the same thing.
      //
      // ## Why this file and why now
      //
      // Task 6.8.2 added a band filter, which means the graph this walk is
      // handed is now narrowed by a cut over `setBands`' live treatment map
      // (`topology/filter.ts`'s `narrowTopology`). That is correct and it is
      // deliberately the GRAPH rather than this module's business: the walk
      // keeps taking a graph and answering a symbol, so its membership
      // changes exactly when the object it was handed does, under the
      // caller's control.
      //
      // The defect this refuses is the next author doing it here instead —
      // keying `groupOf`'s members, `index.ring`, or the sort inside
      // `indexGraph` on a band, because *walk the unusual ones first* or
      // *skip the ones that are not drawn* reads like a tidy local repair.
      // What it would break is Story 6.4's own rule, settled at that story's
      // Gate 1 and stated in this module's docblock: **the band must never
      // move a reader's position under their stationary hands.** The band map
      // is replaced 6.8–16.1 times a minute on a live page, so a group
      // ordered or filtered by band re-orders between two presses of
      // `ArrowRight` and lands a reader somewhere they did not choose — with
      // every individual answer looking plausible, which is why the module
      // is pure and unit-tested in the first place.
      //
      // ## What it deliberately does NOT flag
      //
      // `graph.clusters[].members` and `graph.nodes` are read extensively and
      // correctly — this file's whole job is stepping through them. The ban is
      // narrow and keyed on the READ rather than on a type name alone, the
      // way `no-random-in-the-shared-model` covers four shapes of one reach.
      // `renderer-canvas.ts` is NOT this check's target: it legitimately
      // holds the band map, partitions by it and draws a ring from it, so a
      // check covering that file would be red on correct code.
      //
      // Comments are stripped before matching, so this module's own docblock
      // — which explains at length why ticker order rather than band order —
      // cannot trip the check it documents.
      const FILE = "apps/frontend/src/topology/walk.ts";
      const path = resolve(REPO_ROOT, FILE);
      const text = withoutComments(readAnchored(path));

      const SHAPES = [
        { as: "`AnomalyBand`", pattern: /\bAnomalyBand\b/u },
        {
          as: "`TopologyAnomalyTreatment`",
          pattern: /\bTopologyAnomalyTreatment\b/u,
        },
        { as: "a treatment", pattern: /\btreatments?\b/iu },
        { as: "a band", pattern: /\bbands?\b/iu },
        { as: "`setBands`", pattern: /\bsetBands\b/u },
        { as: "`arrivalKey`", pattern: /\barrivalKey\b/u },
        { as: "`observationIdentity`", pattern: /\bobservationIdentity\b/u },
        { as: "`.startsAt`", pattern: /\.startsAt\b/u },
      ];

      const offenders = [];

      for (const [index, line] of text.split("\n").entries()) {
        const shape = SHAPES.find(({ pattern }) => pattern.test(line));
        if (shape === undefined) continue;

        offenders.push(
          `${FILE}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) in \`${FILE}\` read a band, a ` +
            "treatment, an arrival key, or a bar's own instant:\n      " +
            offenders.join("\n      ") +
            "\n    `walk.ts` answers WHICH NODE IS NEXT, and that must not " +
            "depend on anything the feed moves. Story 6.4's Gate 1 settled " +
            "it and this module's docblock states it: a group ordered or " +
            "filtered by band re-orders under a reader's stationary hands " +
            "(the map is replaced 6.8–16.1 times a minute), so the next " +
            "`ArrowRight` lands somewhere they did not choose — and the " +
            "walk is keyed on a ticker rather than an index precisely so " +
            "that cannot happen. If a band has to change what a reader can " +
            "walk to, narrow the GRAPH this function is handed " +
            "(`topology/filter.ts`'s `narrowTopology`, which the renderer " +
            "calls on every `setFilter` AND every `setBands`) — the " +
            "membership then changes exactly when the caller says so, the " +
            "reader's own selection is pinned through it, and this function " +
            "stays a pure function of the object it was given.",
        );
      }
    },
  },
  {
    id: "the-topology-walk-reads-no-highlight",
    claim:
      "`apps/frontend/src/topology/walk.ts` never reads a highlight either — " +
      "WHICH NODE IS NEXT does not depend on which securities an " +
      "investigation has asked this region to draw loudly.",
    check() {
      // **`the-topology-walk-reads-no-band`'s sibling (Task 7.4.3, Story
      // 7.4's AC 8), and a sibling rather than a widening because the thing
      // being kept out is a different KIND of thing.**
      //
      // A band is live data, and that check's argument is cadence: the map is
      // replaced 6.8–16.1 times a minute, so a group ordered by it re-orders
      // under a reader's stationary hands. A highlight moves at the cadence
      // of somebody pressing `Investigate` — once in a session, if ever — so
      // the cadence argument does not reach it, and a check that tried to
      // cover both from one claim would have to drop the sentence that makes
      // either of them persuasive.
      //
      // The argument here is **whose position it is**. A highlight arrives
      // from another screen, from a run the reader may not have started
      // (Story 7.4's AC 7: the command lands on whichever session is watching
      // `/`), and it can be withdrawn by a terminal state or a dead channel
      // with no gesture at all. A walk keyed on it would move a reader's
      // keyboard position when a *different page* finished a step — which is
      // strictly worse than the band case, because there is nothing on this
      // screen the reader could have looked at to predict it.
      //
      // ## The defect this refuses, which is the sensible-sounding one
      //
      // *Walk the highlighted peers first*, or *skip the ones that are
      // quietened*. Both read as a tidy local repair in `step` or `groupOf`,
      // and both are wrong for the reason above — and for Story 7.4's own
      // AC 4, which settled that a highlight changes **how** an equity is
      // drawn and nothing about which equities are drawn, hit-testable or
      // walkable. `renderer-canvas.ts`'s own `setHighlight` says so in as
      // many words (*only the anomaly groups, never `renarrow`*); this is the
      // same promise, held over the one module that could quietly break it.
      //
      // ## What it deliberately does NOT flag
      //
      // `renderer-canvas.ts` legitimately holds the drawn set, partitions by
      // it and dims from it, so a check covering that file would be red on
      // correct code. Comments are stripped before matching, so a docblock
      // explaining why the walk is highlight-blind cannot trip the check that
      // keeps it that way.
      const FILE = "apps/frontend/src/topology/walk.ts";
      const path = resolve(REPO_ROOT, FILE);
      const text = withoutComments(readAnchored(path));

      const SHAPES = [
        { as: "a highlight", pattern: /\bhighlight(ed|s|Set)?\b/iu },
        { as: "`TopologyHighlight`", pattern: /\bTopologyHighlight\b/u },
        { as: "`topologyHighlightSet`", pattern: /\btopologyHighlightSet\b/u },
        {
          as: "`WorkspaceHighlightCommand`",
          pattern: /\bWorkspaceHighlightCommand\b/u,
        },
        { as: "a command's own subject", pattern: /\bsubject\b/iu },
      ];

      const offenders = [];

      for (const [index, line] of text.split("\n").entries()) {
        const shape = SHAPES.find(({ pattern }) => pattern.test(line));
        if (shape === undefined) continue;

        offenders.push(
          `${FILE}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) in \`${FILE}\` read a ` +
            "highlight, or a command's own subject:\n      " +
            offenders.join("\n      ") +
            "\n    `walk.ts` answers WHICH NODE IS NEXT, and a highlight must " +
            "not change it. The command arrives from another screen, from a " +
            "run this reader may not have started, and it is withdrawn by a " +
            "dead channel with no gesture at all — so a group ordered or " +
            "filtered by it moves a keyboard reader's position for a reason " +
            "nothing on this screen could have told them was coming. Story " +
            "7.4's AC 4 settled the rule this would break: a highlight " +
            "changes HOW an equity is drawn and nothing about which equities " +
            "are drawn, hit-testable or walkable, which is what makes a " +
            "filtered-out peer honestly invisible rather than a second cut " +
            "fighting the reader's own. If a highlight ever has to change " +
            "what a reader can walk to, narrow the GRAPH this function is " +
            "handed (`topology/filter.ts`'s `narrowTopology`) — the " +
            "membership then changes exactly when the caller says so and " +
            "this function stays pure.",
        );
      }
    },
  },
  {
    id: "one-home-for-the-investigation-stream",
    claim:
      "One module in the frontend opens the investigation SSE stream and " +
      "knows its path; nothing else in the application does either.",
    check() {
      // **`one-home-for-the-socket`'s own reasoning (Task 3.3.4), for this
      // product's SECOND transport** (Story 7.1): a second place that knows
      // an endpoint's address is a second place that can be pointed at the
      // wrong one, and a second place that opens a stream is a connection
      // nothing above it holds state for. `investigation-stream.ts`'s own
      // docblock already calls itself out as "a second, deliberate `fetch`
      // call site" beside `api-client.ts` — this check is what makes THAT
      // site stay singular rather than becoming a third.
      //
      // Two literals, because there are two ways to break it — spelling the
      // route's own query suffix, and reading the body as a stream.
      // `/investigations/` alone is NOT used as an anchor: it is also a
      // substring of every `from "../../investigations/index.js"` import,
      // which would make this check fail on the files that merely USE the
      // hook rather than the one that opens the connection.
      const TRANSPORT =
        "apps/frontend/src/investigations/investigation-stream.ts";

      const LITERALS = ["/events?from=", ".getReader()"];

      const shipped = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({ path, text: withoutComments(text) }));

      for (const literal of LITERALS) {
        const homes = shipped
          .filter(({ text }) => text.includes(literal))
          .map(({ path }) => relative(REPO_ROOT, path));

        if (homes.length === 0) {
          throw new InvariantFailure(
            `No shipped frontend file contains ${JSON.stringify(literal)}. ` +
              `The investigation stream's transport is ${TRANSPORT}; if it ` +
              "moved, move this check with it — a grep that matches " +
              "nothing looks exactly like a grep that passes.",
          );
        }

        if (homes.length !== 1 || homes[0] !== TRANSPORT) {
          throw new InvariantFailure(
            `${JSON.stringify(literal)} should appear only in ${TRANSPORT}, ` +
              "and is in:\n      " +
              homes.join("\n      ") +
              "\n      A second place that knows the stream's address is a " +
              "second place that can be pointed at the wrong one, and a " +
              "second place that opens one is a connection nothing above it " +
              "holds state for.",
          );
        }
      }
    },
  },
  {
    id: "an-investigation-event-is-minted-by-its-serialiser",
    claim:
      "Every event written onto the investigation SSE wire in " +
      "`apps/backend/src/routes/investigations.ts` is the return value of " +
      "`toWireInvestigationEvent`, and nothing else is ever " +
      "`JSON.stringify`'d onto a `data:` line.",
    check() {
      // This route bypasses `fast-json-stringify` entirely — `reply.hijack()`
      // (Task 7.1.3) takes the reply out of Fastify's own pipeline, and
      // there is no declared response schema for its 200 at all, because
      // nothing would ever read one. `toWireInvestigationEvent`
      // (`packages/shared/src/investigation.ts`) is what this route's own
      // docblock names as standing in `fast-json-stringify`'s place — this
      // check is the structural half of that sentence rather than a second
      // copy of it.
      const FILE = "apps/backend/src/routes/investigations.ts";
      const text = withoutComments(readAnchored(resolve(REPO_ROOT, FILE)));

      const stringifyCalls = text.match(/JSON\.stringify\([^)]*\)/gu) ?? [];

      if (stringifyCalls.length === 0) {
        throw new InvariantFailure(
          `No \`JSON.stringify(\` call found in \`${FILE}\`. If the SSE ` +
            "frame writer was rewritten, repoint this check with it — a " +
            "grep that matches nothing looks exactly like a grep that " +
            "passes.",
        );
      }

      const offenders = stringifyCalls.filter(
        (call) => !/^JSON\.stringify\(\s*payload\s*\)$/u.test(call),
      );

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} call(s) to \`JSON.stringify\` in ` +
            `\`${FILE}\` do not stringify the serialiser's own \`payload\`:` +
            `\n      ${offenders.join("\n      ")}` +
            "\n    This route declares no response schema (SSE bypasses " +
            "`fast-json-stringify` too), so `toWireInvestigationEvent` is " +
            "the only thing standing between an orchestration value and " +
            "the wire — a second `JSON.stringify` of anything else is a " +
            "second, unguarded path for internal detail to leak onto it.",
        );
      }

      if (!/const payload = toWireInvestigationEvent\(event\);/u.test(text)) {
        throw new InvariantFailure(
          `\`${FILE}\` no longer assigns \`payload\` from ` +
            "`toWireInvestigationEvent(event)` by name. Either the " +
            "serialiser call was removed — which is the defect this check " +
            "exists to refuse — or it was restructured, in which case " +
            "repoint this check in the same change.",
        );
      }
    },
  },
  {
    id: "a-tool-reads-no-clock",
    claim:
      "No analytical tool implementation under `apps/backend/src` reads " +
      "the process clock directly — `Date.now()` or a zero-argument " +
      '`new Date()` — because a tool that wants "now" takes it from its ' +
      "own `ToolContext.asOf` (`analytical-tool.ts`'s own docblock), which " +
      "is what makes Epic 13's replay isolated by construction rather " +
      "than by a convention a later tool can quietly break.",
    check() {
      // **The anchor is the function's own RETURN-TYPE annotation**
      // (`): AnalyticalTool<`), not the interface's name alone —
      // `analytical-tool.ts` itself mentions `AnalyticalTool<` as a
      // generic parameter's type (`toRunnableTool`'s `tool: AnalyticalTool<
      // Input, Output>`), which is the contract file describing the shape
      // rather than a file BUILDING one. The clause a re-implementer
      // cannot avoid is the one every tool so far has written identically:
      // `export function createXTool(...): AnalyticalTool<Input, Output> {`.
      const directory = resolve(REPO_ROOT, "apps/backend/src");

      const tools = sourceFilesUnder(directory)
        .filter(({ path }) => !/\.test\.ts$/u.test(path))
        .map(({ path, text }) => ({
          path: relative(REPO_ROOT, path),
          text: withoutComments(text),
        }))
        .filter(({ text }) => text.includes("): AnalyticalTool<"));

      if (tools.length === 0) {
        throw new InvariantFailure(
          "No file under `apps/backend/src` contains `): AnalyticalTool<` " +
            "— this product's own first tool, `tool-security-snapshot.ts`, " +
            "no longer does either. If the convention for building a tool " +
            "changed, repoint this check with it — a grep that matches " +
            "nothing looks exactly like a grep that passes.",
        );
      }

      const SHAPES = [
        { as: "`Date.now()`", pattern: /\bDate\.now\(\)/u },
        { as: "a zero-argument `new Date()`", pattern: /\bnew Date\(\)/u },
      ];

      const offenders = [];

      for (const { path, text } of tools) {
        for (const [index, line] of text.split("\n").entries()) {
          const shape = SHAPES.find(({ pattern }) => pattern.test(line));
          if (shape === undefined) continue;

          offenders.push(
            `${path}:${String(index + 1)}  ${shape.as}\n        ${line.trim()}`,
          );
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) in a tool implementation ` +
            "read the process clock directly:\n      " +
            offenders.join("\n      ") +
            "\n    Every tool receives its own `asOf` on `ToolContext` — a " +
            "replay (Epic 13) sets that to a past instant, and a tool " +
            "that reads `Date.now()` instead answers with TODAY's clock " +
            "for a session being replayed, which is exactly the leak " +
            "invariant 4 exists to refuse structurally rather than by " +
            "convention.",
        );
      }
    },
  },
  {
    id: "a-tool-takes-no-channel-to-another-step",
    claim:
      "The analytical-tool contract's own `run` signatures " +
      "(`apps/backend/src/analytical-tool.ts`) carry only a tool's own " +
      "input and its `ToolContext` — never a prior step's outcome, never " +
      "the investigation's own step list, and never an " +
      "`AbortSignal`-shaped channel from one step to another — so Story " +
      "7.2's AC4 independence is structural rather than a property of " +
      "dispatch order.",
    check() {
      // **Story 7.2's Gate 1 asked for exactly this check, and it holds the
      // claim that survives a rewrite.** All three technical shaping passes
      // kept the orchestrator SEQUENTIAL and reworded AC4 instead, on the
      // grounds that `RunnableTool.run`'s own SIGNATURE is what makes tool
      // independence true: there is no channel through which one tool could
      // read another's output, so the guarantee does not depend on the
      // order `scripted-agent-provider.ts` happens to dispatch in, and it
      // survives Epic 10's model-backed provider unchanged.
      //
      // **The corpus is the contract file, not the tools.** A tool cannot
      // widen its own `run` past what `AnalyticalTool<Input, Output>` and
      // `RunnableTool` declare — a third parameter on one implementation is
      // a compile error. So the one place the defect can actually land is
      // the contract itself, which is the clause a re-implementer cannot
      // avoid writing: to pass a prior outcome to a tool, you must first
      // give `run` somewhere to receive it.
      const FILE = "apps/backend/src/analytical-tool.ts";
      const text = withoutComments(readAnchored(resolve(REPO_ROOT, FILE)));

      // Every `run` signature declared in the contract, as the parameter
      // list between its own parentheses. Anchored on `readonly run:` /
      // `run(` so a helper function in the same file is not swept in.
      const signatures = [
        ...text.matchAll(/readonly run:\s*\(([^)]*)\)\s*=>/gu),
        ...text.matchAll(/\basync run\(([^)]*)\)\s*\{/gu),
      ].map((match) => (match[1] ?? "").replace(/\s+/gu, " ").trim());

      if (signatures.length === 0) {
        throw new InvariantFailure(
          `No \`run\` signature found in \`${FILE}\`. That file declares ` +
            "both `AnalyticalTool.run` and `RunnableTool.run`; if the " +
            "contract moved or was restructured, repoint this check in the " +
            "same change — a grep that matches nothing looks exactly like " +
            "a grep that passes.",
        );
      }

      // What a step may NOT be handed. Each is somebody's plausible next
      // move rather than a shape nobody would write: a previous outcome
      // threaded through so a later tool can "reuse" a figure (which is
      // also how the LLM-never-calculates boundary gets crossed, because
      // the second tool then derives rather than measures), the
      // investigation's own steps so a tool can inspect what ran, and an
      // abort/cancellation channel wired BETWEEN steps rather than held by
      // the orchestrator.
      const FORBIDDEN = [
        { as: "a prior step's outcome", pattern: /ToolOutcome|\boutcome\b/iu },
        { as: "the investigation's own steps", pattern: /\bsteps?\b/iu },
        { as: "a prior step itself", pattern: /\bStep\b|previous/iu },
        {
          as: "an abort/cancellation channel",
          pattern: /AbortSignal|\babort/iu,
        },
        { as: "the event log", pattern: /InvestigationEvent|\bevents\b/iu },
      ];

      const offenders = [];

      for (const signature of signatures) {
        for (const { as, pattern } of FORBIDDEN) {
          if (!pattern.test(signature)) continue;
          offenders.push(`${as}:\n        run(${signature})`);
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} parameter(s) on a \`run\` signature ` +
            `in \`${FILE}\` carry a channel to another step:\n      ` +
            offenders.join("\n      ") +
            "\n    A tool receives its own input and its `ToolContext`, " +
            "and nothing else. Give `run` somewhere to receive a prior " +
            "step's answer and tool independence stops being structural — " +
            "it becomes a property of the order the orchestrator happens " +
            "to dispatch in, which is the weaker guarantee Story 7.2's " +
            "Gate 1 rejected concurrent dispatch in favour of keeping.",
        );
      }
    },
  },
  {
    id: "the-tool-outcome-decoder-branches-on-every-kind",
    claim:
      "The frontend's `readToolOutcome` " +
      "(`apps/frontend/src/investigations/investigation-event.ts`) branches " +
      "on every member of `ToolOutcome`'s own `kind` set " +
      "(`packages/shared/src/investigation.ts`) — a kind the decoder does " +
      "not handle makes the WHOLE `TOOL_CALL_COMPLETED` event " +
      "`unreadable`, which `use-investigation.ts` then silently ignores.",
    check() {
      // **Task 7.2.4, and the gap is a consequence of a deliberate
      // duplication.** `investigation-event.ts` describes the wire itself
      // rather than importing a domain type — a decision with its own stated
      // reason (a `startedAt` is a `string` there, not a `Date`) — so
      // `tsc -b` cannot see that the two have drifted. And the drift is
      // silent in the worst direction: `readToolOutcome` answers `undefined`
      // for a kind it does not know, `readInvestigationEvent` turns that into
      // `unreadable` for the ENTIRE event, and `use-investigation.ts` drops
      // an unreadable frame without a word. So the first outcome of a new
      // kind this product produced would vanish with every test green —
      // which is exactly what would have happened to `inapplicable` on
      // 2026-11-19 had this check not been written in the same change.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **A member of the shared union.** Any new tool answer has to be one,
      // whatever it is called and whatever it carries, so reading the union's
      // own `kind` literals is the one list that cannot be side-stepped —
      // rather than, say, a count, or the names of the three that exist
      // today.
      const SHARED = "packages/shared/src/investigation.ts";
      const DECODER = "apps/frontend/src/investigations/investigation-event.ts";

      const shared = withoutComments(readAnchored(resolve(REPO_ROOT, SHARED)));
      const decoder = withoutComments(
        readAnchored(resolve(REPO_ROOT, DECODER)),
      );

      /**
       * The text of a declaration starting at `from`, up to the first `;` that
       * is not inside a brace — a union's own members each carry `;` between
       * their properties, so a plain split on `;` ends after the first arm.
       */
      const declarationAt = (text, from) => {
        let depth = 0;
        for (let index = from; index < text.length; index += 1) {
          const character = text[index];
          if (character === "{") depth += 1;
          else if (character === "}") depth -= 1;
          else if (character === ";" && depth === 0) {
            return text.slice(from, index);
          }
        }
        return text.slice(from);
      };

      /** A function's body at `from`, by balanced braces. */
      const bodyAt = (text, from) => {
        const opens = text.indexOf("{", from);
        if (opens < 0) return "";
        let depth = 0;
        for (let index = opens; index < text.length; index += 1) {
          const character = text[index];
          if (character === "{") depth += 1;
          else if (character === "}") {
            depth -= 1;
            if (depth === 0) return text.slice(opens, index + 1);
          }
        }
        return text.slice(opens);
      };

      const UNION = /export type ToolOutcome<\s*T\s*>\s*=/u.exec(shared);
      if (UNION === null) {
        throw new InvariantFailure(
          `No \`export type ToolOutcome<T> =\` in \`${SHARED}\`. That union ` +
            "is the whole subject of this check; if it moved or was renamed, " +
            "repoint this in the same change — a grep that matches nothing " +
            "looks exactly like a grep that passes.",
        );
      }

      const kinds = [
        ...declarationAt(shared, UNION.index).matchAll(/kind:\s*"([a-z-]+)"/gu),
      ].map((match) => match[1]);

      if (kinds.length === 0) {
        throw new InvariantFailure(
          `\`ToolOutcome\` in \`${SHARED}\` declares no \`kind: "…"\` ` +
            "literal at all — the union's own discriminant is how this check " +
            "enumerates the members a decoder owes a branch to.",
        );
      }

      const READER = /function readToolOutcome\s*\(/u.exec(decoder);
      if (READER === null) {
        throw new InvariantFailure(
          `No \`readToolOutcome\` in \`${DECODER}\`. The whitelist this ` +
            "check reads is that function's own; if the decode moved, " +
            "repoint this in the same change.",
        );
      }

      const body = bodyAt(decoder, READER.index);
      const handled = new Set(
        [...body.matchAll(/kind === "([a-z-]+)"/gu)].map((match) => match[1]),
      );

      if (handled.size === 0) {
        throw new InvariantFailure(
          `\`readToolOutcome\` in \`${DECODER}\` tests no \`kind === "…"\` ` +
            "at all. Either it stopped being a whitelist — in which case " +
            "this check wants repointing at whatever replaced it — or the " +
            "whole decode is gone.",
        );
      }

      const unhandled = kinds.filter((kind) => !handled.has(kind));

      if (unhandled.length > 0) {
        throw new InvariantFailure(
          `${String(unhandled.length)} \`ToolOutcome\` kind(s) have no ` +
            `branch in \`readToolOutcome\`: ` +
            unhandled.map((kind) => `\`${kind}\``).join(", ") +
            `\n    The decoder handles ` +
            [...handled].map((kind) => `\`${kind}\``).join(", ") +
            ".\n    An unhandled kind is not rendered wrongly — it is not " +
            "rendered AT ALL: `readToolOutcome` answers `undefined`, " +
            "`readInvestigationEvent` reports the whole " +
            "`TOOL_CALL_COMPLETED` event as `unreadable`, and " +
            "`use-investigation.ts` ignores an unreadable frame without a " +
            "word. So the step completes on screen with its outcome dropped " +
            "on the floor and every test green. Add the branch in the same " +
            "change as the arm, reading the field that arm actually carries " +
            "— `because` is not `reason`, deliberately.",
        );
      }
    },
  },
  {
    id: "the-checklist-seeds-one-row-per-tool",
    claim:
      "`INVESTIGATION_STEP_COUNT` " +
      "(`apps/frontend/src/investigations/investigation-checklist-state.ts`) " +
      "equals the number of tools the pipeline actually runs — every " +
      "`toRunnableTool(` in `apps/backend/src/index.ts`'s own " +
      "`investigationTools`. The checklist paints that many rows in the " +
      "same frame as the press, before any response, so a count that " +
      "disagrees with the pipeline is a checklist that grows or that holds " +
      "a row nothing will ever fill.",
    check() {
      // **Task 7.2.7, and it guards a number that is deliberately in a
      // second place.** The seven step SENTENCES each have one home — the
      // tool that declares its own `description` — and arrive in the
      // browser on that step's `STEP_STARTED`. What the client cannot
      // learn from the wire in time to paint the FIRST frame is how many
      // rows there will be, so one number crosses the boundary, and this
      // is what stops it rotting: an eighth tool added to the pipeline
      // with the frontend left at seven paints a checklist that grows a row
      // mid-run, and a tool removed leaves a row queued for ever.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **`toRunnableTool(`** — every member of `investigationTools` is
      // one, because `AnalyticalTool` is typed per tool (its own `Input`
      // and `Output`) and `toRunnableTool` is the adapter that erases both
      // so the orchestrator can hold a list. A tool added without it does
      // not compile into that array at all.
      const FRONTEND =
        "apps/frontend/src/investigations/investigation-checklist-state.ts";
      const BACKEND = "apps/backend/src/index.ts";

      const frontend = withoutComments(
        readAnchored(resolve(REPO_ROOT, FRONTEND)),
      );
      const backend = withoutComments(
        readAnchored(resolve(REPO_ROOT, BACKEND)),
      );

      const SEEDED =
        /export const INVESTIGATION_STEP_COUNT\s*=\s*(\d+)\s*;/u.exec(frontend);
      if (SEEDED === null) {
        throw new InvariantFailure(
          `No \`export const INVESTIGATION_STEP_COUNT = <n>;\` in ` +
            `\`${FRONTEND}\`. That constant is the client's own copy of the ` +
            "pipeline's length and the whole subject of this check; if the " +
            "seed was restructured, repoint this in the same change — a " +
            "grep that matches nothing looks exactly like a grep that " +
            "passes.",
        );
      }

      const ARRAY = /const investigationTools = \[/u.exec(backend);
      if (ARRAY === null) {
        throw new InvariantFailure(
          `No \`const investigationTools = [\` in \`${BACKEND}\`. The ` +
            "pipeline's own length is read from that array; if it moved, " +
            "repoint this check with it.",
        );
      }

      // From the array's own `[` to its balanced `]`, so a `toRunnableTool(`
      // somewhere else in this 2,000-line module is not counted.
      const from = backend.indexOf("[", ARRAY.index);
      let depth = 0;
      let to = backend.length;
      for (let index = from; index < backend.length; index += 1) {
        const character = backend[index];
        if (character === "[") depth += 1;
        else if (character === "]") {
          depth -= 1;
          if (depth === 0) {
            to = index;
            break;
          }
        }
      }

      const tools = (
        backend.slice(from, to).match(/\btoRunnableTool\(/gu) ?? []
      ).length;

      if (tools === 0) {
        throw new InvariantFailure(
          `\`investigationTools\` in \`${BACKEND}\` holds no ` +
            "`toRunnableTool(` call at all — either the pipeline is empty, " +
            "which is the defect, or the adapter was renamed, in which " +
            "case repoint this check with it.",
        );
      }

      const seeded = Number(SEEDED[1]);
      if (seeded !== tools) {
        throw new InvariantFailure(
          `The checklist seeds ${String(seeded)} row(s) ` +
            `(\`INVESTIGATION_STEP_COUNT\` in \`${FRONTEND}\`) while the ` +
            `pipeline runs ${String(tools)} tool(s) (\`investigationTools\` ` +
            `in \`${BACKEND}\`). Seeding too few makes the checklist GROW ` +
            "mid-run, which moves everything beneath it inside a panel " +
            "already measured against a 390px tab-stop budget; seeding too " +
            "many leaves a row queued for ever, which reads as a step that " +
            "never started. Move both in the same change.",
        );
      }
    },
  },
  {
    id: "the-spec-lists-every-shipped-tool",
    claim:
      "`PRODUCT_SPEC.md` §17's own 2026-12-28 amendment states how many tools " +
      "the pipeline runs, and that number equals every `toRunnableTool(` in " +
      "`apps/backend/src/index.ts`'s `investigationTools`. §17's two code " +
      "blocks are a dated 2026-12-07 record and are deliberately NOT " +
      "rewritten; what this check holds is the reconciliation beneath them, " +
      "which is the only live claim in that section about what ships.",
    check() {
      // **Task 8.6.5, and it exists because of what it is guarding.** §17's
      // amendment 6 records a shipped tool the spec's own list never named —
      // the first reconciliation in that section running that direction — and
      // a dated amendment is a claim about a mechanism, which `CLAUDE.md`
      // says reads identically whether the mechanism is there or not. The
      // defect this refuses is the one that produced the amendment: an eighth
      // tool joins the pipeline and nothing in the spec moves.
      //
      // ## Why the count rather than the names
      //
      // The two `text` blocks in §17 are Epic 7's dated close and name
      // eighteen things, of which several are deliberately-unbuilt and two
      // are not tools at all. Requiring them to list `get_industry_breadth`
      // would mean rewriting a historical record, which this repository
      // forbids. The count in the amendment is the live claim, so the count
      // is what is checked.
      const SPEC = "planning/PRODUCT_SPEC.md";
      const BACKEND = "apps/backend/src/index.ts";

      const spec = readAnchored(resolve(REPO_ROOT, SPEC));
      const backend = withoutComments(
        readAnchored(resolve(REPO_ROOT, BACKEND)),
      );

      const STATED = /the pipeline runs (\d+) tools/u.exec(spec);
      if (STATED === null) {
        throw new InvariantFailure(
          `No \`the pipeline runs <n> tools\` sentence in \`${SPEC}\`. ` +
            "§17's amendment 6 carries it, and it is the one live statement " +
            "in that section of how many tools actually ship; if the wording " +
            "moved, repoint this check in the same change — a grep that " +
            "matches nothing looks exactly like a grep that passes.",
        );
      }

      const ARRAY = /const investigationTools = \[/u.exec(backend);
      if (ARRAY === null) {
        throw new InvariantFailure(
          `No \`const investigationTools = [\` in \`${BACKEND}\`. The ` +
            "pipeline's own length is read from that array; if it moved, " +
            "repoint this check with it.",
        );
      }

      // The array's own `[` to its balanced `]`, so a `toRunnableTool(`
      // elsewhere in this 2,000-line module is not counted — the same walk
      // `the-checklist-seeds-one-row-per-tool` performs, deliberately
      // duplicated rather than shared: that check holds the FRONTEND against
      // the pipeline and this one holds the SPEC against it, and a helper
      // both read is one edit away from making the two checks one.
      const from = backend.indexOf("[", ARRAY.index);
      let depth = 0;
      let to = backend.length;
      for (let index = from; index < backend.length; index += 1) {
        const character = backend[index];
        if (character === "[") depth += 1;
        else if (character === "]") {
          depth -= 1;
          if (depth === 0) {
            to = index;
            break;
          }
        }
      }

      const tools = (
        backend.slice(from, to).match(/\btoRunnableTool\(/gu) ?? []
      ).length;

      if (tools === 0) {
        throw new InvariantFailure(
          `\`investigationTools\` in \`${BACKEND}\` holds no ` +
            "`toRunnableTool(` call at all — either the pipeline is empty, " +
            "which is the defect, or the adapter was renamed, in which " +
            "case repoint this check with it.",
        );
      }

      const stated = Number(STATED[1]);
      if (stated !== tools) {
        throw new InvariantFailure(
          `\`${SPEC}\` §17 says the pipeline runs ${String(stated)} tool(s) ` +
            `while \`investigationTools\` in \`${BACKEND}\` runs ` +
            `${String(tools)}. The spec is this product's authoritative ` +
            "definition and §17 is the section a reader goes to for *what " +
            "can the pipeline ask*; a tool that ships without appearing " +
            "there is invisible to every reader who has not read the " +
            "registry — which is exactly the gap Story 8.6 found and that " +
            "amendment closed. Amend §17 in the same change as the tool.",
        );
      }
    },
  },
  {
    id: "two-mint-sites-for-a-finding",
    claim:
      "A `Finding`'s brand is minted in exactly three places — " +
      "`createEvidencedFinding`, `createUnevidencedFinding` and " +
      "`createSynthesisFinding`, all in `packages/shared/src/finding.ts` — " +
      "and no other shipped file asserts its way into one of its branded " +
      "types.",
    check() {
      // **Task 7.3.1, and a structural mirror of
      // `two-mint-sites-for-an-anomaly-score` rather than a copy of its
      // words.** AC 2 asks that an *evidenced* finding cannot be constructed
      // without at least one evidence item, and the non-empty tuple is what
      // makes that a compile error. Its whole strength is that the brand's
      // symbol is not exported — so the failure mode is not a forged finding,
      // which is impossible, but a **second route in**: an
      // `as unknown as Finding` somewhere else, which is a cast the compiler
      // permits and which checks none of the fields beside it.
      //
      // Two sites rather than one, and the pair is the two ARMS rather than a
      // producer and a reader. That is the one place this check differs from
      // the composite score's, and it is a consequence of a decision rather
      // than an accident: there is **no `readFinding`**, because the browser
      // declares its own wire shape and never reconstitutes a domain
      // `Finding` (`finding.ts`'s own header says so at length). So the brand
      // dies at `JSON.parse` and is never restored, and every mint is on the
      // producing side.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // A **type assertion naming one of the branded types**. A tool cannot
      // put a record into `Finding` any other way: the brand is not
      // exported, so the only routes are a call to one of the two mints or a
      // cast. The pattern keys on the cast rather than on the symbol, which
      // is invisible outside its module by construction.
      //
      // **The draft that passed wrongly, with its transcript.** The obvious
      // draft counts declarations of the two mints and asserts there is one
      // of each in the home. Run against the plant — the file the NEXT author
      // writes, a seventh tool assembling
      // `return { evidenced: true, … } as unknown as Finding;` rather than
      // calling the mint, in `apps/backend/src/tool-security-snapshot.ts` —
      // it reported `95 invariants hold.` and exit 0 with a third mint site
      // on disk. Nothing in that draft is about minting; it is about two
      // identifiers.
      const HOME = "packages/shared/src/finding.ts";

      const shipped = shippedSourceFiles().map(({ path, text }) => ({
        path: relative(REPO_ROOT, path),
        text,
      }));

      // **`SynthesisFinding` joined on 2026-12-27 (Task 8.6.3), and widening
      // this list was an OBLIGATION of that change rather than a tidy-up.** A
      // cast to an arm name absent from here escapes the guard entirely — the
      // pattern below is keyed on the type's own name, so a third arm nobody
      // added would have left the one new shape this check most needs to see
      // completely unguarded, silently, with every run green.
      const BRANDED = [
        "EvidencedFinding",
        "UnevidencedFinding",
        "SynthesisFinding",
        "StepFinding",
        "Finding",
      ];

      // **And the residue this list leaves recurs rather than being
      // discharged**, so it is closed generically below rather than by a fourth
      // hand-written name: a FIFTH arm's type name escapes both the assertion
      // sweep (which keys on the names in this list) and the list itself, which
      // is the same gap `SynthesisFinding` was added to close. The clause after
      // `MINTS` asserts every exported type name in the home ending `Finding`
      // appears here.
      //
      // **The mints this module is claimed to hold, BY NAME** (Task 8.6.3), and
      // this clause exists because the anchor below cannot see what it is
      // anchored on.
      //
      // A third mint *inside the home* is green under the two clauses that
      // shipped in 2026-11: the `[brand]:` count is used only to prove the
      // anchor still writes a brand somewhere, and the assertion sweep
      // deliberately skips the home. So a fourth arm — or a mint renamed, or
      // one deleted and its callers quietly pointed at a cast — leaves this
      // check's own `claim` string, `finding.ts`'s header and the mint count
      // all disagreeing with the tree, while nothing fails. That is this
      // repository's most-recorded failure mode (*a claim about a mechanism
      // reads identically whether the mechanism is there or not*) arriving on
      // the check that was written to prevent the mechanism's own absence.
      const MINTS = [
        "createEvidencedFinding",
        "createUnevidencedFinding",
        "createSynthesisFinding",
      ];

      // `as Finding`, `as unknown as Finding` and a `satisfies` are all one
      // shape: the type's name preceded by an assertion keyword. A generic
      // parameter — `Map<string, Finding>`, `ToolOutcome<Finding>` — is not,
      // which is why the keyword is required. `FindingType`,
      // `FindingStamp` and `FindingId` are untouched by the trailing `\b`.
      const ASSERTION = new RegExp(
        String.raw`\b(?:as|satisfies)\s+(?:unknown\s+as\s+)?(?:readonly\s+)?(?:${BRANDED.join("|")})\b`,
        "u",
      );

      // The brand key itself, which is the mint when the symbol is in scope.
      // Used **only as the home's anchor** and deliberately not scanned
      // across the corpus: several modules declare brands of their own and
      // each writes `[brand]` as a key, which is none of this check's
      // business.
      const WRITES_THE_BRAND = /\[brand\]\s*:/u;

      const home = shipped.find((file) => file.path === HOME);
      if (home === undefined) {
        throw new InvariantFailure(
          `${HOME} is not in the shipped corpus, and it is this check's ` +
            "anchor. The finding types moved; repoint this check in the " +
            "same change.",
        );
      }

      // **Every exported `…Finding` type in the home is in `BRANDED`.** The
      // generic half, so the next arm cannot be added without this check
      // learning its name.
      const exported = [
        ...home.text.matchAll(/export (?:interface|type) (\w*Finding)\b/gu),
      ].map((match) => match[1]);
      const unguarded = exported.filter((name) => !BRANDED.includes(name));
      if (unguarded.length > 0) {
        throw new InvariantFailure(
          `${HOME} exports ${unguarded.join(", ")}, which this check's ` +
            "`BRANDED` list does not name — so a cast into one of them " +
            "escapes the assertion sweep entirely and goes unreported. Add " +
            "the name here in the same change that adds the arm.",
        );
      }

      const missing = MINTS.filter(
        (mint) =>
          !new RegExp(String.raw`export function ${mint}\(`, "u").test(
            home.text,
          ),
      );
      if (missing.length > 0) {
        throw new InvariantFailure(
          `${HOME} no longer exports ${missing.join(", ")} as a function, ` +
            "and this check's own `claim` says it does. Either a mint was " +
            "renamed or removed — in which case correct the `claim` text, " +
            "this list and `finding.ts`'s own header in the SAME change — or " +
            "a fourth arm was added without one, which is a cast wearing the " +
            "brand that was supposed to make that impossible.",
        );
      }

      const mints = home.text
        .split("\n")
        .filter((line) => WRITES_THE_BRAND.test(line)).length;

      // **The brand written as an OBJECT-LITERAL key**, which is the mint
      // itself — `readonly [brand]: "…";` is the arm's own declaration and is
      // matched by `WRITES_THE_BRAND` too, so the anchor's count is three
      // declarations plus three mints and cannot be compared to anything.
      const written = home.text
        .split("\n")
        .filter((line) => /^\s*\[brand\]:\s*"/u.test(line)).length;

      if (written !== MINTS.length) {
        throw new InvariantFailure(
          `${HOME} mints the brand on ${String(written)} line(s) and this ` +
            `check expects ${String(MINTS.length)}, one per named mint. A ` +
            "brand written somewhere other than a mint is a fourth route into " +
            "a branded finding type, and a mint that stopped writing it is a " +
            "cast. Correct this list, the `claim` above and `finding.ts`'s " +
            "own header together.",
        );
      }

      if (mints === 0) {
        throw new InvariantFailure(
          `${HOME} no longer writes the brand key anywhere, and it is this ` +
            "check's anchor. Either the brand was replaced by a type " +
            "assertion — which is the thing this check forbids, and the home " +
            "is now its own first offender — or the mint moved. Note that a " +
            "`declare const brand: unique symbol` cannot be written as a key " +
            "at all (it has no runtime value), so a module that switched to " +
            "one has switched to casts.",
        );
      }

      const elsewhere = [];
      for (const file of shipped) {
        if (file.path === HOME) continue;
        for (const line of file.text.split("\n")) {
          if (ASSERTION.test(line)) {
            elsewhere.push(`${file.path}: ${line.trim()}`);
          }
        }
      }

      if (elsewhere.length > 0) {
        throw new InvariantFailure(
          `${String(elsewhere.length)} shipped line(s) assert their way into ` +
            `a branded finding type outside ${HOME}:\n      ` +
            elsewhere.join("\n      ") +
            "\n    A finding reaches that type through " +
            "`createEvidencedFinding` or `createUnevidencedFinding` and " +
            "through nothing else. A cast checks none of the fields beside " +
            "it, so a third mint site is an evidenced finding with an EMPTY " +
            "evidence array wearing the type that was supposed to make that " +
            "impossible — and `evidence: []` is the one shape AC 2 names by " +
            "name, because a surface reading `.length` off it draws *no " +
            "evidence gathered* for a step that gathered nothing because " +
            "there was nothing to gather.",
        );
      }
    },
  },
  {
    id: "every-serialised-event-type-has-a-decoder-case",
    claim:
      "Every investigation event type the backend's serialiser gives a " +
      "payload to (`toWireInvestigationEvent` in " +
      "`packages/shared/src/investigation.ts`) has a matching case in the " +
      "frontend's decoder (`readInvestigationEvent` in " +
      "`apps/frontend/src/investigations/investigation-event.ts`) — an " +
      "unhandled event type decodes as `unsupported` and is dropped without " +
      "a word.",
    check() {
      // **Task 7.3.1, and a SIBLING of
      // `the-tool-outcome-decoder-branches-on-every-kind` rather than a
      // widening of it.** That check is blind to a new event TYPE, and the
      // two failures are a layer apart and in different directions:
      //
      // - an unhandled `ToolOutcome` **kind** makes the whole
      //   `TOOL_CALL_COMPLETED` event `unreadable`;
      // - an unhandled event **type** is silently `unsupported`, which is the
      //   arm written for *a frame from a type this bundle predates* — a
      //   legitimate state a tab left open across a deploy is really in. So
      //   the drop is not merely quiet, it looks correct.
      //
      // **This check was RED on `main` before Story 7.3 existed**, and that
      // is how it found its own first defect. `INVESTIGATION_FAILED` has had
      // a serialiser case since Task 7.2.1 (2026-11-18) and no decoder case
      // at all, so a thrown tool decoded as `unsupported`, the stream then
      // ended with no terminal event the reducer had seen, and the row drew
      // the **dropped-connection** sentence over a run that had actually
      // failed. Task 7.3.1 fixed that in the same change, which is what let
      // this ship green.
      //
      // ## Anchored on the SERIALISER's own switch, never on the vocabulary
      //
      // `INVESTIGATION_EVENT_TYPES` legitimately holds payload-free names a
      // decoder correctly has no case for — `EVIDENCE_ADDED` and
      // `WORKSPACE_COMMAND` today, each with its own stated condition. A
      // check over that list would be red on a correct tree for ever, which
      // is the shape of a check nobody can keep green.
      const SERIALISER = "packages/shared/src/investigation.ts";
      const DECODER = "apps/frontend/src/investigations/investigation-event.ts";

      const serialiser = withoutComments(
        readAnchored(resolve(REPO_ROOT, SERIALISER)),
      );
      const decoder = withoutComments(
        readAnchored(resolve(REPO_ROOT, DECODER)),
      );

      /** A function's body at `from`, by balanced braces. */
      const bodyAt = (text, from) => {
        const opens = text.indexOf("{", from);
        if (opens < 0) return "";
        let depth = 0;
        for (let index = opens; index < text.length; index += 1) {
          const character = text[index];
          if (character === "{") depth += 1;
          else if (character === "}") {
            depth -= 1;
            if (depth === 0) return text.slice(opens, index + 1);
          }
        }
        return text.slice(opens);
      };

      const ENCODER = /export const toWireInvestigationEvent\s*=/u.exec(
        serialiser,
      );
      if (ENCODER === null) {
        throw new InvariantFailure(
          `No \`export const toWireInvestigationEvent =\` in ` +
            `\`${SERIALISER}\`. That switch is this check's anchor — the one ` +
            "list of event types that actually reach a browser — so if it " +
            "moved or was renamed, repoint this in the same change: a grep " +
            "that matches nothing looks exactly like a grep that passes.",
        );
      }

      const CASE = /case "([A-Z_]+)":/gu;
      const serialised = [
        ...bodyAt(serialiser, ENCODER.index).matchAll(CASE),
      ].map((match) => match[1]);

      if (serialised.length === 0) {
        throw new InvariantFailure(
          `\`toWireInvestigationEvent\` in \`${SERIALISER}\` switches on no ` +
            '`case "…":` at all. Either it stopped being a switch — in ' +
            "which case this check wants repointing at whatever replaced it " +
            "— or the whole projection is gone.",
        );
      }

      const READER = /export function readInvestigationEvent\s*\(/u.exec(
        decoder,
      );
      if (READER === null) {
        throw new InvariantFailure(
          `No \`readInvestigationEvent\` in \`${DECODER}\`. The whitelist ` +
            "this check reads is that function's own; if the decode moved, " +
            "repoint this in the same change.",
        );
      }

      const handled = new Set(
        [...bodyAt(decoder, READER.index).matchAll(CASE)].map(
          (match) => match[1],
        ),
      );

      if (handled.size === 0) {
        throw new InvariantFailure(
          `\`readInvestigationEvent\` in \`${DECODER}\` tests no ` +
            '`case "…":` at all. Either it stopped being a whitelist — in ' +
            "which case this check wants repointing at whatever replaced it " +
            "— or the whole decode is gone.",
        );
      }

      const unhandled = serialised.filter((type) => !handled.has(type));

      if (unhandled.length > 0) {
        throw new InvariantFailure(
          `${String(unhandled.length)} serialised event type(s) have no ` +
            "case in `readInvestigationEvent`: " +
            unhandled.map((type) => `\`${type}\``).join(", ") +
            "\n    The decoder handles " +
            [...handled].map((type) => `\`${type}\``).join(", ") +
            ".\n    An unhandled type is not rendered wrongly — it is " +
            "dropped, and the drop LOOKS CORRECT: `readInvestigationEvent` " +
            "answers `unsupported`, which is the arm written for a frame " +
            "from a type this bundle predates, and `use-investigation.ts` " +
            "ignores it without a word. That is exactly how " +
            "`INVESTIGATION_FAILED` shipped for five days drawing the " +
            "dropped-connection sentence over a run that had failed. Add " +
            "the case in the same change as the serialiser's, declaring " +
            "only the fields the browser actually reads.",
        );
      }
    },
  },

  {
    id: "confidence-and-band-never-share-a-component",
    claim:
      "`ConfidenceMark` (how well evidenced a claim is) and `AnomalyBadge`/" +
      "`Badge` (how unusual a score is) share no component, no `composes:` " +
      "target and no import between them, in either direction.",
    check() {
      // **Task 7.3.2.** From Epic 8 onward a confidence mark and a band chip
      // sit on one row, about 12px apart — `ConfidenceMark.tsx`'s own header
      // carries the full argument for why that forbids a shared shape: a
      // band says *how unusual*, a confidence level says *how well
      // evidenced*, and the designer and the ux-architect converged on *no
      // filled chip* for the mark specifically so the two are
      // distinguishable without reading either label. A claim about that
      // separation reads identically whether it holds or not, so this is the
      // mechanical half of the comment rather than a restatement of it.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // A next author reaching for "give the mark the chip's own rounded
      // fill" or "reuse `Badge` for the achromatic levels" writes exactly
      // one of: an `import` of one component's module from the other's
      // file, or a `composes:` target naming the other's stylesheet. Both
      // are greppable; a shared *token* is not what this guards (the two
      // already share ordinary type and spacing tokens, which is fine) —
      // only a shared *component or ruleset*.
      const CONFIDENCE_DIR = "apps/frontend/src/components/ConfidenceMark";
      const BAND_DIRS = [
        "apps/frontend/src/components/AnomalyBadge",
        "apps/frontend/src/components/Badge",
      ];

      const confidence = sourceFilesUnder(resolve(REPO_ROOT, CONFIDENCE_DIR));
      const band = BAND_DIRS.flatMap((dir) =>
        sourceFilesUnder(resolve(REPO_ROOT, dir)),
      );

      if (confidence.length === 0 || band.length === 0) {
        throw new InvariantFailure(
          "ConfidenceMark, AnomalyBadge or Badge is missing its own " +
            "directory — has one of them moved?",
        );
      }

      /** Every CROSSING reference, named by the file that makes it and the
       * other component it names — an import or a `composes:` target. */
      const crossings = (files, otherName) =>
        files.flatMap(({ path, text }) =>
          withoutComments(text)
            .split("\n")
            .filter((line) =>
              new RegExp(
                `(?:from\\s+["'][^"']*${otherName}[^"']*["']|composes:[^;]*${otherName})`,
                "u",
              ).test(line),
            )
            .map((line) => `${relative(REPO_ROOT, path)}: ${line.trim()}`),
        );

      const confidenceCitesBand = [
        ...crossings(confidence, "AnomalyBadge"),
        ...crossings(confidence, "/Badge/"),
        ...crossings(confidence, "Badge.module"),
      ];
      const bandCitesConfidence = crossings(band, "ConfidenceMark");

      const found = [...confidenceCitesBand, ...bandCitesConfidence];

      if (found.length > 0) {
        throw new InvariantFailure(
          `${String(found.length)} line(s) cross between the confidence ` +
            "mark and the anomaly-band chip:\n      " +
            found.join("\n      ") +
            "\n    A band says HOW UNUSUAL a score is and a confidence " +
            "level says HOW WELL EVIDENCED a claim is — different facts " +
            "that sit a few centimetres apart from Epic 8 onward, and a " +
            "shared component or a shared `composes:` target is how they " +
            "would end up visually indistinguishable. Give the new " +
            "treatment its own rule rather than importing or composing " +
            "the other's.",
        );
      }
    },
  },

  {
    id: "the-confidence-mark-spends-no-fill-and-no-colour",
    claim:
      "`ConfidenceMark.module.css` declares no `background`, no " +
      "`min-width`, and reads no `var(--anomaly-…)` or " +
      "`var(--palette-amber…)` token anywhere.",
    check() {
      // **Task 7.3.2, the sibling check `ConfidenceMark.tsx`'s header names
      // alongside the one above.** The mark is four stroke styles on one
      // rule and a word — never a filled lozenge, never a `min-width` box,
      // and never a cent of the anomaly ramp this product's own
      // `amber-appears-once-in-the-rail` already reserves for the band
      // chip's fill. A `background` or a `min-width` here is the shape of
      // the defect this product has already shipped once, by a different
      // name: a figure tinted to match the chip beside it is the
      // risk-meter reading the band's own rule exists to refuse.
      const PATH = resolve(
        REPO_ROOT,
        "apps/frontend/src/components/ConfidenceMark/ConfidenceMark.module.css",
      );

      const text = withoutComments(readAnchored(PATH));
      const lines = text.split("\n");

      const findDeclaring = (pattern) =>
        lines.filter((line) => pattern.test(line)).map((line) => line.trim());

      const problems = [
        ...findDeclaring(/\bbackground(?:-color)?\s*:/u).map(
          (line) => `a \`background\` declaration: ${line}`,
        ),
        ...findDeclaring(/\bmin-width\s*:/u).map(
          (line) => `a \`min-width\` declaration: ${line}`,
        ),
        ...findDeclaring(/var\(\s*--(?:anomaly-|palette-amber)/u).map(
          (line) => `a read of the anomaly ramp: ${line}`,
        ),
      ];

      if (problems.length > 0) {
        throw new InvariantFailure(
          `${relative(REPO_ROOT, PATH)} carries ${String(problems.length)} ` +
            "declaration(s) this mark is forbidden to spend:\n      " +
            problems.join("\n      ") +
            "\n    The mark's whole encoding is the rule's stroke style " +
            "and the level's own word — no fill, no box and no amber. " +
            "Each of those is a step toward the filled chip this component " +
            "was built specifically not to be.",
        );
      }
    },
  },

  // ## Task 7.4.1's two: where the server thinks a node is, and the one class
  // ## of thing an `AnalyticalTool` is
  {
    id: "the-server-places-a-node-only-through-the-shared-layout",
    claim:
      "No file under `apps/backend/src` names a topology layout constant " +
      "(`TOPOLOGY_RING_RADIUS_X`/`_Y`, `TOPOLOGY_NODE_FOOTPRINT`, " +
      "`TOPOLOGY_CLUSTER_DENSITY`, `TOPOLOGY_GOLDEN_ANGLE`) or rolls its " +
      "own trigonometry — the server's only answer about where a node is " +
      "comes from `buildTopologyLayout`, and a second arithmetic for it " +
      "would make the server's coordinates and the browser's disagree with " +
      "nothing failing.",
    check() {
      // **Task 7.4.1, and the check `no-renderer-type-in-the-graph-model`
      // was mistakenly credited with.** That check's own corpus is
      // `packages/shared/src` and its import closure — read
      // `scripts/check-invariants.mjs`'s `CORPUS` constant inside it — so it
      // **does not reach `apps/backend/src` at all**, and `EPIC.md` line
      // 599's instruction to "confirm it still reaches your new file" rests
      // on a misreading of that scope. `EPIC.md` carries a dated amendment
      // there. This is the cover the backend never had.
      //
      // ## Why this matters more than it looks
      //
      // ADR 0048 Decision 3 keeps the layout closed-form, weight-blind and
      // filter-blind specifically so **two processes agree about where a node
      // is from one input**. `WorkspaceCommand` carries no coordinates for
      // exactly that reason: the server permission-checks against
      // `buildTopologyLayout(...).placements` and the browser draws from its
      // own call of the same function. A backend file that computed a
      // position itself — a ring radius, a wedge bearing, a footprint
      // clearance — would be a second coordinate system, and the failure is
      // silent: a highlight lands beside the right node, every structural
      // assertion stays green, and nothing on any screen says so. It is
      // `no-random-in-the-shared-model`'s own argument, with the arrow turned
      // at the other process.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // To place a node you need its geometry, and the geometry is those
      // constants. Nothing in `apps/backend/src` has any legitimate reason to
      // name one: the whole of the server's business with the layout is
      // reading `placements` off it. The trigonometry clause is the second
      // door — a hand-rolled `fromTwelve` would import nothing and name no
      // constant, so the arithmetic itself is what gives it away.
      //
      // ## If you have tripped the trigonometry clause on something that is
      // ## NOT a node position, read this and not the topology prose above
      //
      // The clause is deliberately broad — any `Math.sin`/`cos`/`atan2`/
      // `hypot` under `apps/backend/src` — because the defect it catches names
      // nothing and imports nothing, so there is no narrower anchor. That
      // means it will also catch a legitimate unrelated use: a distance in a
      // statistic, a great-circle anything, a trig identity inside a
      // correlation or a regression. **The resolution is not to widen this
      // check's exemptions one call site at a time**, which is how a guard
      // becomes decorative. It is one of:
      //
      //   - put the arithmetic in `packages/shared/src`, beside the quantity
      //     it belongs to, where this corpus does not reach and the module's
      //     own tests can see it (the right answer for anything a browser
      //     might also want to compute);
      //   - or, if it genuinely must live in the backend, **narrow this clause
      //     to the files that read a layout** rather than exempting yours —
      //     and say in the same change which files those are, so the next
      //     person reads a rule rather than a list of past exceptions.
      //
      // Either way the thing being protected is unchanged: the server must
      // have exactly one answer about where a node is, and it must be
      // `buildTopologyLayout`'s.
      const directory = resolve(REPO_ROOT, "apps/backend/src");

      const files = sourceFilesUnder(directory)
        .filter(({ path }) => !/\.test\.ts$/u.test(path))
        .map(({ path, text }) => ({
          path: relative(REPO_ROOT, path),
          text: withoutTrailingComments(text),
        }));

      // **The anchor.** A grep that matches nothing looks exactly like a grep
      // that passes, and this check is vacuous on a backend that never asks
      // where a node is. Task 7.4.1's permission stage is the first reader.
      if (!files.some(({ text }) => text.includes("buildTopologyLayout("))) {
        throw new InvariantFailure(
          "No file under `apps/backend/src` calls `buildTopologyLayout(` — " +
            "so nothing on the server reads a node's position at all and " +
            "this check is vacuous. Either the one reader (the workspace-" +
            "command permission stage, Task 7.4.1) was removed, or the " +
            "shared builder was renamed; repoint this in the same change.",
        );
      }

      const CLAUSES = [
        {
          as: "a topology layout constant",
          pattern:
            /\bTOPOLOGY_(?:RING_RADIUS_[XY]|NODE_FOOTPRINT|CLUSTER_DENSITY|GOLDEN_ANGLE)\b/u,
        },
        {
          as: "hand-rolled trigonometry",
          pattern: /\bMath\.(?:sin|cos|atan2|hypot)\(/u,
        },
      ];

      const offenders = [];

      for (const { path, text } of files) {
        for (const [index, line] of text.split("\n").entries()) {
          const clause = CLAUSES.find(({ pattern }) => pattern.test(line));
          if (clause === undefined) continue;
          offenders.push(
            `${path}:${String(index + 1)}  ${clause.as}\n        ${line.trim()}`,
          );
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) under \`apps/backend/src\` ` +
            "compute a node's position rather than reading one:\n      " +
            offenders.join("\n      ") +
            "\n    The server's one legitimate answer about where a node is " +
            "is `buildTopologyLayout(buildTopologyGraph(UNIVERSE))" +
            ".placements`, which is byte-identical to the browser's own " +
            "call over the same input — that agreement is what lets a " +
            "`WorkspaceCommand` carry symbols and no coordinates (ADR 0051, " +
            "ADR 0048 Decision 3). A second arithmetic here lands a " +
            "highlight beside the right node with nothing failing anywhere.",
        );
      }
    },
  },
  {
    id: "a-permitted-command-is-minted-only-by-the-permission-stage",
    claim:
      '`kind: "permitted"` appears in exactly one shipped file under ' +
      "`apps/backend/src` — `workspace-command-permission.ts` — so every " +
      "`WorkspaceCommand` that reaches a reader has been through invariant " +
      "2's permission stage, and no producer can mint a permitted outcome " +
      "for itself.",
    check() {
      // **Task 7.4.1, added on Story 7.4's own review, and it exists because
      // the claim it replaces was FALSE.**
      //
      // `workspace-command-pipeline.ts`'s first draft argued that no check was
      // needed here, on the grounds that a producer skipping the permission
      // stage "would have to construct that union member by hand, and
      // `tsc -b` is what makes it visible". It does not.
      // `WorkspaceCommandOutcome` is a plain structural union with **no
      // brand** — correctly, because a command has no explanation to protect
      // (ADR 0051 Decision 1, and `CLAUDE.md`'s own note that the mint-site
      // convention is for a constructed value with an explanation) — so
      // `{ kind: "permitted", command }` compiles anywhere with zero error.
      // `scripted-agent-provider.test.ts` writes exactly that literal and
      // `tsc` has never complained. That is a claim about a mechanism reading
      // identically whether the mechanism is there or not, which is the
      // failure `CLAUDE.md` names and which this repository has already paid
      // for twice (ADR 0030 §7b, `LIVE-REHEARSAL.md`'s claimed marking).
      //
      // Story 7.4's **AC 6** promises in as many words that `pnpm invariants`
      // confirms no new call site bypasses the full validate →
      // permission-check → execute → record pipeline, and it is the clause
      // Gate 1 accepted the identity-blind permission check ON. So it is
      // checked rather than owned as a gap.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **The literal `kind: "permitted"`.** To hand a reader a command you
      // must produce that discriminant, and the union has no other arm that
      // executes. A next author — Epic 10's model-driven producer is the
      // concrete one — writes a second producer in a new file and returns
      // `{ kind: "permitted", command }` from it, because that is the shape
      // `WorkspaceCommandProducer.propose` asks for and the quickest way to
      // satisfy it. A grep over the pipeline module's own nine-line
      // composition would have been green on exactly that defect, which is
      // why the corpus is the tree.
      //
      // ## Why TESTS are excluded, stated rather than assumed
      //
      // A test legitimately furnishes a permitted outcome — that is how the
      // orchestrator's own emission is asserted at all, and a check that
      // forbade it would forbid testing this feature. The guarantee is about
      // SHIPPED code: nothing a reader's browser can receive was minted
      // outside the gate.
      const MINT = "apps/backend/src/workspace-command-permission.ts";
      const directory = resolve(REPO_ROOT, "apps/backend/src");

      const files = sourceFilesUnder(directory)
        .filter(({ path }) => !/\.test\.ts$/u.test(path))
        .map(({ path, text }) => ({
          path: relative(REPO_ROOT, path),
          text: withoutTrailingComments(text),
        }));

      // Both spellings a formatter can produce — Prettier wraps a long
      // `return { kind: "permitted", … }` onto its own line, and a rotted
      // anchor is what `every-break-can-still-land` cannot see.
      const PERMITTED = /kind:\s*"permitted"/u;

      const minting = files.filter(({ text }) => PERMITTED.test(text));

      if (!minting.some(({ path }) => path === MINT)) {
        throw new InvariantFailure(
          `No \`kind: "permitted"\` in \`${MINT}\` — the permission stage no ` +
            "longer mints the outcome it exists to mint, so this check has " +
            "nothing to anchor on and would pass vacuously over a tree where " +
            "nobody permits anything. If the stage moved, repoint this in the " +
            "same change: a grep that matches nothing looks exactly like a " +
            "grep that passes.",
        );
      }

      const elsewhere = minting.filter(({ path }) => path !== MINT);

      if (elsewhere.length > 0) {
        throw new InvariantFailure(
          `${String(elsewhere.length)} shipped file(s) besides \`${MINT}\` ` +
            'mint a `kind: "permitted"` workspace-command outcome:\n      ' +
            elsewhere.map(({ path }) => path).join("\n      ") +
            "\n    Invariant 2's pipeline is validate → permission-check → " +
            "execute → record, and a producer that builds its own permitted " +
            "outcome has skipped the second stage — so a command naming a " +
            "security with no placement reaches a browser and lands a " +
            "highlight on nothing, with no error raised anywhere. " +
            "`WorkspaceCommandOutcome` carries no brand (deliberately — ADR " +
            "0051 Decision 1), so `tsc -b` cannot see this and this check is " +
            "the only thing that can. Return " +
            "`permitWorkspaceCommand(command, capability, layout)` instead; " +
            "if your producer needs a capability set of its own, declare a " +
            "second one beside `ORCHESTRATOR_CAPABILITY` rather than widening " +
            "it.",
        );
      }
    },
  },
  {
    id: "a-highlight-command-is-minted-only-where-the-wire-is-decoded",
    claim:
      "Two shipped files under `apps/frontend/src` construct the three " +
      "fields of a `highlightNodes` command — `investigation-event.ts`, " +
      "which validates it off a frame, and `use-investigation.ts`, which " +
      "holds it — so nothing a reader's browser draws was invented by a " +
      "surface rather than decoded from the permission stage's own answer.",
    check() {
      // **Task 7.4.3, and it is the frontend sibling of
      // `a-permitted-command-is-minted-only-by-the-permission-stage`** (Task
      // 7.4.1), which is backend-only (`apps/backend/src`) and therefore says
      // nothing about this side of the wire.
      //
      // The gap it closes is real and was flagged at Task 7.4.2's own review:
      // `WorkspaceHighlightCommand` is a plain structural interface with no
      // brand — correctly, because a command has no explanation to protect
      // (ADR 0051 Decision 1, and `CLAUDE.md`'s note that the mint-site
      // convention is for a constructed value with an explanation) — so
      // `{ investigationId: "", subject: "NVDA", symbols: [...],
      // relations: [...] }` compiles anywhere in this bundle with zero error
      // and can be handed straight to `MarketTopologyHandle.setHighlight`.
      // A surface that did that would be drawing ~70 dimmed nodes off a peer
      // set **nobody measured and no permission stage ever saw**, with every
      // test green and nothing on screen different from the honest case.
      //
      // ## Why not a count of `setHighlight` call sites
      //
      // Because Task 7.4.3 legitimately ADDS call sites — the reader's own
      // clearing gesture, and the component's own re-apply at mount — so a
      // call-site count would be a check this product has to fight rather
      // than one that helps it. What matters is not how many callers there
      // are; it is that the VALUE they pass came from the wire.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **All three of the command's own fields, assigned.** A highlight that
      // cannot name its subject draws a set related to nothing; one with no
      // symbols is a fully-formed claim about zero nodes (ADR 0029, and the
      // decoder refuses it); one with no relations has a note it cannot
      // explain. So a hand-built command has to spell all three, in either
      // the assignment or the shorthand form, and both are matched.
      //
      // Lines carrying `readonly` are skipped, which is what keeps the three
      // interfaces that DECLARE this shape (`topology/highlight.ts`,
      // `investigation-event.ts`'s wire type, `workspace-highlight.ts`'s own)
      // out of it. Tests and stories are excluded for the backend sibling's
      // stated reason: they legitimately furnish a command, and a check that
      // forbade it would forbid testing the feature at all. The guarantee is
      // about shipped code.
      const MINTS = [
        "apps/frontend/src/investigations/investigation-event.ts",
        "apps/frontend/src/investigations/use-investigation.ts",
      ];
      const directory = resolve(REPO_ROOT, "apps/frontend/src");

      const FIELDS = [
        /(?:\bsubject:\s*\S|^\s*subject,\s*$)/u,
        /(?:\bsymbols:\s*\S|^\s*symbols,\s*$)/u,
        /(?:\brelations:\s*\S|^\s*relations,\s*$)/u,
      ];

      const constructs = (text) => {
        const lines = withoutComments(text)
          .split("\n")
          .filter((line) => !/\breadonly\b/u.test(line));

        return FIELDS.every((field) => lines.some((line) => field.test(line)));
      };

      const minting = sourceFilesUnder(directory)
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({ path: relative(REPO_ROOT, path), text }))
        .filter(({ text }) => constructs(text));

      for (const mint of MINTS) {
        if (minting.some(({ path }) => path === mint)) continue;

        throw new InvariantFailure(
          `\`${mint}\` no longer constructs a \`highlightNodes\` command, so ` +
            "this check has nothing to anchor on and would pass vacuously " +
            "over a tree where any surface could invent one. If the decode " +
            "or the holder moved, repoint this in the same change: a grep " +
            "that matches nothing looks exactly like a grep that passes.",
        );
      }

      const elsewhere = minting.filter(({ path }) => !MINTS.includes(path));

      if (elsewhere.length > 0) {
        throw new InvariantFailure(
          `${String(elsewhere.length)} shipped frontend file(s) besides the ` +
            "decode-and-hold path construct a `highlightNodes` " +
            "command:\n      " +
            elsewhere.map(({ path }) => path).join("\n      ") +
            "\n    Invariant 2's pipeline is validate → permission-check → " +
            "execute → record, and a browser that builds its own command has " +
            "skipped all four: the peer set it draws was measured by nobody " +
            "and permitted by nothing, and the picture is indistinguishable " +
            "from the honest one. `WorkspaceHighlightCommand` carries no " +
            "brand (deliberately — ADR 0051 Decision 1), so `tsc -b` cannot " +
            "see this and this check is the only thing that can. Take the " +
            "value `useInvestigation` already answers with and pass it on; " +
            "if a surface needs a highlight that no investigation asked for, " +
            "that is a new WorkspaceCommand producer and it belongs on the " +
            "server behind the permission stage.",
        );
      }
    },
  },
  {
    id: "the-analytical-tool-registry-is-one-class",
    claim:
      "Every `): AnalyticalTool<` factory under `apps/backend/src` is " +
      "referenced by a `toRunnableTool(` call inside `index.ts`'s own " +
      "`investigationTools` array, and the two counts are equal — so an " +
      "`AnalyticalTool` IS a pipeline step, full stop, and there is exactly " +
      "one class of registry member.",
    check() {
      // **Task 7.4.1, and it collapses a concern rather than declaring a
      // second class.** Story 7.4's own task file asked either to widen
      // `the-checklist-seeds-one-row-per-tool` to assert a partition
      // (*pipeline-step* vs *orchestrator-called*) or to anchor a sibling —
      // and the better answer turned out to be to make the partition
      // unnecessary: `get_related_securities` is deliberately **not** an
      // `AnalyticalTool` at all (`related-securities.ts`' own header gives
      // the three structural reasons, the first of which is that
      // `FINDING_TYPE_FOR_TOOL` is a total map and a tool producing no claim
      // has no honest entry in it). So the registry has one class, and this
      // is the check that keeps it that way.
      //
      // ## What it catches that `the-checklist-seeds-one-row-per-tool` does
      // ## not
      //
      // That check counts `toRunnableTool(` calls against the client's seeded
      // row count — it is blind to a tool FACTORY that exists and is wired to
      // nothing. An eighth `): AnalyticalTool<` reached from somewhere other
      // than the array is the shape this refuses: a tool that paints no row,
      // mints no finding, and is nevertheless typed as the thing that does
      // both. The two checks therefore fail in different directions and
      // neither subsumes the other.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **`): AnalyticalTool<`** — the function's own RETURN-TYPE annotation,
      // which is `a-tool-reads-no-clock`'s anchor and chosen there for the
      // same reason: `analytical-tool.ts` itself names `AnalyticalTool<` as a
      // generic parameter's type (`toRunnableTool`'s own `tool:` parameter),
      // which is the contract describing the shape rather than a file
      // BUILDING one.
      const BACKEND = "apps/backend/src/index.ts";
      const directory = resolve(REPO_ROOT, "apps/backend/src");

      const factories = sourceFilesUnder(directory)
        .filter(({ path }) => !/\.test\.ts$/u.test(path))
        .flatMap(({ path, text }) =>
          [
            ...withoutComments(text).matchAll(
              /export function (\w+)\s*\([\s\S]*?\)\s*:\s*AnalyticalTool</gu,
            ),
          ].map((match) => ({
            path: relative(REPO_ROOT, path),
            name: match[1] ?? "",
          })),
        );

      if (factories.length === 0) {
        throw new InvariantFailure(
          "No `export function …(): AnalyticalTool<` under " +
            "`apps/backend/src` — this product's own first tool, " +
            "`tool-security-snapshot.ts`, no longer declares one either. If " +
            "the convention for building a tool changed, repoint this check " +
            "with it: a grep that matches nothing looks exactly like a grep " +
            "that passes.",
        );
      }

      const backend = withoutComments(
        readAnchored(resolve(REPO_ROOT, BACKEND)),
      );

      const ARRAY = /const investigationTools = \[/u.exec(backend);
      if (ARRAY === null) {
        throw new InvariantFailure(
          `No \`const investigationTools = [\` in \`${BACKEND}\`. The ` +
            "pipeline's own membership is read from that array; if it " +
            "moved, repoint this check with it.",
        );
      }

      // From the array's own `[` to its balanced `]`, so a `toRunnableTool(`
      // or a factory call elsewhere in this 2,000-line module is not counted
      // — `the-checklist-seeds-one-row-per-tool`'s own matcher.
      const from = backend.indexOf("[", ARRAY.index);
      let depth = 0;
      let to = backend.length;
      for (let index = from; index < backend.length; index += 1) {
        const character = backend[index];
        if (character === "[") depth += 1;
        else if (character === "]") {
          depth -= 1;
          if (depth === 0) {
            to = index;
            break;
          }
        }
      }
      const array = backend.slice(from, to);

      const unwired = factories.filter(
        ({ name }) => !new RegExp(`\\b${name}\\s*\\(`, "u").test(array),
      );

      if (unwired.length > 0) {
        throw new InvariantFailure(
          `${String(unwired.length)} \`AnalyticalTool\` factory(ies) are ` +
            "not wired into `investigationTools`:\n      " +
            unwired
              .map(({ path, name }) => `${path}  ${name}()`)
              .join("\n      ") +
            "\n    An `AnalyticalTool` IS a pipeline step — it paints a " +
            "checklist row and mints a `Finding` through " +
            "`FINDING_TYPE_FOR_TOOL`, which is a TOTAL map over `ToolName`. " +
            "A factory typed as one and reached from somewhere else is a " +
            "second, undeclared class of registry member: it needs a " +
            "`ToolName` it has no row for and a `FindingType` with no real " +
            "producer. If what you are building answers a question for the " +
            "ORCHESTRATOR rather than for a reader, give it its own small " +
            "interface — `related-securities.ts` is the shipped precedent " +
            "and its header carries the three reasons.",
        );
      }

      const wired = (array.match(/\btoRunnableTool\(/gu) ?? []).length;
      if (wired !== factories.length) {
        throw new InvariantFailure(
          `\`investigationTools\` holds ${String(wired)} ` +
            `\`toRunnableTool(\` call(s) against ${String(factories.length)} ` +
            "`AnalyticalTool` factory(ies) under `apps/backend/src`. The " +
            "two must be equal: more calls than factories means one tool is " +
            "wired twice and runs twice, and fewer means a factory reaches " +
            "the pipeline through something other than the adapter, which " +
            "is the undeclared second class this check refuses.",
        );
      }
    },
  },

  {
    id: "one-home-for-the-run-outcome-sentence",
    claim:
      "Every fragment of the run-level outcome sentence — what a finished " +
      "investigation says it did — is written in exactly one source file, " +
      "`apps/frontend/src/investigations/run-outcome.ts`, so the drawn " +
      "sentence and its spoken twin are one string with two renderings.",
    check() {
      // **Task 7.5.3, and `one-home-for-the-coverage-phrase` above is the
      // precedent it copies rather than a shape invented here.** That check
      // exists because a visible sentence and a spoken sentence about the
      // same fact, written separately, agree on the day they are written and
      // diverge on the day one of them is reworded — nothing renders both at
      // once, no test that reads one reads the other, and a reader who can
      // see the screen never hears the other copy. This sentence has exactly
      // that arrangement: `InvestigationChecklist.tsx` draws it under the
      // rows and `use-investigation.ts`'s `liveRegionText` speaks it, and
      // both import `describeRunOutcome`.
      //
      // ## Why a grep rather than the import
      //
      // The defect is not an unused import, it is a SECOND producer: the
      // live region's author rewords for the ear (`Stopped after three of
      // six steps` reads better aloud than `3 of 6`), the component's author
      // never hears it, and `describeRunOutcome` goes on being imported by
      // one of them. Nothing else in this repository would notice — the
      // component tests assert the drawn string and the hook tests assert the
      // spoken one, so two copies that disagree are two green suites.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **The words themselves.** A second home for this sentence has to
      // spell `Stopped after `, ` completed, `, `could answer.` or `The
      // investigation failed ` — there is no way to produce the sentence
      // without producing its own vocabulary, which is why the anchors are
      // the literals rather than the function name (a copy that calls its own
      // helper `runSummary` is the same defect and is caught identically).
      //
      // **Anchored on literals that must be FOUND**, for
      // `one-home-for-the-empty-explanation`'s own reason: a check whose
      // passing condition is "no matches" passes just as happily when the
      // string it looks for has been reworded. If one of these is reworded
      // this goes red and names its new home.
      //
      // **Comments stripped**, because `run-outcome.ts`' own header,
      // `InvestigationChecklist.tsx`' docblock and `use-investigation.ts`'
      // terminal-branch comment all QUOTE the sentences while explaining
      // them — a check a correct doc comment can trip is a check nobody can
      // keep green. Tests and stories are excluded for the same reason: both
      // assert the exact strings, which is the mechanical half this leaves
      // alone.
      const FRAGMENTS = [
        "Stopped after ",
        " completed, ",
        "could answer.",
        "The investigation failed ",
      ];

      const expected = "apps/frontend/src/investigations/run-outcome.ts";

      const files = sourceFilesUnder(resolve(REPO_ROOT, "apps/frontend/src"))
        .filter(({ path }) => !/\.(?:test|stories)\.tsx?$/u.test(path))
        .map(({ path, text }) => ({ path, text: withoutComments(text) }));

      for (const fragment of FRAGMENTS) {
        const homes = files
          .filter(({ text }) => text.includes(fragment))
          .map(({ path }) => relative(REPO_ROOT, path));

        if (homes.length === 0) {
          throw new InvariantFailure(
            `No source file contains ${JSON.stringify(fragment)}. Either the ` +
              "run-level outcome sentence was reworded — in which case " +
              "reword it here too — or a terminal shape stopped accounting " +
              "for itself, which is AC 8's own requirement and the defect " +
              "this guards.",
          );
        }

        if (homes.length > 1 || homes[0] !== expected) {
          throw new InvariantFailure(
            `${JSON.stringify(fragment)} should be written only in ` +
              `${expected}, and is in:\n      ` +
              homes.join("\n      ") +
              "\n      The sentence is drawn by `InvestigationChecklist` " +
              "and SPOKEN by `use-investigation.ts` — one string, two " +
              "renderings. A second copy is the drift a screen and a screen " +
              "reader diverge through with nothing to notice, and both " +
              "suites stay green while they do.",
          );
        }
      }
    },
  },

  {
    id: "no-model-sdk-inside-the-investigation-seam",
    claim:
      "Nothing the deterministic investigation layer reaches imports a " +
      "model SDK or names a model provider's own hostname — the six " +
      "registered tools, `get_related_securities`, the orchestration " +
      "closure (`scripted-agent-provider.ts` + `routes/investigations.ts`) " +
      "and the shared domain model (`investigation.ts` + `finding.ts`) — so " +
      "Epic 7's exit criterion's own last clause, *no LLM is involved yet*, " +
      "is checked rather than assumed.",
    check() {
      // **Task 7.7.1, Story 7.7's acceptance criterion 3.**
      //
      // ## Why this is a check rather than a sentence in an epic close
      //
      // `EPIC.md`'s own exit criterion ends "No LLM is involved yet", and
      // every story in this epic has asserted it by *nobody having written
      // one* rather than by anything mechanical. That is exactly the shape
      // `CLAUDE.md` names twice — *a stated invariant that nothing checks
      // quietly stops being true*, and *a claim about a mechanism reads
      // identically whether the mechanism is there or not*. The claim is
      // also about to come under real pressure: Epic 10 makes this same
      // pipeline agentic, and the cheapest way to get there is to reach for a
      // vendor SDK inside the tool that needs an answer rather than behind
      // `AgentProvider`, which is invariant 7 (*provider abstractions at the
      // edges*) and invariant 1 (*the LLM never calculates*) failing together
      // and invisibly: `tsc` is happy, `pnpm lint` has no opinion, and every
      // test at every level passes against a tool that asked a model for a
      // number.
      //
      // ## It is VACUOUS today, and the anchors are the entire value of it
      //
      // Measured 2026-12-05, before this check was written: the root
      // `package.json`, all four workspace `package.json`s and
      // `pnpm-lock.yaml` were grepped for
      // `openai|anthropic|langchain|llamaindex|mistral|cohere|groq|ollama|huggingface|tiktoken`
      // and returned **zero matches** — no model SDK is installed anywhere in
      // this workspace, so there are zero offenders and there is nothing an
      // offender clause could catch yet. What this check is therefore *for*
      // is the day one is installed, and what makes it still worth running
      // until then is the pair of guards below: a seed that has moved and a
      // closure that has collapsed both go RED, so the corpus cannot quietly
      // stop containing the files the claim is about. A "must find nothing"
      // check whose corpus has gone empty reads exactly like a pass.
      //
      // ## The corpus, and why it is NOT `no-renderer-type-in-the-graph-model`'s
      //
      // That check is the mechanism shape this one mirrors — seeds, an
      // import-closure walk, a missing-seed guard, a collapse anchor, and
      // comments BLANKED rather than removed so a reported line number is a
      // real line in the file. Its *corpus* is `packages/shared/src`, which
      // cannot reach `apps/backend/src` at all, and this epic has already
      // walked into that once (`EPIC.md`'s own 2026-11-25 amendment, Task
      // 7.4.1). The tools, the orchestrator and the routes are all backend
      // files, so the corpus here is built from four seeds in two trees.
      //
      // Three of them are ANCHORS rather than paths, so a renamed or added
      // file is in the corpus by being what it is:
      //
      //   * `): AnalyticalTool<` — the seven registered tools, the same
      //     return-type annotation `a-tool-reads-no-clock` and
      //     `the-analytical-tool-registry-is-one-class` both key on, and for
      //     the same reason: `analytical-tool.ts` itself names the type as a
      //     parameter's shape rather than BUILDING one. Zero-match guarded.
      //   * `name: "get_related_securities"` — its own anchor, because it is
      //     deliberately NOT an `AnalyticalTool` (`related-securities.ts`'
      //     header gives the three structural reasons) and would otherwise be
      //     outside a corpus keyed on the clause above.
      //   * the two import closures, walked from
      //     `scripted-agent-provider.ts` + `routes/investigations.ts` and from
      //     `investigation.ts` + `finding.ts`.
      //
      // ## `apps/backend/src/index.ts` is excluded, deliberately
      //
      // Not an oversight and not a hole: `index.ts` is where Epic 10 will
      // CONSTRUCT a real provider, which is the one legitimate site in this
      // process for an import that talks to a model. The claim this check
      // makes is narrower and is the one that matters — *the deterministic
      // tool and orchestration layer INSIDE the seam stays model-free* — not
      // *nothing in the whole backend ever imports a model SDK*, which would
      // go red on the day Epic 10 does the correct thing and would then be
      // deleted rather than read. It is excluded from the closure explicitly
      // rather than by never being reached, so a future `index.ts` import
      // somewhere in the orchestration path cannot drag it in.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **The import specifier and the hostname — never a bare word.**
      // `model`, `prompt` and `llm` appear constantly and innocently in this
      // codebase's own vocabulary (domain model, graph model, the topology
      // model, a wire model), so a word match would be a check nobody could
      // keep green. What an author cannot avoid is naming the package they
      // import, and the second clause exists because an import ban's obvious
      // workaround is a hand-rolled `fetch` — a different author writes each,
      // which is why there are two `pnpm break` entries rather than one.
      const EXCLUDED = resolve(REPO_ROOT, "apps/backend/src/index.ts");

      const CLOSURE_SEEDS = [
        "apps/backend/src/scripted-agent-provider.ts",
        "apps/backend/src/routes/investigations.ts",
        "packages/shared/src/investigation.ts",
        "packages/shared/src/finding.ts",
      ].map((path) => resolve(REPO_ROOT, path));

      const missing = CLOSURE_SEEDS.filter((path) => !existsSync(path));

      if (missing.length > 0) {
        throw new InvariantFailure(
          `${missing.map((path) => relative(REPO_ROOT, path)).join(", ")} ` +
            "is not there, and these are the seeds this check walks from. " +
            "Either the orchestrator and the investigation domain model " +
            "moved — in which case repoint the seeds in the same change — or " +
            "this epic's own pipeline was restructured, in which case Epic " +
            "7's exit criterion's last clause (*no LLM is involved yet*) " +
            "needs re-reading before this check is repointed. A corpus that " +
            "has gone empty reads exactly like a pass.",
        );
      }

      /**
       * The transitive closure of `./`- and `../`-relative specifiers, `import
       * type` included — a model type arrives through a type-only import
       * exactly as easily as through a value one, and more quietly. Keyed on
       * absolute path rather than on `basename`, which is
       * `no-renderer-type-in-the-graph-model`'s own key and works there only
       * because `packages/shared/src` is flat: this corpus spans
       * `apps/backend/src/routes/` and two packages.
       */
      const closureFrom = (seeds) => {
        const found = new Map();
        const queue = [...seeds];

        while (queue.length > 0) {
          const path = queue.shift();
          if (path === undefined || found.has(path) || path === EXCLUDED) {
            continue;
          }

          let text;
          try {
            text = readFileSync(path, "utf8");
          } catch {
            // A specifier that does not resolve to a `.ts` file beside it —
            // a `.d.ts`, or a directory index. Not this check's business.
            continue;
          }

          found.set(path, text);

          for (const match of withoutComments(text).matchAll(
            /from\s+"(\.[^"]*)\.js"/gu,
          )) {
            queue.push(resolve(dirname(path), `${match[1] ?? ""}.ts`));
          }
        }

        return found;
      };

      const closure = closureFrom(CLOSURE_SEEDS);

      // **The collapse anchor.** A closure that resolves to its own seeds and
      // nothing else is the hard-coded file list this walk exists to replace:
      // the import pattern broken, or the specifiers rewritten to a shape it
      // cannot follow. Either way the file the next story adds stops being in
      // the corpus, which is the exact failure the walk was written to fix —
      // and it reads like a pass. `investigation.ts` imports five relative
      // modules today and `routes/investigations.ts` imports five more, so
      // the closure is an order of magnitude wider than its seeds.
      const reached = [...closure.keys()].filter(
        (path) => !CLOSURE_SEEDS.includes(path),
      );

      if (reached.length === 0) {
        throw new InvariantFailure(
          "The investigation layer's import closure resolved to its four " +
            "seeds and nothing else, and this check needs it to reach " +
            "further. `investigation.ts` imports `finding.ts`, `ticker.ts` " +
            "and `wire-serialiser.ts` today, and `routes/investigations.ts` " +
            "imports `errors.js`, `investigation-store.js` and " +
            "`scripted-agent-provider.js` — so either those specifiers moved " +
            "to a bare form this pattern cannot follow, or the walk is " +
            "broken. A collapsed closure is a hard-coded file list wearing " +
            "this check's name.",
        );
      }

      const backendFiles = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/backend/src"),
      ).filter(({ path }) => !/\.test\.ts$/u.test(path));

      const byAnchor = (anchor) =>
        backendFiles.filter(({ text }) =>
          withoutComments(text).includes(anchor),
        );

      const tools = byAnchor("): AnalyticalTool<");

      if (tools.length === 0) {
        throw new InvariantFailure(
          "No file under `apps/backend/src` declares `): AnalyticalTool<`, " +
            "so the seven registered tools — the layer this check is most " +
            "about, because a tool is where a number comes from and " +
            "invariant 1 says the model never calculates one — are not in " +
            "its corpus at all. If the convention for building a tool " +
            "changed, repoint this anchor with it: a grep that matches " +
            "nothing looks exactly like a grep that passes.",
        );
      }

      const related = byAnchor('name: "get_related_securities"');

      if (related.length === 0) {
        throw new InvariantFailure(
          "No file under `apps/backend/src` declares " +
            '`name: "get_related_securities"`, which is this check\'s own ' +
            "anchor for the one tool-shaped thing in this epic that is " +
            "deliberately not an `AnalyticalTool`. It is the first consumer " +
            "of the graph model that is not a browser, and it answers a " +
            "question for the ORCHESTRATOR — so it is outside the anchor " +
            "above by construction and needs this one. Repoint it if the " +
            "tool was renamed.",
        );
      }

      const corpus = new Map();
      for (const { path, text } of [...tools, ...related]) {
        if (path === EXCLUDED) continue;
        corpus.set(path, text);
      }
      for (const [path, text] of closure) corpus.set(path, text);

      /**
       * **Every model SDK a next author plausibly reaches for**, matched as a
       * specifier: exactly the package name, or that name followed by `/` so
       * a subpath import (`openai/resources`) is caught too.
       *
       * `ai` is the one EXACT-only member — the Vercel AI SDK's bare
       * specifier — because `ai/` as a prefix would be a two-character match
       * against any relative path this list is tested beside. It is tested
       * against the specifier string only, never against the file's prose,
       * for this check's own header reason.
       */
      const SDK_PACKAGES = [
        "openai",
        "@azure/openai",
        "@anthropic-ai/sdk",
        "@anthropic-ai/bedrock-sdk",
        "@anthropic-ai/vertex-sdk",
        "@ai-sdk",
        "langchain",
        "@langchain",
        "llamaindex",
        "@google/generative-ai",
        "@google/genai",
        "@mistralai",
        "cohere-ai",
        "groq-sdk",
        "replicate",
        "ollama",
        "@huggingface/inference",
        "tiktoken",
        "gpt-tokenizer",
        "js-tiktoken",
      ];

      /**
       * **A model provider's own hostname**, which is clause two and exists
       * because the obvious way around an import ban is a raw `fetch` or an
       * `undici` request. `*.openai.azure.com` is a per-resource subdomain, so
       * that one is matched as a suffix.
       */
      const HOSTS =
        /\bapi\.openai\.com\b|\bapi\.anthropic\.com\b|\bgenerativelanguage\.googleapis\.com\b|\bapi\.mistral\.ai\b|\b[\w-]+\.openai\.azure\.com\b/u;

      const SPECIFIER = /(?:\bfrom|\bimport|\brequire)\s*\(?\s*"([^"]+)"/gu;

      const offenders = [];

      for (const [path, text] of corpus) {
        const file = relative(REPO_ROOT, path);

        // Comments BLANKED rather than removed, newlines kept, so a reported
        // line number is the line in the FILE —
        // `no-renderer-type-in-the-graph-model`'s own idiom, reused rather
        // than re-derived, and it matters here for the same reason: the
        // paragraphs above name `openai` and `api.anthropic.com` in as many
        // words as the argument for why they are absent, and so does
        // `scripted-agent-provider.ts`' own header ("nothing here calls a
        // model").
        const lines = text
          .replace(/\/\*[\s\S]*?\*\//gu, (comment) =>
            comment.replace(/[^\n]/gu, " "),
          )
          .replace(/(^|[^:])\/\/[^\n]*/gu, "$1")
          .split("\n");

        for (const [index, line] of lines.entries()) {
          for (const match of line.matchAll(SPECIFIER)) {
            const specifier = match[1] ?? "";
            const sdk = SDK_PACKAGES.find(
              (name) => specifier === name || specifier.startsWith(`${name}/`),
            );
            if (sdk === undefined && specifier !== "ai") continue;

            offenders.push(
              `${file}:${String(index + 1)}  a model SDK import ` +
                `(${JSON.stringify(specifier)})\n        ${line.trim()}`,
            );
          }

          if (HOSTS.test(line)) {
            offenders.push(
              `${file}:${String(index + 1)}  a model provider's own ` +
                `hostname\n        ${line.trim()}`,
            );
          }
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} line(s) inside the deterministic ` +
            `investigation layer reach a model (${String(corpus.size)} ` +
            "file(s) in the corpus):\n      " +
            offenders.join("\n      ") +
            "\n    Epic 7's own exit criterion ends *no LLM is involved " +
            "yet*, and `EPICS.md`'s delivery order exists specifically to " +
            "stop this architecture collapsing into `chat box → LLM → " +
            "miscellaneous API calls`: the investigation engine, its tools " +
            "and its event stream must work end to end WITHOUT a model " +
            "first.\n    If what you are building is Epic 10's real " +
            "provider, it goes behind `AgentProvider` " +
            "(`scripted-agent-provider.ts`' own interface — invariant 7, " +
            "provider abstractions at the edges) and is CONSTRUCTED in " +
            "`apps/backend/src/index.ts`, which this check excludes " +
            "deliberately for exactly that reason. What it must never be is " +
            "a call inside a tool: invariant 1 is that the LLM never " +
            "calculates, so every number a reader sees comes from " +
            "deterministic code, and a model asked for a figure inside " +
            "`AnalyticalTool.run` breaks that with `tsc`, `pnpm lint` and " +
            "every test at every level staying green.",
        );
      }
    },
  },
  {
    id: "a-workspace-command-is-recorded-only-through-the-event-log",
    claim:
      'The literal `type: "WORKSPACE_COMMAND"` appears in exactly one shipped ' +
      "file under `apps/backend/src` and only inside a `store.appendEvent(` " +
      "call, so invariant 2's fourth stage — **record** — is structural: " +
      "every workspace-command outcome a reader can ever receive is on the " +
      "investigation's own append-only event log.",
    check() {
      // **Task 7.7.3, closing Story 7.4's own AC 6 by name.** That criterion
      // promises `pnpm invariants` confirms no new call site bypasses the
      // validate → permission-check → execute → record pipeline, and three of
      // those four stages have had an entry since Story 7.4
      // (`readWorkspaceCommand`'s schema boundary,
      // `a-permitted-command-is-minted-only-by-the-permission-stage`, and
      // `a-highlight-command-is-minted-only-where-the-wire-is-decoded` on the
      // browser's side). The fourth did not: Phase 3's own correction to AC 6
      // says in as many words that the record stage is "real and tested but
      // not yet invariant-held". This is that entry.
      //
      // ## Why the record stage needs a check at all
      //
      // `workspace-command-pipeline.ts`'s own stage-4 docblock argues — and it
      // is right — that there is deliberately **nothing exported** for this
      // stage, because the record IS the event log and a function here would
      // be a second home for `appendEvent`. The cost of that correctness is
      // that there is no symbol a reader can grep for and no type that fails:
      // a second producer can emit a `WORKSPACE_COMMAND` down any channel it
      // likes — a side array on `Investigation`, a direct `raw.write` on the
      // SSE response, a log line — and `tsc -b`, every test and every other
      // invariant stay green, because `WorkspaceCommandOutcome` carries no
      // brand (ADR 0051 Decision 1) and the wire has no opinion about which
      // writer produced a frame. A claim about a mechanism reads identically
      // whether the mechanism is there or not; this is the mechanism.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **The event-type literal.** To tell a reader anything at all about a
      // workspace command you have to name the event, and `appendEvent` is the
      // only writer whose output `streamEvents`/`eventsFrom` replay — so a
      // producer that names the event anywhere else has either skipped the log
      // or built a second one. The second conjunct (the enclosing
      // `store.appendEvent(` call) is what makes this a check about the
      // RECORD rather than about the file: the one-file clause alone would be
      // green on `raw.write(\`event: WORKSPACE_COMMAND\`)` written in the same
      // module, which is exactly the defect a next author fixing a dropped
      // frame would reach for first.
      //
      // Tests are excluded for `a-permitted-command-is-minted-only-by-the-
      // permission-stage`'s own stated reason: a test legitimately furnishes
      // an event to assert the decoder and the reducer against, and the
      // guarantee is about shipped code.
      const WRITER = "apps/backend/src/scripted-agent-provider.ts";
      const EVENT = /type:\s*"WORKSPACE_COMMAND"/gu;
      const APPEND = "store.appendEvent(";

      const files = sourceFilesUnder(resolve(REPO_ROOT, "apps/backend/src"))
        .filter(({ path }) => !/\.test\.ts$/u.test(path))
        .map(({ path, text }) => ({
          path: relative(REPO_ROOT, path),
          text: withoutTrailingComments(text),
        }));

      const naming = files.filter(({ text }) => {
        EVENT.lastIndex = 0;
        return EVENT.test(text);
      });

      if (!naming.some(({ path }) => path === WRITER)) {
        throw new InvariantFailure(
          `No \`type: "WORKSPACE_COMMAND"\` in \`${WRITER}\` — the ` +
            "orchestrator no longer names the event it exists to append, so " +
            "this check has nothing to anchor on and would pass vacuously " +
            "over a tree where nobody records anything. If the emission " +
            "moved, repoint this in the same change: a grep that matches " +
            "nothing looks exactly like a grep that passes.",
        );
      }

      const offenders = naming
        .filter(({ path }) => path !== WRITER)
        .map(({ path }) => `${path}  names the event outside the one writer`);

      // The second conjunct, over the one writer: every occurrence sits inside
      // an `appendEvent` argument. `;` is the boundary — a statement that
      // names the event and is not an `appendEvent` call has one between the
      // nearest preceding call and the literal.
      const writer = naming.find(({ path }) => path === WRITER)?.text ?? "";

      for (const match of writer.matchAll(EVENT)) {
        const before = writer.slice(0, match.index);
        const opened = before.lastIndexOf(APPEND);

        if (opened === -1 || before.slice(opened).includes(";")) {
          const line = before.split("\n").length;
          offenders.push(
            `${WRITER}:${String(line)}  names the event outside a ` +
              `\`${APPEND}\` call`,
          );
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} site(s) name a \`WORKSPACE_COMMAND\` ` +
            "event outside the investigation's own append-only log:\n      " +
            offenders.join("\n      ") +
            "\n    Invariant 2's pipeline is validate → permission-check → " +
            "execute → **record**, and the record is `store.appendEvent` — " +
            "the one writer `store.eventsFrom(id, 1)` replays, which is what " +
            "`GET /investigations/:id/events` serves and what a client " +
            "attaching mid-run receives. Both arms belong in it: a refusal is " +
            "recorded beside a permission, so an audit cannot mistake *we " +
            "declined* for *nothing happened*. A second channel for this " +
            "event hands a reader a command with no history behind it, and " +
            "nothing else in this repository can see that — the outcome union " +
            "carries no brand on purpose (ADR 0051 Decision 1) and a frame on " +
            "the wire looks the same whichever writer produced it. If what " +
            "you need is a command recorded somewhere a later process can " +
            "read, that is Epic 12's persistence, and " +
            "`workspace-command-pipeline.ts`'s own stage-4 docblock states " +
            "why a `workspaceCommands` array on `Investigation` was refused.",
        );
      }
    },
  },
  {
    id: "a-source-file-stays-greppable",
    claim:
      "No `.ts`, `.tsx`, `.css` or `.mjs` file under the three shipped " +
      "source trees, `e2e/` or `scripts/` carries a raw C0 control byte, so " +
      "`grep` never treats one of this product's own source files as binary " +
      "and silently finds nothing in it.",
    check() {
      // **Task 7.7.3, mechanising a `docs/GAPS.md` entry found 2026-11-26 and
      // repaired in the same change as this check.**
      //
      // `packages/shared/src/topology.ts` carried a **raw** NUL byte inside
      // Story 6.5's own correlation-pair key (`` `${from}<NUL>${to}` ``,
      // landed by `1a616de3`) rather than the `\0` escape sequence — and
      // `grep` without `-a` treats any file containing one as binary and
      // refuses to search it at all, with **no error and no warning**.
      // Measured on the tree before the repair:
      // `grep -c buildTopologyGraph packages/shared/src/topology.ts` returned
      // nothing and exited 1, where `grep -ac` returned 7. So this product's
      // own graph model — the file `CLAUDE.md`, `TOPOLOGY.md` and two ADRs all
      // send a reader to — was invisible to every plain grep over it, human or
      // scripted, for eleven weeks.
      //
      // **A second file nobody had found carried the same defect**, discovered
      // by this check's own first run: `e2e/specs/overview-degraded-grid.spec.ts`
      // built its collision key from raw NUL, SOH and STX bytes, so the kept
      // degraded-grid spec — 17 states × 4 widths × 9 surfaces, the one this
      // repository has already lost once and had to re-derive two epics later
      // — was equally unsearchable. The `docs/GAPS.md` entry named
      // `return-correlation-selection.ts` as the file to check beside it; that
      // file does not exist, which is why the corpus here is a walk rather
      // than the two names the entry happened to know.
      //
      // ## Why this is the right shape, and why a shell `grep` is not
      //
      // This check must never shell out to `grep`, because the thing it is
      // checking for is precisely what makes `grep` lie. It reads each file
      // with `readFileSync(path, "utf8")`, the same way every other invariant
      // and every `pnpm break` does — which is also why `pnpm verify` was
      // green throughout and why no check could ever have caught this as a
      // side effect.
      //
      // ## The clause, and why it is the whole class rather than NUL alone
      //
      // NUL is the byte that triggers binary detection, but SOH and STX were
      // sitting beside it in the same expression and the next author reaching
      // for an unambiguous separator reaches for whichever one is at hand. The
      // claim is therefore the class — every C0 control byte except the three
      // a text file legitimately contains (`\t`, `\n`, `\r`) — and the repair
      // is always the same single character: write the escape (`\0`,
      // `\u0001`), which produces the identical runtime string and leaves the
      // file plain UTF-8 text.
      //
      // Tests, stories and specs are deliberately **in** the corpus: this is a
      // claim about whether a file can be searched, and a spec nobody can grep
      // is exactly the case this check's own second finding was.
      // **A code-point test rather than a regular expression**, because
      // `no-control-regex` is an ESLint error in this repository and a regex
      // literal spelling these bytes cannot be written at all — which is
      // itself a small confirmation that the escape sequence is the right
      // spelling everywhere. `\t` (9), `\n` (10) and `\r` (13) are the three
      // a text file legitimately contains.
      const isRawControl = (code) =>
        (code < 0x20 && code !== 9 && code !== 10 && code !== 13) ||
        code === 0x7f;

      const trees = [
        "apps/frontend/src",
        "apps/backend/src",
        "packages/shared/src",
        "e2e",
        "scripts",
      ];

      // A walker of this check's own, rather than `sourceFilesUnder` — that
      // helper takes `.ts`/`.tsx`/`.css` only, and `scripts/` is `.mjs`, which
      // is the half of this claim a future script-based invariant written the
      // obvious way (with `grep`) would land in.
      const SEARCHABLE = /\.(?:tsx?|css|mjs)$/u;

      const walk = (directory, found) => {
        for (const entry of readdirSync(directory, { withFileTypes: true })) {
          // **Excluded explicitly rather than by luck.** `scripts/` and `e2e/`
          // both hold a `node_modules` under pnpm, and the only reason this
          // walk did not descend into one is that pnpm's own layout makes
          // those entries symlinks, which `entry.isDirectory()` reports
          // `false` for. That is a property of one package manager's install
          // layout, not of this claim — a hoisted or `node-linker=hoisted`
          // tree would walk a vendored dependency's whole source and report a
          // third party's bytes as this product's own defect.
          if (entry.name === "node_modules") continue;
          const child = resolve(directory, entry.name);
          if (entry.isDirectory()) {
            walk(child, found);
          } else if (SEARCHABLE.test(entry.name)) {
            found.push({ path: child, text: readFileSync(child, "utf8") });
          }
        }
        return found;
      };

      const offenders = [];
      let read = 0;

      for (const tree of trees) {
        for (const { path, text } of walk(resolve(REPO_ROOT, tree), [])) {
          read += 1;
          let line = 1;

          for (let at = 0; at < text.length; at += 1) {
            const code = text.charCodeAt(at);
            if (code === 10) line += 1;
            if (!isRawControl(code)) continue;

            offenders.push(
              `${relative(REPO_ROOT, path)}:${String(line)}  ` +
                `U+${code.toString(16).padStart(4, "0").toUpperCase()}`,
            );
          }
        }
      }

      // The collapse anchor: a walk that reads nothing is a check that passes
      // over an empty corpus, which is the same failure shape as the defect
      // this check exists for.
      if (read < 200) {
        throw new InvariantFailure(
          `This check read only ${String(read)} file(s) across ` +
            `${String(trees.length)} trees, and the repository holds an ` +
            "order of magnitude more. If the trees moved, or the suffixes " +
            "this repository writes changed, widen `SEARCHABLE` in the same " +
            "change.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} raw C0 control byte(s) in source ` +
            `files (${String(read)} file(s) read):\n      ` +
            offenders.join("\n      ") +
            "\n    `grep` without `-a` treats a file containing one as " +
            "binary and refuses to search it, with no error and no warning — " +
            "so every plain grep over that file silently finds nothing, " +
            "which is `docs/GAPS.md`'s own first rule (*a grep that matches " +
            "nothing looks exactly like a grep that passes*) arriving on this " +
            "product's own source. It cost `packages/shared/src/topology.ts` " +
            "eleven weeks of invisibility to every hand-off sweep, " +
            "renumbering check and reading pass. Write the escape sequence " +
            "instead (`\\0`, `\\u0001`): the runtime string is identical and " +
            "the file stays plain UTF-8 text.",
        );
      }
    },
  },
  {
    id: "one-chart-axis-per-route",
    claim:
      "Every `<ChartAxis>` the frontend ships is rendered inside one route's " +
      "own subtree — `/securities/:symbol`'s and `/investigations/:id`'s each " +
      "construct their own — no route reaches the axis context directly, and " +
      "`chart-axis-context.ts` holds no module-level value, so two charts on " +
      "two routes are two isolated frames by construction.",
    check() {
      // **Task 8.5.3, Story 8.5's AC 5.** That criterion is *the chart's
      // `ChartAxisProvider` is scoped to this route; a change on
      // `/securities/:symbol`'s chart does not affect this one and vice versa*
      // — and the criterion itself says why it needs a check rather than only a
      // browser assertion: **"scoped to this route" reads identically whether
      // the scoping is there or not.**
      //
      // ## What is actually at risk
      //
      // Not the context. `chart-axis-context.ts` is a plain `createContext`
      // with no module-level value, confirmed by a dedicated pass at this
      // story's own Gate 1, so two `<ChartAxis>` instances cannot collide —
      // clause 3 below is what keeps that true rather than what discovers it.
      //
      // What is at risk is **where the provider is rendered**. The defect is
      // the locally-sensible one: two routes now draw a chart, a reader moving
      // between them loses the window they had picked, and the obvious repair
      // is to lift one `<ChartAxis>` into `App.tsx` so both routes share it.
      // Nothing looks wrong afterwards. `ChartAxis` renders its children
      // through untouched, the frame memo still hits, every component test
      // passes (none of them mounts two routes), and `pnpm e2e` visits one
      // route at a time. What breaks is a thing only a person with both
      // screens open sees: two plots of different widths reporting into one
      // `price` slot, so the measured width is whichever route rendered last
      // and one chart draws its marks at the other's pixels.
      //
      // ## Why the sites rather than the imports
      //
      // Importing `ChartAxis` is fine and `SecurityExplorer` has done it since
      // Task 2.13.4; what matters is the **element**, which is why clause 2
      // greps for the open tag. `<ChartAxis ` with the trailing space is the
      // JSX tag with props on it — the prose spelling `<ChartAxis>` appears in
      // several docblocks and is not a render.
      const CHART_AXIS_CONTEXT = resolve(CHART_DIR, "chart-axis-context.ts");
      const ROUTES_DIR = resolve(REPO_ROOT, "apps/frontend/src/routes");
      const OWNER = "apps/frontend/src/routes/InvestigationRun.tsx";

      const context = readAnchored(CHART_AXIS_CONTEXT);

      // Clause 1, the anchor: the context is still a React context. A file that
      // had become something else entirely would make clauses 2 and 3 pass
      // vacuously about a mechanism that is no longer there.
      if (!context.includes("createContext<ChartAxisValue | null>")) {
        throw new InvariantFailure(
          "`chart-axis-context.ts` no longer declares " +
            "`createContext<ChartAxisValue | null>`. Every clause of this " +
            "check is about a React context; if the axis is held some other " +
            "way now, this check is describing a mechanism that has gone.",
        );
      }

      // **Shipped files only.** A story and a test each render their own
      // `<ChartAxis>` on purpose — `BarSeriesPanel`'s do, and `ChartAxis`'
      // own stories exist to review two plots hanging on one — and neither is
      // a route.
      const shipped = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/frontend/src"),
      ).filter(
        ({ path }) =>
          !path.endsWith(".stories.tsx") && !path.endsWith(".test.tsx"),
      );

      const rendered = shipped
        .filter(({ text }) => text.includes("<ChartAxis "))
        .map(({ path }) => relative(REPO_ROOT, path));

      // The collapse anchor. Zero sites is this check passing over a product
      // that draws no chart at all, which is the one outcome that must not
      // read as a pass.
      if (rendered.length < 2) {
        throw new InvariantFailure(
          `Only ${String(rendered.length)} shipped file(s) render a ` +
            "`<ChartAxis >`, and this product draws a chart on two routes. " +
            "Either the element is spelled differently now or one of the two " +
            "charts has gone — both make the rest of this check vacuous.",
        );
      }

      const offenders = rendered
        .filter((path) => dirname(path) !== relative(REPO_ROOT, ROUTES_DIR))
        .map((path) => `${path}  renders <ChartAxis> outside a route`);

      // Clause 2b: the route this criterion is about still renders one of its
      // own. Named rather than derived, because the claim is specifically that
      // `/investigations/:id` does not borrow `/securities/:symbol`'s — and a
      // route that stopped rendering one while still drawing a comparison
      // chart would be reaching for somebody else's provider, which is the
      // criterion failing in the exact direction it was written against.
      if (!rendered.includes(OWNER)) {
        offenders.push(
          `${OWNER}  draws a comparison chart and renders no <ChartAxis> of ` +
            "its own",
        );
      }

      // Clause 3: no route reaches the context directly. A route that imported
      // `ChartAxisProvider` would be assembling its own provider beside the
      // component that owns one — two homes for the axis — and one that
      // imported `useChartAxis` would be reading a frame from outside the
      // subtree that owns it.
      //
      // **The specifier, not the words** — corrected by this check's own first
      // run, which reported `InvestigationRun.tsx` as importing the context
      // because its docblock *names* `chart-axis-context.ts` while explaining
      // why it does not reach it. An import must spell the emitted filename
      // (`.js`, `nodenext`'s own rule), and prose names the source file, so the
      // extension is what tells a reference from a reach.
      for (const { path, text } of sourceFilesUnder(ROUTES_DIR)) {
        if (!text.includes("chart-axis-context.js")) continue;
        offenders.push(
          `${relative(REPO_ROOT, path)}  imports the axis context directly`,
        );
      }

      // Clause 4: the context holds no module-level value. A `let` at module
      // scope in that file is the escape hatch that would make two providers
      // one — the thing Gate 1 confirmed is absent, kept absent.
      if (/^let /mu.test(context)) {
        offenders.push(
          `${relative(REPO_ROOT, CHART_AXIS_CONTEXT)}  declares a ` +
            "module-level `let`, which two providers would share",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} site(s) break the one-axis-per-route ` +
            "rule:\n      " +
            offenders.join("\n      ") +
            "\n    Story 8.5's AC 5: each route that draws a chart owns its " +
            "own frame. The isolation is structural — a second `<ChartAxis>` " +
            "is a second React context instance — but only while the " +
            "providers stay inside the routes. Lifted into `App.tsx` or into " +
            "a shared shell, two plots of different widths report into one " +
            "`price` slot and the shared width becomes whichever route " +
            "rendered last, which nothing below a person with both screens " +
            "open can see. If two surfaces genuinely need to agree about a " +
            "window, that is `FRONTEND-STATE.md` §1's own reversal trigger " +
            "(*the first piece of state two features must agree about that " +
            "neither owns*) and a decision to escalate, not a provider moved " +
            "up a level.",
        );
      }
    },
  },
  {
    id: "a-finding-names-a-step-that-was-started",
    claim:
      "A `Finding` that reaches `FINDING_CREATED` either carries the " +
      "`stepId` of a `Step` the orchestrator actually started, or carries no " +
      "`stepId` at all — `createSynthesisFinding` and the " +
      "`FindingSynthesiser` seam both take `Pick<FindingStamp, " +
      '"findingId">`, the backend mints a `StepId` in exactly one place, and ' +
      "the frontend reducer routes a composed finding before `updateStep` " +
      "can see it.",
    check() {
      // **Task 8.6.3, and the highest-value guard that task owes.**
      //
      // The defect: the synthesis is emitted with a minted or borrowed
      // `stepId` *so it has somewhere to land*. It reads as the obvious
      // repair the moment a composed claim does not appear on screen, and it
      // is silent — `updateStep`'s fallback matches `step.id === undefined`,
      // **the earliest row still holding room**, so the claim is painted onto
      // an unrelated **queued** row. CI cannot produce that collision at all:
      // it has zero bars, so its seven steps all settle and all seven rows
      // fill before the synthesis is composed. The pair it needs is a run
      // where a row is still queued when a composed finding arrives, which is
      // only reachable on a store with bars and a reader watching.
      //
      // ## The three clauses, each a thing a re-implementer cannot avoid
      //
      // To give a composed finding a step id you must first give it somewhere
      // to receive one (clause A) or mint a second `StepId` (clause B) — and
      // to have the browser treat it as a step's finding you must let it
      // reach `updateStep` (clause C). Keying on the *mint's own parameter
      // type* rather than on the absence of a field is what makes clause A
      // survive a rewrite: the narrowed `Pick` is the only reason a caller
      // cannot pass a step id by accident.
      const MINT = "packages/shared/src/finding.ts";
      const SEAM = "apps/backend/src/finding-synthesiser.ts";
      const REDUCER =
        "apps/frontend/src/investigations/investigation-checklist-state.ts";
      const NARROWED = 'Pick<FindingStamp, "findingId">';

      for (const file of [MINT, SEAM]) {
        const text = withoutComments(readAnchored(resolve(REPO_ROOT, file)));
        if (!text.includes(NARROWED)) {
          throw new InvariantFailure(
            `${file} no longer takes a stamp narrowed to ` +
              `\`${NARROWED}\`. A composed finding belongs to no step, and ` +
              "that narrowing is the whole reason its producer cannot hand " +
              "one a `stepId` by accident. Widened to a full `FindingStamp`, " +
              "the synthesis acquires a step id that matches no started step, " +
              "`updateStep` falls back to the earliest row still holding " +
              "room, and the composed claim is drawn on an unrelated queued " +
              "row with nothing on screen saying so.",
          );
        }
      }

      // **Clause B — one mint of a `StepId` in the whole shipped backend**,
      // and it is the queued-step construction. A minted id for anything else
      // is, by definition, an id no `Step` in scope has.
      const minted = shippedSourceFiles()
        .map(({ path, text }) => ({ path: relative(REPO_ROOT, path), text }))
        .filter(({ path }) => path.startsWith("apps/backend/src/"))
        .flatMap(({ path, text }) =>
          text
            .split("\n")
            .filter((line) => /\btoStepId\s*\(/u.test(line))
            .map((line) => `${path}: ${line.trim()}`),
        );

      if (minted.length !== 1 || !minted[0].includes("id: toStepId(")) {
        throw new InvariantFailure(
          "The shipped backend mints a `StepId` on " +
            `${String(minted.length)} line(s), and this check expects ` +
            "exactly one — the queued-step construction in " +
            "`scripted-agent-provider.ts`, where it is assigned to a " +
            "`Step`'s own `id`:\n      " +
            (minted.length === 0 ? "(none)" : minted.join("\n      ")) +
            "\n    Every other `StepId` in this backend is read off a step " +
            "already in scope. A second mint is an id no started step has, " +
            "which is the one way a `FINDING_CREATED` can name a step that " +
            "does not exist.",
        );
      }

      // **Clause C — the frontend's own half.** The reducer's
      // `FINDING_CREATED` case must test for the composed arm BEFORE it calls
      // `updateStep`, so the placeholder fallback is unreachable for a finding
      // with no step.
      const reducer = withoutComments(
        readAnchored(resolve(REPO_ROOT, REDUCER)),
      );
      const caseAt = reducer.indexOf('case "FINDING_CREATED":');
      if (caseAt === -1) {
        throw new InvariantFailure(
          `${REDUCER} no longer holds a \`case "FINDING_CREATED":\`, and it ` +
            "is this clause's anchor. The reducer moved; repoint this check " +
            "in the same change.",
        );
      }
      const body = reducer.slice(caseAt);
      const composedAt = body.indexOf('"composed" in finding');
      const updateAt = body.indexOf("updateStep(");

      if (composedAt === -1 || (updateAt !== -1 && composedAt > updateAt)) {
        throw new InvariantFailure(
          `${REDUCER}'s \`FINDING_CREATED\` case reaches \`updateStep\` ` +
            'before it tests `"composed" in finding`' +
            (composedAt === -1 ? " (it does not test it at all)" : "") +
            ". That function's fallback matches `step.id === undefined` — " +
            "the earliest row still holding room — so a composed finding " +
            "reaching it is drawn on an unrelated queued row. The test comes " +
            "first, and its position is the guarantee rather than a reading " +
            "order.",
        );
      }
    },
  },
  {
    id: "the-synthesis-claim-states-no-figure",
    claim:
      "The composed claim's own module (`packages/shared/src/" +
      "synthesis-claim.ts`) states no figure: it imports no VALUE, its code " +
      "holds no digit, its builder receives only a name and a closed word — " +
      "never a reading — and its one call site assigns `claim:` from that " +
      "builder alone rather than concatenating a figure onto it.",
    check() {
      // **Task 8.6.3.** The defect: the next author widens the claim to
      // restate `-4.2%` and the three breadth counts *so the headline reads
      // well*, reinstating a second home for facts the two source rows draw a
      // hundred pixels below, where two copies read at different instants can
      // disagree. It reads as an improvement in review, which is why it needs
      // a check rather than a convention. AC 3 was corrected twice before
      // settling on **no figure at all**, and the sentence that governs is
      // `PRODUCT_SPEC.md` §15's own figure-free claim line.
      //
      // `comparison-absence.ts`'s header is the precedent — *"There is no
      // number anywhere in this file, which is a property a test asserts
      // rather than a convention"* — and this is that property made
      // mechanical, because a test over today's string is green the moment
      // somebody adds a parameter and a template.
      //
      // ## The clause a re-implementer cannot avoid writing
      //
      // **A parameter that could carry a reading, or a call site that
      // concatenates one.** A figure has to come from somewhere, and there are
      // exactly three doors: a formatter this module imports, a reading its
      // builder is handed, or a figure appended **at the call site**. The digit
      // clause catches a literal, the import clause catches the formatter, the
      // parameter clause catches the reading, and the call-site clause catches
      // the third — which the first three were green on, verbatim:
      // `claim: `${synthesisClaim(industry, relation)} · ${formatCount(n)}``
      // contains no digit in this module, imports nothing into it, and changes
      // no parameter of it. Found by this task's own review (2026-12-27), and
      // the comment that claimed two doors is corrected rather than reworded.
      //
      // **The import clause is `no VALUE import` rather than `no import`**
      // since 2026-12-27: the module takes `import type { PriceDirection }`,
      // which is erased at emit and can carry nothing. A formatter is a value,
      // so the narrowing costs the clause nothing.
      const FILE = "packages/shared/src/synthesis-claim.ts";
      const text = readAnchored(resolve(REPO_ROOT, FILE));
      const code = withoutComments(text);

      if (/\d/u.test(code)) {
        throw new InvariantFailure(
          `${FILE}'s code holds a digit, and the composed claim states no ` +
            "figure at all. A literal quantity in this sentence is a second " +
            "home for a fact the two source findings already carry — and a " +
            "literal drifts the day the universe changes, with nothing " +
            "failing.",
        );
      }

      const valueImports = code
        .split("\n")
        .filter((line) => /^\s*import\b/u.test(line))
        .filter((line) => !/^\s*import type\b/u.test(line));
      if (valueImports.length > 0) {
        throw new InvariantFailure(
          `${FILE} imports a VALUE:\n      ` +
            valueImports.map((line) => line.trim()).join("\n      ") +
            "\n    It is the one module in this product that must be able to " +
            "say — and have checked — that it cannot reach a number formatter. " +
            "`finding-claim.ts` imports `formatCount`, which is exactly why " +
            "the composed claim lives here instead of as a fourth grammar in " +
            "that file. An `import type` is erased at emit and carries " +
            "nothing, which is why the clause is about values rather than " +
            "about imports.",
        );
      }

      const builder = /synthesisClaim\s*=\s*\(([^)]*)\)/u.exec(code);
      if (builder === null) {
        throw new InvariantFailure(
          `${FILE} no longer declares \`synthesisClaim\` as an arrow with a ` +
            "readable parameter list, and that list is this check's anchor. " +
            "Repoint it in the same change.",
        );
      }
      const parameters = builder[1]
        .split(",")
        .map((parameter) => parameter.trim())
        .filter((parameter) => parameter.length > 0);

      // **Two parameters since 2026-12-27**, and the clause is about their
      // TYPES rather than their count: the relation is a closed word from this
      // module's own four-member vocabulary, which is the one thing besides a
      // name that cannot carry a quantity. A third parameter, or either of
      // these retyped to a number or a record, is the door being shut.
      const EXPECTED = [
        /^industry:\s*string$/u,
        /^relation:\s*SynthesisRelation$/u,
      ];
      const shaped =
        parameters.length === EXPECTED.length &&
        EXPECTED.every((pattern, index) => pattern.test(parameters[index]));
      if (!shaped) {
        throw new InvariantFailure(
          "`synthesisClaim` receives " +
            `${String(parameters.length)} parameter(s) — ` +
            `${parameters.join(", ") || "(none)"} — and this check expects ` +
            "exactly `industry: string` and `relation: SynthesisRelation`. To " +
            "put a figure in a composed claim you must first give this " +
            "function somewhere to receive a reading, and that is the thing " +
            "being refused: the figures live on the two source findings, " +
            "which AC 5's own navigation is for.",
        );
      }

      // **The third door: the call site** (added 2026-12-27 by this task's own
      // review, which found the three clauses above green on it). The one
      // producer must assign `claim:` from the builder and nothing else — no
      // template, no `+`, no second term.
      const PRODUCER = "apps/backend/src/finding-synthesiser.ts";
      const producer = withoutComments(
        readAnchored(resolve(REPO_ROOT, PRODUCER)),
      );
      const assignments = producer
        .split("\n")
        .filter((line) => /\bclaim:/u.test(line))
        .map((line) => line.trim());

      if (assignments.length === 0) {
        throw new InvariantFailure(
          `${PRODUCER} assigns no \`claim:\` at all, and that assignment is ` +
            "this clause's anchor. The producer moved; repoint this check in " +
            "the same change.",
        );
      }

      const concatenated = assignments.filter(
        (line) => !/^claim: synthesisClaim\([^)]*\),$/u.test(line),
      );
      if (concatenated.length > 0) {
        throw new InvariantFailure(
          `${PRODUCER} builds a composed claim from more than the builder:` +
            "\n      " +
            concatenated.join("\n      ") +
            "\n    A figure appended here is a figure in the claim, however " +
            "clean the builder is — and it is the one door the digit, import " +
            "and parameter clauses above cannot see. `claim:` reads " +
            "`synthesisClaim(…)` and nothing else.",
        );
      }
    },
  },
  {
    id: "the-synthesiser-is-not-a-tool",
    claim:
      "The finding synthesiser is not registered as an analytical tool — no " +
      "`TOOL_NAMES` member names one — and it receives a collection of " +
      "`Finding`s, which no `AnalyticalTool` may.",
    check() {
      // **Task 8.6.3, and HALF of this is already covered rather than new.**
      //
      // `a-tool-takes-no-channel-to-another-step` holds the channel: a tool's
      // `run` takes its own input and a `ToolContext` and nothing else, on the
      // contract file itself, so a function receiving a list of findings
      // cannot be an `AnalyticalTool` without that check going red first. What
      // it cannot see is the **registration** — `synthesize_finding` added to
      // `TOOL_NAMES` so the thing paints a row — which is a different file and
      // a different failure: the pipeline would gain an eighth step whose
      // `description` a reader meets on the checklist, for a producer that
      // runs once after the pipeline and composes claims rather than reading
      // anything.
      //
      // The second clause is the positive half: the seam really does take the
      // channel a tool may not, so *this is not a tool* is a property of its
      // signature rather than of where it happens to be wired.
      const VOCABULARY = "packages/shared/src/investigation.ts";
      const SEAM = "apps/backend/src/finding-synthesiser.ts";

      const vocabulary = withoutComments(
        readAnchored(resolve(REPO_ROOT, VOCABULARY)),
      );
      const names = /export const TOOL_NAMES = \[([\s\S]*?)\] as const;/u.exec(
        vocabulary,
      );
      if (names === null) {
        throw new InvariantFailure(
          `${VOCABULARY} no longer declares \`TOOL_NAMES\` as a ` +
            "`[…] as const`, and it is this clause's anchor. Repoint this " +
            "check in the same change.",
        );
      }
      if (/synth/iu.test(names[1])) {
        throw new InvariantFailure(
          "`TOOL_NAMES` names a synthesiser:\n      " +
            names[1].trim().replace(/\n\s*/gu, " ") +
            "\n    A synthesiser is not a tool. It composes a claim from " +
            "claims already minted, after the pipeline, on " +
            "`get_related_securities`' precedent (`PRODUCT_SPEC.md` §17's " +
            "amendment 3) — so registering it here gives the checklist an " +
            "eighth row for something that measures nothing, and gives it a " +
            "`stepId` the composed arm deliberately has no member for.",
        );
      }

      const seam = withoutComments(readAnchored(resolve(REPO_ROOT, SEAM)));
      // **Anchored on the INTERFACE, never on the file**, and that narrowing is
      // this clause's own planted-defect finding rather than a refinement: the
      // first draft scanned the whole file, and this module's private
      // `claimOfKind` helper takes `findings: readonly Finding[]` too — so a
      // plant that changed the seam's own parameter to a `ReadonlyMap` left the
      // check **green**, satisfied by a helper nobody calls from outside. The
      // transcript of it passing wrongly is in this task's own record.
      const compose =
        /export interface FindingSynthesiser \{[\s\S]*?readonly compose: \(([\s\S]*?)\) =>/u.exec(
          seam,
        );
      if (compose === null) {
        throw new InvariantFailure(
          `${SEAM} no longer declares \`FindingSynthesiser.compose\` as an ` +
            "arrow with a readable parameter list, and that list is this " +
            "clause's anchor. Repoint this check in the same change.",
        );
      }
      // **The NEGATIVE clause, and it is the half that actually holds the
      // channel shut** (added 2026-12-27 by this task's own review). The
      // positive clause below asserts `compose` HAS the findings channel; it
      // says nothing at all about a **second** parameter beside it, so the
      // widening it was written to prevent — the orchestrator handing this
      // producer the step list or a tool's own outcome — left it green.
      //
      // Two conjuncts, because two different authors write the two defects: a
      // new parameter, and an existing one retyped to carry a step or an
      // outcome inside it.
      // **Split on NEWLINES, never on commas** — the parameters are declared
      // one per line and the stamp's own type carries a comma inside its angle
      // brackets, so a comma split reported four parameters and went red on
      // correct code. Found on this clause's first run.
      const admitted = compose[1]
        .split("\n")
        .map((parameter) => parameter.trim().replace(/,$/u, ""))
        .filter((parameter) => parameter.length > 0);
      const ADMITTED = [
        /^subjectSymbols:\s*readonly Ticker\[\]$/u,
        /^findings:\s*readonly Finding\[\]$/u,
        /^stamp:\s*Pick<FindingStamp, "findingId">$/u,
      ];
      const widened =
        admitted.length !== ADMITTED.length ||
        !ADMITTED.every((pattern, index) => pattern.test(admitted[index]));
      if (widened) {
        throw new InvariantFailure(
          `${SEAM}'s \`FindingSynthesiser.compose\` admits ` +
            `${String(admitted.length)} parameter(s) — ` +
            `${admitted.join(" | ") || "(none)"} — and this check admits ` +
            "exactly the subject, the findings and a stamp narrowed to a " +
            "finding id. A fourth channel, or any of these three retyped, is " +
            "the widening this guard exists to refuse: a producer that can " +
            "see a `Step`, a `ToolOutcome` or an `InvestigationEvent` is a " +
            "producer whose claim is a function of the pipeline's own shape " +
            "rather than of the claims it composes, and " +
            "`a-tool-takes-no-channel-to-another-step` forbids exactly that " +
            "one layer down. If a widening is genuinely wanted, say what was " +
            "admitted and why in the seam's own docblock and here together.",
        );
      }

      if (!/findings:\s*readonly Finding\[\]/u.test(compose[1])) {
        throw new InvariantFailure(
          `${SEAM}'s \`FindingSynthesiser.compose\` no longer receives ` +
            "`findings: readonly Finding[]`, " +
            "which is the channel `a-tool-takes-no-channel-to-another-step` " +
            "forbids an `AnalyticalTool` and is therefore the positive proof " +
            "that this producer is not one. If the seam genuinely changed " +
            "shape, say so here and in that check's own reasoning together — " +
            "the two are one argument split across two files.",
        );
      }
    },
  },

  {
    id: "the-anomaly-record-never-says-history",
    claim:
      "No sentence `Anomaly history` draws contains the word `history`: the " +
      "region's three files never say it, the component draws no literal " +
      "text of its own, and the one vocabulary it composes a sentence from " +
      "outside those files is pinned by name and read for the word (Task " +
      "8.7.3, Story 8.7's Gate 1; third clause added 2026-12-31).",
    check() {
      // **The Product Owner kept the region's name and made the mitigation
      // binding**, which is the whole reason this is a check rather than a
      // sentence in a task file. `history` already carries **three**
      // reader-facing senses on `/securities/:symbol`: the stored bars the
      // chart draws, how deep our IEX listening goes (`too little IEX
      // history`, ~100 px above this region), and the 60-session baseline
      // sample a percentile is taken against. A fourth sense in this region's
      // own absence sentences puts two of them 500 px apart, in a product
      // whose entire claim is that it says precisely what it measured.
      //
      // ## The defect the next author writes in good faith
      //
      // `No scoring history yet.` It is shorter than
      // `No session has been scored here yet.`, it reads naturally under a
      // heading that says `Anomaly history`, and **nothing else in this
      // repository objects**: it typechecks, it lints, it renders, and the
      // component test's own `not.toContain("history")` only covers the
      // states it happens to drive.
      //
      // ## The two clauses catch two different authors
      //
      // **The first** is the word, in the region's own three source files
      // with comments stripped — every one of which is free of it today and
      // all of which say so in prose that the stripper removes.
      //
      // **The second is the positive half**: the component renders no
      // literal text at all. Without it, the first clause is avoidable by
      // typing the sentence straight into the JSX of a file the first clause
      // does not read — which is the one route a grep over three modules
      // cannot close, because a sentence in markup is not a string literal
      // and does not have to be imported from anywhere.
      //
      // **The third closes the one route the first two left open, and its
      // condition had ALREADY FIRED inside the change that wrote it** (found
      // by review, 2026-12-31). The first two clauses read three files, and
      // the stated condition for widening them was *the first sentence this
      // region draws that is built outside `scored-sessions.ts`* — which the
      // landmark sentence already was: `notScoredBecause` and
      // `INAPPLICABLE_REASONS` both live in `anomaly-score.ts`, a **fourth**
      // module, and that module carries three reader-facing strings with the
      // forbidden word in them (`too little IEX history`, `no IEX volume
      // history`, `no history to rank it`). So the obvious next move on this
      // surface — saying *why* a non-landmark security has no score, through
      // the same composition — would have printed
      // `Not scored · too little IEX history.` in this region with both
      // clauses green.
      //
      // **It guards the composition rather than the module**, which is the
      // narrower cut: adding `anomaly-score.ts` to the corpus above would go
      // red on `REFUSAL_REASONS`, which is correct code belonging to a
      // different region ~400 px up this same screen. Instead the check
      // pins **which** names this region may compose a sentence from, and
      // asserts that the one vocabulary it does import is free of the word.
      // Reaching for `REFUSAL_REASONS` is then red at the import, before any
      // sentence exists.
      //
      // ## What this does NOT prove
      //
      // That the word cannot reach the screen at all. A sentence built from a
      // **fifth** module, imported under a name this check does not know,
      // would still escape — but it can no longer be built from the one
      // module this region actually reaches into. **Condition for widening it
      // again: the first sentence this region draws that is composed from a
      // module other than `scored-sessions.ts` and `anomaly-score.ts`.** Note
      // the region also draws `symbol`, which comes off the wire and which no
      // check here can constrain; a security called `HISTORY` would print it
      // and would be correct.
      const REGION = [
        "apps/frontend/src/market/scored-sessions.ts",
        "apps/frontend/src/market/anomaly-history.ts",
        "apps/frontend/src/components/AnomalyHistory/AnomalyHistory.tsx",
      ];

      for (const path of REGION) {
        const text = withoutComments(
          readAnchored(resolve(REPO_ROOT, path)),
        ).replaceAll(/"[^"\n]*\.(?:js|css)"/gu, '""');

        // **`\b` on both sides, which is what makes the identifiers
        // invisible.** `AnomalyHistory`, `ANOMALY_HISTORY_SLOTS` and
        // `anomalyHistory` each put a word character either side of the
        // capital `H`, so none of them matches — while `anomaly-history`,
        // `scoring history` and `No history yet` all do. That is the right
        // line: this region's own type and function names must keep saying
        // what they are about, and only the *prose* is forbidden the word.
        const saying = text
          .split("\n")
          .filter((line) => /\bhistory\b/iu.test(line))
          .map((line) => line.trim());

        if (saying.length > 0) {
          throw new InvariantFailure(
            `${path} says the word \`history\` outside a comment:\n` +
              saying.map((line) => `      ${line}`).join("\n") +
              "\n    Gate 1 kept this region's name on the condition that its " +
              "own sentences never use the word, because `history` already " +
              "names three other things on this same screen. Say what is " +
              "actually meant — `scored sessions`, `IEX minutes`, `the " +
              "baseline sample` — or, if the mitigation is genuinely being " +
              "withdrawn, withdraw it in Story 8.7's `STORY.md` first.",
          );
        }
      }

      // The positive half. A JSX text node is text between a `>` and a `<`
      // with no brace in it; two consecutive letters is what tells a sentence
      // from the printed scale's own `100` and `0`, which are the only
      // literal children this component has and are figures rather than
      // prose.
      const COMPONENT =
        "apps/frontend/src/components/AnomalyHistory/AnomalyHistory.tsx";

      const markup = withoutComments(
        readAnchored(resolve(REPO_ROOT, COMPONENT)),
      );
      // **`(?<![=!])` and the `();` exclusions are a false positive this
      // check produced on 2026-12-31**, and they are why the clause is
      // narrower than it looks. The first draft matched any `>` — including
      // the one in `=>` — so an arrow function followed later by JSX with no
      // brace between them read as a text node, and
      // `(session) => session.score !== undefined).length,` was reported as
      // drawn prose. Real JSX text in this region carries neither `;` nor a
      // paren, so excluding both keeps every defect this is written for and
      // drops the code.
      const literals = [
        ...markup.matchAll(/(?<![=!])>([^<>{}();]*[A-Za-z]{2}[^<>{}();]*)</gu),
      ]
        .map((match) => match[1].trim())
        .filter((text) => text !== "");

      if (literals.length > 0) {
        throw new InvariantFailure(
          `${COMPONENT} draws literal text of its own:\n` +
            literals.map((text) => `      ${text}`).join("\n") +
            "\n    Every sentence this region draws is built in " +
            "`scored-sessions.ts`, which is what makes the clause above " +
            "complete: a sentence typed into markup is not a string literal, " +
            "is imported from nowhere, and is invisible to a grep over the " +
            "modules. Put the words in that module and draw the value.",
        );
      }

      // The third clause. See the reasoning above: this region composes one
      // sentence out of a module the first clause does not read, and that
      // module carries the forbidden word in a neighbouring record.
      const SENTENCES = "apps/frontend/src/market/scored-sessions.ts";
      const VOCABULARY = "apps/frontend/src/market/anomaly-score.ts";

      // **The names, not the module.** `REFUSAL_REASONS` is one token away
      // from here and three of its values say `history`.
      const ADMITTED = ["INAPPLICABLE_REASONS", "notScoredBecause"];

      const sentences = withoutComments(
        readAnchored(resolve(REPO_ROOT, SENTENCES)),
      );

      const imported =
        /import\s*\{([^}]*)\}\s*from\s*"\.\/anomaly-score\.js"/u.exec(
          sentences,
        );

      if (imported === null) {
        throw new InvariantFailure(
          `${SENTENCES} no longer imports from \`./anomaly-score.js\`, which ` +
            "is where this check knows the region's landmark sentence comes " +
            "from. If the vocabulary moved, move this clause with it — an " +
            "anchor that matches nothing passes vacuously, which is the one " +
            "failure mode a grep-shaped check has.",
        );
      }

      const names = (imported[1] ?? "")
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
        .sort();

      if (names.join(" ") !== [...ADMITTED].sort().join(" ")) {
        throw new InvariantFailure(
          `${SENTENCES} imports \`${names.join(", ")}\` from ` +
            "`anomaly-score.ts`, where this check admits only " +
            `\`${ADMITTED.join(", ")}\`.\n` +
            "    That module is this region's one door into a vocabulary the " +
            "word-grep above does not read, and `REFUSAL_REASONS` — one " +
            "token away — says `too little IEX history`, `no IEX volume " +
            "history` and `no history to rank it`. Composing a sentence from " +
            "it would print `history` in a region whose name already means " +
            "three other things. If a wider import is genuinely wanted, say " +
            "what was admitted and why here and in the module together.",
        );
      }

      const vocabulary = withoutComments(
        readAnchored(resolve(REPO_ROOT, VOCABULARY)),
      );

      const record = /INAPPLICABLE_REASONS[^=]*=\s*\{([^}]*)\}/u.exec(
        vocabulary,
      );

      if (record === null) {
        throw new InvariantFailure(
          `${VOCABULARY} no longer declares \`INAPPLICABLE_REASONS\` as an ` +
            "object literal this check can read. It is the one vocabulary " +
            "the region above composes a sentence from, so it is read here " +
            "rather than trusted.",
        );
      }

      const reasons = [...(record[1] ?? "").matchAll(/:\s*"([^"]*)"/gu)].map(
        (match) => match[1] ?? "",
      );

      if (reasons.length === 0) {
        throw new InvariantFailure(
          `${VOCABULARY}'s \`INAPPLICABLE_REASONS\` reads as empty, which it ` +
            "is not — the extraction has gone stale and is passing " +
            "vacuously. Fix the match rather than the claim.",
        );
      }

      const saying = reasons.filter((reason) => /\bhistory\b/iu.test(reason));

      if (saying.length > 0) {
        throw new InvariantFailure(
          `${VOCABULARY}'s \`INAPPLICABLE_REASONS\` says the word ` +
            `\`history\`:\n${saying.map((r) => `      ${r}`).join("\n")}\n` +
            "    `Anomaly history` draws these words verbatim for the " +
            "fifteen landmarks, so a `history` here reaches that region's " +
            "own sentences — which Gate 1 forbids — while the word-grep " +
            "above stays green, because this module is correctly outside its " +
            "corpus.",
        );
      }
    },
  },

  {
    id: "a-history-of-scores-reads-the-policy-that-minted-them",
    claim:
      "Every shipped file that reads `session_composite_scores` also reads the " +
      "pass row and its six policy columns, so a stored score is never drawn " +
      "without the weights and band floors it was minted under (Task 8.7.4, " +
      "ADR 0052).",
    check() {
      // **A stored score is a cache of a POLICY, not a record of an
      // observation** — `0017` §1 says so in as many words, and §5 says the
      // weights and the band floors live on the **pass** row rather than on the
      // score row precisely so a later bundle cannot silently restate them.
      //
      // ## The defect
      //
      // A second reader of this table — a security's own record, an export, a
      // tool for Epic 10's agent — that selects the score rows and draws them.
      // Every figure it draws is correct; what it cannot do is **say over what
      // span its figures are comparable**, because two scores minted under
      // different weights are two different quantities with the same name and
      // two minted under different floors carry two different words for the
      // same figure. The surface then invites exactly the comparison the
      // region's own span clause exists to bound.
      //
      // ## The clause is keyed on THE JOIN, never on a type name
      //
      // A re-implementer cannot read these rows without naming the table in a
      // `selectFrom`, and cannot answer the policy question without naming the
      // pass table and its columns. A clause keyed on `StoredCompositePolicy-
      // Figures` or on `AnomalyHistoryResponse` would be avoidable by anyone
      // who declared their own shape — which is what the next reader of a
      // 25-column table does.
      //
      // Note it does **not** require a SQL `join`: both shipped readers use two
      // statements rather than one, deliberately (`readNewestSession`'s own
      // arrangement — the pass read is the authoritative session list and the
      // score read is bounded on it). What is required is that one file answers
      // both questions, which is what makes the comparison derivable at all.
      //
      // ## What it does NOT prove
      //
      // That the policy reaches a reader. A file can read all six figures and
      // throw them away — which is precisely what this product did between
      // Tasks 8.7.2 and 8.7.4, with `policyBreak` on the wire and no file under
      // `apps/frontend/src` mentioning it. That half is
      // `a-broken-session-is-counted-never-dropped`'s anchor.
      const SCORES = "session_composite_scores";
      const PASSES = "session_composite_score_passes";

      // The six §5 names. All six rather than a representative one: a weight
      // change moves what a score **is** and a floor change moves what its
      // **word** is, and a reader that compared three of them would answer *the
      // policy held* on a floor-only change.
      const POLICY_COLUMNS = [
        "price_weight",
        "excess_weight",
        "volume_weight",
        "elevated_floor",
        "high_floor",
        "extreme_floor",
      ];

      const READS_SCORES = new RegExp(
        String.raw`selectFrom\(\s*"${SCORES}"`,
        "u",
      );

      const readers = [];
      const offenders = [];

      for (const { path, text } of shippedSourceFiles()) {
        const file = relative(REPO_ROOT, path);

        // A **read**, not a declaration: `schema.ts` names every table in this
        // database and queries none of them.
        if (!READS_SCORES.test(text)) continue;

        readers.push(file);

        const missing = [PASSES, ...POLICY_COLUMNS].filter(
          (name) => !text.includes(name),
        );

        if (missing.length > 0) {
          offenders.push(`${file}: never names ${missing.join(", ")}`);
        }
      }

      // The anchor. A check that is vacuous when the reader is deleted reports
      // a pass on the one state it cannot tolerate.
      if (readers.length === 0) {
        throw new InvariantFailure(
          `No shipped file issues \`selectFrom("${SCORES}")\` at all, so this ` +
            "check has nothing to say. Either both readers lost their query — " +
            "which means `/`'s `Unusual activity` and `Anomaly history` draw " +
            "nothing — or the call moved behind a name this pattern cannot " +
            "see. Repoint it in the same change.",
        );
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} shipped file(s) read stored composite ` +
            "scores without the pass row that says what minted them:\n      " +
            offenders.join("\n      ") +
            `\n    \`${PASSES}\` is where the POLICY lives (\`0017\` §5) — ` +
            "three weights and three band floors, per session, check-" +
            "constrained. A stored score is a **cache of a policy** rather " +
            "than a record of an observation (`0017` §1), so a surface drawing " +
            "more than one session's scores cannot say whether they are " +
            "comparable unless the file that read them also read those six " +
            "figures. Read the pass rows as the session list and bound the " +
            "score read on them, the way " +
            "`security-anomaly-history-store.ts` does.\n    And note what the " +
            "six figures do NOT cover: a factor's own **derivation** is " +
            "recorded nowhere, which is the change that actually fired in this " +
            "product's history — Epic 5's excess-span defect moved no column. " +
            "ADR 0052 carries the three dimensions and which two are " +
            "detectable.",
        );
      }
    },
  },

  {
    id: "a-broken-session-is-counted-never-dropped",
    claim:
      "No shipped file removes a session from a drawn record because its pass " +
      "disagreed, or because its stored figures did not re-mint: the flag is " +
      "counted and the record is drawn whole (Task 8.7.4, ADR 0052).",
    check() {
      // **The defect the next author writes in good faith is one line**:
      //
      //     const drawn = sessions.filter((s) => s.policyBreak !== true);
      //
      // It is a reasonable-looking repair — *don't draw figures we cannot
      // compare* — and what it produces is a **shortened record that looks
      // complete**: sixty slots with a hole in them, a depth sentence counted
      // off the survivors, and nothing anywhere saying a session was removed.
      // The same shape with `disagreed` drops the rows whose stored figures did
      // not reproduce, which is `0017` §5's detectability argument thrown away
      // at the surface that was supposed to show it.
      //
      // **Nothing else sees it.** It typechecks, it lints, the region renders,
      // and every assertion about *the page agrees with the frame* stays green
      // — `CLAUDE.md`'s own pass-through rule, because the frame still carries
      // every session and only the drawing is short.
      //
      // ## The sanctioned shape is a COUNT, which is why a filter is the line
      //
      // `spanClause` reaches the flag with a loop and a `+= 1`, and states a
      // break in one sentence beside the whole record. A `filter` is red here
      // even when it is only counting (`.filter(…).length`) — a narrower clause
      // that tried to tell counting from dropping would be reading the shape of
      // an expression, and a loop is one line.
      const FLAGS = ["policyBreak", "disagreed"];

      // The reader this task added, which is the thing whose absence makes
      // everything above vacuous: the wire carried `policyBreak` from Task
      // 8.7.2 and **no file under `apps/frontend/src` mentioned it** for nine
      // days.
      const READER = "apps/frontend/src/market/scored-sessions.ts";

      const offenders = [];

      for (const { path, text } of shippedSourceFiles()) {
        const file = relative(REPO_ROOT, path);

        // A bounded window after each `.filter(`, stopped at the statement's
        // own end, so a flag read two statements later is not reported. The
        // window is generous because Prettier wraps a long predicate.
        for (const match of text.matchAll(/\.filter\(/gu)) {
          const window = text
            .slice(match.index, match.index + 300)
            .split(";")[0];

          for (const flag of FLAGS) {
            if (window.includes(flag)) {
              offenders.push(`${file}: .filter(… ${flag} …)`);
            }
          }
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} shipped filter(s) select sessions on a ` +
            "break or a disagreement:\n      " +
            offenders.join("\n      ") +
            "\n    A session whose pass applied different weights or band " +
            "floors is **stated**, never removed: the strip draws a column for " +
            "every carried pass and the footer says the figures changed, " +
            "because a shortened record is one that looks complete and is not. " +
            "Count the flag with a loop and say so in one sentence — " +
            "`spanClause` in " +
            `${READER} is the shape. A \`.filter(…).length\` is red here too, ` +
            "deliberately: telling counting from dropping means reading the " +
            "shape of an expression, and a loop costs one line.",
        );
      }

      const reader = shippedSourceFiles().find(
        ({ path }) => relative(REPO_ROOT, path) === READER,
      );

      if (reader === undefined || !reader.text.includes("policyBreak")) {
        throw new InvariantFailure(
          `${READER} no longer reads \`policyBreak\`, and nothing else in ` +
            "`apps/frontend/src` does either — which is the exact state this " +
            "product was in for nine days: the backend derived the flag, the " +
            "wire carried it, the predicate validated it, and no browser read " +
            "it. If the span clause moved, move this anchor with it; if it " +
            "was deliberately withdrawn, withdraw ADR 0052's decision 2 in the " +
            "same change.",
        );
      }

      // **Agreement IS the absence**, which is the wire's own rule: the flag is
      // `true` or omitted and a `false` never reaches a browser. A branch on
      // `=== false` is therefore dead code that reads as live, and the reader
      // that writes one has misunderstood which state is the default.
      if (/policyBreak\s*[=!]==?\s*false/u.test(reader.text)) {
        throw new InvariantFailure(
          `${READER} compares \`policyBreak\` to \`false\`, which no body this ` +
            "product serves ever carries: `isAnomalyHistorySession` refuses a " +
            "`false` outright, because a producer spelling *they agree* " +
            "explicitly would give agreement two spellings. Compare to `true` " +
            "or test for absence.",
        );
      }
    },
  },

  {
    id: "a-database-test-creates-its-own-database",
    claim:
      "Every `*.database.test.ts` names a database of its own and that name " +
      "is never a developer's or a deployment's: the suite writes, and the " +
      "store it must not write to holds the only real composite rows on this " +
      "machine with no column telling a seeded row from a generated one " +
      "(Task 8.7.5).",
    check() {
      // **The failure this forbids is silent and permanent**, which is the
      // whole reason it is mechanical rather than a convention.
      //
      // Sixteen suites under `apps/backend/src` each `create database`, migrate
      // it, write to it and drop it. The defect the next author writes is not
      // malicious and does not look wrong: they copy a neighbour, delete the
      // `TEST_DATABASE_NAME` line because `process.env.DATABASE_NAME` is
      // already set by `loadConfig`, and the suite then seeds **the store the
      // developer is looking at**. `session_composite_scores` has no
      // `synthetic` column and no provenance flag, `recorded_at` does not tell
      // a seeded row from a generated one, and `/`'s `Unusual activity` would
      // immediately rank the fabrications. Nothing would ever report it — the
      // suite passes, the page draws, and the only symptom is a figure nobody
      // can later explain.
      //
      // And there is no `afterAll` that can undo it: the drop runs against the
      // name the suite chose, so a suite pointed at `marketpulse` would drop
      // **that**.
      //
      // ## What it keys on, and why that clause rather than the obvious one
      //
      // The obvious clause is *the file contains the word `marketpulse_vitest`*
      // — which is a naming convention and is avoidable by choosing any other
      // prefix. The clause a re-implementer cannot avoid is the pair: a suite
      // that issues `create database` must pass a name to it, and that name
      // must not be the one `loadConfig` resolved. So this reads the argument
      // of the `create database` and refuses a literal that is not its own
      // constant, and refuses a constant whose value is a store anyone uses.
      const FORBIDDEN = new Set(["marketpulse", "postgres", "template1"]);

      const suites = sourceFilesUnder(
        resolve(REPO_ROOT, "apps/backend/src"),
      ).filter(({ path }) => path.endsWith(".database.test.ts"));

      // The anchor. With no suite at all this check is vacuous and reports a
      // pass on the one state it cannot tolerate — somebody having deleted the
      // database level rather than kept it safe.
      if (suites.length === 0) {
        throw new InvariantFailure(
          "No `*.database.test.ts` under `apps/backend/src` at all, so this " +
            "check has nothing to say. Either the database level moved — in " +
            "which case move this corpus with it — or it was deleted, which " +
            "is a decision rather than a refactor.",
        );
      }

      const offenders = [];

      for (const { path, text } of suites) {
        const file = relative(REPO_ROOT, path);
        const body = withoutComments(text);

        const declared = /TEST_DATABASE_NAME\s*=\s*"([^"]+)"/u.exec(body)?.[1];

        if (declared === undefined) {
          offenders.push(
            `${file}: declares no \`TEST_DATABASE_NAME\`, so whatever it ` +
              "creates, migrates and drops is whatever `DATABASE_NAME` " +
              "happened to hold",
          );
          continue;
        }

        if (FORBIDDEN.has(declared)) {
          offenders.push(
            `${file}: \`TEST_DATABASE_NAME\` is \`${declared}\`, which is a ` +
              "store somebody reads",
          );
          continue;
        }

        // A `create database` whose argument is a literal rather than the
        // constant above is the same defect with the constant left in place
        // as decoration.
        // The captured name stops at the quote, backtick, paren or semicolon
        // that ends the statement, so the failure message names **the
        // database** rather than the punctuation after it — which the first
        // hand-performed break reported as ``marketpulse`);`` and is the kind
        // of message that makes a reader doubt the check rather than the code.
        const created = [
          ...body.matchAll(
            /create database\s+(?:if not exists\s+)?([^\s`'";)]+)/giu,
          ),
        ].map((match) => match[1]);

        for (const name of created) {
          if (!name.includes("TEST_DATABASE_NAME")) {
            offenders.push(
              `${file}: \`create database ${name}\` does not use its own ` +
                "`TEST_DATABASE_NAME`",
            );
          }
        }
      }

      if (offenders.length > 0) {
        throw new InvariantFailure(
          `${String(offenders.length)} database suite(s) could write to a ` +
            `store somebody reads:\n      ${offenders.join("\n      ")}\n` +
            "    A seeded composite row is indistinguishable from a generated " +
            "one in every column this schema has, so the poisoning is silent " +
            "and permanent.",
        );
      }
    },
  },
];

const failures = [];

// **`await`, and it is load-bearing rather than future-proofing.**
//
// The runner was synchronous until 2026-09-21, and a check that returned a
// promise would have had its rejection escape as an unhandled rejection while
// this loop recorded nothing and the run exited **0**. That is `CLAUDE.md`'s
// own warning — *an unhandled error is not a failed assertion, and the run can
// still exit 0* — which this repository has already paid for once, in a test
// suite that passed for two tasks while dialling a real socket.
//
// Awaiting a non-promise is a no-op, so every synchronous check above is
// unaffected.
for (const invariant of INVARIANTS) {
  try {
    await invariant.check();
  } catch (error) {
    if (!(error instanceof InvariantFailure)) throw error;
    failures.push({ invariant, message: error.message });
  }
}

if (failures.length > 0) {
  console.error("Invariants that no longer hold:\n");

  for (const { invariant, message } of failures) {
    console.error(`  ✗ ${invariant.id}`);
    console.error(`    ${invariant.claim}`);
    console.error(`    ${message}\n`);
  }

  console.error(
    `${String(failures.length)} of ${String(INVARIANTS.length)} invariants failed. ` +
      "Each one replaces an entry in docs/GAPS.md — read it there for why the " +
      "claim matters.",
  );
  process.exit(1);
}

console.log(`${String(INVARIANTS.length)} invariants hold.`);
