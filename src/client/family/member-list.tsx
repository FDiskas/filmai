import type { ReactNode } from "react";
import { UserIcon } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useSavedProfileName } from "@/profile/profile";
import type { FamilyConnection } from "./family-actions.ts";
import {
  type FamilyMember,
  type FamilyWorkspace,
  UNNAMED_MEMBER,
} from "./family-state.ts";
import { ManageMemberButton } from "./manage-member-button.tsx";
import { canRemoveMember } from "./permissions.ts";
import { ROLE_LABELS } from "./role-picker.tsx";

const MemberRow = ({
  member,
  title,
  hint,
  children,
}: {
  readonly member: FamilyMember;
  readonly title: string;
  readonly hint?: string | undefined;
  readonly children: ReactNode;
}) => (
  <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground"
    >
      <UserIcon className="size-5" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="font-medium wrap-anywhere">{title}</p>
      <p className="text-sm text-muted-foreground">
        {member.isOwner ? "Owner" : ROLE_LABELS[member.role]}
      </p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
    {children}
  </li>
);

export const MemberList = ({
  workspace: { self, members },
  connection,
}: {
  readonly workspace: FamilyWorkspace;
  readonly connection: FamilyConnection;
}) => {
  const hasName = useSavedProfileName() !== null;
  const otherMembers = members.filter(({ id }) => id !== self.id);
  return (
    <>
      <ul className="divide-y">
        <MemberRow
          member={self}
          title={hasName ? `${self.name} (you)` : "You"}
          hint={hasName ? undefined : `Others see you as “${UNNAMED_MEMBER}”.`}
        >
          {!hasName && (
            <Button variant="secondary" asChild>
              <Link href="/settings">Set your name</Link>
            </Button>
          )}
        </MemberRow>
        {otherMembers.map((member) => (
          <MemberRow key={member.id} member={member} title={member.name}>
            {canRemoveMember(self, member) && (
              <ManageMemberButton self={self} member={member} connection={connection} />
            )}
          </MemberRow>
        ))}
      </ul>
      {otherMembers.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Only you are here. Invite somebody to share films with them.
        </p>
      )}
    </>
  );
};
