import { expect, test } from "bun:test";
import { createLoadedFilm, TEST_NOW } from "../testing/fakes.ts";
import { DAY_MS } from "../time.ts";
import { openMemoryDatabase } from "./database.ts";
import { createFilmStore, TMDB_MAX_AGE_MS } from "./film-store.ts";
import { createMaintenanceQueries } from "./maintenance-queries.ts";
import { createWatchmodeStore } from "./watchmode-store.ts";

const createStores = () => {
  const clock = { time: TEST_NOW };
  const now = () => clock.time;
  const database = openMemoryDatabase();
  return {
    clock,
    films: createFilmStore(database, now),
    watchmode: createWatchmodeStore(database, now),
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
} as const;

test("Watchmode data is deleted after 30 days and not loaded again by schedule", () => {
  const { clock, films, watchmode, queries } = createStores();
  films.save(createLoadedFilm());
  films.addToCatalog(603);
  expect(queries.listForWatchmode()).toEqual([603]);
  watchmode.save(603, { US: [] });
  clock.time += 27 * DAY_MS;
  watchmode.deleteExpired();
  expect(watchmode.hasPricedOffers(603, "US")).toBeTrue();

  clock.time += 3 * DAY_MS;
  watchmode.deleteExpired();
  expect(watchmode.hasPricedOffers(603, "US")).toBeFalse();
  expect(queries.listForWatchmode()).toEqual([]);
});

test("Watchmode data is refreshed only when a region has no TMDB offers", () => {
  const { clock, films, watchmode, queries } = createStores();
  const offers = { LT: { link: "", offers: [] } };
  films.save({ ...createLoadedFilm({ id: 1 }), offers });
  films.save({ ...createLoadedFilm({ id: 2 }), offers });
  for (const id of [1, 2]) films.addToCatalog(id);
  watchmode.save(1, { LT: [NETFLIX], US: [] });
  watchmode.save(2, { LT: [], US: [NETFLIX] });
  expect(queries.listForWatchmode()).toEqual([]);

  clock.time += 27 * DAY_MS;
  expect(queries.listForWatchmode()).toEqual([2]);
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

test("paid offers without a stored price are loaded again", () => {
  const { films, watchmode } = createStores();
  films.save(createLoadedFilm());
  const rental = { name: "Amazon", type: "rent", url: "https://amazon.example" } as const;
  expect(watchmode.hasPricedOffers(603, "US")).toBeFalse();
  watchmode.save(603, { US: [rental] });
  expect(watchmode.hasPricedOffers(603, "US")).toBeFalse();
  watchmode.save(603, { US: [{ ...rental, price: null }] });
  expect(watchmode.hasPricedOffers(603, "US")).toBeTrue();
});
