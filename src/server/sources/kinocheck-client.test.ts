import { expect, test } from "bun:test";
import { createFakeTransport } from "../testing/fakes.ts";
import { createKinoCheckClient, findTrailer } from "./kinocheck-client.ts";

const createSource = (body: unknown) =>
  createKinoCheckClient(
    createFakeTransport({ kinocheck: () => Response.json(body) }).transport,
  );

test("reads the YouTube id, which can be missing", async () => {
  const withTrailer = createSource({ trailer: { youtube_video_id: "abc" } });
  expect(await withTrailer.loadTrailer(1)).toBe("abc");
  expect(await createSource({ trailer: null }).loadTrailer(1)).toBeNull();
});

test("an unknown film comes with status 200 and is only an error for a refresh", async () => {
  const source = createSource({ error: "Error", message: "movie not found" });
  expect(await findTrailer(source, 1)).toBeNull();
  await expect(source.loadTrailer(1)).rejects.toThrow("movie not found");
});
