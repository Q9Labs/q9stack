import { createObserver, type LogSink } from "@q9stack/domain";
import { ConvexError } from "convex/values";
import { name as projectSlug } from "../../../package.json";

/** Queries and mutations cannot call the network, so a Convex log stream ships these lines. */
const sink: LogSink = (record) =>
  console[record.level === "error" ? "error" : "log"](JSON.stringify(record));

export const observer = createObserver({ service: `${projectSlug}-convex`, sink });

/** Reports what the caller did not plan for. A ConvexError is an answer to the user, not a fault. */
export const reportUnexpected = async <Outcome>(
  event: string,
  run: () => Promise<Outcome>,
  target = observer,
): Promise<Outcome> => {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof ConvexError)) target.reportError(event, error);
    throw error;
  }
};
