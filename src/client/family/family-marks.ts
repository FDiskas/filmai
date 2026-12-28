import { PositiveInt, sqliteFalse, sqliteTrue } from "@evolu/common";
import { useCallback, useMemo } from "react";
import { createQuery, useQuery } from "@/evolu/app";
import { createFamilyMarkId, type FamilyMemberId } from "@/evolu/schema";
import {
  completeMarkChange,
  type FilmMark,
  hasMark,
  type MarkChange,
  markChangeToColumns,
  markFromRow,
} from "@/marks/mark";
import type { FamilyConnection } from "./family-actions.ts";
import { useActiveFamily } from "./family-context.tsx";
import type { FamilyMember } from "./family-state.ts";
import { canEditFamilyMarks } from "./permissions.ts";

export interface FamilyMark extends FilmMark {
  readonly member: FamilyMember;
}

const familyMarksQuery = createQuery((db) =>
  db
    .selectFrom("familyMark")
    .select([
      "filmId",
      "memberId",
      "isWatched",
      "opinion",
      "isOnWatchList",
      "ownerId",
    ])
    .where("isDeleted", "is not", 1)
    .orderBy((eb) => eb.fn.coalesce("updatedAt", "createdAt"), "desc"),
);

const NO_MARKS: readonly FamilyMark[] = [];

/** Shared marks of the current members, newest first. */
export const useFamilyMarks = (): readonly FamilyMark[] => {
  const rows = useQuery(familyMarksQuery);
  const family = useActiveFamily();
  return useMemo(() => {
    if (!family) return NO_MARKS;
    const membersById = new Map(
      family.workspace.members.map((member) => [member.id, member]),
    );
    return rows.flatMap((row) => {
      const member = row.memberId && membersById.get(row.memberId);
      const isShown =
        member && row.filmId !== null && row.ownerId === family.connection.owner.id;
      if (!isShown) return [];
      const mark = { filmId: row.filmId, member, ...markFromRow(row) };
      return hasMark(mark) ? [mark] : [];
    });
  }, [rows, family]);
};

export const useSetFamilyMark = () => {
  const family = useActiveFamily();
  return useCallback(
    (filmId: number, change: MarkChange) => {
      if (!family) return;
      const { connection, workspace } = family;
      if (!canEditFamilyMarks(workspace.self)) return;
      connection.evolu.upsert(
        "familyMark",
        {
          id: createFamilyMarkId(workspace.self.id, filmId),
          filmId: PositiveInt.orThrow(filmId),
          memberId: workspace.self.id,
          isDeleted: sqliteFalse,
          ...markChangeToColumns(completeMarkChange(change)),
        },
        { owner: connection.owner },
      );
    },
    [family],
  );
};

export const deleteFamilyMark = (
  { evolu, owner }: FamilyConnection,
  memberId: FamilyMemberId,
  filmId: number,
): void => {
  evolu.update(
    "familyMark",
    { id: createFamilyMarkId(memberId, filmId), isDeleted: sqliteTrue },
    { owner },
  );
};
