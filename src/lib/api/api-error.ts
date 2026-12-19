import { z } from "zod";

/**
 * - `http`: the backend responded with a non-2xx status.
 * - `network`: the request never reached the backend (offline, DNS, CORS, ...).
 * - `timeout`: the request exceeded its time limit.
 * - `invalid_response`: the backend responded successfully, but the body was
 *   not valid JSON or did not match the expected schema.
 */
export type ApiErrorKind = "http" | "network" | "timeout" | "invalid_response";

/** Field path (dot-separated, React Hook Form compatible) → message. */
export type FieldErrors = Record<string, string>;

interface ApiErrorOptions {
  kind: ApiErrorKind;
  message: string;
  status?: number | null;
  fieldErrors?: FieldErrors;
  cause?: unknown;
}

/**
 * Normalized error thrown by the API client.
 *
 * `message` is always safe to show to users. Raw backend details are kept in
 * `cause` for debugging and must not be rendered.
 */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly fieldErrors: FieldErrors;

  constructor({
    kind,
    message,
    status = null,
    fieldErrors = {},
    cause,
  }: ApiErrorOptions) {
    super(message, { cause });
    this.kind = kind;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

const STATUS_MESSAGES: Readonly<Record<number, string>> = {
  400: "The request could not be processed.",
  401: "Please sign in to continue.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  408: "The request timed out. Please try again.",
  409: "This action conflicts with the current state of the resource.",
  422: "Some of the submitted information is invalid.",
  429: "Too many requests. Please wait a moment and try again.",
};

const SERVER_ERROR_MESSAGE =
  "The server encountered a problem. Please try again later.";

function getDefaultMessageForStatus(status: number): string {
  if (status >= 500) {
    return SERVER_ERROR_MESSAGE;
  }
  return STATUS_MESSAGES[status] ?? GENERIC_ERROR_MESSAGE;
}

/** FastAPI request-validation issue (422 responses). */
const validationIssueSchema = z.object({
  loc: z.array(z.union([z.string(), z.number()])),
  msg: z.string(),
});

/**
 * FastAPI error bodies:
 * - `HTTPException` → `{ "detail": "message" }`
 * - `RequestValidationError` → `{ "detail": [{ "loc": [...], "msg": "..." }] }`
 */
const fastApiErrorBodySchema = z.object({
  detail: z.union([z.string(), z.array(validationIssueSchema)]),
});

/** Request parts FastAPI prefixes validation locations with. */
const LOCATION_PREFIXES = new Set<string | number>([
  "body",
  "query",
  "path",
  "header",
  "cookie",
]);

function toFieldPath(loc: ReadonlyArray<string | number>): string {
  const segments = LOCATION_PREFIXES.has(loc[0] ?? "") ? loc.slice(1) : loc;
  return segments.join(".");
}

function extractFieldErrors(
  issues: z.infer<typeof validationIssueSchema>[],
): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of issues) {
    const path = toFieldPath(issue.loc);
    // Keep the first message per field; issues without a field path are form-level.
    if (path && !(path in fieldErrors)) {
      fieldErrors[path] = issue.msg;
    }
  }
  return fieldErrors;
}

/**
 * Builds an `ApiError` from a non-2xx response.
 *
 * String `detail` messages from 4xx responses are treated as user-facing (the
 * backend raises them intentionally). 5xx details are never shown to users.
 */
export function createHttpError(status: number, body: unknown): ApiError {
  const parsed = fastApiErrorBodySchema.safeParse(body);
  const detail = parsed.success ? parsed.data.detail : undefined;

  const fieldErrors = Array.isArray(detail) ? extractFieldErrors(detail) : {};
  const backendMessage =
    typeof detail === "string" && status < 500 ? detail : undefined;

  return new ApiError({
    kind: "http",
    status,
    message: backendMessage ?? getDefaultMessageForStatus(status),
    fieldErrors,
    cause: body,
  });
}

export function createNetworkError(cause: unknown): ApiError {
  return new ApiError({
    kind: "network",
    message: "Unable to reach the server. Check your connection and try again.",
    cause,
  });
}

export function createTimeoutError(cause: unknown): ApiError {
  return new ApiError({
    kind: "timeout",
    message: "The server took too long to respond. Please try again.",
    cause,
  });
}

export function createInvalidResponseError(cause: unknown): ApiError {
  return new ApiError({
    kind: "invalid_response",
    message: "Received an unexpected response from the server.",
    cause,
  });
}

/** Returns a message that is safe to display for any thrown value. */
export function getErrorMessage(error: unknown): string {
  return isApiError(error) ? error.message : GENERIC_ERROR_MESSAGE;
}
