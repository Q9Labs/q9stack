import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";
import { agentFor } from "../src/agent.ts";

describe("home screen through the agent bridge", () => {
  test("lists the home controls by component and label", async ({ browser }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    const agent = agentFor(browser);
    expect((await agent.find("button", "Dark theme")).actions).toContain("press");
    expect((await agent.find("button", "العربية")).actions).toContain("press");
    expect((await agent.find("button", "Check slug")).actions).toContain("press");
    expect((await agent.find("input", "Workspace slug")).actions).toContain("setValue");
  });

  test("names the controls on the page when one is missing", async ({ browser }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    const failure = await agentFor(browser)
      .press("Launch")
      .then(() => "pressed", String);
    expect(failure).toMatch(
      /Expected one button "Launch", found 0\. The page has: .*button "Check slug"/,
    );
  });

  test("switches to the dark theme", async ({ browser }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    const agent = agentFor(browser);
    await agent.press("Dark theme");
    await expect(browser.locator("html")).toHaveAttribute("data-theme", "dark");
    await agent.find("button", "Light theme");
  });

  test("rejects a malformed workspace slug, then accepts a corrected one", async ({
    browser,
    screen,
  }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    const agent = agentFor(browser);
    await agent.fill("Workspace slug", "Not A Slug");
    await agent.press("Check slug");
    await expect(screen.getByText(/not starting or ending with a hyphen/)).toBeVisible();

    await agent.fill("Workspace slug", "acme");
    await agent.press("Check slug");
    await expect(screen.getByText("This slug can be used.")).toBeVisible();
    expect((await agent.find("input", "Workspace slug")).value).toBe("acme");
  });

  test("keeps Arabic and its right-to-left layout after a reload", async ({ browser, screen }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    const agent = agentFor(browser);
    await agent.press("العربية");
    await screen.getByRole("heading", "نظرة عامة").waitFor();
    await browser.reload();
    await expect(browser.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(browser.locator("html")).toHaveAttribute("lang", "ar");
    await expect.poll(() => agent.find("button", "English")).toBeDefined();
    await agent.find("input", "الاسم المختصر لمساحة العمل");
  });
});
