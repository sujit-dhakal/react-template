import {
  defaultShouldDehydrateQuery,
  isServer,
  QueryClient,
} from "@tanstack/react-query";

import { isApiError } from "@/lib/api/api-error";

const MAX_RETRIES = 2;

/** Statuses below 500 that are still worth retrying. */
const RETRYABLE_CLIENT_STATUSES = new Set([408, 429]);

/**
 * Retry transient failures (network, timeout, 5xx, 408, 429) only.
 * Other 4xx responses and invalid responses will not succeed on retry.
 */
export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (isApiError(error)) {
    if (error.kind === "invalid_response") {
      return false;
    }
    if (
      error.kind === "http" &&
      error.status !== null &&
      error.status < 500 &&
      !RETRYABLE_CLIENT_STATUSES.has(error.status)
    ) {
      return false;
    }
  }
  return failureCount < MAX_RETRIES;
}

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Avoid refetching immediately after hydrating server-prefetched data.
        staleTime: 60 * 1000,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: true,
      },
      mutations: {
        // Mutations are not idempotent in general; never retry automatically.
        retry: false,
      },
      dehydrate: {
        // Also dehydrate pending queries so server prefetches can stream.
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * On the server, returns a new client per call so data is never shared
 * between requests. In the browser, returns a single shared client.
 */
export function getQueryClient(): QueryClient {
  if (isServer) {
    return makeQueryClient();
  }
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
