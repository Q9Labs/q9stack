import { createRouter } from "@tanstack/react-router";
import { mountAgentBridge } from "./lib/agentBridge.ts";
import { reportRouteError } from "./lib/observability.ts";
import { routeTree } from "./routeTree.gen.ts";
import { RootError } from "./routes/__root.tsx";

export function getRouter() {
  mountAgentBridge();
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    // Server rendering skips the root error boundary, so every route needs the reporting screen.
    defaultErrorComponent: RootError,
    defaultOnCatch: reportRouteError,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
