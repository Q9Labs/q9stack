import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";

const PLUGIN_ENTRY = path.resolve(import.meta.dirname, "index.ts");
const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");

interface Fixture {
  readonly id: string;
  readonly filename: string;
  readonly rule: string;
  readonly code: string;
}

const FIXTURES: ReadonlyArray<Fixture> = [
  {
    id: "swallowed-bad",
    filename: "swallowed-bad.ts",
    rule: "q9/no-swallowed-catch",
    code: "export const run = () => { try { return 1; } catch { return null; } };",
  },
  {
    id: "swallowed-good",
    filename: "swallowed-good.ts",
    rule: "q9/no-swallowed-catch",
    code: "export const run = () => { try { return 1; } catch (error) { throw error; } };",
  },
  {
    id: "tautology-bad",
    filename: "tautology.test.ts",
    rule: "q9/no-tautological-expect",
    code: "declare const expect: (v: unknown) => { toBe: (x: unknown) => void }; expect(true).toBe(true);",
  },
  {
    id: "mocks-bad",
    filename: "mocks.test.ts",
    rule: "q9/no-excessive-mocks",
    code: 'declare const vi: { mock: (s: string) => void }; vi.mock("a"); vi.mock("b"); vi.mock("c"); vi.mock("d");',
  },
  {
    id: "sleep-bad",
    filename: "sleep.test.ts",
    rule: "q9/no-sleep-in-tests",
    code: "export const wait = () => setTimeout(() => {}, 100);",
  },
  {
    id: "mock-only-bad",
    filename: "mock-only.test.ts",
    rule: "q9/no-mock-only-assertions",
    code: 'declare const it: (n: string, fn: () => void) => void; declare const expect: (v: unknown) => { toHaveBeenCalled: () => void }; declare const spy: unknown; it("bad", () => { expect(spy).toHaveBeenCalled(); });',
  },
  {
    id: "dir-bad",
    filename: "dir-bad.tsx",
    rule: "q9/no-physical-direction-classes",
    code: 'export const Box = () => <div className="ml-4 text-left" />;',
  },
  {
    id: "dir-good",
    filename: "dir-good.tsx",
    rule: "q9/no-physical-direction-classes",
    code: 'export const Box = () => <div className="ms-4 text-start" />;',
  },
  {
    id: "returns-bad",
    filename: "returns-bad.ts",
    rule: "q9/max-returns",
    code: "export const pick = (n: number) => { if (n === 1) return 1; if (n === 2) return 2; if (n === 3) return 3; if (n === 4) return 4; if (n === 5) return 5; return 6; };",
  },
  {
    id: "auth-bad",
    filename: "auth-bad.ts",
    rule: "q9/require-auth-check-in-public-fn",
    code: 'declare const query: (def: unknown) => unknown; export const list = query({ handler: async (ctx: { db: { query: (t: string) => unknown } }) => ctx.db.query("items") });',
  },
  {
    id: "auth-good",
    filename: "auth-good.ts",
    rule: "q9/require-auth-check-in-public-fn",
    code: 'declare const query: (def: unknown) => unknown; declare const requireIdentity: (ctx: unknown) => Promise<void>; export const list = query({ handler: async (ctx: { db: { query: (t: string) => unknown } }) => { await requireIdentity(ctx); return ctx.db.query("items"); } });',
  },
];

interface LintDiagnostic {
  readonly code?: unknown;
  readonly filename?: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const extractDiagnostics = (stdout: string): ReadonlyArray<LintDiagnostic> => {
  const start = stdout.indexOf("{");
  if (start < 0) return [];
  const parsed: unknown = JSON.parse(stdout.slice(start));
  if (!isRecord(parsed) || !Array.isArray(parsed.diagnostics)) return [];
  return parsed.diagnostics.filter(isRecord);
};

const runFixtureBatch = (
  fixtures: ReadonlyArray<Fixture>,
): ReadonlyMap<string, ReadonlyArray<string>> => {
  const dir = mkdtempSync(path.join(tmpdir(), "q9-oxlint-batch-"));
  try {
    const configPath = path.join(dir, ".oxlintrc.json");
    const targetPaths: Array<string> = [];
    const overrides = fixtures.map((fixture) => {
      const targetPath = path.join(dir, fixture.filename);
      writeFileSync(targetPath, fixture.code);
      targetPaths.push(targetPath);
      return { files: [fixture.filename], rules: { [fixture.rule]: "error" } };
    });
    writeFileSync(
      configPath,
      JSON.stringify({
        jsPlugins: [PLUGIN_ENTRY],
        categories: { correctness: "off" },
        rules: {},
        overrides,
      }),
    );
    const result = spawnSync(
      path.join(REPO_ROOT, "node_modules/.bin/vp"),
      ["lint", "-c", configPath, "-f", "json", ...targetPaths],
      { cwd: REPO_ROOT, encoding: "utf8" },
    );
    const byFile = new Map<string, Array<string>>();
    for (const fixture of fixtures) byFile.set(fixture.filename, []);
    for (const diag of extractDiagnostics(result.stdout)) {
      if (typeof diag.filename !== "string" || typeof diag.code !== "string") continue;
      const base = path.basename(diag.filename);
      byFile.get(base)?.push(diag.code);
    }
    return byFile;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

describe("q9 oxlint plugin", () => {
  const results = runFixtureBatch(FIXTURES);
  const codesFor = (filename: string): ReadonlyArray<string> => results.get(filename) ?? [];

  it("catches swallowed catches and allows rethrowing", () => {
    expect(codesFor("swallowed-bad.ts").some((code) => code.includes("no-swallowed-catch"))).toBe(
      true,
    );
    expect(codesFor("swallowed-good.ts")).toEqual([]);
  });

  it("bans tautologies, excessive mocks, test sleeps, and mock-only tests", () => {
    expect(
      codesFor("tautology.test.ts").some((code) => code.includes("no-tautological-expect")),
    ).toBe(true);
    expect(codesFor("mocks.test.ts").some((code) => code.includes("no-excessive-mocks"))).toBe(
      true,
    );
    expect(codesFor("sleep.test.ts").some((code) => code.includes("no-sleep-in-tests"))).toBe(true);
    expect(
      codesFor("mock-only.test.ts").some((code) => code.includes("no-mock-only-assertions")),
    ).toBe(true);
  });

  it("enforces physical direction ban and return exit cap", () => {
    expect(
      codesFor("dir-bad.tsx").some((code) => code.includes("no-physical-direction-classes")),
    ).toBe(true);
    expect(codesFor("dir-good.tsx")).toEqual([]);
    expect(codesFor("returns-bad.ts").some((code) => code.includes("max-returns"))).toBe(true);
  });

  it("requires an auth guard before Convex data access", () => {
    expect(
      codesFor("auth-bad.ts").some((code) => code.includes("require-auth-check-in-public-fn")),
    ).toBe(true);
    expect(codesFor("auth-good.ts")).toEqual([]);
  });
});
