import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";

describe("home screen", () => {
  test("shows the page heading", async ({ browser, screen }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    await expect(screen.getByRole("heading", "Overview")).toBeVisible();
  });

  test("switches to the dark theme", async ({ browser, screen }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    await screen.getByRole("button", "Dark theme").tap();
    await expect(browser.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("keeps Arabic and its right-to-left layout after a reload", async ({ browser, screen }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    await screen.getByRole("button", "العربية").tap();
    await screen.getByRole("heading", "نظرة عامة").waitFor();
    await browser.reload();
    await expect(browser.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(screen.getByRole("heading", "نظرة عامة")).toBeVisible();
  });

  test("marks a malformed workspace slug as invalid", async ({ browser, screen }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    await screen.getByLabel("Workspace slug").fill("Not A Slug");
    await screen.getByRole("button", "Check slug").tap();
    await expect(screen.getByText(/not starting or ending with a hyphen/)).toBeVisible();
  });

  test("accepts a well-formed workspace slug", async ({ browser, screen }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    await screen.getByLabel("Workspace slug").fill("acme");
    await screen.getByRole("button", "Check slug").tap();
    await expect(screen.getByText("This slug can be used.")).toBeVisible();
  });
});
