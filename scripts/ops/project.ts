import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import manifest from "../../package.json" with { type: "json" };

/** The root package name is the one project slug. Every deployed resource name derives from it. */

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export const parseProjectSlug = (name: string): string => {
  if (SLUG_PATTERN.test(name)) return name;
  throw new Error(
    `project: root package.json name '${name}' must match ${SLUG_PATTERN.source} because it names deployed resources`,
  );
};

export const projectSlug = parseProjectSlug(manifest.name);

export const workerNameFor = (stage: string): string =>
  `${projectSlug}-web-${stage.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;

const main = (): void => {
  const stage = process.argv[2];
  if (stage === undefined || stage === "") {
    console.error("project: usage: bun scripts/ops/project.ts <stage>");
    process.exitCode = 1;
    return;
  }
  const line = `worker_name=${workerNameFor(stage)}`;
  console.log(line);
  const outputPath = process.env.GITHUB_OUTPUT;
  if (outputPath !== undefined && outputPath !== "") appendFileSync(outputPath, `${line}\n`);
};

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href) main();
