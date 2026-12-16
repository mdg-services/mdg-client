import { PauseCircle } from 'lucide-react';
import * as React from 'react';

import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import { isNativeShell } from '@/lib/nativeBridge';
import type { OutletSetupView } from '@dk/shared/types';

import { sentWords } from './BillDueBanner';
import { showSendAgain } from './billBannerView';
import { useOutletSetup, useResendBill } from './useOutletSetup';

/**
 * "Your services are paused" — shown when the outlet's services stopped because a bill went
 * unpaid (owner, 15 Dec 2026). It says what happened and that it ends the moment the bill
 * is paid, and gives the owner one button: send my bill.
 *
 * READ-ONLY ABOUT MONEY, like the bill strip (ADR 0022 §1): no amount, no link, no "pay on
 * the website". The button asks the server to send the bill OUTSIDE the app (WhatsApp, SMS,
 * email) and the card then says where it went. A manager sees the words without the button.
 */
export function PausedNotice({ disabled = false }: { disabled?: boolean }) {
  // A thread that never carries it (the managers' group, a planner) does not even ask.
  const q = useOutletSetup({ enabled: !disabled });
  const view = q.data;
  if (!view?.paused) return null;
  return <PausedBody view={view} />;
}

// Its own component, as the bill strip's bar is: the screens that only ever ask "is anything
// paused?" never start the "send my bill" call.
function PausedBody({ view }: { view: OutletSetupView }) {
  const t = useT();
  const send = useResendBill();
  const [said, setSaid] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!said) return;
    const id = window.setTimeout(() => setSaid(null), 8_000);
    return () => window.clearTimeout(id);
  }, [said]);

  const owner = view.canEdit;
  const sendable = owner && showSendAgain(view, isNativeShell());
  const nextAt = (view.openBill?.resend ?? view.payment.resend)?.nextAt ?? null;
  const waiting = nextAt !== null && new Date(nextAt).getTime() > Date.now();
  const press = () =>
    send.mutate(undefined, {
      onSuccess: (r) => setSaid(sentWords(t, r)),
      onError: (err) =>
        setSaid(err instanceof ApiError && err.status === 429 ? t('billBanner.sentJustNow') : t('billBanner.failed')),
    });

  return (
    <section
      role="status"
      data-paused-notice=""
      className="mx-3 my-2 flex shrink-0 items-start gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-warning-strong"
    >
      <PauseCircle width={30} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <h2 className="text-body font-semibold leading-snug">{t('paused.title')}</h2>
        <p className="mt-0.5 text-meta leading-snug" aria-live="polite">
          {said ?? t(owner ? 'paused.body' : 'paused.bodyManager')}
        </p>
        {sendable ? (
          <button
            type="button"
            onClick={press}
            disabled={send.isPending || waiting}
            className={cn(
              'mt-2.5 min-h-9 rounded-full bg-warning-strong px-4 text-meta font-semibold text-white',
              'disabled:opacity-50',
            )}
          >
            {send.isPending ? t('billBanner.sending') : waiting ? t('billBanner.sentJustNow') : t('paused.send')}
          </button>
        ) : null}
      </div>
    </section>
  );
}
