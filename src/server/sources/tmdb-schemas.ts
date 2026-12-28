import { z } from "zod";

const TmdbProvider = z.object({
  provider_name: z.string(),
  logo_path: z.string().nullish(),
});
export type TmdbProvider = z.infer<typeof TmdbProvider>;

const TmdbRegionProviders = z.object({
  link: z.string().nullish(),
  flatrate: z.array(TmdbProvider).optional(),
  free: z.array(TmdbProvider).optional(),
  ads: z.array(TmdbProvider).optional(),
  rent: z.array(TmdbProvider).optional(),
  buy: z.array(TmdbProvider).optional(),
});
export type TmdbRegionProviders = z.infer<typeof TmdbRegionProviders>;

const TmdbReleaseDates = z.object({
  results: z.array(
    z.object({
      iso_3166_1: z.string(),
      release_dates: z.array(
        z.object({ certification: z.string().nullish(), type: z.number() }),
      ),
    }),
  ),
});
export type TmdbReleaseDates = z.infer<typeof TmdbReleaseDates>;

export const TmdbMovie = z.object({
  id: z.number().int(),
  title: z.string(),
  imdb_id: z.string().nullish(),
  overview: z.string().nullish(),
  release_date: z.string().nullish(),
  runtime: z.number().nullish(),
  popularity: z.number().nullish(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  genres: z.array(z.object({ id: z.number().int() })),
  external_ids: z.object({ imdb_id: z.string().nullish() }).optional(),
  credits: z
    .object({
      cast: z.array(
        z.object({
          id: z.number().int(),
          name: z.string(),
          character: z.string().nullish(),
          profile_path: z.string().nullish(),
          order: z.number().nullish(),
        }),
      ),
    })
    .optional(),
  release_dates: TmdbReleaseDates.optional(),
  "watch/providers": z
    .object({ results: z.record(z.string(), TmdbRegionProviders) })
    .optional(),
});
export type TmdbMovie = z.infer<typeof TmdbMovie>;

export const TmdbMoviePage = z.object({
  total_pages: z.number().int(),
  results: z.array(
    z.object({
      id: z.number().int(),
      title: z.string().default(""),
      original_title: z.string().default(""),
      genre_ids: z.array(z.number().int()).default([]),
    }),
  ),
});
export type TmdbMoviePage = z.infer<typeof TmdbMoviePage>;

export const TmdbRegions = z.object({
  results: z.array(
    z.object({ iso_3166_1: z.string(), english_name: z.string() }),
  ),
});
