import { connection } from "next/server";

/**
 * Liveness probe for Docker and orchestrators. It reports only whether this
 * server can handle requests; it deliberately does not check the backend, so a
 * backend outage does not cause frontend containers to be restarted.
 */
export async function GET(): Promise<Response> {
  // Opt out of prerendering so each probe is answered by the running server.
  await connection();

  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
