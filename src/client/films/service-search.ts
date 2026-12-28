import type { Film } from "@shared/film";

type GetSearchPage = (region: string) => string | undefined;

/** Go3 works only in the Baltic states, with one site for each country. */
const GO3_SEARCH_PAGES: Readonly<Record<string, string>> = {
  EE: "https://go3.ee/search?query=",
  LT: "https://go3.lt/search?query=",
  LV: "https://go3.lv/search?query=",
};
const TELIA_PLAY_SEARCH_PAGES: Readonly<Record<string, string>> = {
  LT: "https://www.teliaplay.lt/paieska?q=",
};

const getPrimeVideoSearchPage: GetSearchPage = () =>
  "https://www.primevideo.com/search?phrase=";

/**
 * Only services whose search page takes the title from the address. Disney+ and HBO Max have no
 * such page, and the one of Apple TV does not find films of its store.
 */
const SEARCH_PAGES: Readonly<Record<string, GetSearchPage>> = {
  netflix: () => "https://www.netflix.com/search?q=",
  go3: (region) => GO3_SEARCH_PAGES[region],
  teliaplay: (region) => TELIA_PLAY_SEARCH_PAGES[region],
  amazonprimevideo: getPrimeVideoSearchPage,
  amazonvideo: getPrimeVideoSearchPage,
};

/** Offered for every film, because the sources do not know all films of these services. */
const ALWAYS_OFFERED_SERVICES = [
  { id: "netflix", name: "Netflix" },
  { id: "go3", name: "Go3" },
] as const;

export interface TitleSearch {
  readonly title: string;
  readonly region: string;
}

export interface ServiceSearch {
  readonly id: string;
  readonly name: string;
  readonly url: string;
}

/** The search results of the service for the title, or null when it has no such page. */
export const getServiceSearchUrl = (
  serviceId: string,
  { title, region }: TitleSearch,
): string | null => {
  const searchPage = SEARCH_PAGES[serviceId]?.(region);
  return searchPage === undefined ? null : searchPage + encodeURIComponent(title);
};

/** Searches in the main services of the region that are not in the watch links of the film. */
export const getUnlistedServiceSearches = (
  { title, watchLinks }: Pick<Film, "title" | "watchLinks">,
  region: string,
): ServiceSearch[] => {
  const listedIds = new Set(watchLinks.map(({ serviceId }) => serviceId));
  return ALWAYS_OFFERED_SERVICES.flatMap(({ id, name }) => {
    const url = listedIds.has(id) ? null : getServiceSearchUrl(id, { title, region });
    return url === null ? [] : [{ id, name, url }];
  });
};
