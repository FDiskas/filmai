import type { FilmStore } from "../db/film-store.ts";
import type { StoredFilm } from "../films/film-record.ts";
import type { Clock } from "../time.ts";
import { type QualityCheck, toCandidate } from "./quality-check.ts";
import { type CatalogLimits, getQualityLimits } from "./selection-rules.ts";

/** Adds stored films to the catalog when they meet the same limits as imported films. */
export interface CatalogAdmission {
  readonly admit: (ids: readonly number[]) => void;
  /** Checks all films outside the catalog again, because their ratings can have changed. */
  readonly admitStored: () => void;
}

export interface CatalogAdmissionDependencies {
  readonly films: FilmStore;
  readonly meetsLimits: QualityCheck;
  readonly limits: CatalogLimits;
  readonly now: Clock;
}

export const createCatalogAdmission = ({
  films,
  meetsLimits,
  limits,
  now,
}: CatalogAdmissionDependencies): CatalogAdmission => {
  const admitFilm = (film: StoredFilm): void => {
    const qualityLimits = getQualityLimits(film.releaseDate, limits, now());
    if (qualityLimits === null) return;
    if (meetsLimits(toCandidate(film), qualityLimits)) films.addToCatalog(film.id);
  };

  return {
    admit: (ids) => {
      for (const id of ids) {
        const film = films.get(id);
        if (film !== null && !film.isCatalog) admitFilm(film);
      }
    },
    admitStored: () => films.listOutsideCatalog().forEach(admitFilm),
  };
};
