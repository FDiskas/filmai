import { describe, expect, test } from "bun:test";
import { openMemoryDatabase } from "../db/database.ts";
import { createFakeTransport, type FakeRoute, TEST_NOW } from "../testing/fakes.ts";
import { createCreditBudget, STREAMING_AVAILABILITY_ACCOUNT } from "./credit-budget.ts";
import { createStreamingAvailabilityClient } from "./streaming-availability-client.ts";

const createClient = (route: FakeRoute) => {
  const budget = createCreditBudget(
    openMemoryDatabase(),
    () => TEST_NOW,
    STREAMING_AVAILABILITY_ACCOUNT,
  );
  const { transport, requestedUrls } = createFakeTransport({ "/shows/": route });
  const client = createStreamingAvailabilityClient("secret", { transport, budget });
  return { client, budget, requestedUrls };
};

const createRental = (amount: string, link: string) => ({
  service: { name: "Prime Video" },
  type: "rent",
  link,
  price: { amount, currency: "EUR", formatted: `${amount} EUR` },
});

describe("Streaming Availability client", () => {
  test("gives the cheapest offer per service and type for each country", async () => {
    const { client, requestedUrls } = createClient(() =>
      Response.json({
        streamingOptions: {
          lt: [
            createRental("4.99", "https://prime.example/uhd"),
            createRental("3.99", "https://prime.example/hd"),
          ],
          us: [
            { service: { name: "Netflix" }, type: "subscription", link: "https://n.example" },
          ],
        },
      }),
    );
    expect(await client.getOffers(603)).toEqual({
      LT: [
        {
          name: "Prime Video",
          type: "rent",
          url: "https://prime.example/hd",
          price: { amount: 3.99, currency: "EUR" },
        },
      ],
      US: [
        { name: "Netflix", type: "subscription", url: "https://n.example", price: null },
      ],
    });
    expect(requestedUrls).toEqual(["https://api.movieofthenight.com/v4/shows/movie/603"]);
  });

  test("an add-on is a subscription with the name of its channel", async () => {
    const { client } = createClient(() =>
      Response.json({
        streamingOptions: {
          us: ["Prime Video", "Hulu"].map((name) => ({
            service: { name },
            addon: { name: "HBO Max" },
            type: "addon",
            link: "https://addon.example",
          })),
        },
      }),
    );
    const { US = [] } = await client.getOffers(603);
    expect(US.map(({ name, type }) => [name, type])).toEqual([
      ["HBO Max Amazon Channel", "subscription"],
      ["HBO Max on Hulu", "subscription"],
    ]);
  });

  test("an unknown film has no offers", async () => {
    const { client } = createClient(() => Response.json({ message: "Not found" }, { status: 404 }));
    expect(await client.getOffers(1)).toEqual({});
  });

  test("the quota headers stop the next request", async () => {
    const headers = { "x-quota-granted": "1000", "x-quota-used": "1000" };
    const { client, requestedUrls } = createClient(() =>
      Response.json({ streamingOptions: {} }, { headers }),
    );
    await client.getOffers(1);
    await expect(client.getOffers(2)).rejects.toThrow("1000 of 1000");
    expect(requestedUrls).toHaveLength(1);
  });

  test("an error never shows the key", async () => {
    const { client } = createClient(() =>
      Response.json({ message: "Invalid key secret" }, { status: 401 }),
    );
    await expect(client.getOffers(1)).rejects.toThrow("Invalid key [redacted]");
  });
});
