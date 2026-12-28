import { isVisibleInRegion } from "@shared/film";
import { useMemo } from "react";
import { useFilmsByIds } from "@/films/catalog";
import { FilmRow } from "@/films/film-row";
import { usePersonalMarks } from "@/marks/personal-marks";
import { useRecommendations } from "./use-recommendations.ts";

const ROW_LENGTH = 20;

const WatchListRow = () => {
  const marks = usePersonalMarks();
  const ids = useMemo(
    () => marks.filter(({ isOnWatchList }) => isOnWatchList).map(({ filmId }) => filmId),
    [marks],
  );
  const films = useFilmsByIds(ids).films.filter(isVisibleInRegion);
  if (films.length === 0) return null;
  return <FilmRow title="My watch list" films={films.slice(0, ROW_LENGTH)} href="/lists" />;
};

const PicksRow = () => {
  const { recommendations } = useRecommendations(usePersonalMarks());
  const films = recommendations
    .filter(({ closestLikedId }) => closestLikedId !== null)
    .map(({ film }) => film);
  if (films.length === 0) return null;
  return <FilmRow title="Picked for you" films={films.slice(0, ROW_LENGTH)} href="/for-you" />;
};

/** The rows that depend on the marks of the user. Without marks nothing is shown. */
export const PersonalRows = () => (
  <>
    <WatchListRow />
    <PicksRow />
  </>
);
