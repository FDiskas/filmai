import type { OfferType } from "./film-record.ts";

export interface WatchService {
  readonly id: string;
  readonly name: string;
}

const toServiceKey = (name: string): string =>
  name
    .toLowerCase()
    .replaceAll("+", "plus")
    .replace(/[^\p{L}\p{N}]/gu, "");

/** One name for a service that TMDB and Watchmode call differently, or that has price tiers. */
const NAMES_BY_ALIAS: Readonly<Record<string, string>> = {
  netflixbasicwithads: "Netflix",
  netflixstandardwithads: "Netflix",
  amazonprime: "Amazon Prime Video",
  amazonprimevideo: "Amazon Prime Video",
  amazonprimevideowithads: "Amazon Prime Video",
  primevideo: "Amazon Prime Video",
  amazon: "Amazon Video",
  disneyplus: "Disney+",
  max: "HBO Max",
  hbomax: "HBO Max",
  paramountplus: "Paramount+",
  paramountplusessential: "Paramount+",
  paramountpluspremium: "Paramount+",
  peacock: "Peacock",
  peacockpremium: "Peacock",
  peacockpremiumplus: "Peacock",
  googleplay: "Google Play Movies",
  vudu: "Fandango At Home",
};

const STREAMING_APPLE_TV = "Apple TV+";
const APPLE_TV_STORE = "Apple TV Store";

/** TMDB calls both the Apple subscription and the Apple shop "Apple TV" at times. */
const APPLE_ALIASES: ReadonlySet<string> = new Set([
  "appletv",
  "appletvplus",
  "appletvstore",
  "appleitunes",
  "itunes",
]);

const getCanonicalName = (name: string, type: OfferType): string => {
  const key = toServiceKey(name);
  if (APPLE_ALIASES.has(key)) {
    return type === "rent" || type === "buy"
      ? APPLE_TV_STORE
      : STREAMING_APPLE_TV;
  }
  return NAMES_BY_ALIAS[key] ?? name.trim();
};

export const getWatchService = (name: string, type: OfferType): WatchService => {
  const canonicalName = getCanonicalName(name, type);
  return { id: toServiceKey(canonicalName), name: canonicalName };
};
