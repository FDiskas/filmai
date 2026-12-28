import { describe, expect, test } from "bun:test";
import { createIdFromString, testAppOwner } from "@evolu/common";
import { FamilyInviteId } from "@/evolu/schema";
import {
  createRecoveryFile,
  parseInviteLink,
  parsePastedInvite,
  parseRecoveryFile,
  parseRecoveryLink,
  parseRecoveryPhrase,
  toRecoveryPayload,
} from "./share-links.ts";

const { mnemonic } = testAppOwner;
const recovery = { profileMnemonic: mnemonic, familyMnemonic: mnemonic };
const toHash = (key: string, payload: object): string =>
  `#${key}=${encodeURIComponent(btoa(JSON.stringify(payload)))}`;

const invite = {
  mnemonic,
  inviteId: FamilyInviteId.orThrow(createIdFromString("invite")),
};

test("a saved invite link can be pasted together with other text", () => {
  const message = `Join us: https://films.example/family${toHash("join", invite)}\nSee you!`;
  expect(parsePastedInvite(message)).toEqual(invite);
});

test.each(["", "hello", "https://films.example/family"])(
  "pasted text %p has no invite",
  (text) => {
    expect(parsePastedInvite(text)).toBeNull();
  },
);

test("a saved invite link still works", () => {
  expect(parseInviteLink(toHash("join", invite))).toEqual(invite);
});

test("a saved recovery link still works", () => {
  const hash = toHash("restore", toRecoveryPayload(recovery));
  expect(parseRecoveryLink(hash)).toMatchObject(recovery);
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
