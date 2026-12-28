import { expect, test } from "bun:test";
import { createLoadedFilm, TEST_NOW } from "../testing/fakes.ts";
import { DAY_MS } from "../time.ts";
import { openMemoryDatabase } from "./database.ts";
import { createDirectOfferStore } from "./direct-offer-store.ts";
import { createFilmStore, TMDB_MAX_AGE_MS } from "./film-store.ts";
import { createMaintenanceQueries } from "./maintenance-queries.ts";

const createStores = () => {
  const clock = { time: TEST_NOW };
  const now = () => clock.time;
  const database = openMemoryDatabase();
  return {
    clock,
    films: createFilmStore(database, now),
    directOffers: createDirectOfferStore(database, now),
    queries: createMaintenanceQueries(database, now),
  };
};

test("an update keeps the catalog flag, the trailer and filled gaps", () => {
  const { films } = createStores();
  films.save(createLoadedFilm({ overview: null }));
  films.addToCatalog(603);
  films.saveTrailer(603, "abc");
  films.fillGaps(603, { overview: "From Wikipedia", posterUrl: null });
  films.save(createLoadedFilm({ overview: null, title: "New title" }));
  expect(films.get(603)).toMatchObject({
    isCatalog: true,
    trailerYoutubeId: "abc",
    overview: "From Wikipedia",
    title: "New title",
  });
});

const NETFLIX = {
  name: "Netflix",
  type: "subscription",
  url: "https://netflix.example/1",
  price: null,
} as const;

test("direct offers stay for 30 days", () => {
  const { clock, films, directOffers } = createStores();
  films.save(createLoadedFilm());
  expect(directOffers.isLoaded(603)).toBeFalse();
  directOffers.save(603, { LT: [NETFLIX] });
  clock.time += 30 * DAY_MS - 1;
  directOffers.deleteExpired();
  expect(directOffers.isLoaded(603)).toBeTrue();
  expect(films.getInRegion(603, "LT")?.directOffers).toEqual([NETFLIX]);

  clock.time += 1;
  directOffers.deleteExpired();
  expect(directOffers.isLoaded(603)).toBeFalse();
  expect(films.getInRegion(603, "LT")?.directOffers).toBeNull();
});

test("temporary offers are loaded again after one day", () => {
  const { clock, films, directOffers } = createStores();
  films.save(createLoadedFilm());
  directOffers.saveTemporary(603, { LT: [NETFLIX] });
  clock.time += DAY_MS - 1;
  expect(directOffers.isLoaded(603)).toBeTrue();
  clock.time += 1;
  expect(directOffers.isLoaded(603)).toBeFalse();
});

test("a film without offers is not requested again", () => {
  const { films, directOffers } = createStores();
  films.save(createLoadedFilm());
  directOffers.save(603, {});
  expect(directOffers.isLoaded(603)).toBeTrue();
});

test("TMDB data is deleted when it could not be updated for 6 months", () => {
  const { clock, films } = createStores();
  films.save({ ...createLoadedFilm(), offers: { LT: { link: "", offers: [] } } });
  clock.time += TMDB_MAX_AGE_MS - 1;
  films.deleteExpired();
  expect(films.get(603)).not.toBeNull();
  clock.time += 1;
  films.deleteExpired();
  expect(films.get(603)).toBeNull();
});
