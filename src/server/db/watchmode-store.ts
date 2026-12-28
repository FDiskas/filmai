import type { Database } from "bun:sqlite";
import type { OffersByRegion, WatchmodeOffer } from "../films/film-record.ts";
import { type Clock, DAY_MS } from "../time.ts";

/** The free plan allows to keep Watchmode data for at most 30 days. */
export const WATCHMODE_MAX_AGE_MS = 30 * DAY_MS;

export interface WatchmodeStore {
  readonly hasOffers: (filmId: number, region: string) => boolean;
  readonly save: (
    filmId: number,
    offers: OffersByRegion<readonly WatchmodeOffer[]>,
  ) => void;
  readonly deleteExpired: () => void;
}

export const createWatchmodeStore = (
  database: Database,
  now: Clock,
): WatchmodeStore => {
  const select = database.query<{ film_id: number }, [string, number]>(
    "SELECT film_id FROM watchmode_offers WHERE region = ? AND film_id = ?",
  );
  const deleteFilm = database.query(
    "DELETE FROM watchmode_offers WHERE film_id = ?",
  );
  const insert = database.query(
    "INSERT INTO watchmode_offers (region, film_id, offers, fetched_at) VALUES (?, ?, ?, ?)",
  );
  const deleteExpired = database.query(
    "DELETE FROM watchmode_offers WHERE fetched_at <= ?",
  );
  const save = database.transaction(
    (filmId: number, offers: OffersByRegion<readonly WatchmodeOffer[]>) => {
      deleteFilm.run(filmId);
      for (const [region, regionOffers] of Object.entries(offers)) {
        insert.run(region, filmId, JSON.stringify(regionOffers), now());
      }
    },
  );
  return {
    hasOffers: (filmId, region) => select.get(region, filmId) !== null,
    save: (filmId, offers) => {
      save(filmId, offers);
    },
    deleteExpired: () => {
      deleteExpired.run(now() - WATCHMODE_MAX_AGE_MS);
    },
  };
};
