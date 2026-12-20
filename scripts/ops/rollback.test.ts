import { describe, expect, it } from "vite-plus/test";
import {
  buildDeploymentPayload,
  readReleaseLine,
  selectPreviousWorkerVersion,
  type WorkerVersionSummary,
} from "./rollback.ts";

const version = (id: string, number: number): WorkerVersionSummary => ({
  id,
  number,
  createdOn: `2026-01-0${number}T00:00:00Z`,
});

const current = version("11111111-1111-4111-8111-111111111111", 3);
const previous = version("22222222-2222-4222-8222-222222222222", 2);
const oldest = version("33333333-3333-4333-8333-333333333333", 1);
const versions = [current, previous, oldest];
const line = [oldest.id, previous.id, current.id];

/** Cloudflare lists deployments newest first. */
const deploymentsOf = (...newestFirst: ReadonlyArray<WorkerVersionSummary>) => ({
  deployments: newestFirst.map(({ id }) => ({ versions: [{ version_id: id, percentage: 100 }] })),
});

describe("selectPreviousWorkerVersion", () => {
  it("selects the version that was serving before the live one", () => {
    expect(selectPreviousWorkerVersion(versions, line)).toBe(previous.id);
  });

  it("passes over a version Cloudflare can no longer deploy", () => {
    expect(selectPreviousWorkerVersion([current, oldest], line)).toBe(oldest.id);
  });

  it("returns null when nothing served before the live version", () => {
    expect(selectPreviousWorkerVersion(versions, [oldest.id])).toBeNull();
    expect(selectPreviousWorkerVersion(versions, [])).toBeNull();
  });
});

describe("readReleaseLine", () => {
  it("ends with the live version", () => {
    expect(readReleaseLine(deploymentsOf(current, previous, oldest))).toEqual(line);
  });

  it("leaves out a release that was rolled back", () => {
    const history = deploymentsOf(current, oldest, previous, oldest);
    expect(readReleaseLine(history)).toEqual([oldest.id, current.id]);
  });

  it("reads a split deployment as its highest-traffic version", () => {
    const split = [
      { version_id: previous.id, percentage: 10 },
      { version_id: current.id, percentage: 90 },
    ];
    expect(readReleaseLine({ deployments: [{ versions: split }] })).toEqual([current.id]);
  });

  it("is empty for an empty or malformed deployment list", () => {
    expect(readReleaseLine({ deployments: [] })).toEqual([]);
    expect(readReleaseLine({ deployments: [{ versions: [] }] })).toEqual([]);
  });
});

describe("buildDeploymentPayload", () => {
  it("builds a one-hundred-percent Cloudflare version deployment payload", () => {
    expect(buildDeploymentPayload(previous.id, "restore last good release")).toEqual({
      strategy: "percentage",
      versions: [{ version_id: previous.id, percentage: 100 }],
      annotations: {
        "workers/message": "restore last good release",
        "workers/triggered_by": "q9stack-rollback",
      },
    });
  });

  it("bounds the deployment message and rejects empty reasons or malformed versions", () => {
    const longReason = `x${"y".repeat(1100)}`;
    expect(
      buildDeploymentPayload(previous.id, longReason).annotations["workers/message"],
    ).toHaveLength(1000);
    expect(() => buildDeploymentPayload(previous.id, "   ")).toThrow("reason must not be empty");
    expect(() => buildDeploymentPayload("not-a-version", "rollback")).toThrow(
      "invalid Worker version id",
    );
  });
});
