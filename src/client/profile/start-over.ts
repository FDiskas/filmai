import { createOwnerSecret, type OwnerId } from "@evolu/common";
import { evoluApp, run } from "@/evolu/app";
import { queryClient } from "@/lib/query-client";
import { orpc } from "@/lib/rpc";

/** Opens a new profile on this device and deletes the local data of the old one. */
export const startOver = async (oldProfileId: OwnerId): Promise<void> => {
  const app = await evoluApp;
  // Evolu asks for this order: a crash in between leaves two profiles, not none.
  const added = await app.add(createOwnerSecret(run.deps));
  if (!added.ok) throw new Error("The new profile could not be created. Try again.");
  // The saved requests show which films the old profile listed, opened, and searched for.
  queryClient.removeQueries({ queryKey: orpc.films.key() });
  const removed = await app.remove(oldProfileId);
  if (!removed.ok) {
    throw new Error(
      "The new profile is open, but the old one is still on this device. Remove it in the list of profiles.",
    );
  }
};
