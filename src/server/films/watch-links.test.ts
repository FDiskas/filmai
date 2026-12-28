import { describe, expect, test } from "bun:test";
import type { TmdbOffer } from "./film-record.ts";
import { getWatchService } from "./service-names.ts";
import { mergeWatchLinks } from "./watch-links.ts";

const LINK = "https://www.themoviedb.org/movie/603/watch?locale=US";
const createTmdbOffers = (...offers: Omit<TmdbOffer, "logoPath">[]) => ({
  link: LINK,
  offers: offers.map((offer) => ({ ...offer, logoPath: "/logo.jpg" })),
});

describe("getWatchService", () => {
  test.each([
    ["Disney Plus", "Disney+"],
    ["Paramount Plus", "Paramount+"],
    ["Amazon Prime Video", "Amazon Prime"],
    ["Netflix Standard with Ads", "Netflix"],
    ["Max", "HBO Max"],
  ])("%s and %s are the same service", (tmdbName, watchmodeName) => {
    expect(getWatchService(tmdbName, "subscription").id).toBe(
      getWatchService(watchmodeName, "subscription").id,
    );
  });

  test("the Amazon shop is not the Amazon subscription", () => {
    expect(getWatchService("Prime Video", "rent").id).toBe(
      getWatchService("Amazon Video", "rent").id,
    );
    expect(getWatchService("Prime Video", "subscription").id).toBe("amazonprimevideo");
  });

  test("the Apple shop is not the Apple subscription", () => {
    expect(getWatchService("Apple TV", "buy").id).toBe("appletvstore");
    expect(getWatchService("Apple TV", "subscription").id).toBe("appletvplus");
  });
});

describe("mergeWatchLinks", () => {
  test("a direct link replaces the TMDB links of the same service and keeps the others", () => {
    const links = mergeWatchLinks({
      tmdbOffers: createTmdbOffers(
        { name: "Disney Plus", type: "subscription" },
        { name: "Hulu", type: "subscription" },
      ),
      directOffers: [
        { name: "Disney+", type: "subscription", url: "https://disney.example/1", price: null },
      ],
    });
    expect(links.map(({ serviceId, source, url }) => [serviceId, source, url])).toEqual([
      ["disneyplus", "direct", "https://disney.example/1"],
      ["hulu", "tmdb", LINK],
    ]);
    expect(links[0]?.logoUrl).toBe("/images/w92/logo.jpg");
  });

  test("video qualities and price tiers of one service give the cheapest link per type", () => {
    const links = mergeWatchLinks({
      tmdbOffers: null,
      directOffers: [
        { name: "Amazon", type: "rent", url: "https://amazon.example/hd", price: { amount: 4.99, currency: "GBP" } },
        { name: "Amazon", type: "rent", url: "https://amazon.example/sd", price: { amount: 3.99, currency: "GBP" } },
        { name: "Amazon", type: "buy", url: "https://amazon.example/hd", price: null },
      ],
    });
    expect(links.map(({ type, url, price }) => [type, url, price])).toEqual([
      ["rent", "https://amazon.example/sd", { amount: 3.99, currency: "GBP" }],
      ["buy", "https://amazon.example/hd", null],
    ]);
  });

  test("an empty list of direct offers keeps the TMDB links", () => {
    const tmdbOffers = createTmdbOffers({ name: "Hulu", type: "subscription" });
    expect(mergeWatchLinks({ tmdbOffers, directOffers: [] })).toHaveLength(1);
  });
});
