import { toast } from "sonner";

export const showError = (error: unknown): void => {
  toast.error(error instanceof Error ? error.message : String(error));
};
