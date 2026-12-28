import type { Film, FilmSection } from "@shared/film";
import { GENRES, IMPORTED_GENRE_IDS } from "@shared/genres";
import { useMemo } from "react";
import { FirstRunGuide } from "@/components/first-run-guide";
import { EmptyState, FilmGridSkeleton, PageHeading } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { useCatalog, useCatalogStatus } from "@/films/catalog";
import { FilmGrid } from "@/films/film-card";
import { FilmRow } from "@/films/film-row";
import { pickSpotlight } from "@/films/pick-spotlight";
import { Spotlight } from "@/films/spotlight";
import { FilterBar } from "@/filters/filter-bar";
import { countActiveFilters, filterFilms } from "@/filters/film-filter";
import { useFilmFilter } from "@/filters/use-film-filter";
import { getRegionName } from "@/lib/region-name";
import { usePersonalMarks } from "@/marks/personal-marks";
import { useRegion } from "@/profile/profile";
import { PersonalRows } from "@/recommendations/personal-rows";

const ROW_LENGTH = 30;

const byNewest = (a: Film, b: Film): number =>
  (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "");

const GenreRows = ({
  films,
  path,
}: {
  readonly films: readonly Film[];
  readonly path: string;
}) =>
  GENRES.filter(({ id }) => IMPORTED_GENRE_IDS.includes(id)).map(({ id, name }) => {
    const genreFilms = films.filter((film) => film.genreIds.includes(id));
    return (
      genreFilms.length > 0 && (
        <FilmRow
          key={id}
          title={name}
          films={genreFilms.slice(0, ROW_LENGTH)}
          totalCount={genreFilms.length}
          href={`${path}?genre=${id}`}
        />
      )
    );
  });

export const CatalogPage = ({
  section,
}: {
  readonly section: Exclude<FilmSection, "cached">;
}) => {
  const { films, error, isPending } = useCatalog();
  const { data: status } = useCatalogStatus();
  const regionName = getRegionName(useRegion());
  const filterState = useFilmFilter();
  const { filter, clearFilter } = filterState;
  const marks = usePersonalMarks();

  const sectionFilms = useMemo(
    () => films.filter((film) => film.section === section).sort(byNewest),
    [films, section],
  );
  const shownFilms = useMemo(
    () => filterFilms(sectionFilms, filter),
    [sectionFilms, filter],
  );

  const spotlight = useMemo(() => pickSpotlight(sectionFilms, marks), [sectionFilms, marks]);
  const hasFilters = countActiveFilters(filter) > 0;

  if (isPending) return <FilmGridSkeleton />;
  if (error && films.length === 0) {
    return <EmptyState title="The films could not be loaded">{error.message}</EmptyState>;
  }

  return (
    <div className="space-y-4">
      {section === "main" ? (
        <PageHeading title={`New films in ${regionName}`} />
      ) : (
        <PageHeading title="Classics">
          Highly rated films that are more than {status?.maxAgeYears ?? 20} years old.
        </PageHeading>
      )}
      <FilterBar films={sectionFilms} {...filterState} />
      {sectionFilms.length === 0 && (
        <EmptyState title="No films yet">
          No film in this part of the catalog is available in {regionName}. New films
          are added every few days.
        </EmptyState>
      )}
      {hasFilters ? (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            {shownFilms.length} of {sectionFilms.length} films
          </p>
          {shownFilms.length === 0 ? (
            <EmptyState
              title="No film matches these filters"
              action={<Button onClick={clearFilter}>Reset filters</Button>}
            >
              Remove a filter to see more films.
            </EmptyState>
          ) : (
            <FilmGrid films={shownFilms} />
          )}
        </>
      ) : (
        <div className="space-y-4">
          {spotlight && <Spotlight film={spotlight} />}
          {section === "main" && (
            <>
              <FirstRunGuide />
              <PersonalRows />
            </>
          )}
          <GenreRows films={sectionFilms} path={section === "main" ? "/" : "/classics"} />
        </div>
      )}
    </div>
  );
};
