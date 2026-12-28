import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { EmptyState, PageHeading, Panel } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { useEvolu } from "@/evolu/app";
import { CreateFamilyForm } from "@/family/create-family-form";
import { requestToJoin } from "@/family/family-actions";
import { useFamily } from "@/family/family-context";
import { FamilyWorkspaceView } from "@/family/family-workspace-view";
import { JoinFamilyForm } from "@/family/join-family-form";
import { APP_NAME } from "@/lib/app-name";
import {
  deleteUsedInvite,
  hasInviteCode,
  type LinkedInvite,
  loadInvite,
  takeInviteCode,
} from "@/lib/invite-link";
import { clearLinkSecret, parseInviteLink } from "@/lib/share-links";
import { showError } from "@/lib/show-error";
import { useProfile } from "@/profile/profile";

const JoinFamily = ({
  invite,
  onDone,
}: {
  readonly invite: LinkedInvite;
  readonly onDone: () => void;
}) => {
  const evolu = useEvolu();
  const { name } = useProfile();
  return (
    <EmptyState
      title="Join a family"
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              requestToJoin(evolu, invite);
              deleteUsedInvite(invite);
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

const SHARING_RULES = [
  "The owner invites each member with a link or a QR code.",
  "On a film page, members mark a film for the family. Everybody in the family sees it.",
  "The family gets shared lists and shared recommendations from these marks.",
  "The owner decides who can edit and who can only view.",
  "Your personal marks stay private.",
] as const;

const HowSharingWorks = () => (
  <Panel title="How sharing works">
    <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
      {SHARING_RULES.map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ul>
  </Panel>
);

export const FamilyPage = () => {
  const [, navigate] = useLocation();
  const family = useFamily();
  const [invite, setInvite] = useState<LinkedInvite | null>(() => {
    const oldInvite = parseInviteLink(location.hash);
    return oldInvite && { ...oldInvite, code: null };
  });
  const [isLoadingInvite, setIsLoadingInvite] = useState(hasInviteCode);

  // Has no cleanup: Strict Mode runs it twice, and only the first run finds the code in the URL.
  useEffect(() => {
    const code = takeInviteCode();
    if (code === null) return;
    void loadInvite(code)
      .then(setInvite, showError)
      .finally(() => setIsLoadingInvite(false));
  }, []);

  const closeInvite = (): void => {
    clearLinkSecret();
    setInvite(null);
    navigate("/family", { replace: true });
  };

  if (isLoadingInvite) {
    return <EmptyState title="Opening the invite">This takes only a moment.</EmptyState>;
  }
  if (invite && family.type === "none") {
    return <JoinFamily invite={invite} onDone={closeInvite} />;
  }
  if (invite && family.type === "active") {
    return (
      <EmptyState
        title="You already have a family"
        action={<Button onClick={closeInvite}>Open my family</Button>}
      >
        You can be in one family at a time. Leave {family.workspace.name} first, then open
        the invite again.
      </EmptyState>
    );
  }

  switch (family.type) {
    case "none":
      return (
        <div className="max-w-2xl space-y-4">
          <PageHeading title="Family">
            A family is a private group that shares films. You decide for each film what
            you share.
          </PageHeading>
          <Panel title="Create a family">
            <CreateFamilyForm onCreated={() => toast.success("The family is ready.")} />
          </Panel>
          <Panel title="Join a family">
            <p className="text-sm text-muted-foreground">
              Ask the owner of the family for an invite link. Open it, or paste it here.
            </p>
            <JoinFamilyForm onInvite={setInvite} />
          </Panel>
          <HowSharingWorks />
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
          {APP_NAME} loads the family as soon as this device is online.
        </EmptyState>
      );
  }
};
