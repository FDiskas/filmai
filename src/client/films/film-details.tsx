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

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "long",
  timeZone: "UTC",
});

export const FilmFacts = ({ film }: { readonly film: Film }) => (
  <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
    <li>
      {film.imdbRating === null ? (
        <MissingPart filmId={film.id} part="imdbRating" />
      ) : (
        <span className="inline-flex items-baseline gap-2">
          <ImdbRating rating={film.imdbRating} />
          {film.imdbVotes !== null && (
            <span className="text-sm text-muted-foreground">
              {film.imdbVotes.toLocaleString("en")} IMDb votes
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
          className="rounded-sm border border-foreground/40 px-1.5 py-0.5 text-sm"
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
    <ul className="flex flex-wrap gap-2">
      {film.genreIds.map((id) => (
        <li key={id}>
          <Link
            href={`/?genre=${id}`}
            className="rounded-full bg-secondary px-3 py-1 text-sm hover:bg-accent"
          >
            {getGenreName(id)}
          </Link>
        </li>
      ))}
    </ul>
  );

export const FilmCast = ({ film }: { readonly film: Film }) => (
  <section className="space-y-3">
    <h2 className="text-xl font-semibold">Cast</h2>
    {film.cast.length === 0 ? (
      <MissingPart filmId={film.id} part="cast" />
    ) : (
      <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {film.cast.map(({ id, name, character }) => (
          <li key={id} className="min-w-0">
            <Link href={`/?actor=${id}`} className="font-medium hover:underline">
              {name}
            </Link>
            {character && (
              <p className="truncate text-sm text-muted-foreground">{character}</p>
            )}
          </li>
        ))}
      </ul>
    )}
  </section>
);

export const FilmTrailer = ({ film }: { readonly film: Film }) => (
  <section className="space-y-3">
    <h2 className="text-xl font-semibold">Trailer</h2>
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
