import { createObserver, type LogRecord } from "@q9stack/domain";
import { describe, expect, it } from "vite-plus/test";
import { workspaceError } from "./access.ts";
import { reportUnexpected } from "./observability.ts";

const recordsFrom = async (thrown: Error) => {
  const records: Array<LogRecord> = [];
  const target = createObserver({ service: "acme", sink: (record) => records.push(record) });
  await expect(reportUnexpected("job.failed", () => Promise.reject(thrown), target)).rejects.toBe(
    thrown,
  );
  return records;
};

describe("reportUnexpected", () => {
  it("reports an unplanned error and rethrows it", async () => {
    expect(await recordsFrom(new Error("write conflict"))).toMatchObject([
      { level: "error", event: "job.failed", error: { message: "write conflict" } },
    ]);
  });

  it("rethrows a failure meant for the user without reporting it", async () => {
    expect(await recordsFrom(workspaceError("slug_taken", "Taken."))).toEqual([]);
  });
});
