import { watch } from "node:fs";
import { buildClient, cleanOutput } from "./build-client.ts";

const REBUILD_DELAY_MS = 100;
const WATCHED_DIRS = ["src/client", "src/shared"];
const COMPOSE = ["docker", "compose", "-f", "docker-compose.dev.yml"];

const startRelay = async (): Promise<boolean> => {
  const relay = Bun.spawn([...COMPOSE, "up", "--detach", "--wait"], {
    stdout: "inherit",
    stderr: "inherit",
  });
  return (await relay.exited) === 0;
};

const stopRelay = (): void => {
  Bun.spawnSync([...COMPOSE, "stop", "--timeout", "2"]);
};

const rebuild = async (): Promise<void> => {
  try {
    const startedAt = performance.now();
    await buildClient("development");
    console.log(
      `[dev] client built in ${Math.round(performance.now() - startedAt)} ms`,
    );
  } catch (error) {
    console.error("[dev] client build failed", error);
  }
};

const watchClient = (): void => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastBuild = Promise.resolve();
  const scheduleRebuild = (): void => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      lastBuild = lastBuild.then(rebuild);
    }, REBUILD_DELAY_MS);
  };
  for (const dir of WATCHED_DIRS) {
    watch(dir, { recursive: true }, scheduleRebuild);
  }
};

await cleanOutput();
const [isRelayRunning] = await Promise.all([startRelay(), rebuild()]);
if (!isRelayRunning) {
  console.warn(
    "[dev] The Evolu relay did not start. Start Docker Desktop to test sync. The app works without it on one device.",
  );
}
watchClient();

const server = Bun.spawn(["bun", "--watch", "src/server/index.ts"], {
  stdout: "inherit",
  stderr: "inherit",
  env: { ...process.env, NODE_ENV: "development" },
});

let isStopping = false;
const stop = async (): Promise<void> => {
  if (isStopping) return;
  isStopping = true;
  server.kill();
  await server.exited;
  if (isRelayRunning) stopRelay();
  process.exit(0);
};

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
await server.exited;
await stop();
