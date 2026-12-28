import { INVITE_PATH } from "@shared/short-link";
import { type Invite, parseInvite, parsePastedInvite } from "./share-links.ts";
import { deleteSecret, loadSecret, storeSecret, takeUrlCode } from "./short-link.ts";

const INVITE_PARAMETER = "invite";
const INVALID_LINK_MESSAGE = "This is not a valid invite link. Copy the whole link again.";

/** The code is null for the old links that contain the invite itself. */
export type LinkedInvite = Invite & { readonly code: string | null };

export const createInviteLink = async (invite: Invite): Promise<string> => {
  const code = await storeSecret(INVITE_PATH, invite);
  return `${location.origin}/family?${INVITE_PARAMETER}=${code}`;
};

export const hasInviteCode = (): boolean =>
  new URLSearchParams(location.search).has(INVITE_PARAMETER);

export const takeInviteCode = (): string | null => takeUrlCode(INVITE_PARAMETER);

/** The server keeps the invite, so a person who is not ready can open the link again. */
export const loadInvite = async (code: string): Promise<LinkedInvite> => {
  const text = await loadSecret(INVITE_PATH, code);
  if (text === null) {
    throw new Error("This invite has expired or was already used. Ask for a new one.");
  }
  const invite = parseInvite(text);
  if (invite === null) throw new Error("The invite is damaged. Ask for a new one.");
  return { ...invite, code };
};

/** Reads an invite that a user pasted, with or without the text around the link. */
export const loadPastedInvite = async (text: string): Promise<LinkedInvite> => {
  const code = /[?&]invite=([A-Z0-9]+)/.exec(text)?.[1];
  if (code !== undefined) return loadInvite(code);
  const invite = parsePastedInvite(text);
  if (invite === null) throw new Error(INVALID_LINK_MESSAGE);
  return { ...invite, code: null };
};

/** Takes the family key off the server. If it fails, the key expires there. */
export const deleteUsedInvite = ({ code }: LinkedInvite): void => {
  if (code !== null) void deleteSecret(INVITE_PATH, code).catch(() => undefined);
};
