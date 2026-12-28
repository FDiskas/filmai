import type { Region } from "@shared/contract.ts";
import type { CacheStore } from "../db/cache-store.ts";
import { TMDB_MAX_AGE_MS } from "../db/film-store.ts";
import type { Logger } from "../logger.ts";
import type { TmdbClient } from "../sources/tmdb-client.ts";
import { DAY_MS } from "../time.ts";

const CACHE_KEY = "tmdb-regions";
const MAX_AGE_MS = 30 * DAY_MS;

export interface RegionService {
  readonly list: () => Promise<Region[]>;
}

export interface RegionServiceDependencies {
  readonly tmdb: TmdbClient;
  readonly cache: CacheStore;
  readonly logger: Logger;
}

export const createRegionService = ({
  tmdb,
  cache,
  logger,
}: RegionServiceDependencies): RegionService => ({
  list: async () => {
    const cached = cache.get<Region[]>(CACHE_KEY, MAX_AGE_MS);
    if (cached !== undefined) return cached;
    try {
      const regions = await tmdb.getRegions();
      cache.set(CACHE_KEY, regions);
      return regions;
    } catch (error) {
      const outdated = cache.get<Region[]>(CACHE_KEY, TMDB_MAX_AGE_MS);
      if (outdated === undefined) throw error;
      logger.error("Regions could not be updated", error);
      return outdated;
    }
  },
});
