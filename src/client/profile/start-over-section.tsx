import type { OwnerId } from "@evolu/common";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { Panel } from "@/components/page-states";
import { useEvolu } from "@/evolu/app";
import { useFamily } from "@/family/family-context";
import { showError } from "@/lib/show-error";
import { startOver } from "./start-over.ts";

const startOverAndNotify = async (oldProfileId: OwnerId): Promise<void> => {
  try {
    await startOver(oldProfileId);
    toast.success("Your new profile is ready.");
  } catch (error) {
    showError(error);
  }
};

export const StartOverSection = () => {
  const { appOwner } = useEvolu();
  const isInFamily = useFamily().type !== "none";
  return (
    <Panel title="Start over" className="border-destructive">
      <p className="max-w-prose text-sm text-muted-foreground">
        Create an empty profile with a new recovery phrase. This deletes the current
        profile and its data from this device.
      </p>
      <ConfirmButton
        variant="destructiveOutline"
        title="Create a new profile?"
        description={
          <>
            This permanently disconnects this device from the current profile, its marks,
            and its family. Changes that are not synced yet are lost. Without the recovery
            phrase or file, you cannot open the old profile again.
            {isInFamily &&
              " Your family still lists the old profile. Leave the family first if you do not want this."}
          </>
        }
        confirmLabel="Delete and create new"
        onConfirm={() => void startOverAndNotify(appOwner.id)}
      >
        Create new profile
      </ConfirmButton>
    </Panel>
  );
};
