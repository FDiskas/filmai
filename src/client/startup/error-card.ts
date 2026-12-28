import { clearCacheAndReload } from "./reload.ts";

export interface Failure {
  readonly title: string;
  readonly advice: string;
  /** The error in one line, or null when nothing was reported. */
  readonly cause: string | null;
  readonly readDetails: () => Promise<string>;
}

const BUTTON = "inline-flex h-11 items-center justify-center rounded-md px-4 text-sm font-medium";
const PRIMARY_BUTTON = `${BUTTON} bg-primary text-primary-foreground hover:bg-primary/90`;
const SECONDARY_BUTTON = `${BUTTON} bg-secondary text-secondary-foreground hover:bg-secondary/80`;

const createElement = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  ...children: readonly (Node | string)[]
): HTMLElementTagNameMap[Tag] => {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
};

const createButton = (
  label: string,
  className: string,
  onClick: (button: HTMLButtonElement) => void,
): HTMLButtonElement => {
  const button = createElement("button", className, label);
  button.type = "button";
  button.addEventListener("click", () => onClick(button));
  return button;
};

const createDetails = (readDetails: Failure["readDetails"]): HTMLDetailsElement => {
  const text = createElement(
    "pre",
    "max-h-80 overflow-auto rounded-md bg-background p-3 text-xs wrap-anywhere whitespace-pre-wrap select-text",
  );
  const copy = async (button: HTMLButtonElement): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text.textContent);
      button.textContent = "Copied";
    } catch {
      getSelection()?.selectAllChildren(text);
      button.textContent = "Selected. Copy the text.";
    }
  };
  const details = createElement(
    "details",
    "text-sm",
    createElement("summary", "min-h-11 cursor-pointer py-3 font-medium", "Technical details"),
    text,
    createButton("Copy details", `${SECONDARY_BUTTON} mt-3`, (button) => void copy(button)),
  );
  details.addEventListener("toggle", async () => {
    if (details.open) text.textContent = await readDetails();
  });
  return details;
};

/** Uses no React, so it also works when the app itself could not load or start. */
export const createErrorCard = ({ title, advice, cause, readDetails }: Failure): HTMLElement => {
  const card = createElement(
    "section",
    "mx-auto my-8 w-full max-w-md space-y-4 rounded-lg border bg-card p-4",
    createElement("h2", "text-xl font-semibold", title),
    createElement("p", "text-muted-foreground", advice),
    ...(cause === null
      ? []
      : [createElement("p", "text-sm wrap-anywhere text-destructive-text", cause)]),
    createElement(
      "div",
      "flex flex-wrap gap-2",
      createButton("Reload", PRIMARY_BUTTON, () => location.reload()),
      createButton("Clear cache & reload", SECONDARY_BUTTON, (button) => {
        button.disabled = true;
        void clearCacheAndReload();
      }),
    ),
    createElement(
      "p",
      "text-xs text-muted-foreground",
      "Clearing the cache keeps your profile, your marks, and your recovery phrase.",
    ),
    createDetails(readDetails),
  );
  card.role = "alert";
  return card;
};
