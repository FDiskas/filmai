import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button.tsx";

export const CopyButton = ({
  text,
  label,
}: {
  readonly text: string;
  readonly label: string;
}) => {
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied.");
    } catch {
      toast.error("The browser did not allow copying. Select the text and copy it.");
    }
  };
  return (
    <Button variant="secondary" onClick={() => void copy()}>
      <CopyIcon aria-hidden />
      {label}
    </Button>
  );
};
