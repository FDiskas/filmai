import type { Film } from "@shared/film";
import { EmptyState, FilmGridSkeleton } from "@/components/page-states";
import { FamilyFilmMarks } from "@/family/family-film-marks";
import { useFilm } from "@/films/catalog";
import {
  FilmCast,
  FilmFacts,
  FilmGenres,
  FilmTrailer,
} from "@/films/film-details";
import { MissingPart } from "@/films/missing-part";
import { WatchLinks } from "@/films/watch-links";
import { MarkControls } from "@/marks/mark-controls";
import { usePersonalMark, useSetPersonalMark } from "@/marks/personal-marks";

const Backdrop = ({ url }: { readonly url: string }) => (
  <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-112 overflow-hidden">
    <img src={url} alt="" className="size-full object-cover object-top opacity-30" />
    <div className="absolute inset-0 bg-linear-to-t from-background to-transparent" />
  </div>
);

const FilmPoster = ({ film }: { readonly film: Film }) =>
  film.posterUrl === null ? (
    <div className="grid aspect-2/3 w-40 place-items-center rounded-lg bg-secondary sm:w-60">
      <MissingPart filmId={film.id} part="poster" />
    </div>
  ) : (
    <img
      src={film.posterUrl}
      alt={`Poster of ${film.title}`}
      className="aspect-2/3 w-40 self-start rounded-lg object-cover shadow-2xl sm:w-60"
    />
  );

const FilmView = ({ film }: { readonly film: Film }) => {
  const mark = usePersonalMark(film.id);
  const setMark = useSetPersonalMark();
  return (
    <article className="space-y-10">
      {film.backdropUrl && <Backdrop url={film.backdropUrl} />}
      <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        <FilmPoster film={film} />
        <div className="min-w-0 flex-1 space-y-5">
          <h1 className="text-4xl font-extrabold sm:text-5xl">{film.title}</h1>
          <FilmFacts film={film} />
          <FilmGenres film={film} />
          {film.overview === null ? (
            <MissingPart filmId={film.id} part="overview" />
          ) : (
            <p className="max-w-prose leading-relaxed">{film.overview}</p>
          )}
          <MarkControls
            label="My marks"
            mark={mark}
            onChange={(change) => setMark(film.id, change)}
          />
        </div>
      </div>
      <FamilyFilmMarks filmId={film.id} />
      <WatchLinks film={film} />
      <FilmTrailer film={film} />
      <FilmCast film={film} />
    </article>
  );
};

export const FilmPage = ({ id }: { readonly id: number }) => {
  const { film, error } = useFilm(id);
  if (film) return <FilmView film={film} />;
  if (error) {
    return <EmptyState title="This film could not be loaded">{error.message}</EmptyState>;
  }
  return <FilmGridSkeleton />;
};
