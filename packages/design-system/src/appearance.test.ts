import { describe, expect, it } from "vite-plus/test";
import { appearanceBootScript, parseStoredTheme, THEME_STORAGE_KEY } from "./appearance.ts";

describe("appearance helpers", () => {
  it("parses only valid light or dark stored themes", () => {
    expect(parseStoredTheme("light")).toBe("light");
    expect(parseStoredTheme("dark")).toBe("dark");
    expect(parseStoredTheme("system")).toBeNull();
    expect(parseStoredTheme(null)).toBeNull();
  });

  it("embeds the storage key in the pre-hydration boot script", () => {
    expect(appearanceBootScript).toContain(THEME_STORAGE_KEY);
  });
});
