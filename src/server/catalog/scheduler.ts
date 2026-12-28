import type { JobStore } from "../db/job-store.ts";
import type { Logger } from "../logger.ts";
import { getErrorMessage } from "../sources/errors.ts";
import { type Clock, HOUR_MS } from "../time.ts";

const CHECK_INTERVAL_MS = HOUR_MS;

export interface ScheduledJob {
  readonly name: string;
  readonly intervalMs: number;
  readonly run: (signal: AbortSignal) => Promise<void>;
}

export interface SchedulerStatus {
  readonly isRunning: boolean;
  readonly lastImportAt: number | null;
  readonly lastError: string | null;
}

export interface Scheduler {
  readonly start: () => void;
  /** Runs all due jobs. Does nothing while another run is active. */
  readonly runDueJobs: () => Promise<void>;
  readonly getStatus: () => SchedulerStatus;
  /** Resolves when the active run has stopped. */
  readonly stop: () => Promise<void>;
}

export interface SchedulerDependencies {
  /** Jobs that add films, in the order in which they run. */
  readonly importJobs: readonly ScheduledJob[];
  /** Completes the imported films, so it also runs after every import. */
  readonly followUpJob: ScheduledJob;
  readonly jobs: JobStore;
  /** False when the server cannot import, for example without a TMDB key. */
  readonly isEnabled: boolean;
  /** Runs at every check, also when no job is due. */
  readonly runHousekeeping: () => void;
  readonly logger: Logger;
  readonly now: Clock;
}

export const isDue = (
  lastSuccessAt: number | null,
  intervalMs: number,
  now: number,
): boolean => lastSuccessAt === null || now - lastSuccessAt >= intervalMs;

export const createScheduler = (
  dependencies: SchedulerDependencies,
): Scheduler => {
  const { importJobs, followUpJob, jobs, isEnabled, logger, now } = dependencies;
  const abortController = new AbortController();
  const { signal } = abortController;
  let activeRun: Promise<void> | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const isJobDue = ({ name, intervalMs }: ScheduledJob): boolean =>
    isDue(jobs.get(name).succeededAt, intervalMs, now());

  const runJob = async ({ name, run }: ScheduledJob): Promise<void> => {
    logger.info(`Job ${name} started`);
    try {
      await run(signal);
      if (signal.aborted) return;
      jobs.recordSuccess(name, now());
      logger.info(`Job ${name} finished`);
    } catch (error) {
      if (signal.aborted) return;
      jobs.recordFailure(name, now(), getErrorMessage(error));
      logger.error(`Job ${name} failed`, error);
    }
  };

  const runAll = async (): Promise<void> => {
    const dueImports = importJobs.filter(isJobDue);
    for (const job of dueImports) {
      if (!signal.aborted) await runJob(job);
    }
    if (signal.aborted) return;
    if (dueImports.length > 0 || isJobDue(followUpJob)) {
      await runJob(followUpJob);
    }
  };

  const runDueJobs = async (): Promise<void> => {
    if (!isEnabled || activeRun !== null || signal.aborted) return;
    activeRun = runAll().finally(() => {
      activeRun = null;
    });
    await activeRun;
  };

  const check = (): void => {
    try {
      dependencies.runHousekeeping();
    } catch (error) {
      logger.error("Housekeeping failed", error);
    }
    runDueJobs().catch((error: unknown) =>
      logger.error("Scheduler failed", error),
    );
  };

  return {
    runDueJobs,
    start: () => {
      check();
      timer = setInterval(check, CHECK_INTERVAL_MS);
    },
    getStatus: () => {
      const importRecords = importJobs.map(({ name }) => jobs.get(name));
      const lastImportAt = Math.max(
        ...importRecords.map(({ succeededAt }) => succeededAt ?? 0),
      );
      const failures = [...importRecords, jobs.get(followUpJob.name)]
        .filter(({ error }) => error !== null)
        .toSorted((a, b) => (b.failedAt ?? 0) - (a.failedAt ?? 0));
      return {
        isRunning: activeRun !== null,
        lastImportAt: lastImportAt === 0 ? null : lastImportAt,
        lastError: failures[0]?.error ?? null,
      };
    },
    stop: async () => {
      if (timer !== null) clearInterval(timer);
      abortController.abort();
      await activeRun;
    },
  };
};
