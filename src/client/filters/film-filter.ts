import { type Film, getReleaseYear } from "@shared/film";

export interface FilmFilter {
  readonly minImdbRating: number | null;
  readonly genreId: number | null;
  readonly yearFrom: number | null;
  readonly yearTo: number | null;
  readonly maxRuntimeMinutes: number | null;
  readonly serviceId: string | null;
  readonly actorId: number | null;
}

type FilterRule = (film: Film) => boolean;

const isAtLeast = (value: number | null, min: number): boolean =>
  value !== null && value >= min;
const isAtMost = (value: number | null, max: number): boolean =>
  value !== null && value <= max;

const ruleFactories: {
  [Key in keyof FilmFilter]: (value: NonNullable<FilmFilter[Key]>) => FilterRule;
} = {
  minImdbRating: (min) => (film) => isAtLeast(film.imdbRating, min),
  genreId: (id) => (film) => film.genreIds.includes(id),
  yearFrom: (year) => (film) => isAtLeast(getReleaseYear(film), year),
  yearTo: (year) => (film) => isAtMost(getReleaseYear(film), year),
  maxRuntimeMinutes: (max) => (film) => isAtMost(film.runtimeMinutes, max),
  serviceId: (id) => (film) =>
    film.watchLinks.some(({ serviceId }) => serviceId === id),
  actorId: (id) => (film) => film.cast.some((actor) => actor.id === id),
};

const createRule = <Key extends keyof FilmFilter>(
  key: Key,
  value: FilmFilter[Key],
): FilterRule[] => (value === null ? [] : [ruleFactories[key](value)]);

const FILTER_KEYS = Object.keys(ruleFactories) as (keyof FilmFilter)[];

export const countActiveFilters = (filter: FilmFilter): number =>
  FILTER_KEYS.filter((key) => filter[key] !== null).length;

export const filterFilms = (
  films: readonly Film[],
  filter: FilmFilter,
): Film[] => {
  const rules = FILTER_KEYS.flatMap((key) => createRule(key, filter[key]));
  return films.filter((film) => rules.every((matches) => matches(film)));
};

const normalizeTitle = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export const findFilmsByTitle = (
  films: readonly Film[],
  query: string,
): Film[] => {
  const normalizedQuery = normalizeTitle(query.trim());
  if (normalizedQuery === "") return [];
  return films.filter((film) =>
    normalizeTitle(film.title).includes(normalizedQuery),
  );
};
