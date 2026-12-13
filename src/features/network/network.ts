import { onlineManager, type QueryClient } from '@tanstack/react-query';
import * as React from 'react';

import { ApiError } from '@/lib/api';
import { clockWords, momentWords } from '@/lib/dateText';
import type { Lang } from '@/store/lang';

/** Whether the phone says it has a network (TanStack's view, which pauses every ask while it has none). */
export function useOnline(): boolean {
  return React.useSyncExternalStore(
    (notify) => onlineManager.subscribe(notify),
    () => onlineManager.isOnline(),
    () => true,
  );
}

/**
 * The phone's own word is not enough. A Wi-Fi with no internet behind it (a router whose line is
 * down) or a signal too weak to carry anything still reads "online", and the app's asks just fail.
 * So the app also counts as cut off when an ask failed for want of a connection (ApiError status 0:
 * no answer, or none within the time limit), until any ask succeeds again.
 */
let unreachable = false;
const reachListeners = new Set<() => void>();

function setReachable(ok: boolean): void {
  if (unreachable === !ok) return;
  unreachable = !ok;
  for (const notify of reachListeners) notify();
}

/** Follow every ask the app makes. Call once, at start. */
export function watchReach(client: QueryClient): () => void {
  return client.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated') return;
    if (event.action.type === 'success') setReachable(true);
    else if (event.action.type === 'error' && event.action.error instanceof ApiError && event.action.error.status === 0) {
      setReachable(false);
    }
  });
}

/**
 * A page opened with no network never hears the browser's "offline" event, and TanStack starts out
 * assuming it is online, so the screens would wait on asks that cannot go out. Start from the
 * phone's answer instead. Call once, at start.
 */
export function seedOnline(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) onlineManager.setOnline(false);
}

/** Whether the app's asks are getting through (see `watchReach`). */
export function useReachable(): boolean {
  return React.useSyncExternalStore(
    (notify) => {
      reachListeners.add(notify);
      return () => reachListeners.delete(notify);
    },
    () => !unreachable,
    () => true,
  );
}

/** No internet: the phone says so, or the app's asks are not getting through. */
export function useOffline(): boolean {
  const online = useOnline();
  const reachable = useReachable();
  return !online || !reachable;
}

/** For tests: forget a failed ask. */
export function resetReachForTest(): void {
  setReachable(true);
}

/** When the newest answer on the phone arrived, or null when nothing is saved at all. */
export function newestSavedAt(client: QueryClient): number | null {
  let newest = 0;
  for (const query of client.getQueryCache().getAll()) {
    if (query.state.data !== undefined && query.state.dataUpdatedAt > newest) newest = query.state.dataUpdatedAt;
  }
  return newest > 0 ? newest : null;
}

/** "4:02 pm" for today, "13 Dec, 4:02 pm" for an earlier day, in the reader's language. */
export function savedAtWords(at: number, lang: Lang, now: Date = new Date()): string {
  const d = new Date(at);
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay ? clockWords(d, lang) : momentWords(d, lang, { day: true, month: 'short', time: true });
}
