// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/test/msw/server";

import { proxyToBackend } from "./proxy";

// `server-only` throws outside the React Server environment; tests run in Node.
vi.mock("server-only", () => ({}));

const BACKEND = "http://backend.test/api/v1";
const APP = "http://localhost:3000/api/v1";

describe("proxyToBackend", () => {
  it("forwards method, path, query, cookies and forwarding headers", async () => {
    let upstream: Request | undefined;
    server.use(
      http.get(`${BACKEND}/users/42`, ({ request }) => {
        upstream = request;
        return HttpResponse.json({ id: 42 });
      }),
    );

    const response = await proxyToBackend(
      new Request(`${APP}/users/42?expand=roles&expand=teams`, {
        headers: {
          cookie: "session=abc",
          authorization: "Bearer token",
          "keep-alive": "timeout=5",
          "proxy-authorization": "Basic secret",
        },
      }),
      ["users", "42"],
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: 42 });
    expect(upstream?.url).toBe(`${BACKEND}/users/42?expand=roles&expand=teams`);
    expect(upstream?.headers.get("cookie")).toBe("session=abc");
    expect(upstream?.headers.get("authorization")).toBe("Bearer token");
    expect(upstream?.headers.get("x-forwarded-host")).toBe("localhost:3000");
    expect(upstream?.headers.get("x-forwarded-proto")).toBe("http");
    // Hop-by-hop headers are not forwarded.
    expect(upstream?.headers.has("keep-alive")).toBe(false);
    expect(upstream?.headers.has("proxy-authorization")).toBe(false);
  });

  it("keeps existing x-forwarded-* headers set by Next.js or a load balancer", async () => {
    let upstream: Request | undefined;
    server.use(
      http.get(`${BACKEND}/users`, ({ request }) => {
        upstream = request;
        return HttpResponse.json([]);
      }),
    );

    // In standalone mode request.url carries the bind address, not the public host.
    await proxyToBackend(
      new Request("http://0.0.0.0:3000/api/v1/users", {
        headers: {
          "x-forwarded-host": "app.example.com",
          "x-forwarded-proto": "https",
          "x-forwarded-for": "203.0.113.7",
        },
      }),
      ["users"],
    );

    expect(upstream?.headers.get("x-forwarded-host")).toBe("app.example.com");
    expect(upstream?.headers.get("x-forwarded-proto")).toBe("https");
    expect(upstream?.headers.get("x-forwarded-for")).toBe("203.0.113.7");
  });

  it("streams request bodies to the backend", async () => {
    let receivedBody: unknown;
    server.use(
      http.post(`${BACKEND}/items`, async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({ id: 1 }, { status: 201 });
      }),
    );

    const response = await proxyToBackend(
      new Request(`${APP}/items`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Desk" }),
      }),
      ["items"],
    );

    expect(response.status).toBe(201);
    expect(receivedBody).toEqual({ name: "Desk" });
  });

  it("passes backend errors and every Set-Cookie header through", async () => {
    server.use(
      http.post(`${BACKEND}/session`, () => {
        const headers = new Headers();
        headers.append("set-cookie", "a=1; Path=/; HttpOnly");
        headers.append("set-cookie", "b=2; Path=/");
        return HttpResponse.json(
          { detail: "Invalid credentials" },
          { status: 401, headers },
        );
      }),
    );

    const response = await proxyToBackend(
      new Request(`${APP}/session`, { method: "POST", body: "{}" }),
      ["session"],
    );

    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie()).toEqual([
      "a=1; Path=/; HttpOnly",
      "b=2; Path=/",
    ]);
    await expect(response.json()).resolves.toEqual({
      detail: "Invalid credentials",
    });
  });

  it("encodes path segments so they cannot change the target path", async () => {
    let upstreamPath: string | undefined;
    server.use(
      http.get(`${BACKEND}/files/*`, ({ request }) => {
        upstreamPath = new URL(request.url).pathname;
        return HttpResponse.json({});
      }),
    );

    await proxyToBackend(new Request(`${APP}/files/a%2Fb`), ["files", "a/b"]);

    expect(upstreamPath).toBe("/api/v1/files/a%2Fb");
  });

  it.each([[[".."]], [["users", "."]], [["users", ""]]])(
    "rejects dot or empty segments %j",
    async (segments) => {
      const response = await proxyToBackend(new Request(`${APP}/x`), segments);

      expect(response.status).toBe(400);
    },
  );

  it("returns 502 when the backend is unreachable", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    server.use(http.get(`${BACKEND}/users`, () => HttpResponse.error()));

    const response = await proxyToBackend(new Request(`${APP}/users`), [
      "users",
    ]);

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      detail: "The upstream service is unavailable.",
    });
    expect(consoleError).toHaveBeenCalled();
  });
});
