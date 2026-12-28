import { z } from "zod";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

export const PAIRING_PATH = "/api/pairing";
export const PAIRING_TTL_MS = 2 * MINUTE_MS;
export const INVITE_PATH = "/api/invites";
export const INVITE_TTL_MS = 24 * HOUR_MS;

/** A phrase of 24 words with 8 letters each has 215 characters. */
const MAX_MNEMONIC_LENGTH = 300;
const MAX_ID_LENGTH = 64;
const MnemonicText = z.string().min(1).max(MAX_MNEMONIC_LENGTH);

/** Recovery files and pairings have the same content. The client also checks the phrases. */
export const RecoveryPayload = z.object({
  /** Existing files and links contain this value, so it does not follow the app name. */
  type: z.literal("filmai-recovery"),
  version: z.literal(1),
  profileMnemonic: MnemonicText,
  familyMnemonic: MnemonicText.nullable(),
});
export type RecoveryPayload = z.infer<typeof RecoveryPayload>;

export const InvitePayload = z.object({
  mnemonic: MnemonicText,
  inviteId: z.string().min(1).max(MAX_ID_LENGTH),
});
export type InvitePayload = z.infer<typeof InvitePayload>;

export const CodeCreated = z.object({ code: z.string() });
export type CodeCreated = z.infer<typeof CodeCreated>;
