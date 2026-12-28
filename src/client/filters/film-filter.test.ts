import { describe, expect, test } from "bun:test";
import { createFilm } from "@/test/create-film";
import {
  countActiveFilters,
  type FilmFilter,
  filterFilms,
  findFilmsByTitle,
} from "./film-filter.ts";

const NO_FILTER: FilmFilter = {
  minImdbRating: null,
  genreId: null,
  yearFrom: null,
  yearTo: null,
  maxRuntimeMinutes: null,
  serviceId: null,
  actorId: null,
};

const film = createFilm();
const matches = (filter: Partial<FilmFilter>, candidate = film): boolean =>
  filterFilms([candidate], { ...NO_FILTER, ...filter }).length === 1;

describe("filterFilms", () => {
  test("keeps every film without a filter", () => {
    expect(matches({})).toBe(true);
  });

  test.each([
    [{ minImdbRating: 7.5 }, true],
    [{ minImdbRating: 7.6 }, false],
    [{ genreId: 18 }, true],
    [{ genreId: 28 }, false],
    [{ yearFrom: 2020, yearTo: 2020 }, true],
    [{ yearFrom: 2021 }, false],
    [{ yearTo: 2019 }, false],
    [{ maxRuntimeMinutes: 100 }, true],
    [{ maxRuntimeMinutes: 99 }, false],
    [{ serviceId: "netflix" }, true],
    [{ serviceId: "max" }, false],
    [{ actorId: 5 }, true],
    [{ actorId: 6 }, false],
    [{ genreId: 18, actorId: 6 }, false],
  ] satisfies [Partial<FilmFilter>, boolean][])("%p -> %p", (filter, expected) => {
    expect(matches(filter)).toBe(expected);
  });

  test("drops a film when the filtered value is unknown", () => {
    const unrated = createFilm({ imdbRating: null });
    expect(matches({ minImdbRating: 6 }, unrated)).toBe(false);
  });
});

test("countActiveFilters counts only set filters", () => {
  expect(countActiveFilters({ ...NO_FILTER, genreId: 18, yearTo: 2000 })).toBe(2);
});

describe("findFilmsByTitle", () => {
  const amelie = createFilm({ title: "Amélie" });

  test("ignores case and diacritics", () => {
    expect(findFilmsByTitle([amelie], "AMELIE")).toEqual([amelie]);
  });

  test("finds nothing for an empty query", () => {
    expect(findFilmsByTitle([amelie], "  ")).toEqual([]);
  });
});
