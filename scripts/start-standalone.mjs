/**
 * Runs the production build the same way the Docker image does.
 *
 * `next start` does not support `output: "standalone"`, so this copies the
 * static assets next to the standalone server (as the Dockerfile does) and
 * starts it. Configure it with PORT (default 3000) and API_URL.
 */
import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const standaloneDir = path.resolve(".next/standalone");
const serverFile = path.join(standaloneDir, "server.js");

if (!existsSync(serverFile)) {
  console.error("No standalone build found. Run `pnpm build` first.");
  process.exit(1);
}

cpSync(".next/static", path.join(standaloneDir, ".next/static"), {
  recursive: true,
});
if (existsSync("public")) {
  cpSync("public", path.join(standaloneDir, "public"), { recursive: true });
}

// Like `next start`, read env files from the project root (the standalone
// server only looks in its own directory). Highest precedence first:
// loadEnvFile never overrides a variable that is already set.
for (const file of [
  ".env.production.local",
  ".env.local",
  ".env.production",
  ".env",
]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

// The server binds to HOSTNAME, which some shells set to the machine name.
process.env.HOSTNAME = "0.0.0.0";

await import(pathToFileURL(serverFile).href);
