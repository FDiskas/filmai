import type { MaintenanceQueries } from "../db/maintenance-queries.ts";
import type { FilmLoader } from "../films/film-loader.ts";
import type { PartLoader } from "../films/part-loader.ts";
import type { VectorService } from "../films/vector-service.ts";
import type { Logger } from "../logger.ts";
import { CreditsExhaustedError } from "../sources/credit-budget.ts";
import { getErrorMessage } from "../sources/errors.ts";
import type { WatchmodeClient } from "../sources/watchmode-client.ts";
import { DAY_MS } from "../time.ts";
import { processEach } from "./process-each.ts";
import type { ScheduledJob } from "./scheduler.ts";

/** KinoCheck allows about 1000 requests per day. The rest is for user requests. */
const MAX_TRAILERS_PER_RUN = 800;

const areCreditsExhausted = (error: unknown): boolean =>
  error instanceof CreditsExhaustedError;

export interface EnrichmentDependencies {
  readonly queries: MaintenanceQueries;
  readonly loader: FilmLoader;
  readonly parts: PartLoader;
  readonly vectors: VectorService;
  readonly watchmode: WatchmodeClient;
  readonly logger: Logger;
}

/** Updates catalog films and loads their trailers, vectors, missing parts and direct links. */
export const createEnrichmentJob = ({
  queries,
  loader,
  parts,
  vectors,
  watchmode,
  logger,
}: EnrichmentDependencies): ScheduledJob => {
  const loadWatchmodeOffers = async (signal: AbortSignal): Promise<void> => {
    if (!watchmode.isConfigured) return;
    try {
      const planRegions = await watchmode.getPlanRegions("scheduled");
      if (planRegions.length === 0) return;
      await processEach(
        queries.listForWatchmode(),
        (id) => parts.loadWatchmodeOffers(id, "scheduled"),
        { signal, logger, isFatal: areCreditsExhausted },
      );
    } catch (error) {
      if (!areCreditsExhausted(error)) throw error;
      logger.info(getErrorMessage(error));
    }
  };

  return {
    name: "enrichment",
    intervalMs: DAY_MS,
    run: async (signal) => {
      const context = { signal, logger };
      const results = await Promise.allSettled([
        processEach(queries.listStaleDetails(), loader.reload, context),
        processEach(
          queries.listWithoutTrailer().slice(0, MAX_TRAILERS_PER_RUN),
          parts.loadTrailer,
          context,
        ),
        processEach(queries.listWithGaps(), parts.fillGaps, context),
        loadWatchmodeOffers(signal),
      ]);
      await vectors.ensure(queries.listCatalogIds(), signal);
      const failure = results.find(({ status }) => status === "rejected");
      if (failure?.status === "rejected") throw failure.reason;
    },
  };
};
