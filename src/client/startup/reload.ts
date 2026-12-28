const RELOADED_BUILD_KEY = "reloaded-build";

/**
 * Allows one automatic reload for each build and tab, so a file that stays missing cannot cause
 * a reload loop. Without storage the reload cannot be counted, so it is not allowed.
 */
export const claimReload = (
  buildId: string,
  getStorage: () => Pick<Storage, "getItem" | "setItem">,
): boolean => {
  try {
    const storage = getStorage();
    if (storage.getItem(RELOADED_BUILD_KEY) === buildId) return false;
    storage.setItem(RELOADED_BUILD_KEY, buildId);
    return true;
  } catch {
    return false;
  }
};

const unregisterServiceWorkers = async (): Promise<void> => {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));
};

const deleteCaches = async (): Promise<void> => {
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
};

/** Keeps IndexedDB and OPFS, because they hold the profile, its recovery phrase, and the marks. */
export const clearCacheAndReload = async (): Promise<void> => {
  await Promise.allSettled([unregisterServiceWorkers(), deleteCaches()]);
  location.reload();
};
