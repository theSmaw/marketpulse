// `POST /investigations`, `POST /investigations/:id/cancel`,
// `GET /investigations` (Task 7.6.1 — the plain read `/`'s `Current
// investigations` region draws, the only route here with no path parameter,
// no body and no stream) and `GET /investigations/:id/events` — the first
// Server-Sent Events route this product has ever had, and the first route
// in this application that `reply.hijack()`s at all (Task 7.1.3).
//
// ## Why hijack, and what it costs
//
// `http-compression.ts` registers `@fastify/compress` with `global: true`,
// attached per route through Fastify's `onRoute` hook. `reply.hijack()`
// takes a reply out of Fastify's own response pipeline entirely — nothing
// downstream of the handler runs, including that hook — which is what lets
// an SSE frame leave the process unbuffered rather than waiting behind
// gzip's own framing. The cost is that everything Fastify would otherwise
// do for free has to be done by hand: the correlation-id header (the
// `onRequest` hook in `server.ts` already set it on the *managed* reply,
// but hijacking means that reply object is never flushed, so it is written
// again directly onto `reply.raw`), the status line, and ending the
// response.
//
// ## Why every frame goes through `toWireInvestigationEvent`
//
// SSE bypasses `fast-json-stringify` too — there is no declared response
// schema for this route's 200 at all, because nothing would ever read it.
// `toWireInvestigationEvent` (`packages/shared/src/investigation.ts`) is
// the only thing standing between an orchestration value and the wire, and
// it is the same `WireFields`/`toWire` idiom this codebase already uses
// everywhere else a leak must be structurally impossible rather than
// merely avoided.
//
// ## Second-press idempotency
//
// `STORY.md`'s own Gate 1 settled this: a second `POST` for a symbol with
// an already-running investigation returns that investigation's existing
// id and status rather than starting a second one. The search is a linear
// scan over `InvestigationStore.list()` — bounded at 200 entries by that
// store's own cap, so this is the same order of work as everything else it
// does.

import { randomUUID } from "node:crypto";

import {
  CURRENT_INVESTIGATION_ROWS,
  REQUEST_ID_HEADER,
  apiError,
  isTerminalEventType,
  isTicker,
  selectCurrentInvestigations,
  toInvestigationId,
  toWireInvestigation,
  toWireInvestigationEvent,
  toWireInvestigationSummary,
} from "@marketpulse/shared";

import { apiErrorSchema } from "../errors.js";

import type { RunnableTool } from "../analytical-tool.js";
import type { InvestigationStore } from "../investigation-store.js";
import type { JsonSchemaProperty } from "../json-schema.js";
import type {
  AgentProvider,
  RunInvestigationContext,
} from "../scripted-agent-provider.js";
import type {
  Investigation,
  InvestigationListResponse,
  WireInvestigationSummary,
} from "@marketpulse/shared";
import type { FastifyPluginCallback } from "fastify";
import type { ServerResponse } from "node:http";

/**
 * A `Step`'s own wire shape, loosely — `Step` is a five-member
 * discriminated union whose members declare different timing fields, and
 * `json-schema.ts`'s own `JsonSchemaProperty` has no `oneOf` to express
 * that variance in one flat object. The leak-prevention guarantee this
 * repository otherwise gets from a `satisfies Record<keyof T, …>` guard on
 * this schema is already provided one layer down: every field reaching
 * this value has already passed through `toWireStep`'s own per-member
 * field maps (`packages/shared/src/investigation.ts`), which is what
 * `WireFields`/`toWire` exists to be. What this schema still buys is real:
 * any field NOT named here — on any member — is stripped at the wire.
 */
const investigationStepItemSchema: JsonSchemaProperty = {
  type: "object",
  properties: {
    id: { type: "string" },
    description: { type: "string" },
    tool: { type: "string" },
    status: { type: "string" },
    startedAt: { type: "string" },
    completedAt: { type: "string" },
    durationMs: { type: "number" },
    reason: { type: "string" },
  },
  required: ["id", "description", "tool", "status"],
};

const investigationResponseProperties = {
  id: { type: "string" },
  title: { type: "string" },
  createdAt: { type: "string" },
  mode: { type: "string", enum: ["live", "replay"] },
  status: {
    type: "string",
    enum: ["running", "awaiting_user", "completed", "failed", "cancelled"],
  },
  subjectSymbols: { type: "array", items: { type: "string" } },
  currentTime: { type: "string" },
  steps: { type: "array", items: investigationStepItemSchema },
} satisfies Record<keyof Investigation, JsonSchemaProperty>;

const investigationResponseSchema: JsonSchemaProperty = {
  type: "object",
  properties: investigationResponseProperties,
  // Total: every field of `Investigation` is always present (ADR 0029 is
  // why `findings`/`evidence`/`workspaceState`/`messages` are not among
  // them at all, rather than present-and-empty).
  required: Object.keys(investigationResponseProperties),
};

/**
 * **`GET /investigations`' own row — four fields and no `steps`** (Task
 * 7.6.1).
 *
 * This one DOES carry the `satisfies Record<keyof T, JsonSchemaProperty>`
 * guard that `investigationStepItemSchema` above cannot, because
 * {@link WireInvestigationSummary} is a flat object rather than a
 * five-member discriminated union: a field added to that type and not here is
 * `TS1360` naming itself, and `fast-json-stringify` strips anything not named.
 */
const investigationSummaryProperties = {
  id: { type: "string" },
  // **Exactly one**, pinned at the wire rather than only in the type: the
  // browser's own predicate refuses any body whose row carries a different
  // count, so a schema with no bound would let this route emit something its
  // one reader is built to reject.
  subjectSymbols: {
    type: "array",
    items: { type: "string" },
    minItems: 1,
    maxItems: 1,
  },
  status: {
    type: "string",
    enum: ["running", "awaiting_user", "completed", "failed", "cancelled"],
  },
  createdAt: { type: "string" },
} satisfies Record<keyof WireInvestigationSummary, JsonSchemaProperty>;

const investigationSummarySchema: JsonSchemaProperty = {
  type: "object",
  properties: investigationSummaryProperties,
  // Total: every field of the summary is always present.
  required: Object.keys(investigationSummaryProperties),
};

/**
 * **The envelope, never a bare array** — {@link InvestigationListResponse}'s
 * own reason, restated where the schema is: a bare array cannot grow a sibling
 * field, and this body already needs one.
 */
const investigationListProperties = {
  investigations: { type: "array", items: investigationSummarySchema },
  total: { type: "number" },
} satisfies Record<keyof InvestigationListResponse, JsonSchemaProperty>;

const listInvestigationsSchema = {
  response: {
    200: {
      type: "object",
      properties: investigationListProperties,
      required: Object.keys(investigationListProperties),
    },
    500: apiErrorSchema,
  },
};

const postInvestigationSchema = {
  response: {
    201: investigationResponseSchema,
    400: apiErrorSchema,
    500: apiErrorSchema,
  },
};

/**
 * `POST /investigations/:id/cancel` (Task 7.5.2).
 *
 * **Two success codes and no 409.** A running investigation answers **202** —
 * *the request is recorded, not necessarily acted on yet*, which is literally
 * true: the orchestrator reads the flag at the top of its next loop iteration.
 * An already-terminal one answers **200** with its current state unchanged and
 * appends no event. A conflict status would make the ORDINARY case an error a
 * reader meets: Story 7.2 measured the whole six-step pipeline at p50 32.0 ms,
 * so a `Stop` press racing the run's own completion is the common outcome
 * rather than a corner one, and the correct answer to *stop the thing that has
 * already stopped* is *it has stopped*.
 */
const cancelInvestigationSchema = {
  response: {
    200: investigationResponseSchema,
    202: investigationResponseSchema,
    404: apiErrorSchema,
    500: apiErrorSchema,
  },
};

const eventsRouteSchema = {
  querystring: {
    type: "object",
    properties: { from: { type: "string" } },
  },
  response: {
    404: apiErrorSchema,
    500: apiErrorSchema,
  },
};

/**
 * **Azure Container Apps' ingress IDLE request timeout**, as
 * `HOSTING.md`'s own premium-settings table measured it — a ceiling on
 * *silence* rather than on connection age, which is why a long
 * investigation is bound by it and a long-lived quiet one is the only
 * shape that trips it. Restated here rather than imported because
 * `market-gateway.ts`'s own copy is a comment beside its own keepalive;
 * this is the second consumer of the same platform fact.
 */
const INGRESS_IDLE_TIMEOUT_MS = 240_000;

/**
 * At most this long between writes on an open investigation stream — **one
 * third of the ingress ceiling**, which is `market-gateway.ts`'s own
 * derivation (`KEEPALIVE_INTERVAL_MS = DISCONNECTED_AFTER_MS / 3`) applied
 * to this transport's own ceiling rather than a number picked for looking
 * safe. Written as the division so the relation cannot decay if the
 * platform's own figure is ever re-measured.
 *
 * **Why a keepalive exists here now (Task 7.2.1).** Story 7.1 settled
 * explicitly against one: its single tool was a `Map` lookup, so a run
 * never held the response open long enough to matter, and ADR 0050 gave
 * the decision a reversal trigger — *the first tool call to complete while
 * a second one is still queued*. Story 7.2 fires it literally and on every
 * machine: `scripted-agent-provider.ts` mints all five `QueuedStep`s
 * before the loop starts, so that condition is met on the very first
 * press, however fast the tools actually run.
 *
 * 80 s is **3× inside** the ceiling, so one delayed timer (GC in a process
 * also running a 516-security join 6.8–16.1 times a minute, an ingress
 * hiccup) does not cut a healthy stream.
 *
 * **A comment line, not an event.** `: keepalive\n\n` is a no-op frame by
 * the SSE specification itself, so nothing downstream has to learn a
 * seventh event type and `seq` stays a count of real events —
 * `investigation-stream.ts`'s own parser drops it by construction,
 * because it looks for a `data: ` line and a comment frame has none.
 */
export const SSE_KEEPALIVE_INTERVAL_MS = INGRESS_IDLE_TIMEOUT_MS / 3;

const SYMBOL_FORMAT_MESSAGE =
  "symbol must be one to five uppercase letters, with an optional share-class suffix.";

export interface InvestigationRoutesOptions {
  readonly store: InvestigationStore;
  readonly provider: AgentProvider;
  /** This story's own configuration: exactly one tool, run in order. A
   * later story's own provider wiring adds to this list; the route never
   * decides what it contains. */
  readonly tools: readonly RunnableTool[];
  /**
   * The one allowed browser origin — `config.corsOrigin`, the same value
   * `registerCors` takes. **Required because hijacking bypasses
   * `@fastify/cors` entirely**, the same mechanism that makes the
   * correlation-id header need writing by hand below: `cors.ts` attaches
   * its own `access-control-allow-origin` through the normal hook
   * pipeline, which a hijacked reply never runs. Measured directly before
   * this was added: a real browser's `fetch()` to this route failed with
   * `TypeError: Failed to fetch` while `curl` against the identical
   * request got a clean `200` — `cors.ts`'s own header's exact opening
   * story, reproduced on this route for not having read it closely enough
   * the first time.
   */
  readonly corsOrigin: string;
  /**
   * How long an open stream may go without a write before it sends a
   * keepalive comment. Defaults to {@link SSE_KEEPALIVE_INTERVAL_MS}.
   *
   * **Injectable so a test can use a short period rather than waiting 80
   * seconds**, which is the same reason `market-gateway.ts` seams its own
   * `setTimer`/`clearTimer`: a timing guarantee nothing asserts is a
   * guarantee that expires quietly, and an assertion that takes a real
   * interval to make is one nobody runs.
   */
  readonly keepaliveIntervalMs?: number;
}

export interface InvestigationRoutes {
  readonly plugin: FastifyPluginCallback;
  /**
   * Ends every currently open SSE stream, synchronously. `index.ts`
   * registers this beside `registerMarketGatewayCloser` so an open
   * connection cannot hold `app.close()`'s drain open past the measured
   * shutdown ceiling — see that file's own `registerInvestigationStreamCloser`.
   *
   * Never touches an investigation's own status: ending the HTTP response
   * a reader was watching through is not the same fact as the
   * investigation itself stopping, which is exactly the distinction
   * `request.raw.on("close")` below also has to keep.
   */
  readonly closeStreams: () => void;
}

/**
 * The route pair, as a factory over the provider and the store rather than
 * a plain `FastifyPluginCallback` — the shape every other route in this
 * application takes. The divergence is `closeStreams`: nothing else this
 * application serves holds a resource (an open HTTP response) that the
 * *route* itself has to be able to end on command, so nothing else needed
 * this second return value.
 */
export function createInvestigationRoutes(
  options: InvestigationRoutesOptions,
): InvestigationRoutes {
  const {
    store,
    provider,
    tools,
    corsOrigin,
    keepaliveIntervalMs = SSE_KEEPALIVE_INTERVAL_MS,
  } = options;

  // Every hijacked response currently open. `reply.hijack()` takes a reply
  // out of Fastify's own bookkeeping (`http-compression.ts` records the
  // same mechanism from the compression plugin's side), so nothing else in
  // this process would ever learn one exists, let alone end it.
  const openStreams = new Set<ServerResponse>();

  const plugin: FastifyPluginCallback = (app, _options, done) => {
    /**
     * **`GET /investigations` — what `/`'s `Current investigations` region
     * draws** (Task 7.6.1).
     *
     * ## It reads the store's existing list and filters nothing of its own
     *
     * `InvestigationStore.list()` is unchanged, deliberately: it already has a
     * caller (`POST /investigations`' second-press idempotency scan) and
     * pushing a filter into it would make one read answer two questions. The
     * selection is `selectCurrentInvestigations`, in `packages/shared`, for the
     * reason Story 4.5 ranks server-side — a browser receives an order it did
     * not compute, so the rule has one home and the browser checks it rather
     * than re-deriving it: `isInvestigationListResponse` runs
     * `isCurrentInvestigationOrder` over the rows this handler sends and
     * refuses the whole body if they are not in it.
     *
     * ## The clock is read HERE and passed in
     *
     * `packages/shared/src` may not read one at all, and this is the one place
     * in this path entitled to: a route is where *now* is decided, exactly as
     * `POST /investigations` decides its own `asOf` two handlers down. Epic 13's
     * replay has a parameter to reach for rather than a clock to intercept.
     *
     * ## There is no query string, no path parameter and no vendor call
     *
     * So the declared responses are a 200 and a 500 — no 400 to answer and no
     * 404 to answer it with, because a list of nothing is `{ investigations:
     * [], total: 0 }`, which is a correct answer and the permanent state of
     * every process nobody has pressed `Investigate` in.
     *
     * **Not scoped to a visitor**, which is a limitation rather than a
     * decision this route can make differently: there is no authentication
     * anywhere in this product (V1 scope excludes it), so this is every
     * investigation the process holds, from any visitor. `docs/GAPS.md` carries
     * it as a named, accepted limitation.
     */
    app.get(
      "/investigations",
      { schema: listInvestigationsSchema },
      async (_request, reply) => {
        const selected = selectCurrentInvestigations(store.list(), {
          asOf: new Date(),
          limit: CURRENT_INVESTIGATION_ROWS,
        });

        // Sent as the wire records the serialiser produced rather than as a
        // typed `InvestigationListResponse`, which is this file's existing
        // idiom (`toWireInvestigation` two handlers down): the field names are
        // guarded by the schema's own `satisfies Record<keyof …>` and the
        // values by `WireFields`, and an annotation here would need a cast to
        // bridge `Readonly<Record<string, JsonValue>>` back to the row type —
        // a cast being the one thing that idiom exists to avoid.
        return reply.code(200).send({
          investigations: selected.rows.map(toWireInvestigationSummary),
          total: selected.total,
        });
      },
    );

    app.post<{ Body: unknown }>(
      "/investigations",
      { schema: postInvestigationSchema },
      async (request, reply) => {
        const body =
          typeof request.body === "object" && request.body !== null
            ? (request.body as Record<string, unknown>)
            : {};
        const rawSymbol = body.symbol;

        // Validated here rather than through the route's own `body` schema
        // — `routes/market-data.ts` records the same choice for its query
        // string and the argument is the same shape: one request, one
        // error vocabulary. A declared AJV schema would answer a malformed
        // body in Fastify's own shape, which is not this application's
        // `ApiError` envelope.
        if (typeof rawSymbol !== "string" || !isTicker(rawSymbol)) {
          return reply
            .code(400)
            .send(apiError("BAD_REQUEST", SYMBOL_FORMAT_MESSAGE, request.id));
        }
        const symbol = rawSymbol;

        // Second-press idempotency (`STORY.md`'s own Gate 1 rule): a
        // running investigation for this symbol is handed back as-is.
        //
        // **Except one a reader has asked to stop** (Task 7.5.2). Such a run
        // is still `status: "running"` — a cancel is a REQUEST, and the
        // orchestrator does not write `cancelled` until its loop reads the
        // flag — so without this clause *Stop* followed by *Investigate
        // again* would hand back the dying run rather than starting a fresh
        // one, and the reader's second press would appear to do nothing at
        // all. The predicate is the store's own flag rather than a second
        // field on `Investigation`, for the reason that interface states.
        const existing = store.list().find(
          (investigation) =>
            investigation.status === "running" &&
            !store.isCancelRequested(investigation.id) &&
            // **`[0]` rather than `.includes(symbol)`** since Task 7.6.1:
            // `subjectSymbols` is a one-element tuple, so a membership test
            // is a search of a set with one member — and the index reads as
            // the question actually being asked, *is this run's subject this
            // symbol*.
            investigation.subjectSymbols[0] === symbol,
        );
        if (existing !== undefined) {
          return reply.code(201).send(toWireInvestigation(existing));
        }

        const id = toInvestigationId(randomUUID());
        const context: RunInvestigationContext = {
          id,
          title: `Investigate ${symbol}`,
          subjectSymbols: [symbol],
          mode: "live",
          asOf: new Date(),
        };

        // **Not awaited.** `runInvestigation`'s own synchronous prefix —
        // everything up to its first `await tool.run(...)` — already
        // calls `store.create()` and appends `INVESTIGATION_STARTED`
        // before this call returns control here, which is what lets this
        // handler answer with a real, in-progress `Investigation` rather
        // than racing it. A rejection after that point is this server's
        // own failure to finish a run it already promised a 201 for, not
        // the caller's — logged rather than thrown back at a request that
        // has already been answered.
        const run = provider.runInvestigation(context, tools);
        run.catch((error: unknown) => {
          request.log.error(
            { err: error, investigationId: id },
            "investigation run failed after starting",
          );
        });

        const created = store.get(id);
        if (created === undefined) {
          // Unreachable given the synchronous-prefix guarantee above; a
          // 500 here would mean that guarantee itself broke, which the
          // generic error handler reports without this route inventing a
          // second way to say "this server failed".
          throw new Error("investigation was not recorded by its own provider");
        }

        return reply.code(201).send(toWireInvestigation(created));
      },
    );

    /**
     * **A reader's `Stop`** (Task 7.5.2) — `PRODUCT_SPEC.md` §34's first
     * human-in-the-loop control, and the only one of the three this epic can
     * claim without a model to answer back to.
     *
     * **A `POST` to a sub-resource rather than a `PATCH` of the
     * investigation**, which is the shape this application already uses for
     * *do a thing* (nothing here exposes a mutable representation to patch),
     * and it keeps `Investigation`'s own wire shape free of a `cancelRequested`
     * field that would be a second home for a fact the store owns.
     *
     * **Idempotent: two presses, one effect.** `requestCancel` is a set
     * insert; a second call changes nothing and appends no event.
     */
    app.post<{ Params: { id: string } }>(
      "/investigations/:id/cancel",
      { schema: cancelInvestigationSchema },
      async (request, reply) => {
        const investigationId = toInvestigationId(request.params.id);
        const investigation = store.get(investigationId);
        if (investigation === undefined) {
          // The same sentence and the same code the events route answers an
          // unknown id with — one vocabulary for one fact, rather than this
          // route inventing a second way to say it.
          return reply
            .code(404)
            .send(
              apiError(
                "NOT_FOUND",
                "No investigation with this id.",
                request.id,
              ),
            );
        }

        if (investigation.status !== "running") {
          // **A harmless no-op, and the state it answers with is the real
          // one.** `provider.cancel` is deliberately not called: the flag
          // would sit on a finished run until eviction with nothing ever
          // reading it, and — more to the point — a flag on a terminal run is
          // exactly what `POST /investigations`' idempotency clause above now
          // reads, so setting one here would be a fact with two readers and
          // one of them wrong.
          return reply.code(200).send(toWireInvestigation(investigation));
        }

        provider.cancel(investigationId);

        // **Re-read rather than echo the value above**, because the two can
        // differ: the orchestrator's loop may have noticed the flag and
        // written `cancelled` inside the synchronous turn `cancel()` ran in.
        // Answering the pre-cancel snapshot would be this route reporting a
        // status that is already stale on its own wire.
        const current = store.get(investigationId) ?? investigation;
        return reply.code(202).send(toWireInvestigation(current));
      },
    );

    app.get<{
      Params: { id: string };
      Querystring: { from?: string };
    }>(
      "/investigations/:id/events",
      { schema: eventsRouteSchema },
      async (request, reply) => {
        const investigationId = toInvestigationId(request.params.id);
        const investigation = store.get(investigationId);
        if (investigation === undefined) {
          return reply
            .code(404)
            .send(
              apiError(
                "NOT_FOUND",
                "No investigation with this id.",
                request.id,
              ),
            );
        }

        // `?from=` wins; `Last-Event-ID` is the header a browser's own SSE
        // reconnect sends automatically, honoured when the query form is
        // absent. Neither present means "from the beginning" — a client
        // attaching after the run started is the common case this story's
        // own `seq` field exists for, not a corner one, so the default
        // replays everything rather than nothing.
        const lastEventId = request.headers["last-event-id"];
        const fromRaw =
          request.query.from ??
          (typeof lastEventId === "string" ? lastEventId : undefined);
        const fromSeq = fromRaw === undefined ? 0 : Number(fromRaw);

        reply.hijack();
        const raw = reply.raw;
        openStreams.add(raw);

        // The correlation-id header AND the CORS headers, both written by
        // hand: hijacking discards the `onRequest` hook in `server.ts` that
        // puts the first on a *managed* reply, and `@fastify/cors`'s own
        // hook that would otherwise put the second two on, for the same
        // reason — a hijacked reply is never flushed through Fastify's own
        // send path at all. Without the CORS pair a real browser's `fetch()`
        // to this route fails outright (`TypeError: Failed to fetch`, no
        // status a page can read), which only a browser can see — `curl`
        // answers 200 against the identical request regardless, because it
        // never enforces the policy the server merely states.
        raw.writeHead(200, {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
          [REQUEST_ID_HEADER]: request.id,
          "access-control-allow-origin": corsOrigin,
          "access-control-expose-headers": REQUEST_ID_HEADER,
        });
        // `writeHead()` alone does not put the headers on the wire — Node
        // buffers them until the first `write()`/`end()`, which a client
        // attaching after a run has already finished (the common case:
        // `?from=` past every seq this run will ever emit) may never see.
        // Measured directly: without this, a client attaching to a
        // caught-up stream never receives so much as a status line.
        raw.flushHeaders();

        const stream = provider.streamEvents(investigationId, fromSeq);
        const iterator = stream[Symbol.asyncIterator]();

        // **Detaches this subscriber only — never the investigation.**
        // `iterator.return()` resumes the generator at its own `finally`
        // (`scripted-agent-provider.ts`'s `streamEvents`), which
        // unsubscribes from the store's event emitter and nothing else. A
        // client disconnecting and an investigation being cancelled are
        // different facts; `PRODUCT_SPEC.md` §13 defines an investigation
        // as independent of any one response, and conflating the two here
        // would contradict that for every later tool this route serves.
        const onClientClose = (): void => {
          void iterator.return?.();
        };
        request.raw.on("close", onClientClose);

        // **The keepalive (Task 7.2.1).** An SSE comment line, written on
        // an interval for as long as this response is open, so Azure
        // Container Apps' 240 s *idle* ingress timeout never sees a
        // five-step run as a silent connection. Cleared in the same
        // `finally` that ends the stream, and `unref`'d so a pending
        // timer can never be the thing holding `app.close()`'s drain
        // open past the measured shutdown ceiling — `closeStreams()`
        // ends the response, and this must not outlive it.
        const keepalive = setInterval(() => {
          raw.write(": keepalive\n\n");
        }, keepaliveIntervalMs);
        keepalive.unref();

        try {
          for (;;) {
            const next = await iterator.next();
            if (next.done ?? false) break;
            const event = next.value;
            const payload = toWireInvestigationEvent(event);
            raw.write(`id: ${String(event.seq)}\n`);
            raw.write(`event: ${event.type}\n`);
            raw.write(`data: ${JSON.stringify(payload)}\n\n`);
            // The stream terminates the HTTP response after its terminal
            // event, which is what lets `app.inject()` assert a whole
            // sequence in one call. **Corrected 2026-11-18 (Task 7.2.1):
            // this used to add "no keepalive until a run can be held open
            // across steps (Story 7.5 or later)" — that condition fired
            // one story early, at Story 7.2, and the keepalive is twenty
            // lines above.**
            if (isTerminalEventType(event.type)) break;
          }
        } finally {
          clearInterval(keepalive);
          request.raw.off("close", onClientClose);
          openStreams.delete(raw);
          raw.end();
        }
      },
    );

    done();
  };

  const closeStreams = (): void => {
    for (const raw of openStreams) {
      raw.end();
    }
  };

  return { plugin, closeStreams };
}
