// Compute and store the 60-session distribution of 5-minute returns, per
// security. See `apps/backend/src/compute-baselines.ts` for where this runs and
// why it is not a timer in the backend process, and
// `docs/adr/0044-a-derived-aggregate-is-computed-nightly-and-keyed-by-the-session-it-is-for.md`
// for the decision.
//
// **The table this writes is DERIVED and recomputable**, which is what makes
// this command safe to re-run: a generation that already exists is updated
// rather than appended, so the pass converges on the store the way
// `pnpm universe` converges on the file.
//
// A thin wrapper over the mechanism, exactly as `prepare-indexes.mjs` is over
// `prepare-indexes.ts`: the repository's rule is that a root script is a
// wrapper or a mechanism, never half of each.
//
// **The window is read from `bar_coverage` by DEFAULT — the last session the
// backfill has COMPLETED — rather than from a flag**, because those two
// disagree between the bell and the nightly run and the disagreement is
// invisible in the stored row. `backfill.yml`'s nightly job passes nothing and
// that path is unchanged to the byte.
//
// **That is an argument about the DEFAULT and not a prohibition on an explicit
// override**, which is the distinction Task 8.7.1 drew when it added
// `--session <YYYY-MM-DD>`: the disagreement above is dangerous precisely
// because nobody chose it, and a named session is one somebody did choose — so
// a date that is not a real, completed trading session is **refused with a
// named reason** rather than scored. The flag exists because
// `compute-baselines.ts`' own stated reversal trigger — *"the first reader that
// must score a session the nightly runner has not yet written"* — fired on
// Story 8.7, whose whole subject is a history of more than one session.
//
// **The parsing, the vocabulary and the refusal prose are in the mechanism**
// (`apps/backend/src/baseline-session-argument.ts`), not here, for this file's
// own stated rule: a wrapper that validated arguments would be half a
// mechanism, and vitest cannot reach a `.mjs` that imports `dist/`.
import { existsSync } from "node:fs";
import { relative, resolve } from "node:path";
import process from "node:process";

const REPO_ROOT = resolve(import.meta.dirname, "..");
const RUNNER = resolve(REPO_ROOT, "apps/backend/dist/compute-baselines.js");

if (!existsSync(RUNNER)) {
  console.error(
    `\nCannot read ${relative(REPO_ROOT, RUNNER)} — run \`pnpm build\` first.\n`,
  );
  process.exit(1);
}

/** @type {{ computeBaselines: (argv: readonly string[]) => Promise<{ exitCode: 0 | 1, lines: readonly string[], errors: readonly string[] }> }} */
const { computeBaselines } = await import(RUNNER);

const outcome = await computeBaselines(process.argv.slice(2));

for (const line of outcome.lines) console.log(line);
for (const line of outcome.errors) console.error(line);

process.exit(outcome.exitCode);
