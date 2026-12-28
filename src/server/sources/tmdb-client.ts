import type { Region } from "@shared/contract.ts";
import type { LoadedFilm } from "../films/film-record.ts";
import { missingKeyError } from "./errors.ts";
import { createHttpClient, type Transport, type HttpClient } from "./http-client.ts";
import { mapTmdbMovie } from "./tmdb-mapping.ts";
import {
  TmdbMovie,
  TmdbMoviePage,
  TmdbRegions,
} from "./tmdb-schemas.ts";

const BASE_URL = "https://api.themoviedb.org/3";
const LANGUAGE = "en-US";
const DETAIL_PARTS = "external_ids,credits,release_dates,watch/providers";
const MAX_ATTEMPTS = 4;
/** TMDB allows about 40 requests per second. */
const RATE_LIMIT = { maxConcurrent: 8, minIntervalMs: 30 };
/** A v4 token is a JWT, which always starts with `{"` in base64. */
const V4_TOKEN_PREFIX = "eyJ";

export type TmdbParameters = Readonly<Record<string, string | number>>;

export interface TmdbClient {
  readonly getFilm: (id: number) => Promise<LoadedFilm>;
  readonly discover: (
    filters: TmdbParameters,
    page: number,
  ) => Promise<TmdbMoviePage>;
  readonly searchByTitle: (query: string) => Promise<TmdbMoviePage>;
  readonly getRegions: () => Promise<Region[]>;
}

const isV4Token = (key: string): boolean => key.startsWith(V4_TOKEN_PREFIX);

export const createTmdbClient = (
  apiKey: string | undefined,
  transport: Transport,
): TmdbClient => {
  const http: HttpClient = createHttpClient(transport, {
    rateLimit: RATE_LIMIT,
    maxAttempts: MAX_ATTEMPTS,
    secrets: apiKey === undefined ? [] : [apiKey],
    headers:
      apiKey !== undefined && isV4Token(apiKey)
        ? { authorization: `Bearer ${apiKey}` }
        : {},
  });

  const getUrl = (path: string, parameters: TmdbParameters): string => {
    if (apiKey === undefined) throw missingKeyError("TMDB_API_KEY");
    const url = new URL(`${BASE_URL}${path}`);
    url.searchParams.set("language", LANGUAGE);
    for (const [name, value] of Object.entries(parameters)) {
      url.searchParams.set(name, String(value));
    }
    if (!isV4Token(apiKey)) url.searchParams.set("api_key", apiKey);
    return url.href;
  };

  return {
    getFilm: async (id) =>
      mapTmdbMovie(
        await http.getJson(
          getUrl(`/movie/${id}`, { append_to_response: DETAIL_PARTS }),
          TmdbMovie,
        ),
      ),
    discover: async (filters, page) =>
      http.getJson(
        getUrl("/discover/movie", {
          ...filters,
          page,
          include_adult: "false",
          include_video: "false",
        }),
        TmdbMoviePage,
      ),
    searchByTitle: async (query) =>
      http.getJson(
        getUrl("/search/movie", { query, page: 1, include_adult: "false" }),
        TmdbMoviePage,
      ),
    getRegions: async () => {
      const { results } = await http.getJson(
        getUrl("/watch/providers/regions", {}),
        TmdbRegions,
      );
      return results
        .map(({ iso_3166_1, english_name }) => ({
          code: iso_3166_1,
          name: english_name,
        }))
        .toSorted((a, b) => a.name.localeCompare(b.name, "en"));
    },
  };
};
