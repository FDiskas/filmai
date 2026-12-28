import type { WatchLink } from "@shared/film.ts";
import { getLogoUrl } from "../sources/tmdb-mapping.ts";
import type { RegionalFilm } from "./film-record.ts";
import { getWatchService } from "./service-names.ts";

type FilmOffers = Pick<RegionalFilm, "tmdbOffers" | "watchmodeOffers">;

/** One link per service and type: sources list every video quality and price tier. */
const removeDuplicates = (links: readonly WatchLink[]): WatchLink[] => {
  const groups = Map.groupBy(links, ({ serviceId, type }) => `${serviceId}:${type}`);
  return [...groups.values()].flatMap(([firstLink]) => firstLink ?? []);
};

const getTmdbLinks = ({ tmdbOffers }: FilmOffers): WatchLink[] =>
  (tmdbOffers?.offers ?? []).map(({ name, type, logoPath }) => {
    const service = getWatchService(name, type);
    return {
      serviceId: service.id,
      serviceName: service.name,
      type,
      url: tmdbOffers?.link ?? "",
      source: "tmdb",
      logoUrl: getLogoUrl(logoPath),
    };
  });

/** Watchmode links open the film directly, so they replace the TMDB links of the same service. */
export const mergeWatchLinks = (film: FilmOffers): WatchLink[] => {
  const tmdbLinks = getTmdbLinks(film);
  const logoUrls = new Map(
    tmdbLinks.map(({ serviceId, logoUrl }) => [serviceId, logoUrl]),
  );
  const watchmodeLinks = (film.watchmodeOffers ?? []).map(
    ({ name, type, url }): WatchLink => {
      const service = getWatchService(name, type);
      return {
        serviceId: service.id,
        serviceName: service.name,
        type,
        url,
        source: "watchmode",
        logoUrl: logoUrls.get(service.id) ?? null,
      };
    },
  );
  const directServiceIds = new Set(
    watchmodeLinks.map(({ serviceId }) => serviceId),
  );
  return removeDuplicates([
    ...watchmodeLinks,
    ...tmdbLinks.filter(({ serviceId }) => !directServiceIds.has(serviceId)),
  ]);
};
