import type { Candidate, CandidateStore } from "../db/candidate-store.ts";
import type { FilmStore } from "../db/film-store.ts";
import type { RatingStore } from "../db/rating-store.ts";
import { isFeatureFilm } from "../films/feature-film.ts";
import type { LoadedFilm } from "../films/film-record.ts";
import type { Logger } from "../logger.ts";
import type { TmdbClient, TmdbParameters } from "../sources/tmdb-client.ts";

/** Enough to find the wanted films in every genre, but no endless search. */
const MAX_PAGES = 50;

export interface SelectionRule {
  readonly filters: TmdbParameters;
  readonly minImdbRating: number;
  readonly minImdbVotes: number;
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
  readonly ratings: RatingStore;
  readonly candidates: CandidateStore;
  readonly logger: Logger;
}

interface AcceptedFilm {
  readonly id: number;
  /** Null when the film is already stored. */
  readonly loaded: LoadedFilm | null;
}

const toCandidate = (film: LoadedFilm["details"]): Candidate => ({
  filmId: film.id,
  imdbNumber: film.imdbNumber,
  isFeature: isFeatureFilm(film),
});

export const createGenreImporter = ({
  tmdb,
  films,
  ratings,
  candidates,
  logger,
}: GenreImporterDependencies): GenreImporter => {
  const matchesRule = (
    { imdbNumber, isFeature }: Candidate,
    { minImdbRating, minImdbVotes }: SelectionRule,
  ): boolean => {
    const imdb = imdbNumber === null ? null : ratings.get(imdbNumber);
    return (
      isFeature &&
      imdb !== null &&
      imdb.rating >= minImdbRating &&
      imdb.votes >= minImdbVotes
    );
  };

  const evaluate = async (
    id: number,
    rule: SelectionRule,
  ): Promise<AcceptedFilm | null> => {
    const stored = films.get(id);
    if (stored !== null) {
      return matchesRule(toCandidate(stored), rule) ? { id, loaded: null } : null;
    }
    const knownCandidate = candidates.get(id);
    if (knownCandidate !== null && !matchesRule(knownCandidate, rule)) {
      return null;
    }
    const loaded = await tmdb.getFilm(id);
    const candidate = toCandidate(loaded.details);
    candidates.save(candidate);
    return matchesRule(candidate, rule) ? { id, loaded } : null;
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
