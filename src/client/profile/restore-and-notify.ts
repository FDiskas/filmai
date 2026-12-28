import { toast } from "sonner";
import type { RecoveryData } from "@/lib/share-links";
import { showError } from "@/lib/show-error";
import { restoreProfile } from "./restore.ts";

export const restoreAndNotify = async (
  readData: () => RecoveryData | Promise<RecoveryData>,
): Promise<void> => {
  try {
    await restoreProfile(await readData());
    toast.success("The profile is open on this device.");
  } catch (error) {
    showError(error);
  }
};
