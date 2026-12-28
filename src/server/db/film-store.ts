import type { Database } from "bun:sqlite";
import type {
  FilmDetails,
  FilmGaps,
  LoadedFilm,
  RegionalFilm,
  StoredFilm,
} from "../films/film-record.ts";
import { type Clock, DAY_MS } from "../time.ts";
import {
  type FilmRow,
  type RegionalFilmRow,
  toDetailParameters,
  toRegionalFilm,
  toStoredFilm,
} from "./film-row.ts";

/** Older details are loaded again, because watch providers change often. */
export const DETAILS_MAX_AGE_MS = 7 * DAY_MS;

/** The TMDB terms forbid to keep their data for longer than 6 months. */
export const TMDB_MAX_AGE_MS = 180 * DAY_MS;

/** Tables with rows of a film, in the order in which they can be deleted. */
const FILM_TABLES = [
  { table: "tmdb_offers", idColumn: "film_id" },
  { table: "watchmode_offers", idColumn: "film_id" },
  { table: "films", idColumn: "id" },
] as const;

export interface FilmStore {
  readonly get: (id: number) => StoredFilm | null;
  readonly getInRegion: (id: number, region: string) => RegionalFilm | null;
  readonly listCatalogInRegion: (region: string) => RegionalFilm[];
  /** Films that only a search or a list loaded. */
  readonly listOutsideCatalog: () => StoredFilm[];
  readonly countCatalog: () => number;
  /** Creates or updates the film. Never removes a film from the catalog. */
  readonly save: (film: LoadedFilm) => void;
  readonly addToCatalog: (id: number) => void;
  readonly saveTrailer: (id: number, youtubeId: string | null) => void;
  /** Only fills parts that are still missing. */
  readonly fillGaps: (id: number, gaps: FilmGaps) => void;
  /** Deletes films whose TMDB data could not be updated within the allowed time. */
  readonly deleteExpired: () => void;
}

const REGIONAL_FILMS = `
  SELECT films.*, rating, votes,
    tmdb_offers.offers AS tmdb_offers, watchmode_offers.offers AS watchmode_offers
  FROM films
  LEFT JOIN imdb_ratings ON imdb_ratings.imdb_number = films.imdb_number
  LEFT JOIN tmdb_offers ON tmdb_offers.film_id = films.id AND tmdb_offers.region = $region
  LEFT JOIN watchmode_offers
    ON watchmode_offers.film_id = films.id AND watchmode_offers.region = $region`;

// A missing overview or poster keeps the old value, which can come from Wikipedia.
const UPSERT_DETAILS = `
  INSERT INTO films (
    id, imdb_number, title, overview, release_date, runtime_minutes, popularity,
    genre_ids, cast_members, certificates, poster_url, backdrop_url,
    has_provider_data, details_at
  ) VALUES (
    $id, $imdbNumber, $title, $overview, $releaseDate, $runtimeMinutes, $popularity,
    $genreIds, $cast, $certificates, $posterUrl, $backdropUrl,
    $hasProviderData, $detailsAt
  )
  ON CONFLICT (id) DO UPDATE SET
    imdb_number = excluded.imdb_number,
    title = excluded.title,
    overview = COALESCE(excluded.overview, overview),
    release_date = excluded.release_date,
    runtime_minutes = excluded.runtime_minutes,
    popularity = excluded.popularity,
    genre_ids = excluded.genre_ids,
    cast_members = excluded.cast_members,
    certificates = excluded.certificates,
    poster_url = COALESCE(excluded.poster_url, poster_url),
    backdrop_url = excluded.backdrop_url,
    has_provider_data = MAX(excluded.has_provider_data, has_provider_data),
    details_at = excluded.details_at`;

export const createFilmStore = (database: Database, now: Clock): FilmStore => {
  const select = database.query<FilmRow, [number]>(
    "SELECT * FROM films WHERE id = ?",
  );
  const selectInRegion = database.query<
    RegionalFilmRow,
    { id: number; region: string }
  >(`${REGIONAL_FILMS} WHERE films.id = $id`);
  const selectCatalog = database.query<RegionalFilmRow, { region: string }>(
    `${REGIONAL_FILMS} WHERE is_catalog = 1 ORDER BY release_date DESC, films.id`,
  );
  const selectOutsideCatalog = database.query<FilmRow, []>(
    "SELECT * FROM films WHERE is_catalog = 0",
  );
  const countCatalog = database.query<{ count: number }, []>(
    "SELECT COUNT(*) AS count FROM films WHERE is_catalog = 1",
  );
  const upsertDetails = database.query(UPSERT_DETAILS);
  const deleteOffers = database.query(
    "DELETE FROM tmdb_offers WHERE film_id = ?",
  );
  const insertOffers = database.query(
    "INSERT INTO tmdb_offers (region, film_id, offers) VALUES (?, ?, ?)",
  );
  const addToCatalog = database.query(
    "UPDATE films SET is_catalog = 1 WHERE id = ?",
  );
  const updateTrailer = database.query(
    "UPDATE films SET trailer_youtube_id = ?, trailer_checked_at = ? WHERE id = ?",
  );
  const updateGaps = database.query(
    `UPDATE films SET overview = COALESCE(overview, ?),
       poster_url = COALESCE(poster_url, ?), gaps_checked_at = ? WHERE id = ?`,
  );

  const expiredDeletions = FILM_TABLES.map(({ table, idColumn }) =>
    database.query(
      `DELETE FROM ${table} WHERE ${idColumn} IN (SELECT id FROM films WHERE details_at <= ?)`,
    ),
  );
  const deleteExpired = database.transaction((cutoff: number) => {
    for (const deletion of expiredDeletions) deletion.run(cutoff);
  });

  const saveDetails = (details: FilmDetails, hasProviderData: boolean): void => {
    upsertDetails.run({
      ...toDetailParameters(details),
      hasProviderData: hasProviderData ? 1 : 0,
      detailsAt: now(),
    });
  };

  const save = database.transaction(({ details, offers }: LoadedFilm) => {
    saveDetails(details, offers !== null);
    if (offers === null) return;
    deleteOffers.run(details.id);
    for (const [region, regionOffers] of Object.entries(offers)) {
      insertOffers.run(region, details.id, JSON.stringify(regionOffers));
    }
  });

  return {
    get: (id) => {
      const row = select.get(id);
      return row === null ? null : toStoredFilm(row);
    },
    getInRegion: (id, region) => {
      const row = selectInRegion.get({ id, region });
      return row === null ? null : toRegionalFilm(row);
    },
    listCatalogInRegion: (region) =>
      selectCatalog.all({ region }).map(toRegionalFilm),
    listOutsideCatalog: () => selectOutsideCatalog.all().map(toStoredFilm),
    countCatalog: () => countCatalog.get()?.count ?? 0,
    save: (film) => {
      save(film);
    },
    addToCatalog: (id) => {
      addToCatalog.run(id);
    },
    saveTrailer: (id, youtubeId) => {
      updateTrailer.run(youtubeId, now(), id);
    },
    fillGaps: (id, { overview, posterUrl }) => {
      updateGaps.run(overview, posterUrl, now(), id);
    },
    deleteExpired: () => {
      deleteExpired(now() - TMDB_MAX_AGE_MS);
    },
  };
};
