import type { Database } from "bun:sqlite";
import type { DirectOffers } from "../sources/direct-offers.ts";
import { type Clock, DAY_MS } from "../time.ts";

/** Saves requests, and the free Watchmode plan forbids to keep its data for longer. */
const MAX_AGE_MS = 30 * DAY_MS;

/** After this time, a film with offers of the fallback asks the better source again. */
const TEMPORARY_MAX_AGE_MS = DAY_MS;

export interface DirectOfferStore {
  /** True for films without offers too, so that they are not requested again and again. */
  readonly isLoaded: (filmId: number) => boolean;
  readonly save: (filmId: number, offers: DirectOffers) => void;
  /** Saves offers for a short time, because the better source failed. */
  readonly saveTemporary: (filmId: number, offers: DirectOffers) => void;
  readonly deleteExpired: () => void;
}

export const createDirectOfferStore = (
  database: Database,
  now: Clock,
): DirectOfferStore => {
  const selectLoaded = database.query<{ id: number }, [number, number]>(
    "SELECT id FROM films WHERE id = ? AND direct_offers_checked_at > ?",
  );
  const deleteFilm = database.query("DELETE FROM direct_offers WHERE film_id = ?");
  const insert = database.query(
    "INSERT INTO direct_offers (region, film_id, offers, fetched_at) VALUES (?, ?, ?, ?)",
  );
  const markChecked = database.query(
    "UPDATE films SET direct_offers_checked_at = ? WHERE id = ?",
  );
  const deleteExpired = database.query("DELETE FROM direct_offers WHERE fetched_at <= ?");
  const replaceOffers = database.transaction(
    (filmId: number, offers: DirectOffers, checkedAt: number) => {
      deleteFilm.run(filmId);
      markChecked.run(checkedAt, filmId);
      for (const [region, regionOffers] of Object.entries(offers)) {
        insert.run(region, filmId, JSON.stringify(regionOffers), now());
      }
    },
  );
  const getExpiryCutoff = (): number => now() - MAX_AGE_MS;

  return {
    isLoaded: (filmId) => selectLoaded.get(filmId, getExpiryCutoff()) !== null,
    save: (filmId, offers) => {
      replaceOffers(filmId, offers, now());
    },
    saveTemporary: (filmId, offers) => {
      replaceOffers(filmId, offers, now() - MAX_AGE_MS + TEMPORARY_MAX_AGE_MS);
    },
    deleteExpired: () => {
      deleteExpired.run(getExpiryCutoff());
    },
  };
};
