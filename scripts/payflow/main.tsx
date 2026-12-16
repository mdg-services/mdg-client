/**
 * The payment flow's screens with fixed data, for pictures (scripts/payflowShots.mjs). Not part
 * of the app: built on its own by vite.payflow.config.ts. It draws the REAL components — the
 * bill-details card, the bill card, the bill strip and the paused notice — fed from a seeded
 * query cache, so what is photographed is what a dealer's phone draws.
 *
 * ?step=billing|billed|days|lastday|overdue|month2|paused|paused-manager   &lang=en|hi|hl
 * &press=1  taps the "Send my bill" button once on load (the mocked server says it went)
 */
import '@/index.css';
import '@/styles/statusBar.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

import { BillDueBanner } from '@/features/setup/BillDueBanner';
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
    case 'paused':
    case 'paused-manager':
      return {
        ...bill(day(-5), 'later'),
        stage: 'live',
        payment: { ...base.payment, state: 'paid', dueOn: null, paidOn: day(-35), resend: null },
        paused: { since: new Date().toISOString() },
        canEdit: step === 'paused',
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
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <div style={{ width: 390, minHeight: 330, background: 'var(--color-wa-bg, #f4efe7)', display: 'flex', flexDirection: 'column' }}>
          <PausedNotice />
          <BillDueBanner />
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
      const b = [...document.querySelectorAll('button')].find((x) => /Send my bill|Bill bhejiye|बिल भेजें/.test(x.textContent ?? ''));
      b?.click();
    }, 400);
  }
  window.setTimeout(() => { document.documentElement.dataset.ready = 'true'; }, params.get('press') ? 900 : 300);
}

void start();
