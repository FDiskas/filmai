import { describe, expect, test } from "bun:test";
import { createTmdbMovie } from "../testing/fakes.ts";
import { mapTmdbMovie } from "./tmdb-mapping.ts";

describe("mapTmdbMovie", () => {
  test("empty values become null, so that the part counts as missing", () => {
    const { details } = mapTmdbMovie(
      createTmdbMovie({
        overview: " ",
        runtime: 0,
        release_date: "",
        poster_path: null,
        imdb_id: "",
      }),
    );
    expect(details).toMatchObject({
      overview: null,
      runtimeMinutes: null,
      releaseDate: null,
      posterUrl: null,
      imdbNumber: null,
    });
  });

  test("prefers the theatrical certificate and skips empty ones", () => {
    const { details } = mapTmdbMovie(
      createTmdbMovie({
        release_dates: {
          results: [
            {
              iso_3166_1: "LT",
              release_dates: [
                { certification: "", type: 3 },
                { certification: "N-16", type: 4 },
                { certification: "N-13", type: 3 },
              ],
            },
            { iso_3166_1: "DE", release_dates: [{ certification: "", type: 3 }] },
          ],
        },
      }),
    );
    expect(details.certificates).toEqual({ LT: "N-13" });
  });

  test("keeps the first 15 actors in billing order", () => {
    const cast = Array.from({ length: 20 }, (_, index) => ({
      id: index + 1,
      name: `Actor ${index}`,
      order: 19 - index,
    }));
    const { details } = mapTmdbMovie(createTmdbMovie({ credits: { cast } }));
    expect(details.cast).toHaveLength(15);
    expect(details.cast[0]?.id).toBe(20);
  });

  test("maps offers of every region and adds a missing link", () => {
    const { offers } = mapTmdbMovie(
      createTmdbMovie({
        "watch/providers": {
          results: {
            US: {
              ads: [{ provider_name: "Tubi TV", logo_path: null }],
              buy: [{ provider_name: "Apple TV", logo_path: "/a.jpg" }],
            },
          },
        },
      }),
    );
    expect(offers).toEqual({
      US: {
        link: "https://www.themoviedb.org/movie/603/watch?locale=US",
        offers: [
          { name: "Tubi TV", type: "free", logoPath: null },
          { name: "Apple TV", type: "buy", logoPath: "/a.jpg" },
        ],
      },
    });
  });

  test("missing provider data is not the same as no offers", () => {
    const { "watch/providers": _, ...movie } = createTmdbMovie();
    expect(mapTmdbMovie(movie).offers).toBeNull();
  });
});
