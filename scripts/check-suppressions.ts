import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

/**
 * Ratchets lint suppressions to zero (or strictly below baseline), and requires
 * an explicit justification after `--` on every suppression.
 */

interface Baseline {
  readonly count: number;
}

const SUPPRESSION =
  /\b(?:oxlint|eslint)-disable(?:-next-line|-line)?\b|@ts-(?:ignore|expect-error|nocheck)\b/;
const SOURCE = /\.(?:ts|tsx|js|jsx)$/;
const FIXTURES =
  /^(?:packages\/oxlint-plugin\/src\/.*\.cases\.ts|scripts\/check-suppressions\.ts)$|(?:^|\/)_generated\/|routeTree\.gen\.ts$/;

const reasonOf = (text: string): string =>
  text
    .split("--")
    .slice(1)
    .join("--")
    .replace(/\*\/\s*\}?\s*$/, "")
    .trim();

const main = (): void => {
  const listed = spawnSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    {
      encoding: "utf8",
    },
  );
  if (listed.status !== 0) {
    throw new Error(`check-suppressions: git ls-files failed: ${listed.stderr}`);
  }

  const found: Array<{ readonly file: string; readonly line: number; readonly text: string }> = [];
  for (const file of listed.stdout.split("\0").filter((line) => line !== "")) {
    if (!SOURCE.test(file) || FIXTURES.test(file) || !existsSync(file)) continue;
    const content = readFileSync(file, "utf8");
    if (!SUPPRESSION.test(content)) continue;
    content.split("\n").forEach((text, index) => {
      if (SUPPRESSION.test(text)) found.push({ file, line: index + 1, text });
    });
  }

  const reasonless = found.filter(({ text }) => reasonOf(text) === "");
  const baseline: Baseline = JSON.parse(
    readFileSync("scripts/check-suppressions-baseline.json", "utf8"),
  );

  const failures: Array<string> = [];
  if (reasonless.length > 0) {
    failures.push(
      `check-suppressions: every suppression needs a reason after --:\n${reasonless
        .map(({ file, line }) => `${file}:${line}`)
        .join("\n")}`,
    );
  }
  if (found.length > baseline.count) {
    failures.push(
      `check-suppressions: ${found.length} suppressions, over the baseline of ${baseline.count}`,
    );
  }
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.log(`check-suppressions: ${found.length} suppressions, baseline ${baseline.count}`);
};

main();
