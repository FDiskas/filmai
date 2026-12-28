import type {
  FamilyInviteId,
  FamilyMemberId,
  FamilyRole,
} from "@/evolu/schema";
import { DEFAULT_NAME } from "@/profile/default-name";

export const UNNAMED_MEMBER = "Unnamed member";

export interface FamilyMember {
  readonly id: FamilyMemberId;
  readonly name: string;
  readonly role: FamilyRole;
  readonly isOwner: boolean;
}

export interface FamilyWorkspace {
  readonly name: string;
  readonly self: FamilyMember;
  /** Sorted by name and including `self`. */
  readonly members: readonly FamilyMember[];
}

interface FamilyRow {
  readonly name: string | null;
  readonly ownerMemberId: FamilyMemberId | null;
}

interface MemberRow {
  readonly id: FamilyMemberId;
  readonly name: string | null;
  readonly role: FamilyRole | null;
  readonly isDeleted: 0 | 1 | null;
}

interface InviteRow {
  readonly id: FamilyInviteId;
  readonly role: FamilyRole | null;
  readonly usedByMemberId: FamilyMemberId | null;
}

export interface FamilySnapshot {
  readonly selfId: FamilyMemberId;
  readonly pendingInviteId: FamilyInviteId | null;
  readonly family: FamilyRow | undefined;
  readonly members: readonly MemberRow[];
  readonly invites: readonly InviteRow[];
}

export type FamilyState =
  /** The workspace data has not arrived from the relay yet. */
  | { readonly type: "syncing" }
  | {
      readonly type: "inviteReady";
      readonly inviteId: FamilyInviteId;
      readonly role: FamilyRole;
    }
  | { readonly type: "inviteUsed" }
  | { readonly type: "removed" }
  | { readonly type: "active"; readonly workspace: FamilyWorkspace };

const resolveInvite = (
  inviteId: FamilyInviteId,
  { invites, selfId }: FamilySnapshot,
): FamilyState | null => {
  const invite = invites.find(({ id }) => id === inviteId);
  if (!invite?.role) return { type: "syncing" };
  if (invite.usedByMemberId === null) {
    return { type: "inviteReady", inviteId, role: invite.role };
  }
  return invite.usedByMemberId === selfId ? null : { type: "inviteUsed" };
};

/** The default name means "me" only on the devices of that member. */
const getDisplayName = (
  { id, name }: MemberRow,
  selfId: FamilyMemberId,
): string => {
  if (name === null) return UNNAMED_MEMBER;
  return name === DEFAULT_NAME && id !== selfId ? UNNAMED_MEMBER : name;
};

const toMembers = ({ family, members, selfId }: FamilySnapshot): FamilyMember[] =>
  members
    .filter(({ isDeleted }) => isDeleted !== 1)
    .map((row) => {
      const { id, role } = row;
      const isOwner = id === family?.ownerMemberId;
      return {
        id,
        name: getDisplayName(row, selfId),
        role: isOwner ? "editor" : (role ?? "readonly"),
        isOwner,
      } satisfies FamilyMember;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

/** Decides what the synced rows mean for this user. */
export const resolveFamilyState = (snapshot: FamilySnapshot): FamilyState => {
  if (snapshot.pendingInviteId !== null) {
    const inviteState = resolveInvite(snapshot.pendingInviteId, snapshot);
    if (inviteState) return inviteState;
  }

  const selfRow = snapshot.members.find(({ id }) => id === snapshot.selfId);
  if (!selfRow || !snapshot.family?.name) return { type: "syncing" };
  if (selfRow.isDeleted === 1) return { type: "removed" };

  const members = toMembers(snapshot);
  const self = members.find(({ id }) => id === snapshot.selfId);
  if (!self) return { type: "syncing" };
  return {
    type: "active",
    workspace: { name: snapshot.family.name, self, members },
  };
};
