type DeployEnv = Readonly<Record<string, string | undefined>>;

const BACKEND_URL_KEYS = ["CONVEX_URL", "CONVEX_SITE_URL", "VITE_CONVEX_URL"] as const;

/**
 * CI runners lose their disk after every run, so their state must live in Cloudflare.
 * Set ALCHEMY_STATE_STORE=cloudflare to share that state from a laptop.
 */
export const usesRemoteState = (env: DeployEnv): boolean =>
  env.CI === "true" || env.ALCHEMY_STATE_STORE === "cloudflare";

/** Zone settings apply to every app on the zone, so one app owns them by explicit opt-in. */
export const managedZoneId = (env: DeployEnv): string | null => {
  if (env.MANAGE_CLOUDFLARE_ZONE !== "true") return null;
  const zoneId = env.CLOUDFLARE_ZONE_ID ?? "";
  if (zoneId === "") {
    throw new Error("MANAGE_CLOUDFLARE_ZONE is true but CLOUDFLARE_ZONE_ID is not set.");
  }
  return zoneId;
};

/** Unset URLs stay unbound, so the Worker reports an unconfigured backend instead of calling "". */
export const webBindings = (
  env: DeployEnv,
  releaseTag: string,
): Readonly<Record<string, string>> => ({
  RELEASE_TAG: releaseTag,
  ...Object.fromEntries(
    BACKEND_URL_KEYS.flatMap((key) => {
      const url = env[key] ?? "";
      return url === "" ? [] : [[key, url]];
    }),
  ),
});
