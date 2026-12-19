import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = `http://localhost:${PORT}`;
const isCI = Boolean(process.env.CI);

/**
 * End-to-end tests run against the production build. Run `pnpm build` first.
 *
 * API_URL defaults to an address with nothing listening, so tests that need
 * backend data must mock it (e.g. with `page.route`) or set E2E_API_URL to a
 * running backend.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm start",
    url: BASE_URL,
    reuseExistingServer: !isCI,
    timeout: 60_000,
    env: {
      PORT: String(PORT),
      API_URL: process.env.E2E_API_URL ?? "http://127.0.0.1:9/api/v1",
    },
  },
});
