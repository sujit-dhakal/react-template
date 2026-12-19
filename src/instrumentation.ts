/**
 * Runs once when the Next.js server starts. Invalid configuration stops the
 * process immediately, instead of leaving a running server that fails every
 * request (which would look healthy to a container orchestrator).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const { getServerEnv } = await import("@/config/env");
  try {
    getServerEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
