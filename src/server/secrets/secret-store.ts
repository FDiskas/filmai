import {
  INVITE_TTL_MS,
  type InvitePayload,
  PAIRING_TTL_MS,
  type RecoveryPayload,
} from "@shared/short-link";
import type { Clock } from "../time.ts";

/** 32 characters without 0, 1, I and O, so each random byte maps to them evenly. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const MAX_PAIRINGS = 1_000;
const MAX_INVITES = 10_000;

interface Entry<Secret> {
  readonly secret: Secret;
  readonly expiresAt: number;
  readonly expiryTimer: NodeJS.Timeout;
}

interface SecretStoreOptions {
  readonly codeLength: number;
  readonly ttlMs: number;
  readonly maxEntries: number;
  /** The first read also deletes the secret. */
  readonly isOneTime: boolean;
  readonly now: Clock;
}

export interface SecretStore<Secret> {
  /** Returns the code of the new secret, or null when the store is full. */
  readonly add: (secret: Secret) => string | null;
  readonly read: (code: string) => Secret | null;
  readonly remove: (code: string) => void;
}

const createCode = (length: number): string =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(length)),
    (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length],
  ).join("");

/** Holds profile and family secrets, so it keeps them only in memory and never logs them. */
const createSecretStore = <Secret>({
  codeLength,
  ttlMs,
  maxEntries,
  isOneTime,
  now,
}: SecretStoreOptions): SecretStore<Secret> => {
  const entries = new Map<string, Entry<Secret>>();

  const createUnusedCode = (): string => {
    const code = createCode(codeLength);
    return entries.has(code) ? createUnusedCode() : code;
  };

  const remove = (code: string): void => {
    clearTimeout(entries.get(code)?.expiryTimer);
    entries.delete(code);
  };

  return {
    add: (secret) => {
      if (entries.size >= maxEntries) return null;
      const code = createUnusedCode();
      const expiryTimer = setTimeout(() => entries.delete(code), ttlMs);
      expiryTimer.unref();
      entries.set(code, { secret, expiresAt: now() + ttlMs, expiryTimer });
      return code;
    },
    read: (code) => {
      const entry = entries.get(code);
      if (entry === undefined) return null;
      const isExpired = now() >= entry.expiresAt;
      if (isExpired || isOneTime) remove(code);
      return isExpired ? null : entry.secret;
    },
    remove,
  };
};

export const createPairingStore = (now: Clock): SecretStore<RecoveryPayload> =>
  createSecretStore({
    codeLength: 6,
    ttlMs: PAIRING_TTL_MS,
    maxEntries: MAX_PAIRINGS,
    isOneTime: true,
    now,
  });

/** An invite lives long, so its code is too long to guess. The client deletes a used invite. */
export const createInviteStore = (now: Clock): SecretStore<InvitePayload> =>
  createSecretStore({
    codeLength: 12,
    ttlMs: INVITE_TTL_MS,
    maxEntries: MAX_INVITES,
    isOneTime: false,
    now,
  });
