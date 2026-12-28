import type { FilmVectors } from "@shared/contract.ts";
import { getGenreName } from "@shared/genres.ts";
import { encodeVector } from "@shared/vector.ts";
import type { FilmStore } from "../db/film-store.ts";
import type { StoredVector, VectorStore } from "../db/vector-store.ts";
import type { Embedder } from "./embedder.ts";
import type { StoredFilm } from "./film-record.ts";

const BATCH_SIZE = 16;

export interface VectorService {
  readonly listCatalog: () => FilmVectors;
  /** Creates missing and outdated vectors of stored films. */
  readonly ensure: (
    filmIds: readonly number[],
    signal?: AbortSignal,
  ) => Promise<void>;
  readonly read: (filmIds: readonly number[]) => FilmVectors;
}

export interface VectorServiceDependencies {
  readonly films: FilmStore;
  readonly vectors: VectorStore;
  readonly embedder: Embedder;
}

interface PendingVector {
  readonly filmId: number;
  readonly text: string;
  readonly textHash: string;
}

export const getEmbeddingText = ({
  overview,
  genreIds,
  cast,
}: Pick<StoredFilm, "overview" | "genreIds" | "cast">): string =>
  [
    overview ?? "",
    genreIds.map(getGenreName).join(", "),
    cast.map(({ name }) => name).join(", "),
  ]
    .filter((text) => text !== "")
    .join("\n");

const splitIntoBatches = <Item>(items: readonly Item[]): Item[][] =>
  Array.from({ length: Math.ceil(items.length / BATCH_SIZE) }, (_, index) =>
    items.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
  );

export const createVectorService = ({
  films,
  vectors,
  embedder,
}: VectorServiceDependencies): VectorService => {
  const toFilmVectors = (stored: readonly StoredVector[]): FilmVectors => ({
    model: embedder.model,
    dimensions: embedder.dimensions,
    vectors: Object.fromEntries(
      stored.map(({ filmId, vector }) => [String(filmId), vector]),
    ),
  });

  const findPending = (filmId: number): PendingVector[] => {
    const film = films.get(filmId);
    if (film === null) return [];
    const text = getEmbeddingText(film);
    const textHash = Bun.hash(text).toString(36);
    const isUpToDate = vectors.get(filmId)?.textHash === textHash;
    return text === "" || isUpToDate ? [] : [{ filmId, text, textHash }];
  };

  return {
    listCatalog: () => toFilmVectors(vectors.listCatalog()),
    read: (filmIds) =>
      toFilmVectors(
        filmIds.flatMap((filmId) => vectors.get(filmId) ?? []),
      ),
    ensure: async (filmIds, signal) => {
      for (const batch of splitIntoBatches(filmIds.flatMap(findPending))) {
        if (signal?.aborted) return;
        const embeddings = await embedder.embed(batch.map(({ text }) => text));
        batch.forEach(({ filmId, textHash }, index) => {
          const embedding = embeddings[index];
          if (embedding === undefined) return;
          vectors.save({ filmId, textHash, vector: encodeVector(embedding) });
        });
      }
    },
  };
};
