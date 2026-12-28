import type { Candidate } from "../db/candidate-store.ts";
import type { RatingStore } from "../db/rating-store.ts";
import { isFeatureFilm } from "../films/feature-film.ts";
import type { FilmDetails } from "../films/film-record.ts";

export interface QualityLimits {
  readonly minImdbRating: number;
  readonly minImdbVotes: number;
}

export type QualityCheck = (
  candidate: Candidate,
  limits: QualityLimits,
) => boolean;

export const toCandidate = (film: FilmDetails): Candidate => ({
  filmId: film.id,
  imdbNumber: film.imdbNumber,
  isFeature: isFeatureFilm(film),
});

/** Only feature films with an IMDb rating can pass. */
export const createQualityCheck =
  (ratings: RatingStore): QualityCheck =>
  ({ imdbNumber, isFeature }, { minImdbRating, minImdbVotes }) => {
    const imdb = imdbNumber === null ? null : ratings.get(imdbNumber);
    return (
      isFeature &&
      imdb !== null &&
      imdb.rating >= minImdbRating &&
      imdb.votes >= minImdbVotes
    );
  };
