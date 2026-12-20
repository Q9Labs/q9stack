import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** Fails when Convex's generated API list is out of sync with modules in packages/convex/src. */

const SOURCE = "packages/convex/src";
const GENERATED = "_generated/api.d.ts";
const EXCLUDED = new Set(["auth.config", "convex.config", "schema"]);
const FIX_COMMAND = "bun --cwd packages/convex run codegen";

export interface GeneratedDrift {
  readonly moduleCount: number;
  readonly missing: ReadonlyArray<string>;
  readonly stale: ReadonlyArray<string>;
}

const modulesOnDisk = (source: string): ReadonlyArray<string> =>
  readdirSync(source, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
    .filter((file) => !file.startsWith("_generated/"))
    .map((file) => file.slice(0, -".ts".length))
    .filter((name) => !EXCLUDED.has(name));

const modulesListed = (generated: string): ReadonlySet<string> =>
  new Set(
    [...generated.matchAll(/^import type \* as \w+ from "\.\.\/(.+)\.js";$/gmu)]
      .map((match) => match[1])
      .filter((name): name is string => name !== undefined),
  );

export const findGeneratedDrift = (source: string): GeneratedDrift => {
  const onDisk = modulesOnDisk(source);
  const listed = modulesListed(readFileSync(join(source, GENERATED), "utf8"));
  return {
    moduleCount: onDisk.length,
    missing: onDisk.filter((name) => !listed.has(name)),
    stale: [...listed].filter((name) => !onDisk.includes(name)),
  };
};

const main = (): void => {
  const { moduleCount, missing, stale } = findGeneratedDrift(SOURCE);
  if (missing.length === 0 && stale.length === 0) {
    console.log(`check-generated: ${moduleCount} Convex modules listed`);
    return;
  }
  const details = [
    ...missing.map((name) => `  not listed: ${name}`),
    ...stale.map((name) => `  no longer exists: ${name}`),
  ];
  console.error(
    `check-generated: ${SOURCE}/${GENERATED} is out of sync with ${SOURCE}:\n${details.join("\n")}\nFix: ${FIX_COMMAND}\nCodegen needs a deployment. On a fresh clone, run bun run dev:convex once first.`,
  );
  process.exitCode = 1;
};

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href) main();
