import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import tailwind from "bun-plugin-tailwind";

const CLIENT_DIR = "src/client";
const PUBLIC_DIR = `${CLIENT_DIR}/public`;
const EVOLU_WORKER_DIR = "node_modules/@evolu/web/dist/src/local-first";
const SQLITE_WASM_DIR = "node_modules/@evolu/sqlite-wasm/dist/wasm";

/** The server watches this file in development to reload the open pages. */
const BUILD_ID_FILE = ".build-id";

export const OUTPUT_DIR = "dist/client";

export type BuildMode = "development" | "production";

const toUrl = (filePath: string): string =>
  `/${path.relative(OUTPUT_DIR, filePath).replaceAll("\\", "/")}`;

const commonOptions = (mode: BuildMode) => ({
  target: "browser" as const,
  minify: mode === "production",
  define: { "process.env.NODE_ENV": JSON.stringify(mode) },
});

/** The bundler fails on links to public files in the page, so they are added after the build. */
const PUBLIC_FILE_LINKS = `
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="icon" type="image/svg+xml" href="/icons/icon.svg" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
  `;

const addPublicFileLinks = async (): Promise<void> => {
  const page = `${OUTPUT_DIR}/index.html`;
  const rewriter = new HTMLRewriter().on("head", {
    element: (head) => {
      head.append(PUBLIC_FILE_LINKS, { html: true });
    },
  });
  await Bun.write(page, rewriter.transform(await Bun.file(page).text()));
};

const buildPage = async (mode: BuildMode): Promise<void> => {
  await Bun.build({
    ...commonOptions(mode),
    entrypoints: [`${CLIENT_DIR}/index.html`],
    outdir: OUTPUT_DIR,
    publicPath: "/",
    splitting: true,
    sourcemap: mode === "development" ? "linked" : "none",
    plugins: [tailwind],
    naming: {
      entry: "[name].[ext]",
      chunk: "assets/[name]-[hash].[ext]",
      asset: "assets/[name]-[hash].[ext]",
    },
  });
  await addPublicFileLinks();
};

/**
 * Evolu starts its workers with `new URL("Shared.worker.js", import.meta.url)` and loads SQLite
 * from `../wasm/`. The Bun bundler does not emit these files, so they are placed at the paths
 * that Evolu requests from a chunk in `/assets/`.
 */
const buildEvoluWorkers = async (mode: BuildMode): Promise<void> => {
  await Bun.build({
    ...commonOptions(mode),
    entrypoints: ["Shared", "Db"].map(
      (name) => `${EVOLU_WORKER_DIR}/${name}.worker.js`,
    ),
    outdir: `${OUTPUT_DIR}/assets`,
    naming: "[name].[ext]",
  });
  await cp(SQLITE_WASM_DIR, `${OUTPUT_DIR}/wasm`, { recursive: true });
};

const listPrecacheUrls = async (): Promise<string[]> => {
  const files = await Array.fromAsync(
    new Bun.Glob("**/*.{html,js,css,wasm,woff2,svg,png,webmanifest}").scan(
      OUTPUT_DIR,
    ),
  );
  return files
    .map((file) => toUrl(path.join(OUTPUT_DIR, file)))
    .filter((url) => url !== "/sw.js")
    .sort();
};

const buildServiceWorker = async (buildId: string): Promise<void> => {
  const options = commonOptions("production");
  await Bun.build({
    ...options,
    define: {
      ...options.define,
      __BUILD_ID__: JSON.stringify(buildId),
      __PRECACHE_URLS__: JSON.stringify(await listPrecacheUrls()),
    },
    entrypoints: [`${CLIENT_DIR}/sw.ts`],
    outdir: OUTPUT_DIR,
    naming: "[name].[ext]",
  });
};

export const cleanOutput = async (): Promise<void> => {
  await rm(OUTPUT_DIR, { recursive: true, force: true });
  await mkdir(OUTPUT_DIR, { recursive: true });
};

export const buildClient = async (mode: BuildMode): Promise<void> => {
  const buildId = Date.now().toString(36);
  await Promise.all([
    buildPage(mode),
    buildEvoluWorkers(mode),
    cp(PUBLIC_DIR, OUTPUT_DIR, { recursive: true }),
  ]);
  if (mode === "production") await buildServiceWorker(buildId);
  await Bun.write(`${OUTPUT_DIR}/${BUILD_ID_FILE}`, buildId);
};
