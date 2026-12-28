import { createOwnerSecret } from "@evolu/common";
import { EmptyState } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { run, useAppOwners, useEvoluApp } from "@/evolu/app";

/** Shown after another tab removed the profile that was open here. */
export const NoProfile = () => {
  const app = useEvoluApp();
  const [lastProfile] = useAppOwners();
  return (
    <EmptyState
      title="No profile is open"
      action={
        lastProfile ? (
          <Button onClick={() => app.open(lastProfile.id)}>Open my last profile</Button>
        ) : (
          <Button onClick={() => void app.add(createOwnerSecret(run.deps))}>
            Create a profile
          </Button>
        )
      }
    >
      The profile that was open here is no longer on this device.
    </EmptyState>
  );
};
