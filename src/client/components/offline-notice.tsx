import { WifiOffIcon } from "lucide-react";
import { useCatalogStatus } from "@/films/catalog";
import { isNetworkError } from "@/lib/rpc";
import { useOnlineStatus } from "@/lib/use-online-status";

export const OfflineNotice = () => {
  const isOnline = useOnlineStatus();
  // A browser also reports "online" in a network without internet.
  const isServerReachable = !isNetworkError(useCatalogStatus().error);
  if (isOnline && isServerReachable) return null;
  return (
    <p
      role="status"
      className="flex items-center justify-center gap-2 border-b bg-rating px-4 py-2 text-sm font-medium text-primary-foreground"
    >
      <WifiOffIcon className="size-4 shrink-0" aria-hidden />
      {isOnline ? "The server cannot be reached." : "You are offline."} Saved films, marks, and lists still work.
    </p>
  );
};
