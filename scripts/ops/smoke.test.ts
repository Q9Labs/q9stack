import { describe, expect, it } from "vite-plus/test";
import { buildSmokeTargets, evaluateSmokeResponse, type SmokeTarget } from "./smoke.ts";

const target = (name: string): SmokeTarget => {
  const match = buildSmokeTargets("https://acme-web-nightly.example.workers.dev").find(
    (candidate) => candidate.name === name,
  );
  if (match === undefined) throw new Error(`test fixture missing smoke target '${name}'`);
  return match;
};

const passingBody = '<html lang="en"><body>Acme</body></html>';

describe("buildSmokeTargets", () => {
  it("normalizes any deployment URL to its https root and health targets", () => {
    const targets = buildSmokeTargets("https://example.workers.dev/some/path?x=1#frag");
    expect(targets).toEqual([
      {
        name: "root-html",
        url: "https://example.workers.dev/",
        contentType: "text/html",
        requiredBodyMarkers: ["<html", "</html>"],
      },
      {
        name: "health",
        url: "https://example.workers.dev/api/health",
        contentType: "application/json",
        requiredBodyMarkers: ['"ok":true'],
      },
    ]);
  });

  it("rejects insecure deployment URLs", () => {
    expect(() => buildSmokeTargets("http://example.workers.dev")).toThrow("only https");
  });
});

describe("evaluateSmokeResponse", () => {
  it("accepts a 200 html response whatever the product is called", () => {
    const evaluation = evaluateSmokeResponse({
      target: target("root-html"),
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
      body: passingBody,
    });
    expect(evaluation).toEqual({ ok: true, failures: [] });
  });

  it("reports transport, status, content-type, disclosure, and app marker failures", () => {
    const insecure: SmokeTarget = { ...target("root-html"), url: "http://example.workers.dev/" };
    const evaluation = evaluateSmokeResponse({
      target: insecure,
      status: 503,
      headers: { "content-type": "application/json", "x-powered-by": "framework/1.0" },
      body: "{}",
    });
    expect(evaluation.ok).toBe(false);
    expect(evaluation.failures).toEqual([
      "target is not https",
      "status 503, expected 200",
      "content-type is not text/html",
      "x-powered-by implementation detail is exposed",
      "body missing '<html'",
      "body missing '</html>'",
    ]);
  });

  it("accepts a healthy JSON report and rejects an unhealthy one", () => {
    const respond = (body: string) =>
      evaluateSmokeResponse({
        target: target("health"),
        status: 200,
        headers: { "content-type": "application/json" },
        body,
      });
    expect(respond('{"ok":true,"service":"acme","release":"dev"}').ok).toBe(true);
    expect(respond('{"ok":false}').failures).toEqual(["body missing '\"ok\":true'"]);
  });

  it("rejects a healthy deployment that still serves another release", () => {
    const health = buildSmokeTargets("https://example.workers.dev", "nightly-2").find(
      (candidate) => candidate.name === "health",
    );
    if (health === undefined) throw new Error("test fixture missing the health target");
    const respond = (release: string) =>
      evaluateSmokeResponse({
        target: health,
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ok: true, service: "acme", release }),
      });
    expect(respond("nightly-2").ok).toBe(true);
    expect(respond("nightly-1").failures).toEqual(['body missing \'"release":"nightly-2"\'']);
  });

  it("reads headers case-insensitively", () => {
    const evaluation = evaluateSmokeResponse({
      target: target("root-html"),
      status: 200,
      headers: { "Content-Type": "TEXT/HTML" },
      body: passingBody,
    });
    expect(evaluation.ok).toBe(true);
  });
});
