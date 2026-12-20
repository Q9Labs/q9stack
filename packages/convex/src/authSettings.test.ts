import { describe, expect, it } from "vite-plus/test";
import { MIN_AUTH_SECRET_BYTES, readAuthSettings } from "./authSettings.ts";

describe("readAuthSettings", () => {
  it.each([{ SITE_URL: undefined }, { SITE_URL: "" }])(
    "rejects a missing site origin ($SITE_URL) instead of assuming localhost",
    (env) => {
      const secret = "a".repeat(MIN_AUTH_SECRET_BYTES);
      expect(() => readAuthSettings({ ...env, BETTER_AUTH_SECRET: secret })).toThrow(
        "SITE_URL must be set",
      );
    },
  );

  it("rejects secrets shorter than 256 bits", () => {
    expect(() =>
      readAuthSettings({ SITE_URL: "https://app.example.com", BETTER_AUTH_SECRET: "too-short" }),
    ).toThrow(`at least ${MIN_AUTH_SECRET_BYTES} bytes`);
  });

  it("enables secure cookies for https origins and disables them for local http", () => {
    const secret = "a".repeat(MIN_AUTH_SECRET_BYTES);
    expect(
      readAuthSettings({ SITE_URL: "https://app.example.com", BETTER_AUTH_SECRET: secret })
        .useSecureCookies,
    ).toBe(true);
    expect(
      readAuthSettings({ SITE_URL: "http://localhost:3000", BETTER_AUTH_SECRET: secret })
        .useSecureCookies,
    ).toBe(false);
  });
});
