import { describe, expect, it } from "vite-plus/test";
import {
  buildReleaseManifest,
  formatReleaseTag,
  parseReleaseManifest,
  parseReleaseTag,
  selectRollbackTarget,
  shouldCutNightly,
  type ReleaseManifestFields,
} from "./release.ts";

const sha = "0123456789abcdef0123456789abcdef01234567";
const date = new Date(Date.UTC(2026, 0, 5, 22, 30, 0));

const manifestFields = (): ReleaseManifestFields => ({
  channel: "nightly",
  tag: "nightly-2026.01.05-0123456",
  sha,
  sourceTag: null,
  stageUrl: "https://q9stack-web-nightly.example.workers.dev",
  workerName: "q9stack-web-nightly",
  workerVersionId: "6f90a2fb-6246-4d9b-9d1f-0f8f8c1d5f7a",
  previousWorkerVersionId: null,
  convexDeployed: true,
});

describe("release tags", () => {
  it("formats deterministic nightly and production tags in UTC", () => {
    expect(formatReleaseTag("nightly", sha, date)).toBe("nightly-2026.01.05-0123456");
    expect(formatReleaseTag("prod", sha, date)).toBe("prod-2026.01.05-0123456");
  });

  it("parses valid tags and rejects malformed or impossible dates", () => {
    expect(parseReleaseTag("prod-2026.01.05-0123456")).toEqual({
      channel: "prod",
      date: "2026.01.05",
      shortSha: "0123456",
    });
    expect(parseReleaseTag("prod-2026.02.31-0123456")).toBeNull();
    expect(parseReleaseTag("nightly-2026-01-05-0123456")).toBeNull();
  });

  it("rejects shas that cannot produce a trustworthy short sha", () => {
    expect(() => formatReleaseTag("nightly", "abc123", date)).toThrow("invalid git sha");
  });
});

describe("shouldCutNightly", () => {
  it("cuts when forced, missing, or behind main and skips an up-to-date nightly", () => {
    expect(shouldCutNightly(sha, sha, true)).toEqual({ shouldCut: true, reason: "forced" });
    expect(shouldCutNightly(sha, null, false).shouldCut).toBe(true);
    expect(shouldCutNightly(sha, "abcdef0", false).reason).toBe(
      "main advanced since latest nightly",
    );
    expect(shouldCutNightly(sha, sha, false).shouldCut).toBe(false);
  });
});

describe("release manifest", () => {
  it("round-trips a validated manifest without losing deployment metadata", () => {
    const manifest = buildReleaseManifest(manifestFields(), date);
    expect(parseReleaseManifest(JSON.stringify(manifest))).toEqual(manifest);
  });

  it("rejects missing fields, invalid JSON, and tags that do not match the sha", () => {
    const manifest = buildReleaseManifest(manifestFields(), date);
    expect(parseReleaseManifest("not json")).toBeNull();
    expect(parseReleaseManifest(JSON.stringify({ ...manifest, workerName: undefined }))).toBeNull();
    expect(
      parseReleaseManifest(JSON.stringify({ ...manifest, sha: `f${sha.slice(1)}` })),
    ).toBeNull();
  });
});

describe("selectRollbackTarget", () => {
  const tags = ["prod-2026.01.08-aaaaaaa", "prod-2026.01.07-bbbbbbb", "prod-2026.01.06-ccccccc"];

  it("accepts an explicit existing production tag", () => {
    expect(selectRollbackTarget(tags, tags[0] ?? null, tags[2] ?? null)).toBe(tags[2]);
  });

  it("selects the immediately previous production tag and ignores foreign tags", () => {
    const mixed = [tags[0] ?? "", "nightly-2026.01.07-ddddddd", tags[1] ?? ""];
    expect(selectRollbackTarget(mixed, tags[0] ?? null, null)).toBe(tags[1]);
  });

  it("returns null when there is no previous or requested production tag", () => {
    expect(selectRollbackTarget([tags[0] ?? ""], tags[0] ?? null, null)).toBeNull();
    expect(selectRollbackTarget(tags, tags[0] ?? null, "prod-2026.01.05-eeeeeee")).toBeNull();
  });

  it("can select a previous nightly tag for nightly rollback", () => {
    const nightly = ["nightly-2026.01.08-aaaaaaa", "nightly-2026.01.07-bbbbbbb"];
    expect(selectRollbackTarget(nightly, nightly[0] ?? null, null, "nightly")).toBe(nightly[1]);
  });
});
