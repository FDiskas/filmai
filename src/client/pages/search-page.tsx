import type { Film } from "@shared/film";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "wouter";
import { EmptyState, FilmGridSkeleton, PageHeading } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/films/catalog";
import { FilmGrid } from "@/films/film-card";
import { FilterBar } from "@/filters/filter-bar";
import {
  countActiveFilters,
  filterFilms,
  findFilmsByTitle,
} from "@/filters/film-filter";
import { useFilmFilter } from "@/filters/use-film-filter";
import { getRegionName } from "@/lib/region-name";
import { orpc } from "@/lib/rpc";
import { useRegion } from "@/profile/profile";

const NO_FILMS: readonly Film[] = [];

const formatFilmCount = (count: number): string =>
  `${count} ${count === 1 ? "film" : "films"}`;

const useFilmSearch = (query: string) => {
  const region = useRegion();
  const { films: catalogFilms } = useCatalog();
  const { data, error, isLoading } = useQuery(
    orpc.films.search.queryOptions({
      input: { query, region },
      enabled: query !== "",
    }),
  );
  // Catalog matches need no server, so the search also works offline.
  const films = useMemo(() => {
    const remoteFilms = data?.films ?? [];
    const remoteIds = new Set(remoteFilms.map(({ id }) => id));
    const catalogMatches = findFilmsByTitle(catalogFilms, query);
    return [...remoteFilms, ...catalogMatches.filter(({ id }) => !remoteIds.has(id))];
  }, [catalogFilms, data, query]);
  return { films, unavailableFilms: data?.unavailableFilms ?? NO_FILMS, error, isLoading };
};

const NothingFound = ({
  query,
  hasFilters,
  onResetFilters,
}: {
  readonly query: string;
  readonly hasFilters: boolean;
  readonly onResetFilters: () => void;
}) => (
  <EmptyState
    title={hasFilters ? "No film matches these filters" : `No film found for “${query}”`}
    action={
      <div className="flex flex-wrap justify-center gap-2">
        {hasFilters && <Button onClick={onResetFilters}>Reset filters</Button>}
        <Button asChild variant={hasFilters ? "outline" : "default"}>
          <Link href="/">Browse all films</Link>
        </Button>
      </div>
    }
  >
    <ul className="list-disc pl-5 text-left">
      <li>Check the spelling of the title.</li>
      <li>Use fewer words, for example only the first word.</li>
      <li>Try the English or the original title.</li>
    </ul>
  </EmptyState>
);

const UnavailableFilms = ({ films }: { readonly films: readonly Film[] }) => {
  const [isShown, setIsShown] = useState(false);
  const regionName = getRegionName(useRegion());
  if (films.length === 0) return null;
  return (
    <section aria-label={`Not available in ${regionName}`} className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-muted-foreground">
          {formatFilmCount(films.length)} hidden, because no service in {regionName}{" "}
          offers {films.length === 1 ? "it" : "them"}.
        </p>
        <Button
          variant="outline"
          aria-expanded={isShown}
          onClick={() => setIsShown(!isShown)}
        >
          {isShown ? "Hide them again" : "Show hidden films"}
        </Button>
      </div>
      {isShown && <FilmGrid films={films} />}
    </section>
  );
};

const SearchResults = ({ query }: { readonly query: string }) => {
  const filterState = useFilmFilter();
  const { filter, clearFilter } = filterState;
  const { films, unavailableFilms, error, isLoading } = useFilmSearch(query);
  const shownFilms = filterFilms(films, filter);
  const hasFilters = countActiveFilters(filter) > 0;

  return (
    <div className="space-y-4">
      <PageHeading title={`Results for “${query}”`}>
        <p role="status">
          {isLoading ? "Searching…" : `${formatFilmCount(shownFilms.length)} found`}
        </p>
      </PageHeading>
      {(films.length > 0 || hasFilters) && <FilterBar films={films} {...filterState} />}
      {error && (
        <p role="alert">
          Only films from the catalog are shown, because the search failed: {error.message}
        </p>
      )}
      <FilmGrid films={shownFilms} />
      {isLoading && <FilmGridSkeleton />}
      {!isLoading && shownFilms.length === 0 && (
        <NothingFound query={query} hasFilters={hasFilters} onResetFilters={clearFilter} />
      )}
      <UnavailableFilms films={filterFilms(unavailableFilms, filter)} />
    </div>
  );
};

export const SearchPage = () => {
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  return query === "" ? (
    <EmptyState title="Search for a film">
      Type a title in the search field at the top of the page.
    </EmptyState>
  ) : (
    <SearchResults key={query} query={query} />
  );
};
