import type { EvoluError } from "@evolu/common/local-first";
import { useSyncExternalStore } from "react";
import { evoluError } from "@/evolu/app";

const getMessage = (error: EvoluError): string => {
  switch (error.type) {
    case "UnsupportedDbVersionError":
      return "Your data needs a newer version of Filmai. Reload the page to update.";
    case "DatabaseHeldError":
      return "Your data is in use elsewhere. Close the other Filmai tabs, then reload.";
    case "OtherBuildRunningError":
      return "Filmai is open in another tab with a different version. Close that tab to continue.";
    default:
      return "Your data on this device could not be opened. Close all Filmai tabs and open the app again.";
  }
};

export const DatabaseNotice = () => {
  const error = useSyncExternalStore(evoluError.subscribe, evoluError.get);
  if (!error) return null;
  return (
    <p role="alert" className="bg-destructive px-4 py-2 text-center text-sm">
      {getMessage(error)}
    </p>
  );
};
