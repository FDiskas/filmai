import { describe, expect, test } from "bun:test";
import { createIdFromString, testAppOwner } from "@evolu/common";
import { FamilyInviteId } from "@/evolu/schema";
import {
  createInviteLink,
  createRecoveryFile,
  parseInviteLink,
  parsePastedInvite,
  parseRecoveryFile,
  parseRecoveryLink,
  parseRecoveryPhrase,
  toRecoveryPayload,
} from "./share-links.ts";

Object.assign(globalThis, { location: { origin: "https://films.example" } });

const { mnemonic } = testAppOwner;
const recovery = { profileMnemonic: mnemonic, familyMnemonic: mnemonic };
const getHash = (link: string): string => new URL(link).hash;

const invite = {
  mnemonic,
  inviteId: FamilyInviteId.orThrow(createIdFromString("invite")),
};

test("an invite can be pasted together with other text", () => {
  const message = `Join us: ${createInviteLink(invite)}\nSee you!`;
  expect(parsePastedInvite(message)).toEqual(invite);
});

test.each(["", "hello", "https://films.example/family"])(
  "pasted text %p has no invite",
  (text) => {
    expect(parsePastedInvite(text)).toBeNull();
  },
);

test("an invite survives the link", () => {
  expect(parseInviteLink(getHash(createInviteLink(invite)))).toEqual(invite);
});

test("the secret stays in the URL fragment", () => {
  const { pathname, search } = new URL(createInviteLink(invite));
  expect(pathname + search).toBe("/family");
});

test("a saved recovery link still works", () => {
  const encoded = encodeURIComponent(btoa(JSON.stringify(toRecoveryPayload(recovery))));
  expect(parseRecoveryLink(`#restore=${encoded}`)).toMatchObject(recovery);
});

test("recovery data survives the file", async () => {
  const text = await createRecoveryFile(recovery).text();
  expect(parseRecoveryFile(text)).toMatchObject(recovery);
});

describe("damaged data", () => {
  test.each(["", "#join=", "#join=%%%", "#join=e30="])("invite link %p", (hash) => {
    expect(parseInviteLink(hash)).toBeNull();
  });

  test.each(["", "{}", "not json"])("recovery file %p", (text) => {
    expect(() => parseRecoveryFile(text)).toThrow("not a valid Film Picks recovery file");
  });

  test("recovery phrase", () => {
    expect(() => parseRecoveryPhrase("one two three")).toThrow("not a valid recovery phrase");
  });
});

test("a typed phrase may have extra spaces and capitals", () => {
  const typed = `  ${mnemonic.toUpperCase().replaceAll(" ", "  ")} `;
  expect(parseRecoveryPhrase(typed).profileMnemonic).toBe(mnemonic);
});
