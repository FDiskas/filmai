import {
  createOwnerSecret,
  createSharedOwner,
  type Mnemonic,
  mnemonicToOwnerSecret,
  NonEmptyTrimmedString100,
  type OwnerId,
  ownerSecretToMnemonic,
  type SharedOwner,
  sqliteFalse,
  sqliteTrue,
} from "@evolu/common";
import { type AppEvolu, createQuery, run } from "@/evolu/app";
import {
  createFamilyMemberId,
  FAMILY_ACCESS_ID,
  FAMILY_ID,
  type FamilyInviteId,
  type FamilyMemberId,
  type FamilyRole,
} from "@/evolu/schema";
import type { FamilyMember } from "./family-state.ts";

export interface FamilyConnection {
  readonly evolu: AppEvolu;
  readonly owner: SharedOwner;
}

export const mnemonicToSharedOwner = (mnemonic: Mnemonic): SharedOwner =>
  createSharedOwner(mnemonicToOwnerSecret(mnemonic));

const saveAccess = (
  evolu: AppEvolu,
  mnemonic: Mnemonic | null,
  pendingInviteId: FamilyInviteId | null,
): void => {
  evolu.upsert("familyAccess", {
    id: FAMILY_ACCESS_ID,
    mnemonic,
    pendingInviteId,
  });
};

export const createFamily = (
  evolu: AppEvolu,
  names: { readonly family: string; readonly member: string },
): void => {
  const secret = createOwnerSecret(run.deps);
  const owner = createSharedOwner(secret);
  const memberId = createFamilyMemberId(evolu.appOwner.id);
  evolu.upsert(
    "family",
    {
      id: FAMILY_ID,
      name: NonEmptyTrimmedString100.orThrow(names.family),
      ownerMemberId: memberId,
    },
    { owner },
  );
  evolu.upsert(
    "familyMember",
    {
      id: memberId,
      name: NonEmptyTrimmedString100.orThrow(names.member),
      role: "editor",
    },
    { owner },
  );
  saveAccess(evolu, ownerSecretToMnemonic(secret), null);
};

export const createInvite = (
  { evolu, owner }: FamilyConnection,
  role: FamilyRole,
): FamilyInviteId => evolu.insert("familyInvite", { role }, { owner }).id;

export const requestToJoin = (
  evolu: AppEvolu,
  invite: { readonly mnemonic: Mnemonic; readonly inviteId: FamilyInviteId },
): void => saveAccess(evolu, invite.mnemonic, invite.inviteId);

export const restoreFamilyAccess = (
  evolu: AppEvolu,
  mnemonic: Mnemonic,
): void => saveAccess(evolu, mnemonic, null);

export const acceptInvite = (
  { evolu, owner }: FamilyConnection,
  invite: { readonly inviteId: FamilyInviteId; readonly role: FamilyRole },
  memberName: string,
): void => {
  const memberId = createFamilyMemberId(evolu.appOwner.id);
  evolu.update(
    "familyInvite",
    { id: invite.inviteId, usedByMemberId: memberId },
    { owner },
  );
  // A member who was removed earlier and is invited again gets the same row back.
  evolu.upsert(
    "familyMember",
    {
      id: memberId,
      name: NonEmptyTrimmedString100.orThrow(memberName),
      role: invite.role,
      isDeleted: sqliteFalse,
    },
    { owner },
  );
  evolu.update("familyAccess", { id: FAMILY_ACCESS_ID, pendingInviteId: null });
};

export const renameFamily = (
  { evolu, owner }: FamilyConnection,
  name: string,
): void => {
  evolu.update(
    "family",
    { id: FAMILY_ID, name: NonEmptyTrimmedString100.orThrow(name) },
    { owner },
  );
};

export const renameMember = (
  { evolu, owner }: FamilyConnection,
  memberId: FamilyMemberId,
  name: string,
): void => {
  evolu.update(
    "familyMember",
    { id: memberId, name: NonEmptyTrimmedString100.orThrow(name) },
    { owner },
  );
};

export const setMemberRole = (
  { evolu, owner }: FamilyConnection,
  memberId: FamilyMemberId,
  role: FamilyRole,
): void => {
  evolu.update("familyMember", { id: memberId, role }, { owner });
};

export const transferOwnership = (
  { evolu, owner }: FamilyConnection,
  memberId: FamilyMemberId,
): void => {
  evolu.update(
    "family",
    { id: FAMILY_ID, ownerMemberId: memberId },
    { owner },
  );
};

const memberMarkIdsQuery = (ownerId: OwnerId, memberId: FamilyMemberId) =>
  createQuery((db) =>
    db
      .selectFrom("familyMark")
      .select("id")
      .where("ownerId", "=", ownerId)
      .where("memberId", "=", memberId)
      .where("isDeleted", "is not", 1),
  );

const deleteMemberData = async (
  { evolu, owner }: FamilyConnection,
  memberId: FamilyMemberId,
): Promise<void> => {
  const marks = await evolu.loadQuery(memberMarkIdsQuery(owner.id, memberId));
  for (const { id } of marks) {
    evolu.update("familyMark", { id, isDeleted: sqliteTrue }, { owner });
  }
  evolu.update(
    "familyMember",
    { id: memberId, isDeleted: sqliteTrue },
    { owner },
  );
};

/** Whoever removes the owner becomes the new owner. */
export const removeMember = async (
  connection: FamilyConnection,
  self: FamilyMember,
  target: FamilyMember,
): Promise<void> => {
  if (target.isOwner) transferOwnership(connection, self.id);
  await deleteMemberData(connection, target.id);
};

/** Used after another member removed this user, so no local change is lost. */
export const forgetFamily = ({ evolu, owner }: FamilyConnection): void => {
  saveAccess(evolu, null, null);
  void evolu.deleteOwner(owner);
};

export const leaveFamily = async (
  connection: FamilyConnection,
  self: FamilyMember,
): Promise<void> => {
  // Never released: the family must stay in sync until the tab closes, otherwise the
  // other members would not learn that this member left.
  connection.evolu.useOwner(connection.owner);
  saveAccess(connection.evolu, null, null);
  await deleteMemberData(connection, self.id);
};
