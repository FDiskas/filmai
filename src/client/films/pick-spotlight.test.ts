import { describe, expect, test } from "bun:test";
import { EMPTY_MARK, type MarkState } from "@/marks/mark";
import { createFilm } from "@/test/create-film";
import { pickSpotlight } from "./pick-spotlight.ts";

const createCandidate = (id: number, popularity: number) =>
  createFilm({ id, popularity, backdropUrl: "/images/backdrop.jpg", imdbRating: 8 });

const FILMS = [createCandidate(1, 10), createCandidate(2, 30), createCandidate(3, 20)];

const pickWithMark = (mark: Partial<MarkState>): number | undefined =>
  pickSpotlight(FILMS, [{ filmId: 2, ...EMPTY_MARK, ...mark }])?.id;

describe("pickSpotlight", () => {
  test("picks the most popular film", () => {
    expect(pickSpotlight(FILMS, [])?.id).toBe(2);
  });

  test("returns null without films", () => {
    expect(pickSpotlight([], [])).toBeNull();
  });

  test.each([
    ["no backdrop", { backdropUrl: null }],
    ["no description", { overview: null }],
    ["no rating", { imdbRating: null }],
    ["a low rating", { imdbRating: 6.9 }],
  ])("skips a film with %s", (_, part) => {
    expect(pickSpotlight([{ ...createCandidate(1, 10), ...part }], [])).toBeNull();
  });

  test("accepts the lowest good rating", () => {
    expect(pickSpotlight([{ ...createCandidate(1, 10), imdbRating: 7 }], [])?.id).toBe(1);
  });

  test("skips a watched film", () => {
    expect(pickWithMark({ isWatched: true })).toBe(3);
  });

  test("skips a disliked film", () => {
    expect(pickWithMark({ opinion: "disliked" })).toBe(3);
  });

  test("keeps a film on the watch list", () => {
    expect(pickWithMark({ isOnWatchList: true })).toBe(2);
  });
});
