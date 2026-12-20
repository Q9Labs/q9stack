import { execFile } from "node:child_process";
import { availableParallelism } from "node:os";

interface CiTask {
  readonly name: string;
  readonly command: ReadonlyArray<string>;
}

interface ProcessOutcome {
  readonly exitCode: number;
  readonly signal: string | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly durationMs: number;
}

interface TaskResult extends ProcessOutcome {
  readonly task: CiTask;
}

const bun = process.execPath;

const LIGHT_TASKS: ReadonlyArray<CiTask> = [
  { name: "check:styles", command: [bun, "run", "check:styles"] },
  { name: "check:suppressions", command: [bun, "run", "check:suppressions"] },
  { name: "check:text", command: [bun, "run", "check:text"] },
  { name: "check:generated", command: [bun, "run", "check:generated"] },
];

const HEAVY_TASKS: ReadonlyArray<CiTask> = [
  { name: "check", command: [bun, "run", "check"] },
  { name: "fallow", command: [bun, "run", "fallow"] },
  { name: "test", command: [bun, "run", "test"] },
  { name: "build", command: [bun, "--cwd=apps/web", "run", "build"] },
];

const runProcess = (task: CiTask): Promise<ProcessOutcome> =>
  new Promise((resolvePromise) => {
    const [binary, ...args] = task.command;
    if (binary === undefined) {
      resolvePromise({
        exitCode: 1,
        signal: null,
        stdout: "",
        stderr: "empty command",
        durationMs: 0,
      });
      return;
    }
    const started = performance.now();
    execFile(
      binary,
      args,
      { cwd: process.cwd(), env: process.env, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
      (error, stdout, stderr) => {
        let exitCode = 1;
        if (error === null) exitCode = 0;
        if (error !== null && typeof error.code === "number") exitCode = error.code;
        let signal: string | null = null;
        if (error !== null && typeof error.signal === "string") signal = error.signal;
        resolvePromise({
          exitCode,
          signal,
          stdout: String(stdout),
          stderr: String(stderr),
          durationMs: performance.now() - started,
        });
      },
    );
  });

const formatDuration = (milliseconds: number): string => `${(milliseconds / 1000).toFixed(2)}s`;

const tailLines = (text: string, count: number): string => {
  const lines = text
    .trimEnd()
    .split("\n")
    .filter((line) => line !== "");
  return lines.slice(Math.max(0, lines.length - count)).join("\n");
};

const printResult = (result: TaskResult): void => {
  const status = result.exitCode === 0 ? "PASS" : "FAIL";
  console.log(`${status} ${result.task.name} ${formatDuration(result.durationMs)}`);
  if (result.exitCode === 0) return;
  const output = tailLines(`${result.stderr}\n${result.stdout}`, 80);
  const signal = result.signal === null ? "" : ` signal=${result.signal}`;
  console.log(
    `--- ${result.task.name} output${signal} ---\n${output}\n--- end ${result.task.name} ---`,
  );
};

const runTask = async (task: CiTask): Promise<TaskResult> => {
  console.log(`START ${task.name}`);
  const outcome = await runProcess(task);
  return { task, ...outcome };
};

const isTaskResult = (value: TaskResult | undefined): value is TaskResult => value !== undefined;

const runPool = async (
  tasks: ReadonlyArray<CiTask>,
  concurrency: number,
): Promise<ReadonlyArray<TaskResult>> => {
  const results: Array<TaskResult | undefined> = Array.from({ length: tasks.length });
  let nextIndex = 0;
  const worker = async (): Promise<void> => {
    while (nextIndex < tasks.length) {
      const index = nextIndex;
      nextIndex += 1;
      const task = tasks[index];
      if (task === undefined) continue;
      const result = await runTask(task);
      results[index] = result;
      printResult(result);
    }
  };
  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker());
  await Promise.all(workers);
  return tasks.map((_, index) => results[index]).filter(isTaskResult);
};

const heavyConcurrency = (taskCount: number): number => {
  const requested = Number.parseInt(process.env.CI_CONCURRENCY ?? "", 10);
  if (Number.isFinite(requested) && requested > 0) return Math.min(requested, taskCount);
  const cores = availableParallelism();
  return Math.min(taskCount, Math.max(2, Math.floor(cores / 2)));
};

const main = async (): Promise<void> => {
  const started = performance.now();
  const heavyLimit = heavyConcurrency(HEAVY_TASKS.length);
  const totalTasks = LIGHT_TASKS.length + HEAVY_TASKS.length;
  console.log(
    `ci: ${totalTasks} tasks (${LIGHT_TASKS.length} hygiene + ${HEAVY_TASKS.length} heavy, heavy concurrency ${heavyLimit})`,
  );
  const [lightResults, heavyResults] = await Promise.all([
    runPool(LIGHT_TASKS, LIGHT_TASKS.length),
    runPool(HEAVY_TASKS, heavyLimit),
  ]);
  const results = [...lightResults, ...heavyResults];
  const failed = results.filter((result) => result.exitCode !== 0);
  const wall = formatDuration(performance.now() - started);
  if (failed.length > 0) {
    console.error(
      `ci: FAIL ${failed.length}/${results.length} failed in ${wall}: ${failed.map((r) => r.task.name).join(", ")}`,
    );
    process.exitCode = 1;
    return;
  }
  console.log(`ci: PASS ${results.length}/${results.length} in ${wall}`);
};

await main();
