import { describe, expect, test } from "bun:test";
import {
  CodeCreated,
  INVITE_PATH,
  INVITE_TTL_MS,
  InvitePayload,
  PAIRING_PATH,
  PAIRING_TTL_MS,
  RecoveryPayload,
} from "@shared/short-link";
import { createInviteStore, createPairingStore, MAX_PAIRINGS } from "../secrets/secret-store.ts";
import { TEST_NOW } from "../testing/fakes.ts";
import { createSecretHandler } from "./secret-handler.ts";

const PAYLOAD = {
  type: "filmai-recovery",
  version: 1,
  profileMnemonic: "profile words",
  familyMnemonic: null,
};

const createTestHandler = () => {
  let time = TEST_NOW;
  const { handle } = createSecretHandler(
    PAIRING_PATH,
    RecoveryPayload,
    createPairingStore(() => time),
  );
  const send = (path: string, init?: RequestInit) =>
    handle(new Request(`http://localhost${path}`, init));
  const post = (body: string) => send(PAIRING_PATH, { method: "POST", body });
  return {
    send,
    post,
    get: (code: string) => send(`${PAIRING_PATH}/${code}`),
    createCode: async (): Promise<string> => {
      const response = await post(JSON.stringify(PAYLOAD));
      return CodeCreated.parse(await response.json()).code;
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
    ["DELETE", PAIRING_PATH],
    ["PUT", `${PAIRING_PATH}/AAAAAA`],
  ])("%s %s is not allowed", async (method, path) => {
    expect((await createTestHandler().send(path, { method })).status).toBe(405);
  });
});

describe("invites", () => {
  const INVITE = { mnemonic: "family words", inviteId: "invite-id" };

  const createInvite = async () => {
    let time = TEST_NOW;
    const { handle } = createSecretHandler(
      INVITE_PATH,
      InvitePayload,
      createInviteStore(() => time),
    );
    const created = await handle(
      new Request(`http://localhost${INVITE_PATH}`, {
        method: "POST",
        body: JSON.stringify(INVITE),
      }),
    );
    const { code } = CodeCreated.parse(await created.json());
    return {
      code,
      send: (method: string) =>
        handle(new Request(`http://localhost${INVITE_PATH}/${code}`, { method })),
      wait: (durationMs: number) => {
        time += durationMs;
      },
    };
  };

  test("a code is too long to guess", async () => {
    expect((await createInvite()).code).toMatch(/^[A-HJ-NP-Z2-9]{12}$/);
  });

  test("a person who is not ready can open the invite again", async () => {
    const { send } = await createInvite();
    await send("GET");
    expect(await (await send("GET")).json()).toEqual(INVITE);
  });

  test("a used invite is deleted", async () => {
    const { send } = await createInvite();
    expect((await send("DELETE")).status).toBe(204);
    expect((await send("GET")).status).toBe(404);
  });

  test.each([
    [INVITE_TTL_MS - 1, 200],
    [INVITE_TTL_MS, 404],
  ])("after %d ms an invite gives %d", async (durationMs, status) => {
    const { send, wait } = await createInvite();
    wait(durationMs);
    expect((await send("GET")).status).toBe(status);
  });
});
