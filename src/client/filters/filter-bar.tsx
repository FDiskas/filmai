import type { Film } from "@shared/film";
import { GENRES } from "@shared/genres";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActorFilter } from "./actor-filter.tsx";
import { countActiveFilters } from "./film-filter.ts";
import {
  type FilterOption,
  getActorOptions,
  getServiceOptions,
} from "./filter-options.ts";
import type { useFilmFilter } from "./use-film-filter.ts";

const ANY = "any";
const RATING_OPTIONS = [6, 7, 7.5, 8, 8.5, 9].map((rating) => ({
  id: rating,
  name: `IMDb ${rating}+`,
}));
const RUNTIME_OPTIONS = [90, 120, 150, 180].map((minutes) => ({
  id: minutes,
  name: `Up to ${minutes} min`,
}));

const OptionFilter = <Id extends string | number>({
  label,
  anyLabel,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly anyLabel: string;
  readonly options: readonly FilterOption<Id>[];
  readonly value: Id | null;
  readonly onChange: (value: Id | null) => void;
}) => (
  <Select
    value={value === null ? ANY : String(value)}
    onValueChange={(selected) =>
      onChange(options.find(({ id }) => String(id) === selected)?.id ?? null)
    }
  >
    <SelectTrigger aria-label={label}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value={ANY}>{anyLabel}</SelectItem>
      {options.map(({ id, name }) => (
        <SelectItem key={id} value={String(id)}>
          {name}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const YEAR_LENGTH = 4;

const YearFilter = ({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: number | null;
  readonly onChange: (year: number | null) => void;
}) => (
  <Input
    key={value}
    aria-label={label}
    placeholder={label}
    inputMode="numeric"
    maxLength={YEAR_LENGTH}
    defaultValue={value ?? ""}
    onChange={({ target }) => {
      if (target.value === "") onChange(null);
      else if (/^\d{4}$/.test(target.value)) onChange(Number(target.value));
    }}
    className="w-26"
  />
);

type FilterBarProps = ReturnType<typeof useFilmFilter> & {
  /** The unfiltered films of the page. They define the actor and service options. */
  readonly films: readonly Film[];
};

export const FilterBar = ({
  films,
  filter,
  setFilter,
  clearFilter,
}: FilterBarProps) => {
  const actors = useMemo(() => getActorOptions(films), [films]);
  const services = useMemo(() => getServiceOptions(films), [films]);
  return (
    <div role="group" aria-label="Filters" className="flex flex-wrap items-center gap-2">
      <OptionFilter
        label="Genre"
        anyLabel="Any genre"
        options={GENRES}
        value={filter.genreId}
        onChange={(genreId) => setFilter({ genreId })}
      />
      <OptionFilter
        label="Minimum IMDb rating"
        anyLabel="Any rating"
        options={RATING_OPTIONS}
        value={filter.minImdbRating}
        onChange={(minImdbRating) => setFilter({ minImdbRating })}
      />
      <YearFilter
        label="From year"
        value={filter.yearFrom}
        onChange={(yearFrom) => setFilter({ yearFrom })}
      />
      <YearFilter
        label="To year"
        value={filter.yearTo}
        onChange={(yearTo) => setFilter({ yearTo })}
      />
      <OptionFilter
        label="Length"
        anyLabel="Any length"
        options={RUNTIME_OPTIONS}
        value={filter.maxRuntimeMinutes}
        onChange={(maxRuntimeMinutes) => setFilter({ maxRuntimeMinutes })}
      />
      <OptionFilter
        label="Watch service"
        anyLabel="Any service"
        options={services}
        value={filter.serviceId}
        onChange={(serviceId) => setFilter({ serviceId })}
      />
      <ActorFilter
        actors={actors}
        actorId={filter.actorId}
        onChange={(actorId) => setFilter({ actorId })}
      />
      {countActiveFilters(filter) > 0 && (
        <Button variant="ghost" onClick={clearFilter}>
          Clear filters
        </Button>
      )}
    </div>
  );
};
