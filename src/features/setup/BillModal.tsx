import { Clock3, PauseCircle, X } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useLang, useT } from '@/lib/i18n';
import { isNativeShell } from '@/lib/nativeBridge';
import { useDialog } from '@/lib/useDialog';
import { useAuthStore } from '@/store/auth';
import type { OutletSetupView } from '@dk/shared/types';

import { sentWords } from './BillDueBanner';
import { billModalKey, billState, type BillState } from './billModalView';
import { showSendAgain } from './billBannerView';
import { formatDay } from './cardView';
import { useOutletSetup, useResendBill } from './useOutletSetup';

/**
 * The pop-up when the app opens on an outlet whose services are paused for an unpaid bill, or
 * that has been warned they will be (owner, 17 Dec 2026). It says what happened in plain
 * words, that the app keeps working, and gives one button: get the bill on WhatsApp.
 *
 * READ-ONLY ABOUT MONEY, like the bill strip (ADR 0022 §1): no amount, no link, no "pay on
 * the website". The button asks the server to send the bill OUTSIDE the app and the pop-up
 * then says where it went. It can be closed; it comes back the next time the app is opened,
 * and the same words stay in the chat. A manager reads it without the button.
 */
export function BillModalGate() {
  const role = useAuthStore((s) => s.user?.role);
  const dealer = role === 'dealer-owner' || role === 'dealer-staff';
  const q = useOutletSetup({ enabled: dealer });
  const state = billState(q.data);
  const [closedKey, setClosedKey] = React.useState<string | null>(null);
  if (!dealer || !q.data || !state) return null;
  const key = billModalKey(state);
  if (closedKey === key || readClosed(key)) return null;
  return (
    <BillModal
      state={state}
      view={q.data}
      onClose={() => {
        writeClosed(key);
        setClosedKey(key);
      }}
    />
  );
}

export function BillModal({ state, view, onClose }: { state: NonNullable<BillState>; view: OutletSetupView; onClose: () => void }) {
  const t = useT();
  const lang = useLang();
  const send = useResendBill();
  const panelRef = useDialog(onClose);
  const [said, setSaid] = React.useState<string | null>(null);

  const paused = state.kind === 'paused';
  const owner = view.canEdit;
  const sendable = owner && showSendAgain(view, isNativeShell());
  const nextAt = (view.openBill?.resend ?? view.payment.resend)?.nextAt ?? null;
  const waiting = nextAt !== null && new Date(nextAt).getTime() > Date.now();
  const Icon = paused ? PauseCircle : Clock3;
  const title = t(paused ? 'billModal.pausedTitle' : 'billModal.noticeTitle');
  const body = paused
    ? t('billModal.pausedBody')
    : t('billModal.noticeBody', { date: formatDay(state.payBy, lang) ?? state.payBy });

  const press = () =>
    send.mutate(undefined, {
      onSuccess: (r) => setSaid(sentWords(t, r)),
      onError: (err) =>
        setSaid(err instanceof ApiError && err.status === 429 ? t('billBanner.sentJustNow') : t('billBanner.failed')),
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5" data-bill-modal={state.kind}>
      <button type="button" aria-label={t('common.dismiss')} tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-black/45" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl bg-surface px-5 pb-5 pt-6 text-center shadow-lg outline-none animate-in"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('billModal.close')}
          className="absolute end-2 top-2 flex size-10 items-center justify-center rounded-full text-text-muted active:bg-surface-2"
        >
          <X width={20} strokeWidth={1.75} aria-hidden />
        </button>
        <span
          className={cn(
            'flex size-16 items-center justify-center rounded-full',
            paused ? 'bg-warning-soft text-warning-strong' : 'bg-warning-soft text-warning-strong',
          )}
          aria-hidden
        >
          <Icon width={34} strokeWidth={1.75} />
        </span>
        <h2 className="text-heading text-text">{title}</h2>
        <p className="text-body text-text-muted" aria-live="polite">
          {said ?? body}
        </p>
        {!owner ? <p className="text-body font-medium text-text">{t('billModal.managerHint')}</p> : null}
        <div className="mt-1 flex w-full flex-col gap-2">
          {sendable && !said ? (
            <Button fullWidth loading={send.isPending} disabled={waiting} onClick={press}>
              {waiting ? t('billBanner.sentJustNow') : t('billModal.cta')}
            </Button>
          ) : null}
          <Button fullWidth variant="ghost" onClick={onClose}>
            {said || !sendable ? t('billModal.close') : t('billModal.later')}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Browser storage can be missing or throw (a private window, cleared data): then the pop-up
// simply shows again, which is the safe side.
function readClosed(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}
function writeClosed(key: string): void {
  try {
    window.sessionStorage.setItem(key, '1');
  } catch {
    /* closed for this visit only */
  }
}
