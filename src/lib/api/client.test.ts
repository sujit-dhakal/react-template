import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { apiUrl, server } from "@/test/msw/server";

import { ApiError } from "./api-error";
import { apiClient, apiRequest } from "./client";

/** Runs a request expected to fail and returns the thrown value. */
async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the request to fail");
}

describe("apiClient in the browser", () => {
  it("sends requests through the same-origin proxy with query parameters", async () => {
    let requestedUrl: URL | undefined;
    server.use(
      http.get(apiUrl("/users"), ({ request }) => {
        requestedUrl = new URL(request.url);
        return HttpResponse.json([{ id: 1 }]);
      }),
    );

    const users = await apiClient.get<{ id: number }[]>("/users", {
      query: {
        page: 2,
        tag: ["a", "b"],
        search: undefined,
        archived: null,
        active: false,
      },
    });

    expect(users).toEqual([{ id: 1 }]);
    expect(requestedUrl?.pathname).toBe("/api/v1/users");
    expect(requestedUrl?.searchParams.get("page")).toBe("2");
    expect(requestedUrl?.searchParams.getAll("tag")).toEqual(["a", "b"]);
    expect(requestedUrl?.searchParams.get("active")).toBe("false");
    expect(requestedUrl?.searchParams.has("search")).toBe(false);
    expect(requestedUrl?.searchParams.has("archived")).toBe(false);
  });

  it("serializes plain bodies as JSON", async () => {
    let contentType: string | null = null;
    let receivedBody: unknown;
    server.use(
      http.post(apiUrl("/items"), async ({ request }) => {
        contentType = request.headers.get("content-type");
        receivedBody = await request.json();
        return HttpResponse.json({ id: 7 }, { status: 201 });
      }),
    );

    const created = await apiClient.post<{ id: number }>("/items", {
      name: "Desk",
    });

    expect(created).toEqual({ id: 7 });
    expect(contentType).toBe("application/json");
    expect(receivedBody).toEqual({ name: "Desk" });
  });

  it("sends FormData as-is", async () => {
    let contentType: string | null = null;
    let fileName: FormDataEntryValue | null = null;
    server.use(
      http.post(apiUrl("/uploads"), async ({ request }) => {
        contentType = request.headers.get("content-type");
        fileName = (await request.formData()).get("name");
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const formData = new FormData();
    formData.append("name", "report.pdf");
    await apiClient.post("/uploads", formData);

    expect(contentType).toMatch(/^multipart\/form-data/);
    expect(fileName).toBe("report.pdf");
  });

  it("returns undefined for empty responses", async () => {
    server.use(
      http.delete(
        apiUrl("/items/1"),
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    await expect(apiClient.delete("/items/1")).resolves.toBeUndefined();
  });

  it("validates responses against a schema", async () => {
    const userSchema = z.object({ id: z.number(), name: z.string() });
    server.use(
      http.get(apiUrl("/me"), () => HttpResponse.json({ id: 1, name: "Ada" })),
    );

    await expect(apiRequest("/me", { schema: userSchema })).resolves.toEqual({
      id: 1,
      name: "Ada",
    });
  });

  it("rejects responses that do not match the schema", async () => {
    const userSchema = z.object({ id: z.number(), name: z.string() });
    server.use(http.get(apiUrl("/me"), () => HttpResponse.json({ id: "1" })));

    const error = await captureError(apiRequest("/me", { schema: userSchema }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: "invalid_response" });
  });

  it("rejects successful responses that are not JSON", async () => {
    server.use(
      http.get(apiUrl("/me"), () => HttpResponse.text("<html></html>")),
    );

    const error = await captureError(apiClient.get("/me"));

    expect(error).toMatchObject({ kind: "invalid_response" });
  });

  it("normalizes FastAPI validation errors", async () => {
    server.use(
      http.post(apiUrl("/users"), () =>
        HttpResponse.json(
          {
            detail: [
              {
                type: "missing",
                loc: ["body", "email"],
                msg: "Field required",
              },
            ],
          },
          { status: 422 },
        ),
      ),
    );

    const error = await captureError(apiClient.post("/users", {}));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "http",
      status: 422,
      fieldErrors: { email: "Field required" },
    });
  });

  it("normalizes network failures", async () => {
    server.use(http.get(apiUrl("/users"), () => HttpResponse.error()));

    const error = await captureError(apiClient.get("/users"));

    expect(error).toMatchObject({
      kind: "network",
      message:
        "Unable to reach the server. Check your connection and try again.",
    });
  });

  it("times out slow requests", async () => {
    server.use(
      http.get(apiUrl("/slow"), async () => {
        await delay(1_000);
        return HttpResponse.json({});
      }),
    );

    const error = await captureError(apiClient.get("/slow", { timeoutMs: 20 }));

    expect(error).toMatchObject({ kind: "timeout" });
  });

  it("rethrows caller cancellation as-is instead of wrapping it", async () => {
    server.use(
      http.get(apiUrl("/slow"), async () => {
        await delay(1_000);
        return HttpResponse.json({});
      }),
    );
    const controller = new AbortController();

    const request = apiClient.get("/slow", { signal: controller.signal });
    controller.abort();
    const error = await captureError(request);

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: "AbortError" });
  });
});
