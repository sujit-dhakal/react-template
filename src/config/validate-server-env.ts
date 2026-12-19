import "server-only";

import { getServerEnv } from "./env";

/**
 * Validates server configuration at startup (Node.js runtime only). Invalid
 * configuration stops the process immediately, instead of leaving a running
 * server that fails every request (which would look healthy to a container
 * orchestrator).
 */
export function validateServerEnv(): void {
  try {
    getServerEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
