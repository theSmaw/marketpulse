import { afterEach, describe, expect, it, vi } from "vitest";

import { REQUEST_ID_HEADER } from "@marketpulse/shared";

import { stubFetch } from "../fixtures/stub-fetch.js";
import {
  startInvestigation,
  streamInvestigationEvents,
} from "./investigation-stream.js";

// `fetch` is stubbed at the global, never the module — `stub-fetch.ts`'s own
// header has the measurement behind that choice. Every assertion here runs
// through the real SSE line-framing and the real decoder.

afterEach(() => {
  vi.unstubAllGlobals();
});

function sseBody(frames: readonly string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const frame of frames) {
        controller.enqueue(encoder.encode(frame));
      }
      controller.close();
    },
  });
}

const STARTED_FRAME =
  'id: 1\nevent: INVESTIGATION_STARTED\ndata: {"type":"INVESTIGATION_STARTED","seq":1,"investigationId":"inv-1","investigation":{"id":"inv-1","title":"Investigate NVDA","subjectSymbols":["NVDA"]}}\n\n';
const COMPLETED_FRAME =
  'id: 6\nevent: INVESTIGATION_COMPLETED\ndata: {"type":"INVESTIGATION_COMPLETED","seq":6,"investigationId":"inv-1","status":"completed","completedAt":"2026-11-16T14:00:00.012Z","stepCount":1}\n\n';

describe("startInvestigation", () => {
  it("POSTs the symbol and returns the created investigation", async () => {
    const stub = stubFetch(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            id: "inv-1",
            status: "running",
            subjectSymbols: ["NVDA"],
          }),
          { status: 201, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const result = await startInvestigation("NVDA");

    expect(result).toStrictEqual({
      id: "inv-1",
      status: "running",
      subjectSymbols: ["NVDA"],
    });
    expect(stub.calls).toHaveLength(1);
    expect(stub.calls[0]?.url).toBe("http://localhost:3000/investigations");
  });

  it("answers undefined rather than throwing on an unreachable backend", async () => {
    stubFetch(() => Promise.reject(new Error("network down")));

    expect(await startInvestigation("NVDA")).toBeUndefined();
  });

  it("answers undefined on a non-2xx response", async () => {
    stubFetch(() => Promise.resolve(new Response("", { status: 503 })));

    expect(await startInvestigation("NVDA")).toBeUndefined();
  });

  it("answers undefined on a 2xx body that is not a readable investigation", async () => {
    stubFetch(() =>
      Promise.resolve(
        new Response(JSON.stringify({ not: "an investigation" }), {
          status: 201,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    expect(await startInvestigation("NVDA")).toBeUndefined();
  });
});

describe("streamInvestigationEvents", () => {
  it("decodes every frame in a stream, in order", async () => {
    stubFetch(() =>
      Promise.resolve(
        new Response(sseBody([STARTED_FRAME, COMPLETED_FRAME]), {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      ),
    );

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-1",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    expect(decoded).toHaveLength(2);
    expect(decoded[0]).toMatchObject({
      kind: "event",
      event: { type: "INVESTIGATION_STARTED" },
    });
    expect(decoded[1]).toMatchObject({
      kind: "event",
      event: { type: "INVESTIGATION_COMPLETED" },
    });
  });

  it("handles a frame split across two chunks", async () => {
    // The chunk boundary lands mid-frame, exactly the case a byte stream
    // can produce and a frame-per-`read()` assumption cannot survive.
    const whole = STARTED_FRAME;
    const splitAt = Math.floor(whole.length / 2);
    stubFetch(() =>
      Promise.resolve(
        new Response(sseBody([whole.slice(0, splitAt), whole.slice(splitAt)]), {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      ),
    );

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-1",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    expect(decoded).toHaveLength(1);
    expect(decoded[0]).toMatchObject({
      kind: "event",
      event: { type: "INVESTIGATION_STARTED" },
    });
  });

  it("drops the backend's keepalive comment frames without disturbing the events around them", async () => {
    // **Confirmed rather than assumed (Task 7.2.1), before the backend
    // started sending these.** `: keepalive\n\n` is a no-op frame by the
    // SSE specification; this parser answers `undefined` for it because
    // it looks for a `data: ` line and a comment frame has none. The
    // failure this refuses is the quiet one: a parser that treated a
    // keepalive as a malformed event would put the checklist into a
    // failure state every 80 seconds on a perfectly healthy stream.
    const KEEPALIVE = ": keepalive\n\n";
    stubFetch(() =>
      Promise.resolve(
        new Response(
          sseBody([
            KEEPALIVE,
            STARTED_FRAME,
            KEEPALIVE,
            KEEPALIVE,
            COMPLETED_FRAME,
            KEEPALIVE,
          ]),
          { status: 200, headers: { "content-type": "text/event-stream" } },
        ),
      ),
    );

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-1",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    // Two events and nothing else — not two events and four
    // `unreadable`s, which is the version that breaks the UI.
    expect(decoded).toHaveLength(2);
    expect(decoded.map((event) => event.kind)).toStrictEqual([
      "event",
      "event",
    ]);
  });

  it("drops a keepalive split across two chunks, beside a real frame", async () => {
    // The comment frame meets the chunk-boundary case the generator
    // already handles: a keepalive torn in half must not take the event
    // that follows it with it.
    stubFetch(() =>
      Promise.resolve(
        new Response(
          sseBody([": keep", `alive\n\n${STARTED_FRAME}`, COMPLETED_FRAME]),
          { status: 200, headers: { "content-type": "text/event-stream" } },
        ),
      ),
    );

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-1",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    expect(decoded).toHaveLength(2);
    expect(decoded[0]).toMatchObject({
      kind: "event",
      event: { type: "INVESTIGATION_STARTED" },
    });
  });

  // **These four replace one `unreadable` assertion** (Task 8.1.1). It read
  // `{kind: "unreadable", reason: "stream answered 503"}`, which carried the
  // status inside a log-grade string and threw the correlation id away — and
  // a surface cannot tell a 404 (an id this store does not hold, which will
  // never answer differently) from a 503 (briefly unavailable) by matching
  // prose. Both facts are fields now.
  //
  // The status and the id are **read off a controllable `Response`** rather
  // than furnished: the header these assert on is the one
  // `server.ts`'s `onRequest` hook puts on every managed reply, which is why
  // a 404 from this route carries it with no backend change.
  it("yields unopened carrying the real status when the response is not ok", async () => {
    stubFetch(() => Promise.resolve(new Response("", { status: 503 })));

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-1",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    expect(decoded).toStrictEqual([
      { kind: "unopened", status: 503, requestId: null },
    ]);
  });

  it("yields unopened carrying the request id the response actually sent", async () => {
    stubFetch(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            code: "NOT_FOUND",
            message: "No investigation with this id.",
            requestId: "req-404",
          }),
          {
            status: 404,
            headers: {
              "content-type": "application/json",
              [REQUEST_ID_HEADER]: "req-404",
            },
          },
        ),
      ),
    );

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-404",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    expect(decoded).toStrictEqual([
      { kind: "unopened", status: 404, requestId: "req-404" },
    ]);
  });

  it("reads the request id off the header rather than out of the body", async () => {
    // The two disagree on purpose. `apiError`'s own `requestId` is in the
    // body and this transport never parses one — a 404's body is JSON, but a
    // 500 from a proxy is an HTML page, so the header is the only source that
    // exists in every state. Asserted so a later "simplification" that reads
    // the body cannot pass.
    stubFetch(() =>
      Promise.resolve(
        new Response(JSON.stringify({ requestId: "from-the-body" }), {
          status: 404,
          headers: {
            "content-type": "application/json",
            [REQUEST_ID_HEADER]: "from-the-header",
          },
        }),
      ),
    );

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-404",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    expect(decoded).toStrictEqual([
      { kind: "unopened", status: 404, requestId: "from-the-header" },
    ]);
  });

  it("yields unopened for an ok response carrying no body at all", async () => {
    // `response.ok && response.body === null` reaches the same branch, and the
    // status it reports is the real 200 rather than a number invented to mean
    // *something was wrong*. `attachmentCauseOf` maps it to `service` — a
    // retry, which is the right offer for a service that answered and sent
    // nothing.
    stubFetch(() => Promise.resolve(new Response(null, { status: 200 })));

    const decoded = [];
    for await (const event of streamInvestigationEvents(
      "inv-1",
      0,
      new AbortController().signal,
    )) {
      decoded.push(event);
    }

    expect(decoded).toStrictEqual([
      { kind: "unopened", status: 200, requestId: null },
    ]);
  });

  it("throws rather than silently stopping when the connection itself fails", async () => {
    // This is the one case this module does NOT turn into a value — a
    // dropped connection mid-stream is `use-investigation.ts`'s own
    // `connectionLost` fact to produce, not this generator's. Asserted here
    // so that contract stays visible rather than discovered by a stuck UI.
    stubFetch(() => Promise.reject(new Error("connection reset")));

    await expect(async () => {
      const iterator = streamInvestigationEvents(
        "inv-1",
        0,
        new AbortController().signal,
      );
      for (;;) {
        const result = await iterator.next();
        if (result.done ?? false) break;
      }
    }).rejects.toThrow("connection reset");
  });
});
