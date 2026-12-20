import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export interface SmokeTarget {
  readonly name: string;
  readonly url: string;
  readonly contentType: string;
  readonly requiredBodyMarkers: ReadonlyArray<string>;
}

export interface SmokeResponseInput {
  readonly target: SmokeTarget;
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

export interface SmokeEvaluation {
  readonly ok: boolean;
  readonly failures: ReadonlyArray<string>;
}

export interface SmokeProbeResult {
  readonly target: SmokeTarget;
  readonly ok: boolean;
  readonly attempts: number;
  readonly failures: ReadonlyArray<string>;
}

/**
 * Waits 0.3s, 0.6s, 1.2s, 2.4s and 4.8s between tries, about 9 seconds. Until Cloudflare finishes
 * propagating a deploy, a new Worker answers 404 and an updated one answers as the old release.
 */
const MAX_ATTEMPTS = 6;
const FIRST_BACKOFF_MS = 300;

/** With a release tag, a deployment that still serves another release fails the health check. */
export const buildSmokeTargets = (
  baseUrl: string,
  release: string | null = null,
): ReadonlyArray<SmokeTarget> => {
  const url = new URL(baseUrl);
  if (url.protocol !== "https:") {
    throw new Error(`smoke: only https deployment URLs are allowed, got '${url.protocol}'`);
  }
  return [
    {
      name: "root-html",
      url: new URL("/", url).toString(),
      contentType: "text/html",
      requiredBodyMarkers: ["<html", "</html>"],
    },
    {
      name: "health",
      url: new URL("/api/health", url).toString(),
      contentType: "application/json",
      requiredBodyMarkers: [
        '"ok":true',
        ...(release === null ? [] : [`"release":${JSON.stringify(release)}`]),
      ],
    },
  ];
};

const headerValue = (headers: Readonly<Record<string, string>>, name: string): string | undefined =>
  Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1];

export const evaluateSmokeResponse = (input: SmokeResponseInput): SmokeEvaluation => {
  const failures: Array<string> = [];
  if (!input.target.url.startsWith("https://")) failures.push("target is not https");
  if (input.status !== 200) failures.push(`status ${input.status}, expected 200`);
  const contentType = headerValue(input.headers, "content-type");
  if (contentType === undefined || !contentType.toLowerCase().includes(input.target.contentType)) {
    failures.push(`content-type is not ${input.target.contentType}`);
  }
  if (headerValue(input.headers, "x-powered-by") !== undefined) {
    failures.push("x-powered-by implementation detail is exposed");
  }
  for (const marker of input.target.requiredBodyMarkers) {
    if (!input.body.includes(marker)) failures.push(`body missing '${marker}'`);
  }
  return { ok: failures.length === 0, failures };
};

const probeOnce = async (target: SmokeTarget): Promise<ReadonlyArray<string>> => {
  try {
    const response = await fetch(target.url, {
      headers: { accept: target.contentType },
      redirect: "follow",
    });
    return evaluateSmokeResponse({
      target,
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      body: await response.text(),
    }).failures;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return [`network error: ${message}`];
  }
};

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolvePromise) => {
    setTimeout(resolvePromise, milliseconds);
  });

const backoffMs = (attempt: number): number => FIRST_BACKOFF_MS * 2 ** (attempt - 1);

const probeTarget = async (target: SmokeTarget): Promise<SmokeProbeResult> => {
  let failures = await probeOnce(target);
  let attempts = 1;
  while (failures.length > 0 && attempts < MAX_ATTEMPTS) {
    await pause(backoffMs(attempts));
    failures = await probeOnce(target);
    attempts += 1;
  }
  return { target, ok: failures.length === 0, attempts, failures };
};

const readOption = (argv: ReadonlyArray<string>, name: string): string | null => {
  const inline = argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1) ?? "";
  if (inline !== "") return inline;
  const flagIndex = argv.indexOf(name);
  const value = flagIndex < 0 ? "" : (argv[flagIndex + 1] ?? "");
  return value === "" ? null : value;
};

const isCliEntry = (): boolean => {
  const entry = process.argv[1];
  return entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href;
};

const main = async (): Promise<void> => {
  try {
    const argv = process.argv.slice(2);
    const url = readOption(argv, "--url");
    if (url === null) throw new Error("smoke: missing required --url");
    const targets = buildSmokeTargets(url, readOption(argv, "--release"));
    const results: Array<SmokeProbeResult> = [];
    for (const target of targets) results.push(await probeTarget(target));
    for (const result of results) {
      console.log(
        JSON.stringify({
          target: result.target.name,
          url: result.target.url,
          ok: result.ok,
          attempts: result.attempts,
          failures: result.failures,
        }),
      );
    }
    if (results.some((result) => !result.ok)) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
};

if (isCliEntry()) await main();
