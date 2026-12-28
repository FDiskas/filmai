import { type Film, getReleaseYear } from "@shared/film";
import type { FilmMark } from "@/marks/mark";

/** With fewer liked films the taste is too unclear, so popular films are added. */
export const MIN_LIKED_FILMS = 3;
const DISLIKED_WEIGHT = 0.4;
const MAX_RECOMMENDATIONS = 60;
const POPULAR_MIN_IMDB_RATING = 7.5;

const GENRE_WEIGHT = 1;
const ACTOR_WEIGHT = 0.6;
const DECADE_WEIGHT = 0.3;
const MAX_LEAD_ACTORS = 5;
const YEARS_PER_DECADE = 10;

/** Weights of the traits of a film, such as `genre-18`. */
type Traits = ReadonlyMap<string, number>;

export interface Recommendation {
  readonly film: Film;
  /** The liked film that is most similar, or null for a popular film that fills up the list. */
  readonly closestLikedId: number | null;
}

interface RankingInput {
  readonly candidates: readonly Film[];
  readonly marks: readonly FilmMark[];
  /** The liked and disliked films. A film that is not loaded has no influence. */
  readonly markedFilms: readonly Film[];
}

/**
 * Plain facts with fixed weights. The TMDB terms forbid to use their data with machine learning,
 * so do not replace this with embeddings or another trained model.
 */
const getTraits = (film: Film): Traits => {
  const year = getReleaseYear(film);
  return new Map([
    ...film.genreIds.map((id) => [`genre-${id}`, GENRE_WEIGHT] as const),
    ...film.cast
      .slice(0, MAX_LEAD_ACTORS)
      .map(({ id }) => [`actor-${id}`, ACTOR_WEIGHT] as const),
    ...(year === null
      ? []
      : [[`decade-${Math.floor(year / YEARS_PER_DECADE)}`, DECADE_WEIGHT] as const]),
  ]);
};

const dot = (a: Traits, b: Traits): number =>
  [...a].reduce((sum, [trait, weight]) => sum + weight * (b.get(trait) ?? 0), 0);

/** 1 for the same traits, 0 for no common trait, and negative for disliked traits. */
export const getSimilarity = (a: Traits, b: Traits): number => {
  const length = Math.sqrt(dot(a, a) * dot(b, b));
  return length === 0 ? 0 : dot(a, b) / length;
};

const createTaste = (liked: readonly Traits[], disliked: readonly Traits[]): Traits => {
  const taste = new Map<string, number>();
  const add = (group: readonly Traits[], groupWeight: number): void => {
    for (const [trait, weight] of group.flatMap((traits) => [...traits])) {
      const share = (groupWeight * weight) / group.length;
      taste.set(trait, (taste.get(trait) ?? 0) + share);
    }
  };
  add(liked, 1);
  add(disliked, -DISLIKED_WEIGHT);
  return taste;
};

const findClosest = (
  traits: Traits,
  liked: ReadonlyMap<number, Traits>,
): number | null => {
  let closest: { id: number; similarity: number } | null = null;
  for (const [id, likedTraits] of liked) {
    const similarity = getSimilarity(traits, likedTraits);
    if (!closest || similarity > closest.similarity) closest = { id, similarity };
  }
  return closest?.id ?? null;
};

export const getLikedIds = (marks: readonly FilmMark[]): number[] => [
  ...new Set(
    marks.filter(({ opinion }) => opinion === "liked").map(({ filmId }) => filmId),
  ),
];

/** A liked film counts as seen: it would only be recommended because of itself. */
const isSeen = ({ isWatched, opinion }: FilmMark): boolean =>
  isWatched || opinion !== "neutral";

const rankByTaste = (
  unseen: readonly Film[],
  liked: ReadonlyMap<number, Traits>,
  taste: Traits,
): Recommendation[] =>
  unseen
    .map((film) => {
      const traits = getTraits(film);
      return { film, traits, score: getSimilarity(traits, taste) };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || (b.film.imdbRating ?? 0) - (a.film.imdbRating ?? 0),
    )
    .slice(0, MAX_RECOMMENDATIONS)
    .map(({ film, traits }) => ({ film, closestLikedId: findClosest(traits, liked) }));

/** Each mark counts, so a film that two family members liked has twice the weight. */
export const rankFilms = ({
  candidates,
  marks,
  markedFilms,
}: RankingInput): Recommendation[] => {
  const traitsById = new Map(markedFilms.map((film) => [film.id, getTraits(film)]));
  const traitsOf = (opinion: FilmMark["opinion"]): Traits[] =>
    marks.flatMap((mark) =>
      mark.opinion === opinion ? (traitsById.get(mark.filmId) ?? []) : [],
    );
  const likedIds = getLikedIds(marks);
  const likedTraits = new Map(
    likedIds.flatMap((id) => {
      const traits = traitsById.get(id);
      return traits ? [[id, traits] as const] : [];
    }),
  );

  const seenIds = new Set(marks.filter(isSeen).map(({ filmId }) => filmId));
  const unseen = candidates.filter((film) => !seenIds.has(film.id));
  const ranked = rankByTaste(
    unseen,
    likedTraits,
    createTaste(traitsOf("liked"), traitsOf("disliked")),
  );
  return likedIds.length >= MIN_LIKED_FILMS ? ranked : fillWithPopular(ranked, unseen);
};

const POPULAR_SHARE = 0.5;

const isPopular = (film: Film): boolean =>
  film.imdbRating !== null && film.imdbRating >= POPULAR_MIN_IMDB_RATING;

/** Mixes both kinds, so an unclear taste does not hide the popular films. */
const fillWithPopular = (
  ranked: readonly Recommendation[],
  unseen: readonly Film[],
): Recommendation[] => {
  const similar = ranked.slice(0, MAX_RECOMMENDATIONS * POPULAR_SHARE);
  const usedIds = new Set(similar.map(({ film }) => film.id));
  const popular = unseen
    .filter((film) => isPopular(film) && !usedIds.has(film.id))
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, MAX_RECOMMENDATIONS - similar.length)
    .map((film) => ({ film, closestLikedId: null }));
  return [...similar, ...popular];
};
