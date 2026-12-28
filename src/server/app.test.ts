import { describe, expect, test } from "bun:test";
import { createRouterClient } from "@orpc/server";
import { createApp } from "./app.ts";
import { parseConfig } from "./config.ts";
import { openMemoryDatabase } from "./db/database.ts";
import { silentLogger } from "./logger.ts";
import { createErrorInterceptor } from "./rpc/errors.ts";
import type { TmdbMovie } from "./sources/tmdb-schemas.ts";
import {
  createFakeTransport,
  createRatingsResponse,
  createTmdbMovie,
  type FakeRoute,
  TEST_NOW,
} from "./testing/fakes.ts";

const createMovie = (id: number, changes: Partial<TmdbMovie> = {}): TmdbMovie =>
  createTmdbMovie({ id, imdb_id: `tt000000${id}`, ...changes });

const MOVIES: Record<string, TmdbMovie> = {
  1: createMovie(1, { release_date: "2025-05-01" }),
  2: createMovie(2, { release_date: "1995-05-01" }),
  3: createMovie(3, { runtime: 20 }),
  4: createMovie(4, { genres: [{ id: 99 }] }),
  5: createMovie(5, { "watch/providers": { results: {} } }),
  7: createMovie(7, { release_date: "2010-07-15" }),
};
const toPage = (...ids: number[]) =>
  Response.json({ total_pages: 1, results: ids.map((id) => ({ id })) });

const createTestApp = (
  routes: Record<string, FakeRoute> = {},
  environment: Record<string, string> = { TMDB_API_KEY: "tmdb-secret" },
) => {
  const { transport, requestedUrls } = createFakeTransport({
    "title.ratings": () =>
      createRatingsResponse(
        "tt0000001 7.4 9000",
        "tt0000002 8.1 90000",
        "tt0000003 9.0 90000",
        "tt0000005 6.9 90000",
        "tt0000007 8.8 90000",
      ),
    "/discover/movie": (url) =>
      url.searchParams.has("primary_release_date.gte") ? toPage(1, 3, 4, 5) : toPage(2),
    "/search/movie": () => toPage(1, 3, 4, 5, 6),
    "/3/movie/": (url) => {
      const movie = MOVIES[url.pathname.split("/").at(-1) ?? ""];
      return movie === undefined
        ? Response.json({ status_message: "Not found at TMDB." }, { status: 404 })
        : Response.json(movie);
    },
    kinocheck: () => Response.json({ trailer: { youtube_video_id: "abc" } }),
    ...routes,
  });
  const { router, scheduler } = createApp({
    config: parseConfig(environment),
    database: openMemoryDatabase(),
    transport,
    logger: silentLogger,
    now: () => TEST_NOW,
  });
  const client = createRouterClient(router, {
    interceptors: [createErrorInterceptor(silentLogger)],
  });
  return { client, scheduler, requestedUrls };
};

describe("import", () => {
  test("adds matching films with rating, trailer and section", async () => {
    const { client, scheduler } = createTestApp();
    await scheduler.runDueJobs();
    const { films } = await client.catalog.list({ region: "LT" });
    expect(films.map(({ id, section }) => [id, section])).toEqual([
      [1, "main"],
      [2, "old"],
    ]);
    expect(films[0]).toMatchObject({ imdbRating: 7.4, trailerYoutubeId: "abc" });

    expect(await client.catalog.status()).toMatchObject({
      filmCount: 2,
      lastImportError: null,
      missingApiKeys: ["STREAMING_AVAILABILITY_API_KEY"],
    });
  });

  test("hides films without an offer in the region", async () => {
    const { client, scheduler } = createTestApp();
    await scheduler.runDueJobs();
    expect((await client.catalog.list({ region: "JP" })).films).toEqual([]);
  });

  test("rejected films cost no second TMDB request", async () => {
    const { scheduler, requestedUrls } = createTestApp();
    await scheduler.runDueJobs();
    const shortFilmRequests = requestedUrls.filter((url) => url.includes("/3/movie/3?"));
    expect(shortFilmRequests).toHaveLength(1);
  });

  test("the backfill adds films that the main import does not reach", async () => {
    const { client, scheduler } = createTestApp({
      "/discover/movie": (url) =>
        url.searchParams.get("primary_release_date.lte") === "2010-12-31"
          ? toPage(7)
          : toPage(),
    });
    await scheduler.runDueJobs();
    const { films } = await client.catalog.list({ region: "LT" });
    expect(films.map(({ id }) => id)).toEqual([7]);
  });

  test("a retry of the backfill imports only the failed step", async () => {
    let isFailing = true;
    const { client, scheduler, requestedUrls } = createTestApp({
      "/discover/movie": (url) => {
        const isFailingStep =
          url.searchParams.get("primary_release_date.lte") === "2010-12-31" &&
          url.searchParams.get("with_genres") === "28";
        return isFailing && isFailingStep
          ? Response.json({ status_message: "Bad request." }, { status: 400 })
          : toPage();
      },
    });
    await scheduler.runDueJobs();
    expect((await client.catalog.status()).lastImportError).toContain("Bad request.");

    isFailing = false;
    const firstRunCount = requestedUrls.length;
    await scheduler.runDueJobs();
    const retried = requestedUrls
      .slice(firstRunCount)
      .filter((url) => url.includes("/discover/movie"));
    expect(retried).toHaveLength(1);
    expect((await client.catalog.status()).lastImportError).toBeNull();
  });
});

describe("admission of searched films", () => {
  const noImportedFilms = { "/discover/movie": () => toPage() };
  const search = { query: "matrix", region: "LT" };

  test("search adds only films that meet the limits", async () => {
    const { client, scheduler } = createTestApp(noImportedFilms);
    await scheduler.runDueJobs();
    expect((await client.catalog.list({ region: "LT" })).films).toEqual([]);

    const result = await client.films.search(search);
    expect(result.films.map(({ id, section }) => [id, section])).toEqual([[1, "main"]]);
    expect((await client.catalog.status()).filmCount).toBe(1);
  });

  test("the next import adds films that were searched before the ratings were known", async () => {
    const { client, scheduler } = createTestApp(noImportedFilms);
    await client.films.search(search);
    expect((await client.catalog.status()).filmCount).toBe(0);

    await scheduler.runDueJobs();
    const { films } = await client.catalog.list({ region: "LT" });
    expect(films.map(({ id }) => id)).toEqual([1]);
  });
});

describe("films", () => {
  test("search drops short films, documentaries and failed films, and separates unavailable ones", async () => {
    const { client } = createTestApp();
    const result = await client.films.search({ query: "matrix", region: "LT" });
    expect(result.films.map(({ id, section }) => [id, section])).toEqual([[1, "cached"]]);
    expect(result.unavailableFilms.map(({ id }) => id)).toEqual([5]);
    expect((await client.catalog.status()).filmCount).toBe(0);
  });

  test("search drops films whose titles do not contain the searched word", async () => {
    const { client } = createTestApp({
      "/search/movie": () =>
        Response.json({
          total_pages: 1,
          results: [
            { id: 1, title: "Dune", original_title: "Dune" },
            { id: 2, title: "Anatomy of a Fall", original_title: "Anatomie d'une chute" },
          ],
        }),
    });
    const { films } = await client.films.search({ query: "Dune", region: "LT" });
    expect(films.map(({ id }) => id)).toEqual([1]);
  });

  test("a search by a translated title keeps the films that TMDB found", async () => {
    const { client } = createTestApp({
      "/search/movie": () =>
        Response.json({
          total_pages: 1,
          results: [
            { id: 1, title: "Dune", original_title: "Dune" },
            { id: 2, title: "Koparan Brothers", original_title: "Koparan Kardeşler" },
          ],
        }),
    });
    const { films } = await client.films.search({ query: "Kopa", region: "LT" });
    expect(films.map(({ id }) => id)).toEqual([1, 2]);
  });

  test("only an opened film uses a request for direct links", async () => {
    const { client, scheduler, requestedUrls } = createTestApp(
      { "movieofthenight.com": () => Response.json({ streamingOptions: {} }) },
      { TMDB_API_KEY: "tmdb-secret", STREAMING_AVAILABILITY_API_KEY: "streaming-secret" },
    );
    const countRequests = (): number =>
      requestedUrls.filter((url) => url.includes("movieofthenight.com")).length;
    await scheduler.runDueJobs();
    await client.catalog.list({ region: "LT" });
    await client.films.getMany({ ids: [1, 2], region: "LT" });
    expect(countRequests()).toBe(0);
    await client.films.get({ id: 1, region: "LT" });
    expect(countRequests()).toBe(1);
  });

  test("getMany leaves out films that fail", async () => {
    const { client } = createTestApp();
    const films = await client.films.getMany({ ids: [1, 6, 2], region: "LT" });
    expect(films.map(({ id }) => id)).toEqual([1, 2]);
  });

  test("a missing API key gives a clear error", async () => {
    const { client } = createTestApp({}, {});
    await expect(client.films.get({ id: 1, region: "LT" })).rejects.toThrow(
      "TMDB_API_KEY is not set on the server",
    );
  });
});

describe("refreshPart", () => {
  const request = { id: 1, region: "LT" } as const;

  test("gives the raw error of the source without the API key", async () => {
    const message = "Quota exceeded for https://kinocheck.example/?api_key=abc";
    const { client } = createTestApp({
      kinocheck: () => Response.json({ message }, { status: 403 }),
    });
    await expect(client.films.refreshPart({ ...request, part: "trailer" })).rejects.toThrow(
      new Error("Quota exceeded for https://kinocheck.example/?api_key=[redacted]"),
    );
  });

  test("no data is an error too", async () => {
    const { client } = createTestApp();
    await expect(
      client.films.refreshPart({ id: 5, region: "LT", part: "watchLinks" }),
    ).rejects.toThrow("No service offers film 5 in LT");
  });

  test("the same part cannot be refreshed again at once", async () => {
    const { client } = createTestApp();
    const film = await client.films.refreshPart({ ...request, part: "trailer" });
    expect(film.trailerYoutubeId).toBe("abc");
    await expect(client.films.refreshPart({ ...request, part: "trailer" })).rejects.toThrow(
      "Try again in 30 s",
    );
    expect(await client.films.refreshPart({ ...request, part: "cast" })).toBeDefined();
  });

  const environment = {
    TMDB_API_KEY: "tmdb-secret",
    STREAMING_AVAILABILITY_API_KEY: "streaming-secret",
    WATCHMODE_API_KEY: "watchmode-secret",
  };

  test("direct links and prices come from Streaming Availability", async () => {
    const { client, requestedUrls } = createTestApp(
      {
        "movieofthenight.com/v4/shows/movie/1": () =>
          Response.json({
            streamingOptions: {
              lt: [
                {
                  service: { name: "Apple TV" },
                  type: "rent",
                  link: "https://apple.example/1",
                  price: { amount: "3.99", currency: "EUR", formatted: "3.99 EUR" },
                },
              ],
            },
          }),
      },
      environment,
    );
    const film = await client.films.get(request);
    expect(film.watchLinks).toMatchObject([
      {
        serviceId: "appletvstore",
        source: "direct",
        url: "https://apple.example/1",
        price: { amount: 3.99, currency: "EUR" },
      },
      { serviceId: "netflix", source: "tmdb" },
    ]);
    await client.films.get(request);
    const hosts = requestedUrls.map((url) => new URL(url).host);
    expect(hosts.filter((host) => host === "api.movieofthenight.com")).toHaveLength(1);
    expect(hosts).not.toContain("api.watchmode.com");
  });

  test("Watchmode links are used when Streaming Availability fails", async () => {
    const { client } = createTestApp(
      {
        "movieofthenight.com": () => Response.json({ message: "Down" }, { status: 500 }),
        "/regions/": () => Response.json([{ country: "LT", plan_enabled: true }]),
        "/sources/": () =>
          Response.json([
            { name: "Netflix", type: "sub", region: "LT", web_url: "https://netflix.example/1" },
          ]),
      },
      environment,
    );
    const film = await client.films.refreshPart({ ...request, part: "watchLinks" });
    expect(film.watchLinks).toMatchObject([
      { serviceId: "netflix", source: "direct", url: "https://netflix.example/1" },
    ]);
  });
});
