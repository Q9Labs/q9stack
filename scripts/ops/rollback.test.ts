import { describe, expect, it } from "vite-plus/test";
import {
  buildDeploymentPayload,
  selectCurrentDeploymentVersion,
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

describe("selectPreviousWorkerVersion", () => {
  it("accepts an explicit version that exists in the deployable version list", () => {
    expect(selectPreviousWorkerVersion(versions, current.id, oldest.id)).toBe(oldest.id);
  });

  it("selects the version immediately before the current live version", () => {
    expect(selectPreviousWorkerVersion(versions, current.id, null)).toBe(previous.id);
  });

  it("treats the newest listed version as live when no current version is supplied", () => {
    expect(selectPreviousWorkerVersion(versions, null, null)).toBe(previous.id);
  });

  it("returns null when no safe target exists", () => {
    expect(selectPreviousWorkerVersion([current], current.id, null)).toBeNull();
    expect(
      selectPreviousWorkerVersion(versions, current.id, oldest.id.replace(/3/g, "4")),
    ).toBeNull();
  });
});

describe("selectCurrentDeploymentVersion", () => {
  it("selects the highest-traffic version from the latest active deployment", () => {
    expect(
      selectCurrentDeploymentVersion({
        deployments: [
          {
            id: "deployment",
            versions: [
              { version_id: previous.id, percentage: 10 },
              { version_id: current.id, percentage: 90 },
            ],
          },
        ],
      }),
    ).toBe(current.id);
  });

  it("returns null for an empty or malformed deployment list", () => {
    expect(selectCurrentDeploymentVersion({ deployments: [] })).toBeNull();
    expect(selectCurrentDeploymentVersion({ deployments: [{ versions: [] }] })).toBeNull();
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
