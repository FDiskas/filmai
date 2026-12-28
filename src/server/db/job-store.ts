import type { Database } from "bun:sqlite";

export interface JobRecord {
  readonly succeededAt: number | null;
  readonly failedAt: number | null;
  /** Raw message of the last run, or null when it succeeded. */
  readonly error: string | null;
}

export interface JobStore {
  readonly get: (name: string) => JobRecord;
  readonly recordSuccess: (name: string, time: number) => void;
  readonly recordFailure: (name: string, time: number, error: string) => void;
}

const NEVER_RUN: JobRecord = { succeededAt: null, failedAt: null, error: null };

export const createJobStore = (database: Database): JobStore => {
  const select = database.query<JobRecord, [string]>(
    "SELECT succeeded_at AS succeededAt, failed_at AS failedAt, error FROM jobs WHERE name = ?",
  );
  const success = database.query(
    `INSERT INTO jobs (name, succeeded_at) VALUES (?, ?)
     ON CONFLICT (name) DO UPDATE SET succeeded_at = excluded.succeeded_at, error = NULL`,
  );
  const failure = database.query(
    `INSERT INTO jobs (name, failed_at, error) VALUES (?, ?, ?)
     ON CONFLICT (name) DO UPDATE SET failed_at = excluded.failed_at, error = excluded.error`,
  );
  return {
    get: (name) => select.get(name) ?? NEVER_RUN,
    recordSuccess: (name, time) => {
      success.run(name, time);
    },
    recordFailure: (name, time, error) => {
      failure.run(name, time, error);
    },
  };
};
