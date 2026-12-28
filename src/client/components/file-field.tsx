import { UploadIcon } from "lucide-react";
import type { ComponentProps } from "react";

/** Looks like the other fields. The real file input stays usable for keyboards and readers. */
export const FileField = (
  props: Omit<ComponentProps<"input">, "type" | "className">,
) => (
  <div className="relative flex h-11 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 text-sm text-muted-foreground shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 hover:bg-accent">
    <UploadIcon className="size-4 shrink-0" aria-hidden />
    Choose a recovery file
    <input
      type="file"
      // Also covers the border, so the target has the full height of the field.
      className="absolute -inset-px size-[calc(100%+2px)] cursor-pointer opacity-0"
      {...props}
    />
  </div>
);
