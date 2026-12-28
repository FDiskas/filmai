import type { Film } from "@shared/film";
import { InfoIcon } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { WatchListButton } from "@/marks/watch-list-button";
import { FilmFacts } from "./film-details.tsx";
import { FilmHero } from "./film-hero.tsx";
import { getStreamingServiceNames } from "./watch-links.tsx";

const serviceListFormat = new Intl.ListFormat("en", { type: "disjunction" });

/** The title link covers the image too. The buttons lie above it with `relative z-10`. */
export const Spotlight = ({ film }: { readonly film: Film }) => {
  const services = getStreamingServiceNames(film);
  return (
    <section aria-labelledby="spotlight-title" className="relative">
      <FilmHero backdropUrl={film.backdropUrl}>
        <div className="space-y-3">
          <h2
            id="spotlight-title"
            className="text-2xl font-extrabold wrap-break-word md:text-4xl"
          >
            <Link
              href={`/film/${film.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3 focus-visible:after:ring-ring"
            >
              {film.title}
            </Link>
          </h2>
          <FilmFacts film={film} />
          <p className="hidden max-w-prose text-muted-foreground md:line-clamp-3">
            {film.overview}
          </p>
          {services.length > 0 && (
            <p className="line-clamp-1 text-sm">
              <span className="text-muted-foreground">Stream on</span>{" "}
              {serviceListFormat.format(services)}
            </p>
          )}
          <div className="relative z-10 grid grid-cols-2 gap-2 sm:w-fit">
            <Button asChild>
              <Link href={`/film/${film.id}`}>
                <InfoIcon aria-hidden />
                Details
              </Link>
            </Button>
            <WatchListButton film={film} />
          </div>
        </div>
      </FilmHero>
    </section>
  );
};
