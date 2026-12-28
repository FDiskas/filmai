import type { Database } from "bun:sqlite";
import type { OffersByRegion, WatchmodeOffer } from "../films/film-record.ts";
import { type Clock, DAY_MS } from "../time.ts";

/** The free plan allows to keep Watchmode data for at most 30 days. */
export const WATCHMODE_MAX_AGE_MS = 30 * DAY_MS;

export interface WatchmodeStore {
  /** False when nothing is stored, or when paid offers were stored without their prices. */
  readonly hasPricedOffers: (filmId: number, region: string) => boolean;
  readonly save: (
    filmId: number,
    offers: OffersByRegion<readonly WatchmodeOffer[]>,
  ) => void;
  readonly deleteExpired: () => void;
}

const isPriceChecked = ({ type, price }: WatchmodeOffer): boolean =>
  (type !== "rent" && type !== "buy") || price !== undefined;

export const createWatchmodeStore = (
  database: Database,
  now: Clock,
): WatchmodeStore => {
  const select = database.query<{ offers: string }, [string, number]>(
    "SELECT offers FROM watchmode_offers WHERE region = ? AND film_id = ?",
  );
  const deleteFilm = database.query(
    "DELETE FROM watchmode_offers WHERE film_id = ?",
  );
  const insert = database.query(
    "INSERT INTO watchmode_offers (region, film_id, offers, fetched_at) VALUES (?, ?, ?, ?)",
  );
  // The offers expire, so the film itself must remember that they were loaded.
  const markChecked = database.query(
    "UPDATE films SET watchmode_checked_at = ? WHERE id = ?",
  );
  const deleteExpired = database.query(
    "DELETE FROM watchmode_offers WHERE fetched_at <= ?",
  );
  const save = database.transaction(
    (filmId: number, offers: OffersByRegion<readonly WatchmodeOffer[]>) => {
      deleteFilm.run(filmId);
      markChecked.run(now(), filmId);
      for (const [region, regionOffers] of Object.entries(offers)) {
        insert.run(region, filmId, JSON.stringify(regionOffers), now());
      }
    },
  );
  return {
    hasPricedOffers: (filmId, region) => {
      const row = select.get(region, filmId);
      if (row === null) return false;
      const offers = JSON.parse(row.offers) as WatchmodeOffer[];
      return offers.every(isPriceChecked);
    },
    save: (filmId, offers) => {
      save(filmId, offers);
    },
    deleteExpired: () => {
      deleteExpired.run(now() - WATCHMODE_MAX_AGE_MS);
    },
  };
};
