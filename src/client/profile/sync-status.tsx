import type { OwnerSyncStatus } from "@evolu/common/local-first";
import { syncState, useOwnerSyncStatus } from "@/evolu/app";

const getMessage = (status: OwnerSyncStatus): string => {
  switch (status.type) {
    case "Synced":
      return "Your data is on this device and in the encrypted backup.";
    case "Syncing":
      return "Your data is on this device. The encrypted backup is being updated.";
    case "Error":
      return `Your data is on this device, but the backup failed: ${status.error.type}`;
    default:
      return "Your data is on this device. The backup continues when the sync server is reachable.";
  }
};

export const SyncStatus = () => (
  <p role="status" className="text-sm text-muted-foreground">
    {getMessage(useOwnerSyncStatus(syncState))}
  </p>
);
