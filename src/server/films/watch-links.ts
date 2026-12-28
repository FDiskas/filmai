import type { WatchLink } from "@shared/film.ts";
import { getTmdbImageUrl, toProxyUrl } from "../sources/tmdb-images.ts";
import type { RegionalFilm } from "./film-record.ts";
import { getRegionCurrency } from "./region-currency.ts";
import { getWatchService } from "./service-names.ts";

type FilmOffers = Pick<RegionalFilm, "tmdbOffers" | "watchmodeOffers">;

/** Offers without a price come last. */
const getSortAmount = ({ price }: WatchLink): number =>
  price?.amount ?? Number.MAX_VALUE;

const byPrice = (a: WatchLink, b: WatchLink): number =>
  getSortAmount(a) - getSortAmount(b);

/** One link per service and type, the cheapest: sources list every video quality. */
const removeDuplicates = (links: readonly WatchLink[]): WatchLink[] => {
  const groups = Map.groupBy(links, ({ serviceId, type }) => `${serviceId}:${type}`);
  return [...groups.values()].flatMap((group) => group.toSorted(byPrice)[0] ?? []);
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
      logoUrl: toProxyUrl(getTmdbImageUrl(logoPath, "logo")),
      price: null,
    };
  });

/** Watchmode links open the film directly, so they replace the TMDB links of the same service. */
export const mergeWatchLinks = (
  film: FilmOffers,
  region: string,
): WatchLink[] => {
  const currency = getRegionCurrency(region);
  const tmdbLinks = getTmdbLinks(film);
  const logoUrls = new Map(
    tmdbLinks.map(({ serviceId, logoUrl }) => [serviceId, logoUrl]),
  );
  const watchmodeLinks = (film.watchmodeOffers ?? []).map(
    ({ name, type, url, price }): WatchLink => {
      const service = getWatchService(name, type);
      return {
        serviceId: service.id,
        serviceName: service.name,
        type,
        url,
        source: "watchmode",
        logoUrl: logoUrls.get(service.id) ?? null,
        price: price ? { amount: price, currency } : null,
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
