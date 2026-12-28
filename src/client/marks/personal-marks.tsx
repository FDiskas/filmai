import { PositiveInt } from "@evolu/common";
import { createContext, type ReactNode, use, useCallback, useMemo } from "react";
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

const usePersonalMarksQuery = (): readonly FilmMark[] => {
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

interface PersonalMarks {
  readonly marks: readonly FilmMark[];
  readonly marksByFilmId: ReadonlyMap<number, FilmMark>;
}

const PersonalMarksContext = createContext<PersonalMarks>({
  marks: [],
  marksByFilmId: new Map(),
});

/** Reads the marks once, because a page can show hundreds of films that each need their mark. */
export const PersonalMarksProvider = ({ children }: { readonly children: ReactNode }) => {
  const marks = usePersonalMarksQuery();
  const value = useMemo(
    () => ({ marks, marksByFilmId: new Map(marks.map((mark) => [mark.filmId, mark])) }),
    [marks],
  );
  return <PersonalMarksContext value={value}>{children}</PersonalMarksContext>;
};

export const usePersonalMarks = (): readonly FilmMark[] => use(PersonalMarksContext).marks;

export const usePersonalMark = (filmId: number): MarkState =>
  use(PersonalMarksContext).marksByFilmId.get(filmId) ?? EMPTY_MARK;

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
