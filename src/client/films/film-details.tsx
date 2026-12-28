import type { Film } from "@shared/film";
import { getGenreName } from "@shared/genres";
import { Link } from "wouter";
import { ImdbRating } from "./film-card.tsx";
import { MissingPart } from "./missing-part.tsx";

const MINUTES_PER_HOUR = 60;

const formatRuntime = (minutes: number): string => {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return hours === 0 ? `${rest} min` : `${hours} h ${rest} min`;
};

const votesFormat = new Intl.NumberFormat("en", { notation: "compact" });

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export const FilmFacts = ({ film }: { readonly film: Film }) => (
  <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
    <li>
      {film.imdbRating === null ? (
        <MissingPart filmId={film.id} part="imdbRating" />
      ) : (
        <span className="inline-flex items-center gap-1.5">
          <ImdbRating rating={film.imdbRating} />
          {film.imdbVotes !== null && (
            <span
              className="text-muted-foreground"
              title={`${film.imdbVotes.toLocaleString("en")} IMDb votes`}
            >
              {votesFormat.format(film.imdbVotes)} votes
            </span>
          )}
        </span>
      )}
    </li>
    <li>
      {film.ageRating === null ? (
        <MissingPart filmId={film.id} part="ageRating" />
      ) : (
        <span
          title="Age rating"
          className="rounded-sm border border-foreground/40 px-1.5 text-xs leading-5"
        >
          {film.ageRating}
        </span>
      )}
    </li>
    <li>
      {film.runtimeMinutes === null ? (
        <MissingPart filmId={film.id} part="runtime" />
      ) : (
        formatRuntime(film.runtimeMinutes)
      )}
    </li>
    <li>
      {film.releaseDate === null ? (
        <MissingPart filmId={film.id} part="releaseDate" />
      ) : (
        dateFormat.format(new Date(film.releaseDate))
      )}
    </li>
  </ul>
);

export const FilmGenres = ({ film }: { readonly film: Film }) =>
  film.genreIds.length === 0 ? (
    <MissingPart filmId={film.id} part="genres" />
  ) : (
    <ul className="-my-1 flex flex-wrap gap-x-2">
      {film.genreIds.map((id) => (
        <li key={id}>
          <Link
            href={`/?genre=${id}`}
            className="group flex min-h-11 items-center"
          >
            <span className="rounded-full bg-secondary px-3 py-1 text-sm transition-colors group-hover:bg-accent">
              {getGenreName(id)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

export const FilmCast = ({ film }: { readonly film: Film }) => (
  <section className="space-y-1">
    <h2 className="text-lg font-semibold">Cast</h2>
    {film.cast.length === 0 ? (
      <MissingPart filmId={film.id} part="cast" />
    ) : (
      <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-4">
        {film.cast.map(({ id, name, character }) => (
          <li key={id} className="min-w-0">
            <Link
              href={`/?actor=${id}`}
              className="group flex min-h-12 flex-col justify-center py-1 text-sm leading-snug"
            >
              <span className="font-medium group-hover:underline">{name}</span>
              {character && <span className="text-xs text-muted-foreground">{character}</span>}
            </Link>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export const FilmTrailer = ({ film }: { readonly film: Film }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-semibold">Trailer</h2>
    {film.trailerYoutubeId === null ? (
      <MissingPart filmId={film.id} part="trailer" />
    ) : (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(film.trailerYoutubeId)}`}
        title={`Trailer of ${film.title}`}
        loading="lazy"
        allowFullScreen
        allow="encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full max-w-3xl rounded-lg bg-secondary"
      />
    )}
  </section>
);
