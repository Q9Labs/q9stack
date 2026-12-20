import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import authConfig from "./auth.config.ts";
import { CONVEX_JWT_TTL_SECONDS, readAuthSettings } from "./authSettings.ts";

export const authComponent = createClient<DataModel>(components.betterAuth);

/**
 * Post-quantum-hardened Better Auth configuration:
 * - Opaque sessions stored in Convex. The cookie carries only a random token, not a JWT.
 * - Session cookies are signed with `BETTER_AUTH_SECRET` (HMAC-SHA-256, at least 256 bits), and are
 *   `HttpOnly`, `SameSite=Lax`, and `Secure` on https origins.
 * - Short-lived Convex OIDC/JWKS bridge tokens (5 minutes) until ML-DSA JWKS ships upstream.
 */
export const createAuth = (ctx: GenericCtx<DataModel>) => betterAuth(createAuthOptions(ctx));

const createAuthOptions = (ctx: GenericCtx<DataModel>) => {
  const settings = readAuthSettings();
  return {
    baseURL: settings.siteUrl,
    secret: settings.secret,
    trustedOrigins: [settings.siteUrl],
    database: authComponent.adapter(ctx),
    emailAndPassword: { enabled: true },
    advanced: {
      useSecureCookies: settings.useSecureCookies,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
      },
    },
    plugins: [
      convex({
        authConfig,
        jwt: { expirationSeconds: CONVEX_JWT_TTL_SECONDS },
      }),
    ],
  } satisfies BetterAuthOptions;
};
