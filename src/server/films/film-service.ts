import { MAX_FILMS_PER_REQUEST } from "@shared/contract.ts";
import { type Film, isVisibleInRegion } from "@shared/film.ts";
import { isTitleMatch, isWholeTitle } from "@shared/title-search.ts";
import type { CatalogAdmission } from "../catalog/catalog-admission.ts";
import type { FilmStore } from "../db/film-store.ts";
import type { WatchmodeStore } from "../db/watchmode-store.ts";
import type { Logger } from "../logger.ts";
import type { TmdbClient } from "../sources/tmdb-client.ts";
import type { TmdbMoviePage } from "../sources/tmdb-schemas.ts";
import type { WatchmodeClient } from "../sources/watchmode-client.ts";
import { type Clock, getMainCatalogStartDate } from "../time.ts";
import { isFeatureFilm } from "./feature-film.ts";
import type { FilmLoader } from "./film-loader.ts";
import { toFilm } from "./film-view.ts";
import type { PartLoader } from "./part-loader.ts";

export interface SearchResult {
  readonly films: Film[];
  readonly unavailableFilms: Film[];
}

export interface FilmService {
  readonly listCatalog: (region: string) => Film[];
  /** A stored film. Throws when it is not stored. */
  readonly read: (id: number, region: string) => Film;
  readonly get: (id: number, region: string) => Promise<Film>;
  readonly getMany: (ids: readonly number[], region: string) => Promise<Film[]>;
  /** Adds the found films to the catalog when they meet its limits. */
  readonly search: (query: string, region: string) => Promise<SearchResult>;
}

export interface FilmServiceDependencies {
  readonly films: FilmStore;
  readonly watchmodeStore: WatchmodeStore;
  readonly watchmode: WatchmodeClient;
  readonly tmdb: TmdbClient;
  readonly loader: FilmLoader;
  readonly parts: PartLoader;
  readonly admission: Pick<CatalogAdmission, "admit">;
  readonly logger: Logger;
  readonly now: Clock;
  readonly maxAgeYears: number;
}

type TmdbResult = TmdbMoviePage["results"][number];
type TitleCheck = typeof isTitleMatch;

/**
 * TMDB also finds words that are split differently, such as "d'une" for "dune". These films are
 * only dropped when the query is the title of a found film. Otherwise the user can have searched
 * for a translated title, such as "Kopa" for "Dune", which only TMDB knows.
 */
const keepRelevant = (
  results: readonly TmdbResult[],
  query: string,
): readonly TmdbResult[] => {
  const passes = (check: TitleCheck) => (film: TmdbResult): boolean =>
    check(film.title, query) || check(film.original_title, query);
  return results.some(passes(isWholeTitle))
    ? results.filter(passes(isTitleMatch))
    : results;
};

export const createFilmService = (
  dependencies: FilmServiceDependencies,
): FilmService => {
  const { films, watchmodeStore, watchmode, tmdb, loader, parts, admission, logger } =
    dependencies;

  const getViewOptions = (region: string) => ({
    region,
    mainCatalogStartDate: getMainCatalogStartDate(
      dependencies.now(),
      dependencies.maxAgeYears,
    ),
  });

  const read = (id: number, region: string): Film => {
    const film = films.getInRegion(id, region);
    if (film === null) throw new Error(`Film ${id} is not stored`);
    return toFilm(film, getViewOptions(region));
  };

  /** A failed part is only missing. The user can refresh it and then sees the error. */
  const tryPart = async (id: number, load: () => Promise<void>) => {
    try {
      await load();
    } catch (error) {
      logger.error(`A part of film ${id} could not be loaded`, error);
    }
  };

  const loadUncheckedParts = async (id: number, region: string) => {
    const film = films.get(id);
    if (film === null) return;
    const hasUncheckedGaps =
      film.gapsCheckedAt === null &&
      (film.overview === null || film.posterUrl === null);
    await Promise.all([
      tryPart(id, async () => {
        if (film.trailerCheckedAt === null) await parts.loadTrailer(id);
      }),
      tryPart(id, async () => {
        if (hasUncheckedGaps) await parts.fillGaps(id);
      }),
      tryPart(id, async () => {
        if (watchmodeStore.hasPricedOffers(id, region)) return;
        const planRegions = await watchmode.getPlanRegions("user");
        if (!planRegions.includes(region)) return;
        await parts.loadWatchmodeOffers(id, "user");
      }),
    ]);
  };

  /** Returns the ids of the films that are stored now. Leaves out films that fail. */
  const ensureMany = async (ids: readonly number[]): Promise<number[]> => {
    const loaded = await Promise.all(
      [...new Set(ids)].map(async (id) => {
        try {
          await loader.ensure(id);
          return [id];
        } catch (error) {
          logger.error(`Film ${id} was skipped`, error);
          return [];
        }
      }),
    );
    return loaded.flat();
  };

  return {
    listCatalog: (region) => {
      const options = getViewOptions(region);
      return films
        .listCatalogInRegion(region)
        .map((film) => toFilm(film, options))
        .filter(isVisibleInRegion);
    },
    read,
    get: async (id, region) => {
      await loader.ensure(id);
      await loadUncheckedParts(id, region);
      return read(id, region);
    },
    getMany: async (ids, region) =>
      (await ensureMany(ids)).map((id) => read(id, region)),
    search: async (query, region) => {
      const page = await tmdb.searchByTitle(query);
      const ids = keepRelevant(page.results, query)
        .filter(({ genre_ids }) =>
          isFeatureFilm({ genreIds: genre_ids, runtimeMinutes: null }),
        )
        .map(({ id }) => id)
        .slice(0, MAX_FILMS_PER_REQUEST);
      const storedIds = await ensureMany(ids);
      admission.admit(storedIds);
      const features = storedIds
        .map((id) => read(id, region))
        .filter(isFeatureFilm);
      return {
        films: features.filter(isVisibleInRegion),
        unavailableFilms: features.filter((film) => !isVisibleInRegion(film)),
      };
    },
  };
};
