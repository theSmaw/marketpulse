import { describe, expect, it } from "vitest";

import { describeEvidenceSource } from "./evidence-source.js";
import {
  MARKET_FEEDS,
  MARKET_FEED_DESCRIPTIONS,
  PROVIDER_IDS,
} from "./market-provenance.js";

describe("describeEvidenceSource", () => {
  it("describes every source family the shipped tools actually emit", () => {
    // The five families, grepped out of `apps/backend/src/tool-*.ts` rather
    // than taken from AC 7's own three examples — `trailing-window` and the
    // interpolated `<provider>:<feed>` form are both real and neither is named
    // there. Each entry below is a literal a shipped mint site writes.
    expect(describeEvidenceSource("market-overview-pass")).toBe(
      "The market-wide pass over every tracked security",
    );
    expect(describeEvidenceSource("trailing-window")).toBe(
      "The live feed's trailing window of minute bars",
    );
    expect(describeEvidenceSource("alpaca:iex")).toBe("IEX, via alpaca");
    expect(describeEvidenceSource("alpaca:sip")).toBe(
      "All US exchanges, via alpaca",
    );
    // `tool-security-snapshot.ts` interpolates the observation's own
    // `BarSource`, so the provider is not always `alpaca`.
    expect(describeEvidenceSource("fixture:synthetic")).toBe(
      "Simulated, via fixture",
    );
    expect(describeEvidenceSource("replay:replay")).toBe("Replay, via replay");
  });

  it("names a venue nowhere but from MARKET_FEED_DESCRIPTIONS — invariant 6's one home", () => {
    // Read rather than retyped: a feed described differently there is
    // described differently here, with nothing to keep in step. The loop is
    // over the whole closed vocabulary so a feed added without words cannot
    // reach a reader as a slug through this mapper.
    for (const feed of MARKET_FEEDS) {
      expect(describeEvidenceSource(`alpaca:${feed}`)).toBe(
        `${MARKET_FEED_DESCRIPTIONS[feed].label}, via alpaca`,
      );
    }
  });

  it("never drops the provider, because fixture:iex must not read as IEX", () => {
    // The load-bearing half of keeping the provider: `fixture:iex` is a real
    // producible source and rendering it as plain `IEX` would present an
    // invented price as a market observation.
    const described = PROVIDER_IDS.map((provider) =>
      describeEvidenceSource(`${provider}:iex`),
    );

    expect(new Set(described).size).toBe(PROVIDER_IDS.length);
    expect(described).not.toContain("IEX");
  });

  it("renders an unrecognised source VERBATIM rather than guessing or dropping it", () => {
    // ADR 0029. A guessed sentence is a fully-formed claim about a read nobody
    // here understands; an empty string is a drawn field with nothing in it,
    // which reads as a surface that broke.
    for (const unknown of [
      "sec-edgar:10-Q",
      "something-nobody-has-written-yet",
      "",
    ]) {
      expect(describeEvidenceSource(unknown)).toBe(unknown);
    }
  });

  it("does not trust the colon — a two-part string is not a provider pair", () => {
    // `"foo:bar"` splits exactly as `"alpaca:sip"` does, so both halves are
    // checked against their own closed vocabulary. A mapper that trusted the
    // shape would render `bar, via foo` as though it had understood it.
    expect(describeEvidenceSource("foo:bar")).toBe("foo:bar");
    // The right provider and a feed that is not one.
    expect(describeEvidenceSource("alpaca:nasdaq")).toBe("alpaca:nasdaq");
    // A feed that is one, and a provider that is not.
    expect(describeEvidenceSource("polygon:sip")).toBe("polygon:sip");
    // Three parts, one of this product's own `rawData` spellings — which is a
    // reference to a read rather than a source, and must not be described as
    // one if it ever reaches this function by mistake.
    expect(describeEvidenceSource("market_bars:NVDA:SPY")).toBe(
      "market_bars:NVDA:SPY",
    );
  });
});
