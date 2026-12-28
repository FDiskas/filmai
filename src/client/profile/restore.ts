import {
  mnemonicToOwnerSecret,
  ownerSecretToOwnerId,
} from "@evolu/common";
import { createQuery, evoluApp } from "@/evolu/app";
import { FAMILY_ACCESS_ID } from "@/evolu/schema";
import { restoreFamilyAccess } from "@/family/family-actions";
import type { RecoveryData } from "@/lib/share-links";

const SYNC_CHECK_INTERVAL_MS = 500;
const SYNC_CHECK_COUNT = 10;

const familyAccessQuery = createQuery((db) =>
  db
    .selectFrom("familyAccess")
    .select("mnemonic")
    .where("id", "=", FAMILY_ACCESS_ID),
);

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Opens the profile of the recovery data on this device. The synced profile knows the current
 * family workspace, so the family secret of the file is only used when the sync brings none.
 */
export const restoreProfile = async ({
  profileMnemonic,
  familyMnemonic,
}: RecoveryData): Promise<void> => {
  const app = await evoluApp;
  const secret = mnemonicToOwnerSecret(profileMnemonic);
  const added = await app.add(secret);
  if (!added.ok) throw new Error("The profile could not be restored.");
  if (familyMnemonic === null) return;

  const current = app.current.get();
  if (current?.appOwner.id !== ownerSecretToOwnerId(secret)) return;
  const evolu = await current.evolu;
  for (let check = 0; check < SYNC_CHECK_COUNT; check++) {
    const access = await evolu.loadQuery(familyAccessQuery, { cache: false });
    if (access.length > 0) return;
    await delay(SYNC_CHECK_INTERVAL_MS);
  }
  restoreFamilyAccess(evolu, familyMnemonic);
};
