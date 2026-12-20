import * as Option from "effect/Option";
import { describe, expect, it } from "vite-plus/test";
import { directionForLocale, parseWorkspaceName, parseWorkspaceSlug } from "./index.ts";

describe("domain primitives", () => {
  it("accepts valid lowercase workspace slugs and rejects malformed ones", () => {
    expect(Option.isSome(parseWorkspaceSlug("q9-labs"))).toBe(true);
    expect(Option.isNone(parseWorkspaceSlug("Q9_Labs"))).toBe(true);
    expect(Option.isNone(parseWorkspaceSlug("-leading"))).toBe(true);
    expect(Option.isNone(parseWorkspaceSlug("a"))).toBe(true);
  });

  it("trims workspace names and accepts 1 to 80 characters", () => {
    expect(Option.getOrNull(parseWorkspaceName("  Acme  "))).toBe("Acme");
    expect(Option.isSome(parseWorkspaceName("a".repeat(80)))).toBe(true);
    expect(Option.isNone(parseWorkspaceName("a".repeat(81)))).toBe(true);
    expect(Option.isNone(parseWorkspaceName("   "))).toBe(true);
  });

  it("maps locales to their canonical writing direction", () => {
    expect(directionForLocale("en")).toBe("ltr");
    expect(directionForLocale("ar")).toBe("rtl");
  });
});
