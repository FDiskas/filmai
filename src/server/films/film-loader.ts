import { DETAILS_MAX_AGE_MS, type FilmStore } from "../db/film-store.ts";
import type { Logger } from "../logger.ts";
import type { TmdbClient } from "../sources/tmdb-client.ts";
import type { Clock } from "../time.ts";

export interface FilmLoader {
  /** Loads an unknown or outdated film. Keeps the stored film when the update fails. */
  readonly ensure: (id: number) => Promise<void>;
  readonly reload: (id: number) => Promise<void>;
}

export interface FilmLoaderDependencies {
  readonly tmdb: TmdbClient;
  readonly films: FilmStore;
  readonly logger: Logger;
  readonly now: Clock;
}

export const createFilmLoader = ({
  tmdb,
  films,
  logger,
  now,
}: FilmLoaderDependencies): FilmLoader => {
  const runningLoads = new Map<number, Promise<void>>();

  const reload = (id: number): Promise<void> => {
    const running = runningLoads.get(id);
    if (running !== undefined) return running;
    const load = tmdb
      .getFilm(id)
      .then(films.save)
      .finally(() => runningLoads.delete(id));
    runningLoads.set(id, load);
    return load;
  };

  return {
    reload,
    ensure: async (id) => {
      const film = films.get(id);
      if (film === null) return reload(id);
      if (now() - film.detailsAt < DETAILS_MAX_AGE_MS) return;
      try {
        await reload(id);
      } catch (error) {
        logger.error(`Film ${id} could not be updated`, error);
      }
    },
  };
};
