import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";
import { authClient } from "./authClient.ts";

const convexUrl = import.meta.env.VITE_CONVEX_URL ?? "";
const convexClient = convexUrl === "" ? null : new ConvexReactClient(convexUrl);

/** False on a fresh clone and in zero-secret CI, where every screen must still render. */
export const isBackendConfigured = convexClient !== null;

export function BackendProvider({ children }: { readonly children: ReactNode }) {
  if (convexClient === null) return children;
  return (
    <ConvexBetterAuthProvider client={convexClient} authClient={authClient}>
      {children}
    </ConvexBetterAuthProvider>
  );
}
