import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

const securityHeaders = createMiddleware().server(({ next }) => {
  setResponseHeader("X-Content-Type-Options", "nosniff");
  setResponseHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  setResponseHeader("X-Frame-Options", "DENY");
  return next();
});

/** Defining a start instance turns off the built-in CSRF guard on server functions, so it is listed here. */
const csrfGuard = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeaders, csrfGuard],
}));
