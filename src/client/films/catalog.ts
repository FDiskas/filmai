import type { Film, FilmPart } from "@shared/film";
import { MAX_FILMS_PER_REQUEST } from "@shared/contract";
import {
  keepPreviousData,
  type QueryClient,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";
import { isNetworkError, orpc } from "@/lib/rpc";
import { useRegion } from "@/profile/profile";

const IMPORT_POLL_INTERVAL_MS = 15_000;
const RECONNECT_INTERVAL_MS = 15_000;
const NO_FILMS: readonly Film[] = [];

export const useCatalogStatus = () =>
  useQuery(
    orpc.catalog.status.queryOptions({
      staleTime: 0,
      refetchInterval: ({ state }) => {
        if (state.error) return RECONNECT_INTERVAL_MS;
        return state.data?.isImportRunning ? IMPORT_POLL_INTERVAL_MS : false;
      },
    }),
  );

/** All catalog films that are visible in the user's region, also offline. */
export const useCatalog = () => {
  const region = useRegion();
  const { data: status } = useCatalogStatus();
  const { data, error, isPending } = useQuery(
    orpc.catalog.list.queryOptions({
      input: { region },
      // During the first import the catalog fills up step by step.
      refetchInterval: status?.isImportRunning ? IMPORT_POLL_INTERVAL_MS : false,
    }),
  );
  return { films: data?.films ?? NO_FILMS, error, isPending };
};

const chunk = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );

/** Finds a film in the saved results of other pages, so that it also opens offline. */
const findSavedFilm = (
  queryClient: QueryClient,
  { id, region }: { readonly id: number; readonly region: string },
): Film | undefined => {
  const openedFilm = queryClient.getQueryData(
    orpc.films.get.queryKey({ input: { id, region } }),
  );
  if (openedFilm) return openedFilm;
  const listResults = queryClient.getQueriesData<Film[]>({
    queryKey: orpc.films.getMany.key({ input: { region } }),
  });
  const searchResults = queryClient.getQueriesData<{
    films: Film[];
    unavailableFilms: Film[];
  }>({ queryKey: orpc.films.search.key({ input: { region } }) });
  return [
    ...listResults.flatMap(([, films]) => films ?? []),
    ...searchResults.flatMap(([, result]) =>
      result ? [...result.films, ...result.unavailableFilms] : [],
    ),
  ].find((film) => film.id === id);
};

/** Resolves ids to films in the same order. Films outside the catalog come from the server. */
export const useFilmsByIds = (ids: readonly number[]) => {
  const region = useRegion();
  const catalog = useCatalog();
  const catalogById = useMemo(
    () => new Map(catalog.films.map((film) => [film.id, film])),
    [catalog.films],
  );
  const missingIds = useMemo(
    () => ids.filter((id) => !catalogById.has(id)).sort((a, b) => a - b),
    [ids, catalogById],
  );
  const queryClient = useQueryClient();
  const { loadedFilms, isLoading } = useQueries({
    queries: catalog.isPending
      ? []
      : chunk(missingIds, MAX_FILMS_PER_REQUEST).map((chunkIds) =>
          orpc.films.getMany.queryOptions({
            input: { ids: chunkIds, region },
            placeholderData: keepPreviousData,
          }),
        ),
    combine: (results) => ({
      loadedFilms: results.flatMap(({ data }) => data ?? []),
      // Offline the request waits for the network, and nobody should wait with it.
      isLoading: results.some(
        ({ isPending, fetchStatus }) => isPending && fetchStatus !== "paused",
      ),
    }),
  });

  const films = useMemo(() => {
    const loadedById = new Map(loadedFilms.map((film) => [film.id, film]));
    return ids.flatMap(
      (id) =>
        catalogById.get(id) ??
        loadedById.get(id) ??
        findSavedFilm(queryClient, { id, region }) ??
        [],
    );
  }, [ids, catalogById, loadedFilms, queryClient, region]);
  return { films, isPending: catalog.isPending || isLoading };
};

/** Shows the catalog film at once and then the film with all of its parts, such as prices. */
export const useFilm = (id: number) => {
  const region = useRegion();
  const queryClient = useQueryClient();
  const catalog = useCatalog();
  const catalogFilm = catalog.films.find((film) => film.id === id);
  const loaded = useQuery(
    orpc.films.get.queryOptions({
      input: { id, region },
      enabled: !catalog.isPending,
    }),
  );
  const film =
    loaded.data ?? catalogFilm ?? findSavedFilm(queryClient, { id, region });
  return {
    film,
    error: loaded.error,
    /** True while the film can still get parts that the catalog does not have, such as prices. */
    isLoading: loaded.isFetching && loaded.data === undefined,
    isOffline: loaded.fetchStatus === "paused" || isNetworkError(loaded.error),
  };
};

const replaceFilm = (films: readonly Film[], updated: Film): Film[] =>
  films.map((film) => (film.id === updated.id ? updated : film));

/** Loads one missing part again and shows the raw error message when that fails. */
export const useRefreshFilmPart = () => {
  const region = useRegion();
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation(
    orpc.films.refreshPart.mutationOptions({
      onSuccess: (film) => {
        queryClient.setQueryData(
          orpc.catalog.list.queryKey({ input: { region } }),
          (data) => data && { films: replaceFilm(data.films, film) },
        );
        queryClient.setQueryData(
          orpc.films.get.queryKey({ input: { id: film.id, region } }),
          film,
        );
        queryClient.setQueriesData<Film[]>(
          { queryKey: orpc.films.getMany.key() },
          (films) => films && replaceFilm(films, film),
        );
        queryClient.setQueriesData<{ films: Film[]; unavailableFilms: Film[] }>(
          { queryKey: orpc.films.search.key() },
          (data) =>
            data && {
              films: replaceFilm(data.films, film),
              unavailableFilms: replaceFilm(data.unavailableFilms, film),
            },
        );
      },
      onError: (error) => toast.error(error.message),
    }),
  );
  return {
    refresh: (id: number, part: FilmPart) => mutate({ id, region, part }),
    isPending,
  };
};
