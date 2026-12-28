import { describe, expect, test } from "bun:test";
import { createFilm } from "@/test/create-film";
import { getServiceSearchUrl, getUnlistedServiceSearches } from "./service-search.ts";

describe("getServiceSearchUrl", () => {
  test.each([
    ["netflix", "US", "https://www.netflix.com/search?q=Dune"],
    ["go3", "LT", "https://go3.lt/search?query=Dune"],
    ["go3", "LV", "https://go3.lv/search?query=Dune"],
    ["go3", "EE", "https://go3.ee/search?query=Dune"],
    ["teliaplay", "LT", "https://www.teliaplay.lt/paieska?q=Dune"],
    ["amazonvideo", "LT", "https://www.primevideo.com/search?phrase=Dune"],
  ])("%s in %s", (serviceId, region, url) => {
    expect(getServiceSearchUrl(serviceId, { title: "Dune", region })).toBe(url);
  });

  test("special characters of the title stay in the query", () => {
    expect(getServiceSearchUrl("go3", { title: "Tom & Jerry: 50% #1?", region: "LT" })).toBe(
      "https://go3.lt/search?query=Tom%20%26%20Jerry%3A%2050%25%20%231%3F",
    );
  });

  test.each([
    ["go3", "US"],
    ["teliaplay", "SE"],
    ["disneyplus", "LT"],
  ])("%s in %s has no search page", (serviceId, region) => {
    expect(getServiceSearchUrl(serviceId, { title: "Dune", region })).toBeNull();
  });
});

describe("getUnlistedServiceSearches", () => {
  const getIds = (film: Parameters<typeof getUnlistedServiceSearches>[0], region: string) =>
    getUnlistedServiceSearches(film, region).map(({ id }) => id);

  test("a film without watch links can be searched in both services", () => {
    expect(getIds(createFilm({ watchLinks: [] }), "LT")).toEqual(["netflix", "go3"]);
  });

  test("a listed service is left out", () => {
    expect(getIds(createFilm(), "LT")).toEqual(["go3"]);
  });

  test("Go3 is left out where it does not work", () => {
    expect(getIds(createFilm({ watchLinks: [] }), "US")).toEqual(["netflix"]);
  });
});
