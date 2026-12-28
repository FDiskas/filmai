/** Chrome, Firefox, and Safari use different texts for a failed `import()`. */
const FAILED_IMPORT =
  /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed/i;

/** One line that names the problem. */
export const summarizeError = (error: unknown): string => {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  if (typeof error === "object" && error !== null) return JSON.stringify(error);
  return String(error);
};

/** The stack of Safari does not contain the message, so both are included. */
export const describeError = (error: unknown): string => {
  const summary = summarizeError(error);
  if (!(error instanceof Error) || error.stack === undefined) return summary;
  return error.stack.startsWith(summary) ? error.stack : `${summary}\n${error.stack}`;
};

export const isFailedImport = (error: unknown): boolean =>
  error instanceof Error && FAILED_IMPORT.test(error.message);
