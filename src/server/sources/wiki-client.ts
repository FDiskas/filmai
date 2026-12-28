import { z } from "zod";
import type { FilmGaps } from "../films/film-record.ts";
import { isNotFound } from "./errors.ts";
import { createHttpClient, type Transport } from "./http-client.ts";

const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const WIKIPEDIA_SUMMARY = "https://en.wikipedia.org/api/rest_v1/page/summary";
const COMMONS_FILE = "https://commons.wikimedia.org/wiki/Special:FilePath";
const RATE_LIMIT = { maxConcurrent: 1, minIntervalMs: 200 };
const MAX_ATTEMPTS = 3;
const POSTER_WIDTH = 500;
const TMDB_FILM_ID_PROPERTY = "P4947";
const FILM_POSTER_PROPERTY = "P3383";

const WikidataSearch = z.object({
  query: z.object({ search: z.array(z.object({ title: z.string() })) }),
});

const WikidataEntities = z.object({
  entities: z.record(
    z.string(),
    z.object({
      claims: z
        .record(
          z.string(),
          z.array(
            z.object({
              mainsnak: z.object({
                datavalue: z.object({ value: z.unknown() }).optional(),
              }),
            }),
          ),
        )
        .optional(),
      sitelinks: z.record(z.string(), z.object({ title: z.string() })).optional(),
    }),
  ),
});

const WikipediaSummary = z.object({
  type: z.string(),
  extract: z.string().optional(),
  originalimage: z
    .object({ source: z.url(), width: z.number(), height: z.number() })
    .optional(),
});
type WikipediaSummary = z.infer<typeof WikipediaSummary>;

export interface GapSource {
  readonly findGaps: (filmId: number) => Promise<FilmGaps>;
}

const NO_GAPS_FOUND: FilmGaps = { overview: null, posterUrl: null };

/** The lead image of a film article is normally its poster, which is always upright. */
const getArticlePoster = (summary: WikipediaSummary | null): string | null => {
  const image = summary?.originalimage;
  return image !== undefined && image.height > image.width
    ? image.source
    : null;
};

export const createWikiClient = (transport: Transport): GapSource => {
  const http = createHttpClient(transport, {
    rateLimit: RATE_LIMIT,
    maxAttempts: MAX_ATTEMPTS,
  });

  const queryWikidata = <Output>(
    parameters: Record<string, string>,
    schema: z.ZodType<Output>,
  ): Promise<Output> =>
    http.getJson(
      `${WIKIDATA_API}?${new URLSearchParams({ ...parameters, format: "json" })}`,
      schema,
    );

  const findEntityId = async (filmId: number): Promise<string | undefined> => {
    const { query } = await queryWikidata(
      {
        action: "query",
        list: "search",
        srsearch: `haswbstatement:${TMDB_FILM_ID_PROPERTY}=${filmId}`,
      },
      WikidataSearch,
    );
    return query.search[0]?.title;
  };

  const getSummary = async (title: string): Promise<WikipediaSummary | null> => {
    try {
      const summary = await http.getJson(
        `${WIKIPEDIA_SUMMARY}/${encodeURIComponent(title.replaceAll(" ", "_"))}`,
        WikipediaSummary,
      );
      return summary.type === "standard" ? summary : null;
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  };

  return {
    findGaps: async (filmId) => {
      const entityId = await findEntityId(filmId);
      if (entityId === undefined) return NO_GAPS_FOUND;
      const { entities } = await queryWikidata(
        {
          action: "wbgetentities",
          ids: entityId,
          props: "claims|sitelinks",
          sitefilter: "enwiki",
        },
        WikidataEntities,
      );
      const entity = entities[entityId];
      const articleTitle = entity?.sitelinks?.["enwiki"]?.title;
      const summary =
        articleTitle === undefined ? null : await getSummary(articleTitle);
      const posterFile =
        entity?.claims?.[FILM_POSTER_PROPERTY]?.[0]?.mainsnak.datavalue?.value;
      return {
        overview: summary?.extract?.trim() || null,
        posterUrl:
          typeof posterFile === "string"
            ? `${COMMONS_FILE}/${encodeURIComponent(posterFile)}?width=${POSTER_WIDTH}`
            : getArticlePoster(summary),
      };
    },
  };
};
