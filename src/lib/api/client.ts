import type { z } from "zod";

import { getServerEnv } from "@/config/env";

import {
  createHttpError,
  createInvalidResponseError,
  createNetworkError,
  createTimeoutError,
} from "./api-error";

/**
 * Same-origin path the browser uses to reach the backend.
 * Requests are forwarded to `API_URL` by `src/app/api/v1/[...path]/route.ts`.
 */
export const API_PROXY_PATH = "/api/v1";

const DEFAULT_TIMEOUT_MS = 15_000;

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type QueryValue = string | number | boolean | null | undefined;

/** Query parameters; `null`/`undefined` values are omitted, arrays repeat the key. */
export type QueryParams = Record<string, QueryValue | readonly QueryValue[]>;

export interface RequestOptions<TResponse> {
  method?: HttpMethod;
  query?: QueryParams;
  /** Plain values are sent as JSON; `FormData`, `Blob`, etc. are sent as-is. */
  body?: unknown;
  headers?: HeadersInit;
  /** Cancellation signal, e.g. the one TanStack Query passes to query functions. */
  signal?: AbortSignal;
  timeoutMs?: number;
  /**
   * Validates the response at runtime. Recommended for important endpoints,
   * since the backend is deployed independently and its contract can drift.
   */
  schema?: z.ZodType<TResponse>;
}

/**
 * On the server, call the backend directly. In the browser, go through the
 * same-origin proxy so cookies stay first-party and no backend URL is shipped
 * in the client bundle.
 */
function getBaseUrl(): string {
  return typeof window === "undefined"
    ? getServerEnv().API_URL
    : API_PROXY_PATH;
}

export function buildUrl(path: string, query?: QueryParams): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query ?? {})) {
    const values: readonly QueryValue[] = Array.isArray(value)
      ? value
      : [value];
    for (const item of values) {
      if (item !== null && item !== undefined) {
        params.append(key, String(item));
      }
    }
  }

  const queryString = params.toString();
  return `${getBaseUrl()}${normalizedPath}${queryString ? `?${queryString}` : ""}`;
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    body instanceof ReadableStream
  );
}

function prepareBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined) {
    return undefined;
  }
  if (isRawBody(body)) {
    return body;
  }
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return JSON.stringify(body);
}

type ParsedBody = { ok: true; value: unknown } | { ok: false; raw: string };

async function readBody(response: Response): Promise<ParsedBody> {
  const text = await response.text();
  if (text.length === 0) {
    return { ok: true, value: undefined };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, raw: text };
  }
}

/**
 * Sends a request to the backend and returns the parsed JSON response.
 *
 * Throws `ApiError` for HTTP, network, timeout and invalid-response failures.
 * If the caller's `signal` aborts, the original `AbortError` is rethrown so
 * TanStack Query can treat it as a cancellation.
 */
export async function apiRequest<TResponse>(
  path: string,
  options: RequestOptions<TResponse> = {},
): Promise<TResponse> {
  const {
    method = "GET",
    query,
    body,
    headers,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    schema,
  } = options;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  const requestBody = prepareBody(body, requestHeaders);

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  let response: Response;
  let parsedBody: ParsedBody;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal: combinedSignal,
      credentials: "same-origin",
    });
    parsedBody = await readBody(response);
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    if (timeoutSignal.aborted) {
      throw createTimeoutError(error);
    }
    throw createNetworkError(error);
  }

  if (!response.ok) {
    throw createHttpError(
      response.status,
      parsedBody.ok ? parsedBody.value : parsedBody.raw,
    );
  }

  if (!parsedBody.ok) {
    throw createInvalidResponseError(parsedBody.raw);
  }

  if (schema) {
    const result = schema.safeParse(parsedBody.value);
    if (!result.success) {
      throw createInvalidResponseError(result.error);
    }
    return result.data;
  }

  // Without a schema, the response type is asserted by the caller.
  return parsedBody.value as TResponse;
}

type MethodOptions<TResponse> = Omit<
  RequestOptions<TResponse>,
  "method" | "body"
>;

export const apiClient = {
  get: <TResponse>(path: string, options?: MethodOptions<TResponse>) =>
    apiRequest<TResponse>(path, { ...options, method: "GET" }),

  post: <TResponse>(
    path: string,
    body?: unknown,
    options?: MethodOptions<TResponse>,
  ) => apiRequest<TResponse>(path, { ...options, method: "POST", body }),

  put: <TResponse>(
    path: string,
    body?: unknown,
    options?: MethodOptions<TResponse>,
  ) => apiRequest<TResponse>(path, { ...options, method: "PUT", body }),

  patch: <TResponse>(
    path: string,
    body?: unknown,
    options?: MethodOptions<TResponse>,
  ) => apiRequest<TResponse>(path, { ...options, method: "PATCH", body }),

  delete: <TResponse>(path: string, options?: MethodOptions<TResponse>) =>
    apiRequest<TResponse>(path, { ...options, method: "DELETE" }),
};
