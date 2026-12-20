import { useSyncExternalStore } from "react";

export type AppearanceTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "q9.theme";

/** Inline pre-hydration boot script that sets `data-theme` on `<html>` before first paint. */
export const appearanceBootScript = `(()=>{try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=localStorage.getItem(k);var d=s==="dark"||(s!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";}catch(_){}})();`;

export const parseStoredTheme = (raw: string | null): AppearanceTheme | null => {
  if (raw === "light" || raw === "dark") return raw;
  return null;
};

export const applyTheme = (theme: AppearanceTheme): void => {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    // Private browsing or blocked storage is non-fatal; keep the in-memory theme active.
    console.warn("Unable to persist theme preference", error);
  }
};

const subscribeToTheme = (onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};

const readTheme = (): AppearanceTheme =>
  parseStoredTheme(document.documentElement.dataset.theme ?? null) ?? "light";

const serverTheme = (): AppearanceTheme => "light";

/** The theme the boot script actually applied, kept in sync with `applyTheme`. */
export const useAppearanceTheme = (): AppearanceTheme =>
  useSyncExternalStore(subscribeToTheme, readTheme, serverTheme);
