// The transport: `fetch` + `ReadableStream`, never `EventSource` (Story 7.1's
// own Gate 1 settled rule). `EventSource` reconnects automatically on any
// drop, which would silently start a second investigation on a flaky
// connection — exactly the state the second-press guard exists to prevent —
// and it carries no request header, so the correlation id this product
// already attaches to every other request would be missing from the one
// transport that most needs it to debug a dropped stream.
//
// **A second, deliberate `fetch` call site.** `api-client.ts`'s own header
// says it is "the only file in `apps/frontend/src/` that calls `fetch`", and
// that stops being true here on purpose: it answers one JSON request with one
// JSON response, and an SSE stream is neither — it is an open body a reader
// consumes incrementally, with its own framing to parse. Folding this into
// that client would make its one method signature a lie for every other
// caller. `CLAUDE.md`'s repo map owes this line a dated correction at this
// story's own close.

import { REQUEST_ID_HEADER } from "@marketpulse/shared";

import { apiBaseUrl } from "../api-base-url.js";
import {
  readInvestigationEvent,
  type DecodedInvestigationEvent,
} from "./investigation-event.js";

/**
 * **The correlation id off a response, and the same two words
 * `api-client.ts` reads it with** (Task 8.1.1).
 *
 * That file's own `readRequestId` is **private** and stays private: this
 * module is already *a second, deliberate `fetch` call site* (see this file's
 * header), and exporting a one-line header read from the JSON client so an SSE
 * transport could borrow it would widen that client's API for a caller it
 * explicitly is not serving. `REQUEST_ID_HEADER` is the thing with one home,
 * and it is imported rather than spelled — which is the half that can actually
 * drift.
 *
 * `null`, never `undefined`, for the contract that file states: a missing id is
 * a worse diagnosis rather than a missing value.
 */
function readRequestId(response: Response): string | null {
  return response.headers.get(REQUEST_ID_HEADER);
}

/** The investigation this story's one tool starts, as the POST response's own
 * body — just enough to seed the checklist's first paint before the stream's
 * own replay arrives. Mirrors `toWireInvestigation`'s field set; this module
 * reads only the three fields it needs. */
export interface StartedInvestigation {
  readonly id: string;
  readonly status: string;
  readonly subjectSymbols: readonly string[];
}

function isStartedInvestigation(value: unknown): value is StartedInvestigation {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.status === "string" &&
    Array.isArray(record.subjectSymbols) &&
    record.subjectSymbols.every((symbol) => typeof symbol === "string")
  );
}

/**
 * `POST /investigations` for one symbol.
 *
 * Returns `undefined` on anything that is not a readable, successful
 * response — a 400 for a malformed symbol cannot happen here, because
 * `symbol` always comes off a page whose own route already resolved it to a
 * tracked security — so the only realistic failure is the backend being
 * unreachable, which this hands back as an absence rather than a thrown
 * error for the same reason `market-stream-protocol.ts`'s decoder never
 * throws: a dropped tool call is this product's vocabulary for "we could not
 * get an answer", never an exception a component has to catch.
 */
export async function startInvestigation(
  symbol: string,
  signal?: AbortSignal,
): Promise<StartedInvestigation | undefined> {
  try {
    const response = await fetch(`${apiBaseUrl}/investigations`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ symbol }),
      ...(signal === undefined ? {} : { signal }),
    });
    if (!response.ok) return undefined;
    const body: unknown = await response.json();
    return isStartedInvestigation(body) ? body : undefined;
  } catch {
    return undefined;
  }
}

/**
 * **`POST /investigations/:id/cancel` — a reader's `Stop`** (Task 7.5.2).
 *
 * Answers `true` only on a success the server actually reported (202 for a
 * running run, 200 for one that had already settled — the route's own two
 * codes, and both are *the request was understood*). Everything else is
 * `false`: `startInvestigation`'s own rule directly above, for the same
 * reason — an unreachable backend is this product's vocabulary for *we could
 * not get an answer*, never an exception a component has to catch.
 *
 * **The answer is deliberately not used to drive what the control says.** The
 * control reads `Stopping…` from the press itself, because that is what the
 * reader did; what happens next is reported by the stream's own terminal
 * event, which is the one place the run's real state lives. This boolean
 * exists so a test can assert the request was made and so a failed request is
 * not silently indistinguishable from a successful one in a log.
 */
export async function cancelInvestigation(
  investigationId: string,
  signal?: AbortSignal,
): Promise<boolean> {
  try {
    const response = await fetch(
      `${apiBaseUrl}/investigations/${investigationId}/cancel`,
      {
        method: "POST",
        ...(signal === undefined ? {} : { signal }),
      },
    );
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Reads one `id:`/`event:`/`data:` frame at a time out of a raw SSE byte
 * stream and decodes its payload.
 *
 * **Why this exists rather than a library.** The whole of the SSE framing
 * this route ever sends is three known lines and a blank one, plus — since
 * 2026-11-18 (Task 7.2.1) — a bare `: keepalive` comment frame, so a general
 * parser would be weight spent on cases this stream cannot produce. What it
 * does buy, and does correctly, is a chunk boundary landing mid-frame: `fetch`
 * delivers bytes in whatever pieces the network gave it, not one per frame,
 * so this buffers until a blank line closes a frame rather than assuming one
 * `read()` is one event.
 *
 * **Comment frames are dropped by construction, and that was confirmed
 * rather than assumed** (Task 7.2.1, before the backend relied on it):
 * {@link decodeFrame} looks for a `data: ` line and a comment frame has
 * none, so it answers `undefined` and this generator yields nothing for it.
 * It is a drop rather than an `unreadable`, which is the correct reading of
 * the SSE specification's own no-op frame — and it is asserted, because a
 * parser that happened to treat a keepalive as a malformed event would put
 * the checklist into a failure state every 80 seconds.
 */
export async function* streamInvestigationEvents(
  investigationId: string,
  fromSeq: number,
  signal: AbortSignal,
): AsyncGenerator<DecodedInvestigationEvent> {
  const url = `${apiBaseUrl}/investigations/${investigationId}/events?from=${String(fromSeq)}`;
  const response = await fetch(url, { signal });
  if (!response.ok || response.body === null) {
    // **The two facts a reader needs, as fields rather than inside a
    // sentence** (Task 8.1.1). This yielded
    // `{kind: "unreadable", reason: "stream answered 404"}` until now, which
    // put the status in a log-grade string and threw the correlation id away
    // entirely — see `DecodedInvestigationEvent`'s own `unopened` member for
    // why a 404 and a 503 must not be told apart by parsing prose.
    yield {
      kind: "unopened",
      status: response.status,
      requestId: readRequestId(response),
    };
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;

      buffer += decoder.decode(value, { stream: true });

      // A frame ends at a blank line. `buffer` may hold more than one —
      // the common case once a run has queued several events — or less
      // than one, which is the chunk-boundary case this generator exists
      // to handle: the loop below simply does not fire until `\n\n`
      // actually appears, and the partial frame waits in `buffer` for the
      // next `read()`.
      for (;;) {
        const boundary = buffer.indexOf("\n\n");
        if (boundary === -1) break;

        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);

        const decoded = decodeFrame(frame);
        if (decoded !== undefined) yield decoded;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function decodeFrame(frame: string): DecodedInvestigationEvent | undefined {
  const dataLine = frame.split("\n").find((line) => line.startsWith("data: "));
  // `undefined` for a frame with no `data: ` line, which is what the
  // backend's `: keepalive` comment frame is — see this module's own
  // docblock. Deliberately NOT an `unreadable`: a no-op frame is not a
  // malformed event, and reporting one as a defect would fail the
  // checklist on a healthy stream every keepalive period.
  if (dataLine === undefined) return undefined;

  try {
    const parsed: unknown = JSON.parse(dataLine.slice("data: ".length));
    return readInvestigationEvent(parsed);
  } catch {
    return { kind: "unreadable", reason: "data line was not JSON" };
  }
}
