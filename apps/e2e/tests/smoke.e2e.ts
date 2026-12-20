import { type Browser, describe, test } from "@e2e-dev/web";
import { expect } from "e2e";

declare global {
  interface Window {
    __pageErrors?: Array<string>;
  }
}

const recordPageErrors = (browser: Browser) =>
  browser.addInitScript(() => {
    const errors: Array<string> = [];
    window.__pageErrors = errors;
    const logError = console.error;
    console.error = (...args: Array<unknown>) => {
      errors.push(args.map(String).join(" "));
      logError(...args);
    };
    window.addEventListener("error", (event) => errors.push(event.message));
    window.addEventListener("unhandledrejection", (event) => errors.push(String(event.reason)));
  });

describe("prompt page", () => {
  test("shows the prompt without console errors", async ({ browser, screen }) => {
    await recordPageErrors(browser);
    await browser.goto("/", { waitUntil: "networkidle" });
    await expect(screen.getByRole("heading", "This page is blank on purpose")).toBeVisible();
    await expect(screen.getByText(/Design that interface from scratch/)).toBeVisible();
    await expect(screen.getByText(/docs\/philosophy\.md/)).toBeVisible();
    expect(await browser.evaluate(() => window.__pageErrors ?? null)).toEqual([]);
  });

  test("has no starter chrome", async ({ browser }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    const chrome = await browser.evaluate(
      () =>
        document.querySelectorAll("aside, nav, header, form, button, input, main [class]").length,
    );
    expect(chrome).toBe(0);
  });

  test("reads right to left for a reader who chose Arabic", async ({ browser, screen }) => {
    await browser.goto("/", { waitUntil: "networkidle" });
    await browser.evaluate(() => {
      document.cookie = "q9.locale=ar; Path=/; SameSite=Lax";
      return null;
    });
    await browser.reload();
    await expect(screen.getByRole("heading", "هذه الصفحة فارغة عن قصد")).toBeVisible();
    await expect(browser.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(browser.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("links a missing page back to the prompt", async ({ browser, screen }) => {
    await browser.goto("/missing", { waitUntil: "networkidle" });
    await expect(screen.getByRole("heading", "Page not found")).toBeVisible();
    await screen.getByRole("link", "Go to the home page").tap();
    await expect(screen.getByRole("heading", "This page is blank on purpose")).toBeVisible();
  });
});

describe("health endpoint", () => {
  test("answers 200", async ({ browser }) => {
    await browser.goto("/");
    expect(await browser.evaluate(async () => (await fetch("/api/health")).status)).toBe(200);
  });
});
