import { createFileRoute } from "@tanstack/react-router";
import { createWebObserver } from "../../../lib/observability.ts";

const NOT_CONFIGURED =
  "CONVEX_URL and CONVEX_SITE_URL are not configured. Copy .env.example to .env.local.";

interface ProxyInput {
  readonly request: Request;
  readonly context: { readonly requestId: string };
}

/** The request boundary in start.ts reports a proxy call that throws or answers 5xx. */
const proxy = async ({ request, context }: ProxyInput) => {
  const { createAuthServer } = await import("../../../lib/authServer.ts");
  const authServer = createAuthServer();
  if (authServer === null) {
    createWebObserver(context.requestId).log("warn", "auth.not_configured");
    return Response.json({ error: NOT_CONFIGURED }, { status: 503 });
  }
  return authServer.handler(request);
};

/** Proxies Better Auth on Convex through this origin so session cookies remain first-party. */
export const Route = createFileRoute("/api/auth/$")({
  server: { handlers: { GET: proxy, POST: proxy } },
});
