import type { LocaleCode } from "@q9stack/domain";
import { useRouter } from "@tanstack/react-router";
import { createContext, useContext, type ReactNode } from "react";
import { writeLocale } from "../lib/locale.ts";
import { ar, en, type CopyCatalog } from "./catalogs.ts";

const CopyContext = createContext<CopyCatalog>(en);

export const catalogForLocale = (locale: LocaleCode): CopyCatalog => (locale === "ar" ? ar : en);

export function CopyProvider({
  copy,
  children,
}: {
  readonly copy: CopyCatalog;
  readonly children: ReactNode;
}) {
  return <CopyContext.Provider value={copy}>{children}</CopyContext.Provider>;
}

export const useCopy = (): CopyCatalog => useContext(CopyContext);

/** Saves the other locale, then reloads the route context that renders it. */
export const useLocaleToggle = (): (() => void) => {
  const router = useRouter();
  const { locale } = useCopy();
  return () => {
    writeLocale(locale === "en" ? "ar" : "en");
    void router.invalidate();
  };
};
