import { PositiveInt } from "@evolu/common";
import { useCallback, useMemo } from "react";
import { createQuery, useEvolu, useQuery } from "@/evolu/app";
import { createMarkId } from "@/evolu/schema";
import {
  completeMarkChange,
  EMPTY_MARK,
  type FilmMark,
  type MarkChange,
  markChangeToColumns,
  markFromRow,
  type MarkState,
} from "./mark.ts";

// Newest first, so lists show the last marked film at the top.
const personalMarksQuery = createQuery((db) =>
  db
    .selectFrom("mark")
    .select(["filmId", "isWatched", "opinion", "isOnWatchList"])
    .where("isDeleted", "is not", 1)
    .orderBy((eb) => eb.fn.coalesce("updatedAt", "createdAt"), "desc"),
);

export const usePersonalMarks = (): readonly FilmMark[] => {
  const rows = useQuery(personalMarksQuery);
  return useMemo(
    () =>
      rows.flatMap((row) =>
        row.filmId === null
          ? []
          : [{ filmId: row.filmId, ...markFromRow(row) }],
      ),
    [rows],
  );
};

export const usePersonalMark = (filmId: number): MarkState => {
  const marks = usePersonalMarks();
  return marks.find((mark) => mark.filmId === filmId) ?? EMPTY_MARK;
};

export const useSetPersonalMark = () => {
  const evolu = useEvolu();
  return useCallback(
    (filmId: number, change: MarkChange) => {
      evolu.upsert("mark", {
        id: createMarkId(filmId),
        filmId: PositiveInt.orThrow(filmId),
        ...markChangeToColumns(completeMarkChange(change)),
      });
    },
    [evolu],
  );
};
