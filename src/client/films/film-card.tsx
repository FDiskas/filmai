import { type Film, getReleaseYear } from "@shared/film";
import { StarIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { FILM_GRID_CLASS } from "@/components/page-states";
import { WatchListIconButton } from "@/marks/watch-list-button";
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
    <div className="flex aspect-2/3 flex-col items-center justify-center gap-1 rounded-md bg-secondary p-2 text-center">
      <span aria-hidden className="line-clamp-4 font-display font-semibold wrap-break-word">
        {film.title}
      </span>
      <MissingPart filmId={film.id} part="poster" className="relative z-10 text-xs" />
    </div>
  ) : (
    <img
      src={film.posterUrl}
      alt=""
      loading="lazy"
      decoding="async"
      className="aspect-2/3 w-full rounded-md bg-secondary object-contain ring-foreground/70 transition-shadow duration-200 group-hover:ring-2"
    />
  );

/** The title link covers the whole card. Buttons lie above it with `relative z-10`. */
export const FilmCard = ({
  film,
  note,
  actions,
}: {
  readonly film: Film;
  readonly note?: ReactNode;
  readonly actions?: ReactNode;
}) => (
  <article className="group relative flex h-full min-w-0 flex-col transition-transform duration-150 has-[a:active]:scale-[0.97]">
    <Poster film={film} />
    <h3 className="mt-1.5 truncate font-sans text-sm font-medium">
      <Link
        href={`/film/${film.id}`}
        title={film.title}
        className="outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-3 focus-visible:after:ring-ring"
      >
        {film.title}
      </Link>
    </h3>
    <div className="-mt-1.5 flex h-11 items-center gap-1.5 text-xs text-muted-foreground">
      {film.imdbRating === null ? (
        <MissingPart
          filmId={film.id}
          part="imdbRating"
          shortLabel="No rating"
          className="relative z-10 text-xs"
        />
      ) : (
        <>
          <ImdbRating rating={film.imdbRating} />
          {getReleaseYear(film)}
        </>
      )}
      <WatchListIconButton film={film} className="relative z-10 -mr-3 ml-auto" />
    </div>
    {note && <p className="line-clamp-2 text-xs text-muted-foreground">{note}</p>}
    {actions && <div className="relative z-10 mt-auto pt-2">{actions}</div>}
  </article>
);

export const FilmGrid = ({ films }: { readonly films: readonly Film[] }) => (
  <div className={FILM_GRID_CLASS}>
    {films.map((film) => (
      <FilmCard key={film.id} film={film} />
    ))}
  </div>
);
