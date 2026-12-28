import { describe, expect, test } from "bun:test";
import { silentLogger } from "../logger.ts";
import { createFallbackSource, type DirectOffers, type DirectOfferSource } from "./direct-offers.ts";

const createOffers = (name: string): DirectOffers => ({
  LT: [{ name, type: "subscription", url: "https://service.example", price: null }],
});
const MAIN = createOffers("Main");
const BACKUP = createOffers("Backup");

const createSource = (answer: DirectOffers | Error, isConfigured = true): DirectOfferSource => ({
  isConfigured,
  getOffers: async () => {
    if (answer instanceof Error) throw answer;
    return answer;
  },
});

const load = (sources: readonly DirectOfferSource[]) =>
  createFallbackSource(sources, silentLogger).getOffers(1);

describe("fallback source", () => {
  test("the first source with offers wins", async () => {
    expect(await load([createSource(MAIN), createSource(BACKUP)])).toEqual({
      offers: MAIN,
      isTemporary: false,
    });
  });

  test.each([
    ["fails", createSource(new Error("Down")), true],
    ["has no offers", createSource({ LT: [] }), false],
    ["does not know the film", createSource({}), false],
    ["has no key", createSource(MAIN, false), false],
  ])("the second source answers when the first one %s", async (_, first, isTemporary) => {
    expect(await load([first, createSource(BACKUP)])).toEqual({ offers: BACKUP, isTemporary });
  });

  test("no offers is an answer, also when the second source fails", async () => {
    const answer = await load([createSource({}), createSource(new Error("Down"))]);
    expect(answer).toEqual({ offers: {}, isTemporary: false });
  });

  test("the error of the first source is shown when all fail", async () => {
    const sources = [createSource(new Error("First")), createSource(new Error("Second"))];
    await expect(load(sources)).rejects.toThrow("First");
  });

  test("it is not configured without any key", () => {
    const source = createFallbackSource([createSource(MAIN, false)], silentLogger);
    expect(source.isConfigured).toBeFalse();
  });
});
