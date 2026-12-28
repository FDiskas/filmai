import { expect, test } from "bun:test";
import { EMPTY_MARK } from "./mark.ts";
import { describeMark, describeMarkChange } from "./mark-messages.ts";

test.each([
  [{ isWatched: true }, "Marked as watched"],
  [{ isWatched: false }, "Removed from watched"],
  [{ isOnWatchList: true }, "Added to the watch list"],
  [{ isOnWatchList: false }, "Removed from the watch list"],
  [{ opinion: "liked" }, "Opinion saved: liked"],
  [{ opinion: "neutral" }, "Opinion saved: no opinion"],
] as const)("%p is confirmed with %p", (change, message) => {
  expect(describeMarkChange(change)).toBe(message);
});

test("a mark lists all of its parts", () => {
  expect(describeMark({ isWatched: true, opinion: "liked", isOnWatchList: true })).toBe(
    "watched, liked, on the watch list",
  );
  expect(describeMark(EMPTY_MARK)).toBe("");
});
