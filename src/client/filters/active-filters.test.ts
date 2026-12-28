import { describe, expect, test } from "bun:test";
import { describeActiveFilters } from "./active-filters.ts";
import type { FilmFilter } from "./film-filter.ts";

const NO_FILTER: FilmFilter = {
  minImdbRating: null,
  genreId: null,
  yearFrom: null,
  yearTo: null,
  maxRuntimeMinutes: null,
  serviceId: null,
  actorId: null,
};
const OPTIONS = {
  actors: [{ id: 5, name: "Ada Actor" }],
  services: [{ id: "netflix", name: "Netflix" }],
};

const getLabels = (change: Partial<FilmFilter>): string[] =>
  describeActiveFilters({ ...NO_FILTER, ...change }, OPTIONS).map(({ label }) => label);

describe("describeActiveFilters", () => {
  test("returns nothing without filters", () => {
    expect(getLabels({})).toEqual([]);
  });

  test("starts with the genre", () => {
    expect(getLabels({ minImdbRating: 7.5, genreId: 18 })).toEqual(["Drama", "IMDb 7.5+"]);
  });

  test("uses the names of the actor and the service", () => {
    expect(getLabels({ actorId: 5, serviceId: "netflix" })).toEqual(["Netflix", "Ada Actor"]);
  });

  test("keeps a filter removable when no film on the page has its actor", () => {
    expect(getLabels({ actorId: 99 })).toEqual(["Actor"]);
  });
});
