import { setupServer } from "msw/node";

/**
 * MSW server shared by all tests. It starts with no handlers: each test
 * registers the responses it needs with `server.use(...)`, and unhandled
 * requests fail the test (see src/test/setup.ts).
 */
export const server = setupServer();

/**
 * Matches a backend endpoint whether the request goes through the browser
 * proxy (`/api/v1/...` in jsdom) or directly to `API_URL` (server side).
 *
 * @example http.get(apiUrl("/users/:id"), resolver)
 */
export function apiUrl(path: `/${string}`): string {
  return `*/api/v1${path}`;
}
