import { ConfirmButton } from "@/components/confirm-button";
import { PageHeading, Panel } from "@/components/page-states";
import { leaveFamily } from "./family-actions.ts";
import type { useActiveFamily } from "./family-context.tsx";
import { InviteSection } from "./invite-section.tsx";
import { MemberList } from "./member-list.tsx";
import { canLeave, canManageMembers, canRenameFamily } from "./permissions.ts";
import { RenameFamilyButton } from "./rename-family-button.tsx";

type ActiveFamily = NonNullable<ReturnType<typeof useActiveFamily>>;
type Props = Pick<ActiveFamily, "workspace" | "connection">;

const LeaveSection = ({ workspace, connection }: Props) => {
  const { self, members, name } = workspace;
  return (
    <Panel title="Leave the family">
      {canLeave(self, members) ? (
        <>
          <p className="text-sm text-muted-foreground">
            The marks that you shared are deleted. Your personal marks stay.
          </p>
          <ConfirmButton
            variant="destructiveOutline"
            title={`Leave ${name}?`}
            description="This deletes your family profile and the marks that you shared. Your personal marks stay."
            confirmLabel="Leave"
            onConfirm={() => void leaveFamily(connection, self)}
          >
            Leave family
          </ConfirmButton>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          A family needs an owner. To leave, first select “Manage” beside another member
          and make them the owner.
        </p>
      )}
    </Panel>
  );
};

export const FamilyWorkspaceView = ({ workspace, connection }: Props) => {
  const { self, members, name } = workspace;
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeading
        title={name}
        action={
          canRenameFamily(self) && (
            <RenameFamilyButton name={name} connection={connection} />
          )
        }
      >
        This is your family group. To share a film, open it and mark it under “Shared with{" "}
        {name}”. Your personal marks stay private.
      </PageHeading>
      <Panel title={`Members (${members.length})`}>
        <MemberList workspace={workspace} connection={connection} />
      </Panel>
      {canManageMembers(self) && <InviteSection connection={connection} />}
      <LeaveSection workspace={workspace} connection={connection} />
    </div>
  );
};
