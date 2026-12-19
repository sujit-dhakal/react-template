import "server-only";

import { getServerEnv } from "@/config/env";

/** Upper bound for a proxied request, including streaming the response. */
const PROXY_TIMEOUT_MS = 30_000;

/** Connection-specific headers that must not be forwarded (RFC 9110 §7.6.1). */
const HOP_BY_HOP_HEADERS = [
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
] as const;

const STRIPPED_REQUEST_HEADERS = [
  ...HOP_BY_HOP_HEADERS,
  "host",
  "content-length",
];

/**
 * `fetch` transparently decompresses upstream bodies, so encoding and length
 * headers would no longer describe the body we send back.
 */
const STRIPPED_RESPONSE_HEADERS = [
  ...HOP_BY_HOP_HEADERS,
  "content-encoding",
  "content-length",
];

const METHODS_WITHOUT_BODY = new Set(["GET", "HEAD"]);

/**
 * Node's fetch requires `duplex: "half"` when streaming a request body, but the
 * DOM `RequestInit` type does not declare it.
 */
interface StreamingRequestInit extends RequestInit {
  duplex?: "half";
}

function errorResponse(status: number, detail: string): Response {
  return Response.json({ detail }, { status });
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "TimeoutError";
}

/**
 * Forwards a same-origin `/api/v1/*` request to the FastAPI backend.
 *
 * Runs at request time, so `API_URL` comes from the runtime environment rather
 * than being fixed at build time.
 */
export async function proxyToBackend(
  request: Request,
  pathSegments: readonly string[],
): Promise<Response> {
  // Route params arrive decoded; reject dot segments so requests cannot escape
  // the API prefix once the target URL is normalized.
  if (
    pathSegments.some(
      (segment) => segment === "" || segment === "." || segment === "..",
    )
  ) {
    return errorResponse(400, "Invalid API path.");
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(
    `${getServerEnv().API_URL}/${pathSegments.map(encodeURIComponent).join("/")}`,
  );
  targetUrl.search = incomingUrl.search;

  const headers = new Headers(request.headers);
  for (const header of STRIPPED_REQUEST_HEADERS) {
    headers.delete(header);
  }
  // Next.js already sets x-forwarded-* on incoming requests, keeping values
  // from any load balancer in front of it. Only fill in what is missing; the
  // request URL is a last resort because in standalone mode it reflects the
  // bind address (e.g. 0.0.0.0:3000), not the public host.
  if (!headers.has("x-forwarded-host")) {
    headers.set(
      "x-forwarded-host",
      request.headers.get("host") ?? incomingUrl.host,
    );
  }
  if (!headers.has("x-forwarded-proto")) {
    headers.set("x-forwarded-proto", incomingUrl.protocol.replace(/:$/, ""));
  }

  const hasBody = !METHODS_WITHOUT_BODY.has(request.method);

  const init: StreamingRequestInit = {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    duplex: hasBody ? "half" : undefined,
    redirect: "manual",
    cache: "no-store",
    // Credentials are forwarded explicitly via the copied Cookie/Authorization
    // headers. "omit" also stops Node's fetch from treating a 401 as an auth
    // challenge, which fails streamed request bodies with a network error.
    credentials: "omit",
    signal: AbortSignal.any([
      request.signal,
      AbortSignal.timeout(PROXY_TIMEOUT_MS),
    ]),
  };

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, init);
  } catch (error) {
    if (request.signal.aborted) {
      // The client disconnected; nobody is waiting for this response.
      return new Response(null, { status: 499 });
    }
    const timedOut = isTimeoutError(error);
    console.error("[api-proxy] Upstream request failed", {
      method: request.method,
      path: targetUrl.pathname,
      timedOut,
      error,
    });
    return timedOut
      ? errorResponse(504, "The upstream service timed out.")
      : errorResponse(502, "The upstream service is unavailable.");
  }

  const responseHeaders = new Headers(upstream.headers);
  for (const header of STRIPPED_RESPONSE_HEADERS) {
    responseHeaders.delete(header);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
