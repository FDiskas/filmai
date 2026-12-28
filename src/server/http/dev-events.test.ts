import { expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDevEventsResponse } from "./dev-events.ts";

test("sends a reload event for a new build", async () => {
  const path = join(tmpdir(), `build-id-${crypto.randomUUID()}`);
  await Bun.write(path, "1");
  const abortController = new AbortController();
  const { body } = createDevEventsResponse(path, { signal: abortController.signal, checkIntervalMs: 5 });
  const reader = (body ?? new ReadableStream<Uint8Array>()).getReader();
  const readText = async () => new TextDecoder().decode((await reader.read()).value);

  expect(await readText()).toStartWith("retry:");
  await Bun.sleep(20);
  await Bun.write(path, "2");
  expect(await readText()).toBe("data: reload\n\n");

  abortController.abort();
  await reader.cancel();
  await rm(path);
});
