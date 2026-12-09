import { describe, expect, it } from "vitest";

import {
  investigationPath,
  PATHS,
  ROUTE_PATTERNS,
  securityPath,
} from "./paths.js";

// `investigationPath` (Task 8.1.1) — and one assertion about the two tables
// staying two, which is the file's own promise and the thing `App.test.tsx`
// depends on.

describe("investigationPath", () => {
  it("builds an address under the investigations route", () => {
    expect(investigationPath("inv-1")).toBe("/investigations/inv-1");
  });

  it("leaves a uuid exactly as it was given", () => {
    // What this product actually mints — `crypto.randomUUID()` — needs no
    // encoding at all, so the ordinary case must round-trip byte for byte
    // rather than arriving percent-escaped.
    const id = "ba6f9f4e-0b1c-4f2d-9a3e-1c2d3e4f5a6b";
    expect(investigationPath(id)).toBe(`/investigations/${id}`);
  });

  it("encodes a segment that would otherwise open a second one", () => {
    // `InvestigationId` is a forgeable string-literal brand, so nothing
    // upstream constrains what reaches here — and the encoding is what keeps a
    // value from becoming a path rather than a parameter.
    expect(investigationPath("a/b")).toBe("/investigations/a%2Fb");
    expect(investigationPath("a?b=c")).toBe("/investigations/a%3Fb%3Dc");
    expect(investigationPath("a b")).toBe("/investigations/a%20b");
  });

  it("does not validate, repair or default", () => {
    // The id's well-formedness is the backend's, which answers a 404 for
    // anything it does not hold — see this function's own docblock, and
    // `securityPath`'s, which makes the same refusal for the same reason.
    expect(investigationPath("")).toBe("/investigations/");
    expect(investigationPath("NOT-A-UUID")).toBe("/investigations/NOT-A-UUID");
  });

  it("is built from PATHS rather than spelling the parent", () => {
    expect(investigationPath("inv-1").startsWith(PATHS.investigations)).toBe(
      true,
    );
  });
});

describe("the two tables", () => {
  it("keeps every pattern out of PATHS", () => {
    // Six places walk `PATHS` as a list of real destinations and one of them
    // asserts that every entry has a distinct `<h1>`. A pattern in that table
    // would either fail that check or force a carve-out in it — this file's own
    // `ROUTE_PATTERNS` docblock carries the argument.
    for (const path of Object.values(PATHS)) {
      expect(path).not.toContain(":");
    }
    for (const pattern of Object.values(ROUTE_PATTERNS)) {
      expect(pattern).toContain(":");
    }
  });

  it("nests each pattern under a declared destination", () => {
    expect(ROUTE_PATTERNS.investigation).toBe(`${PATHS.investigations}/:id`);
    expect(ROUTE_PATTERNS.security).toBe(`${PATHS.securities}/:symbol`);
  });

  it("builds a destination that the pattern it belongs to would match", () => {
    // Not a route match — that is `App.test.tsx`'s — but the cheap half of it:
    // a builder and a pattern that disagree about segment count produce an
    // address nothing serves, and the symptom is a not-found page.
    const segments = (value: string) => value.split("/").length;
    expect(segments(investigationPath("inv-1"))).toBe(
      segments(ROUTE_PATTERNS.investigation),
    );
    expect(segments(securityPath("NVDA"))).toBe(
      segments(ROUTE_PATTERNS.security),
    );
  });
});
