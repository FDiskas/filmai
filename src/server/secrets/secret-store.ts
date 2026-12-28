import { PAIRING_TTL_MS, type RecoveryPayload } from "@shared/pairing";
import type { Clock } from "../time.ts";

/** 32 characters without 0, 1, I and O, so each random byte maps to them evenly. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;
export const MAX_PAIRINGS = 1_000;

interface Pairing {
  readonly payload: RecoveryPayload;
  readonly expiresAt: number;
  readonly expiryTimer: NodeJS.Timeout;
}

export interface PairingStore {
  /** Returns the code of the new pairing, or null when the store is full. */
  readonly add: (payload: RecoveryPayload) => string | null;
  /** Returns the payload and deletes it, so each code works one time. */
  readonly take: (code: string) => RecoveryPayload | null;
}

const createCode = (): string =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(CODE_LENGTH)),
    (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length],
  ).join("");

/** Holds profile secrets, so it keeps them only in memory and never logs them. */
export const createPairingStore = (now: Clock): PairingStore => {
  const pairings = new Map<string, Pairing>();

  const createUnusedCode = (): string => {
    const code = createCode();
    return pairings.has(code) ? createUnusedCode() : code;
  };

  return {
    add: (payload) => {
      if (pairings.size >= MAX_PAIRINGS) return null;
      const code = createUnusedCode();
      const expiryTimer = setTimeout(() => pairings.delete(code), PAIRING_TTL_MS);
      expiryTimer.unref();
      pairings.set(code, { payload, expiresAt: now() + PAIRING_TTL_MS, expiryTimer });
      return code;
    },
    take: (code) => {
      const pairing = pairings.get(code);
      if (pairing === undefined) return null;
      clearTimeout(pairing.expiryTimer);
      pairings.delete(code);
      return now() < pairing.expiresAt ? pairing.payload : null;
    },
  };
};
