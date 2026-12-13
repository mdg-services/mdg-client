import type { QueryClient } from '@tanstack/react-query';

import { isPlannerUser } from '@/features/planner/isPlanner';
import { api } from '@/lib/api';
import { isEmbedded } from '@/lib/embedMode';
import { useAuthStore } from '@/store/auth';
import type { User } from '@dk/shared/types';

/**
 * Ask for the opening screen's data the moment the app starts, at the same time as its code
 * downloads ("render as you fetch"), instead of after the code has arrived and drawn the
 * screen. Measured on a first visit to Today over slow 4G: the data could not start until
 * 2.1 s, because it waited for three layers of code.
 *
 * The keys and addresses are the screens' own (useMe, useTodayFeed, useKavach,
 * useMyConversations; startScreen.test.ts holds them together), so the screen finds the answer
 * already there and asks for nothing. They are written out here rather than imported so this
 * file pulls none of those screens' code into the first download.
 *
 * Only with a saved sign-in, never in the extension's side panel, and only what the screen
 * itself would ask for: an admin or a pump planner (no outlet) gets the profile only.
 */
export const START_QUERIES = {
  me: ['me'],
  conversations: ['conversations', 'mine'],
  today: ['today-feed'],
  kavach: ['kavach', 'me'],
} as const;

export function prefetchStartScreen(queryClient: QueryClient, path: string): void {
  const { token, user } = useAuthStore.getState();
  if (!token || isEmbedded()) return;
  // The same work as the profile's own query: the fresh profile replaces the saved one.
  void queryClient.prefetchQuery({
    queryKey: START_QUERIES.me,
    queryFn: async () => {
      const fresh = await api.get<User>('/v1/me');
      useAuthStore.getState().setUser(fresh);
      return fresh;
    },
  });
  if (!user || user.role === 'admin' || isPlannerUser(user)) return;
  if (path === '/' || path === '/chat') {
    void queryClient.prefetchQuery({ queryKey: START_QUERIES.conversations, queryFn: () => api.get('/v1/conversations/mine') });
  }
  if (path === '/') {
    void queryClient.prefetchQuery({ queryKey: START_QUERIES.today, queryFn: () => api.get('/v1/me/today-feed') });
  }
  if (path === '/' || path === '/kavach') {
    void queryClient.prefetchQuery({ queryKey: START_QUERIES.kavach, queryFn: () => api.get('/v1/kavach/me') });
  }
}
