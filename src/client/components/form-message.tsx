import { CheckIcon, CircleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";

export const FieldError = ({
  id,
  children,
}: {
  readonly id: string;
  readonly children: ReactNode;
}) => (
  <p id={id} role="alert" className="flex items-center gap-1.5 text-sm text-destructive-text">
    <CircleAlertIcon className="size-4 shrink-0" aria-hidden />
    {children}
  </p>
);

/** Stays in the page while it is empty, so screen readers announce the new text. */
export const SavedMessage = ({ children }: { readonly children: ReactNode }) => (
  <p role="status" className="flex items-center gap-1.5 text-sm text-rating empty:hidden">
    {children && (
      <>
        <CheckIcon className="size-4 shrink-0" aria-hidden />
        {children}
      </>
    )}
  </p>
);
