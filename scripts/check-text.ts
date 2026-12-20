import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

/** Fails CI if any tracked text/source file introduces an em dash. */

const TEXT_FILE = /\.(?:ts|tsx|js|jsx|css|md|mdx|json|yml|yaml|toml)$/;
const IGNORED = /^(?:packages\/oxlint-plugin\/src\/.*\.cases\.ts|scripts\/check-text\.ts)$/;

const listed = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
  encoding: "utf8",
});
if (listed.status !== 0) {
  throw new Error(`check-text: git ls-files failed: ${listed.stderr}`);
}

const offenders: Array<string> = [];
for (const file of listed.stdout.split("\0").filter((entry) => entry !== "")) {
  if (!TEXT_FILE.test(file) || IGNORED.test(file) || !existsSync(file)) continue;
  const content = readFileSync(file, "utf8");
  if (!content.includes("\u2014")) continue;
  content.split("\n").forEach((line, index) => {
    if (line.includes("\u2014")) offenders.push(`${file}:${index + 1}`);
  });
}

if (offenders.length > 0) {
  console.error(`check-text: em dash found in:\n${offenders.join("\n")}`);
  process.exit(1);
}
console.log("check-text: ok");
