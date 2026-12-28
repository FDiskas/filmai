import type { FamilyMember } from "./family-state.ts";

// Evolu cannot limit or revoke the write key of a shared owner yet, so the app itself
// enforces these rules. The family members trust each other (ADR 5).

export const canEditFamilyMarks = (self: FamilyMember): boolean =>
  self.role === "editor";

export const canManageMembers = (self: FamilyMember): boolean => self.isOwner;

export const canRenameFamily = (self: FamilyMember): boolean => self.isOwner;

export const canRemoveMember = (
  self: FamilyMember,
  target: FamilyMember,
): boolean => self.role === "editor" && self.id !== target.id;

/** An owner first hands over the workspace, unless nobody else is left. */
export const canLeave = (
  self: FamilyMember,
  members: readonly FamilyMember[],
): boolean => !self.isOwner || members.length === 1;
