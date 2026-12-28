import type { Film, FilmSection } from "@shared/film.ts";
import { toProxyUrl } from "../sources/tmdb-images.ts";
import type { RegionalFilm, StoredFilm } from "./film-record.ts";
import { formatImdbId } from "./imdb-id.ts";
import { mergeWatchLinks } from "./watch-links.ts";

const FALLBACK_CERTIFICATE_REGIONS = ["US", "GB"];

export interface FilmViewOptions {
  readonly region: string;
  /** Films released before this ISO date are `old`. */
  readonly mainCatalogStartDate: string;
}

const getSection = (
  { isCatalog, releaseDate }: StoredFilm,
  mainCatalogStartDate: string,
): FilmSection => {
  if (!isCatalog) return "cached";
  return releaseDate !== null && releaseDate < mainCatalogStartDate
    ? "old"
    : "main";
};

const getAgeRating = (
  certificates: StoredFilm["certificates"],
  region: string,
): string | null => {
  const certifiedRegion = [region, ...FALLBACK_CERTIFICATE_REGIONS].find(
    (candidate) => certificates[candidate] !== undefined,
  );
  return certifiedRegion === undefined
    ? null
    : (certificates[certifiedRegion] ?? null);
};

export const toFilm = (
  film: RegionalFilm,
  { region, mainCatalogStartDate }: FilmViewOptions,
): Film => ({
  id: film.id,
  imdbId: film.imdbNumber === null ? null : formatImdbId(film.imdbNumber),
  title: film.title,
  section: getSection(film, mainCatalogStartDate),
  overview: film.overview,
  releaseDate: film.releaseDate,
  runtimeMinutes: film.runtimeMinutes,
  imdbRating: film.imdbRating,
  imdbVotes: film.imdbVotes,
  ageRating: getAgeRating(film.certificates, region),
  genreIds: [...film.genreIds],
  cast: [...film.cast],
  posterUrl: toProxyUrl(film.posterUrl),
  backdropUrl: toProxyUrl(film.backdropUrl),
  trailerYoutubeId: film.trailerYoutubeId,
  popularity: film.popularity,
  watchLinks: mergeWatchLinks(film, region),
  isAvailabilityKnown: film.hasProviderData || film.watchmodeOffers !== null,
});
