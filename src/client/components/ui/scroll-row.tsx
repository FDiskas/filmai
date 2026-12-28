import { cn } from "cn";
import type { ComponentProps } from "react";

/** One line of chips that scrolls to the edge of the screen instead of breaking into more lines. */
export const ScrollRow = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "no-scrollbar relative -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6",
      className,
    )}
    {...props}
  />
);
