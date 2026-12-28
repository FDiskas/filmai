import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStaticFileHandler, type StaticFileHandler } from "./static-files.ts";

const HOST = "http://localhost";
let directory: string;
let handle: StaticFileHandler;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "static-files-"));
  const root = join(directory, "client");
  await Promise.all([
    Bun.write(join(directory, "secret.txt"), "secret"),
    Bun.write(join(root, "index.html"), '<meta content="__EVOLU_RELAY_URL__">'),
    Bun.write(join(root, ".build-id"), "1"),
    Bun.write(join(root, "sw.js"), "sw"),
    Bun.write(join(root, "assets/main-abc.js"), "main"),
    Bun.write(join(root, "manifest.webmanifest"), "{}"),
    Bun.write(join(root, "assets/sqlite-abc.wasm"), "wasm"),
  ]);
  handle = createStaticFileHandler({
    rootDirectory: root,
    evoluRelayUrl: 'wss://relay.example/?a=1&b="2"',
  });
});

afterAll(() => rm(directory, { recursive: true, force: true }));

const get = (path: string) => handle(new Request(`${HOST}${path}`));

describe("static files", () => {
  test.each([
    ["/assets/main-abc.js", "public, max-age=31536000, immutable"],
    ["/manifest.webmanifest", "no-cache"],
    ["/sw.js", "no-cache, no-store, must-revalidate"],
    ["/", "no-cache, no-store, must-revalidate"],
    ["/index.html", "no-cache, no-store, must-revalidate"],
    ["/assets/missing.js", "no-cache, no-store, must-revalidate"],
  ])("%s has the cache policy %s", async (path, policy) => {
    expect((await get(path)).headers.get("cache-control")).toBe(policy);
  });

  test("wasm has the exact type that streaming compilation needs", async () => {
    const response = await get("/assets/sqlite-abc.wasm");
    expect(response.headers.get("content-type")).toBe("application/wasm");
  });

  test("app routes get the index page with the escaped relay URL", async () => {
    const response = await get("/films/603");
    expect(await response.text()).toBe(
      '<meta content="wss://relay.example/?a=1&amp;b=&quot;2&quot;">',
    );
  });

  test.each([
    "/missing.js",
    "/.build-id",
    "/..%2fsecret.txt",
    "/..%5csecret.txt",
    "/assets/%2e%2e/%2e%2e/secret.txt",
    "/%00.js",
    "/%zz.js",
  ])("%s does not exist", async (path) => {
    expect((await get(path)).status).toBe(404);
  });

  test("an unchanged file is not sent again", async () => {
    const etag = (await get("/manifest.webmanifest")).headers.get("etag") ?? "";
    const request = new Request(`${HOST}/manifest.webmanifest`, {
      headers: { "if-none-match": etag },
    });
    expect((await handle(request)).status).toBe(304);
  });
});
