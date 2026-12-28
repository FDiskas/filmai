import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { PAIRING_TTL_MS, type RecoveryPayload } from "@shared/short-link";
import { TEST_NOW } from "../testing/fakes.ts";
import { createPairingStore, MAX_PAIRINGS } from "./secret-store.ts";

const PAYLOAD: RecoveryPayload = {
  type: "filmai-recovery",
  version: 1,
  profileMnemonic: "profile words",
  familyMnemonic: null,
};

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

/** Its clock stands still, so only the timer can delete a pairing. */
const createFullStore = () => {
  const store = createPairingStore(() => TEST_NOW);
  const codes = Array.from({ length: MAX_PAIRINGS }, () => store.add(PAYLOAD));
  return { store, codes };
};

test("an expired pairing is deleted from memory although nobody reads it", () => {
  const { store, codes } = createFullStore();
  jest.advanceTimersByTime(PAIRING_TTL_MS);
  expect(codes.map((code) => store.read(code ?? "")).filter(Boolean)).toEqual([]);
});

test("expired pairings make room for new ones", () => {
  const { store } = createFullStore();
  jest.advanceTimersByTime(PAIRING_TTL_MS - 1);
  expect(store.add(PAYLOAD)).toBeNull();
  jest.advanceTimersByTime(1);
  expect(store.add(PAYLOAD)).not.toBeNull();
});
