import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import type { BunPlugin } from "bun";
import tailwind from "bun-plugin-tailwind";

const CLIENT_DIR = "src/client";
const PUBLIC_DIR = `${CLIENT_DIR}/public`;
const EVOLU_WORKER_DIR = "node_modules/@evolu/web/dist/src/local-first";
const SQLITE_WASM_DIR = "node_modules/@evolu/sqlite-wasm/dist/wasm";

/** The server watches this file in development to reload the open pages. */
const BUILD_ID_FILE = ".build-id";

const HASH_LENGTH = 16;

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

/** The script is a part of the page, because it must work when no other file loads. */
const buildStartupGuard = async (mode: BuildMode, buildId: string): Promise<string> => {
  const options = commonOptions(mode);
  const { outputs } = await Bun.build({
    ...options,
    define: { ...options.define, __BUILD_ID__: JSON.stringify(buildId) },
    entrypoints: [`${CLIENT_DIR}/startup/startup-guard.ts`],
    format: "iife",
  });
  const code = await Promise.all(outputs.map((output) => output.text()));
  return `<script>${code.join("").replaceAll("</script", "<\\/script")}</script>`;
};

const completePage = async (startupGuard: string): Promise<void> => {
  const page = `${OUTPUT_DIR}/index.html`;
  const rewriter = new HTMLRewriter()
    .on("meta[charset]", {
      element: (charset) => {
        charset.after(startupGuard, { html: true });
      },
    })
    .on("head", {
      element: (head) => {
        head.append(PUBLIC_FILE_LINKS, { html: true });
      },
    });
  await Bun.write(page, rewriter.transform(await Bun.file(page).text()));
};

/**
 * Evolu starts its workers with `new URL("Shared.worker.js", import.meta.url)`. The Bun bundler
 * does not follow this URL, so the plugin replaces it with the path from a chunk in `/assets/`.
 */
const createEvoluWorkerPlugin = (evoluDirectory: string): BunPlugin => ({
  name: "evolu-worker-urls",
  setup: (build) => {
    build.onLoad({ filter: /@evolu[\\/]web[\\/].*[\\/]Evolu\.js$/ }, async ({ path: file }) => {
      const source = await Bun.file(file).text();
      const contents = source.replaceAll(
        /"((?:Shared|Db)\.worker\.js)"/g,
        `"${evoluDirectory}/local-first/$1"`,
      );
      if (contents === source) throw new Error(`${file} starts no worker by a known name.`);
      return { contents, loader: "js" };
    });
  },
});

const buildPage = async (mode: BuildMode, evoluDirectory: string): Promise<void> => {
  await Bun.build({
    ...commonOptions(mode),
    entrypoints: [`${CLIENT_DIR}/index.html`],
    outdir: OUTPUT_DIR,
    publicPath: "/",
    splitting: true,
    sourcemap: mode === "development" ? "linked" : "none",
    plugins: [tailwind, createEvoluWorkerPlugin(evoluDirectory)],
    naming: {
      entry: "[name].[ext]",
      chunk: "assets/[name]-[hash].[ext]",
      asset: "assets/[name]-[hash].[ext]",
    },
  });
};

/**
 * Puts the Evolu workers and SQLite into `/assets/`, in a directory named after their content.
 * Evolu needs a new worker URL for new worker code. With a fixed URL, a page of a new build
 * can connect to a worker of the old build, and then the database never opens.
 */
const buildEvoluWorkers = async (mode: BuildMode): Promise<string> => {
  const { outputs } = await Bun.build({
    ...commonOptions(mode),
    entrypoints: ["Shared", "Db"].map(
      (name) => `${EVOLU_WORKER_DIR}/${name}.worker.js`,
    ),
    naming: "[name].[ext]",
  });
  const hasher = new Bun.CryptoHasher("sha256");
  for (const file of [...outputs, Bun.file(`${SQLITE_WASM_DIR}/sqlite3.wasm`)]) {
    hasher.update(await file.arrayBuffer());
  }
  const directory = `evolu-${hasher.digest("hex").slice(0, HASH_LENGTH)}`;
  const target = `${OUTPUT_DIR}/assets/${directory}`;
  await Promise.all([
    ...outputs.map((output) =>
      Bun.write(`${target}/local-first/${path.basename(output.path)}`, output),
    ),
    // The workers load SQLite from `../wasm/`.
    cp(SQLITE_WASM_DIR, `${target}/wasm`, { recursive: true }),
  ]);
  return directory;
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
  const [evoluDirectory, startupGuard] = await Promise.all([
    buildEvoluWorkers(mode),
    buildStartupGuard(mode, buildId),
    cp(PUBLIC_DIR, OUTPUT_DIR, { recursive: true }),
  ]);
  await buildPage(mode, evoluDirectory);
  await completePage(startupGuard);
  if (mode === "production") await buildServiceWorker(buildId);
  await Bun.write(`${OUTPUT_DIR}/${BUILD_ID_FILE}`, buildId);
};
