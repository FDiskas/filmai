import type { Price } from "@shared/film.ts";

interface PricedOffer {
  readonly price: Price | null;
}

/** Offers without a price come last. */
const getSortAmount = ({ price }: PricedOffer): number =>
  price?.amount ?? Number.MAX_VALUE;

/** Keeps the cheapest offer of each key. */
export const keepCheapest = <Offer extends PricedOffer>(
  offers: readonly Offer[],
  getKey: (offer: Offer) => string,
): Offer[] =>
  [...Map.groupBy(offers, getKey).values()].flatMap(
    (group) =>
      group.toSorted((a, b) => getSortAmount(a) - getSortAmount(b))[0] ?? [],
  );
