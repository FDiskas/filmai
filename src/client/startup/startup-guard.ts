import { describeError, isFailedImport, summarizeError } from "./describe-error.ts";
import { collectDiagnostics } from "./diagnostics.ts";
import { createErrorCard } from "./error-card.ts";
import { claimReload } from "./reload.ts";

declare const __BUILD_ID__: string;

declare global {
  interface Window {
    readonly startupGuard: StartupGuard;
  }
}

/** The build writes this script into the page, so it also works when the app cannot load. */
export interface StartupGuard {
  /** Call it when the app shows its content. */
  readonly finishStartup: () => void;
  /** Adds an error to the technical details. */
  readonly recordError: (error: unknown) => void;
  /** Call it for an error that a React error boundary caught. */
  readonly reportCrash: (error: Error) => void;
  readonly createCrashCard: (error: Error) => HTMLElement;
}

type FailureText = Readonly<Record<"title" | "advice", string>>;

const STARTUP_TIMEOUT_MS = 12_000;
const MAX_RECORDED_ERRORS = 10;

const CRASH: FailureText = {
  title: "This page stopped working",
  advice: "Reload the page. If the problem comes back, clear the cache.",
};
const FILES_MISSING: FailureText = {
  title: "The app could not load",
  advice: "A file of the app did not arrive. Check your connection, then reload.",
};
const DATABASE_TIMEOUT: FailureText = {
  title: "The app did not start",
  advice: `Your data on this device did not open in ${STARTUP_TIMEOUT_MS / 1_000} seconds. Close the other tabs of this app, then reload.`,
};

let errors: readonly unknown[] = [];
let overlay: HTMLElement | null = null;
let isReloading = false;

const recordError = (error: unknown): void => {
  errors = [...errors, error].slice(-MAX_RECORDED_ERRORS);
};

const createCard = (text: FailureText, cause: string | null): HTMLElement =>
  createErrorCard({
    ...text,
    cause,
    readDetails: () => collectDiagnostics(__BUILD_ID__, errors.map(describeError)),
  });

const removeOverlay = (): void => {
  overlay?.remove();
  overlay = null;
};

const showOverlay = (text: FailureText): void => {
  removeOverlay();
  const lastError = errors.at(-1);
  overlay = document.createElement("div");
  overlay.className = "fixed inset-0 z-50 overflow-y-auto bg-background px-4";
  overlay.append(createCard(text, lastError === undefined ? null : summarizeError(lastError)));
  document.body.append(overlay);
};

const isAppMounted = (): boolean =>
  document.getElementById("root")?.hasChildNodes() ?? false;

/** A late start removes the card again, so a slow device is not stuck on it. */
const timeout = setTimeout(
  () => showOverlay(isAppMounted() ? DATABASE_TIMEOUT : FILES_MISSING),
  STARTUP_TIMEOUT_MS,
);

const finishStartup = (): void => {
  clearTimeout(timeout);
  removeOverlay();
};

const reloadOnce = (): void => {
  if (isReloading) return;
  isReloading = claimReload(__BUILD_ID__, () => sessionStorage);
  if (isReloading) location.reload();
};

/** After a deploy, an old page can ask for a file that does not exist anymore. */
const handleMissingFile = (error: unknown): void => {
  recordError(error);
  reloadOnce();
  if (!isReloading) showOverlay(FILES_MISSING);
};

const getAppFileUrl = (target: EventTarget | null): string | null => {
  if (target instanceof HTMLScriptElement) return target.src;
  if (target instanceof HTMLLinkElement && target.rel === "stylesheet") return target.href;
  return null;
};

const handleUncaughtError = (error: unknown): void => {
  recordError(error);
  // React removes the whole app after an error that no boundary caught. It does so after this event.
  setTimeout(() => {
    if (!isAppMounted()) showOverlay(CRASH);
  });
};

// Only the capture phase gets the errors of files.
window.addEventListener(
  "error",
  (event: Event) => {
    const fileUrl = getAppFileUrl(event.target);
    if (fileUrl !== null) handleMissingFile(new Error(`Could not load ${fileUrl}`));
    else if (event instanceof ErrorEvent) handleUncaughtError(event.error ?? event.message);
  },
  { capture: true },
);

window.addEventListener("unhandledrejection", ({ reason }) => {
  if (isFailedImport(reason)) handleMissingFile(reason);
  else recordError(reason);
});

const startupGuard: StartupGuard = {
  finishStartup,
  recordError,
  reportCrash: (error) => {
    finishStartup();
    recordError(error);
    if (isFailedImport(error)) reloadOnce();
  },
  createCrashCard: (error) => createCard(CRASH, summarizeError(error)),
};

Object.assign(window, { startupGuard });
