import { cn } from "cn";
import type { ComponentProps } from "react";

/** Looks 36px high, but reacts to touch on the full 44px. */
export const Chip = ({
  isSelected = false,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { readonly isSelected?: boolean }) => (
  <button
    type="button"
    className={cn("group/chip inline-flex min-h-11 shrink-0 items-center outline-none", className)}
    {...props}
  >
    <span
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors group-focus-visible/chip:ring-3 group-focus-visible/chip:ring-ring/60 group-active/chip:bg-accent [&_svg]:size-4 [&_svg]:shrink-0",
        isSelected
          ? "border-primary bg-primary text-primary-foreground group-active/chip:bg-primary/80"
          : "bg-secondary/60 group-hover/chip:bg-accent",
      )}
    >
      {children}
    </span>
  </button>
);
