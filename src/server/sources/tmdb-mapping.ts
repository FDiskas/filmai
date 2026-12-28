import type { CastMember } from "@shared/film.ts";
import type {
  LoadedFilm,
  OffersByRegion,
  OfferType,
  TmdbOffer,
  TmdbRegionOffers,
} from "../films/film-record.ts";
import { parseImdbId } from "../films/imdb-id.ts";
import type {
  TmdbMovie,
  TmdbProvider,
  TmdbRegionProviders,
  TmdbReleaseDates,
} from "./tmdb-schemas.ts";

const IMAGE_BASE_URL = "https://image.tmdb.org/t/p";
const POSTER_SIZE = "w500";
const BACKDROP_SIZE = "w1280";
const LOGO_SIZE = "w92";
const MAX_CAST_MEMBERS = 15;
const THEATRICAL_RELEASE_TYPE = 3;

const getImageUrl = (
  path: string | null | undefined,
  size: string,
): string | null => (path ? `${IMAGE_BASE_URL}/${size}${path}` : null);

export const getLogoUrl = (path: string | null): string | null =>
  getImageUrl(path, LOGO_SIZE);

const toCast = (movie: TmdbMovie): CastMember[] =>
  (movie.credits?.cast ?? [])
    .toSorted((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))
    .slice(0, MAX_CAST_MEMBERS)
    .map(({ id, name, character, profile_path }) => ({
      id,
      name,
      character: character || null,
      profilePath: profile_path || null,
    }));

const toCertificates = (
  releaseDates: TmdbReleaseDates | undefined,
): Record<string, string> => {
  const certificates: Record<string, string> = {};
  for (const { iso_3166_1: region, release_dates } of releaseDates?.results ?? []) {
    const certified = release_dates.filter(({ certification }) =>
      certification?.trim(),
    );
    const preferred =
      certified.find(({ type }) => type === THEATRICAL_RELEASE_TYPE) ??
      certified[0];
    const certificate = preferred?.certification?.trim();
    if (certificate) certificates[region] = certificate;
  }
  return certificates;
};

const toOffers = (
  providers: readonly TmdbProvider[] | undefined,
  type: OfferType,
): TmdbOffer[] =>
  (providers ?? []).map(({ provider_name, logo_path }) => ({
    name: provider_name,
    type,
    logoPath: logo_path || null,
  }));

const toRegionOffers = (
  filmId: number,
  region: string,
  providers: TmdbRegionProviders,
): TmdbRegionOffers => ({
  link:
    providers.link ||
    `https://www.themoviedb.org/movie/${filmId}/watch?locale=${region}`,
  offers: [
    ...toOffers(providers.flatrate, "subscription"),
    ...toOffers(providers.free, "free"),
    ...toOffers(providers.ads, "free"),
    ...toOffers(providers.rent, "rent"),
    ...toOffers(providers.buy, "buy"),
  ],
});

const toOffersByRegion = (
  movie: TmdbMovie,
): OffersByRegion<TmdbRegionOffers> | null => {
  const providers = movie["watch/providers"];
  if (providers === undefined) return null;
  return Object.fromEntries(
    Object.entries(providers.results).map(([region, regionProviders]) => [
      region,
      toRegionOffers(movie.id, region, regionProviders),
    ]),
  );
};

export const mapTmdbMovie = (movie: TmdbMovie): LoadedFilm => ({
  details: {
    id: movie.id,
    imdbNumber: parseImdbId(movie.external_ids?.imdb_id || movie.imdb_id || ""),
    title: movie.title,
    overview: movie.overview?.trim() || null,
    releaseDate: movie.release_date || null,
    // TMDB sends 0 when it does not know the runtime.
    runtimeMinutes: Math.round(movie.runtime ?? 0) || null,
    popularity: movie.popularity ?? 0,
    genreIds: movie.genres.map(({ id }) => id),
    cast: toCast(movie),
    certificates: toCertificates(movie.release_dates),
    posterUrl: getImageUrl(movie.poster_path, POSTER_SIZE),
    backdropUrl: getImageUrl(movie.backdrop_path, BACKDROP_SIZE),
  },
  offers: toOffersByRegion(movie),
});
