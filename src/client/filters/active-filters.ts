import { getGenreName } from "@shared/genres";
import type { FilmFilter } from "./film-filter.ts";
import type { FilterOption } from "./filter-options.ts";

export interface ActiveFilter {
  readonly key: keyof FilmFilter;
  readonly label: string;
}

interface OptionNames {
  readonly actors: readonly FilterOption<number>[];
  readonly services: readonly FilterOption<string>[];
}

const findName = <Id>(options: readonly FilterOption<Id>[], id: Id): string | undefined =>
  options.find((option) => option.id === id)?.name;

/** The filters that are set, with a short text for each of them. */
export const describeActiveFilters = (
  filter: FilmFilter,
  { actors, services }: OptionNames,
): ActiveFilter[] => {
  const labelFactories: {
    [Key in keyof FilmFilter]: (value: NonNullable<FilmFilter[Key]>) => string;
  } = {
    genreId: getGenreName,
    minImdbRating: (rating) => `IMDb ${rating}+`,
    yearFrom: (year) => `From ${year}`,
    yearTo: (year) => `Until ${year}`,
    maxRuntimeMinutes: (minutes) => `Up to ${minutes} min`,
    serviceId: (id) => findName(services, id) ?? "Watch service",
    actorId: (id) => findName(actors, id) ?? "Actor",
  };
  const describe = <Key extends keyof FilmFilter>(key: Key): ActiveFilter[] => {
    const value = filter[key];
    return value === null ? [] : [{ key, label: labelFactories[key](value) }];
  };
  return (Object.keys(labelFactories) as (keyof FilmFilter)[]).flatMap((key) => describe(key));
};
