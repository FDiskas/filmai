import type { Database } from "bun:sqlite";
import { type Clock, DAY_MS } from "../time.ts";
import { DETAILS_MAX_AGE_MS } from "./film-store.ts";

const TRAILER_RETRY_MS = 14 * DAY_MS;
const GAPS_RETRY_MS = 30 * DAY_MS;
/** Leaves time to refresh Watchmode data before it must be deleted after 30 days. */
const WATCHMODE_REFRESH_MS = 26 * DAY_MS;

/** Ids of catalog films that need work, the newest films first. */
export interface MaintenanceQueries {
  readonly listCatalogIds: () => number[];
  readonly listStaleDetails: () => number[];
  readonly listWithoutTrailer: () => number[];
  readonly listWithGaps: () => number[];
  readonly listForWatchmode: () => number[];
}

export const createMaintenanceQueries = (
  database: Database,
  now: Clock,
): MaintenanceQueries => {
  const createIdQuery = (condition: string) => {
    const query = database.query<{ id: number }, { checkedBefore: number }>(
      `SELECT id FROM films WHERE is_catalog = 1 AND ${condition}
       ORDER BY release_date DESC, id`,
    );
    return (maxAgeMs: number): number[] =>
      query.all({ checkedBefore: now() - maxAgeMs }).map(({ id }) => id);
  };

  const listAll = createIdQuery("$checkedBefore IS NOT NULL");
  const listStaleDetails = createIdQuery("details_at <= $checkedBefore");
  const listWithoutTrailer = createIdQuery(
    `trailer_youtube_id IS NULL
     AND (trailer_checked_at IS NULL OR trailer_checked_at <= $checkedBefore)`,
  );
  const listWithGaps = createIdQuery(
    `(overview IS NULL OR poster_url IS NULL)
     AND (gaps_checked_at IS NULL OR gaps_checked_at <= $checkedBefore)`,
  );
  const listForWatchmode = createIdQuery(
    `NOT EXISTS (SELECT 1 FROM watchmode_offers
       WHERE film_id = films.id AND fetched_at > $checkedBefore)`,
  );

  return {
    listCatalogIds: () => listAll(0),
    listStaleDetails: () => listStaleDetails(DETAILS_MAX_AGE_MS),
    listWithoutTrailer: () => listWithoutTrailer(TRAILER_RETRY_MS),
    listWithGaps: () => listWithGaps(GAPS_RETRY_MS),
    listForWatchmode: () => listForWatchmode(WATCHMODE_REFRESH_MS),
  };
};
