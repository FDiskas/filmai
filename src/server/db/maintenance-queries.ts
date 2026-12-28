import type { Database } from "bun:sqlite";
import { type Clock, DAY_MS } from "../time.ts";
import { DETAILS_MAX_AGE_MS } from "./film-store.ts";

const TRAILER_RETRY_MS = 14 * DAY_MS;
const GAPS_RETRY_MS = 30 * DAY_MS;

/** Ids of catalog films that need work, the newest films first. */
export interface MaintenanceQueries {
  readonly listStaleDetails: () => number[];
  readonly listWithoutTrailer: () => number[];
  readonly listWithGaps: () => number[];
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

  return {
    listStaleDetails: () => listStaleDetails(DETAILS_MAX_AGE_MS),
    listWithoutTrailer: () => listWithoutTrailer(TRAILER_RETRY_MS),
    listWithGaps: () => listWithGaps(GAPS_RETRY_MS),
  };
};
