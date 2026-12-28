import { describe, expect, test } from "bun:test";
import { EMPTY_MARK, type FilmMark } from "@/marks/mark";
import { createFilm } from "@/test/create-film";
import { cosineSimilarity, rankFilms, type VectorsById } from "./ranking.ts";

const vector = (...values: number[]) => Float32Array.from(values);
const mark = (filmId: number, change: Partial<FilmMark>): FilmMark => ({
  ...EMPTY_MARK,
  filmId,
  ...change,
});
const films = (...ids: number[]) => ids.map((id) => createFilm({ id }));

const VECTORS: VectorsById = new Map([
  [1, vector(1, 0)],
  [2, vector(0.9, 0.1)],
  [3, vector(0.8, 0.2)],
  [10, vector(0.95, 0.05)],
  [11, vector(0.5, 0.5)],
  [12, vector(0, 1)],
]);
const THREE_LIKES = [1, 2, 3].map((id) => mark(id, { opinion: "liked" }));

const rankIds = (candidateIds: number[], marks: FilmMark[]): number[] =>
  rankFilms({ candidates: films(...candidateIds), marks, vectors: VECTORS }).map(
    ({ film }) => film.id,
  );

describe("rankFilms", () => {
  test("sorts by similarity to the liked films", () => {
    expect(rankIds([12, 11, 10], THREE_LIKES)).toEqual([10, 11, 12]);
  });

  test("moves away from disliked films", () => {
    const marks = [
      mark(1, { opinion: "liked" }),
      mark(12, { opinion: "liked" }),
      mark(11, { opinion: "liked" }),
      mark(2, { opinion: "disliked" }),
    ];
    const vectors = new Map([...VECTORS, [20, vector(0.1, 0.9)] as const]);
    const [first] = rankFilms({ candidates: films(10, 20), marks, vectors });
    expect(first?.film.id).toBe(20);
  });

  test("leaves out watched, liked, and disliked films", () => {
    const marks = [
      ...THREE_LIKES,
      mark(10, { isWatched: true }),
      mark(11, { opinion: "disliked" }),
    ];
    expect(rankIds([1, 10, 11, 12], marks)).toEqual([12]);
  });

  test("keeps films from the watch list", () => {
    const marks = [...THREE_LIKES, mark(10, { isOnWatchList: true })];
    expect(rankIds([10], marks)).toEqual([10]);
  });

  test("names the closest liked film", () => {
    const [recommendation] = rankFilms({
      candidates: films(12),
      marks: THREE_LIKES,
      vectors: VECTORS,
    });
    expect(recommendation?.closestLikedId).toBe(3);
  });

  test("with fewer than 3 liked films adds popular films with a high rating", () => {
    const candidates = [
      createFilm({ id: 90, imdbRating: 8, popularity: 1 }),
      createFilm({ id: 91, imdbRating: 8, popularity: 9 }),
      createFilm({ id: 92, imdbRating: 6, popularity: 99 }),
    ];
    const ids = rankFilms({ candidates, marks: [], vectors: VECTORS }).map(
      ({ film }) => film.id,
    );
    expect(ids).toEqual([91, 90]);
  });

  test("with 3 liked films adds no popular films", () => {
    const candidates = [createFilm({ id: 90, imdbRating: 9 })];
    expect(rankFilms({ candidates, marks: THREE_LIKES, vectors: VECTORS })).toEqual([]);
  });
});

test("cosineSimilarity of an empty vector is 0", () => {
  expect(cosineSimilarity(vector(0, 0), vector(1, 0))).toBe(0);
});
