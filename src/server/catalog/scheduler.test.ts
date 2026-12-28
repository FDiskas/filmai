import { describe, expect, test } from "bun:test";
import { openMemoryDatabase } from "../db/database.ts";
import { createJobStore } from "../db/job-store.ts";
import { silentLogger } from "../logger.ts";
import { TEST_NOW } from "../testing/fakes.ts";
import { DAY_MS } from "../time.ts";
import { createScheduler, isDue, type ScheduledJob } from "./scheduler.ts";

const createSetup = (runImport: ScheduledJob["run"], isEnabled = true) => {
  const clock = { time: TEST_NOW };
  const runs: string[] = [];
  const createJob = (name: string, days: number, run?: ScheduledJob["run"]) => ({
    name,
    intervalMs: days * DAY_MS,
    run: async (signal: AbortSignal) => {
      runs.push(name);
      await run?.(signal);
    },
  });
  const scheduler = createScheduler({
    importJobs: [createJob("import", 3, runImport)],
    followUpJob: createJob("follow-up", 1),
    jobs: createJobStore(openMemoryDatabase()),
    isEnabled,
    runHousekeeping: () => undefined,
    logger: silentLogger,
    now: () => clock.time,
  });
  return { scheduler, runs, clock };
};

const succeed = async () => undefined;

test("a job is due after its interval or when it never ran", () => {
  expect(isDue(null, 100, 0)).toBeTrue();
  expect(isDue(0, 100, 99)).toBeFalse();
  expect(isDue(0, 100, 100)).toBeTrue();
});

describe("scheduler", () => {
  test("runs only due jobs, and the follow-up after every import", async () => {
    const { scheduler, runs, clock } = createSetup(succeed);
    await scheduler.runDueJobs();
    await scheduler.runDueJobs();
    clock.time += DAY_MS;
    await scheduler.runDueJobs();
    clock.time += 2 * DAY_MS;
    await scheduler.runDueJobs();
    expect(runs).toEqual(["import", "follow-up", "follow-up", "import", "follow-up"]);
  });

  test("keeps the raw error until the next success", async () => {
    let error: Error | null = new Error("TMDB says no api_key=abc");
    const { scheduler } = createSetup(async () => {
      if (error !== null) throw error;
    });
    await scheduler.runDueJobs();
    expect(scheduler.getStatus()).toEqual({
      isRunning: false,
      lastImportAt: null,
      lastError: "TMDB says no api_key=[redacted]",
    });
    error = null;
    await scheduler.runDueJobs();
    expect(scheduler.getStatus()).toMatchObject({
      lastImportAt: TEST_NOW,
      lastError: null,
    });
  });

  test("never runs two imports at once", async () => {
    const gate = Promise.withResolvers<void>();
    const { scheduler, runs } = createSetup(() => gate.promise);
    const firstRun = scheduler.runDueJobs();
    expect(scheduler.getStatus().isRunning).toBeTrue();
    await scheduler.runDueJobs();
    expect(runs).toEqual(["import"]);
    gate.resolve();
    await firstRun;
  });

  test("a stopped run is not recorded as a success", async () => {
    const { scheduler, runs } = createSetup(async () => {
      scheduler.stop();
    });
    await scheduler.runDueJobs();
    expect(runs).toEqual(["import"]);
    expect(scheduler.getStatus().lastImportAt).toBeNull();
  });

  test("does nothing when it is disabled", async () => {
    const { scheduler, runs } = createSetup(succeed, false);
    await scheduler.runDueJobs();
    expect(runs).toEqual([]);
  });
});
