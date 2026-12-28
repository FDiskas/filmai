import { afterEach, expect, spyOn, test } from "bun:test";
import { createIdFromString, testAppOwner } from "@evolu/common";
import { FamilyInviteId } from "@/evolu/schema";
import { loadInvite, loadPastedInvite } from "./invite-link.ts";

const CODE = "A7K9M2A7K9M2";
const invite = {
  mnemonic: testAppOwner.mnemonic,
  inviteId: FamilyInviteId.orThrow(createIdFromString("invite")),
};
const fetchSpy = spyOn(globalThis, "fetch");

const answerWith = (response: Response): void => {
  fetchSpy.mockResolvedValueOnce(response);
};

afterEach(() => {
  fetchSpy.mockReset();
});

test("an expired or used invite tells the user to ask for a new one", async () => {
  answerWith(new Response("Not found", { status: 404 }));
  await expect(loadInvite(CODE)).rejects.toThrow("This invite has expired or was already used");
});

test("no connection does not look like an expired invite", async () => {
  fetchSpy.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await expect(loadInvite(CODE)).rejects.toThrow("The link could not be loaded");
});

test("damaged data is not an invite", async () => {
  answerWith(Response.json({ ...invite, mnemonic: "one two three" }));
  await expect(loadInvite(CODE)).rejects.toThrow("The invite is damaged");
});

test("a short link can be pasted together with other text", async () => {
  answerWith(Response.json(invite));
  const message = `Join us: https://films.example/family?invite=${CODE}\nSee you!`;
  expect(await loadPastedInvite(message)).toEqual({ ...invite, code: CODE });
  expect(fetchSpy).toHaveBeenCalledWith(`/api/invites/${CODE}`);
});

test("a saved long link can still be pasted", async () => {
  const link = `https://films.example/family#join=${btoa(JSON.stringify(invite))}`;
  expect(await loadPastedInvite(link)).toEqual({ ...invite, code: null });
});

test.each(["", "hello", "https://films.example/family"])(
  "pasted text %p has no invite",
  async (text) => {
    await expect(loadPastedInvite(text)).rejects.toThrow("not a valid invite link");
  },
);
