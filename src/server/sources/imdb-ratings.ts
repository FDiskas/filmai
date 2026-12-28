import type { CacheStore } from "../db/cache-store.ts";
import type { ImdbRating, RatingStore } from "../db/rating-store.ts";
import { parseImdbId } from "../films/imdb-id.ts";
import { MINUTE_MS } from "../time.ts";
import { SourceError } from "./errors.ts";
import { type Fetch, USER_AGENT } from "./http-client.ts";

const DATASET_URL = "https://datasets.imdbws.com/title.ratings.tsv.gz";
const DATASET_HEADER = "tconst\taverageRating\tnumVotes";
const DOWNLOAD_TIMEOUT_MS = 5 * MINUTE_MS;
const ETAG_CACHE_KEY = "imdb-ratings-etag";
const NOT_MODIFIED = 304;
/** Small transactions let the server answer requests between them. */
const BATCH_SIZE = 5000;

export interface RatingSource {
  /** Loads the newest dataset. Costs almost nothing when it did not change. */
  readonly refresh: () => Promise<void>;
}

export interface RatingSourceDependencies {
  readonly fetch: Fetch;
  readonly ratings: RatingStore;
  readonly cache: CacheStore;
}

export const parseRatingLine = (line: string): ImdbRating | null => {
  const [imdbId = "", ratingText = "", votesText = ""] = line.split("\t");
  const imdbNumber = parseImdbId(imdbId);
  const rating = Number.parseFloat(ratingText);
  const votes = Number.parseInt(votesText, 10);
  return imdbNumber === null || Number.isNaN(rating) || Number.isNaN(votes)
    ? null
    : { imdbNumber, rating, votes };
};

/** Yields the complete lines of a text stream in groups, as they arrive. */
async function* readLineGroups(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<string[]> {
  const decoder = new TextDecoder();
  let rest = "";
  for await (const chunk of stream) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split(/\r?\n/);
    rest = lines.pop() ?? "";
    yield lines;
  }
  if (rest !== "") yield [rest];
}

export async function* readRatingBatches(
  stream: ReadableStream<Uint8Array>,
  batchSize: number,
): AsyncGenerator<ImdbRating[]> {
  let batch: ImdbRating[] = [];
  let hasHeader = false;
  for await (const lines of readLineGroups(stream)) {
    for (const line of lines) {
      if (!hasHeader) {
        if (line !== DATASET_HEADER) {
          throw new SourceError("The IMDb ratings dataset has an unknown format");
        }
        hasHeader = true;
        continue;
      }
      const rating = parseRatingLine(line);
      if (rating !== null) batch.push(rating);
      if (batch.length < batchSize) continue;
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) yield batch;
}

export const createRatingSource = ({
  fetch,
  ratings,
  cache,
}: RatingSourceDependencies): RatingSource => {
  let runningRefresh: Promise<void> | null = null;

  const download = async (): Promise<void> => {
    const etag = cache.get<string>(ETAG_CACHE_KEY);
    const response = await fetch(DATASET_URL, {
      headers: {
        "user-agent": USER_AGENT,
        ...(etag === undefined ? {} : { "if-none-match": etag }),
      },
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
    if (response.status === NOT_MODIFIED) return;
    if (!response.ok || response.body === null) {
      throw new SourceError(
        `IMDb dataset: HTTP ${response.status} ${response.statusText}`.trim(),
        response.status,
      );
    }
    const text = response.body.pipeThrough(new DecompressionStream("gzip"));
    for await (const batch of readRatingBatches(text, BATCH_SIZE)) {
      ratings.saveAll(batch);
      await Bun.sleep(0);
    }
    const newEtag = response.headers.get("etag");
    if (newEtag !== null) cache.set(ETAG_CACHE_KEY, newEtag);
  };

  return {
    refresh: () => {
      runningRefresh ??= download().finally(() => {
        runningRefresh = null;
      });
      return runningRefresh;
    },
  };
};
