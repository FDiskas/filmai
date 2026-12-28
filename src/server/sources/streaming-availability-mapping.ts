import { z } from "zod";
import { keepCheapest } from "../films/cheapest-offer.ts";
import type { DirectOffer, OffersByRegion, OfferType } from "../films/film-record.ts";

const StreamingOption = z.object({
  service: z.object({ name: z.string() }),
  type: z.string(),
  addon: z.object({ name: z.string() }).nullish(),
  link: z.string(),
  price: z
    .object({ amount: z.coerce.number<string>(), currency: z.string() })
    .nullish(),
});
type StreamingOption = z.infer<typeof StreamingOption>;

export const StreamingAvailabilityShow = z.object({
  /** By lower-case country code. */
  streamingOptions: z.record(z.string(), z.array(StreamingOption)),
});
export type StreamingAvailabilityShow = z.infer<typeof StreamingAvailabilityShow>;

/** An add-on is a second subscription that is bought inside the service. */
const OFFER_TYPES: Readonly<Record<string, OfferType>> = {
  subscription: "subscription",
  addon: "subscription",
  free: "free",
  rent: "rent",
  buy: "buy",
};

/** The names that TMDB uses, so that both sources give one row. */
const ADDON_SUFFIXES: Readonly<Record<string, string>> = {
  "Prime Video": "Amazon Channel",
  "Apple TV": "Apple TV Channel",
};

const getOfferName = ({ service, addon }: StreamingOption): string =>
  addon
    ? `${addon.name} ${ADDON_SUFFIXES[service.name] ?? `on ${service.name}`}`
    : service.name;

const toDirectOffer = (option: StreamingOption): DirectOffer[] => {
  const type = OFFER_TYPES[option.type];
  if (!type || !URL.canParse(option.link)) return [];
  const { price } = option;
  return [
    {
      name: getOfferName(option),
      type,
      url: option.link,
      price: price && price.amount > 0 ? price : null,
    },
  ];
};

/** The API lists every video quality, and only the cheapest one is of use. */
export const mapStreamingAvailability = ({
  streamingOptions,
}: StreamingAvailabilityShow): OffersByRegion<DirectOffer[]> =>
  Object.fromEntries(
    Object.entries(streamingOptions).map(([country, options]) => [
      country.toUpperCase(),
      keepCheapest(options.flatMap(toDirectOffer), ({ name, type }) => `${name}:${type}`),
    ]),
  );
