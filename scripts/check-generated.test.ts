import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { findGeneratedDrift } from "./check-generated.ts";

const fixture = { source: "" };

const writeSource = (file: string, content = ""): void => {
  const target = join(fixture.source, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
};

beforeEach(() => {
  fixture.source = mkdtempSync(join(tmpdir(), "check-generated-"));
});

afterEach(() => {
  rmSync(fixture.source, { recursive: true, force: true });
});

describe("findGeneratedDrift", () => {
  it("matches nested modules and skips tests, config, and generated files", () => {
    for (const file of [
      "http.ts",
      "http.test.ts",
      "schema.ts",
      "auth.config.ts",
      "convex.config.ts",
      "billing/invoices.ts",
      "billing/invoices.test.ts",
      "_generated/server.d.ts",
    ]) {
      writeSource(file);
    }
    writeSource(
      "_generated/api.d.ts",
      [
        'import type * as billing_invoices from "../billing/invoices.js";',
        'import type * as http from "../http.js";',
      ].join("\n"),
    );
    expect(findGeneratedDrift(fixture.source)).toEqual({ moduleCount: 2, missing: [], stale: [] });
  });

  it("reports nested modules that are unlisted or gone", () => {
    writeSource("billing/invoices.ts");
    writeSource(
      "_generated/api.d.ts",
      'import type * as billing_refunds from "../billing/refunds.js";',
    );
    expect(findGeneratedDrift(fixture.source)).toEqual({
      moduleCount: 1,
      missing: ["billing/invoices"],
      stale: ["billing/refunds"],
    });
  });
});
