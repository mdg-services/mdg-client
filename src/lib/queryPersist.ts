import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import type { Query } from '@tanstack/react-query';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';

import { isEmbedded } from '@/lib/embedMode';
import { queryClient } from '@/lib/queryClient';

/**
 * A saved copy of the dealer's main screens, so the app opens on what it showed last time and
 * refreshes in the background (stale-while-revalidate), instead of waiting on the server each time
 * the phone app is reopened. Measured before this on a mid-range phone over slow 4G: Today took
 * 1.4 s to appear and 3.1 s to settle on every reopen, because the cache lived only in memory and
 * the phone shell starts a fresh page whenever Android reclaims it.
 *
 * WHAT IS SAVED IS AN ALLOW-LIST, never "everything": the screens a dealer opens first (who they
 * are, Today, Kavach, setup, the chat list, the guide videos, the reports list and opened reports).
 * Passwords, portal sign-ins and message threads are never written to the phone's storage.
 *
 * Throw-away rules:
 * - a new build changes the buster, so a release never reads data shaped for the one before it;
 * - anything older than a day is dropped;
 * - signing in or out removes it (`clearSavedScreens`), so a second account on the same phone
 *   never sees the first one's screens;
 * - inside the extension's side panel nothing is saved, the same rule as the sign-in.
 */

const SAVED_ROOTS = new Set(['me', 'today-feed', 'kavach', 'outlet-setup', 'conversations', 'guide-videos', 'report-history', 'report']);
const NEVER = new Set(['check', 'messages', 'sdms-reset']);

export const SAVED_SCREENS_KEY = 'mdg.client.screens';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Whether one cached answer may be written to the phone. Exported for its test. */
export function shouldSave(query: Pick<Query, 'queryKey' | 'state'>): boolean {
  const [root, second] = query.queryKey as readonly unknown[];
  if (typeof root !== 'string' || !SAVED_ROOTS.has(root)) return false;
  if (typeof second === 'string' && NEVER.has(second)) return false;
  if (root === 'conversations' && second !== 'mine') return false;
  return query.state.status === 'success';
}

const noStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

function storage(): Storage | typeof noStorage {
  if (isEmbedded()) return noStorage;
  try {
    return window.localStorage;
  } catch {
    return noStorage;
  }
}

const persister = createSyncStoragePersister({
  storage: storage(),
  key: SAVED_SCREENS_KEY,
  // One write a second at most: the socket can move several answers at once.
  throttleTime: 1000,
});

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister,
  maxAge: DAY_MS,
  buster: import.meta.env.VITE_BUILD_STAMP ?? '',
  dehydrateOptions: { shouldDehydrateQuery: shouldSave },
};

/** Whether this phone holds a saved copy of the screens (any age: the restore decides if it is usable). */
export function hasSavedScreens(): boolean {
  try {
    return storage().getItem(SAVED_SCREENS_KEY) !== null;
  } catch {
    return false;
  }
}

/** Forget the saved screens, on sign-in and sign-out. */
export function clearSavedScreens(): void {
  try {
    storage().removeItem(SAVED_SCREENS_KEY);
  } catch {
    // Storage switched off: nothing was saved either.
  }
}

export { queryClient };
