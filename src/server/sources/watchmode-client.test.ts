import { describe, expect, test } from "bun:test";
import { createCacheStore } from "../db/cache-store.ts";
import { openMemoryDatabase } from "../db/database.ts";
import { createFakeTransport, type FakeRoute, TEST_NOW } from "../testing/fakes.ts";
import { createCreditBudget, type CreditBudget } from "./credit-budget.ts";
import { createWatchmodeClient } from "./watchmode-client.ts";

const REGIONS = [
  { country: "US", plan_enabled: true },
  { country: "LT", plan_enabled: false },
];

const createClient = (routes: Record<string, FakeRoute>) => {
  const database = openMemoryDatabase();
  const now = () => TEST_NOW;
  const budget: CreditBudget = createCreditBudget(database, now);
  const { transport, requestedUrls } = createFakeTransport({
    "/regions/": () => Response.json(REGIONS),
    ...routes,
  });
  const cache = createCacheStore(database, now);
  const client = createWatchmodeClient("secret", { transport, cache, budget, now });
  return { client, budget, requestedUrls };
};

describe("Watchmode client", () => {
  test("asks for the regions of the plan and drops unusable links", async () => {
    const { client, requestedUrls } = createClient({
      "/sources/": () =>
        Response.json([
          { name: "Netflix", type: "sub", region: "US", web_url: "https://n.example" },
          { name: "Cable", type: "tve", region: "US", web_url: "https://c.example" },
          { name: "Hulu", type: "sub", region: "US", web_url: "Paid plans only." },
        ]),
    });
    expect(await client.getOffers(603, "user")).toEqual({
      US: [
        { name: "Netflix", type: "subscription", url: "https://n.example", price: null },
      ],
    });
    expect(requestedUrls[1]).toEndWith("/title/movie-603/sources/?regions=US");
  });

  test("an unknown film has no offers", async () => {
    const { client } = createClient({});
    expect(await client.getOffers(1, "user")).toEqual({ US: [] });
  });

  test("the quota headers update the budget", async () => {
    const headers = { "x-account-quota": "2500", "x-account-quota-used": "2499" };
    const { client, budget } = createClient({
      "/sources/": () => Response.json([], { headers }),
    });
    await client.getOffers(603, "user");
    expect(budget.canSpend("user", 1)).toBeTrue();
    expect(budget.canSpend("user", 2)).toBeFalse();
  });

  test("used up credits stop before the paid request", async () => {
    const { client, budget, requestedUrls } = createClient({
      "/status/": () => Response.json({ quota: 2500, quotaUsed: 2500 }),
    });
    await client.getPlanRegions("user");
    budget.syncAccount({ quota: 2500, used: 2500 });
    await expect(client.getOffers(603, "user")).rejects.toThrow("2500 of 2500");
    expect(requestedUrls.some((url) => url.includes("/sources/"))).toBeFalse();
  });

  test("goes on when the account has new credits", async () => {
    const { client, budget } = createClient({
      "/status/": () => Response.json({ quota: 2500, quotaUsed: 0 }),
      "/sources/": () => Response.json([]),
    });
    await client.getPlanRegions("user");
    budget.syncAccount({ quota: 2500, used: 2500 });
    expect(await client.getOffers(603, "user")).toEqual({ US: [] });
  });
});
