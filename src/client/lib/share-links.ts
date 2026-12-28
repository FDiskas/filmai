import { Mnemonic } from "@evolu/common";
import { RecoveryPayload } from "@shared/pairing";
import { z } from "zod";
import { FamilyInviteId } from "@/evolu/schema";
import { APP_NAME } from "./app-name.ts";

const mnemonicSchema = z.string().transform((value, context) => {
  const mnemonic = Mnemonic.fromUnknown(
    value.trim().toLowerCase().split(/\s+/).join(" "),
  );
  if (mnemonic.ok) return mnemonic.value;
  context.addIssue("This is not a valid recovery phrase.");
  return z.NEVER;
});

const Invite = z.object({
  mnemonic: mnemonicSchema,
  inviteId: z.string().transform((value, context) => {
    const id = FamilyInviteId.fromUnknown(value);
    if (id.ok) return id.value;
    context.addIssue("The invite is damaged.");
    return z.NEVER;
  }),
});
export type Invite = z.infer<typeof Invite>;

const RecoveryData = RecoveryPayload.extend({
  profileMnemonic: mnemonicSchema,
  familyMnemonic: mnemonicSchema.nullable(),
});
export type RecoveryData = Pick<
  z.infer<typeof RecoveryData>,
  "profileMnemonic" | "familyMnemonic"
>;

// The secret goes into the URL fragment, because browsers never send fragments to a server.
const createLink = (path: string, key: string, payload: object): string =>
  `${location.origin}${path}#${key}=${encodeURIComponent(btoa(JSON.stringify(payload)))}`;

const parseLink = <T>(
  hash: string,
  key: string,
  schema: z.ZodType<T>,
): T | null => {
  const encoded = new URLSearchParams(hash.replace(/^#/, "")).get(key);
  if (encoded === null) return null;
  try {
    const result = schema.safeParse(JSON.parse(atob(encoded)));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
};

/** Removes a used secret from the address bar and from the browser history entry. */
export const clearLinkSecret = (): void =>
  history.replaceState(history.state, "", location.pathname + location.search);

export const createInviteLink = (invite: Invite): string =>
  createLink("/family", "join", invite);

export const parseInviteLink = (hash: string): Invite | null =>
  parseLink(hash, "join", Invite);

/** Reads an invite that a user pasted, with or without the text around the link. */
export const parsePastedInvite = (text: string): Invite | null =>
  parseInviteLink(/#join=[^\s"'<>]+/.exec(text)?.[0] ?? "");

/** The app no longer creates these links, but people can still have a saved QR code. */
export const parseRecoveryLink = (hash: string): RecoveryData | null =>
  parseLink(hash, "restore", RecoveryData);

export const toRecoveryPayload = (data: RecoveryData): RecoveryPayload => ({
  type: "filmai-recovery",
  version: 1,
  ...data,
});

export const createRecoveryFile = (data: RecoveryData): Blob =>
  new Blob([JSON.stringify(toRecoveryPayload(data), null, 2)], {
    type: "application/json",
  });

export const parseRecoveryFile = (text: string): RecoveryData => {
  try {
    return RecoveryData.parse(JSON.parse(text));
  } catch {
    throw new Error(`This is not a valid ${APP_NAME} recovery file.`);
  }
};

export const parseRecoveryPhrase = (phrase: string): RecoveryData => {
  const mnemonic = mnemonicSchema.safeParse(phrase);
  if (!mnemonic.success) {
    throw new Error("This is not a valid recovery phrase.");
  }
  return { profileMnemonic: mnemonic.data, familyMnemonic: null };
};
