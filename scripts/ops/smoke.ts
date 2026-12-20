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

interface AttemptResult {
  readonly failures: ReadonlyArray<string>;
  readonly retryable: boolean;
}

export interface SmokeProbeResult {
  readonly target: SmokeTarget;
  readonly ok: boolean;
  readonly attempts: number;
  readonly failures: ReadonlyArray<string>;
}

/** Waits 0.3s, 0.6s, 1.2s, 2.4s and 4.8s between tries, about 9 seconds for a new Worker to appear. */
const MAX_ATTEMPTS = 6;
const FIRST_BACKOFF_MS = 300;

export const buildSmokeTargets = (baseUrl: string): ReadonlyArray<SmokeTarget> => {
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
      requiredBodyMarkers: ['"ok":true'],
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

/** A new Worker or domain answers 404 until Cloudflare finishes propagating it. */
const transientStatus = (status: number): boolean =>
  status >= 500 || status === 404 || status === 408 || status === 429;

const probeOnce = async (target: SmokeTarget): Promise<AttemptResult> => {
  try {
    const response = await fetch(target.url, {
      headers: { accept: target.contentType },
      redirect: "follow",
    });
    const evaluation = evaluateSmokeResponse({
      target,
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      body: await response.text(),
    });
    return { failures: evaluation.failures, retryable: transientStatus(response.status) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { failures: [`network error: ${message}`], retryable: true };
  }
};

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolvePromise) => {
    setTimeout(resolvePromise, milliseconds);
  });

const backoffMs = (attempt: number): number => FIRST_BACKOFF_MS * 2 ** (attempt - 1);

const probeTarget = async (target: SmokeTarget): Promise<SmokeProbeResult> => {
  let failures: ReadonlyArray<string> = ["not attempted"];
  let attempts = 0;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    attempts = attempt;
    const result = await probeOnce(target);
    failures = result.failures;
    if (failures.length === 0) return { target, ok: true, attempts, failures };
    if (!result.retryable || attempt === MAX_ATTEMPTS) {
      return { target, ok: false, attempts, failures };
    }
    await pause(backoffMs(attempt));
  }
  return { target, ok: false, attempts, failures };
};

const readCliUrl = (argv: ReadonlyArray<string>): string => {
  const inline = argv.find((arg) => arg.startsWith("--url="));
  if (inline !== undefined && inline !== "--url=") return inline.slice("--url=".length);
  const flagIndex = argv.indexOf("--url");
  const value = flagIndex < 0 ? undefined : argv[flagIndex + 1];
  if (value !== undefined && value !== "") return value;
  throw new Error("smoke: missing required --url");
};

const isCliEntry = (): boolean => {
  const entry = process.argv[1];
  return entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href;
};

const main = async (): Promise<void> => {
  try {
    const targets = buildSmokeTargets(readCliUrl(process.argv.slice(2)));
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
