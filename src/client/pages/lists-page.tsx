import { isVisibleInRegion } from "@shared/film";
import { useMemo, useState } from "react";
import { Link } from "wouter";
import { EmptyState, FilmGridSkeleton, PageHeading } from "@/components/page-states";
import { Button } from "@/components/ui/button";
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
import { type FilmMark, hasMark } from "@/marks/mark";
import { usePersonalMarks } from "@/marks/personal-marks";
import { useRegion } from "@/profile/profile";

const LISTS = [
  { id: "watchList", label: "Watch list", includes: (mark: FilmMark) => mark.isOnWatchList },
  { id: "watched", label: "Watched", includes: (mark: FilmMark) => mark.isWatched },
  { id: "liked", label: "Liked", includes: (mark: FilmMark) => mark.opinion === "liked" },
  { id: "disliked", label: "Disliked", includes: (mark: FilmMark) => mark.opinion === "disliked" },
] as const;

type List = (typeof LISTS)[number];
type ListId = List["id"];

/** Several family members can mark the same film, so each film counts once. */
const getFilmIds = (marks: readonly FilmMark[], { includes }: List): number[] => [
  ...new Set(marks.filter(includes).map(({ filmId }) => filmId)),
];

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
    return list ? getFilmIds(marks, list) : [];
  }, [marks, listId]);
  // Loads the films of all lists, so each list also works offline after a visit to one of them.
  const markedIds = useMemo(
    () => [...new Set(marks.filter(hasMark).map(({ filmId }) => filmId))],
    [marks],
  );
  const { films: markedFilms, isPending } = useFilmsByIds(markedIds);
  const films = useMemo(() => {
    const filmsById = new Map(markedFilms.map((film) => [film.id, film]));
    return ids.flatMap((id) => filmsById.get(id) ?? []);
  }, [ids, markedFilms]);
  const visibleFilms = useMemo(() => films.filter(isVisibleInRegion), [films]);
  const shownFilms = filterFilms(visibleFilms, filterState.filter);
  const hiddenCount = films.length - visibleFilms.length;
  const notLoadedCount = ids.length - films.length;

  if (ids.length === 0) {
    return (
      <EmptyState
        title="This list is empty"
        action={
          <Button asChild>
            <Link href="/">Browse films</Link>
          </Button>
        }
      >
        Open a film and mark it to add it here.
      </EmptyState>
    );
  }
  if (isPending) return <FilmGridSkeleton />;
  return (
    <div className="space-y-4">
      <FilterBar films={visibleFilms} {...filterState} />
      {hiddenCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {hiddenCount} more {hiddenCount === 1 ? "film is" : "films are"} on this list
          but not available in {regionName}.
        </p>
      )}
      {notLoadedCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {notLoadedCount} more {notLoadedCount === 1 ? "film" : "films"} could not be
          loaded. Open this list again when you are online.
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
  const marks = isFamilyScope ? familyMarks : personalMarks;
  return (
    <div className="space-y-3">
      <PageHeading
        title={isFamilyScope ? `Lists of ${family.workspace.name}` : "My lists"}
        action={family && <ScopeTabs scope={scope} onChange={setScope} />}
      />
      <Tabs value={listId} onValueChange={(value) => setListId(value as ListId)}>
        <TabsList aria-label="List" className="grid w-full max-w-lg grid-cols-4">
          {LISTS.map((list) => (
            <TabsTrigger
              key={list.id}
              value={list.id}
              className="h-12 flex-col gap-0 px-1 text-xs sm:text-sm"
            >
              <span className="text-base leading-tight font-bold tabular-nums">
                {getFilmIds(marks, list).length}
              </span>
              {list.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <MarkedFilms marks={marks} listId={listId} />
    </div>
  );
};
