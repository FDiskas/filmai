import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { getDatabaseMessage } from "./components/database-notice.tsx";
import { evoluError } from "./evolu/app.ts";
import { persistOptions, queryClient } from "./lib/query-client.ts";
import { registerAppUpdates } from "./lib/register-app-updates.ts";

const root = document.getElementById("root");
if (!root) throw new Error("The page has no root element.");

evoluError.subscribe(() => {
  const error = evoluError.get();
  if (!error) return;
  window.startupGuard.recordError(`${getDatabaseMessage(error)} ${JSON.stringify(error)}`);
});

createRoot(root).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
    >
      <App />
    </PersistQueryClientProvider>
  </StrictMode>,
);

registerAppUpdates();
