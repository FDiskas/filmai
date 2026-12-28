import type { Database } from "bun:sqlite";
import { createCatalogAdmission } from "./catalog/catalog-admission.ts";
import { createEnrichmentJob } from "./catalog/enrichment-job.ts";
import { createGenreImporter } from "./catalog/genre-importer.ts";
import { createImportJobs } from "./catalog/import-jobs.ts";
import { createQualityCheck } from "./catalog/quality-check.ts";
import { createRegionService } from "./catalog/region-service.ts";
import { createScheduler, type Scheduler } from "./catalog/scheduler.ts";
import { type Config, getMissingApiKeys } from "./config.ts";
import { createCacheStore } from "./db/cache-store.ts";
import { createCandidateStore } from "./db/candidate-store.ts";
import { createDirectOfferStore } from "./db/direct-offer-store.ts";
import { createFilmStore } from "./db/film-store.ts";
import { createJobStore } from "./db/job-store.ts";
import { createMaintenanceQueries } from "./db/maintenance-queries.ts";
import { createRatingStore } from "./db/rating-store.ts";
import { createCooldown } from "./films/cooldown.ts";
import { createFilmLoader } from "./films/film-loader.ts";
import { createFilmService } from "./films/film-service.ts";
import { createPartLoader } from "./films/part-loader.ts";
import { createPartRefresher } from "./films/part-refresher.ts";
import type { Logger } from "./logger.ts";
import { createRouter, type Router } from "./rpc/router.ts";
import {
  createCreditBudget,
  STREAMING_AVAILABILITY_ACCOUNT,
  WATCHMODE_ACCOUNT,
} from "./sources/credit-budget.ts";
import { createFallbackSource } from "./sources/direct-offers.ts";
import type { Transport } from "./sources/http-client.ts";
import { createRatingSource } from "./sources/imdb-ratings.ts";
import { createKinoCheckClient } from "./sources/kinocheck-client.ts";
import { createStreamingAvailabilityClient } from "./sources/streaming-availability-client.ts";
import { createTmdbClient } from "./sources/tmdb-client.ts";
import { createWatchmodeClient } from "./sources/watchmode-client.ts";
import { createWikiClient } from "./sources/wiki-client.ts";
import { type Clock, SECOND_MS } from "./time.ts";

const REFRESH_COOLDOWN_MS = 30 * SECOND_MS;

export interface AppDependencies {
  readonly config: Config;
  readonly database: Database;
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
  transport,
  logger,
  now,
}: AppDependencies): App => {
  const cache = createCacheStore(database, now);
  const films = createFilmStore(database, now);
  const ratingStore = createRatingStore(database);
  const directOfferStore = createDirectOfferStore(database, now);

  const tmdb = createTmdbClient(config.tmdbApiKey, transport);
  const trailers = createKinoCheckClient(transport);
  const ratings = createRatingSource({
    fetch: transport.fetch,
    ratings: ratingStore,
    cache,
  });
  const directOffers = createFallbackSource(
    [
      createStreamingAvailabilityClient(config.streamingAvailabilityApiKey, {
        transport,
        budget: createCreditBudget(database, now, STREAMING_AVAILABILITY_ACCOUNT),
      }),
      createWatchmodeClient(config.watchmodeApiKey, {
        transport,
        cache,
        budget: createCreditBudget(database, now, WATCHMODE_ACCOUNT),
        now,
      }),
    ],
    logger,
  );

  const loader = createFilmLoader({ tmdb, films, logger, now });
  const parts = createPartLoader({
    films,
    directOfferStore,
    directOffers,
    trailers,
    gaps: createWikiClient(transport),
  });
  const meetsLimits = createQualityCheck(ratingStore);
  const admission = createCatalogAdmission({
    films,
    meetsLimits,
    limits: config,
    now,
  });
  const service = createFilmService({
    films,
    directOfferStore,
    directOffers,
    tmdb,
    loader,
    parts,
    admission,
    logger,
    now,
    maxAgeYears: config.maxAgeYears,
  });

  const importer = createGenreImporter({
    tmdb,
    films,
    meetsLimits,
    candidates: createCandidateStore(database, now),
    logger,
  });
  const scheduler = createScheduler({
    importJobs: createImportJobs({
      importer,
      admission,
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
      logger,
    }),
    jobs: createJobStore(database),
    isEnabled: config.tmdbApiKey !== undefined,
    runHousekeeping: () => {
      directOfferStore.deleteExpired();
      films.deleteExpired();
    },
    logger,
    now,
  });

  const router = createRouter({
    films: service,
    refresher: createPartRefresher({
      films,
      service,
      loader,
      parts,
      trailers,
      ratings,
      directOffers,
      logger,
    }),
    cooldown: createCooldown(REFRESH_COOLDOWN_MS, now),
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
