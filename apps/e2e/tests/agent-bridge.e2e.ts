import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";
import { agentFor } from "../src/agent.ts";

describe("agent bridge", () => {
  test("returns its snapshot as a list", async ({ browser }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    expect(await browser.evaluate(() => Array.isArray(window.__q9Agent?.snapshot()))).toBe(true);
  });

  test("says what the page has when a control is missing", async ({ browser }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    const failure = await agentFor(browser)
      .press("Launch")
      .then(() => "pressed", String);
    expect(failure).toMatch(/Expected one button "Launch", found 0\. The page has: no controls\./);
  });
});
