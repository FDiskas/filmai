import { z } from "zod";
import type { CacheStore } from "../db/cache-store.ts";
import { type Clock, DAY_MS, HOUR_MS } from "../time.ts";
import type { CreditBudget } from "./credit-budget.ts";
import type { DirectOfferSource } from "./direct-offers.ts";
import { isNotFound } from "./errors.ts";
import { createHttpClient, type Transport } from "./http-client.ts";
import { readQuota } from "./quota-headers.ts";
import { mapWatchmodeSources, WatchmodeSources } from "./watchmode-mapping.ts";

const BASE_URL = "https://api.watchmode.com/v1";
/** The free plan allows 120 requests per minute. */
const RATE_LIMIT = { maxConcurrent: 2, minIntervalMs: 600 };
/** Retries could cost more credits, so a failed request waits for the next import. */
const MAX_ATTEMPTS = 1;
const REGIONS_COST = 1;
/** A TMDB id costs one more credit than a Watchmode id. */
const SOURCES_COST = 2;
const REGIONS_MAX_AGE_MS = 7 * DAY_MS;
const REGIONS_CACHE_KEY = "watchmode-plan-regions";
const STATUS_INTERVAL_MS = HOUR_MS;
const QUOTA_HEADERS = { quota: "x-account-quota", used: "x-account-quota-used" };

const WatchmodeRegions = z.array(
  z.object({ country: z.string(), plan_enabled: z.boolean() }),
);
const WatchmodeStatus = z.object({
  quota: z.number().int(),
  quotaUsed: z.number().int(),
});

export interface WatchmodeDependencies {
  readonly transport: Transport;
  readonly cache: CacheStore;
  readonly budget: CreditBudget;
  readonly now: Clock;
}

const UNCONFIGURED_CLIENT: DirectOfferSource = {
  isConfigured: false,
  getOffers: async () => ({}),
};

export const createWatchmodeClient = (
  apiKey: string | undefined,
  { transport, cache, budget, now }: WatchmodeDependencies,
): DirectOfferSource => {
  if (apiKey === undefined) return UNCONFIGURED_CLIENT;

  let lastStatusAt = Number.NEGATIVE_INFINITY;
  const http = createHttpClient(transport, {
    rateLimit: RATE_LIMIT,
    maxAttempts: MAX_ATTEMPTS,
    headers: { "x-api-key": apiKey },
    secrets: [apiKey],
    onResponse: ({ headers }) => {
      const account = readQuota(headers, QUOTA_HEADERS);
      if (account !== null) budget.syncAccount(account);
    },
  });

  // The billing month can start on any day, so the free status call shows if there are new credits.
  const syncStatus = async (): Promise<void> => {
    if (now() - lastStatusAt < STATUS_INTERVAL_MS) return;
    lastStatusAt = now();
    const status = await http.getJson(`${BASE_URL}/status/`, WatchmodeStatus);
    budget.syncAccount({ quota: status.quota, used: status.quotaUsed });
  };

  const spend = async (credits: number) => {
    if (!budget.canSpend(credits)) await syncStatus();
    budget.spend(credits);
  };

  /** The free plan gives data for a few countries only. */
  const getPlanRegions = async (): Promise<string[]> => {
    const cached = cache.get<string[]>(REGIONS_CACHE_KEY, REGIONS_MAX_AGE_MS);
    if (cached !== undefined) return cached;
    await spend(REGIONS_COST);
    const regions = await http.getJson(`${BASE_URL}/regions/`, WatchmodeRegions);
    const planRegions = regions
      .filter(({ plan_enabled }) => plan_enabled)
      .map(({ country }) => country);
    cache.set(REGIONS_CACHE_KEY, planRegions);
    return planRegions;
  };

  return {
    isConfigured: true,
    getOffers: async (filmId) => {
      const regions = await getPlanRegions();
      if (regions.length === 0) return {};
      await spend(SOURCES_COST);
      const url = `${BASE_URL}/title/movie-${filmId}/sources/?regions=${regions.join(",")}`;
      try {
        const sources = await http.getJson(url, WatchmodeSources);
        return mapWatchmodeSources(sources, regions);
      } catch (error) {
        if (isNotFound(error)) return mapWatchmodeSources([], regions);
        throw error;
      }
    },
  };
};
