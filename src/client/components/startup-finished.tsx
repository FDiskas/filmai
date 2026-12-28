import { useEffect } from "react";

/** Put it beside the content. React runs the effect only when the skeleton is gone. */
export const StartupFinished = () => {
  useEffect(() => window.startupGuard.finishStartup(), []);
  return null;
};
