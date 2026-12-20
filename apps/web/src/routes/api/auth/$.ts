import { createFileRoute } from "@tanstack/react-router";

const NOT_CONFIGURED =
  "CONVEX_URL and CONVEX_SITE_URL are not configured. Copy .env.example to .env.local.";

const proxy = async ({ request }: { readonly request: Request }) => {
  const { createAuthServer } = await import("../../../lib/authServer.ts");
  const authServer = createAuthServer();
  if (authServer === null) return Response.json({ error: NOT_CONFIGURED }, { status: 503 });
  return authServer.handler(request);
};

/** Proxies Better Auth on Convex through this origin so session cookies remain first-party. */
export const Route = createFileRoute("/api/auth/$")({
  server: { handlers: { GET: proxy, POST: proxy } },
});
