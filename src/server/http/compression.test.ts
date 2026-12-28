import { expect, test } from "bun:test";
import { compressJson } from "./compression.ts";

const LARGE_JSON = { text: "film ".repeat(1000) };

const compress = (body: unknown, acceptEncoding: string) =>
  compressJson(
    new Request("http://localhost", { headers: { "accept-encoding": acceptEncoding } }),
    Response.json(body, { status: 201 }),
  );

test("a large JSON response is compressed and keeps its status", async () => {
  const response = await compress(LARGE_JSON, "br, gzip");
  expect(response.headers.get("content-encoding")).toBe("gzip");
  expect(response.status).toBe(201);
  const bytes = new Uint8Array(await response.arrayBuffer());
  expect(JSON.parse(new TextDecoder().decode(Bun.gunzipSync(bytes)))).toEqual(LARGE_JSON);
});

test.each([
  [LARGE_JSON, "br"],
  [LARGE_JSON, "gzip;q=0, br"],
  [{ text: "small" }, "gzip"],
])("other responses stay as they are", async (body, acceptEncoding) => {
  const response = await compress(body, acceptEncoding);
  expect(response.headers.get("content-encoding")).toBeNull();
  expect(await response.json()).toEqual(body);
});
