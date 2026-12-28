import { z } from "zod";

export const DEFAULT_REGION = "LT";

export const RegionCode = z.string().regex(/^[A-Z]{2}$/);

/** A path of the image proxy of this server, or an absolute Wikimedia URL. */
const ImageUrl = z.string().min(1);

export const CastMember = z.object({
  /** TMDB person id. */
  id: z.number().int(),
  name: z.string(),
  character: z.string().nullable(),
  /** TMDB image path, such as `/abc.jpg`. */
  profilePath: z.string().nullable(),
});
export type CastMember = z.infer<typeof CastMember>;

export const Price = z.object({
  amount: z.number().positive(),
  /** ISO 4217 code, or null when the currency of the region is unknown. */
  currency: z.string().nullable(),
});
export type Price = z.infer<typeof Price>;

export const WatchLink = z.object({
  /** Stable service key: the lower-case service name without punctuation. */
  serviceId: z.string(),
  serviceName: z.string(),
  type: z.enum(["subscription", "free", "rent", "buy"]),
  url: z.url(),
  /** `tmdb` links open the TMDB watch page, `watchmode` links open the film in the service. */
  source: z.enum(["watchmode", "tmdb"]),
  logoUrl: ImageUrl.nullable(),
  /** The lowest known price of a rent or buy offer. TMDB offers have no price. */
  price: Price.nullable(),
});
export type WatchLink = z.infer<typeof WatchLink>;

/**
 * `main` and `old` films belong to the catalog and are split by the server's age limit.
 * `cached` films were only found by search, so they never appear in the catalog.
 */
export const FilmSection = z.enum(["main", "old", "cached"]);
export type FilmSection = z.infer<typeof FilmSection>;

export const Film = z.object({
  /** TMDB film id. */
  id: z.number().int().positive(),
  imdbId: z.string().nullable(),
  title: z.string(),
  section: FilmSection,
  overview: z.string().nullable(),
  /** ISO date `YYYY-MM-DD`. */
  releaseDate: z.string().nullable(),
  runtimeMinutes: z.number().int().nullable(),
  /** The real IMDb rating, never the TMDB rating. */
  imdbRating: z.number().nullable(),
  imdbVotes: z.number().int().nullable(),
  /** Age certificate, such as `PG-13` or `N-13`. */
  ageRating: z.string().nullable(),
  genreIds: z.array(z.number().int()),
  cast: z.array(CastMember),
  posterUrl: ImageUrl.nullable(),
  /** Decorative, so a missing one does not make the film incomplete. */
  backdropUrl: ImageUrl.nullable(),
  trailerYoutubeId: z.string().nullable(),
  popularity: z.number(),
  /** Watch links in the requested region only. */
  watchLinks: z.array(WatchLink),
  /** False when watch data was never loaded, so it is unknown where the film is available. */
  isAvailabilityKnown: z.boolean(),
});
export type Film = z.infer<typeof Film>;

/** The parts that a film page shows and that can be refreshed one by one. */
export const FilmPart = z.enum([
  "imdbRating",
  "ageRating",
  "overview",
  "genres",
  "cast",
  "poster",
  "trailer",
  "watchLinks",
  "runtime",
  "releaseDate",
]);
export type FilmPart = z.infer<typeof FilmPart>;

const isPartMissing: Record<FilmPart, (film: Film) => boolean> = {
  imdbRating: (film) => film.imdbRating === null,
  ageRating: (film) => film.ageRating === null,
  overview: (film) => film.overview === null,
  genres: (film) => film.genreIds.length === 0,
  cast: (film) => film.cast.length === 0,
  poster: (film) => film.posterUrl === null,
  trailer: (film) => film.trailerYoutubeId === null,
  watchLinks: (film) => film.watchLinks.length === 0,
  runtime: (film) => film.runtimeMinutes === null,
  releaseDate: (film) => film.releaseDate === null,
};

export const isFilmPartMissing = (film: Film, part: FilmPart): boolean =>
  isPartMissing[part](film);

export const getMissingFilmParts = (film: Film): FilmPart[] =>
  FilmPart.options.filter((part) => isFilmPartMissing(film, part));

/** A film with unknown availability stays visible, because it is incomplete and not unavailable. */
export const isVisibleInRegion = (film: Film): boolean =>
  film.watchLinks.length > 0 || !film.isAvailabilityKnown;

export const getReleaseYear = (film: Film): number | null =>
  film.releaseDate === null ? null : Number(film.releaseDate.slice(0, 4));
