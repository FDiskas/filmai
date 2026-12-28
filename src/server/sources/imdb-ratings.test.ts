import { describe, expect, test } from "bun:test";
import { createCacheStore } from "../db/cache-store.ts";
import { openMemoryDatabase } from "../db/database.ts";
import { createRatingStore } from "../db/rating-store.ts";
import { createRatingsResponse, TEST_NOW } from "../testing/fakes.ts";
import type { Fetch } from "./http-client.ts";
import {
  createRatingSource,
  parseRatingLine,
  readRatingBatches,
} from "./imdb-ratings.ts";

const createSource = (fetch: Fetch) => {
  const database = openMemoryDatabase();
  const ratings = createRatingStore(database);
  const cache = createCacheStore(database, () => TEST_NOW);
  return { ratings, source: createRatingSource({ fetch, ratings, cache }) };
};

describe("IMDb ratings", () => {
  test("parses a line and ignores broken ones", () => {
    expect(parseRatingLine("tt0133093\t8.7\t2100000")).toEqual({
      imdbNumber: 133093,
      rating: 8.7,
      votes: 2_100_000,
    });
    expect(parseRatingLine("")).toBeNull();
    expect(parseRatingLine("nm0000206\t8.7\t1")).toBeNull();
    expect(parseRatingLine("tt0133093\t\\N\t1")).toBeNull();
  });

  test("lines that are split between chunks stay complete", async () => {
    const text = "tconst\taverageRating\tnumVotes\ntt0000001\t5.7\t2000\ntt0000002\t6.1\t300";
    const chunks = text.match(/.{1,7}/gs) ?? [];
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
        controller.close();
      },
    });
    const batches = await Array.fromAsync(readRatingBatches(stream, 1));
    expect(batches.map(([rating]) => rating?.imdbNumber)).toEqual([1, 2]);
  });

  test("stores the dataset and does not load an unchanged one again", async () => {
    const requests: (RequestInit | undefined)[] = [];
    const { ratings, source } = createSource(async (_url, init) => {
      requests.push(init);
      return requests.length === 1
        ? createRatingsResponse("tt0133093 8.7 2100000")
        : new Response(null, { status: 304 });
    });
    await source.refresh();
    await source.refresh();
    expect(ratings.get(133093)?.rating).toBe(8.7);
    expect(new Headers(requests[1]?.headers).get("if-none-match")).toBe('"1"');
  });

  test("an unknown format is an error", async () => {
    const { source } = createSource(async () => new Response(Bun.gzipSync("<html>\n")));
    await expect(source.refresh()).rejects.toThrow("unknown format");
  });
});
