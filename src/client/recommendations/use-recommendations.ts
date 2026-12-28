import { useMemo } from "react";
import { useCatalog, useFilmsByIds } from "@/films/catalog";
import type { FilmMark } from "@/marks/mark";
import { rankFilms } from "./ranking.ts";

/** Ranks on this device, so it also works offline. */
export const useRecommendations = (marks: readonly FilmMark[]) => {
  const { films, error } = useCatalog();
  const opinionIds = useMemo(
    () => [
      ...new Set(
        marks
          .filter(({ opinion }) => opinion !== "neutral")
          .map(({ filmId }) => filmId),
      ),
    ],
    [marks],
  );
  const { films: markedFilms, isPending } = useFilmsByIds(opinionIds);
  const recommendations = useMemo(
    () => rankFilms({ candidates: films, marks, markedFilms }),
    [films, marks, markedFilms],
  );
  return { recommendations, markedFilms, isPending, error };
};
