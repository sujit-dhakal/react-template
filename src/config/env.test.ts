// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** env.ts caches the parsed result, so each test loads a fresh module. */
async function loadGetServerEnv() {
  vi.resetModules();
  const { getServerEnv } = await import("./env");
  return getServerEnv;
}

describe("getServerEnv", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns API_URL without trailing slashes", async () => {
    vi.stubEnv("API_URL", "https://api.example.com/api/v1/");
    const getServerEnv = await loadGetServerEnv();

    expect(getServerEnv()).toEqual({
      API_URL: "https://api.example.com/api/v1",
    });
  });

  it("throws a descriptive error when API_URL is missing", async () => {
    vi.stubEnv("API_URL", undefined);
    const getServerEnv = await loadGetServerEnv();

    expect(() => getServerEnv()).toThrow(
      /Invalid server environment configuration/,
    );
    expect(() => getServerEnv()).toThrow(/API_URL/);
  });

  it("rejects non-http(s) URLs", async () => {
    vi.stubEnv("API_URL", "ftp://api.example.com");
    const getServerEnv = await loadGetServerEnv();

    expect(() => getServerEnv()).toThrow(/API_URL must be an http\(s\) URL/);
  });
});
