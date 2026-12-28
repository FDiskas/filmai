import type { Database } from "bun:sqlite";
import { createEnrichmentJob } from "./catalog/enrichment-job.ts";
import { createGenreImporter } from "./catalog/genre-importer.ts";
import { createImportJobs } from "./catalog/import-jobs.ts";
import { createRegionService } from "./catalog/region-service.ts";
import { createScheduler, type Scheduler } from "./catalog/scheduler.ts";
import { type Config, getMissingApiKeys } from "./config.ts";
import { createCacheStore } from "./db/cache-store.ts";
import { createCandidateStore } from "./db/candidate-store.ts";
import { createFilmStore } from "./db/film-store.ts";
import { createJobStore } from "./db/job-store.ts";
import { createMaintenanceQueries } from "./db/maintenance-queries.ts";
import { createRatingStore } from "./db/rating-store.ts";
import { createVectorStore } from "./db/vector-store.ts";
import { createWatchmodeStore } from "./db/watchmode-store.ts";
import { createCooldown } from "./films/cooldown.ts";
import type { Embedder } from "./films/embedder.ts";
import { createFilmLoader } from "./films/film-loader.ts";
import { createFilmService } from "./films/film-service.ts";
import { createPartLoader } from "./films/part-loader.ts";
import { createPartRefresher } from "./films/part-refresher.ts";
import { createVectorService } from "./films/vector-service.ts";
import type { Logger } from "./logger.ts";
import { createRouter, type Router } from "./rpc/router.ts";
import { createCreditBudget } from "./sources/credit-budget.ts";
import type { Transport } from "./sources/http-client.ts";
import { createRatingSource } from "./sources/imdb-ratings.ts";
import { createKinoCheckClient } from "./sources/kinocheck-client.ts";
import { createTmdbClient } from "./sources/tmdb-client.ts";
import { createWatchmodeClient } from "./sources/watchmode-client.ts";
import { createWikiClient } from "./sources/wiki-client.ts";
import { type Clock, SECOND_MS } from "./time.ts";

const REFRESH_COOLDOWN_MS = 30 * SECOND_MS;

export interface AppDependencies {
  readonly config: Config;
  readonly database: Database;
  readonly embedder: Embedder;
  readonly transport: Transport;
  readonly logger: Logger;
  readonly now: Clock;
}

export interface App {
  readonly router: Router;
  readonly scheduler: Scheduler;
}

/** Connects all modules. Tests can pass a memory database and a fake transport. */
export const createApp = ({
  config,
  database,
  embedder,
  transport,
  logger,
  now,
}: AppDependencies): App => {
  const cache = createCacheStore(database, now);
  const films = createFilmStore(database, now);
  const ratingStore = createRatingStore(database);
  const watchmodeStore = createWatchmodeStore(database, now);

  const tmdb = createTmdbClient(config.tmdbApiKey, transport);
  const trailers = createKinoCheckClient(transport);
  const ratings = createRatingSource({
    fetch: transport.fetch,
    ratings: ratingStore,
    cache,
  });
  const watchmode = createWatchmodeClient(config.watchmodeApiKey, {
    transport,
    cache,
    budget: createCreditBudget(database, now),
    now,
  });

  const loader = createFilmLoader({ tmdb, films, logger, now });
  const parts = createPartLoader({
    films,
    watchmodeStore,
    watchmode,
    trailers,
    gaps: createWikiClient(transport),
  });
  const service = createFilmService({
    films,
    watchmodeStore,
    watchmode,
    tmdb,
    loader,
    parts,
    logger,
    now,
    maxAgeYears: config.maxAgeYears,
  });
  const vectors = createVectorService({
    films,
    vectors: createVectorStore(database, embedder.model),
    embedder,
  });

  const importer = createGenreImporter({
    tmdb,
    films,
    ratings: ratingStore,
    candidates: createCandidateStore(database, now),
    logger,
  });
  const scheduler = createScheduler({
    importJobs: createImportJobs({
      importer,
      ratings,
      cache,
      logger,
      now,
      limits: config,
    }),
    followUpJob: createEnrichmentJob({
      queries: createMaintenanceQueries(database, now),
      loader,
      parts,
      vectors,
      watchmode,
      logger,
    }),
    jobs: createJobStore(database),
    isEnabled: config.tmdbApiKey !== undefined,
    runHousekeeping: watchmodeStore.deleteExpired,
    logger,
    now,
  });

  const router = createRouter({
    films: service,
    loader,
    refresher: createPartRefresher({
      films,
      service,
      loader,
      parts,
      trailers,
      ratings,
      watchmode,
      logger,
    }),
    cooldown: createCooldown(REFRESH_COOLDOWN_MS, now),
    vectors,
    regions: createRegionService({ tmdb, cache, logger }),
    getStatus: () => {
      const { isRunning, lastImportAt, lastError } = scheduler.getStatus();
      return {
        filmCount: films.countCatalog(),
        maxAgeYears: config.maxAgeYears,
        isImportRunning: isRunning,
        lastImportAt:
          lastImportAt === null ? null : new Date(lastImportAt).toISOString(),
        lastImportError: lastError,
        missingApiKeys: getMissingApiKeys(config),
      };
    },
  });

  return { router, scheduler };
};
