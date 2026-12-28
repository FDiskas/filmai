import { PAIRING_PATH, type PairingCreated, RecoveryPayload } from "@shared/pairing";
import type { PairingStore } from "../pairing/pairing-store.ts";

const NO_STORE = { "cache-control": "no-store" };

const createErrorResponse = (status: number, message: string): Response =>
  new Response(message, { status, headers: NO_STORE });

export const isPairingPath = (pathname: string): boolean =>
  pathname === PAIRING_PATH || pathname.startsWith(`${PAIRING_PATH}/`);

/** `POST /api/pairing` stores recovery data, `GET /api/pairing/:code` hands it out one time. */
export const createPairingHandler = (pairings: PairingStore) => {
  const createPairing = async (request: Request): Promise<Response> => {
    const payload = RecoveryPayload.safeParse(await request.json().catch(() => null));
    if (!payload.success) return createErrorResponse(400, "Invalid recovery data");
    const code = pairings.add(payload.data);
    if (code === null) return createErrorResponse(503, "Too many open pairings");
    return Response.json({ code } satisfies PairingCreated, { headers: NO_STORE });
  };

  const takePairing = (code: string): Response => {
    const payload = pairings.take(code);
    return payload === null
      ? createErrorResponse(404, "Not found")
      : Response.json(payload, { headers: NO_STORE });
  };

  return async (request: Request): Promise<Response> => {
    const { pathname } = new URL(request.url);
    const isCollection = pathname === PAIRING_PATH;
    if (isCollection && request.method === "POST") return createPairing(request);
    if (!isCollection && request.method === "GET") {
      return takePairing(pathname.slice(PAIRING_PATH.length + 1));
    }
    return createErrorResponse(405, "Method not allowed");
  };
};
