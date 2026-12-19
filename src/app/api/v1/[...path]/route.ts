import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/api/proxy";

async function handler(
  request: NextRequest,
  context: RouteContext<"/api/v1/[...path]">,
): Promise<Response> {
  const { path } = await context.params;
  return proxyToBackend(request, path);
}

export {
  handler as DELETE,
  handler as GET,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};
