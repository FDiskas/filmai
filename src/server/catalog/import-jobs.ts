import { IMPORTED_GENRE_IDS } from "@shared/genres.ts";
import type { CacheStore } from "../db/cache-store.ts";
import type { Logger } from "../logger.ts";
import type { RatingSource } from "../sources/imdb-ratings.ts";
import { type Clock, DAY_MS } from "../time.ts";
import type { GenreImporter, SelectionRule } from "./genre-importer.ts";
import type { ScheduledJob } from "./scheduler.ts";
import {
  type CatalogLimits,
  createMainRule,
  createOldRule,
} from "./selection-rules.ts";

const MAIN_IMPORT_INTERVAL_MS = 3 * DAY_MS;
const OLD_IMPORT_INTERVAL_MS = 30 * DAY_MS;

export interface ImportJobDependencies {
  readonly importer: GenreImporter;
  readonly ratings: RatingSource;
  readonly cache: CacheStore;
  readonly logger: Logger;
  readonly now: Clock;
  readonly limits: CatalogLimits;
}

interface ImportJobOptions {
  readonly name: string;
  readonly intervalMs: number;
  readonly createRule: (limits: CatalogLimits, now: number) => SelectionRule;
}

const createImportJob = (
  { name, intervalMs, createRule }: ImportJobOptions,
  { importer, ratings, cache, logger, now, limits }: ImportJobDependencies,
): ScheduledJob => {
  const progressKey = `finished-genres:${name}`;

  /** Finished genres are remembered, so that a retry does not import them a second time. */
  const importGenres = async (signal: AbortSignal): Promise<unknown[]> => {
    const finishedIds = new Set(cache.get<number[]>(progressKey) ?? []);
    const errors: unknown[] = [];
    const rule = createRule(limits, now());
    for (const genreId of IMPORTED_GENRE_IDS) {
      if (finishedIds.has(genreId)) continue;
      try {
        await importer.importGenre(genreId, rule, signal);
      } catch (error) {
        logger.error(`${name}: genre ${genreId} failed`, error);
        errors.push(error);
        continue;
      }
      if (signal.aborted) return errors;
      finishedIds.add(genreId);
      cache.set(progressKey, [...finishedIds]);
    }
    return errors;
  };

  return {
    name,
    intervalMs,
    run: async (signal) => {
      await ratings.refresh();
      const [firstError] = await importGenres(signal);
      if (firstError !== undefined) throw firstError;
      if (!signal.aborted) cache.remove(progressKey);
    },
  };
};

export const createImportJobs = (
  dependencies: ImportJobDependencies,
): ScheduledJob[] => [
  createImportJob(
    {
      name: "main-import",
      intervalMs: MAIN_IMPORT_INTERVAL_MS,
      createRule: createMainRule,
    },
    dependencies,
  ),
  createImportJob(
    {
      name: "old-import",
      intervalMs: OLD_IMPORT_INTERVAL_MS,
      createRule: createOldRule,
    },
    dependencies,
  ),
];
