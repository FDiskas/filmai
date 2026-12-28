import { IMPORTED_GENRE_IDS } from "@shared/genres.ts";
import type { CacheStore } from "../db/cache-store.ts";
import type { Logger } from "../logger.ts";
import type { RatingSource } from "../sources/imdb-ratings.ts";
import { type Clock, DAY_MS } from "../time.ts";
import type { CatalogAdmission } from "./catalog-admission.ts";
import type { GenreImporter, SelectionRule } from "./genre-importer.ts";
import type { ScheduledJob } from "./scheduler.ts";
import {
  type CatalogLimits,
  createBackfillRules,
  createMainRule,
  createOldRule,
} from "./selection-rules.ts";

const MAIN_IMPORT_INTERVAL_MS = 3 * DAY_MS;
const OLD_IMPORT_INTERVAL_MS = 30 * DAY_MS;
const BACKFILL_IMPORT_INTERVAL_MS = 30 * DAY_MS;

export interface ImportJobDependencies {
  readonly importer: GenreImporter;
  readonly admission: Pick<CatalogAdmission, "admitStored">;
  readonly ratings: RatingSource;
  readonly cache: CacheStore;
  readonly logger: Logger;
  readonly now: Clock;
  readonly limits: CatalogLimits;
}

interface ImportStep {
  /** Unique in its job. */
  readonly key: string;
  readonly genreId: number;
  readonly rule: SelectionRule;
}

interface ImportJobOptions {
  readonly name: string;
  readonly intervalMs: number;
  readonly createSteps: (limits: CatalogLimits, now: number) => ImportStep[];
}

const createGenreSteps = (rule: SelectionRule): ImportStep[] =>
  IMPORTED_GENRE_IDS.map((genreId) => ({ key: `${genreId}`, genreId, rule }));

const IMPORT_JOBS: readonly ImportJobOptions[] = [
  {
    name: "main-import",
    intervalMs: MAIN_IMPORT_INTERVAL_MS,
    createSteps: (limits, now) => createGenreSteps(createMainRule(limits, now)),
  },
  {
    name: "old-import",
    intervalMs: OLD_IMPORT_INTERVAL_MS,
    createSteps: (limits, now) => createGenreSteps(createOldRule(limits, now)),
  },
  {
    name: "backfill-import",
    intervalMs: BACKFILL_IMPORT_INTERVAL_MS,
    createSteps: (limits, now) =>
      createBackfillRules(limits, now).flatMap(({ year, rule }) =>
        createGenreSteps(rule).map((step) => ({ ...step, key: `${year}:${step.key}` })),
      ),
  },
];

const createImportJob = (
  { name, intervalMs, createSteps }: ImportJobOptions,
  dependencies: ImportJobDependencies,
): ScheduledJob => {
  const { importer, admission, ratings, cache, logger, now, limits } = dependencies;
  const progressKey = `finished-steps:${name}`;

  /** Finished steps are remembered, so that a retry does not import them a second time. */
  const importSteps = async (signal: AbortSignal): Promise<unknown[]> => {
    const finishedKeys = new Set(cache.get<string[]>(progressKey) ?? []);
    const errors: unknown[] = [];
    for (const { key, genreId, rule } of createSteps(limits, now())) {
      if (finishedKeys.has(key)) continue;
      try {
        await importer.importGenre(genreId, rule, signal);
      } catch (error) {
        logger.error(`${name}: step ${key} failed`, error);
        errors.push(error);
        continue;
      }
      if (signal.aborted) return errors;
      finishedKeys.add(key);
      cache.set(progressKey, [...finishedKeys]);
    }
    return errors;
  };

  return {
    name,
    intervalMs,
    run: async (signal) => {
      await ratings.refresh();
      admission.admitStored();
      const [firstError] = await importSteps(signal);
      if (firstError !== undefined) throw firstError;
      if (!signal.aborted) cache.remove(progressKey);
    },
  };
};

export const createImportJobs = (
  dependencies: ImportJobDependencies,
): ScheduledJob[] =>
  IMPORT_JOBS.map((options) => createImportJob(options, dependencies));
