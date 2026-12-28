import type { MaintenanceQueries } from "../db/maintenance-queries.ts";
import type { FilmLoader } from "../films/film-loader.ts";
import type { PartLoader } from "../films/part-loader.ts";
import type { Logger } from "../logger.ts";
import { DAY_MS } from "../time.ts";
import { processEach } from "./process-each.ts";
import type { ScheduledJob } from "./scheduler.ts";

/** KinoCheck allows about 1000 requests per day. The rest is for user requests. */
const MAX_TRAILERS_PER_RUN = 800;

export interface EnrichmentDependencies {
  readonly queries: MaintenanceQueries;
  readonly loader: FilmLoader;
  readonly parts: PartLoader;
  readonly logger: Logger;
}

/**
 * Updates catalog films and loads their trailers and missing parts. It does not load direct
 * links, because their few monthly requests are only for films that a user opens.
 */
export const createEnrichmentJob = ({
  queries,
  loader,
  parts,
  logger,
}: EnrichmentDependencies): ScheduledJob => ({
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
    ]);
    const failure = results.find(({ status }) => status === "rejected");
    if (failure?.status === "rejected") throw failure.reason;
  },
});
