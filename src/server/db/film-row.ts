import type { CastMember } from "@shared/film.ts";
import type {
  FilmDetails,
  RegionalFilm,
  StoredFilm,
  TmdbRegionOffers,
  WatchmodeOffer,
} from "../films/film-record.ts";

export interface FilmRow {
  readonly id: number;
  readonly imdb_number: number | null;
  readonly is_catalog: number;
  readonly title: string;
  readonly overview: string | null;
  readonly release_date: string | null;
  readonly runtime_minutes: number | null;
  readonly popularity: number;
  readonly genre_ids: string;
  readonly cast_members: string;
  readonly certificates: string;
  readonly poster_url: string | null;
  readonly backdrop_url: string | null;
  readonly has_provider_data: number;
  readonly details_at: number;
  readonly trailer_youtube_id: string | null;
  readonly trailer_checked_at: number | null;
  readonly gaps_checked_at: number | null;
}

export interface RegionalFilmRow extends FilmRow {
  readonly rating: number | null;
  readonly votes: number | null;
  readonly tmdb_offers: string | null;
  readonly watchmode_offers: string | null;
}

export const toStoredFilm = (row: FilmRow): StoredFilm => ({
  id: row.id,
  imdbNumber: row.imdb_number,
  isCatalog: row.is_catalog === 1,
  title: row.title,
  overview: row.overview,
  releaseDate: row.release_date,
  runtimeMinutes: row.runtime_minutes,
  popularity: row.popularity,
  genreIds: JSON.parse(row.genre_ids) as number[],
  cast: JSON.parse(row.cast_members) as CastMember[],
  certificates: JSON.parse(row.certificates) as Record<string, string>,
  posterUrl: row.poster_url,
  backdropUrl: row.backdrop_url,
  hasProviderData: row.has_provider_data === 1,
  detailsAt: row.details_at,
  trailerYoutubeId: row.trailer_youtube_id,
  trailerCheckedAt: row.trailer_checked_at,
  gapsCheckedAt: row.gaps_checked_at,
});

export const toRegionalFilm = (row: RegionalFilmRow): RegionalFilm => ({
  ...toStoredFilm(row),
  imdbRating: row.rating,
  imdbVotes: row.votes,
  tmdbOffers:
    row.tmdb_offers === null
      ? null
      : (JSON.parse(row.tmdb_offers) as TmdbRegionOffers),
  watchmodeOffers:
    row.watchmode_offers === null
      ? null
      : (JSON.parse(row.watchmode_offers) as WatchmodeOffer[]),
});

export const toDetailParameters = (details: FilmDetails) => ({
  id: details.id,
  imdbNumber: details.imdbNumber,
  title: details.title,
  overview: details.overview,
  releaseDate: details.releaseDate,
  runtimeMinutes: details.runtimeMinutes,
  popularity: details.popularity,
  genreIds: JSON.stringify(details.genreIds),
  cast: JSON.stringify(details.cast),
  certificates: JSON.stringify(details.certificates),
  posterUrl: details.posterUrl,
  backdropUrl: details.backdropUrl,
});
