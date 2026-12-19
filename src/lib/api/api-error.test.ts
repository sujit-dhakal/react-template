import { describe, expect, it } from "vitest";

import {
  ApiError,
  createHttpError,
  getErrorMessage,
  isApiError,
} from "./api-error";

describe("createHttpError", () => {
  it("uses a FastAPI string detail as the message for 4xx responses", () => {
    const error = createHttpError(409, {
      detail: "Email is already registered.",
    });

    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe("http");
    expect(error.status).toBe(409);
    expect(error.message).toBe("Email is already registered.");
  });

  it("never exposes backend details for 5xx responses", () => {
    const error = createHttpError(500, {
      detail: "psycopg.OperationalError: connection refused",
    });

    expect(error.message).toBe(
      "The server encountered a problem. Please try again later.",
    );
    expect(error.message).not.toContain("psycopg");
  });

  it("maps FastAPI validation errors to field paths", () => {
    const error = createHttpError(422, {
      detail: [
        { type: "missing", loc: ["body", "email"], msg: "Field required" },
        {
          type: "too_short",
          loc: ["body", "address", "city"],
          msg: "Too short",
        },
        {
          type: "int_parsing",
          loc: ["query", "page"],
          msg: "Must be an integer",
        },
        { type: "list_type", loc: ["body", "tags", 0], msg: "Invalid tag" },
      ],
    });

    expect(error.message).toBe("Some of the submitted information is invalid.");
    expect(error.fieldErrors).toEqual({
      email: "Field required",
      "address.city": "Too short",
      page: "Must be an integer",
      "tags.0": "Invalid tag",
    });
  });

  it("keeps the first message per field and skips issues without a field", () => {
    const error = createHttpError(422, {
      detail: [
        { loc: ["body", "password"], msg: "Too short" },
        { loc: ["body", "password"], msg: "Needs a digit" },
        { loc: ["body"], msg: "Invalid body" },
      ],
    });

    expect(error.fieldErrors).toEqual({ password: "Too short" });
  });

  it("falls back to a status-based message for unknown error bodies", () => {
    expect(createHttpError(404, "<html>Not Found</html>").message).toBe(
      "The requested resource was not found.",
    );
    expect(createHttpError(403, { error: "nope" }).message).toBe(
      "You do not have permission to perform this action.",
    );
    expect(createHttpError(418, undefined).message).toBe(
      "Something went wrong. Please try again.",
    );
  });

  it("keeps the raw body as the cause for debugging", () => {
    const body = { detail: "boom" };
    expect(createHttpError(500, body).cause).toBe(body);
  });
});

describe("getErrorMessage", () => {
  it("returns the safe message of an ApiError", () => {
    expect(getErrorMessage(createHttpError(401, undefined))).toBe(
      "Please sign in to continue.",
    );
  });

  it("returns a generic message for other thrown values", () => {
    expect(getErrorMessage(new Error("TypeError: x is undefined"))).toBe(
      "Something went wrong. Please try again.",
    );
    expect(getErrorMessage("string")).toBe(
      "Something went wrong. Please try again.",
    );
  });
});

describe("isApiError", () => {
  it("narrows ApiError instances only", () => {
    expect(isApiError(createHttpError(400, undefined))).toBe(true);
    expect(isApiError(new Error("x"))).toBe(false);
  });
});
