import { toast } from "sonner";
import type { MarkChange } from "./mark.ts";
import { describeMarkChange } from "./mark-messages.ts";

/** One message at a time, so quick changes do not pile up. */
const TOAST_ID = "mark";

export const confirmMarkChange = (change: MarkChange, onUndo?: () => void): void => {
  toast.success(describeMarkChange(change), {
    id: TOAST_ID,
    action: onUndo && { label: "Undo", onClick: onUndo },
  });
};
