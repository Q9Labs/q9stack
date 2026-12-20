import { describe, expect, it } from "vite-plus/test";
import { managedZoneId, usesRemoteState, webBindings } from "./deploy-env.ts";

describe("usesRemoteState", () => {
  it("keeps state in Cloudflare for CI and on request, and on disk otherwise", () => {
    expect(usesRemoteState({ CI: "true" })).toBe(true);
    expect(usesRemoteState({ ALCHEMY_STATE_STORE: "cloudflare" })).toBe(true);
    expect(usesRemoteState({})).toBe(false);
  });
});

describe("managedZoneId", () => {
  it("leaves the zone alone when only the zone id is set", () => {
    expect(managedZoneId({ CLOUDFLARE_ZONE_ID: "zone-1" })).toBe(null);
  });

  it("returns the zone after an explicit opt-in", () => {
    expect(managedZoneId({ MANAGE_CLOUDFLARE_ZONE: "true", CLOUDFLARE_ZONE_ID: "zone-1" })).toBe(
      "zone-1",
    );
  });

  it("rejects an opt-in without a zone id", () => {
    expect(() => managedZoneId({ MANAGE_CLOUDFLARE_ZONE: "true" })).toThrow("CLOUDFLARE_ZONE_ID");
  });
});

describe("webBindings", () => {
  it("binds the release and only the backend URLs that are set", () => {
    expect(
      webBindings({ CONVEX_URL: "https://a.convex.cloud", CONVEX_SITE_URL: "" }, "nightly-1"),
    ).toEqual({ RELEASE_TAG: "nightly-1", CONVEX_URL: "https://a.convex.cloud" });
  });
});
