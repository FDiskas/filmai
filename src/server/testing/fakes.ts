import type { Embedder } from "../films/embedder.ts";
import type { LoadedFilm, RegionalFilm } from "../films/film-record.ts";
import type { Fetch, Transport } from "../sources/http-client.ts";
import type { TmdbMovie } from "../sources/tmdb-schemas.ts";

export const TEST_NOW = Date.UTC(2026, 0, 15);

export const createTmdbMovie = (changes: Partial<TmdbMovie> = {}): TmdbMovie => ({
  id: 603,
  title: "The Matrix",
  imdb_id: "tt0133093",
  overview: "A hacker learns the truth.",
  release_date: "1999-03-31",
  runtime: 136,
  popularity: 80,
  poster_path: "/poster.jpg",
  backdrop_path: "/backdrop.jpg",
  genres: [{ id: 28 }],
  credits: { cast: [{ id: 6384, name: "Keanu Reeves", character: "Neo", order: 0 }] },
  release_dates: {
    results: [{ iso_3166_1: "US", release_dates: [{ certification: "R", type: 3 }] }],
  },
  "watch/providers": {
    results: {
      LT: {
        link: "https://www.themoviedb.org/movie/603/watch?locale=LT",
        flatrate: [{ provider_name: "Netflix", logo_path: "/netflix.jpg" }],
      },
    },
  },
  ...changes,
});

export const createLoadedFilm = (
  changes: Partial<LoadedFilm["details"]> = {},
): LoadedFilm => ({
  details: {
    id: 603,
    imdbNumber: 133093,
    title: "The Matrix",
    overview: "A hacker learns the truth.",
    releaseDate: "1999-03-31",
    runtimeMinutes: 136,
    popularity: 80,
    genreIds: [28],
    cast: [],
    certificates: {},
    posterUrl: null,
    backdropUrl: null,
    ...changes,
  },
  offers: {},
});

export const createRegionalFilm = (
  changes: Partial<RegionalFilm> = {},
): RegionalFilm => ({
  ...createLoadedFilm().details,
  isCatalog: true,
  hasProviderData: true,
  detailsAt: TEST_NOW,
  trailerYoutubeId: null,
  trailerCheckedAt: null,
  gapsCheckedAt: null,
  imdbRating: 8.7,
  imdbVotes: 2_000_000,
  tmdbOffers: null,
  watchmodeOffers: null,
  ...changes,
});

export const fakeEmbedder: Embedder = {
  model: "test-model",
  dimensions: 2,
  embed: async (texts) => texts.map(() => [0.6, 0.8]),
};

export type FakeRoute = (url: URL) => Response | Promise<Response>;

/** Answers by the first route whose key is a part of the URL. Everything else is a 404. */
export const createFakeTransport = (routes: Record<string, FakeRoute>) => {
  const requestedUrls: string[] = [];
  const fetch: Fetch = async (url) => {
    requestedUrls.push(url);
    const route = Object.entries(routes).find(([part]) => url.includes(part));
    return route === undefined
      ? Response.json({ message: "no fake route" }, { status: 404 })
      : route[1](new URL(url));
  };
  const transport: Transport = { fetch, sleep: async () => undefined };
  return { transport, requestedUrls };
};

/** The IMDb dataset with the given `tconst rating votes` lines. */
export const createRatingsResponse = (...lines: string[]): Response => {
  const rows = lines.map((line) => line.replaceAll(" ", "\t"));
  const text = `${["tconst\taverageRating\tnumVotes", ...rows].join("\n")}\n`;
  return new Response(Bun.gzipSync(text), { headers: { etag: '"1"' } });
};
