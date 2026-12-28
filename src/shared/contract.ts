import { oc } from "@orpc/contract";
import { z } from "zod";
import { Film, FilmPart, RegionCode } from "./film.ts";

export const MAX_FILMS_PER_REQUEST = 100;

const FilmId = z.number().int().positive();
const FilmIds = z.array(FilmId).max(MAX_FILMS_PER_REQUEST);

export const Region = z.object({ code: RegionCode, name: z.string() });
export type Region = z.infer<typeof Region>;

/**
 * Embeddings of one model. Each vector is base64 of a unit vector that is
 * quantized to signed 8-bit integers, keyed by film id.
 */
export const FilmVectors = z.object({
  model: z.string(),
  dimensions: z.number().int(),
  vectors: z.record(z.string(), z.string()),
});
export type FilmVectors = z.infer<typeof FilmVectors>;

export const CatalogStatus = z.object({
  filmCount: z.number().int(),
  /** The catalog age limit in years, from the server configuration. */
  maxAgeYears: z.number().int(),
  isImportRunning: z.boolean(),
  lastImportAt: z.iso.datetime().nullable(),
  /** Raw message of the last failed import, or null after a successful one. */
  lastImportError: z.string().nullable(),
  missingApiKeys: z.array(z.string()),
});
export type CatalogStatus = z.infer<typeof CatalogStatus>;

export const contract = {
  catalog: {
    /** All `main` and `old` films that are visible in the region. */
    list: oc
      .input(z.object({ region: RegionCode }))
      .output(z.object({ films: z.array(Film) })),
    /** Vectors of all `main` and `old` films. */
    vectors: oc.output(FilmVectors),
    status: oc.output(CatalogStatus),
    regions: oc.output(z.array(Region)),
  },
  films: {
    /** One film by id, with links in the region. Loads and caches an unknown film. */
    get: oc
      .input(z.object({ id: FilmId, region: RegionCode }))
      .output(Film),
    /** Films of personal lists. Ids that cannot be loaded are left out. */
    getMany: oc
      .input(z.object({ ids: FilmIds, region: RegionCode }))
      .output(z.array(Film)),
    vectors: oc.input(z.object({ ids: FilmIds })).output(FilmVectors),
    /** Loads one part again from its source. Fails with the raw source error. */
    refreshPart: oc
      .input(z.object({ id: FilmId, region: RegionCode, part: FilmPart }))
      .output(Film),
    /** Title search. Films that are unavailable in the region are only counted. */
    search: oc
      .input(
        z.object({ query: z.string().trim().min(1).max(200), region: RegionCode }),
      )
      .output(
        z.object({
          films: z.array(Film),
          unavailableCount: z.number().int(),
        }),
      ),
  },
};
