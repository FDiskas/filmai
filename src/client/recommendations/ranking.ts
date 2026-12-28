import type { Film } from "@shared/film";
import type { FilmMark } from "@/marks/mark";

/** With fewer liked films the taste profile is too weak, so popular films are added. */
export const MIN_LIKED_FILMS = 3;
const DISLIKED_WEIGHT = 0.4;
const MAX_RECOMMENDATIONS = 60;
const POPULAR_MIN_IMDB_RATING = 7.5;

export type VectorsById = ReadonlyMap<number, Float32Array>;

export interface Recommendation {
  readonly film: Film;
  /** The liked film that is most similar, or null for a popular film that fills up the list. */
  readonly closestLikedId: number | null;
}

interface RankingInput {
  readonly candidates: readonly Film[];
  readonly marks: readonly FilmMark[];
  readonly vectors: VectorsById;
}

const dot = (a: Float32Array, b: Float32Array): number =>
  a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0);

export const cosineSimilarity = (a: Float32Array, b: Float32Array): number => {
  const length = Math.sqrt(dot(a, a) * dot(b, b));
  return length === 0 ? 0 : dot(a, b) / length;
};

const average = (vectors: readonly Float32Array[]): Float32Array | null => {
  const [first] = vectors;
  if (!first) return null;
  return first.map(
    (_, index) =>
      vectors.reduce((sum, vector) => sum + (vector[index] ?? 0), 0) /
      vectors.length,
  );
};

const createTasteProfile = (
  liked: readonly Float32Array[],
  disliked: readonly Float32Array[],
): Float32Array | null => {
  const likedAverage = average(liked);
  const dislikedAverage = average(disliked);
  if (!likedAverage || !dislikedAverage) return likedAverage;
  return likedAverage.map(
    (value, index) => value - DISLIKED_WEIGHT * (dislikedAverage[index] ?? 0),
  );
};

const findClosest = (
  vector: Float32Array,
  liked: ReadonlyMap<number, Float32Array>,
): number | null => {
  let closest: { id: number; similarity: number } | null = null;
  for (const [id, likedVector] of liked) {
    const similarity = cosineSimilarity(vector, likedVector);
    if (!closest || similarity > closest.similarity) closest = { id, similarity };
  }
  return closest?.id ?? null;
};

const isPopular = (film: Film): boolean =>
  film.imdbRating !== null && film.imdbRating >= POPULAR_MIN_IMDB_RATING;

/** Each mark counts, so a film that two family members liked has twice the weight. */
export const rankFilms = ({
  candidates,
  marks,
  vectors,
}: RankingInput): Recommendation[] => {
  const vectorsOf = (opinion: FilmMark["opinion"]) =>
    marks.flatMap((mark) => {
      const vector = vectors.get(mark.filmId);
      return mark.opinion === opinion && vector ? [{ mark, vector }] : [];
    });
  const liked = vectorsOf("liked");
  const likedVectors = new Map(
    liked.map(({ mark, vector }) => [mark.filmId, vector]),
  );
  const taste = createTasteProfile(
    liked.map(({ vector }) => vector),
    vectorsOf("disliked").map(({ vector }) => vector),
  );

  // A liked film counts as seen: it would only be recommended because of itself.
  const excludedIds = new Set(
    marks
      .filter(({ isWatched, opinion }) => isWatched || opinion !== "neutral")
      .map(({ filmId }) => filmId),
  );
  const unseen = candidates.filter((film) => !excludedIds.has(film.id));

  const ranked = !taste
    ? []
    : unseen
        .flatMap((film) => {
          const vector = vectors.get(film.id);
          return vector
            ? [{ film, vector, score: cosineSimilarity(vector, taste) }]
            : [];
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_RECOMMENDATIONS)
        .map(({ film, vector }) => ({
          film,
          closestLikedId: findClosest(vector, likedVectors),
        }));

  const likedCount = new Set(
    marks.filter(({ opinion }) => opinion === "liked").map((m) => m.filmId),
  ).size;
  return likedCount >= MIN_LIKED_FILMS ? ranked : fillWithPopular(ranked, unseen);
};

const POPULAR_SHARE = 0.5;

/** Mixes both kinds, so a weak profile does not hide the popular films. */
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
