import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { OutletSetupView } from '@dk/shared/types';

let current: OutletSetupView | undefined;
const mutate = vi.fn();
vi.mock('./useOutletSetup', () => ({
  useOutletSetup: () => ({ data: current }),
  useResendBill: () => ({ mutate, isPending: false }),
}));

import { useLangStore } from '@/store/lang';

import { PausedNotice } from './PausedNotice';

function view(over: Partial<OutletSetupView> = {}): OutletSetupView {
  return {
    active: false,
    stage: 'live',
    waitingOn: 'none',
    strip: [],
    company: 'iocl',
    companySavedBy: 'dealer',
    billing: null,
    billingSavedBy: null,
    billingPrefill: { name: null, stateCode: null, gstin: null },
    payment: { state: 'paid', amountPaise: 354000, dueOn: null, paidOn: '2026-11-01', paymentId: 'p1' },
    openBill: {
      paymentId: 'm2',
      amountPaise: 354000,
      dueOn: '2026-12-01',
      month: 'later',
      resend: { inApp: true, nextAt: null, sms: false },
    },
    paused: { since: '2026-12-10T00:00:00Z' },
    loginsNeeded: [],
    canEdit: true,
    ...over,
  } as OutletSetupView;
}

function renderIt() {
  return render(<PausedNotice />);
}

beforeEach(() => {
  useLangStore.setState({ lang: 'en', explicit: false });
  mutate.mockReset();
});

describe('PausedNotice', () => {
  it('says the services are paused and sends the bill outside the app on one tap', async () => {
    current = view();
    mutate.mockImplementation((_v: unknown, o: { onSuccess: (r: unknown) => void }) =>
      o.onSuccess({ whatsapp: true, sms: true, email: false, nextAt: '2026-12-15T10:02:00Z' }),
    );
    renderIt();
    expect(screen.getByText('Your services are paused')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Get my bill on WhatsApp' }));
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Sent on WhatsApp and SMS/)).toBeInTheDocument();
  });

  it('never shows an amount or a link', () => {
    current = view();
    const { container } = renderIt();
    expect(container.textContent).not.toMatch(/₹|3,540|http/);
    expect(container.querySelector('a')).toBeNull();
  });

  it('tells a manager to ask the owner, without the button', () => {
    current = view({ canEdit: false });
    renderIt();
    expect(screen.getByText(/tell the owner/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Get my bill on WhatsApp' })).toBeNull();
  });

  it('warns before the pause with the last day to pay, and offers the same button', async () => {
    current = view({ paused: null, pauseNotice: { payBy: '2026-12-20' } });
    mutate.mockImplementation((_v: unknown, o: { onSuccess: (r: unknown) => void }) =>
      o.onSuccess({ whatsapp: true, sms: true, email: false, nextAt: '2026-12-17T10:02:00Z' }),
    );
    renderIt();
    expect(screen.getByText('Please pay your pending bill')).toBeInTheDocument();
    expect(screen.getByText(/by 20 December/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Get my bill on WhatsApp' }));
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('shows nothing when the services are running', () => {
    current = view({ paused: null });
    const { container } = renderIt();
    expect(container.querySelector('[data-paused-notice]')).toBeNull();
  });
});
