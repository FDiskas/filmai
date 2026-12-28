const reloadOnRebuild = (): void => {
  const events = new EventSource("/__dev/events");
  events.addEventListener("message", ({ data }) => {
    if (data === "reload") location.reload();
  });
};

/** Production works offline through the service worker. Development reloads after each build. */
export const registerAppUpdates = (): void => {
  if (process.env.NODE_ENV === "production") {
    void navigator.serviceWorker?.register("/sw.js", { updateViaCache: "none" });
  } else {
    reloadOnRebuild();
  }
};
