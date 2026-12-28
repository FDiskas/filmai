import { useMemo } from "react";
import { useSearchParams } from "wouter";
import type { FilmFilter } from "./film-filter.ts";

const PARAM_NAMES: Record<keyof FilmFilter, string> = {
  minImdbRating: "rating",
  genreId: "genre",
  yearFrom: "from",
  yearTo: "to",
  maxRuntimeMinutes: "runtime",
  serviceId: "service",
  actorId: "actor",
};

const parseNumber = (value: string | null): number | null => {
  if (value === null || value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** The filter lives in the URL, so the back button returns to the same filtered list. */
export const useFilmFilter = () => {
  const [params, setParams] = useSearchParams();
  const filter = useMemo((): FilmFilter => {
    const read = (key: keyof FilmFilter) => params.get(PARAM_NAMES[key]);
    return {
      minImdbRating: parseNumber(read("minImdbRating")),
      genreId: parseNumber(read("genreId")),
      yearFrom: parseNumber(read("yearFrom")),
      yearTo: parseNumber(read("yearTo")),
      maxRuntimeMinutes: parseNumber(read("maxRuntimeMinutes")),
      serviceId: read("serviceId"),
      actorId: parseNumber(read("actorId")),
    };
  }, [params]);

  const setFilter = (change: Partial<FilmFilter>): void =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const key of Object.keys(change) as (keyof FilmFilter)[]) {
          const value = change[key] ?? null;
          if (value === null) next.delete(PARAM_NAMES[key]);
          else next.set(PARAM_NAMES[key], String(value));
        }
        return next;
      },
      { replace: true },
    );

  const clearFilter = (): void =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const name of Object.values(PARAM_NAMES)) next.delete(name);
        return next;
      },
      { replace: true },
    );

  return { filter, setFilter, clearFilter };
};
