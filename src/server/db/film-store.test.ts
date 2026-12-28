import { expect, test } from "bun:test";
import { createLoadedFilm, TEST_NOW } from "../testing/fakes.ts";
import { DAY_MS } from "../time.ts";
import { openMemoryDatabase } from "./database.ts";
import { createFilmStore } from "./film-store.ts";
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

test("Watchmode data is refreshed before 30 days and deleted after them", () => {
  const { clock, films, watchmode, queries } = createStores();
  films.save(createLoadedFilm());
  films.addToCatalog(603);
  expect(queries.listForWatchmode()).toEqual([603]);
  watchmode.save(603, { US: [] });
  expect(queries.listForWatchmode()).toEqual([]);

  clock.time += 27 * DAY_MS;
  watchmode.deleteExpired();
  expect(watchmode.hasOffers(603, "US")).toBeTrue();
  expect(queries.listForWatchmode()).toEqual([603]);

  clock.time += 3 * DAY_MS;
  watchmode.deleteExpired();
  expect(watchmode.hasOffers(603, "US")).toBeFalse();
});
