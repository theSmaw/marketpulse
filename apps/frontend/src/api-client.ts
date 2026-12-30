import {
  type AnomalyHistoryResponse,
  type ApiError,
  type BarSeriesResponse,
  type HealthResponse,
  isAnomalyHistoryResponse,
  isApiError,
  isBarSeriesResponse,
  isHealthResponse,
  isInvestigationListResponse,
  isMarketDataResponse,
  isRelationshipsResponse,
  isSecuritiesResponse,
  type InvestigationListResponse,
  type MarketDataResponse,
  type RelationshipsResponse,
  REQUEST_ID_HEADER,
  type SecuritiesResponse,
} from "@marketpulse/shared";

import { apiBaseUrl } from "./api-base-url.js";
import { barSeriesQuery, type BarSeriesRequest } from "./bar-series-query.js";

// The frontend's transport: the one place that knows the base URL, the
// deadline, the abort signal, the `ApiError` shape and the correlation id
// (Task 1.12.2).
//
// ~~**This is the only file in `apps/frontend/src/` that calls `fetch`.**~~ —
// **false since 2026-11-16, Task 7.1.4, and the reasoning below is why the
// second call site is a deliberate exception rather than a regression.**
// `investigations/investigation-stream.ts` calls `fetch` a second time, on
// purpose: that module answers one JSON request with one JSON response the
// way this one does, but it also opens a Server-Sent Events stream — an open
// body a reader consumes incrementally, with its own framing to parse, which
// is not a shape this client's single method signature can express without
// becoming a lie for every other caller. The property this file exists for —
// the deadline, the two failure vocabularies, the header read — is still true
// of every ordinary JSON request; the exception is scoped to the one
// transport that is not one.
//
// That was the property the module existed for rather than a tidiness claim:
// everything below — the deadline, the two failure vocabularies, the header
// read — is invisible in its absence and has to be remembered at every call
// site instead. `health-probe.ts` beside it used to call `fetch` directly and
// now calls this; it is Task 1.12.3's to delete, when the polling hook
// replaces the call it makes.
//
// There is still **no React here**: no state, no effect, no component. A
// request is a promise of a result, and the result never throws.
//
// ## What this client exists to survive is not a server failure
//
// Task 1.11.5 made a cross-origin rejection happen and watched both halves at
// once: the browser reported `TypeError: Failed to fetch` while `curl` with the
// same `Origin` got a **200 with a full body**, and the backend logged
// `statusCode: 200`. With a string origin `@fastify/cors` asserts
// `access-control-allow-origin` unconditionally and the *browser* is the only
// party that compares, so the request was made, answered, and then discarded by
// the browser with nothing on the server side knowing. **Every piece of
// server-side evidence says the system is healthy.** Do not debug a failure
// from this module against the backend's log, and do not build any diagnosis
// that depends on one.
//
// ## Why `api-base-url.ts` is still a separate file
//
// It could have been folded in here and deliberately was not. It answers a
// different question — *where is the API*, a build-time fact substituted by
// Vite and unvaryable by a test — from the one this file answers, which is
// *how do we talk to it*. Keeping them apart is what lets `resolveApiBaseUrl`
// stay a pure function of one argument with its own tests, which is the same
// shape and the same reason as `loadConfig(env)` on the backend. Folding it in
// would put a module-load-time `import.meta.env` read inside the module every
// test of this client has to import.

/**
 * How long a request may take before this client stops waiting.
 *
 * **This number is the boundary between two of Task 1.12.1's three states**,
 * which is why it lives here and is not a detail. `BackendStatus` defines
 * `degraded` structurally — *a response arrived and was not a readable health
 * report* — so a deadline that expires produces `unreachable` and not
 * `degraded`, because nothing arrived. Move this number and you move which
 * state a slow backend reports as.
 *
 * Without a deadline there is no state at all rather than the wrong one: a
 * socket that accepts a connection and never answers hangs `fetch` **forever**,
 * measured in Task 1.8.4 and the reason `scripts/check-ready.mjs` carries a
 * per-attempt timeout of its own. That check uses 2 s and dials a loopback
 * pair; this one crosses the public internet to Azure Container Apps, so 2 s is
 * a threshold a healthy answer could plausibly miss.
 *
 * Five seconds, on the two constraints that actually bound it. It has to sit
 * well above a real round trip — the deployed backend runs at `minReplicas: 1`
 * precisely so there is no cold start to absorb, and `/health` reads
 * `process.uptime()` and returns, so the whole cost is network. And it has to
 * sit **strictly below the poll interval**, or a hung request is still
 * outstanding when the next poll starts and the two overlap forever. That
 * second constraint is a real ordering the compiler cannot hold: **Task 1.12.3
 * owns the interval and inherits the obligation to keep it above this number.**
 *
 * The reversal trigger is a `/health` that does real work. The moment it checks
 * a database or a market-data provider, "how long is too long" stops being a
 * statement about the network and needs measuring against a real distribution
 * rather than choosing — which is the same trigger `BACKEND_DEGRADED_CAUSES`
 * records for admitting latency as a cause of `degraded`.
 */
export const API_TIMEOUT_MS = 5_000;

/**
 * What a request produced. Never a thrown error, in any branch.
 *
 * **How much of a `requestId` a user should ever see, decided here because this
 * is the first place in this product that has one to show.**
 *
 * The rule is: **the whole id, never a prefix, and only ever as a labelled
 * reference beside a failure the user is already being told about.** Three
 * parts, each with a reason.
 *
 * *The whole id*, because it is a UUID v4 with no internal structure — the
 * first eight characters are not a shorter version of it, they are a different
 * thing that does not match anything in a log — and truncating it defeats the
 * single job it has, which is to be quoted back. A reference nobody can search
 * for is decoration.
 *
 * *Only beside a failure*, because on a successful response it is noise the
 * user has no use for; the header is still there for a developer.
 *
 * *Never as the message*, which is the line `ErrorFallback` draws and this does
 * not cross. That component keeps a **boolean** rather than the error precisely
 * so a fallback structurally cannot show one, and its `detail` is the caller's
 * own sentence. A `requestId` is not an error message: it names the *request*
 * and nothing about our hosts, versions, code paths or data, which is what
 * makes it the one internal identifier that may go on screen at all. If a
 * reference line is ever added to that component it arrives as a **new named
 * prop**, never as a widening of `detail`.
 *
 * The consequence to know is that `requestId` is `string | null` on every
 * variant that has one, and a `null` from a deployed page is a specific
 * diagnosis rather than a missing value — see {@link readRequestId}.
 */
export type ApiResult<T> =
  /** A 2xx whose body is the shape that was asked for. */
  | {
      readonly outcome: "ok";
      readonly status: number;
      readonly requestId: string | null;
      readonly data: T;
    }
  /**
   * A 2xx whose body is **not** that shape. Something is answering at this
   * address and it is not this API — a static host returning `index.html` at a
   * 200 is the case this repository has measured twice, in `vite preview` and
   * in `navigationFallback`.
   */
  | {
      readonly outcome: "unreadable-body";
      readonly status: number;
      readonly requestId: string | null;
    }
  /** A non-2xx whose body parsed as the contract's own error shape. */
  | {
      readonly outcome: "api-error";
      readonly status: number;
      readonly requestId: string | null;
      readonly error: ApiError;
    }
  /**
   * A non-2xx whose body is not an {@link ApiError} — a proxy or an ingress
   * answering its own 502 or 503 while the replica behind it is not serving.
   * Separate from `api-error` because that one carries a `requestId` a user
   * could quote and this one carries nothing.
   */
  | {
      readonly outcome: "http-error";
      readonly status: number;
      readonly requestId: string | null;
    }
  /** The deadline expired. Nothing arrived. */
  | { readonly outcome: "timeout"; readonly timeoutMs: number }
  /**
   * No response: a refused connection, a name that did not resolve, or the
   * browser-side CORS rejection above. `TypeError: Failed to fetch`, which
   * names neither the cause nor the origin.
   */
  | { readonly outcome: "unreachable"; readonly cause: unknown }
  /**
   * The **caller** aborted. Distinct from `timeout` and from `unreachable`
   * because it is not a fact about the backend at all: it is a torn-down effect
   * or a superseded request, and Task 1.12.3 must not render one as a state.
   */
  | { readonly outcome: "aborted" };

/** Options every request accepts. */
export interface ApiRequestOptions {
  /**
   * The caller's own signal, composed with the deadline rather than replacing
   * it. Task 1.12.3 aborts through this when its effect tears down.
   */
  readonly signal?: AbortSignal;

  /** Override {@link API_TIMEOUT_MS} for one request. */
  readonly timeoutMs?: number;
}

/**
 * Read the correlation id off a response, by the name `packages/shared`
 * exports rather than by writing `"x-request-id"` out again — a header-name
 * typo is a compile error nowhere and silently disables correlation on the one
 * path it was added to.
 *
 * **This read is the payoff of Story 1.8 rejecting a Vite proxy.** The
 * CORS-safelisted response headers are a short list and this one is not on it,
 * so cross-origin JavaScript can see it only because `apps/backend/src/cors.ts`
 * names it in `exposedHeaders`. A same-origin proxy exposes *every* header and
 * would have hidden that requirement completely until the first deploy. The
 * headers this page can actually see are exactly `content-length`,
 * `content-type` and `x-request-id`.
 *
 * So a `null` from a deployed page means the server stopped **exposing** the
 * header, not that it stopped sending it. That is a CORS configuration change,
 * and it is a different diagnosis from a missing id.
 */
function readRequestId(response: Response): string | null {
  return response.headers.get(REQUEST_ID_HEADER);
}

/**
 * Make one request and classify what came back.
 *
 * @param path an absolute path on the API, leading slash included
 * @param isExpected the predicate for the success body — **imported from
 * `packages/shared`, beside the shape it checks, never written again here.** A
 * validator written at the call site is a second definition of the same
 * judgement and it is the copy that disagrees first
 *
 * There is deliberately **no retry** in this function. Retry is a property of
 * the *poll* — how often, how many times, whether a failure should back off —
 * and the poll is Task 1.12.3's. A retry buried in the transport would also
 * make the deadline a lie, because the caller's five seconds would silently
 * become fifteen.
 */
export async function apiRequest<T>(
  path: string,
  isExpected: (value: unknown) => value is T,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const timeoutMs = options.timeoutMs ?? API_TIMEOUT_MS;

  // Two signals, composed rather than chosen between: the caller's teardown and
  // this module's deadline are different reasons to stop and both have to work.
  const deadline = AbortSignal.timeout(timeoutMs);
  const signal =
    options.signal === undefined
      ? deadline
      : AbortSignal.any([deadline, options.signal]);

  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      headers: { accept: "application/json" },
      signal,
    });
  } catch (cause) {
    // Which of the two signals fired is read off the **signals themselves**
    // rather than off the rejection. `AbortSignal.timeout()` aborts with a
    // `TimeoutError` and a caller's controller with an `AbortError`, so the
    // reason is in principle enough — but that requires the thrown value to
    // survive whatever produced it, and a `DOMException` name is a string
    // comparison against a value from another realm. The flags are facts this
    // function owns.
    if (deadline.aborted) return { outcome: "timeout", timeoutMs };
    if (options.signal?.aborted === true) return { outcome: "aborted" };

    return { outcome: "unreachable", cause };
  }

  const requestId = readRequestId(response);

  // The body is read before the status is branched on, because a failed
  // response still has one and it is the half that carries the `requestId` a
  // user can quote. A body that is not JSON at all — a proxy's HTML error page,
  // which is exactly what the `http-error` branch exists for — makes `.json()`
  // reject, so it is caught into `undefined` and the predicates below decline
  // it like any other unrecognised shape.
  let body: unknown;

  try {
    body = await response.json();
  } catch {
    body = undefined;
  }

  if (!response.ok) {
    return isApiError(body)
      ? {
          outcome: "api-error",
          status: response.status,
          requestId,
          error: body,
        }
      : { outcome: "http-error", status: response.status, requestId };
  }

  return isExpected(body)
    ? { outcome: "ok", status: response.status, requestId, data: body }
    : { outcome: "unreadable-body", status: response.status, requestId };
}

/**
 * `GET /health`.
 *
 * The predicate is `isHealthResponse` from `packages/shared`, imported rather
 * than reproduced. Two of its properties are worth knowing before reading an
 * `unreadable-body` result: it **accepts** a `status` member this client has
 * not been taught and it **accepts** unknown extra fields, because a newer
 * server is a version skew rather than a broken one — which is the whole reason
 * `HealthStatus` is a union that can grow. What it rejects is a missing field,
 * a field of the wrong primitive type, and a non-object, the last being the
 * string body a static host returns.
 */
export function getHealth(
  options?: ApiRequestOptions,
): Promise<ApiResult<HealthResponse>> {
  return apiRequest("/health", isHealthResponse, options);
}

/**
 * `GET /securities` — the tracked universe (Task 2.4.3).
 *
 * **The second request shape this client has, and it is a second call to
 * `apiRequest` rather than a second arrangement.** Everything that made
 * `getHealth` worth having is invisible at a call site and would have to be
 * remembered again: the base URL, the five-second deadline, composing the
 * caller's abort signal with it, reading the correlation id off a response the
 * browser only lets us see because `exposedHeaders` names it, and the seven
 * outcomes. A second `fetch` anywhere in `apps/frontend/src` would reimplement
 * all five or, more likely, four of them.
 *
 * The predicate is `isSecuritiesResponse`, imported from `packages/shared`
 * beside the shape it checks. Read its header before interpreting an
 * `unreadable-body` result from this endpoint: **an absent `provenance` is a
 * valid body**, and a predicate that required it would report an empty universe
 * as a host that is not this API.
 *
 * No pagination parameter, because there is none — the whole universe is one
 * response, **measured at 190,736 bytes and 19,526 gzipped for the 518
 * securities that ship today** (150,660 / 12,831 before Task 2.9.7 added the
 * closes; 88,901 / 8,725 before Task 2.8.9 added the coverage array; 17,299 at
 * the 101 this was first written against).
 * Note the second figure is smaller than the ~13 kB predicted for §6's 500,
 * because Task 2.8.2's coarser industry taxonomy repeats 25 labels across 503
 * rows where the old one had 45 near-unique ones, and repetition is what gzip
 * is.
 *
 * **The last sentence of that paragraph was `nothing in this stack compresses,
 * which is Story 2.10's to look at if it ever matters`, and Task 2.9.10 made it
 * false on 2026-09-10.** `@fastify/compress` is registered in `buildServer()`,
 * so **20,072 bytes is what crosses the wire** and the 190,736 is what an
 * `Accept-Encoding: identity` client would receive. `fetch` negotiates and
 * decompresses transparently, which is why nothing in this file changed: the
 * hook above sees the same JSON it always did. It was never Story 2.10's — this
 * story's own scope owed it. And no `?q=`: Story 2.11 owns search and has an open decision about
 * whether matching happens here or in the server, which a parameter added now
 * would settle by accident.
 */
export function getSecurities(
  options?: ApiRequestOptions,
): Promise<ApiResult<SecuritiesResponse>> {
  return apiRequest("/securities", isSecuritiesResponse, options);
}

/**
 * `GET /market-data` — which market feed this deployment reads (Task 2.6.7).
 *
 * The third request shape, and a third call to `apiRequest` for the reason
 * `getSecurities` gives: the base URL, the deadline, the composed abort signal,
 * the correlation-id read and the seven outcomes are all invisible at a call
 * site and would have to be remembered again.
 *
 * The predicate is `isMarketDataResponse`, imported beside the shape it checks.
 * **It is deliberately stricter than `isHealthResponse`** and its own module
 * says why: a feed slug this bundle has no words for cannot be rendered
 * honestly, so it comes back `unreadable-body` rather than reaching a component
 * that would print a slug. That is the caption problem this whole story exists
 * to prevent, arriving through the one door left open.
 *
 * Fetched once per page load rather than polled — see `use-market-feed.ts`. A
 * deployment's configured feed changes when somebody deploys, which is a page
 * reload away.
 */
export function getMarketData(
  options?: ApiRequestOptions,
): Promise<ApiResult<MarketDataResponse>> {
  return apiRequest("/market-data", isMarketDataResponse, options);
}

/**
 * `GET /market-data/relationships` — which securities move together, as the
 * newest nightly pass measured it (Task 6.5.2).
 *
 * The **fifth** request shape, and a fifth call to `apiRequest` for the reason
 * {@link getSecurities} writes out: the base URL, the five-second deadline,
 * composing the caller's abort signal with it, reading the correlation id off a
 * response the browser only lets us see because `exposedHeaders` names it, and
 * the seven outcomes are each invisible at a call site.
 *
 * The predicate is `isRelationshipsResponse`, imported from `packages/shared`
 * beside the shape it checks. Read its header before interpreting an
 * `unreadable-body` from this endpoint, because **two answers here look like
 * failures and are not**: `{ "correlations": [] }` with **no `pass`** is *no
 * nightly pass has ever run* — the permanent state of CI and of every store
 * before the first `pnpm baselines` — and a present `pass` with an empty array
 * is *we measured 122,760 pairs and kept none*. Both are 200s and both are
 * accepted; the surface draws a different sentence for each.
 *
 * ## No parameter, and the route's own `asOf` is deliberately not passed
 *
 * That route takes an explicit as-of instant so the read is a function of its
 * argument rather than of a clock — the discipline `buildTopologyGraph`'s own
 * Epic 13 hand-off asks for. **A browser is the wrong place to choose one**,
 * which is `bar-series-query.ts`' own recorded rule: a browser knows a
 * timezone and only the server knows the market date. Omitting it asks for
 * *the newest pass there is*, which is the only question this screen has. The
 * parameter arrives at a call site when a replay has a clock to hand it.
 */
export function getRelationships(
  options?: ApiRequestOptions,
): Promise<ApiResult<RelationshipsResponse>> {
  return apiRequest(
    "/market-data/relationships",
    isRelationshipsResponse,
    options,
  );
}

/**
 * `GET /market-data/anomaly-history` — one security's own composite score,
 * session by session, as the nightly passes stored it (Task 8.7.2).
 *
 * The **seventh** request shape, and a seventh call to `apiRequest` for the
 * reason {@link getSecurities} writes out: the base URL, the five-second
 * deadline, composing the caller's abort signal with it, reading the
 * correlation id off a response the browser only lets us see because
 * `exposedHeaders` names it, and the seven outcomes are each invisible at a
 * call site.
 *
 * The predicate is `isAnomalyHistoryResponse`, imported from
 * `packages/shared` beside the shape it checks. Read its header before
 * interpreting an `unreadable-body` from this endpoint, because **two answers
 * here look like failures and are not**: an empty `sessions` with **no
 * `policy`** is *no nightly pass has ever run* — CI's and `marketpulse_bare`'s
 * permanent state — and a present `policy` with score-less sessions is *passes
 * ran and never scored this security*, which is every landmark's permanent
 * state. Both are 200s and both are accepted; the region draws a different
 * sentence for each.
 *
 * ## The symbol is a parameter and the route's own `asOf` is deliberately not
 *
 * `getRelationships`' own rule, unchanged: a browser knows a timezone and only
 * the server knows the market date, so *the newest passes there are* is the
 * only question this screen has. The parameter arrives at a call site when a
 * replay has a clock to hand it.
 */
export function getAnomalyHistory(
  symbol: string,
  options?: ApiRequestOptions,
): Promise<ApiResult<AnomalyHistoryResponse>> {
  return apiRequest(
    // `encodeURIComponent` because a ticker reaches this from the address bar
    // and `/securities/%20` is a route this application serves: a raw
    // interpolation would put an unencoded value in a query string, and the
    // route's own `parseSymbol` must get the caller's input rather than a
    // mangled version of it to refuse.
    `/market-data/anomaly-history?symbol=${encodeURIComponent(symbol)}`,
    isAnomalyHistoryResponse,
    options,
  );
}

/**
 * `GET /investigations` — the investigations this backend process holds, as
 * `/`'s `Current investigations` region draws them (Task 7.6.1).
 *
 * The **sixth** request shape, and a sixth call to `apiRequest` for the reason
 * {@link getSecurities} writes out: the base URL, the five-second deadline,
 * composing the caller's abort signal with it, reading the correlation id off a
 * response the browser only lets us see because `exposedHeaders` names it, and
 * the seven outcomes are each invisible at a call site.
 *
 * The predicate is `isInvestigationListResponse`, imported from
 * `packages/shared` beside the shape it checks — and **one answer here looks
 * like a failure and is not**: `{ "investigations": [], "total": 0 }` is *this
 * process holds none*, which is the permanent state of every process nobody
 * has pressed `Investigate` in, CI included. It is a 200 and it is accepted;
 * the region draws its held rows and a sentence.
 *
 * ## No parameter, and the route's own as-of instant is deliberately not passed
 *
 * `getRelationships`' own rule, unchanged: a browser knows a timezone and the
 * server knows the market date, so *the newest answer there is* is the only
 * question this screen has. The parameter arrives at a call site when a replay
 * has a clock to hand it.
 */
export function getInvestigations(
  options?: ApiRequestOptions,
): Promise<ApiResult<InvestigationListResponse>> {
  return apiRequest("/investigations", isInvestigationListResponse, options);
}

/**
 * `GET /market-data/bars` — one security's bars, over one window (Task 2.10.3).
 *
 * The fourth request shape, and a fourth call to `apiRequest` for the reason
 * {@link getSecurities} writes out: the base URL, the five-second deadline,
 * composing the caller's abort signal with it, reading the correlation id off a
 * response the browser only lets us see because `exposedHeaders` names it, and
 * the seven outcomes are each invisible at a call site. **This is the request
 * most likely to have broken the one-`fetch`-file property**, because it is the
 * first with parameters — and a parameter is exactly the excuse for assembling
 * a URL somewhere else.
 *
 * The predicate is `isBarSeriesResponse`, imported from `packages/shared`
 * beside the shape it checks. Read its header before interpreting an
 * `unreadable-body` from this endpoint, because two answers here look like
 * failures and are not: **`bars: []` and a `null` `coverage.covered` are both
 * 200s** (`MARKET-DATA-API.md` §6), both accepted, and both mean *we asked and
 * we hold nothing*. What that outcome does mean is a body that is not this
 * contract's shape — a wrong host, or a feed slug this bundle predates. It
 * never means the numbers disagree with each other; the guard checks shape and
 * not coherence.
 *
 * ## The window is not built here and cannot be
 *
 * `bar-series-query.ts` owns the parameters and its header owns the argument:
 * this client never resolves "the last 5 sessions" from the browser's clock,
 * because a browser knows a timezone and only the server knows the market date.
 * Send `sessions=N`; read what it meant back out of `coverage.requested`.
 *
 * ## Two refusals are part of the contract rather than surprises
 *
 * The **10,000-bar cap is refused with a 400 naming the number** rather than
 * quietly reduced — the server never downsamples (§3, §4), because a chart drawn
 * from fewer bars than were asked for is wrong and looks right. And the trading
 * calendar **refuses a window outside 2024–2028** rather than returning fewer
 * sessions than asked for.
 *
 * Both arrive here as `api-error` carrying a `code` and a message written for a
 * person, and this function neither renders them nor swallows them. Note what
 * that means for the state union above it: neither is a failure of this server
 * and neither is a fault the user can retry their way out of, so they are
 * `refused` rather than `failed` — Task 2.10.4's collapse owns that branch, and
 * `FRONTEND-STATE.md` §4 records that it is tested **before** the retryable
 * flag rather than under it.
 */
export function getBarSeries(
  request: BarSeriesRequest,
  options?: ApiRequestOptions,
): Promise<ApiResult<BarSeriesResponse>> {
  return apiRequest(
    `/market-data/bars?${barSeriesQuery(request)}`,
    isBarSeriesResponse,
    options,
  );
}
