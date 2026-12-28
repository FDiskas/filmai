import { MAX_FILMS_PER_REQUEST } from "@shared/contract";
import { decodeVector } from "@shared/vector";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useCatalog } from "@/films/catalog";
import { orpc } from "@/lib/rpc";
import type { FilmMark } from "@/marks/mark";
import { rankFilms, type VectorsById } from "./ranking.ts";

const useVectors = (markedIds: readonly number[]) => {
  const catalog = useQuery(orpc.catalog.vectors.queryOptions());
  const missingIds = useMemo(
    () =>
      catalog.data
        ? markedIds
            .filter((id) => !(id in catalog.data.vectors))
            .slice(0, MAX_FILMS_PER_REQUEST)
            .sort((a, b) => a - b)
        : [],
    [catalog.data, markedIds],
  );
  const extra = useQuery(
    orpc.films.vectors.queryOptions({
      input: { ids: missingIds },
      enabled: missingIds.length > 0,
    }),
  );
  const vectors = useMemo(
    (): VectorsById =>
      new Map(
        Object.entries({ ...catalog.data?.vectors, ...extra.data?.vectors }).map(
          ([id, encoded]) => [Number(id), decodeVector(encoded)],
        ),
      ),
    [catalog.data, extra.data],
  );
  return { vectors, isPending: catalog.isPending, error: catalog.error };
};

export const useRecommendations = (marks: readonly FilmMark[]) => {
  const { films, isPending: isCatalogPending } = useCatalog();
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
  const { vectors, isPending, error } = useVectors(opinionIds);
  const recommendations = useMemo(
    () => rankFilms({ candidates: films, marks, vectors }),
    [films, marks, vectors],
  );
  return {
    recommendations,
    isPending: isCatalogPending || isPending,
    error,
  };
};
