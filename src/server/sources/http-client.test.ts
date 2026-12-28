import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createHttpClient, type Fetch } from "./http-client.ts";
import { createLimiter } from "./limiter.ts";

const createClient = (fetch: Fetch) => {
  const delays: number[] = [];
  const sleep = async (delay: number) => {
    delays.push(delay);
  };
  const client = createHttpClient(
    { fetch, sleep },
    {
      rateLimit: { maxConcurrent: 1, minIntervalMs: 0 },
      maxAttempts: 3,
      secrets: ["v4-token"],
    },
  );
  return { client, delays };
};

const answerInOrder = (...responses: Response[]): Fetch => async () => {
  const response = responses.shift();
  if (response === undefined) throw new Error("Unexpected request");
  return response;
};

describe("HTTP client", () => {
  test("retries 429 and 5xx, and honours Retry-After", async () => {
    const { client, delays } = createClient(
      answerInOrder(
        new Response("", { status: 429, headers: { "retry-after": "2" } }),
        new Response("", { status: 503 }),
        Response.json("done"),
      ),
    );
    expect(await client.getJson("https://x.example", z.string())).toBe("done");
    expect(delays).toEqual([2000, 1000]);
  });

  test("a client error fails at once with the raw message of the source", async () => {
    const body = { status_message: "Invalid API key: You must be granted a valid key." };
    const { client } = createClient(answerInOrder(Response.json(body, { status: 401 })));
    await expect(client.getJson("https://x.example", z.string())).rejects.toThrow(
      new Error(body.status_message),
    );
  });

  test("network errors never contain an API key", async () => {
    const { client } = createClient(async () => {
      throw new Error("Cannot reach https://x.example?api_key=abc123&page=1 with v4-token");
    });
    await expect(client.getJson("https://x.example", z.string())).rejects.toThrow(
      new Error("Cannot reach https://x.example?api_key=[redacted]&page=1 with [redacted]"),
    );
  });
});

test("the limiter never runs more tasks than allowed", async () => {
  const limiter = createLimiter({ maxConcurrent: 2, minIntervalMs: 0 });
  let activeCount = 0;
  let maxActiveCount = 0;
  await Promise.all(
    Array.from({ length: 6 }, () =>
      limiter(async () => {
        activeCount += 1;
        maxActiveCount = Math.max(maxActiveCount, activeCount);
        await Bun.sleep(1);
        activeCount -= 1;
      }),
    ),
  );
  expect(maxActiveCount).toBe(2);
});
