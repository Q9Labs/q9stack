export const convexUrl = import.meta.env.VITE_CONVEX_URL ?? "";

/** False on a fresh clone and in zero-secret CI, where every screen must still render. */
export const isBackendConfigured = convexUrl !== "";
