import type { Database } from "bun:sqlite";
import { type Clock, DAY_MS } from "../time.ts";
import { DETAILS_MAX_AGE_MS } from "./film-store.ts";

const TRAILER_RETRY_MS = 14 * DAY_MS;
const GAPS_RETRY_MS = 30 * DAY_MS;
/** Leaves time to refresh Watchmode data before it must be deleted after 30 days. */
const WATCHMODE_REFRESH_MS = 26 * DAY_MS;

/** Ids of catalog films that need work, the newest films first. */
export interface MaintenanceQueries {
  readonly listStaleDetails: () => number[];
  readonly listWithoutTrailer: () => number[];
  readonly listWithGaps: () => number[];
  /**
   * Films that were never loaded, and films that a region would lose without their Watchmode
   * offers. All other films get new offers when a user opens them.
   */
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
    `(watchmode_checked_at IS NULL
       OR watchmode_checked_at <= $checkedBefore AND EXISTS (
         SELECT 1 FROM watchmode_offers
         WHERE film_id = films.id AND offers <> '[]' AND NOT EXISTS (
           SELECT 1 FROM tmdb_offers
           WHERE film_id = films.id AND region = watchmode_offers.region)))`,
  );

  return {
    listStaleDetails: () => listStaleDetails(DETAILS_MAX_AGE_MS),
    listWithoutTrailer: () => listWithoutTrailer(TRAILER_RETRY_MS),
    listWithGaps: () => listWithGaps(GAPS_RETRY_MS),
    listForWatchmode: () => listForWatchmode(WATCHMODE_REFRESH_MS),
  };
};
