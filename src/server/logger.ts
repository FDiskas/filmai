import { getErrorMessage } from "./sources/errors.ts";

export interface Logger {
  readonly info: (message: string) => void;
  readonly error: (context: string, error: unknown) => void;
}

export const consoleLogger: Logger = {
  info: (message) => console.info(message),
  error: (context, error) =>
    console.error(`${context}: ${getErrorMessage(error)}`),
};

export const silentLogger: Logger = {
  info: () => undefined,
  error: () => undefined,
};
