import { isVisibleInRegion } from "@shared/film";
import { useMemo, useState } from "react";
import { EmptyState, FilmGridSkeleton, PageHeading } from "@/components/page-states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFamilyMarks } from "@/family/family-marks";
import { useActiveFamily } from "@/family/family-context";
import { type MarkScope, ScopeTabs } from "@/family/scope-tabs";
import { useFilmsByIds } from "@/films/catalog";
import { FilmGrid } from "@/films/film-card";
import { FilterBar } from "@/filters/filter-bar";
import { filterFilms } from "@/filters/film-filter";
import { useFilmFilter } from "@/filters/use-film-filter";
import { getRegionName } from "@/lib/region-name";
import type { FilmMark } from "@/marks/mark";
import { usePersonalMarks } from "@/marks/personal-marks";
import { useRegion } from "@/profile/profile";

const LISTS = [
  { id: "watchList", label: "Watch list", includes: (mark: FilmMark) => mark.isOnWatchList },
  { id: "watched", label: "Watched", includes: (mark: FilmMark) => mark.isWatched },
  { id: "liked", label: "Liked", includes: (mark: FilmMark) => mark.opinion === "liked" },
  { id: "disliked", label: "Disliked", includes: (mark: FilmMark) => mark.opinion === "disliked" },
] as const;

type ListId = (typeof LISTS)[number]["id"];

const MarkedFilms = ({
  marks,
  listId,
}: {
  readonly marks: readonly FilmMark[];
  readonly listId: ListId;
}) => {
  const regionName = getRegionName(useRegion());
  const filterState = useFilmFilter();
  const ids = useMemo(() => {
    const list = LISTS.find(({ id }) => id === listId);
    const listMarks = marks.filter((mark) => list?.includes(mark));
    return [...new Set(listMarks.map(({ filmId }) => filmId))];
  }, [marks, listId]);
  const { films, isPending } = useFilmsByIds(ids);
  const visibleFilms = useMemo(() => films.filter(isVisibleInRegion), [films]);
  const shownFilms = filterFilms(visibleFilms, filterState.filter);
  const hiddenCount = films.length - visibleFilms.length;

  if (ids.length === 0) {
    return (
      <EmptyState title="This list is empty">
        Open a film and mark it to add it here.
      </EmptyState>
    );
  }
  if (isPending) return <FilmGridSkeleton />;
  return (
    <div className="space-y-6">
      <FilterBar films={visibleFilms} {...filterState} />
      {hiddenCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {hiddenCount} more {hiddenCount === 1 ? "film is" : "films are"} on this list
          but not available in {regionName}.
        </p>
      )}
      {shownFilms.length === 0 ? (
        <EmptyState title="No film to show">
          No film on this list matches the filters and your watch region.
        </EmptyState>
      ) : (
        <FilmGrid films={shownFilms} />
      )}
    </div>
  );
};

export const ListsPage = () => {
  const [listId, setListId] = useState<ListId>("watchList");
  const [scope, setScope] = useState<MarkScope>("personal");
  const family = useActiveFamily();
  const personalMarks = usePersonalMarks();
  const familyMarks = useFamilyMarks();
  const isFamilyScope = family !== null && scope === "family";
  return (
    <div className="space-y-6">
      <PageHeading title={isFamilyScope ? `Lists of ${family.workspace.name}` : "My lists"} />
      <div className="flex flex-wrap gap-3">
        <Tabs value={listId} onValueChange={(value) => setListId(value as ListId)}>
          <TabsList aria-label="List">
            {LISTS.map(({ id, label }) => (
              <TabsTrigger key={id} value={id}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {family && <ScopeTabs scope={scope} onChange={setScope} />}
      </div>
      <MarkedFilms marks={isFamilyScope ? familyMarks : personalMarks} listId={listId} />
    </div>
  );
};

