import type { FilmStore } from "../db/film-store.ts";
import type { WatchmodeStore } from "../db/watchmode-store.ts";
import type { CreditPurpose } from "../sources/credit-budget.ts";
import {
  findTrailer,
  type TrailerSource,
} from "../sources/kinocheck-client.ts";
import type { WatchmodeClient } from "../sources/watchmode-client.ts";
import type { GapSource } from "../sources/wiki-client.ts";

/** Loads the parts that do not come from TMDB and stores them. */
export interface PartLoader {
  readonly loadTrailer: (id: number) => Promise<void>;
  readonly fillGaps: (id: number) => Promise<void>;
  readonly loadWatchmodeOffers: (
    id: number,
    purpose: CreditPurpose,
  ) => Promise<void>;
}

export interface PartLoaderDependencies {
  readonly films: FilmStore;
  readonly watchmodeStore: WatchmodeStore;
  readonly watchmode: WatchmodeClient;
  readonly trailers: TrailerSource;
  readonly gaps: GapSource;
}

export const createPartLoader = ({
  films,
  watchmodeStore,
  watchmode,
  trailers,
  gaps,
}: PartLoaderDependencies): PartLoader => ({
  loadTrailer: async (id) =>
    films.saveTrailer(id, await findTrailer(trailers, id)),
  fillGaps: async (id) => films.fillGaps(id, await gaps.findGaps(id)),
  loadWatchmodeOffers: async (id, purpose) =>
    watchmodeStore.save(id, await watchmode.getOffers(id, purpose)),
});
