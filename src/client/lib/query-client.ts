import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient } from "@tanstack/react-query";
import type { PersistQueryClientOptions } from "@tanstack/react-query-persist-client";
import { createStore, del, get, set } from "idb-keyval";

const ONE_HOUR_MS = 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * ONE_HOUR_MS;

/** Increase it when the shape of cached films changes. */
const CACHE_VERSION = "2";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: ONE_HOUR_MS,
      // `maxAge` below limits the stored data. A 30-day timer would overflow and fire at once.
      gcTime: Infinity,
      networkMode: "offlineFirst",
      retry: 1,
    },
  },
});

const store = createStore("filmai-query-cache", "queries");

// Watchmode allows a cache of at most 30 days, so older entries are dropped.
export const persistOptions: Omit<PersistQueryClientOptions, "queryClient"> = {
  persister: createAsyncStoragePersister({
    storage: {
      getItem: async (key) => (await get<string>(key, store)) ?? null,
      setItem: (key, value) => set(key, value, store),
      removeItem: (key) => del(key, store),
    },
  }),
  maxAge: THIRTY_DAYS_MS,
  buster: CACHE_VERSION,
};
