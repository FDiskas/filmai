import type { Database } from "bun:sqlite";
import { type Clock, DAY_MS } from "../time.ts";

const CANDIDATE_MAX_AGE_MS = 30 * DAY_MS;

export interface Candidate {
  readonly filmId: number;
  readonly imdbNumber: number | null;
  readonly isFeature: boolean;
}

/** Remembers checked films, so that rejected films cost no TMDB request in the next import. */
export interface CandidateStore {
  readonly get: (filmId: number) => Candidate | null;
  readonly save: (candidate: Candidate) => void;
}

interface CandidateRow {
  readonly imdbNumber: number | null;
  readonly isFeature: number;
}

export const createCandidateStore = (
  database: Database,
  now: Clock,
): CandidateStore => {
  const select = database.query<CandidateRow, [number, number]>(
    `SELECT imdb_number AS imdbNumber, is_feature AS isFeature
     FROM candidates WHERE film_id = ? AND checked_at > ?`,
  );
  const upsert = database.query(
    `INSERT OR REPLACE INTO candidates (film_id, imdb_number, is_feature, checked_at)
     VALUES (?, ?, ?, ?)`,
  );
  return {
    get: (filmId) => {
      const row = select.get(filmId, now() - CANDIDATE_MAX_AGE_MS);
      return row === null
        ? null
        : { filmId, imdbNumber: row.imdbNumber, isFeature: row.isFeature === 1 };
    },
    save: ({ filmId, imdbNumber, isFeature }) => {
      upsert.run(filmId, imdbNumber, isFeature ? 1 : 0, now());
    },
  };
};
