import { appearanceBootScript, DesignSystemProvider } from "@q9stack/design-system";
import {
  createRootRoute,
  type ErrorComponentProps,
  HeadContent,
  lazyRouteComponent,
  Link,
  Outlet,
  Scripts,
  useRouter,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { catalogForLocale, CopyProvider, useCopy } from "../copy/copy.tsx";
import { isBackendConfigured } from "../lib/backendConfig.ts";
import { readLocale } from "../lib/locale.ts";
import { reportRouteError } from "../lib/observability.ts";
import styles from "../styles.css?url";

export const Route = createRootRoute({
  beforeLoad: () => ({ locale: readLocale() }),
  head: ({ match }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: catalogForLocale(match.context.locale).appTitle },
    ],
    links: [{ rel: "stylesheet", href: styles }],
  }),
  component: isBackendConfigured
    ? lazyRouteComponent(() => import("../lib/backend.tsx"), "BackendLayout")
    : Outlet,
  errorComponent: RootError,
  notFoundComponent: RootNotFound,
  shellComponent: RootDocument,
});

export function RootError({ error }: ErrorComponentProps) {
  // The server renders this once. In the browser, the router's defaultOnCatch reports instead.
  if (import.meta.env.SSR) reportRouteError(error);
  const copy = useCopy();
  const router = useRouter();
  return (
    <main>
      <h1>{copy.errorTitle}</h1>
      <p>{copy.errorDescription}</p>
      <button type="button" onClick={() => void router.invalidate()}>
        {copy.retryAction}
      </button>
    </main>
  );
}

function RootNotFound() {
  const copy = useCopy();
  return (
    <main>
      <h1>{copy.notFoundTitle}</h1>
      <p>{copy.notFoundDescription}</p>
      <Link to="/">{copy.notFoundAction}</Link>
    </main>
  );
}

function RootDocument({ children }: { readonly children: ReactNode }): ReactNode {
  const { locale } = Route.useRouteContext();
  const copy = catalogForLocale(locale);

  return (
    <html lang={copy.locale} dir={copy.direction} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceBootScript }} />
        <HeadContent />
      </head>
      <body>
        <DesignSystemProvider direction={copy.direction} toastCloseLabel={copy.dismiss}>
          <CopyProvider copy={copy}>{children}</CopyProvider>
        </DesignSystemProvider>
        <Scripts />
      </body>
    </html>
  );
}
