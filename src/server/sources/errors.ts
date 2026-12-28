const SECRET_PARAMETER = /\b(api_?key=)[^&\s"'#]*/gi;

/** Removes the values of `api_key=` and `apiKey=` URL parameters. */
export const redactApiKeys = (text: string): string =>
  text.replace(SECRET_PARAMETER, "$1[redacted]");

export const redactSecrets = (
  text: string,
  secrets: readonly string[],
): string =>
  secrets.reduce(
    (result, secret) => result.replaceAll(secret, "[redacted]"),
    redactApiKeys(text),
  );

export const getErrorMessage = (error: unknown): string =>
  redactApiKeys(error instanceof Error ? error.message : String(error));

/** A failure of an external source. The message is the raw message of the source. */
export class SourceError extends Error {
  override readonly name = "SourceError";
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.status = status;
  }
}

export const missingKeyError = (variableName: string): SourceError =>
  new SourceError(`${variableName} is not set on the server`);

export const isNotFound = (error: unknown): boolean =>
  error instanceof SourceError && error.status === 404;
