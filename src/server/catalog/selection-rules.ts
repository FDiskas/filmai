import { EXCLUDED_GENRE_IDS } from "@shared/genres.ts";
import { getMainCatalogStartDate, toIsoDate } from "../time.ts";
import type { SelectionRule } from "./genre-importer.ts";
import type { QualityLimits } from "./quality-check.ts";

const MAIN_FILMS_PER_GENRE = 30;
const MAIN_MIN_IMDB_VOTES = 5000;
const MAIN_MIN_TMDB_VOTES = 50;

const BACKFILL_FILMS_PER_GENRE_AND_YEAR = 5;
/** Films with fewer TMDB votes rarely have enough IMDb votes, and every check costs a request. */
const BACKFILL_MIN_TMDB_VOTES = 200;

const OLD_FILMS_PER_GENRE = 20;
const OLD_MIN_TMDB_VOTES = 500;
const OLD_QUALITY_LIMITS: QualityLimits = {
  minImdbRating: 7.5,
  minImdbVotes: 50_000,
};

/** TMDB and IMDb ratings differ, so the TMDB filter is less strict than the real IMDb check. */
const TMDB_RATING_TOLERANCE = 1;

const WITHOUT_GENRES = EXCLUDED_GENRE_IDS.join(",");

export interface CatalogLimits {
  readonly maxAgeYears: number;
  readonly minMainRating: number;
}

export interface YearRule {
  readonly year: number;
  readonly rule: SelectionRule;
}

const getMainQualityLimits = ({ minMainRating }: CatalogLimits): QualityLimits => ({
  minImdbRating: minMainRating,
  minImdbVotes: MAIN_MIN_IMDB_VOTES,
});

/** Null for a film that is not released yet or has no release date. */
export const getQualityLimits = (
  releaseDate: string | null,
  limits: CatalogLimits,
  now: number,
): QualityLimits | null => {
  if (releaseDate === null || releaseDate > toIsoDate(now)) return null;
  return releaseDate < getMainCatalogStartDate(now, limits.maxAgeYears)
    ? OLD_QUALITY_LIMITS
    : getMainQualityLimits(limits);
};

export const createMainRule = (
  limits: CatalogLimits,
  now: number,
): SelectionRule => ({
  ...getMainQualityLimits(limits),
  filters: {
    sort_by: "primary_release_date.desc",
    "primary_release_date.gte": getMainCatalogStartDate(now, limits.maxAgeYears),
    "primary_release_date.lte": toIsoDate(now),
    "vote_average.gte": limits.minMainRating - TMDB_RATING_TOLERANCE,
    "vote_count.gte": MAIN_MIN_TMDB_VOTES,
    without_genres: WITHOUT_GENRES,
  },
  filmCount: MAIN_FILMS_PER_GENRE,
  catalogFilms: "include",
});

const getYear = (isoDate: string): number => Number(isoDate.slice(0, 4));

/**
 * One rule for the most popular films of each release year in the main catalog. The main rule
 * stops at the newest films, so it alone never reaches the older years.
 */
export const createBackfillRules = (
  limits: CatalogLimits,
  now: number,
): YearRule[] => {
  const startDate = getMainCatalogStartDate(now, limits.maxAgeYears);
  const today = toIsoDate(now);
  const firstYear = getYear(startDate);
  const lastYear = getYear(today);

  const createYearRule = (year: number): YearRule => ({
    year,
    rule: {
      ...getMainQualityLimits(limits),
      filters: {
        sort_by: "vote_count.desc",
        "primary_release_date.gte": year === firstYear ? startDate : `${year}-01-01`,
        "primary_release_date.lte": year === lastYear ? today : `${year}-12-31`,
        "vote_average.gte": limits.minMainRating - TMDB_RATING_TOLERANCE,
        "vote_count.gte": BACKFILL_MIN_TMDB_VOTES,
        without_genres: WITHOUT_GENRES,
      },
      filmCount: BACKFILL_FILMS_PER_GENRE_AND_YEAR,
      catalogFilms: "include",
    },
  });

  return Array.from({ length: lastYear - firstYear + 1 }, (_, index) =>
    createYearRule(firstYear + index),
  );
};

const getLastOldDate = (now: number, maxAgeYears: number): string => {
  const date = new Date(getMainCatalogStartDate(now, maxAgeYears));
  date.setUTCDate(date.getUTCDate() - 1);
  return toIsoDate(date.getTime());
};

export const createOldRule = (
  { maxAgeYears }: CatalogLimits,
  now: number,
): SelectionRule => ({
  ...OLD_QUALITY_LIMITS,
  filters: {
    sort_by: "vote_count.desc",
    "primary_release_date.lte": getLastOldDate(now, maxAgeYears),
    "vote_average.gte": OLD_QUALITY_LIMITS.minImdbRating - TMDB_RATING_TOLERANCE,
    "vote_count.gte": OLD_MIN_TMDB_VOTES,
    without_genres: WITHOUT_GENRES,
  },
  filmCount: OLD_FILMS_PER_GENRE,
  catalogFilms: "skip",
});
