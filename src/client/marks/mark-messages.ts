import type { Opinion } from "@/evolu/schema";
import { EMPTY_MARK, type MarkChange, type MarkState } from "./mark.ts";

const OPINION_LABELS: Record<Opinion, string> = {
  liked: "liked",
  disliked: "disliked",
  neutral: "no opinion",
};

export const describeMark = (mark: MarkState): string =>
  [
    mark.isWatched && "watched",
    mark.opinion !== "neutral" && mark.opinion,
    mark.isOnWatchList && "on the watch list",
  ]
    .filter(Boolean)
    .join(", ");

/** Confirms one change to the user, with its effect on the watch list. */
export const describeMarkChange = (
  { isWatched, isOnWatchList, opinion }: MarkChange,
  previous: MarkState = EMPTY_MARK,
): string => {
  if (isWatched === true) {
    return previous.isOnWatchList
      ? "Marked as watched and removed from the watch list"
      : "Marked as watched";
  }
  if (isWatched === false) return "Removed from watched";
  if (isOnWatchList !== undefined) {
    return isOnWatchList ? "Added to the watch list" : "Removed from the watch list";
  }
  return `Opinion saved: ${OPINION_LABELS[opinion ?? "neutral"]}`;
};
