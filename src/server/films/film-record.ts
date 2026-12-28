import type { CastMember, Price, WatchLink } from "@shared/film.ts";

export type OfferType = WatchLink["type"];

export interface TmdbOffer {
  readonly name: string;
  readonly type: OfferType;
  readonly logoPath: string | null;
}

export interface TmdbRegionOffers {
  /** TMDB watch page of the film in this region. */
  readonly link: string;
  readonly offers: readonly TmdbOffer[];
}

/** An offer with a link that opens the film in the service. */
export interface DirectOffer {
  readonly name: string;
  readonly type: OfferType;
  readonly url: string;
  readonly price: Price | null;
}

export type OffersByRegion<Offers> = Readonly<Record<string, Offers>>;

/** The part of a film that one TMDB details call gives. */
export interface FilmDetails {
  readonly id: number;
  readonly imdbNumber: number | null;
  readonly title: string;
  readonly overview: string | null;
  readonly releaseDate: string | null;
  readonly runtimeMinutes: number | null;
  readonly popularity: number;
  readonly genreIds: readonly number[];
  readonly cast: readonly CastMember[];
  /** Age certificates by region code. */
  readonly certificates: Readonly<Record<string, string>>;
  readonly posterUrl: string | null;
  readonly backdropUrl: string | null;
}

export interface LoadedFilm {
  readonly details: FilmDetails;
  /** Null when TMDB did not send provider data. */
  readonly offers: OffersByRegion<TmdbRegionOffers> | null;
}

export interface StoredFilm extends FilmDetails {
  readonly isCatalog: boolean;
  readonly hasProviderData: boolean;
  readonly detailsAt: number;
  readonly trailerYoutubeId: string | null;
  readonly trailerCheckedAt: number | null;
  readonly gapsCheckedAt: number | null;
}

/** A stored film with its rating and its offers in one region. */
export interface RegionalFilm extends StoredFilm {
  readonly imdbRating: number | null;
  readonly imdbVotes: number | null;
  readonly tmdbOffers: TmdbRegionOffers | null;
  /** Null when no offers were loaded for this region or they are expired. */
  readonly directOffers: readonly DirectOffer[] | null;
}

/** Parts that Wikipedia and Commons can fill. */
export interface FilmGaps {
  readonly overview: string | null;
  readonly posterUrl: string | null;
}
