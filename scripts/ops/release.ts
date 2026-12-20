import { appendFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export type ReleaseChannel = "nightly" | "prod";
export interface ReleaseTagParts {
  readonly channel: ReleaseChannel;
  readonly date: string;
  readonly shortSha: string;
}

export interface NightlyCutDecision {
  readonly shouldCut: boolean;
  readonly reason: string;
}

export interface ReleaseManifest {
  readonly schemaVersion: 1;
  readonly channel: ReleaseChannel;
  readonly tag: string;
  readonly sha: string;
  readonly createdAt: string;
  readonly sourceTag: string | null;
  readonly stageUrl: string | null;
  readonly workerName: string | null;
  readonly workerVersionId: string | null;
  readonly previousWorkerVersionId: string | null;
  readonly convexDeployed: boolean;
}

export type ReleaseManifestFields = Omit<ReleaseManifest, "schemaVersion" | "createdAt">;
const TAG_PATTERN = /^(nightly|prod)-(\d{4})\.(\d{2})\.(\d{2})-([0-9a-f]{7})$/;
const SHA_PATTERN = /^[0-9a-f]{7,40}$/;
const NULLABLE_KEYS: ReadonlyArray<string> =
  "sourceTag,stageUrl,workerName,workerVersionId,previousWorkerVersionId".split(",");

const pad2 = (value: number): string => String(value).padStart(2, "0");

export const formatReleaseTag = (
  channel: ReleaseChannel,
  sha: string,
  date: Date = new Date(),
): string => {
  const normalizedSha = sha.trim().toLowerCase();
  if (!SHA_PATTERN.test(normalizedSha)) throw new Error(`release tag: invalid git sha '${sha}'`);
  const stamp = `${date.getUTCFullYear()}.${pad2(date.getUTCMonth() + 1)}.${pad2(date.getUTCDate())}`;
  return `${channel}-${stamp}-${normalizedSha.slice(0, 7)}`;
};
const validUtcDate = (year: string, month: string, day: string): boolean =>
  new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))).toISOString().slice(0, 10) ===
  `${year}-${month}-${day}`;

export const parseReleaseTag = (tag: string): ReleaseTagParts | null => {
  const match = TAG_PATTERN.exec(tag);
  if (match === null) return null;
  const [, channel = "", year = "", month = "", day = "", shortSha = ""] = match;
  const validChannel = channel === "nightly" || channel === "prod";
  if (!validChannel || !validUtcDate(year, month, day)) return null;
  return { channel, date: `${year}.${month}.${day}`, shortSha };
};
export const shouldCutNightly = (
  headSha: string,
  latestNightlySha: string | null,
  force: boolean,
): NightlyCutDecision => {
  if (force) return { shouldCut: true, reason: "forced" };
  if (latestNightlySha === null || latestNightlySha === "") {
    return { shouldCut: true, reason: "no prior nightly" };
  }
  if (latestNightlySha !== headSha) {
    return { shouldCut: true, reason: "main advanced since latest nightly" };
  }
  return { shouldCut: false, reason: "latest nightly already matches main" };
};
const manifestTagMatches = (channel: ReleaseChannel, tag: string, sha: string): boolean => {
  const parts = parseReleaseTag(tag);
  if (parts === null || parts.channel !== channel) return false;
  return SHA_PATTERN.test(sha) && sha.startsWith(parts.shortSha);
};
export const buildReleaseManifest = (
  fields: ReleaseManifestFields,
  now: Date = new Date(),
): ReleaseManifest => {
  if (!manifestTagMatches(fields.channel, fields.tag, fields.sha)) {
    throw new Error(`release manifest: tag '${fields.tag}' does not match channel and sha`);
  }
  return { schemaVersion: 1, createdAt: now.toISOString(), ...fields };
};
type JsonRead =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly message: string };

const readJson = (json: string): JsonRead => {
  try {
    return { ok: true, value: JSON.parse(json) };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error) };
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value !== "";
const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === "string";
const isChannel = (value: unknown): value is ReleaseChannel =>
  value === "nightly" || value === "prod";
const hasOwn = (record: Record<string, unknown>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(record, key);

const isManifestRecord = (
  value: Record<string, unknown>,
): value is ReleaseManifest & Record<string, unknown> => {
  const channel = value.channel;
  return (
    value.schemaVersion === 1 &&
    NULLABLE_KEYS.every((key) => hasOwn(value, key) && isNullableString(value[key])) &&
    isChannel(channel) &&
    isNonEmptyString(value.tag) &&
    isNonEmptyString(value.sha) &&
    isNonEmptyString(value.createdAt) &&
    typeof value.convexDeployed === "boolean" &&
    manifestTagMatches(channel, value.tag, value.sha)
  );
};

export const parseReleaseManifest = (json: string): ReleaseManifest | null => {
  const parsed = readJson(json);
  if (!parsed.ok || !isRecord(parsed.value) || !isManifestRecord(parsed.value)) return null;
  return parsed.value;
};

export const selectRollbackTarget = (
  prodTags: ReadonlyArray<string>,
  currentTag: string | null,
  requestedTag: string | null,
  channel: ReleaseChannel = "prod",
): string | null => {
  const releaseTags = prodTags.filter((tag) => parseReleaseTag(tag)?.channel === channel);
  if (requestedTag !== null && requestedTag !== "") {
    return releaseTags.includes(requestedTag) ? requestedTag : null;
  }
  const effectiveCurrent = currentTag ?? releaseTags[0] ?? null;
  if (effectiveCurrent === null) return null;
  const currentIndex = releaseTags.indexOf(effectiveCurrent);
  if (currentIndex < 0) return null;
  return releaseTags[currentIndex + 1] ?? null;
};

interface CliOptions {
  readonly flags: ReadonlyMap<string, string>;
  readonly booleans: ReadonlySet<string>;
}

const parseCliArgs = (args: ReadonlyArray<string>): CliOptions => {
  const flags = new Map<string, string>();
  const booleans = new Set<string>();
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === undefined || !arg.startsWith("--")) {
      throw new Error(`release: unexpected argument '${arg ?? ""}'`);
    }
    const equals = arg.indexOf("=");
    if (equals > 2) {
      flags.set(arg.slice(2, equals), arg.slice(equals + 1));
      continue;
    }
    const name = arg.slice(2);
    const next = args[index + 1];
    if (next !== undefined && !next.startsWith("--")) {
      flags.set(name, next);
      index += 1;
      continue;
    }
    booleans.add(name);
  }
  return { flags, booleans };
};

const optionalFlag = (options: CliOptions, name: string): string | null => {
  const value = options.flags.get(name);
  return value === undefined || value === "" ? null : value;
};

const requiredFlag = (options: CliOptions, name: string): string => {
  const value = optionalFlag(options, name);
  if (value === null) throw new Error(`release: missing required --${name}`);
  return value;
};

const booleanFlag = (options: CliOptions, name: string): boolean =>
  options.booleans.has(name) || options.flags.get(name) === "true";

const readChannel = (value: string): ReleaseChannel => {
  if (value === "nightly" || value === "prod") return value;
  throw new Error(`release: invalid channel '${value}'`);
};

const readDate = (value: string | null): Date => {
  if (value === null) return new Date();
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`release: invalid date '${value}'`);
  return date;
};

const emit = (entries: Readonly<Record<string, string>>, payload: unknown): void => {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (outputPath === undefined || outputPath === "") {
    console.log(JSON.stringify(payload));
    return;
  }
  const lines = Object.entries(entries)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  appendFileSync(outputPath, `${lines}\n`);
};

const runTag = (options: CliOptions): void => {
  const channel = readChannel(requiredFlag(options, "channel"));
  const tag = formatReleaseTag(
    channel,
    requiredFlag(options, "sha"),
    readDate(optionalFlag(options, "date")),
  );
  emit({ tag }, { tag });
};

const runShouldCut = (options: CliOptions): void => {
  const decision = shouldCutNightly(
    requiredFlag(options, "head-sha"),
    optionalFlag(options, "latest-nightly-sha"),
    booleanFlag(options, "force"),
  );
  emit(
    { should_cut: String(decision.shouldCut), reason: decision.reason },
    { shouldCut: decision.shouldCut, reason: decision.reason },
  );
};

const runManifest = (options: CliOptions): void => {
  const fields: ReleaseManifestFields = {
    channel: readChannel(requiredFlag(options, "channel")),
    tag: requiredFlag(options, "tag"),
    sha: requiredFlag(options, "sha"),
    sourceTag: optionalFlag(options, "source-tag"),
    stageUrl: optionalFlag(options, "stage-url"),
    workerName: optionalFlag(options, "worker-name"),
    workerVersionId: optionalFlag(options, "worker-version-id"),
    previousWorkerVersionId: optionalFlag(options, "previous-worker-version-id"),
    convexDeployed: booleanFlag(options, "convex-deployed"),
  };
  const manifest = buildReleaseManifest(fields, readDate(optionalFlag(options, "created-at")));
  const json = JSON.stringify(manifest);
  const out = optionalFlag(options, "out");
  if (out !== null) writeFileSync(out, `${json}\n`);
  emit({ manifest: json }, manifest);
};

const runSelectRollback = (options: CliOptions): void => {
  const tags = (optionalFlag(options, "tags") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
  const channelFlag = optionalFlag(options, "channel");
  const channel = channelFlag === null ? "prod" : readChannel(channelFlag);
  const targetTag = selectRollbackTarget(
    tags,
    optionalFlag(options, "current-tag"),
    optionalFlag(options, "requested-tag"),
    channel,
  );
  emit({ target_tag: targetTag ?? "" }, { targetTag });
};

const run = (argv: ReadonlyArray<string>): void => {
  const subcommand = argv[0];
  const options = parseCliArgs(argv.slice(1));
  if (subcommand === "tag") return runTag(options);
  if (subcommand === "should-cut") return runShouldCut(options);
  if (subcommand === "manifest") return runManifest(options);
  if (subcommand === "select-rollback") return runSelectRollback(options);
  throw new Error(`release: unknown subcommand '${subcommand ?? ""}'`);
};

const isCliEntry = (): boolean => {
  const entry = process.argv[1];
  return entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href;
};

const main = (): void => {
  try {
    run(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
};

if (isCliEntry()) main();
