import { describe, expect, test } from "bun:test";
import type { Fetch } from "../sources/http-client.ts";
import { createImageProxy } from "./image-proxy.ts";

const SIX_MONTHS_IN_SECONDS = 180 * 24 * 60 * 60;

const createProxy = (response: () => Response) => {
  const requestedUrls: string[] = [];
  const fetch: Fetch = async (url) => {
    requestedUrls.push(url);
    return response();
  };
  const proxy = createImageProxy(fetch);
  return {
    requestedUrls,
    get: (path: string) => proxy(new Request(`http://localhost${path}`)),
  };
};

const sendImage = () =>
  new Response("image bytes", {
    headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31919000" },
  });

describe("image proxy", () => {
  test("passes the unchanged image of TMDB on", async () => {
    const { get, requestedUrls } = createProxy(sendImage);
    expect(await (await get("/images/w500/abc.jpg")).text()).toBe("image bytes");
    expect(requestedUrls).toEqual(["https://image.tmdb.org/t/p/w500/abc.jpg"]);
  });

  test("the cache time is shorter than 6 months", async () => {
    const response = await createProxy(sendImage).get("/images/w500/abc.jpg");
    const cacheControl = response.headers.get("cache-control") ?? "";
    const maxAge = Number(/max-age=(\d+)/.exec(cacheControl)?.[1]);
    expect(maxAge).toBeLessThan(SIX_MONTHS_IN_SECONDS);
  });

  test.each([
    "/images/w501/abc.jpg",
    "/images/original/abc.jpg",
    "/images/w500/../w92/abc.jpg.exe",
    "/images/w500/a/b.jpg",
    "/images/w500/%2e%2e%2fabc.jpg",
    "/images/",
  ])("does not load %s", async (path) => {
    const { get, requestedUrls } = createProxy(sendImage);
    expect((await get(path)).status).toBe(404);
    expect(requestedUrls).toEqual([]);
  });

  test.each([
    [404, 404],
    [500, 502],
  ])("a TMDB error %d gives %d and is not cached", async (status, expected) => {
    const { get } = createProxy(() => new Response("error", { status }));
    const response = await get("/images/w500/abc.jpg");
    expect([response.status, response.headers.get("cache-control")]).toEqual([
      expected,
      "no-store",
    ]);
  });
});
