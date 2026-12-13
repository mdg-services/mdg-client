/** The loading screens there are (screens.tsx). */
export type SkeletonScreen = 'today' | 'chats' | 'reports' | 'kavach' | 'thread' | 'settings' | 'page' | 'plain' | 'login';

/**
 * Which loading screen an address opens on.
 *
 * Self-contained on purpose (nothing from outside the function, no newer syntax): the
 * build writes its source into index.html as it is, where it runs before any of the app's
 * code has arrived (vite.config.ts, bootSkeleton).
 */
export function skeletonScreenFor(pathname: string, signedIn: boolean, planner: boolean): SkeletonScreen {
  var path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  // Signed out, every address ends on the sign-in screen (or the sign-up form next to it).
  if (!signedIn) return 'login';
  // Signed in, the sign-in addresses go to the start screen; a report opens over Today.
  if (path === '/' || path === '/login' || path === '/today' || path.indexOf('/report/') === 0) {
    return planner ? 'plain' : 'today';
  }
  if (path === '/chat') return 'chats';
  if (/^\/chat\/[^/]+$/.test(path)) return 'thread';
  if (path === '/reports') return 'reports';
  if (path === '/kavach') return 'kavach';
  if (path === '/settings' || path === '/profile') return 'settings';
  return 'page';
}
