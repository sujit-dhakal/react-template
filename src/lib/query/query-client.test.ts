import { describe, expect, it } from "vitest";

import {
  createHttpError,
  createInvalidResponseError,
  createNetworkError,
  createTimeoutError,
} from "@/lib/api/api-error";

import { shouldRetryQuery } from "./query-client";

describe("shouldRetryQuery", () => {
  it.each([
    ["network errors", createNetworkError(null)],
    ["timeouts", createTimeoutError(null)],
    ["5xx responses", createHttpError(503, undefined)],
    ["408 responses", createHttpError(408, undefined)],
    ["429 responses", createHttpError(429, undefined)],
    ["unknown errors", new Error("unexpected")],
  ])("retries %s up to two times", (_, error) => {
    expect(shouldRetryQuery(0, error)).toBe(true);
    expect(shouldRetryQuery(1, error)).toBe(true);
    expect(shouldRetryQuery(2, error)).toBe(false);
  });

  it.each([400, 401, 403, 404, 422])(
    "does not retry %i responses",
    (status) => {
      expect(shouldRetryQuery(0, createHttpError(status, undefined))).toBe(
        false,
      );
    },
  );

  it("does not retry invalid responses", () => {
    expect(shouldRetryQuery(0, createInvalidResponseError(null))).toBe(false);
  });
});
