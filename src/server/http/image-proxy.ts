import type { Fetch } from "../sources/http-client.ts";
import { parseProxyPath } from "../sources/tmdb-images.ts";
import { SECOND_MS } from "../time.ts";

/**
 * TMDB forbids a cache of more than 6 months, but its image server allows browsers to keep an
 * image for a year. So the images go through this server, which sends 30 days instead.
 */
const CACHE_CONTROL = "public, max-age=2592000";
const REQUEST_TIMEOUT_MS = 20 * SECOND_MS;
const NOT_FOUND = 404;
const BAD_GATEWAY = 502;

const createErrorResponse = (status: number): Response =>
  new Response(status === NOT_FOUND ? "Not found" : "The image could not be loaded", {
    status,
    headers: { "cache-control": "no-store" },
  });

/** Passes TMDB images on without a change and without a copy on this server. */
export const createImageProxy =
  (fetch: Fetch) =>
  async (request: Request): Promise<Response> => {
    const url = parseProxyPath(new URL(request.url).pathname);
    if (request.method !== "GET" || url === null) return createErrorResponse(NOT_FOUND);
    try {
      const image = await fetch(url, {
        signal: AbortSignal.any([
          request.signal,
          AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        ]),
      });
      if (!image.ok) {
        return createErrorResponse(
          image.status === NOT_FOUND ? NOT_FOUND : BAD_GATEWAY,
        );
      }
      return new Response(image.body, {
        headers: {
          "cache-control": CACHE_CONTROL,
          "content-type": image.headers.get("content-type") ?? "image/jpeg",
          "x-content-type-options": "nosniff",
        },
      });
    } catch {
      return createErrorResponse(BAD_GATEWAY);
    }
  };
