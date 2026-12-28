import { join } from "node:path";
import { RPCHandler } from "@orpc/server/fetch";
import type { Logger } from "../logger.ts";
import { createErrorInterceptor } from "../rpc/errors.ts";
import type { Router } from "../rpc/router.ts";
import { compressJson } from "./compression.ts";
import { createDevEventsResponse } from "./dev-events.ts";
import { createStaticFileHandler } from "./static-files.ts";

const RPC_PREFIX = "/rpc";
const HEALTH_PATH = "/health";
const DEV_EVENTS_PATH = "/__dev/events";
const BUILD_ID_FILE = ".build-id";

export interface RequestHandlerOptions {
  readonly router: Router;
  readonly logger: Logger;
  readonly clientDirectory: string;
  readonly evoluRelayUrl: string;
  readonly hasDevEvents: boolean;
}

export type RequestHandler = (
  request: Request,
  server: Bun.Server<undefined>,
) => Promise<Response>;

export const createRequestHandler = ({
  router,
  logger,
  clientDirectory,
  evoluRelayUrl,
  hasDevEvents,
}: RequestHandlerOptions): RequestHandler => {
  const rpc = new RPCHandler(router, {
    clientInterceptors: [createErrorInterceptor(logger)],
  });
  const serveStaticFile = createStaticFileHandler({
    rootDirectory: clientDirectory,
    evoluRelayUrl,
  });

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
    if (hasDevEvents && pathname === DEV_EVENTS_PATH) {
      server.timeout(request, 0);
      return createDevEventsResponse(join(clientDirectory, BUILD_ID_FILE), {
        signal: request.signal,
      });
    }
    return serveStaticFile(request);
  };
};
