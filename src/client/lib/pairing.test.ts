import { afterEach, expect, spyOn, test } from "bun:test";
import { testAppOwner } from "@evolu/common";
import { loadPairing } from "./pairing.ts";
import { toRecoveryPayload } from "./share-links.ts";

const recovery = { profileMnemonic: testAppOwner.mnemonic, familyMnemonic: null };
const fetchSpy = spyOn(globalThis, "fetch");

const answerWith = (response: Response): void => {
  fetchSpy.mockResolvedValueOnce(response);
};

afterEach(() => {
  fetchSpy.mockReset();
});

test("an expired or used code tells the user to create a new one", async () => {
  answerWith(new Response("Not found", { status: 404 }));
  await expect(loadPairing("A7K9M2")).rejects.toThrow(
    "This QR code has expired or was already used",
  );
});

test("a server error does not look like an expired code", async () => {
  answerWith(new Response("Internal server error", { status: 500 }));
  await expect(loadPairing("A7K9M2")).rejects.toThrow("The profile could not be loaded");
});

test("a valid code gives the recovery data", async () => {
  answerWith(Response.json(toRecoveryPayload(recovery)));
  expect(await loadPairing("A7K9M2")).toMatchObject(recovery);
});
