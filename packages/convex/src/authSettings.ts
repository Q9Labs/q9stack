export const MIN_AUTH_SECRET_BYTES = 32;
export const CONVEX_JWT_TTL_SECONDS = 300;

export interface AuthSettings {
  readonly siteUrl: string;
  readonly secret: string;
  readonly useSecureCookies: boolean;
}

/**
 * Validates the Better Auth environment settings: the web origin, and a secret of at least
 * 256 bits, which signs session cookies.
 */
export const readAuthSettings = (
  env: Readonly<Record<string, string | undefined>> = process.env,
): AuthSettings => {
  const siteUrl = env.SITE_URL ?? "";
  if (siteUrl === "") {
    throw new Error(
      "SITE_URL must be set to the web origin, such as https://app.example.com. Run `bunx convex env set SITE_URL <origin>` in packages/convex.",
    );
  }
  const secret = env.BETTER_AUTH_SECRET ?? "";
  const byteLength = new TextEncoder().encode(secret).byteLength;
  if (byteLength < MIN_AUTH_SECRET_BYTES) {
    throw new Error(
      `BETTER_AUTH_SECRET must be at least ${MIN_AUTH_SECRET_BYTES} bytes (256 bits) so signed session cookies stay post-quantum safe.`,
    );
  }
  return {
    siteUrl,
    secret,
    useSecureCookies: siteUrl.startsWith("https://"),
  };
};
