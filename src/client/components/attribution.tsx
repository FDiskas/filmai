import { Link } from "wouter";
import { APP_NAME } from "@/lib/app-name";

const SOURCES = [
  { name: "Watchmode", url: "https://www.watchmode.com" },
  { name: "JustWatch", url: "https://www.justwatch.com" },
  { name: "KinoCheck", url: "https://kinocheck.com" },
  { name: "Wikipedia", url: "https://www.wikipedia.org" },
] as const;

const ROW_LINK = "inline-flex min-h-8 items-center underline underline-offset-2";

/** TMDB wants its own logo smaller than the name of the app. */
const TmdbLogo = () => (
  <a
    href="https://www.themoviedb.org"
    target="_blank"
    rel="noreferrer"
    className="inline-flex min-h-8 items-center"
  >
    <img src="/tmdb-logo.svg" alt="TMDB" width={77} height={10} />
  </a>
);

const Sources = () => (
  <div className="flex flex-wrap items-center gap-x-4">
    <p>Film data from:</p>
    <ul className="contents">
      <li>
        <TmdbLogo />
      </li>
      {SOURCES.map(({ name, url }) => (
        <li key={name}>
          <a href={url} target="_blank" rel="noreferrer" className={ROW_LINK}>
            {name}
          </a>
        </li>
      ))}
    </ul>
  </div>
);

/** TMDB, IMDb, and Movie of the Night require these texts. */
const Notices = () => (
  <p>
    <span className="text-foreground">
      This website uses TMDB and the TMDB APIs but is not endorsed, certified, or
      otherwise approved by TMDB.
    </span>{" "}
    Ratings: information courtesy of IMDb (
    <a
      href="https://www.imdb.com"
      target="_blank"
      rel="noreferrer"
      className="underline underline-offset-2"
    >
      https://www.imdb.com
    </a>
    ). Used with permission. Streaming availability information is provided by{" "}
    <a
      href="https://www.movieofthenight.com/about/api"
      target="_blank"
      rel="noreferrer"
      className="underline underline-offset-2"
    >
      Streaming Availability API by Movie of the Night
    </a>
    .
  </p>
);

/** The terms of the data sources require the credits and the links to the sources. */
export const Attribution = () => (
  <footer className="mt-4 border-t">
    <div className="mx-auto w-full max-w-7xl px-4 py-2 text-xs text-muted-foreground sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <div className="flex flex-1 items-center justify-between gap-x-4 whitespace-nowrap sm:flex-none">
          <p className="font-display text-lg font-extrabold tracking-tight text-primary">
            {APP_NAME}
          </p>
          <Link href="/terms" className={ROW_LINK}>
            Terms and conditions
          </Link>
        </div>
        <Sources />
      </div>
      <Notices />
    </div>
  </footer>
);
