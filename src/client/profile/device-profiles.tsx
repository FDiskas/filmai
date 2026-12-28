import type { AppOwnerEntry } from "@evolu/common/local-first";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { Panel } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { useAppOwners, useEvolu, useEvoluApp } from "@/evolu/app";

const SHORT_ID_LENGTH = 6;

const getLabel = ({ id }: AppOwnerEntry): string =>
  `Profile ${id.slice(0, SHORT_ID_LENGTH)}`;

export const DeviceProfiles = () => {
  const app = useEvoluApp();
  const profiles = useAppOwners();
  const { appOwner } = useEvolu();
  if (profiles.length < 2) return null;

  const remove = async (profile: AppOwnerEntry): Promise<void> => {
    const result = await app.remove(profile.id);
    if (!result.ok) toast.error("The profile could not be removed. Try again.");
  };

  return (
    <Panel title="Profiles on this device">
      <ul className="divide-y">
        {profiles.map((profile) => (
          <li key={profile.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span>
              {getLabel(profile)}
              {profile.id === appOwner.id && " (open now)"}
            </span>
            {profile.id !== appOwner.id && (
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => app.open(profile.id)}>
                  Open
                </Button>
                <ConfirmButton
                  variant="destructiveOutline"
                  size="sm"
                  title="Remove this profile from the device?"
                  description="Without its recovery phrase or file, you cannot open this profile again."
                  confirmLabel="Remove"
                  onConfirm={() => void remove(profile)}
                >
                  Remove
                </ConfirmButton>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
};
