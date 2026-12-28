import {
  booleanToSqliteBoolean,
  type PositiveInt,
  type SqliteBoolean,
} from "@evolu/common";
import type { Opinion } from "@/evolu/schema";

/** The three independent parts of a mark. */
export interface MarkState {
  readonly isWatched: boolean;
  readonly opinion: Opinion;
  readonly isOnWatchList: boolean;
}

export type MarkChange = Partial<MarkState>;

export interface FilmMark extends MarkState {
  readonly filmId: number;
}

export interface MarkRow {
  readonly filmId: PositiveInt | null;
  readonly isWatched: SqliteBoolean | null;
  readonly opinion: Opinion | null;
  readonly isOnWatchList: SqliteBoolean | null;
}

export const EMPTY_MARK: MarkState = {
  isWatched: false,
  opinion: "neutral",
  isOnWatchList: false,
};

/**
 * A watched film leaves the watch list. The user can add it again to watch it once more, so a
 * change that names the watch list keeps its value.
 */
export const completeMarkChange = (change: MarkChange): MarkChange =>
  change.isWatched === true ? { isOnWatchList: false, ...change } : change;

export const markChangeToColumns = (change: MarkChange) => ({
  ...(change.isWatched !== undefined && {
    isWatched: booleanToSqliteBoolean(change.isWatched),
  }),
  ...(change.opinion !== undefined && { opinion: change.opinion }),
  ...(change.isOnWatchList !== undefined && {
    isOnWatchList: booleanToSqliteBoolean(change.isOnWatchList),
  }),
});

export const markFromRow = (row: MarkRow): MarkState => ({
  isWatched: row.isWatched === 1,
  opinion: row.opinion ?? EMPTY_MARK.opinion,
  isOnWatchList: row.isOnWatchList === 1,
});

export const hasMark = (mark: MarkState): boolean =>
  mark.isWatched || mark.isOnWatchList || mark.opinion !== EMPTY_MARK.opinion;
