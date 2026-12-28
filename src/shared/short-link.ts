import { z } from "zod";

export const PAIRING_PATH = "/api/pairing";
export const PAIRING_TTL_MS = 2 * 60 * 1000;

/** A phrase of 24 words with 8 letters each has 215 characters. */
const MAX_MNEMONIC_LENGTH = 300;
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

export const PairingCreated = z.object({ code: z.string() });
export type PairingCreated = z.infer<typeof PairingCreated>;
