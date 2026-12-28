const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";

export const IMAGE_PROXY_PREFIX = "/images";

/** One size per kind of image. TMDB lists the allowed sizes in `/3/configuration`. */
const IMAGE_SIZES = {
  poster: "w500",
  backdrop: "w1280",
  logo: "w92",
} as const;
export type TmdbImageKind = keyof typeof IMAGE_SIZES;

const USED_SIZES: ReadonlySet<string> = new Set(Object.values(IMAGE_SIZES));
const PROXY_PATH = new RegExp(
  `^${IMAGE_PROXY_PREFIX}/(?<size>\\w+)/(?<file>[\\w-]+\\.(?:jpg|png|svg))$`,
);

export const getTmdbImageUrl = (
  path: string | null | undefined,
  kind: TmdbImageKind,
): string | null =>
  path ? `${TMDB_IMAGE_BASE_URL}/${IMAGE_SIZES[kind]}${path}` : null;

/** Images of other sources, such as Wikimedia, keep their own URL. */
export const toProxyUrl = (url: string | null): string | null =>
  url?.startsWith(`${TMDB_IMAGE_BASE_URL}/`)
    ? url.replace(TMDB_IMAGE_BASE_URL, IMAGE_PROXY_PREFIX)
    : url;

/** Null for every path that this app does not use, so the proxy cannot load anything else. */
export const parseProxyPath = (pathname: string): string | null => {
  const { size, file } = PROXY_PATH.exec(pathname)?.groups ?? {};
  return size !== undefined && USED_SIZES.has(size)
    ? `${TMDB_IMAGE_BASE_URL}/${size}/${file}`
    : null;
};
