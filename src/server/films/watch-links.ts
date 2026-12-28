import type { WatchLink } from "@shared/film.ts";
import { getTmdbImageUrl, toProxyUrl } from "../sources/tmdb-images.ts";
import { keepCheapest } from "./cheapest-offer.ts";
import type { RegionalFilm } from "./film-record.ts";
import { getWatchService } from "./service-names.ts";

type FilmOffers = Pick<RegionalFilm, "tmdbOffers" | "directOffers">;

const getTmdbLinks = ({ tmdbOffers }: FilmOffers): WatchLink[] =>
  (tmdbOffers?.offers ?? []).map(({ name, type, logoPath }) => {
    const service = getWatchService(name, type);
    return {
      serviceId: service.id,
      serviceName: service.name,
      type,
      url: tmdbOffers?.link ?? "",
      source: "tmdb",
      logoUrl: toProxyUrl(getTmdbImageUrl(logoPath, "logo")),
      price: null,
    };
  });

/** Direct links open the film in the service, so they replace the TMDB links of the same service. */
export const mergeWatchLinks = (film: FilmOffers): WatchLink[] => {
  const tmdbLinks = getTmdbLinks(film);
  const logoUrls = new Map(
    tmdbLinks.map(({ serviceId, logoUrl }) => [serviceId, logoUrl]),
  );
  const directLinks = (film.directOffers ?? []).map(
    ({ name, type, url, price }): WatchLink => {
      const service = getWatchService(name, type);
      return {
        serviceId: service.id,
        serviceName: service.name,
        type,
        url,
        source: "direct",
        logoUrl: logoUrls.get(service.id) ?? null,
        price,
      };
    },
  );
  const directServiceIds = new Set(
    directLinks.map(({ serviceId }) => serviceId),
  );
  return keepCheapest(
    [
      ...directLinks,
      ...tmdbLinks.filter(({ serviceId }) => !directServiceIds.has(serviceId)),
    ],
    ({ serviceId, type }) => `${serviceId}:${type}`,
  );
};
