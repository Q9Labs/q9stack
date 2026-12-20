import { describe, expect, it } from "vite-plus/test";
import { createObserver, type LogRecord } from "./index.ts";

const startObserver = () => {
  const records: Array<LogRecord> = [];
  const observer = createObserver({
    service: "acme",
    release: "nightly-1",
    requestId: "request-1",
    sink: (record) => records.push(record),
  });
  return { observer, records };
};

const loggedContext = (context: Readonly<Record<string, unknown>>) => {
  const { observer, records } = startObserver();
  observer.log("info", "probe", context);
  return records[0]?.context;
};

const reported = (error: unknown) => {
  const { observer, records } = startObserver();
  observer.reportError("probe.failed", error);
  return records[0]?.error;
};

describe("createObserver", () => {
  it("emits one JSON-ready record per event to the injected sink", () => {
    const { observer, records } = startObserver();
    observer.log("info", "workspace.created", { slug: "acme" });
    expect(JSON.parse(JSON.stringify(records))).toEqual([
      {
        ts: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/),
        level: "info",
        event: "workspace.created",
        service: "acme",
        release: "nightly-1",
        requestId: "request-1",
        context: { slug: "acme" },
      },
    ]);
  });

  it("leaves absent fields out of the JSON line", () => {
    const records: Array<LogRecord> = [];
    createObserver({ service: "acme", sink: (record) => records.push(record) }).log("debug", "up");
    expect(Object.keys(JSON.parse(JSON.stringify(records[0])))).toEqual([
      "ts",
      "level",
      "event",
      "service",
    ]);
  });
});

describe("context redaction", () => {
  it.each([
    "authorization",
    "Cookie",
    "set-cookie",
    "accessToken",
    "client_secret",
    "password",
    "apiKey",
    "x-api-key",
  ])("masks %s at any depth", (key) => {
    expect(loggedContext({ [key]: "hunter2", nested: [{ [key]: { raw: "hunter2" } }] })).toEqual({
      [key]: "[redacted]",
      nested: [{ [key]: "[redacted]" }],
    });
  });

  it("keeps ordinary values and makes every value JSON-safe", () => {
    const cyclic: Record<string, unknown> = { status: 503, size: 5n, at: new Date(0) };
    cyclic.self = cyclic;
    const context = loggedContext(cyclic);
    expect(context).toMatchObject({ status: 503, size: "5", at: "1970-01-01T00:00:00.000Z" });
    expect(JSON.stringify(context)).toContain("[nested]");
  });
});

describe("error serialization", () => {
  it("keeps the name, message, stack, code, and nested causes", () => {
    const cause = Object.assign(new TypeError("socket closed"), { code: "ECONNRESET" });
    expect(reported(new Error("fetch failed", { cause }))).toMatchObject({
      name: "Error",
      message: "fetch failed",
      stack: expect.stringContaining("observability.test.ts"),
      cause: { name: "TypeError", message: "socket closed", code: "ECONNRESET" },
    });
  });

  it("takes only the code from a ConvexError payload", () => {
    const error = Object.assign(new Error("taken"), { data: { code: "slug_taken", body: "raw" } });
    expect(reported(error)).toMatchObject({ code: "slug_taken" });
    expect(JSON.stringify(reported(error))).not.toContain("raw");
  });

  it.each([
    { thrown: "boom", message: "boom" },
    { thrown: undefined, message: "" },
    { thrown: { reason: "quota", token: "hunter2" }, message: '{"reason":"quota",' },
  ])("describes the non-Error throw $thrown", ({ thrown, message }) => {
    const error = reported(thrown);
    expect(error).toMatchObject({ name: "NonError", message: expect.stringContaining(message) });
    expect(JSON.stringify(error)).not.toContain("hunter2");
  });

  it.each([
    "Authorization: Bearer hunter2hunter2",
    "GET https://acme.test/callback?access_token=hunter2&state=1",
    'Invalid body {"password":"hunter2 and more hunter2"}',
    'Invalid body {"password":"hunter2 cut off',
    "Cookie: theme=dark; session=hunter2",
  ])("masks the secret in the message and stack of %j", (message) => {
    const serialized = JSON.stringify(reported(new Error(message)));
    expect(serialized).toContain("[redacted]");
    expect(serialized).not.toContain("hunter2");
  });

  it("truncates huge messages and stops at a cyclic cause", () => {
    const error = new Error("x".repeat(100_000));
    error.cause = error;
    expect(JSON.stringify(reported(error)).length).toBeLessThan(40_000);
  });
});
