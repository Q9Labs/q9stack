import { parseLocaleCode, type LocaleCode } from "@q9stack/domain";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import * as Option from "effect/Option";

const LOCALE_COOKIE = "q9.locale";
const ONE_YEAR_SECONDS = 31_536_000;

const browserCookie = (): string | undefined =>
  document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`))
    ?.slice(LOCALE_COOKIE.length + 1);

const readLocaleCookie = createIsomorphicFn()
  .server(() => getCookie(LOCALE_COOKIE))
  .client(browserCookie);

/** The cookie is the one home of the locale, so the server renders the language the reader chose. */
export const readLocale = (): LocaleCode =>
  Option.getOrElse(parseLocaleCode(readLocaleCookie()), () => "en" as const);

export const writeLocale = (locale: LocaleCode): void => {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
};
