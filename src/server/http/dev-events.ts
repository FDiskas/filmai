const DEFAULT_CHECK_INTERVAL_MS = 300;
const RECONNECT_DELAY_MS = 500;

export interface DevEventsOptions {
  /** Aborts when the browser disconnects. */
  readonly signal: AbortSignal;
  readonly checkIntervalMs?: number;
}

const readBuildId = async (path: string): Promise<string | null> => {
  try {
    return await Bun.file(path).text();
  } catch {
    return null;
  }
};

/**
 * Sends `reload` when a new client build is ready. It compares the file content,
 * because file watchers fail when the build deletes the directory.
 */
export const createDevEventsResponse = (
  buildIdPath: string,
  { signal, checkIntervalMs = DEFAULT_CHECK_INTERVAL_MS }: DevEventsOptions,
): Response => {
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = (): void => clearInterval(timer);

  const events = new ReadableStream<string>({
    start: async (controller) => {
      controller.enqueue(`retry: ${RECONNECT_DELAY_MS}\n\n`);
      let currentId = await readBuildId(buildIdPath);
      if (signal.aborted) return;
      signal.addEventListener("abort", stop, { once: true });
      timer = setInterval(async () => {
        const newId = await readBuildId(buildIdPath);
        if (newId === null || newId === currentId || signal.aborted) return;
        currentId = newId;
        controller.enqueue("data: reload\n\n");
      }, checkIntervalMs);
    },
    cancel: stop,
  });

  return new Response(events.pipeThrough(new TextEncoderStream()), {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-store",
    },
  });
};
