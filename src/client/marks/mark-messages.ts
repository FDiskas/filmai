import type { Opinion } from "@/evolu/schema";
import type { MarkChange, MarkState } from "./mark.ts";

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

/** Confirms one change to the user. */
export const describeMarkChange = ({
  isWatched,
  isOnWatchList,
  opinion,
}: MarkChange): string => {
  if (isWatched !== undefined) {
    return isWatched ? "Marked as watched" : "Removed from watched";
  }
  if (isOnWatchList !== undefined) {
    return isOnWatchList ? "Added to the watch list" : "Removed from the watch list";
  }
  return `Opinion saved: ${OPINION_LABELS[opinion ?? "neutral"]}`;
};
