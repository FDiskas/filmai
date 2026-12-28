import { useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { EmptyState, PageHeading } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { useEvolu } from "@/evolu/app";
import { CreateFamilyForm } from "@/family/create-family-form";
import { requestToJoin } from "@/family/family-actions";
import { useFamily } from "@/family/family-context";
import { FamilyWorkspaceView } from "@/family/family-workspace-view";
import { clearLinkSecret, type Invite, parseInviteLink } from "@/lib/share-links";
import { useProfile } from "@/profile/profile";

const JoinFamily = ({
  invite,
  onDone,
}: {
  readonly invite: Invite;
  readonly onDone: () => void;
}) => {
  const evolu = useEvolu();
  const { name } = useProfile();
  return (
    <EmptyState
      title="Join a family workspace"
      action={
        <div className="flex gap-2">
          <Button
            onClick={() => {
              requestToJoin(evolu, invite);
              onDone();
            }}
          >
            Join as {name}
          </Button>
          <Button variant="secondary" onClick={onDone}>
            Not now
          </Button>
        </div>
      }
    >
      The members will see your name and the marks that you share. Your personal marks
      stay private. You can change your name in Settings.
    </EmptyState>
  );
};

export const FamilyPage = () => {
  const [, navigate] = useLocation();
  const family = useFamily();
  const [invite, setInvite] = useState(() => parseInviteLink(location.hash));

  const closeInvite = (): void => {
    clearLinkSecret();
    setInvite(null);
    navigate("/family", { replace: true });
  };

  if (invite && family.type === "none") {
    return <JoinFamily invite={invite} onDone={closeInvite} />;
  }
  if (invite && family.type === "active") {
    return (
      <EmptyState
        title="You already have a family workspace"
        action={<Button onClick={closeInvite}>Open my workspace</Button>}
      >
        Leave the workspace {family.workspace.name} first. Then open the invite again.
      </EmptyState>
    );
  }

  switch (family.type) {
    case "none":
      return (
        <div className="max-w-xl space-y-6">
          <PageHeading title="Family">
            Share what you watched, liked, and want to watch. Your personal marks stay
            private.
          </PageHeading>
          <CreateFamilyForm onCreated={() => toast.success("The workspace is ready.")} />
          <p className="text-sm text-muted-foreground">
            To join a workspace that already exists, ask its owner for an invite link.
          </p>
        </div>
      );
    case "active":
      return (
        <FamilyWorkspaceView
          workspace={family.workspace}
          connection={family.connection}
        />
      );
    default:
      return (
        <EmptyState title="Waiting for the family data">
          Filmai loads the workspace as soon as this device is online.
        </EmptyState>
      );
  }
};
