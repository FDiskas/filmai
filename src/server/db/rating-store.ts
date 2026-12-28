import type { Database } from "bun:sqlite";

export interface ImdbRating {
  readonly imdbNumber: number;
  readonly rating: number;
  readonly votes: number;
}

export interface RatingStore {
  readonly get: (imdbNumber: number) => ImdbRating | null;
  readonly saveAll: (ratings: readonly ImdbRating[]) => void;
}

export const createRatingStore = (database: Database): RatingStore => {
  const select = database.query<ImdbRating, [number]>(
    "SELECT imdb_number AS imdbNumber, rating, votes FROM imdb_ratings WHERE imdb_number = ?",
  );
  // Most ratings do not change between two datasets, so equal rows are not written again.
  const upsert = database.query(
    `INSERT INTO imdb_ratings (imdb_number, rating, votes) VALUES (?, ?, ?)
     ON CONFLICT (imdb_number) DO UPDATE SET rating = excluded.rating, votes = excluded.votes
     WHERE rating <> excluded.rating OR votes <> excluded.votes`,
  );
  const saveAll = database.transaction((ratings: readonly ImdbRating[]) => {
    for (const { imdbNumber, rating, votes } of ratings) {
      upsert.run(imdbNumber, rating, votes);
    }
  });
  return {
    get: (imdbNumber) => select.get(imdbNumber),
    saveAll: (ratings) => {
      saveAll(ratings);
    },
  };
};
