import type { FilmStore } from "../db/film-store.ts";
import type { DirectOfferStore } from "../db/direct-offer-store.ts";
import type { FallbackSource } from "../sources/direct-offers.ts";
import {
  findTrailer,
  type TrailerSource,
} from "../sources/kinocheck-client.ts";
import type { GapSource } from "../sources/wiki-client.ts";

/** Loads the parts that do not come from TMDB and stores them. */
export interface PartLoader {
  readonly loadTrailer: (id: number) => Promise<void>;
  readonly fillGaps: (id: number) => Promise<void>;
  readonly loadDirectOffers: (id: number) => Promise<void>;
}

export interface PartLoaderDependencies {
  readonly films: FilmStore;
  readonly directOfferStore: DirectOfferStore;
  readonly directOffers: FallbackSource;
  readonly trailers: TrailerSource;
  readonly gaps: GapSource;
}

export const createPartLoader = ({
  films,
  directOfferStore,
  directOffers,
  trailers,
  gaps,
}: PartLoaderDependencies): PartLoader => ({
  loadTrailer: async (id) =>
    films.saveTrailer(id, await findTrailer(trailers, id)),
  fillGaps: async (id) => films.fillGaps(id, await gaps.findGaps(id)),
  loadDirectOffers: async (id) => {
    const { offers, isTemporary } = await directOffers.getOffers(id);
    if (isTemporary) directOfferStore.saveTemporary(id, offers);
    else directOfferStore.save(id, offers);
  },
});
