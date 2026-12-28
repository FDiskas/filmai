import { EXCLUDED_GENRE_IDS } from "@shared/genres.ts";
import { getMainCatalogStartDate, toIsoDate } from "../time.ts";
import type { SelectionRule } from "./genre-importer.ts";

const MAIN_FILMS_PER_GENRE = 30;
const MAIN_MIN_IMDB_VOTES = 5000;
const MAIN_MIN_TMDB_VOTES = 50;

const OLD_FILMS_PER_GENRE = 20;
const OLD_MIN_IMDB_RATING = 7.5;
const OLD_MIN_IMDB_VOTES = 50_000;
const OLD_MIN_TMDB_VOTES = 500;

/** TMDB and IMDb ratings differ, so the TMDB filter is less strict than the real IMDb check. */
const TMDB_RATING_TOLERANCE = 1;

const WITHOUT_GENRES = EXCLUDED_GENRE_IDS.join(",");

export interface CatalogLimits {
  readonly maxAgeYears: number;
  readonly minMainRating: number;
}

export const createMainRule = (
  { maxAgeYears, minMainRating }: CatalogLimits,
  now: number,
): SelectionRule => ({
  filters: {
    sort_by: "primary_release_date.desc",
    "primary_release_date.gte": getMainCatalogStartDate(now, maxAgeYears),
    "primary_release_date.lte": toIsoDate(now),
    "vote_average.gte": minMainRating - TMDB_RATING_TOLERANCE,
    "vote_count.gte": MAIN_MIN_TMDB_VOTES,
    without_genres: WITHOUT_GENRES,
  },
  minImdbRating: minMainRating,
  minImdbVotes: MAIN_MIN_IMDB_VOTES,
  filmCount: MAIN_FILMS_PER_GENRE,
  catalogFilms: "include",
});

const getLastOldDate = (now: number, maxAgeYears: number): string => {
  const date = new Date(getMainCatalogStartDate(now, maxAgeYears));
  date.setUTCDate(date.getUTCDate() - 1);
  return toIsoDate(date.getTime());
};

export const createOldRule = (
  { maxAgeYears }: CatalogLimits,
  now: number,
): SelectionRule => ({
  filters: {
    sort_by: "vote_count.desc",
    "primary_release_date.lte": getLastOldDate(now, maxAgeYears),
    "vote_average.gte": OLD_MIN_IMDB_RATING - TMDB_RATING_TOLERANCE,
    "vote_count.gte": OLD_MIN_TMDB_VOTES,
    without_genres: WITHOUT_GENRES,
  },
  minImdbRating: OLD_MIN_IMDB_RATING,
  minImdbVotes: OLD_MIN_IMDB_VOTES,
  filmCount: OLD_FILMS_PER_GENRE,
  catalogFilms: "skip",
});
