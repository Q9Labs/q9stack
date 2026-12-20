import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
export interface WorkerVersionSummary {
  readonly id: string;
  readonly number: number | null;
  readonly createdOn: string | null;
}
export interface DeploymentPayload {
  readonly strategy: "percentage";
  readonly versions: ReadonlyArray<{ readonly version_id: string; readonly percentage: number }>;
  readonly annotations: Record<"workers/message" | "workers/triggered_by", string>;
}
interface CloudflareCredentials {
  readonly accountId: string;
  readonly script: string;
  readonly token: string;
}
const VERSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLOUDFLARE_API = "https://api.cloudflare.com/client/v4";
/** The version to return to: the one that was serving, and still deployable, before the current one. */
export const selectPreviousWorkerVersion = (
  versions: ReadonlyArray<WorkerVersionSummary>,
  releaseLine: ReadonlyArray<string>,
): string | null => {
  const deployable = new Set(versions.map((version) => version.id));
  return releaseLine.slice(0, -1).findLast((id) => deployable.has(id)) ?? null;
};
export const buildDeploymentPayload = (versionId: string, reason: string): DeploymentPayload => {
  if (!VERSION_ID_PATTERN.test(versionId)) throw new Error("rollback: invalid Worker version id");
  const message = reason.trim();
  if (message === "") throw new Error("rollback: reason must not be empty");
  return {
    strategy: "percentage",
    versions: [{ version_id: versionId, percentage: 100 }],
    annotations: {
      "workers/message": message.slice(0, 1000),
      "workers/triggered_by": "q9stack-rollback",
    },
  };
};
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const primaryVersion = (deployment: unknown): string | null => {
  if (!isRecord(deployment) || !Array.isArray(deployment.versions)) return null;
  let selected: string | null = null;
  let highestPercentage = 0;
  for (const version of deployment.versions) {
    if (!isRecord(version) || typeof version.version_id !== "string") continue;
    const percentage = typeof version.percentage === "number" ? version.percentage : 0;
    if (percentage > highestPercentage) {
      selected = version.version_id;
      highestPercentage = percentage;
    }
  }
  return selected;
};
/**
 * The versions that led to the live one, oldest first and the live one last. Returning to an
 * earlier version drops everything after it, so a rollback never lands on a release that was
 * already rolled back.
 */
export const readReleaseLine = (result: unknown): ReadonlyArray<string> => {
  if (!isRecord(result) || !Array.isArray(result.deployments)) return [];
  let line: ReadonlyArray<string> = [];
  for (const deployment of result.deployments.toReversed()) {
    const versionId = primaryVersion(deployment);
    if (versionId === null) continue;
    const earlier = line.indexOf(versionId);
    line = [...(earlier < 0 ? line : line.slice(0, earlier)), versionId];
  }
  return line;
};
const decodeJson = (text: string, context: string): unknown => {
  try {
    return JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${context}: invalid JSON response (${message})`);
  }
};
const errorSummary = (payload: Record<string, unknown>): string => {
  const errors = payload.errors;
  if (!Array.isArray(errors)) return "unknown Cloudflare API error";
  const message = (entry: unknown): string =>
    isRecord(entry) && typeof entry.message === "string" ? entry.message : "unknown error";
  return errors.map(message).join("; ");
};
const readApiResult = (payload: unknown, status: number, context: string): unknown => {
  if (!isRecord(payload)) throw new Error(`${context}: malformed Cloudflare API response`);
  if (payload.success !== true) {
    throw new Error(`${context}: Cloudflare API ${status}: ${errorSummary(payload)}`);
  }
  if (!("result" in payload)) throw new Error(`${context}: missing Cloudflare API result`);
  return payload.result;
};
const parseWorkerVersions = (result: unknown): ReadonlyArray<WorkerVersionSummary> => {
  if (!isRecord(result) || !Array.isArray(result.items)) return [];
  return result.items.flatMap((entry) => {
    if (!isRecord(entry) || typeof entry.id !== "string" || entry.id === "") return [];
    const metadata = isRecord(entry.metadata) ? entry.metadata : null;
    const createdOn =
      metadata !== null && typeof metadata.created_on === "string" ? metadata.created_on : null;
    const number = typeof entry.number === "number" ? entry.number : null;
    return [{ id: entry.id, number, createdOn }];
  });
};
const scriptUrl = (credentials: CloudflareCredentials, leaf: string): string =>
  `${CLOUDFLARE_API}/accounts/${encodeURIComponent(credentials.accountId)}/workers/scripts/${encodeURIComponent(credentials.script)}/${leaf}`;
const readCloudflareGet = async (url: string, token: string, context: string) => {
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  const payload = decodeJson(await response.text(), context);
  return { response, payload };
};
const fetchReleaseLine = async (
  credentials: CloudflareCredentials,
): Promise<ReadonlyArray<string>> => {
  const context = "list worker deployments";
  const { response, payload } = await readCloudflareGet(
    scriptUrl(credentials, "deployments"),
    credentials.token,
    context,
  );
  if (response.status === 404) return [];
  return readReleaseLine(readApiResult(payload, response.status, context));
};
const listWorkerVersions = async (
  credentials: CloudflareCredentials,
): Promise<ReadonlyArray<WorkerVersionSummary>> => {
  const context = "list worker versions";
  const { response, payload } = await readCloudflareGet(
    scriptUrl(credentials, "versions?deployable=true"),
    credentials.token,
    context,
  );
  if (response.status === 404) return [];
  return parseWorkerVersions(readApiResult(payload, response.status, context));
};
const fetchAccountSubdomain = async (
  credentials: CloudflareCredentials,
): Promise<string | null> => {
  const context = "read workers subdomain";
  const url = `${CLOUDFLARE_API}/accounts/${encodeURIComponent(credentials.accountId)}/workers/subdomain`;
  const { response, payload } = await readCloudflareGet(url, credentials.token, context);
  const result = readApiResult(payload, response.status, context);
  return isRecord(result) && typeof result.subdomain === "string" ? result.subdomain : null;
};
const resolveWorkerUrl = async (
  credentials: CloudflareCredentials,
  domain: string | null,
): Promise<string> => {
  if (domain !== null) {
    const host = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${host}`;
  }
  const subdomain = await fetchAccountSubdomain(credentials);
  if (subdomain === null || subdomain === "") {
    throw new Error("read workers subdomain: response did not include a subdomain");
  }
  return `https://${credentials.script}.${subdomain}.workers.dev`;
};
const postDeployment = async (
  credentials: CloudflareCredentials,
  payload: DeploymentPayload,
): Promise<string | null> => {
  const context = "create rollback deployment";
  const response = await fetch(`${scriptUrl(credentials, "deployments")}?force=true`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${credentials.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const result = readApiResult(
    decodeJson(await response.text(), context),
    response.status,
    context,
  );
  return isRecord(result) && typeof result.id === "string" ? result.id : null;
};
const parseOptions = (argv: ReadonlyArray<string>): Record<string, string> => {
  const options: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined || !arg.startsWith("--"))
      throw new Error(`rollback: unexpected argument '${arg ?? ""}'`);
    const equals = arg.indexOf("=");
    if (equals > 2) {
      options[arg.slice(2, equals)] = arg.slice(equals + 1);
      continue;
    }
    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith("--")) {
      options[arg.slice(2)] = next;
      index += 1;
      continue;
    }
    options[arg.slice(2)] = "true";
  }
  return options;
};
const emptyToNull = (value: string | undefined): string | null =>
  value === undefined || value === "" ? null : value;
const requireValue = (value: string | null, name: string): string => {
  if (value === null) throw new Error(`rollback: missing required ${name}`);
  return value;
};
const writeOutputs = (entries: Readonly<Record<string, string>>, payload: unknown): void => {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (outputPath !== undefined && outputPath !== "") {
    const lines = Object.entries(entries)
      .map(([key, value]) => `${key}=${value}`)
      .join("\n");
    appendFileSync(outputPath, `${lines}\n`);
    return;
  }
  console.log(JSON.stringify(payload));
};
const emitVersionListing = async (
  credentials: CloudflareCredentials,
  versions: ReadonlyArray<WorkerVersionSummary>,
  releaseLine: ReadonlyArray<string>,
  domain: string | null,
): Promise<void> => {
  const currentVersionId = releaseLine.at(-1) ?? "";
  const previousVersionId = selectPreviousWorkerVersion(versions, releaseLine) ?? "";
  const workerUrl = await resolveWorkerUrl(credentials, domain);
  writeOutputs(
    {
      current_version_id: currentVersionId,
      previous_version_id: previousVersionId,
      worker_url: workerUrl,
    },
    { currentVersionId, previousVersionId, workerUrl, versions },
  );
};
const runRollback = async (argv: ReadonlyArray<string>): Promise<void> => {
  const options = parseOptions(argv);
  const accountId = requireValue(
    emptyToNull(options["account-id"]) ?? emptyToNull(process.env.CLOUDFLARE_ACCOUNT_ID),
    "--account-id or CLOUDFLARE_ACCOUNT_ID",
  );
  const script = requireValue(emptyToNull(options.script), "--script");
  const token = emptyToNull(process.env.CLOUDFLARE_API_TOKEN);
  const credentials = token === null ? null : { accountId, script, token };
  const listOnly = options.list === "true";
  const targetInput = emptyToNull(options["target-version"]);
  const domain = emptyToNull(process.env.CLOUDFLARE_DOMAIN);
  let versions: ReadonlyArray<WorkerVersionSummary> = [];
  let releaseLine: ReadonlyArray<string> = [];
  if (credentials !== null && (listOnly || targetInput === null)) {
    [versions, releaseLine] = await Promise.all([
      listWorkerVersions(credentials),
      fetchReleaseLine(credentials),
    ]);
  }
  if (listOnly) {
    if (credentials === null)
      throw new Error("rollback: CLOUDFLARE_API_TOKEN is required for --list");
    await emitVersionListing(credentials, versions, releaseLine, domain);
    return;
  }
  const reason = requireValue(emptyToNull(options.reason), "--reason");
  const targetVersion = targetInput ?? selectPreviousWorkerVersion(versions, releaseLine);
  if (targetVersion === null) throw new Error("rollback: no previous Worker version found");
  const payload = buildDeploymentPayload(targetVersion, reason);
  if (options["dry-run"] === "true") {
    writeOutputs({ target_version_id: targetVersion }, { dryRun: true, payload });
    return;
  }
  if (credentials === null) throw new Error("rollback: CLOUDFLARE_API_TOKEN is required");
  const deploymentId = await postDeployment(credentials, payload);
  const workerUrl = await resolveWorkerUrl(credentials, domain);
  writeOutputs(
    {
      target_version_id: targetVersion,
      deployment_id: deploymentId ?? "",
      worker_url: workerUrl,
    },
    { targetVersion, deploymentId, workerUrl, payload },
  );
};
const isCliEntry = (): boolean => {
  const entry = process.argv[1];
  return entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href;
};
const main = async (): Promise<void> => {
  try {
    await runRollback(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
};
if (isCliEntry()) await main();
