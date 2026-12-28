import { type Film, getReleaseYear } from "@shared/film";
import { StarIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { FILM_GRID_CLASS } from "@/components/page-states";
import { MissingPart } from "./missing-part.tsx";

export const ImdbRating = ({ rating }: { readonly rating: number }) => (
  <span
    className="inline-flex items-center gap-1 font-semibold text-rating tabular-nums"
    title="IMDb rating"
  >
    <StarIcon className="size-3.5 fill-current" aria-hidden />
    <span className="sr-only">IMDb rating</span>
    {rating.toFixed(1)}
  </span>
);

const Poster = ({ film }: { readonly film: Film }) =>
  film.posterUrl === null ? (
    <div className="flex aspect-2/3 flex-col items-center justify-center gap-3 rounded-lg bg-secondary p-3 text-center">
      <Link href={`/film/${film.id}`} className="font-display text-lg font-semibold">
        {film.title}
      </Link>
      <MissingPart filmId={film.id} part="poster" />
    </div>
  ) : (
    <Link href={`/film/${film.id}`} aria-label={film.title} className="block">
      <img
        src={film.posterUrl}
        alt=""
        loading="lazy"
        decoding="async"
        className="aspect-2/3 w-full rounded-lg bg-secondary object-cover transition-transform duration-200 hover:scale-[1.03]"
      />
    </Link>
  );

export const FilmCard = ({
  film,
  note,
}: {
  readonly film: Film;
  readonly note?: ReactNode;
}) => (
  <article className="min-w-0 space-y-2">
    <Poster film={film} />
    <div className="space-y-0.5">
      <h3 className="truncate font-sans text-sm font-medium" title={film.title}>
        <Link href={`/film/${film.id}`}>{film.title}</Link>
      </h3>
      <p className="flex items-center justify-between text-sm text-muted-foreground">
        <span className="tabular-nums">{getReleaseYear(film)}</span>
        {film.imdbRating === null ? (
          <MissingPart filmId={film.id} part="imdbRating" className="text-xs" />
        ) : (
          <ImdbRating rating={film.imdbRating} />
        )}
      </p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  </article>
);

export const FilmGrid = ({ films }: { readonly films: readonly Film[] }) => (
  <div className={FILM_GRID_CLASS}>
    {films.map((film) => (
      <FilmCard key={film.id} film={film} />
    ))}
  </div>
);

export const FilmRow = ({
  title,
  films,
  onShowAll,
}: {
  readonly title: string;
  readonly films: readonly Film[];
  readonly onShowAll: () => void;
}) => (
  <section className="space-y-3">
    <div className="flex items-baseline justify-between">
      <h2 className="text-xl font-semibold">{title}</h2>
      <button
        type="button"
        onClick={onShowAll}
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        Show all<span className="sr-only"> {title} films</span>
      </button>
    </div>
    <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pt-1 pb-3 sm:-mx-6 sm:px-6">
      {films.map((film) => (
        <div key={film.id} className="w-32 shrink-0 snap-start scroll-ml-4 sm:w-40">
          <FilmCard film={film} />
        </div>
      ))}
    </div>
  </section>
);
