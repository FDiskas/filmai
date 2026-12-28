import { describe, expect, test } from "bun:test";
import { Film } from "@shared/film.ts";
import { createRegionalFilm } from "../testing/fakes.ts";
import type { RegionalFilm } from "./film-record.ts";
import { toFilm } from "./film-view.ts";

const START_DATE = "2006-01-15";
const view = (changes: Partial<RegionalFilm>, region = "LT") =>
  toFilm(createRegionalFilm(changes), { region, mainCatalogStartDate: START_DATE });

describe("toFilm", () => {
  test("gives a film that matches the contract", () => {
    expect(() => Film.parse(view({}))).not.toThrow();
    expect(view({}).imdbId).toBe("tt0133093");
  });

  test.each([
    [{ releaseDate: START_DATE }, "main"],
    [{ releaseDate: "2006-01-14" }, "old"],
    [{ releaseDate: null }, "main"],
    [{ releaseDate: "1990-01-01", isCatalog: false }, "cached"],
  ] as const)("%o belongs to %s", (changes, section) => {
    expect(view(changes).section).toBe(section);
  });

  test("the certificate comes from the region, then US, then GB", () => {
    const certificates = { LT: "N-13", US: "R", GB: "15", DE: "16" };
    expect(view({ certificates }).ageRating).toBe("N-13");
    expect(view({ certificates }, "FR").ageRating).toBe("R");
    expect(view({ certificates: { GB: "15", DE: "16" } }).ageRating).toBe("15");
    expect(view({ certificates: { DE: "16" } }).ageRating).toBeNull();
  });

  test("availability is unknown without data of both sources", () => {
    const unknown = { hasProviderData: false, watchmodeOffers: null };
    expect(view(unknown).isAvailabilityKnown).toBeFalse();
    expect(view({ ...unknown, watchmodeOffers: [] }).isAvailabilityKnown).toBeTrue();
  });
});
