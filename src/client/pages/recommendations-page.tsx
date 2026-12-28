import type { Film } from "@shared/film";
import { useState } from "react";
import { EmptyState, FILM_GRID_CLASS, FilmGridSkeleton, PageHeading } from "@/components/page-states";
import { useActiveFamily } from "@/family/family-context";
import { useFamilyMarks, useSetFamilyMark } from "@/family/family-marks";
import { canEditFamilyMarks } from "@/family/permissions";
import { type MarkScope, ScopeTabs } from "@/family/scope-tabs";
import { FilmCard } from "@/films/film-card";
import { LikeControls } from "@/marks/like-controls";
import type { FilmMark, MarkChange } from "@/marks/mark";
import { usePersonalMarks, useSetPersonalMark } from "@/marks/personal-marks";
import { getLikedIds, type Recommendation } from "@/recommendations/ranking";
import { RatingProgress } from "@/recommendations/rating-progress";
import { useRecommendations } from "@/recommendations/use-recommendations";

type SetMark = (filmId: number, change: MarkChange) => void;

const RecommendationGrid = ({
  title,
  recommendations,
  getReason,
  setMark,
}: {
  readonly title: string;
  readonly recommendations: readonly Recommendation[];
  readonly getReason?: (recommendation: Recommendation) => string;
  readonly setMark: SetMark | null;
}) =>
  recommendations.length > 0 && (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className={FILM_GRID_CLASS}>
        {recommendations.map((recommendation) => (
          <FilmCard
            key={recommendation.film.id}
            film={recommendation.film}
            note={getReason?.(recommendation)}
            actions={
              setMark && (
                <LikeControls
                  filmTitle={recommendation.film.title}
                  onChange={(change) => setMark(recommendation.film.id, change)}
                />
              )
            }
          />
        ))}
      </div>
    </section>
  );

const Recommendations = ({
  marks,
  setMark,
}: {
  readonly marks: readonly FilmMark[];
  /** Null for a family member who can only view. */
  readonly setMark: SetMark | null;
}) => {
  const { recommendations, markedFilms, isPending, error } = useRecommendations(marks);
  const filmsById = new Map(markedFilms.map((film): [number, Film] => [film.id, film]));
  const byTaste = recommendations.filter(({ closestLikedId }) => closestLikedId !== null);
  const popular = recommendations.filter(({ closestLikedId }) => closestLikedId === null);

  const getReason = ({ closestLikedId }: Recommendation): string => {
    const liked = closestLikedId === null ? undefined : filmsById.get(closestLikedId);
    return liked ? `Because of ${liked.title}` : "Because of a film you liked";
  };

  if (isPending) return <FilmGridSkeleton />;
  return (
    <div className="space-y-6">
      {setMark && <RatingProgress likedCount={getLikedIds(marks).length} />}
      {recommendations.length === 0 && (
        <EmptyState title="No recommendations yet">
          {error?.message ?? "The catalog has no unseen films like these in your country."}
        </EmptyState>
      )}
      <RecommendationGrid
        title="Close to the films you liked"
        recommendations={byTaste}
        getReason={getReason}
        setMark={setMark}
      />
      <RecommendationGrid
        title="Popular films with a high IMDb rating"
        recommendations={popular}
        setMark={setMark}
      />
    </div>
  );
};

export const RecommendationsPage = () => {
  const [scope, setScope] = useState<MarkScope>("personal");
  const family = useActiveFamily();
  const personalMarks = usePersonalMarks();
  const familyMarks = useFamilyMarks();
  const setPersonalMark = useSetPersonalMark();
  const setFamilyMark = useSetFamilyMark();
  const isFamilyScope = family !== null && scope === "family";
  const canMark = !isFamilyScope || canEditFamilyMarks(family.workspace.self);
  const setMark = isFamilyScope ? setFamilyMark : setPersonalMark;
  return (
    <div className="space-y-4">
      <PageHeading
        title={isFamilyScope ? `For ${family.workspace.name}` : "For you"}
        action={family && <ScopeTabs scope={scope} onChange={setScope} />}
      >
        {isFamilyScope
          ? "Based only on the marks that the family shares."
          : "Based only on your own marks. The ranking happens on this device."}
      </PageHeading>
      <Recommendations
        marks={isFamilyScope ? familyMarks : personalMarks}
        setMark={canMark ? setMark : null}
      />
    </div>
  );
};
