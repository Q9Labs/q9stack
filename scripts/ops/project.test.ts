import { describe, expect, it } from "vite-plus/test";
import manifest from "../../package.json" with { type: "json" };
import { parseProjectSlug, workerNameFor } from "./project.ts";

describe("parseProjectSlug", () => {
  it.each(["q9stack", "acme-portal", "9lives"])("accepts %s", (name) => {
    expect(parseProjectSlug(name)).toBe(name);
  });

  it.each(["", "Acme", "-acme", "@acme/portal", "acme portal"])("rejects '%s'", (name) => {
    expect(() => parseProjectSlug(name)).toThrow("must match");
  });
});

describe("workerNameFor", () => {
  it("derives the Worker name from the root package name and the stage", () => {
    expect(workerNameFor("production")).toBe(`${manifest.name}-web-production`);
    expect(workerNameFor("Dev_Hasan")).toBe(`${manifest.name}-web-dev-hasan`);
  });
});
