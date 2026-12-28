import { toast } from "sonner";

export const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const showError = (error: unknown): void => {
  toast.error(getErrorMessage(error));
};
