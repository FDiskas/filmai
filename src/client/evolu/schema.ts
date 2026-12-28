import {
  createIdFromString,
  id,
  Mnemonic,
  NonEmptyTrimmedString100,
  nullOr,
  PositiveInt,
  SqliteBoolean,
  union,
} from "@evolu/common";

export const ProfileId = id("Profile");
export const MarkId = id("Mark");
export const FamilyAccessId = id("FamilyAccess");
export const FamilyId = id("Family");
export const FamilyInviteId = id("FamilyInvite");
export type FamilyInviteId = typeof FamilyInviteId.Output;
export const FamilyMemberId = id("FamilyMember");
export type FamilyMemberId = typeof FamilyMemberId.Output;
export const FamilyMarkId = id("FamilyMark");

export const Opinion = union("liked", "disliked", "neutral");
export type Opinion = typeof Opinion.Output;

export const FamilyRole = union("readonly", "editor");
export type FamilyRole = typeof FamilyRole.Output;

const markColumns = {
  filmId: PositiveInt,
  isWatched: nullOr(SqliteBoolean),
  opinion: nullOr(Opinion),
  isOnWatchList: nullOr(SqliteBoolean),
};

export const Schema = {
  // Rows of the personal profile. Only the devices of this user can read them.
  profile: {
    id: ProfileId,
    name: nullOr(NonEmptyTrimmedString100),
    region: nullOr(NonEmptyTrimmedString100),
  },
  mark: { id: MarkId, ...markColumns },
  familyAccess: {
    id: FamilyAccessId,
    /** Secret of the family `SharedOwner`, or null when the user has no family workspace. */
    mnemonic: nullOr(Mnemonic),
    /** Set while this user joins with an invite that is not accepted yet. */
    pendingInviteId: nullOr(FamilyInviteId),
  },

  // Rows of the family `SharedOwner`. All family members can read them.
  family: {
    id: FamilyId,
    name: NonEmptyTrimmedString100,
    ownerMemberId: FamilyMemberId,
  },
  familyInvite: {
    id: FamilyInviteId,
    role: FamilyRole,
    usedByMemberId: nullOr(FamilyMemberId),
  },
  familyMember: {
    id: FamilyMemberId,
    name: NonEmptyTrimmedString100,
    role: FamilyRole,
  },
  familyMark: { id: FamilyMarkId, memberId: FamilyMemberId, ...markColumns },
};
export type Schema = typeof Schema;

// Fixed ids make every device write the same row, so offline changes merge instead of duplicating.
export const PROFILE_ID = ProfileId.orThrow(createIdFromString("profile"));
export const FAMILY_ACCESS_ID = FamilyAccessId.orThrow(
  createIdFromString("family-access"),
);
export const FAMILY_ID = FamilyId.orThrow(createIdFromString("family"));

export const createMarkId = (filmId: number) =>
  MarkId.orThrow(createIdFromString(`mark-${filmId}`));

export const createFamilyMarkId = (memberId: FamilyMemberId, filmId: number) =>
  FamilyMarkId.orThrow(createIdFromString(`${memberId}-${filmId}`));

/** Derived from the profile id, because the real owner id must not be shared with other people. */
export const createFamilyMemberId = (profileOwnerId: string): FamilyMemberId =>
  FamilyMemberId.orThrow(createIdFromString(`member-${profileOwnerId}`));
