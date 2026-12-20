import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { createWebObserver, observeRequest, resolveRequestId } from "./lib/observability.ts";

const requestBoundary = createMiddleware().server(({ request, next }) => {
  const requestId = resolveRequestId(request.headers.get("X-Request-Id"));
  setResponseHeader("X-Request-Id", requestId);
  return observeRequest(request, createWebObserver(requestId), () =>
    next({ context: { requestId } }),
  );
});

const securityHeaders = createMiddleware().server(({ next }) => {
  setResponseHeader("X-Content-Type-Options", "nosniff");
  setResponseHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  setResponseHeader("X-Frame-Options", "DENY");
  return next();
});

/** Defining a start instance turns off the built-in CSRF guard on server functions, so it is listed here. */
const csrfGuard = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

export const startInstance = createStart(() => ({
  requestMiddleware: [requestBoundary, securityHeaders, csrfGuard],
}));
