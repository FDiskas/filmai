import { join } from "node:path";
import { createApp } from "./app.ts";
import { getMissingApiKeys, parseConfig } from "./config.ts";
import { openDatabase } from "./db/database.ts";
import { createRequestHandler } from "./http/request-handler.ts";
import { consoleLogger as logger } from "./logger.ts";
import { createInviteStore, createPairingStore } from "./secrets/secret-store.ts";
import type { Transport } from "./sources/http-client.ts";
import { SECOND_MS } from "./time.ts";

const CLIENT_DIRECTORY = join(import.meta.dir, "../../dist/client");
const MAX_REQUEST_BYTES = 1024 * 1024;
/** Docker kills a container 10 seconds after SIGTERM. */
const SHUTDOWN_TIMEOUT_MS = 5 * SECOND_MS;

const config = parseConfig(process.env);
const database = openDatabase(config.dataDir);
const transport: Transport = {
  fetch: (url, init) => fetch(url, init),
  sleep: Bun.sleep,
};
const { router, scheduler } = createApp({
  config,
  database,
  transport,
  logger,
  now: Date.now,
});

const server = Bun.serve({
  port: config.port,
  maxRequestBodySize: MAX_REQUEST_BYTES,
  fetch: createRequestHandler({
    router,
    pairings: createPairingStore(Date.now),
    invites: createInviteStore(Date.now),
    logger,
    clientDirectory: CLIENT_DIRECTORY,
    evoluRelayUrl: config.evoluRelayUrl,
    fetch: transport.fetch,
    hasDevEvents: !config.isProduction,
  }),
  error: (error) => {
    logger.error("Request failed", error);
    return new Response("Internal server error", { status: 500 });
  },
});

const shutDown = async (): Promise<void> => {
  logger.info("Server is stopping");
  await Promise.race([
    Promise.all([server.stop(true), scheduler.stop()]),
    Bun.sleep(SHUTDOWN_TIMEOUT_MS),
  ]);
  database.close();
  process.exit(0);
};

process.once("SIGINT", shutDown);
process.once("SIGTERM", shutDown);

logger.info(`Server is running on ${server.url}`);
for (const variableName of getMissingApiKeys(config)) {
  logger.info(`${variableName} is not set`);
}
scheduler.start();
