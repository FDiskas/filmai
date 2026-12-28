import { describe, expect, test } from "bun:test";
import { completeMarkChange, hasMark, markFromRow, EMPTY_MARK } from "./mark.ts";

describe("completeMarkChange", () => {
  test("a watched film leaves the watch list", () => {
    expect(completeMarkChange({ isWatched: true })).toEqual({
      isWatched: true,
      isOnWatchList: false,
    });
  });

  test("a watched film can be put on the watch list again", () => {
    expect(completeMarkChange({ isOnWatchList: true })).toEqual({ isOnWatchList: true });
  });

  test("an undo restores a film that is watched and on the watch list", () => {
    const previous = { isWatched: true, opinion: "liked", isOnWatchList: true } as const;
    expect(completeMarkChange(previous)).toEqual(previous);
  });

  test("removing the watched mark does not touch the watch list", () => {
    expect(completeMarkChange({ isWatched: false })).toEqual({ isWatched: false });
  });
});

test("an empty row is an empty mark", () => {
  const row = { filmId: null, isWatched: null, opinion: null, isOnWatchList: null };
  expect(markFromRow(row)).toEqual(EMPTY_MARK);
});

test("a neutral film without other marks has no mark", () => {
  expect(hasMark(EMPTY_MARK)).toBe(false);
});
