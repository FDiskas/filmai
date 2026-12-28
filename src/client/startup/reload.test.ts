import { expect, test } from "bun:test";
import { claimReload } from "./reload.ts";

const createStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
};

test("a build reloads the page only once", () => {
  const storage = createStorage();
  expect([claimReload("a", () => storage), claimReload("a", () => storage)]).toEqual([true, false]);
});

test("the next build can reload the page again", () => {
  const storage = createStorage();
  claimReload("a", () => storage);
  expect(claimReload("b", () => storage)).toBe(true);
});

test("a blocked storage prevents the reload, because it could not be counted", () => {
  const getBlockedStorage = () => {
    throw new Error("The storage is blocked.");
  };
  expect(claimReload("a", getBlockedStorage)).toBe(false);
});
