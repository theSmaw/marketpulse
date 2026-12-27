import {
  MARKET_FEEDS,
  MARKET_FEED_DESCRIPTIONS,
  PROVIDER_IDS,
} from "./market-provenance.js";

import type { MarketFeed, ProviderId } from "./market-provenance.js";

/**
 * **What a reader is told an evidence item came from** (Task 8.2.1), in the one
 * place that decision is made.
 *
 * `Evidence.source` is a bare `string` on the wire and five families of value
 * in practice, each written at a different tool's own mint site. Story 8.2's
 * AC 7 is that the mapping from one to a human sentence has **one home** —
 * otherwise each card grows its own prose and the six drift, which is ADR
 * 0029's fourth rule (*one fact has one home*) met at a vocabulary rather than
 * at a sentence.
 *
 * ## The vocabulary is the one the shipped tools actually emit, measured
 *
 * Grepped out of `apps/backend/src/tool-*.ts` rather than taken from AC 7's own
 * three examples, which name only two of the five families:
 *
 * | Source                         | Written by                                                              |
 * | ------------------------------ | ----------------------------------------------------------------------- |
 * | `market-overview-pass`         | `tool-market-breadth.ts`                                                  |
 * | `trailing-window`              | `tool-return-percentile.ts`, `tool-compare-securities.ts`                 |
 * | `alpaca:<feed>`                | the baseline halves of those two, `tool-volume-ratio.ts`, `tool-rolling-correlation.ts` — interpolated from the reading's own `MarketFeed` |
 * | `<provider>:<feed>`            | `tool-security-snapshot.ts`, interpolated from the observation's own `BarSource` |
 *
 * The last two are **one family, not two**: `alpaca:<feed>` is the
 * `<provider>:<feed>` form with the provider already decided, so a single
 * parse covers both and a fifth hard-coded literal is not owed.
 *
 * ## The feed's words are read, never retyped — invariant 6
 *
 * {@link MARKET_FEED_DESCRIPTIONS} is the one home for *which venues are in a
 * figure*, and `market-provenance.ts` argues at length why a renderer deriving
 * a user-facing sentence from a slug is the copy that drifts. So this module
 * **looks the feed up** and never spells `IEX` or `All US exchanges` itself. A
 * feed added to {@link MARKET_FEEDS} is described here the day it is described
 * there, with nothing to keep in step.
 *
 * ## The provider is the slug, verbatim, and that is a decision
 *
 * Nothing in this product has ever rendered a provider's name — the source note
 * and the status bar both name feeds — so there is no
 * `PROVIDER_DESCRIPTIONS` to read, and inventing one here would be writing
 * display words for a vocabulary no surface has asked for. The slug is
 * `ProviderId`'s own docblock's *"**our** name for them"*, and printing it
 * unaltered is the same ADR 0029 rule the fallback below obeys. **Reversal
 * trigger, a condition:** the first surface that needs a provider's name as
 * prose rather than as an identifier — at which point the words go beside
 * {@link PROVIDER_IDS}, not here.
 *
 * **The provider is never dropped**, which is the part that is load-bearing
 * rather than tidy: `fixture:iex` is a real producible source
 * (`tool-security-snapshot.test.ts` holds one) and rendering it as plain `IEX`
 * would present an invented price as a market observation — exactly the
 * self-advertising `market-provenance.ts` says a fixture series must do
 * structurally.
 *
 * ## No venue is named where the string does not carry one
 *
 * `trailing-window` and `market-overview-pass` are both fed by the live socket
 * today, which on this plan is IEX — and neither sentence says so. The source
 * string carries no feed, so naming one would be this mapper asserting a
 * coverage fact of its own, which is `FEED_REACH`'s whole subject: a screen can
 * imply coverage it does not have without naming a feed at all. Both sentences
 * therefore claim no scope whatsoever.
 */

/**
 * One plain sentence for an evidence item's `source`, or the string itself.
 *
 * **An unrecognised source renders verbatim** — ADR 0029, and the alternative
 * was considered and refused twice over. A guessed sentence is a fully-formed
 * claim about a read nobody here understands, and an empty string is a drawn
 * field with nothing in it, which reads as a surface that broke rather than as
 * a word it has not met. The raw slug is ugly and true, and ugly-and-true is
 * what this repository has chosen every previous time.
 */
export function describeEvidenceSource(source: string): string {
  const named = NAMED_SOURCES[source];
  if (named !== undefined) return named;

  const qualified = describeQualifiedSource(source);
  if (qualified !== undefined) return qualified;

  return source;
}

/**
 * The two sources that are a bare name rather than a pair.
 *
 * A `Record<string, string>` rather than a closed union keyed off the tools,
 * because the producers are in `apps/backend` and this package cannot see them
 * — so the totality guarantee `FINDING_TYPE_FOR_TOOL` gets is not available
 * here, and claiming one with an index signature would be the kind of guard
 * `CLAUDE.md` records going blind at the fifth tool. What stands in its place
 * is the verbatim fallback: an eighth tool with a new bare source draws its own
 * slug rather than nothing.
 */
const NAMED_SOURCES: Readonly<Record<string, string>> = {
  // The one retained aggregate — `one-producer-of-the-overview-aggregate`
  // permits exactly one call site, and the breadth tool reads what it computed.
  "market-overview-pass": "The market-wide pass over every tracked security",
  // `trailing-window.ts`: six to seven minute bars a security, held in process
  // memory and evicted on each bar's own instant. Not a store, which is why the
  // sentence says *trailing window* rather than naming a table.
  "trailing-window": "The live feed's trailing window of minute bars",
};

/**
 * The `<provider>:<feed>` family, or `undefined` where the string is not one.
 *
 * Both halves are checked against their own closed vocabulary rather than
 * assumed from the shape: `"foo:bar"` splits into two parts exactly as
 * `"alpaca:sip"` does, and a mapper that trusted the colon would render
 * `bar, via foo` as though it had understood it.
 */
function describeQualifiedSource(source: string): string | undefined {
  const parts = source.split(":");
  if (parts.length !== 2) return undefined;

  const [provider, feed] = parts;
  if (provider === undefined || feed === undefined) return undefined;
  if (!isProviderId(provider) || !isMarketFeed(feed)) return undefined;

  return `${MARKET_FEED_DESCRIPTIONS[feed].label}, via ${provider}`;
}

function isProviderId(value: string): value is ProviderId {
  return (PROVIDER_IDS as readonly string[]).includes(value);
}

function isMarketFeed(value: string): value is MarketFeed {
  return (MARKET_FEEDS as readonly string[]).includes(value);
}
