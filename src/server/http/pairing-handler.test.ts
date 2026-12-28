import { describe, expect, test } from "bun:test";
import { PAIRING_PATH, PAIRING_TTL_MS, PairingCreated } from "@shared/pairing";
import { createPairingStore, MAX_PAIRINGS } from "../pairing/pairing-store.ts";
import { TEST_NOW } from "../testing/fakes.ts";
import { createPairingHandler } from "./pairing-handler.ts";

const PAYLOAD = {
  type: "filmai-recovery",
  version: 1,
  profileMnemonic: "profile words",
  familyMnemonic: null,
};

const createTestHandler = () => {
  let time = TEST_NOW;
  const handle = createPairingHandler(createPairingStore(() => time));
  const send = (path: string, init?: RequestInit) =>
    handle(new Request(`http://localhost${path}`, init));
  const post = (body: string) => send(PAIRING_PATH, { method: "POST", body });
  return {
    send,
    post,
    get: (code: string) => send(`${PAIRING_PATH}/${code}`),
    createCode: async (): Promise<string> => {
      const response = await post(JSON.stringify(PAYLOAD));
      return PairingCreated.parse(await response.json()).code;
    },
    wait: (durationMs: number) => {
      time += durationMs;
    },
  };
};

describe("pairing", () => {
  test("a code has 6 characters that are easy to tell apart", async () => {
    expect(await createTestHandler().createCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });

  test("a code returns the payload, and no cache may keep it", async () => {
    const { createCode, get } = createTestHandler();
    const response = await get(await createCode());
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(PAYLOAD);
  });

  test("a code works one time", async () => {
    const { createCode, get } = createTestHandler();
    const code = await createCode();
    await get(code);
    expect((await get(code)).status).toBe(404);
  });

  test.each([
    [PAIRING_TTL_MS - 1, 200],
    [PAIRING_TTL_MS, 404],
  ])("after %d ms a code gives %d", async (durationMs, status) => {
    const { createCode, get, wait } = createTestHandler();
    const code = await createCode();
    wait(durationMs);
    expect((await get(code)).status).toBe(status);
  });

  test("an unknown code gives 404", async () => {
    expect((await createTestHandler().get("AAAAAA")).status).toBe(404);
  });

  test.each([
    "",
    "not json",
    "{}",
    JSON.stringify({ ...PAYLOAD, profileMnemonic: "a".repeat(301) }),
  ])("the body %p is rejected", async (body) => {
    expect((await createTestHandler().post(body)).status).toBe(400);
  });

  test("a full store takes new pairings again after one is used", async () => {
    const { createCode, get, post } = createTestHandler();
    const code = await createCode();
    for (let count = 1; count < MAX_PAIRINGS; count++) await createCode();
    expect((await post(JSON.stringify(PAYLOAD))).status).toBe(503);
    await get(code);
    expect((await post(JSON.stringify(PAYLOAD))).status).toBe(200);
  });

  test.each([
    ["GET", PAIRING_PATH],
    ["HEAD", `${PAIRING_PATH}/AAAAAA`],
    ["DELETE", `${PAIRING_PATH}/AAAAAA`],
  ])("%s %s is not allowed", async (method, path) => {
    expect((await createTestHandler().send(path, { method })).status).toBe(405);
  });
});
