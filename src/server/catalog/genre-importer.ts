import type { CandidateStore } from "../db/candidate-store.ts";
import type { FilmStore } from "../db/film-store.ts";
import type { LoadedFilm } from "../films/film-record.ts";
import type { Logger } from "../logger.ts";
import type { TmdbClient, TmdbParameters } from "../sources/tmdb-client.ts";
import {
  type QualityCheck,
  type QualityLimits,
  toCandidate,
} from "./quality-check.ts";

/** Enough to find the wanted films in every genre, but no endless search. */
const MAX_PAGES = 50;

export interface SelectionRule extends QualityLimits {
  readonly filters: TmdbParameters;
  readonly filmCount: number;
  /** `include` counts films that are already in the catalog, `skip` looks for new ones. */
  readonly catalogFilms: "include" | "skip";
}

export interface GenreImporter {
  /** Adds the first films of the genre that match the rule to the catalog. */
  readonly importGenre: (
    genreId: number,
    rule: SelectionRule,
    signal: AbortSignal,
  ) => Promise<void>;
}

export interface GenreImporterDependencies {
  readonly tmdb: TmdbClient;
  readonly films: FilmStore;
  readonly meetsLimits: QualityCheck;
  readonly candidates: CandidateStore;
  readonly logger: Logger;
}

interface AcceptedFilm {
  readonly id: number;
  /** Null when the film is already stored. */
  readonly loaded: LoadedFilm | null;
}

export const createGenreImporter = ({
  tmdb,
  films,
  meetsLimits,
  candidates,
  logger,
}: GenreImporterDependencies): GenreImporter => {
  const evaluate = async (
    id: number,
    rule: SelectionRule,
  ): Promise<AcceptedFilm | null> => {
    const stored = films.get(id);
    if (stored !== null) {
      return meetsLimits(toCandidate(stored), rule) ? { id, loaded: null } : null;
    }
    const knownCandidate = candidates.get(id);
    if (knownCandidate !== null && !meetsLimits(knownCandidate, rule)) {
      return null;
    }
    const loaded = await tmdb.getFilm(id);
    const candidate = toCandidate(loaded.details);
    candidates.save(candidate);
    return meetsLimits(candidate, rule) ? { id, loaded } : null;
  };

  const evaluatePage = async (
    ids: readonly number[],
    rule: SelectionRule,
  ): Promise<AcceptedFilm[]> => {
    const evaluations = await Promise.all(
      ids.map(async (id) => {
        try {
          return await evaluate(id, rule);
        } catch (error) {
          logger.error(`Film ${id} could not be imported`, error);
          return null;
        }
      }),
    );
    return evaluations.filter((film) => film !== null);
  };

  const addToCatalog = ({ id, loaded }: AcceptedFilm): void => {
    if (loaded !== null) films.save(loaded);
    films.addToCatalog(id);
  };

  return {
    importGenre: async (genreId, rule, signal) => {
      let missingCount = rule.filmCount;
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        if (signal.aborted) return;
        const { results, total_pages: pageCount } = await tmdb.discover(
          { ...rule.filters, with_genres: genreId },
          page,
        );
        const ids = results
          .map(({ id }) => id)
          .filter(
            (id) => rule.catalogFilms === "include" || !films.get(id)?.isCatalog,
          );
        const accepted = await evaluatePage(ids, rule);
        accepted.slice(0, missingCount).forEach(addToCatalog);
        missingCount -= accepted.length;
        if (missingCount <= 0 || page >= pageCount) return;
      }
    },
  };
};
