const SOURCES = [
  { name: "TMDB", url: "https://www.themoviedb.org" },
  { name: "Watchmode", url: "https://www.watchmode.com" },
  { name: "JustWatch", url: "https://www.justwatch.com" },
  { name: "KinoCheck", url: "https://kinocheck.com" },
  { name: "Wikipedia", url: "https://www.wikipedia.org" },
] as const;

/** The terms of the data sources require these credits and links. */
export const Attribution = () => (
  <footer className="mx-auto w-full max-w-7xl space-y-1 px-4 py-8 text-xs text-muted-foreground sm:px-6">
    <p>
      Film data from{" "}
      {SOURCES.map(({ name, url }, index) => (
        <span key={name}>
          {index > 0 && ", "}
          <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            {name}
          </a>
        </span>
      ))}
      . This product uses the TMDB API but is not endorsed or certified by TMDB.
    </p>
    <p>
      Ratings: information courtesy of IMDb (
      <a href="https://www.imdb.com" target="_blank" rel="noreferrer" className="underline underline-offset-2">
        https://www.imdb.com
      </a>
      ). Used with permission.
    </p>
  </footer>
);
