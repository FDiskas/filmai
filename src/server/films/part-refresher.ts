import {
  type Film,
  type FilmPart,
  isFilmPartMissing,
} from "@shared/film.ts";
import type { FilmStore } from "../db/film-store.ts";
import type { Logger } from "../logger.ts";
import { SourceError } from "../sources/errors.ts";
import type { RatingSource } from "../sources/imdb-ratings.ts";
import type { TrailerSource } from "../sources/kinocheck-client.ts";
import type { WatchmodeClient } from "../sources/watchmode-client.ts";
import type { FilmLoader } from "./film-loader.ts";
import type { FilmService } from "./film-service.ts";
import type { PartLoader } from "./part-loader.ts";

export interface PartRequest {
  readonly id: number;
  readonly region: string;
  readonly part: FilmPart;
}

export interface PartRefresher {
  /** Loads one part from its source. Fails with the raw message of the source. */
  readonly refresh: (request: PartRequest) => Promise<Film>;
}

export interface PartRefresherDependencies {
  readonly films: FilmStore;
  readonly service: Pick<FilmService, "read">;
  readonly loader: FilmLoader;
  readonly parts: PartLoader;
  readonly trailers: TrailerSource;
  readonly ratings: RatingSource;
  readonly watchmode: WatchmodeClient;
  readonly logger: Logger;
}

type PartRefresh = (request: PartRequest) => Promise<void>;

const getNoDataMessage = ({ id, region, part }: PartRequest): string => {
  const messages: Record<FilmPart, string> = {
    imdbRating: `IMDb has no rating for film ${id}`,
    ageRating: `TMDB has no age certificate for film ${id} in ${region}, US or GB`,
    overview: `TMDB and Wikipedia have no overview for film ${id}`,
    genres: `TMDB has no genres for film ${id}`,
    cast: `TMDB has no cast for film ${id}`,
    poster: `TMDB, Wikipedia and Commons have no poster for film ${id}`,
    trailer: `KinoCheck has no trailer for film ${id}`,
    watchLinks: `No service offers film ${id} in ${region}`,
    runtime: `TMDB has no runtime for film ${id}`,
    releaseDate: `TMDB has no release date for film ${id}`,
  };
  return messages[part];
};

export const createPartRefresher = (
  dependencies: PartRefresherDependencies,
): PartRefresher => {
  const { films, service, loader, parts, watchmode, logger } = dependencies;

  const isMissing = ({ id, region, part }: PartRequest): boolean =>
    isFilmPartMissing(service.read(id, region), part);

  const reloadDetails: PartRefresh = ({ id }) => loader.reload(id);

  const reloadWithGaps: PartRefresh = async (request) => {
    await loader.reload(request.id);
    if (isMissing(request)) await parts.fillGaps(request.id);
  };

  const refreshRating: PartRefresh = async ({ id }) => {
    if (films.get(id)?.imdbNumber === null) await loader.reload(id);
    if (films.get(id)?.imdbNumber === null) {
      throw new SourceError(`TMDB has no IMDb id for film ${id}`);
    }
    await dependencies.ratings.refresh();
  };

  const refreshTrailer: PartRefresh = async ({ id }) =>
    films.saveTrailer(id, await dependencies.trailers.loadTrailer(id));

  const refreshWatchmode = async (request: PartRequest): Promise<void> => {
    if (!watchmode.isConfigured) {
      if (!isMissing(request)) return;
      throw new SourceError(
        `${getNoDataMessage(request)} according to TMDB, and WATCHMODE_API_KEY is not set on the server`,
      );
    }
    const planRegions = await watchmode.getPlanRegions("user");
    if (planRegions.includes(request.region)) {
      await parts.loadWatchmodeOffers(request.id, "user");
    }
  };

  const refreshWatchLinks: PartRefresh = async (request) => {
    await loader.reload(request.id);
    try {
      await refreshWatchmode(request);
    } catch (error) {
      if (isMissing(request)) throw error;
      logger.error(`Film ${request.id} has only TMDB links`, error);
    }
  };

  const refreshes: Record<FilmPart, PartRefresh> = {
    imdbRating: refreshRating,
    ageRating: reloadDetails,
    overview: reloadWithGaps,
    genres: reloadDetails,
    cast: reloadDetails,
    poster: reloadWithGaps,
    trailer: refreshTrailer,
    watchLinks: refreshWatchLinks,
    runtime: reloadDetails,
    releaseDate: reloadDetails,
  };

  return {
    refresh: async (request) => {
      await loader.ensure(request.id);
      await refreshes[request.part](request);
      if (isMissing(request)) throw new SourceError(getNoDataMessage(request));
      return service.read(request.id, request.region);
    },
  };
};
