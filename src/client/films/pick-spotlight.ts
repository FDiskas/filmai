import type { Film } from "@shared/film";
import type { FilmMark } from "@/marks/mark";

const MIN_IMDB_RATING = 7;
/** Only recent films, so the spotlight changes when new films arrive. */
const RECENT_FILM_COUNT = 40;

const hasSpotlightParts = (film: Film): boolean =>
  film.backdropUrl !== null &&
  film.overview !== null &&
  film.imdbRating !== null &&
  film.imdbRating >= MIN_IMDB_RATING;

/** A film on the watch list stays, so it does not disappear when the user adds it from there. */
const isDone = ({ isWatched, opinion }: FilmMark): boolean =>
  isWatched || opinion !== "neutral";

/** The most popular good film among the newest ones that the user has not seen. */
export const pickSpotlight = (
  newestFirst: readonly Film[],
  marks: readonly FilmMark[],
): Film | null => {
  const doneIds = new Set(marks.filter(isDone).map(({ filmId }) => filmId));
  return newestFirst
    .filter((film) => hasSpotlightParts(film) && !doneIds.has(film.id))
    .slice(0, RECENT_FILM_COUNT)
    .reduce<Film | null>(
      (best, film) => (best === null || film.popularity > best.popularity ? film : best),
      null,
    );
};
