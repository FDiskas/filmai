import { useEffect, useState } from "react";
import { LoaderCircleIcon, TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { loadPairing, takePairingCode } from "@/lib/pairing";
import { clearLinkSecret, parseRecoveryLink } from "@/lib/share-links";
import { showError } from "@/lib/show-error";
import { restoreAndNotify } from "./restore-and-notify.ts";

/** Asks before it opens the profile of a scanned QR code or an old recovery link. */
export const LinkedProfileDialog = () => {
  const [linked, setLinked] = useState(() => parseRecoveryLink(location.hash));
  const [isRestoring, setIsRestoring] = useState(false);

  // Has no cleanup: Strict Mode runs it twice, and only the first run gets the one-time code.
  useEffect(() => {
    const code = takePairingCode();
    if (code !== null) void loadPairing(code).then(setLinked, showError);
  }, []);

  const discard = (): void => {
    clearLinkSecret();
    setLinked(null);
  };

  const openProfile = async (): Promise<void> => {
    if (linked === null) return;
    // Before the restore: a new profile mounts this page again, which reads the link again.
    clearLinkSecret();
    setIsRestoring(true);
    await restoreAndNotify(() => linked);
    setIsRestoring(false);
    setLinked(null);
  };

  return (
    <Dialog
      open={linked !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen && !isRestoring) discard();
      }}
    >
      <DialogContent showCloseButton={!isRestoring}>
        <DialogHeader>
          <DialogTitle>Open this profile?</DialogTitle>
          <DialogDescription>
            This link contains a profile. Do you want to open it on this device?
          </DialogDescription>
        </DialogHeader>
        <p className="flex gap-3 rounded-md border border-rating/50 p-3 text-sm">
          <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-rating" aria-hidden />
          <span>
            It replaces the profile that is open now. You can switch back under “Profiles on
            this device”.
          </span>
        </p>
        <DialogFooter>
          <Button variant="secondary" disabled={isRestoring} onClick={discard}>
            Cancel
          </Button>
          <Button disabled={isRestoring} onClick={() => void openProfile()}>
            {isRestoring && <LoaderCircleIcon className="animate-spin" aria-hidden />}
            {isRestoring ? "Opening profile…" : "Open profile"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
