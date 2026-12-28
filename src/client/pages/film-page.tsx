import type { Film } from "@shared/film";
import { FilmPageSkeleton } from "@/components/film-page-skeleton";
import { EmptyState } from "@/components/page-states";
import { FamilyFilmMarks } from "@/family/family-film-marks";
import { useFilm } from "@/films/catalog";
import {
  FilmCast,
  FilmFacts,
  FilmGenres,
  FilmTrailer,
} from "@/films/film-details";
import { FilmHero } from "@/films/film-hero";
import { MissingPart } from "@/films/missing-part";
import { WatchLinks, WatchNowButton } from "@/films/watch-links";
import { MarkControls } from "@/marks/mark-controls";
import { usePersonalMark, useSetPersonalMark } from "@/marks/personal-marks";

const FilmPoster = ({ film }: { readonly film: Film }) =>
  film.posterUrl === null ? (
    <div className="grid aspect-2/3 w-24 shrink-0 place-items-center rounded-md bg-secondary p-1 sm:w-32">
      <MissingPart filmId={film.id} part="poster" className="text-xs" />
    </div>
  ) : (
    <img
      src={film.posterUrl}
      alt={`Poster of ${film.title}`}
      className="aspect-2/3 w-24 shrink-0 self-start rounded-md bg-secondary object-contain sm:w-32"
    />
  );

const FilmView = ({
  film,
  isLoading,
}: {
  readonly film: Film;
  readonly isLoading: boolean;
}) => {
  const mark = usePersonalMark(film.id);
  const setMark = useSetPersonalMark();
  return (
    <article className="space-y-6">
      {/* On a phone the image touches the header. */}
      <div className={film.backdropUrl === null ? undefined : "-mt-4 sm:mt-0"}>
        <FilmHero backdropUrl={film.backdropUrl}>
          <div className="space-y-4">
            <div className="flex gap-4">
              <FilmPoster film={film} />
              <div className="min-w-0 space-y-2">
                <h1 className="text-2xl font-extrabold wrap-break-word lg:text-4xl">
                  {film.title}
                </h1>
                <FilmFacts film={film} />
                <FilmGenres film={film} />
              </div>
            </div>
            <WatchNowButton film={film} />
            <MarkControls
              label="My marks"
              mark={mark}
              onChange={(change) => setMark(film.id, change)}
            />
          </div>
        </FilmHero>
      </div>
      {film.overview === null ? (
        <MissingPart filmId={film.id} part="overview" />
      ) : (
        <p className="max-w-prose leading-relaxed">{film.overview}</p>
      )}
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <WatchLinks film={film} isLoading={isLoading} />
        <FilmTrailer film={film} />
      </div>
      <FamilyFilmMarks filmId={film.id} />
      <FilmCast film={film} />
    </article>
  );
};

export const FilmPage = ({ id }: { readonly id: number }) => {
  const { film, error, isLoading, isOffline } = useFilm(id);
  if (film) return <FilmView film={film} isLoading={isLoading} />;
  if (isOffline) {
    return (
      <EmptyState title="This film is not saved on this device">
        Open it again when you are online.
      </EmptyState>
    );
  }
  if (error) {
    return <EmptyState title="This film could not be loaded">{error.message}</EmptyState>;
  }
  return <FilmPageSkeleton />;
};
