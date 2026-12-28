import type { CreditBudget } from "./credit-budget.ts";
import type { DirectOfferSource } from "./direct-offers.ts";
import { isNotFound } from "./errors.ts";
import { createHttpClient, type Transport } from "./http-client.ts";
import { readQuota } from "./quota-headers.ts";
import {
  mapStreamingAvailability,
  StreamingAvailabilityShow,
} from "./streaming-availability-mapping.ts";

const BASE_URL = "https://api.movieofthenight.com/v4";
const RATE_LIMIT = { maxConcurrent: 2, minIntervalMs: 250 };
/** Every request counts, so a failed one is not repeated. */
const MAX_ATTEMPTS = 1;
const REQUEST_COST = 1;
const QUOTA_HEADERS = { quota: "x-quota-granted", used: "x-quota-used" };

export interface StreamingAvailabilityDependencies {
  readonly transport: Transport;
  readonly budget: CreditBudget;
}

const UNCONFIGURED_CLIENT: DirectOfferSource = {
  isConfigured: false,
  getOffers: async () => ({}),
};

/** One request gives the offers of a film in all countries. */
export const createStreamingAvailabilityClient = (
  apiKey: string | undefined,
  { transport, budget }: StreamingAvailabilityDependencies,
): DirectOfferSource => {
  if (apiKey === undefined) return UNCONFIGURED_CLIENT;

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

  return {
    isConfigured: true,
    getOffers: async (filmId) => {
      budget.spend(REQUEST_COST);
      try {
        const show = await http.getJson(
          `${BASE_URL}/shows/movie/${filmId}`,
          StreamingAvailabilityShow,
        );
        return mapStreamingAvailability(show);
      } catch (error) {
        if (isNotFound(error)) return {};
        throw error;
      }
    },
  };
};
