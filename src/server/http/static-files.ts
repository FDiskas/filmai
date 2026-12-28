import { extname, join, resolve, sep } from "node:path";

const INDEX_PATH = "/index.html";
const RELAY_URL_PLACEHOLDER = "__EVOLU_RELAY_URL__";
const IMMUTABLE = "public, max-age=31536000, immutable";
const NO_CACHE = "no-cache";
/** For the files that decide which build a browser runs. */
const NO_STORE = "no-cache, no-store, must-revalidate";
const SERVICE_WORKER_PATH = "/sw.js";
const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
};

export interface StaticFilesOptions {
  readonly rootDirectory: string;
  readonly evoluRelayUrl: string;
}

export type StaticFileHandler = (request: Request) => Promise<Response>;

const getCacheControl = (pathname: string): string => {
  if (pathname === SERVICE_WORKER_PATH) return NO_STORE;
  return pathname.startsWith("/assets/") ? IMMUTABLE : NO_CACHE;
};

/** Only paths without a dot in the last segment can be routes of the client app. */
const isPagePath = (pathname: string): boolean =>
  pathname === INDEX_PATH ||
  !pathname.slice(pathname.lastIndexOf("/")).includes(".");

/** A proxy must not keep it, because the next deploy can add the file. */
const notFound = (message = "Not found"): Response =>
  new Response(message, { status: 404, headers: { "cache-control": NO_STORE } });

const decodePath = (request: Request): string | null => {
  try {
    return decodeURIComponent(new URL(request.url).pathname);
  } catch {
    return null;
  }
};

/** Hidden files and paths outside of the root directory do not exist for a client. */
const resolveInside = (root: string, pathname: string): string | null => {
  if (/[\\\0:]/.test(pathname) || pathname.includes("/.")) return null;
  const path = resolve(join(root, pathname));
  return path.startsWith(root + sep) ? path : null;
};

export const createStaticFileHandler = ({
  rootDirectory,
  evoluRelayUrl,
}: StaticFilesOptions): StaticFileHandler => {
  const root = resolve(rootDirectory);

  const serveIndex = async (): Promise<Response> => {
    const file = Bun.file(join(root, INDEX_PATH));
    if (!(await file.exists())) return notFound("The client is not built yet");
    const html = (await file.text()).replaceAll(RELAY_URL_PLACEHOLDER, () =>
      Bun.escapeHTML(evoluRelayUrl),
    );
    return new Response(html, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": NO_STORE,
      },
    });
  };

  const serveFile = async (
    request: Request,
    pathname: string,
  ): Promise<Response> => {
    const path = resolveInside(root, pathname);
    const file = path === null ? null : Bun.file(path);
    if (file === null || !(await file.exists())) return notFound();
    const etag = `"${file.size.toString(36)}-${file.lastModified.toString(36)}"`;
    const headers = {
      "cache-control": getCacheControl(pathname),
      "content-type": CONTENT_TYPES[extname(pathname)] ?? file.type,
      etag,
    };
    return request.headers.get("if-none-match") === etag
      ? new Response(null, { status: 304, headers })
      : new Response(file, { headers });
  };

  return async (request) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }
    const pathname = decodePath(request);
    if (pathname === null) return notFound();
    return isPagePath(pathname)
      ? serveIndex()
      : serveFile(request, pathname);
  };
};
