import { convexBetterAuthReactStart } from "@convex-dev/better-auth/react-start";

/** Null while CONVEX_URL or CONVEX_SITE_URL is unset, as on a fresh clone without a backend. */
export const createAuthServer = (
  env: Readonly<Record<string, string | undefined>> = process.env,
) => {
  const convexUrl = env.CONVEX_URL ?? "";
  const convexSiteUrl = env.CONVEX_SITE_URL ?? "";
  if (convexUrl === "" || convexSiteUrl === "") return null;
  return convexBetterAuthReactStart({ convexUrl, convexSiteUrl });
};
