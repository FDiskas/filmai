import { PAIRING_PATH, PAIRING_TTL_MS } from "@shared/short-link";
import { parseRecoveryFile, type RecoveryData, toRecoveryPayload } from "./share-links.ts";
import { loadSecret, storeSecret, takeUrlCode } from "./short-link.ts";

const PAIRING_PARAMETER = "pair";

export interface Pairing {
  readonly link: string;
  readonly expiresAt: number;
}

export const createPairing = async (data: RecoveryData): Promise<Pairing> => {
  // Measured before the request, so the link never looks valid for longer than it is.
  const expiresAt = Date.now() + PAIRING_TTL_MS;
  const code = await storeSecret(PAIRING_PATH, toRecoveryPayload(data));
  return { link: `${location.origin}/settings?${PAIRING_PARAMETER}=${code}`, expiresAt };
};

export const takePairingCode = (): string | null => takeUrlCode(PAIRING_PARAMETER);

/** The server deletes the data with this request, so a code cannot be loaded again. */
export const loadPairing = async (code: string): Promise<RecoveryData> => {
  const text = await loadSecret(PAIRING_PATH, code);
  if (text === null) {
    throw new Error(
      "This QR code has expired or was already used. Create a new one on the other device.",
    );
  }
  return parseRecoveryFile(text);
};
