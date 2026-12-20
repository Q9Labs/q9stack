import { createObserver, type LogRecord } from "@q9stack/domain";
import { notFound } from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";
import { observeRequest, resolveRequestId } from "./observability.ts";

const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;

const startObserver = () => {
  const records: Array<LogRecord> = [];
  const sink = (record: LogRecord) => void records.push(record);
  return { observer: createObserver({ service: "acme", requestId: "request-1", sink }), records };
};

describe("resolveRequestId", () => {
  it("keeps a safe incoming id", () => {
    expect(resolveRequestId("edge-8f2c.41_a")).toBe("edge-8f2c.41_a");
  });

  it.each([null, "", "short", 'forged","level":"info', "a".repeat(129)])(
    "replaces %j with a fresh id",
    (incoming) => {
      expect(resolveRequestId(incoming)).toMatch(UUID);
    },
  );
});

describe("observeRequest", () => {
  const request = new Request("https://acme.test/api/report?token=hunter2", { method: "POST" });

  it("stays quiet and passes the outcome through when the request succeeds", async () => {
    const { observer, records } = startObserver();
    const outcome = { response: new Response("ok") };
    expect(await observeRequest(request, observer, () => outcome)).toBe(outcome);
    expect(records).toEqual([]);
  });

  it("logs a 5xx answer without the query string", async () => {
    const { observer, records } = startObserver();
    await observeRequest(request, observer, () => ({
      response: new Response("", { status: 503 }),
    }));
    expect(records).toMatchObject([
      {
        level: "error",
        event: "request.failed",
        requestId: "request-1",
        context: {
          method: "POST",
          path: "/api/report",
          status: 503,
          durationMs: expect.any(Number),
        },
      },
    ]);
  });

  it("reports a thrown error once and rethrows it", async () => {
    const { observer, records } = startObserver();
    const failure = new Error("backend unreachable");
    await expect(observeRequest(request, observer, () => Promise.reject(failure))).rejects.toBe(
      failure,
    );
    expect(records).toMatchObject([
      { event: "request.failed", context: { status: 500 }, error: { message: failure.message } },
    ]);
  });

  it("does not report redirects, not-founds, or requests the client abandoned", async () => {
    const { observer, records } = startObserver();
    const abandoned = new Request(request.url, { signal: AbortSignal.abort() });
    const attempts = [
      { target: request, thrown: Response.redirect("https://acme.test/") },
      { target: request, thrown: notFound() },
      { target: abandoned, thrown: new Error("aborted") },
    ];
    for (const { target, thrown } of attempts) {
      await expect(observeRequest(target, observer, () => Promise.reject(thrown))).rejects.toBe(
        thrown,
      );
    }
    expect(records).toEqual([]);
  });

  it("masks the password reset token that Better Auth puts in the path", async () => {
    const { observer, records } = startObserver();
    const reset = new Request("https://acme.test/api/auth/reset-password/hunter2?callbackURL=/");
    await observeRequest(reset, observer, () => ({ response: new Response("", { status: 502 }) }));
    expect(records).toMatchObject([
      { context: { path: "/api/auth/reset-password/[redacted]", status: 502 } },
    ]);
  });
});
