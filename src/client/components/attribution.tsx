import type { ReactNode } from "react";
import { Link } from "wouter";
import { APP_NAME } from "@/lib/app-name";

const TMDB_URL = "https://www.themoviedb.org";

const SOURCES = [
  { name: "TMDB", url: TMDB_URL },
  { name: "Watchmode", url: "https://www.watchmode.com" },
  { name: "JustWatch", url: "https://www.justwatch.com" },
  { name: "KinoCheck", url: "https://kinocheck.com" },
  { name: "Wikipedia", url: "https://www.wikipedia.org" },
] as const;

const SourceLink = ({
  url,
  children,
}: {
  readonly url: string;
  readonly children: ReactNode;
}) => (
  <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
    {children}
  </a>
);

/** TMDB wants its own logo smaller than the name of the app, and this exact notice. */
const TmdbCredit = () => (
  <div className="flex flex-col gap-x-4 sm:flex-row sm:items-center">
    <a
      href={TMDB_URL}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 shrink-0 items-center"
    >
      <img src="/tmdb-logo.svg" alt="TMDB" width={92} height={12} />
    </a>
    <p className="text-foreground">
      This website uses TMDB and the TMDB APIs but is not endorsed, certified, or
      otherwise approved by TMDB.
    </p>
  </div>
);

/** The terms of the data sources require the credits and the links to the sources. */
export const Attribution = () => (
  <footer className="mt-6 border-t">
    <div className="mx-auto w-full max-w-7xl space-y-1 px-4 py-4 text-xs text-muted-foreground sm:px-6">
      <p className="font-display text-xl font-extrabold tracking-tight text-primary">
        {APP_NAME}
      </p>
      <TmdbCredit />
      <div className="flex flex-wrap items-center gap-x-4">
        <p>Film data from:</p>
        <ul className="flex flex-wrap gap-x-4">
          {SOURCES.map(({ name, url }) => (
            <li key={name}>
              <SourceLink url={url}>{name}</SourceLink>
            </li>
          ))}
        </ul>
      </div>
      <p>
        Ratings: information courtesy of IMDb (
        <SourceLink url="https://www.imdb.com">https://www.imdb.com</SourceLink>). Used
        with permission.
      </p>
      <Link
        href="/terms"
        className="inline-flex min-h-11 items-center underline underline-offset-2"
      >
        Terms and conditions
      </Link>
    </div>
  </footer>
);
