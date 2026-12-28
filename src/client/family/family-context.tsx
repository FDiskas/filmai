import type { Mnemonic } from "@evolu/common";
import { createContext, type ReactNode, use, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { createQuery, useEvolu, useOwner, useQuery } from "@/evolu/app";
import { createFamilyMemberId, FAMILY_ACCESS_ID } from "@/evolu/schema";
import { useProfile, useSavedProfileName } from "@/profile/profile";
import {
  acceptInvite,
  type FamilyConnection,
  forgetFamily,
  mnemonicToSharedOwner,
  renameMember,
} from "./family-actions.ts";
import { type FamilyState, resolveFamilyState } from "./family-state.ts";

const accessQuery = createQuery((db) =>
  db
    .selectFrom("familyAccess")
    .select(["mnemonic", "pendingInviteId"])
    .where("id", "=", FAMILY_ACCESS_ID),
);

const familiesQuery = createQuery((db) =>
  db.selectFrom("family").select(["name", "ownerMemberId", "ownerId"]),
);

// Deleted rows stay in the result: they tell a member that somebody removed them.
const membersQuery = createQuery((db) =>
  db
    .selectFrom("familyMember")
    .select(["id", "name", "role", "isDeleted", "ownerId"]),
);

const invitesQuery = createQuery((db) =>
  db
    .selectFrom("familyInvite")
    .select(["id", "role", "usedByMemberId", "ownerId"]),
);

/** The mnemonic is the workspace secret. It goes into invites and recovery data. */
type SecretFamilyConnection = FamilyConnection & { readonly mnemonic: Mnemonic };

type FamilyContextValue =
  | { readonly type: "none" }
  | (FamilyState & { readonly connection: SecretFamilyConnection });

const FamilyContext = createContext<FamilyContextValue>({ type: "none" });

export const useFamily = (): FamilyContextValue => use(FamilyContext);

/** Returns the connection and the workspace, or null when the user has no active workspace. */
export const useActiveFamily = () => {
  const family = useFamily();
  return family.type === "active" ? family : null;
};

const useFamilyValue = (): FamilyContextValue => {
  const evolu = useEvolu();
  const [access] = useQuery(accessQuery);
  const mnemonic = access?.mnemonic ?? null;
  const pendingInviteId = access?.pendingInviteId ?? null;
  const owner = useMemo(
    () => (mnemonic === null ? null : mnemonicToSharedOwner(mnemonic)),
    [mnemonic],
  );
  useOwner(owner);

  const families = useQuery(familiesQuery);
  const members = useQuery(membersQuery);
  const invites = useQuery(invitesQuery);

  return useMemo(() => {
    if (!owner || mnemonic === null) return { type: "none" };
    const isInFamily = (row: { readonly ownerId: string }) =>
      row.ownerId === owner.id;
    const state = resolveFamilyState({
      selfId: createFamilyMemberId(evolu.appOwner.id),
      pendingInviteId,
      family: families.find(isInFamily),
      members: members.filter(isInFamily),
      invites: invites.filter(isInFamily),
    });
    return { ...state, connection: { evolu, owner, mnemonic } };
  }, [evolu, owner, mnemonic, pendingInviteId, families, members, invites]);
};

const useFamilyTransitions = (family: FamilyContextValue): void => {
  const { name } = useProfile();
  useEffect(() => {
    switch (family.type) {
      case "inviteReady":
        acceptInvite(family.connection, family, name);
        toast.success("You joined the family.");
        break;
      case "inviteUsed":
        forgetFamily(family.connection);
        toast.error("This invite was already used. Ask for a new one.");
        break;
      case "removed":
        forgetFamily(family.connection);
        toast.info("You are no longer a member of the family.");
        break;
      default:
        break;
    }
  }, [family, name]);
};

/** The family has its own copy of the name, because members cannot read the personal profile. */
const useMemberNameSync = (family: FamilyContextValue): void => {
  const profileName = useSavedProfileName();
  useEffect(() => {
    if (family.type !== "active" || profileName === null) return;
    const { self } = family.workspace;
    if (self.name !== profileName) {
      renameMember(family.connection, self.id, profileName);
    }
  }, [family, profileName]);
};

export const FamilyProvider = ({
  children,
}: {
  readonly children: ReactNode;
}) => {
  const family = useFamilyValue();
  useFamilyTransitions(family);
  useMemberNameSync(family);
  return <FamilyContext value={family}>{children}</FamilyContext>;
};
