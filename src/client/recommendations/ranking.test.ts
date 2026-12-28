import { describe, expect, test } from "bun:test";
import type { Film } from "@shared/film";
import { EMPTY_MARK, type FilmMark } from "@/marks/mark";
import { createFilm } from "@/test/create-film";
import { getSimilarity, rankFilms } from "./ranking.ts";

const DRAMA = 18;
const SCIENCE_FICTION = 878;
const ADVENTURE = 12;
const COMEDY = 35;

const mark = (filmId: number, change: Partial<FilmMark>): FilmMark => ({
  ...EMPTY_MARK,
  filmId,
  ...change,
});
const like = (id: number) => mark(id, { opinion: "liked" });
const dislike = (id: number) => mark(id, { opinion: "disliked" });

const film = (id: number, genreIds: number[], changes: Partial<Film> = {}): Film =>
  createFilm({ id, genreIds, cast: [], ...changes });

const LIKED = [
  film(1, [SCIENCE_FICTION, ADVENTURE]),
  film(2, [SCIENCE_FICTION]),
  film(3, [SCIENCE_FICTION, DRAMA]),
];
const THREE_LIKES = LIKED.map(({ id }) => like(id));
const SPACE = film(10, [SCIENCE_FICTION, ADVENTURE]);
const SPACE_DRAMA = film(11, [DRAMA, SCIENCE_FICTION, COMEDY]);
const COMEDY_FILM = film(12, [COMEDY], { releaseDate: "1980-01-01" });

const rankIds = (
  candidates: Film[],
  marks: FilmMark[],
  markedFilms: Film[] = LIKED,
): number[] =>
  rankFilms({ candidates, marks, markedFilms }).map((item) => item.film.id);

describe("rankFilms", () => {
  test("sorts by common traits and leaves out films without any", () => {
    expect(rankIds([COMEDY_FILM, SPACE_DRAMA, SPACE], THREE_LIKES)).toEqual([10, 11]);
  });

  test("other liked films give another order", () => {
    const comedies = [21, 22, 23].map((id) => film(id, [COMEDY]));
    const marks = comedies.map(({ id }) => like(id));
    expect(rankIds([SPACE_DRAMA, COMEDY_FILM], marks, comedies)[0]).toBe(12);
  });

  test("moves away from disliked films", () => {
    const withoutDislike = [film(20, [DRAMA]), film(21, [ADVENTURE])];
    const disliked = film(30, [DRAMA]);
    expect(rankIds(withoutDislike, [...THREE_LIKES, dislike(30)], [...LIKED, disliked])[0]).toBe(21);
  });

  test("the lead actors count", () => {
    const actor = { id: 7, name: "Ada Actor", character: null, profilePath: null };
    const liked = LIKED.map((item) => ({ ...item, cast: [actor] }));
    const candidates = [SPACE, { ...SPACE, id: 13, cast: [actor] }];
    expect(rankIds(candidates, THREE_LIKES, liked)[0]).toBe(13);
  });

  test("a higher IMDb rating decides between equal films", () => {
    const better = { ...SPACE, id: 14, imdbRating: 9 };
    expect(rankIds([SPACE, better], THREE_LIKES)).toEqual([14, 10]);
  });

  test("leaves out watched, liked, and disliked films", () => {
    const marks = [...THREE_LIKES, mark(10, { isWatched: true }), dislike(11)];
    const candidates = [...LIKED, SPACE, SPACE_DRAMA, { ...SPACE, id: 15 }];
    expect(rankIds(candidates, marks)).toEqual([15]);
  });

  test("keeps films from the watch list", () => {
    const marks = [...THREE_LIKES, mark(10, { isOnWatchList: true })];
    expect(rankIds([SPACE], marks)).toEqual([10]);
  });

  test("names the closest liked film", () => {
    const [recommendation] = rankFilms({
      candidates: [SPACE],
      marks: THREE_LIKES,
      markedFilms: LIKED,
    });
    expect(recommendation?.closestLikedId).toBe(1);
  });

  test("each reason comes from all liked films", () => {
    const liked = [film(1, [SCIENCE_FICTION]), film(2, [DRAMA]), film(3, [COMEDY])];
    const candidates = [film(40, [SCIENCE_FICTION]), film(41, [DRAMA]), film(42, [COMEDY])];
    const reasons = rankFilms({ candidates, marks: THREE_LIKES, markedFilms: liked }).map(
      ({ film: { id }, closestLikedId }) => [id, closestLikedId],
    );
    expect(new Map(reasons as [number, number][])).toEqual(new Map([[40, 1], [41, 2], [42, 3]]));
  });

  test("with fewer than 3 liked films adds popular films with a high rating", () => {
    const candidates = [
      createFilm({ id: 90, imdbRating: 8, popularity: 1 }),
      createFilm({ id: 91, imdbRating: 8, popularity: 9 }),
      createFilm({ id: 92, imdbRating: 6, popularity: 99 }),
    ];
    expect(rankIds(candidates, [])).toEqual([91, 90]);
  });

  test("with 3 liked films adds no popular films", () => {
    const popular = { ...COMEDY_FILM, imdbRating: 9 };
    expect(rankIds([popular], THREE_LIKES)).toEqual([]);
  });
});

test("the similarity to a film without traits is 0", () => {
  expect(getSimilarity(new Map(), new Map([["genre-18", 1]]))).toBe(0);
});
