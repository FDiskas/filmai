import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSearchParams } from "wouter";
import { EmptyState, FilmGridSkeleton, PageHeading } from "@/components/page-states";
import { useCatalog } from "@/films/catalog";
import { FilmGrid } from "@/films/film-card";
import { FilterBar } from "@/filters/filter-bar";
import { filterFilms, findFilmsByTitle } from "@/filters/film-filter";
import { useFilmFilter } from "@/filters/use-film-filter";
import { getRegionName } from "@/lib/region-name";
import { orpc } from "@/lib/rpc";
import { useRegion } from "@/profile/profile";

export const SearchPage = () => {
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const region = useRegion();
  const filterState = useFilmFilter();
  const { films: catalogFilms } = useCatalog();
  const { data, error, isLoading } = useQuery(
    orpc.films.search.queryOptions({
      input: { query, region },
      enabled: query !== "",
    }),
  );

  // Catalog matches need no server, so the search also works offline.
  const foundFilms = useMemo(() => {
    const catalogMatches = findFilmsByTitle(catalogFilms, query);
    const remoteFilms = data?.films ?? [];
    const remoteIds = new Set(remoteFilms.map(({ id }) => id));
    return [...remoteFilms, ...catalogMatches.filter(({ id }) => !remoteIds.has(id))];
  }, [catalogFilms, data, query]);
  const shownFilms = filterFilms(foundFilms, filterState.filter);

  if (query === "") {
    return (
      <EmptyState title="Search for a film">
        Type a title in the search field at the top of the page.
      </EmptyState>
    );
  }
  return (
    <div className="space-y-6">
      <PageHeading title={`Results for “${query}”`} />
      <FilterBar films={foundFilms} {...filterState} />
      {error && (
        <p role="alert">
          Only films from the catalog are shown, because the search failed: {error.message}
        </p>
      )}
      {data !== undefined && data.unavailableCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {data.unavailableCount} more{" "}
          {data.unavailableCount === 1 ? "film is" : "films are"} not available in{" "}
          {getRegionName(region)}.
        </p>
      )}
      <FilmGrid films={shownFilms} />
      {isLoading && <FilmGridSkeleton />}
      {!isLoading && shownFilms.length === 0 && (
        <EmptyState title="No film found">
          Check the spelling, or remove a filter.
        </EmptyState>
      )}
    </div>
  );
};
