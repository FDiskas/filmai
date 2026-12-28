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

const AMAZON_STORE = "Amazon Video";

/** One name for a service that the sources call differently, or that has price tiers. */
const NAMES_BY_ALIAS: Readonly<Record<string, string>> = {
  netflixbasicwithads: "Netflix",
  netflixstandardwithads: "Netflix",
  amazonprime: "Amazon Prime Video",
  amazonprimevideo: "Amazon Prime Video",
  amazonprimevideowithads: "Amazon Prime Video",
  primevideo: "Amazon Prime Video",
  amazon: AMAZON_STORE,
  disneyplus: "Disney+",
  max: "HBO Max",
  hbomax: "HBO Max",
  paramountplus: "Paramount+",
  paramountplusessential: "Paramount+",
  paramountpluspremium: "Paramount+",
  peacock: "Peacock",
  peacockpremium: "Peacock",
  peacockpremiumplus: "Peacock",
  now: "Now TV",
  neon: "Neon TV",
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

/** Streaming Availability has one name for the Amazon subscription and the Amazon shop. */
const AMAZON_ALIASES: ReadonlySet<string> = new Set(["primevideo", "amazonprimevideo"]);

const isPaidOffer = (type: OfferType): boolean => type === "rent" || type === "buy";

const getCanonicalName = (name: string, type: OfferType): string => {
  const key = toServiceKey(name);
  if (APPLE_ALIASES.has(key)) {
    return isPaidOffer(type) ? APPLE_TV_STORE : STREAMING_APPLE_TV;
  }
  if (AMAZON_ALIASES.has(key) && isPaidOffer(type)) return AMAZON_STORE;
  return NAMES_BY_ALIAS[key] ?? name.trim();
};

export const getWatchService = (name: string, type: OfferType): WatchService => {
  const canonicalName = getCanonicalName(name, type);
  return { id: toServiceKey(canonicalName), name: canonicalName };
};
