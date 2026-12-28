import { z } from "zod";
import { isNotFound, SourceError } from "./errors.ts";
import { createHttpClient, type Transport } from "./http-client.ts";

const BASE_URL = "https://api.kinocheck.com";
const RATE_LIMIT = { maxConcurrent: 2, minIntervalMs: 250 };
const MAX_ATTEMPTS = 3;
const NOT_FOUND_MESSAGE = /not found/i;
const NOT_FOUND_STATUS = 404;

/** KinoCheck can send an error body with status 200. */
const KinoCheckMovie = z.object({
  error: z.string().optional(),
  message: z.string().optional(),
  trailer: z.object({ youtube_video_id: z.string().nullish() }).nullish(),
});

export interface TrailerSource {
  /** The YouTube id, or null when KinoCheck knows the film but has no trailer. */
  readonly loadTrailer: (filmId: number) => Promise<string | null>;
}

export const createKinoCheckClient = (transport: Transport): TrailerSource => {
  const http = createHttpClient(transport, {
    rateLimit: RATE_LIMIT,
    maxAttempts: MAX_ATTEMPTS,
  });
  return {
    loadTrailer: async (filmId) => {
      const movie = await http.getJson(
        `${BASE_URL}/movies?tmdb_id=${filmId}&language=en`,
        KinoCheckMovie,
      );
      if (movie.error !== undefined) {
        const message = movie.message ?? movie.error;
        throw new SourceError(
          message,
          NOT_FOUND_MESSAGE.test(message) ? NOT_FOUND_STATUS : null,
        );
      }
      return movie.trailer?.youtube_video_id || null;
    },
  };
};

/** Like `loadTrailer`, but a film that KinoCheck does not know simply has no trailer. */
export const findTrailer = async (
  source: TrailerSource,
  filmId: number,
): Promise<string | null> => {
  try {
    return await source.loadTrailer(filmId);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
};
