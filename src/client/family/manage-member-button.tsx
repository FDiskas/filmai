import { type ReactNode, useState } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  type FamilyConnection,
  removeMember,
  setMemberRole,
  transferOwnership,
} from "./family-actions.ts";
import type { FamilyMember } from "./family-state.ts";
import { canManageMembers, canRemoveMember } from "./permissions.ts";
import { RolePicker } from "./role-picker.tsx";

const MemberAction = ({
  description,
  children,
}: {
  readonly description: string;
  readonly children: ReactNode;
}) => (
  <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="text-sm text-muted-foreground">{description}</p>
    {children}
  </div>
);

/** Keeps the rare and the destructive actions out of the member list. */
export const ManageMemberButton = ({
  self,
  member,
  connection,
}: {
  readonly self: FamilyMember;
  readonly member: FamilyMember;
  readonly connection: FamilyConnection;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const canManage = canManageMembers(self);

  const makeOwner = (): void => {
    setIsOpen(false);
    transferOwnership(connection, member.id);
  };

  const remove = (): void => {
    setIsOpen(false);
    void removeMember(connection, self, member);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" aria-label={`Manage ${member.name}`}>
          Manage
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">{member.name}</DialogTitle>
          <DialogDescription>
            {canManage
              ? "Choose what this member can do in the family."
              : "You can remove this member from the family."}
          </DialogDescription>
        </DialogHeader>
        {canManage && (
          <>
            <RolePicker
              legend="Rights"
              role={member.role}
              onChange={(role) => setMemberRole(connection, member.id, role)}
            />
            <MemberAction description="The owner invites members, changes rights, and renames the family.">
              <ConfirmButton
                variant="secondary"
                title={`Make ${member.name} the owner?`}
                description="You are then no longer the owner. You keep the right to edit."
                confirmLabel="Make owner"
                onConfirm={makeOwner}
              >
                Make owner
              </ConfirmButton>
            </MemberAction>
          </>
        )}
        {canRemoveMember(self, member) && (
          <MemberAction description="A removed member no longer sees what the family shares.">
            <ConfirmButton
              variant="destructiveOutline"
              title={`Remove ${member.name} from the family?`}
              description={
                <>
                  This deletes the family profile of {member.name} and all marks that they
                  shared. Their personal marks are not affected.
                  {member.isOwner && " You become the owner of the family."}
                </>
              }
              confirmLabel="Remove"
              onConfirm={remove}
            >
              Remove
            </ConfirmButton>
          </MemberAction>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button>Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
