import { z } from "zod";
import type {
  DirectOffer,
  OffersByRegion,
  OfferType,
} from "../films/film-record.ts";
import { getRegionCurrency } from "../films/region-currency.ts";

export const WatchmodeSources = z.array(
  z.object({
    name: z.string(),
    type: z.string(),
    region: z.string().nullish(),
    web_url: z.string().nullish(),
    price: z.number().nullish(),
  }),
);
export type WatchmodeSources = z.infer<typeof WatchmodeSources>;

/** `tve` is missing, because it needs a cable subscription. */
const OFFER_TYPES: Readonly<Record<string, OfferType>> = {
  sub: "subscription",
  free: "free",
  rent: "rent",
  buy: "buy",
};

/** The free plan sends a text instead of some links. */
const isWebUrl = (url: string): boolean => {
  const protocol = URL.parse(url)?.protocol;
  return protocol === "https:" || protocol === "http:";
};

/** Every requested region gets an entry, so that "no offers" is also remembered. */
export const mapWatchmodeSources = (
  sources: WatchmodeSources,
  regions: readonly string[],
): OffersByRegion<DirectOffer[]> => {
  const offers: Record<string, DirectOffer[]> = Object.fromEntries(
    regions.map((region) => [region, []]),
  );
  for (const { name, type, region, web_url: url, price } of sources) {
    const offerType = OFFER_TYPES[type];
    if (!offerType || !region || !url || !isWebUrl(url)) continue;
    offers[region]?.push({
      name,
      type: offerType,
      url,
      // Watchmode sends 0 when it does not know the price.
      price: price ? { amount: price, currency: getRegionCurrency(region) } : null,
    });
  }
  return offers;
};
