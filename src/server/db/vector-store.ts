import type { Database } from "bun:sqlite";

export interface StoredVector {
  readonly filmId: number;
  readonly textHash: string;
  /** Base64, see `encodeVector`. */
  readonly vector: string;
}

export interface VectorStore {
  readonly get: (filmId: number) => StoredVector | null;
  readonly save: (vector: StoredVector) => void;
  readonly listCatalog: () => StoredVector[];
}

export const createVectorStore = (
  database: Database,
  model: string,
): VectorStore => {
  const columns =
    "film_id AS filmId, text_hash AS textHash, vector FROM film_vectors";
  const select = database.query<StoredVector, [number, string]>(
    `SELECT ${columns} WHERE film_id = ? AND model = ?`,
  );
  const selectCatalog = database.query<StoredVector, [string]>(
    `SELECT ${columns} JOIN films ON films.id = film_id WHERE is_catalog = 1 AND model = ?`,
  );
  const upsert = database.query(
    `INSERT INTO film_vectors (film_id, model, text_hash, vector) VALUES (?, ?, ?, ?)
     ON CONFLICT (film_id) DO UPDATE SET
       model = excluded.model, text_hash = excluded.text_hash, vector = excluded.vector`,
  );
  return {
    get: (filmId) => select.get(filmId, model),
    save: ({ filmId, textHash, vector }) => {
      upsert.run(filmId, model, textHash, vector);
    },
    listCatalog: () => selectCatalog.all(model),
  };
};
