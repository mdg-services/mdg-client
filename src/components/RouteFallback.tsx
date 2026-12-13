import * as React from 'react';

import { useLocation } from 'react-router-dom';

import { ScreenSkeleton } from '@/components/skeleton/screens';
import { skeletonScreenFor } from '@/components/skeleton/screenFor';
import { Spinner } from '@/components/ui';
import { isPlannerUser } from '@/features/planner/isPlanner';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import { recordSlowNote } from '@/lib/perfReport';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { useNavigationPending } from '@/lib/useNavigationPending';
import { useAuthStore } from '@/store/auth';

function SlowNote() {
  const t = useT();
  React.useEffect(() => recordSlowNote(), []);
  return (
    <>
      <p className="text-center text-body text-text-muted">{t('app.stillLoading')}</p>
      <button
        type="button"
        // The address already holds the screen asked for, so a reload opens it.
        onClick={() => window.location.reload()}
        className="rounded-full bg-brand px-4 py-2 text-cta text-text-inverse active:opacity-90"
      >
        {t('common.retry')}
      </button>
    </>
  );
}

/** The "still loading / Try again" note, in a strip along the bottom of the screen. */
function SlowStrip() {
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-[70] flex flex-col items-center gap-3 border-t border-border bg-surface px-6 pt-4 shadow-lg">
      <SlowNote />
    </div>
  );
}

function useSlow(): boolean {
  const [slow, setSlow] = React.useState(false);
  React.useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), 6000);
    return () => window.clearTimeout(id);
  }, []);
  return slow;
}

/**
 * What a screen looks like while its code is coming down the wire, when there is
 * no earlier screen to keep showing (the app opening, or signing in).
 *
 * On a phone it is the loading screen in the shape of the screen being opened (Today's
 * cards, the chat list, a chat's messages...), the same one index.html drew before any
 * code arrived, so the app opens on one steady picture that fills in. `frame` draws it
 * with the bottom bar's stand-in, for the moment before the app's own frame is in; inside
 * the frame (AppShell) the real bar is already there.
 *
 * On a wide screen it stays a spinner: the wide layouts have their own shapes.
 *
 * A 2G forecourt link can sit here for a minute, so after six seconds it says what is
 * happening and offers the reload, which is the same escape the chunk-error boundary
 * gives when the download fails outright.
 */
export function RouteFallback({ className, frame = false }: { className?: string; frame?: boolean }) {
  const t = useT();
  const slow = useSlow();
  const mobile = useMobileExperience();
  const { pathname } = useLocation();
  const token = useAuthStore((s) => s.token);
  const planner = useAuthStore((s) => isPlannerUser(s.user));
  if (mobile) {
    return (
      <>
        <ScreenSkeleton
          screen={skeletonScreenFor(pathname, !!token, planner)}
          frame={frame}
          label={t('common.loadingShort')}
        />
        {slow ? <SlowStrip /> : null}
      </>
    );
  }
  return (
    <div className={cn('flex flex-col items-center justify-center gap-4 px-8', className)}>
      <Spinner size={22} />
      {slow ? <SlowNote /> : null}
    </div>
  );
}

/**
 * The sign that a tapped screen is on its way: a thin bar along the top while
 * the screen on show stays put, and after six seconds the same "still loading /
 * Try again" note as above, in a strip at the bottom.
 */
export function NavigationProgress() {
  const state = useNavigationPending();
  if (state === 'idle') return null;
  return (
    <>
      <div className="nav-progress" role="progressbar" aria-busy="true" />
      {state === 'slow' ? <SlowStrip /> : null}
    </>
  );
}
