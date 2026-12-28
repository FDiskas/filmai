import type { Film } from "@shared/film";
import { GENRES } from "@shared/genres";
import { SlidersHorizontalIcon, XIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollRow } from "@/components/ui/scroll-row";
import { describeActiveFilters } from "./active-filters.ts";
import { ActorFilter } from "./actor-filter.tsx";
import { countActiveFilters, filterFilms } from "./film-filter.ts";
import {
  type FilterOption,
  getActorOptions,
  getServiceOptions,
} from "./filter-options.ts";
import type { useFilmFilter } from "./use-film-filter.ts";

const ANY = "any";
const FIELD_CLASS = "min-w-0 space-y-2";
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
}) => {
  const triggerId = useId();
  return (
    <div className={FIELD_CLASS}>
      <Label htmlFor={triggerId}>{label}</Label>
      <Select
        value={value === null ? ANY : String(value)}
        onValueChange={(selected) =>
          onChange(options.find(({ id }) => String(id) === selected)?.id ?? null)
        }
      >
        <SelectTrigger id={triggerId} className="w-full">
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
    </div>
  );
};

const YEAR_LENGTH = 4;

const YearFilter = ({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: number | null;
  readonly onChange: (year: number | null) => void;
}) => {
  const inputId = useId();
  /** The typed text, until the field loses the focus. A part of a year is not a filter yet. */
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className={FIELD_CLASS}>
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        placeholder="Any year"
        inputMode="numeric"
        maxLength={YEAR_LENGTH}
        value={draft ?? value ?? ""}
        onBlur={() => setDraft(null)}
        onChange={({ target }) => {
          setDraft(target.value);
          if (target.value === "") onChange(null);
          else if (/^\d{4}$/.test(target.value)) onChange(Number(target.value));
        }}
      />
    </div>
  );
};

type FilterBarProps = ReturnType<typeof useFilmFilter> & {
  /** The unfiltered films of the page. They define the genre, actor, and service options. */
  readonly films: readonly Film[];
};

/** Escape first closes the actor suggestions, and only then the dialog. */
const keepOpenForSuggestions = (event: KeyboardEvent): void => {
  const { target } = event;
  if (target instanceof HTMLElement && target.ariaExpanded === "true") event.preventDefault();
};

/** Focus on the first field would open the keyboard of a phone over the other filters. */
const focusDialogItself = (event: Event): void => {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
};

/** A sheet at the bottom of a phone, near the thumb, and a dialog on wide screens. */
const SHEET_CLASS =
  "top-auto bottom-0 left-0 max-h-[85dvh] max-w-none translate-x-0 translate-y-0 gap-4 overflow-y-auto rounded-b-none rounded-t-xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=open]:slide-in-from-bottom sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:p-6";

const FilterDialog = ({
  films,
  filter,
  setFilter,
  clearFilter,
  actors,
  services,
}: FilterBarProps & {
  readonly actors: readonly FilterOption<number>[];
  readonly services: readonly FilterOption<string>[];
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const activeCount = countActiveFilters(filter);
  const shownCount = filterFilms(films, filter).length;
  const filmCount = `${shownCount} ${shownCount === 1 ? "film" : "films"}`;
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Chip>
          <SlidersHorizontalIcon aria-hidden />
          Filters
          {activeCount > 0 && <span className="text-primary tabular-nums">{activeCount}</span>}
        </Chip>
      </DialogTrigger>
      <DialogContent
        className={SHEET_CLASS}
        onOpenAutoFocus={focusDialogItself}
        onEscapeKeyDown={keepOpenForSuggestions}
      >
        <DialogTitle>Filters</DialogTitle>
        <DialogDescription className="sr-only">
          The list changes at once when you select a filter.
        </DialogDescription>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <ActorFilter
            actors={actors}
            actorId={filter.actorId}
            onChange={(actorId) => setFilter({ actorId })}
          />
          <OptionFilter
            label="Genre"
            anyLabel="Any genre"
            options={GENRES}
            value={filter.genreId}
            onChange={(genreId) => setFilter({ genreId })}
          />
          <OptionFilter
            label="IMDb rating"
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
            label="Until year"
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
        </div>
        <p role="status" className="sr-only">
          {filmCount} found
        </p>
        <div className="flex gap-2">
          <Button variant="outline" disabled={activeCount === 0} onClick={clearFilter}>
            Reset
          </Button>
          <Button className="flex-1" onClick={() => setIsOpen(false)}>
            Show {filmCount}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/** One line: all filters in a dialog, the active filters, and a shortcut to each genre. */
export const FilterBar = (props: FilterBarProps) => {
  const { films, filter, setFilter } = props;
  const actors = useMemo(() => getActorOptions(films), [films]);
  const services = useMemo(() => getServiceOptions(films), [films]);
  const otherGenres = useMemo(() => {
    const usedIds = new Set(films.flatMap(({ genreIds }) => genreIds));
    return GENRES.filter(({ id }) => usedIds.has(id) && id !== filter.genreId);
  }, [films, filter.genreId]);
  return (
    <ScrollRow role="group" aria-label="Filters">
      <FilterDialog {...props} actors={actors} services={services} />
      {describeActiveFilters(filter, { actors, services }).map(({ key, label }) => (
        <Chip
          key={key}
          isSelected
          aria-label={`Remove the filter ${label}`}
          onClick={() => setFilter({ [key]: null })}
        >
          {label}
          <XIcon aria-hidden />
        </Chip>
      ))}
      {otherGenres.map(({ id, name }) => (
        <Chip
          key={id}
          aria-label={`Show only ${name}`}
          onClick={() => setFilter({ genreId: id })}
        >
          {name}
        </Chip>
      ))}
    </ScrollRow>
  );
};
