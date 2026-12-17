/**
 * The payment flow's screens with fixed data, for pictures (scripts/payflowShots.mjs). Not part
 * of the app: built on its own by vite.payflow.config.ts. It draws the REAL components — the
 * bill-details card, the bill card, the bill strip and the paused notice — fed from a seeded
 * query cache, so what is photographed is what a dealer's phone draws.
 *
 * ?step=billing|billed|days|lastday|overdue|month2|paused|paused-manager   &lang=en|hi|hl
 * ?step=modal-paused|modal-notice (the pop-up over the app) | chat-paused|chat-notice (the chat)
 * &press=1  taps the "Send my bill" button once on load (the mocked server says it went)
 */
import '@/index.css';
import '@/styles/statusBar.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

import { BillDueBanner } from '@/features/setup/BillDueBanner';
import { BillModalGate } from '@/features/setup/BillModal';
import { BillingCard } from '@/features/setup/BillingCard';
import { PausedNotice } from '@/features/setup/PausedNotice';
import { PaymentCard } from '@/features/setup/PaymentCard';
import { outletSetupKey } from '@/features/setup/useOutletSetup';
import { istToday } from '@/features/setup/cardView';
import { api } from '@/lib/api';
import { loadCatalog } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth';
import { useLangStore, type Lang } from '@/store/lang';
import type { OutletSetupView } from '@dk/shared/types';

const day = (add: number) => {
  const [y, m, d] = istToday().split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + add)).toISOString().slice(0, 10);
};

const base: OutletSetupView = {
  active: true,
  stage: 'logins',
  waitingOn: 'dealer',
  strip: [],
  company: 'iocl',
  companySavedBy: 'dealer',
  billing: { name: 'Shiv Fuels', address: '12 Station Road, Rewari', stateCode: '06', gstin: null },
  billingSavedBy: 'dealer',
  billingPrefill: { name: 'Shiv Fuels', stateCode: '06', gstin: null },
  payment: { state: 'sent', amountPaise: 354000, dueOn: day(7), paidOn: null, paymentId: 'p1', resend: { inApp: true, nextAt: null, sms: true } },
  openBill: { paymentId: 'p1', amountPaise: 354000, dueOn: day(7), month: 'first', resend: { inApp: true, nextAt: null, sms: true } },
  paused: null,
  loginsNeeded: [],
  inspectionReportOwed: false,
  canEdit: true,
};

function viewFor(step: string): OutletSetupView {
  const bill = (dueOn: string, month: 'first' | 'later' = 'first') => ({
    ...base,
    payment: { ...base.payment, dueOn },
    openBill: { paymentId: 'p1', amountPaise: 354000, dueOn, month, resend: { inApp: true, nextAt: null, sms: month === 'first' } },
  });
  switch (step) {
    case 'billing':
      return { ...base, stage: 'billing', billing: null, payment: { ...base.payment, state: 'not_sent', amountPaise: null, dueOn: null, paymentId: null, resend: null }, openBill: null };
    case 'billed':
      return bill(day(7));
    case 'days':
      return bill(day(5));
    case 'lastday':
      return bill(day(0));
    case 'overdue':
      return bill(day(-1));
    case 'month2':
      return { ...bill(day(4), 'later'), stage: 'live', payment: { ...base.payment, state: 'paid', dueOn: null, paidOn: day(-26), resend: null } };
    case 'modal-notice':
    case 'chat-notice':
      return { ...bill(day(-17), 'later'), stage: 'live', payment: { ...base.payment, state: 'paid', dueOn: null, paidOn: day(-47), resend: null }, pauseNotice: { payBy: day(2) } };
    case 'modal-paused':
    case 'chat-paused':
    case 'paused':
    case 'paused-manager':
      return {
        ...bill(day(-5), 'later'),
        stage: 'live',
        payment: { ...base.payment, state: 'paid', dueOn: null, paidOn: day(-35), resend: null },
        paused: { since: new Date().toISOString() },
        canEdit: step !== 'paused-manager',
      };
    default:
      return base;
  }
}

async function start() {
  const params = new URLSearchParams(window.location.search);
  const lang = (params.get('lang') ?? 'en') as Lang;
  const step = params.get('step') ?? 'billed';
  useLangStore.setState({ lang, explicit: true });
  useAuthStore.setState({ token: 'x', user: { role: step === 'paused-manager' ? 'dealer-staff' : 'dealer-owner' } as never });
  await loadCatalog(lang);
  const view = viewFor(step);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity, refetchOnWindowFocus: false } } });
  client.setQueryData(outletSetupKey, view);
  // The server's answer to "Send my bill": the bill went to WhatsApp and SMS.
  (api as { post: unknown }).post = async () => ({ whatsapp: true, sms: view.openBill?.month !== 'later', email: false, nextAt: new Date(Date.now() + 120_000).toISOString() });

  const card = step === 'billing' ? <BillingCard view={view} /> : step === 'billed' ? <PaymentCard view={view} /> : null;
  const isModal = step.startsWith('modal-');
  const isChat = step.startsWith('chat-');
  // The exact lines the server posts into the owners' chat (autoPause.ts).
  const noticeLine: Record<string, string> = {
    en: `Your Dealer's Kavach bill is pending. Please pay it by ${new Date(day(2)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}, otherwise your services will pause. To get the bill on WhatsApp, tap "Get my bill on WhatsApp" at the top.`,
    hi: 'आपका Dealer\'s Kavach बिल बाकी है। कृपया 19 दिसंबर तक भर दीजिए, नहीं तो आपकी सेवाएँ रुक जाएँगी। बिल WhatsApp पर चाहिए तो ऊपर "बिल WhatsApp पर पाएँ" दबाइए।',
  };
  const pausedLine: Record<string, string> = {
    en: 'Your bill was not paid, so your services are paused. They start again as soon as it is paid. To get the bill on WhatsApp, tap "Get my bill on WhatsApp" at the top.',
    hi: 'आपका बिल नहीं भरा गया, इसलिए आपकी सेवाएँ रुकी हुई हैं। बिल भरते ही ये फिर शुरू हो जाएँगी। बिल WhatsApp पर चाहिए तो ऊपर "बिल WhatsApp पर पाएँ" दबाइए।',
  };
  const bubble = (text: string, mine = false, system = false) => (
    <div style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', background: mine ? '#d9fdd3' : '#fff', borderRadius: 12, padding: '8px 11px', margin: '4px 12px', boxShadow: '0 1px 1px #0001', fontSize: 15, lineHeight: 1.35 }}>
      {system ? <div style={{ fontSize: 12, fontWeight: 600, color: '#0a7d6c', marginBottom: 2 }}>MDG</div> : null}
      {text}
    </div>
  );
  const frameH = isModal || isChat ? 760 : 330;
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <div style={{ width: 390, minHeight: frameH, background: 'var(--color-wa-bg, #f4efe7)', display: 'flex', flexDirection: 'column' }}>
          {isModal || isChat ? (
            <div style={{ background: '#fff', padding: '14px 16px', fontSize: 18, fontWeight: 700, borderBottom: '1px solid #0001' }}>
              {isChat ? 'MDG · Owner chat' : 'Namaste, Aryan ji'}
            </div>
          ) : null}
          {isModal ? null : <PausedNotice />}
          {isModal ? null : <BillDueBanner />}
          {isChat ? (
            <div style={{ display: 'flex', flexDirection: 'column', paddingTop: 6 }}>
              {bubble(lang === 'hi' ? 'आज का DSR भेज दिया है।' : 'Today\'s DSR has been sent.', false, true)}
              {bubble(lang === 'hi' ? 'ठीक है, धन्यवाद' : 'Okay, thank you', true)}
              {bubble((step === 'chat-paused' ? pausedLine : noticeLine)[lang === 'hi' ? 'hi' : 'en']!, false, true)}
            </div>
          ) : null}
          {isModal ? (
            <div style={{ padding: 16, opacity: 0.9 }}>
              {['Today', 'Stock', 'Credit & DOD'].map((x) => (
                <div key={x} style={{ background: '#fff', borderRadius: 16, padding: 18, marginBottom: 12, fontWeight: 600, fontSize: 16 }}>{x}</div>
              ))}
            </div>
          ) : null}
          {isModal ? <BillModalGate /> : null}
          {card ? (
            <div style={{ padding: 12 }}>
              <div className="rounded-2xl bg-wa-in px-3 py-2 shadow-sm" style={{ background: '#fff', borderRadius: 16, padding: '8px 12px' }}>
                {card}
              </div>
            </div>
          ) : null}
        </div>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  if (params.get('press')) {
    window.setTimeout(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /Send my bill|Bill bhejiye|बिल भेजें|Get my bill on WhatsApp|Bill WhatsApp par paayein|बिल WhatsApp पर पाएँ/.test(x.textContent ?? ''));
      b?.click();
    }, 400);
  }
  window.setTimeout(() => { document.documentElement.dataset.ready = 'true'; }, params.get('press') ? 900 : 300);
}

void start();
