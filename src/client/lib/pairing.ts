import { PAIRING_PATH, PAIRING_TTL_MS, PairingCreated } from "@shared/pairing";
import { parseRecoveryFile, type RecoveryData, toRecoveryPayload } from "./share-links.ts";

const PAIRING_PARAMETER = "pair";
const NOT_FOUND = 404;

export interface Pairing {
  readonly link: string;
  readonly expiresAt: number;
}

/** Leaves the recovery data on the server for a short time and returns a link to it. */
export const createPairing = async (data: RecoveryData): Promise<Pairing> => {
  // Measured before the request, so the link never looks valid for longer than it is.
  const expiresAt = Date.now() + PAIRING_TTL_MS;
  const response = await fetch(PAIRING_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(toRecoveryPayload(data)),
  });
  if (!response.ok) throw new Error(`The server answered with ${response.status}.`);
  const { code } = PairingCreated.parse(await response.json());
  return { link: `${location.origin}/settings?${PAIRING_PARAMETER}=${code}`, expiresAt };
};

/** Reads the pairing code of the page URL and removes it from the address bar and the history. */
export const takePairingCode = (): string | null => {
  const url = new URL(location.href);
  const code = url.searchParams.get(PAIRING_PARAMETER);
  if (code === null) return null;
  url.searchParams.delete(PAIRING_PARAMETER);
  history.replaceState(history.state, "", url);
  return code;
};

/** The server deletes the data with this request, so a code cannot be loaded again. */
export const loadPairing = async (code: string): Promise<RecoveryData> => {
  const response = await fetch(`${PAIRING_PATH}/${encodeURIComponent(code)}`);
  if (response.status === NOT_FOUND) {
    throw new Error(
      "This QR code has expired or was already used. Create a new one on the other device.",
    );
  }
  if (!response.ok) throw new Error("The profile could not be loaded. Scan the QR code again.");
  return parseRecoveryFile(await response.text());
};
