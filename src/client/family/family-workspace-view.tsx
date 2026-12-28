import { PageHeading } from "@/components/page-states";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FamilyRole } from "@/evolu/schema";
import {
  leaveFamily,
  removeMember,
  setMemberRole,
  transferOwnership,
} from "./family-actions.ts";
import type { useActiveFamily } from "./family-context.tsx";
import type { FamilyMember } from "./family-state.ts";
import { InviteSection } from "./invite-section.tsx";
import { canLeave, canManageMembers, canRemoveMember } from "./permissions.ts";

type ActiveFamily = NonNullable<ReturnType<typeof useActiveFamily>>;
type Props = Pick<ActiveFamily, "workspace" | "connection">;

const ROLE_LABELS: Record<FamilyRole, string> = {
  editor: "Can edit",
  readonly: "Can view",
};

const RoleSelect = ({
  member,
  connection,
}: {
  readonly member: FamilyMember;
  readonly connection: ActiveFamily["connection"];
}) => (
  <Select
    value={member.role}
    onValueChange={(role) => setMemberRole(connection, member.id, role as FamilyRole)}
  >
    <SelectTrigger size="sm" aria-label={`Rights of ${member.name}`}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {Object.entries(ROLE_LABELS).map(([role, label]) => (
        <SelectItem key={role} value={role}>
          {label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const MemberActions = ({
  member,
  workspace,
  connection,
}: Props & { readonly member: FamilyMember }) => {
  const { self } = workspace;
  const isManageable = canManageMembers(self) && member.id !== self.id;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {isManageable ? (
        <RoleSelect member={member} connection={connection} />
      ) : (
        <Badge variant="secondary">
          {member.isOwner ? "Owner" : ROLE_LABELS[member.role]}
        </Badge>
      )}
      {isManageable && (
        <ConfirmButton
          variant="secondary"
          size="sm"
          title={`Make ${member.name} the owner?`}
          description="Only the owner can invite members and change rights. You keep the right to edit."
          confirmLabel="Make owner"
          onConfirm={() => transferOwnership(connection, member.id)}
        >
          Make owner
        </ConfirmButton>
      )}
      {canRemoveMember(self, member) && (
        <ConfirmButton
          variant="ghost"
          size="sm"
          title={`Remove ${member.name} from the family?`}
          description={
            <>
              This deletes the family profile of {member.name} and all marks that they
              shared. Their personal marks are not affected.
              {member.isOwner && " You become the owner of the workspace."}
            </>
          }
          confirmLabel="Remove"
          onConfirm={() => void removeMember(connection, self, member)}
        >
          Remove
        </ConfirmButton>
      )}
    </div>
  );
};

export const FamilyWorkspaceView = ({ workspace, connection }: Props) => {
  const { self, members, name } = workspace;
  return (
    <div className="max-w-3xl space-y-10">
      <PageHeading title={name}>
        Members see the marks that you share on a film page.
      </PageHeading>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Members</h2>
        <ul className="divide-y">
          {members.map((member) => (
            <li
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <span className="font-medium">
                {member.name}
                {member.id === self.id && " (you)"}
              </span>
              <MemberActions
                member={member}
                workspace={workspace}
                connection={connection}
              />
            </li>
          ))}
        </ul>
      </section>
      {canManageMembers(self) && <InviteSection connection={connection} />}
      {canLeave(self, members) ? (
        <ConfirmButton
          variant="outline"
          title={`Leave ${name}?`}
          description="This deletes your family profile and the marks that you shared. Your personal marks stay."
          confirmLabel="Leave"
          onConfirm={() => void leaveFamily(connection, self)}
        >
          Leave workspace
        </ConfirmButton>
      ) : (
        <p className="text-sm text-muted-foreground">
          To leave the workspace, first make another member the owner.
        </p>
      )}
    </div>
  );
};
