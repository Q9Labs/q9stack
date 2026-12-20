import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { Outlet } from "@tanstack/react-router";
import { ConvexReactClient } from "convex/react";
import { authClient } from "./authClient.ts";
import { convexUrl } from "./backendConfig.ts";

const convexClient = new ConvexReactClient(convexUrl);

/** Import this module dynamically, and only when the backend is configured: it carries Convex and Better Auth. */
export function BackendLayout() {
  return (
    <ConvexBetterAuthProvider client={convexClient} authClient={authClient}>
      <Outlet />
    </ConvexBetterAuthProvider>
  );
}
