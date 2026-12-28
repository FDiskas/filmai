import { join } from "node:path";
import {
  INVITE_PATH,
  InvitePayload,
  PAIRING_PATH,
  RecoveryPayload,
} from "@shared/short-link";
import { RPCHandler } from "@orpc/server/fetch";
import type { Logger } from "../logger.ts";
import type { Fetch } from "../sources/http-client.ts";
import { IMAGE_PROXY_PREFIX } from "../sources/tmdb-images.ts";
import { createErrorInterceptor } from "../rpc/errors.ts";
import type { Router } from "../rpc/router.ts";
import type { SecretStore } from "../secrets/secret-store.ts";
import { compressJson } from "./compression.ts";
import { createDevEventsResponse } from "./dev-events.ts";
import { createImageProxy } from "./image-proxy.ts";
import { createSecretHandler } from "./secret-handler.ts";
import { createStaticFileHandler } from "./static-files.ts";

const RPC_PREFIX = "/rpc";
const HEALTH_PATH = "/health";
const DEV_EVENTS_PATH = "/__dev/events";
const BUILD_ID_FILE = ".build-id";

export interface RequestHandlerOptions {
  readonly router: Router;
  readonly pairings: SecretStore<RecoveryPayload>;
  readonly invites: SecretStore<InvitePayload>;
  readonly logger: Logger;
  readonly clientDirectory: string;
  readonly evoluRelayUrl: string;
  readonly fetch: Fetch;
  readonly hasDevEvents: boolean;
}

export type RequestHandler = (
  request: Request,
  server: Bun.Server<undefined>,
) => Promise<Response>;

export const createRequestHandler = ({
  router,
  pairings,
  invites,
  logger,
  clientDirectory,
  evoluRelayUrl,
  fetch,
  hasDevEvents,
}: RequestHandlerOptions): RequestHandler => {
  const rpc = new RPCHandler(router, {
    clientInterceptors: [createErrorInterceptor(logger)],
  });
  const serveStaticFile = createStaticFileHandler({
    rootDirectory: clientDirectory,
    evoluRelayUrl,
  });

  const serveImage = createImageProxy(fetch);
  const secretHandlers = [
    createSecretHandler(PAIRING_PATH, RecoveryPayload, pairings),
    createSecretHandler(INVITE_PATH, InvitePayload, invites),
  ];

  const handleRpc = async (request: Request): Promise<Response> => {
    const result = await rpc.handle(request, { prefix: RPC_PREFIX, context: {} });
    return result.matched
      ? compressJson(request, result.response)
      : new Response("Not found", { status: 404 });
  };

  return async (request, server) => {
    const { pathname } = new URL(request.url);
    if (pathname === HEALTH_PATH) return Response.json({ status: "ok" });
    if (pathname.startsWith(`${RPC_PREFIX}/`)) {
      server.timeout(request, 0);
      return handleRpc(request);
    }
    const secretHandler = secretHandlers.find(({ matches }) => matches(pathname));
    if (secretHandler) return secretHandler.handle(request);
    if (pathname.startsWith(`${IMAGE_PROXY_PREFIX}/`)) return serveImage(request);
    if (hasDevEvents && pathname === DEV_EVENTS_PATH) {
      server.timeout(request, 0);
      return createDevEventsResponse(join(clientDirectory, BUILD_ID_FILE), {
        signal: request.signal,
      });
    }
    return serveStaticFile(request);
  };
};
