// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/test/msw/server";

import { apiClient } from "./client";

describe("apiClient on the server", () => {
  it("calls API_URL directly instead of the browser proxy", async () => {
    let requestedUrl: string | undefined;
    server.use(
      http.get("http://backend.test/api/v1/users/:id", ({ request }) => {
        requestedUrl = request.url;
        return HttpResponse.json({ id: 42 });
      }),
    );

    await expect(apiClient.get("/users/42")).resolves.toEqual({ id: 42 });
    expect(requestedUrl).toBe("http://backend.test/api/v1/users/42");
  });
});
