import { toast } from "sonner";
import type { MarkChange, MarkState } from "./mark.ts";
import { describeMarkChange } from "./mark-messages.ts";

/** One message at a time, so quick changes do not pile up. */
const TOAST_ID = "mark";

export const confirmMarkChange = (
  change: MarkChange,
  { onUndo, previous }: { readonly onUndo: () => void; readonly previous?: MarkState },
): void => {
  toast.success(describeMarkChange(change, previous), {
    id: TOAST_ID,
    action: { label: "Undo", onClick: onUndo },
  });
};
