import { z } from "zod";

/**
 * Server-side environment variables.
 *
 * These are read at runtime (not inlined at build time), so a single build can
 * be deployed to any environment. None of them are exposed to the browser.
 * Do not add secrets here without also guarding this module with "server-only".
 */
const serverEnvSchema = z.object({
  /** Base URL of the FastAPI backend, including the API version prefix. */
  API_URL: z
    .url({ protocol: /^https?$/, error: "API_URL must be an http(s) URL" })
    .transform((url) => url.replace(/\/+$/, "")),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedServerEnv: ServerEnv | undefined;

/**
 * Returns validated server environment variables.
 * Throws a descriptive error when configuration is missing or invalid.
 */
export function getServerEnv(): ServerEnv {
  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const result = serverEnvSchema.safeParse({
    API_URL: process.env.API_URL,
  });

  if (!result.success) {
    throw new Error(
      `Invalid server environment configuration:\n${z.prettifyError(result.error)}\n` +
        "See .env.example for the required variables.",
    );
  }

  cachedServerEnv = result.data;
  return cachedServerEnv;
}
