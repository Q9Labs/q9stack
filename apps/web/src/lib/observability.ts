import { createObserver, type LogSink, type Observer } from "@q9stack/domain";
import { isNotFound } from "@tanstack/react-router";
import { name as projectSlug } from "../../../../package.json";

/** The one place the web app's logs and errors leave it. Forward records to a vendor here. */
const sink: LogSink = (record) =>
  console[record.level === "error" ? "error" : "log"](JSON.stringify(record));

export const createWebObserver = (requestId?: string): Observer =>
  createObserver({
    service: projectSlug,
    // Browsers have no `process`, so only server records name their release.
    release: globalThis.process?.env.RELEASE_TAG,
    requestId,
    sink,
  });

export const reportRouteError = (error: unknown): void =>
  createWebObserver().reportError("route.failed", error);

const SAFE_REQUEST_ID = /^[\w.-]{8,128}$/;

/** Keeps a caller's id so traces join up, unless it could forge or bloat a log line. */
export const resolveRequestId = (incoming: string | null): string =>
  incoming !== null && SAFE_REQUEST_ID.test(incoming) ? incoming : crypto.randomUUID();

/** Better Auth puts the reset token in the path, so the path alone can hold a secret. */
const safePath = (url: string): string =>
  new URL(url).pathname.replace(/(\/reset-password\/)[^/]+/, "$1[redacted]");

/** Thrown responses, redirects, and not-founds are answers, and a closed tab is no failure. */
const isExpected = (error: unknown, request: Request): boolean =>
  error instanceof Response || isNotFound(error) || request.signal.aborted;

/** Reports a request that throws or answers 5xx, then passes the outcome on untouched. */
export const observeRequest = async <Outcome extends { readonly response: Response }>(
  request: Request,
  observer: Observer,
  run: () => Outcome | Promise<Outcome>,
): Promise<Outcome> => {
  const startedAt = Date.now();
  const describe = (status: number) => ({
    method: request.method,
    path: safePath(request.url),
    status,
    durationMs: Date.now() - startedAt,
  });
  try {
    const outcome = await run();
    const { status } = outcome.response;
    if (status >= 500) observer.log("error", "request.failed", describe(status));
    return outcome;
  } catch (error) {
    if (!isExpected(error, request)) observer.reportError("request.failed", error, describe(500));
    throw error;
  }
};
