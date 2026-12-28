import type { Film } from "@shared/film";
import { useMemo, useState } from "react";
import { EmptyState, FILM_GRID_CLASS, FilmGridSkeleton, PageHeading } from "@/components/page-states";
import { useActiveFamily } from "@/family/family-context";
import { useFamilyMarks } from "@/family/family-marks";
import { type MarkScope, ScopeTabs } from "@/family/scope-tabs";
import { useFilmsByIds } from "@/films/catalog";
import { FilmCard } from "@/films/film-card";
import type { FilmMark } from "@/marks/mark";
import { usePersonalMarks } from "@/marks/personal-marks";
import { MIN_LIKED_FILMS, type Recommendation } from "@/recommendations/ranking";
import { useRecommendations } from "@/recommendations/use-recommendations";

const getReason = (
  { closestLikedId }: Recommendation,
  likedById: ReadonlyMap<number, Film>,
): string => {
  if (closestLikedId === null) return "Popular with a high IMDb rating";
  const liked = likedById.get(closestLikedId);
  return liked ? `Close to ${liked.title}` : "Close to a film you liked";
};

const Recommendations = ({ marks }: { readonly marks: readonly FilmMark[] }) => {
  const { recommendations, isPending, error } = useRecommendations(marks);
  const likedIds = useMemo(
    () => [
      ...new Set(
        marks.filter(({ opinion }) => opinion === "liked").map(({ filmId }) => filmId),
      ),
    ],
    [marks],
  );
  const { films: likedFilms } = useFilmsByIds(likedIds);
  const likedById = new Map(likedFilms.map((film) => [film.id, film]));

  if (isPending) return <FilmGridSkeleton />;
  if (recommendations.length === 0) {
    return (
      <EmptyState title="No recommendations yet">
        {error?.message ?? "The catalog has no unseen films in your watch region."}
      </EmptyState>
    );
  }
  return (
    <div className="space-y-6">
      {likedIds.length < MIN_LIKED_FILMS && (
        <p className="max-w-prose text-muted-foreground">
          Like at least {MIN_LIKED_FILMS} films to get recommendations that fully match
          the taste. Until then, popular films fill up the list.
        </p>
      )}
      <div className={FILM_GRID_CLASS}>
        {recommendations.map((recommendation) => (
          <FilmCard
            key={recommendation.film.id}
            film={recommendation.film}
            note={getReason(recommendation, likedById)}
          />
        ))}
      </div>
    </div>
  );
};

export const RecommendationsPage = () => {
  const [scope, setScope] = useState<MarkScope>("personal");
  const family = useActiveFamily();
  const personalMarks = usePersonalMarks();
  const familyMarks = useFamilyMarks();
  const isFamilyScope = family !== null && scope === "family";
  return (
    <div className="space-y-6">
      <PageHeading title={isFamilyScope ? `For ${family.workspace.name}` : "For you"}>
        {isFamilyScope
          ? "Based only on the marks that the family shares."
          : "Based only on your own marks. The ranking happens on this device."}
      </PageHeading>
      {family && <ScopeTabs scope={scope} onChange={setScope} />}
      <Recommendations marks={isFamilyScope ? familyMarks : personalMarks} />
    </div>
  );
};
