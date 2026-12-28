import { version } from "../../../package.json";

const readOrUnknown = async (read: () => Promise<string>): Promise<string> => {
  try {
    return await read();
  } catch {
    return "unknown";
  }
};

/** The names contain the build, so they show if an old service worker is still active. */
const readCacheNames = async (): Promise<string> => (await caches.keys()).join(", ") || "none";

/** Evolu waits for a lock while another tab holds the database. */
const readLocks = async (): Promise<string> => {
  const { held = [], pending = [] } = await navigator.locks.query();
  return `${held.length} held, ${pending.length} waiting`;
};

/** People share this text, so it has no query string, which can contain an invite code. */
export const collectDiagnostics = async (
  buildId: string,
  errors: readonly string[],
): Promise<string> => {
  const [cacheNames, locks] = await Promise.all([
    readOrUnknown(readCacheNames),
    readOrUnknown(readLocks),
  ]);
  return [
    `Version: ${version}, build ${buildId}`,
    `Time: ${new Date().toISOString()}`,
    `Page: ${location.pathname}`,
    `Online: ${navigator.onLine}`,
    `Service worker: ${navigator.serviceWorker?.controller?.state ?? "none"}`,
    `Caches: ${cacheNames}`,
    `Shared worker support: ${"SharedWorker" in window}`,
    `Database locks: ${locks}`,
    `Browser: ${navigator.userAgent}`,
    "",
    ...(errors.length === 0 ? ["No error was reported."] : errors),
  ].join("\n");
};
