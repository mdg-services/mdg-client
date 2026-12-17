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

import { useAuthStore } from '@/store/auth';
import { useLangStore } from '@/store/lang';

import { BillModalGate } from './BillModal';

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
    openBill: { paymentId: 'm2', amountPaise: 354000, dueOn: '2026-12-01', month: 'later', resend: { inApp: true, nextAt: null, sms: false } },
    paused: { since: '2026-12-10T00:00:00Z' },
    pauseNotice: null,
    loginsNeeded: [],
    canEdit: true,
    ...over,
  } as OutletSetupView;
}

beforeEach(() => {
  useLangStore.setState({ lang: 'en', explicit: false });
  useAuthStore.setState({ token: 'x', user: { role: 'dealer-owner' } as never });
  window.sessionStorage.clear();
  mutate.mockReset();
});

describe('BillModalGate', () => {
  it('opens on a paused outlet, with the one button, and says where the bill went', async () => {
    current = view();
    mutate.mockImplementation((_v: unknown, o: { onSuccess: (r: unknown) => void }) =>
      o.onSuccess({ whatsapp: true, sms: false, email: false, nextAt: '2026-12-17T10:02:00Z' }),
    );
    render(<BillModalGate />);
    expect(screen.getByRole('dialog', { name: 'Your services are paused' })).toBeInTheDocument();
    expect(screen.getByText(/bill has expired/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Get my bill on WhatsApp' }));
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Sent on WhatsApp/)).toBeInTheDocument();
  });

  it('never shows an amount or a link', () => {
    current = view();
    const { container } = render(<BillModalGate />);
    expect(container.textContent).not.toMatch(/₹|3,540|http/);
    expect(container.querySelector('a')).toBeNull();
  });

  it('can be closed, and stays closed for this open of the app', async () => {
    current = view();
    const { rerender } = render(<BillModalGate />);
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<BillModalGate />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('warns before the pause with the last day to pay', () => {
    current = view({ paused: null, pauseNotice: { payBy: '2026-12-20' } });
    render(<BillModalGate />);
    expect(screen.getByRole('dialog', { name: 'Please pay your pending bill' })).toBeInTheDocument();
    expect(screen.getByText(/by 20 December/)).toBeInTheDocument();
  });

  it('tells a manager to ask the owner, without the button', () => {
    current = view({ canEdit: false });
    useAuthStore.setState({ token: 'x', user: { role: 'dealer-staff' } as never });
    render(<BillModalGate />);
    expect(screen.getByText('Please tell the owner.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Get my bill on WhatsApp' })).toBeNull();
  });

  it('shows nothing when the services run, or for an outlet served free', () => {
    current = view({ paused: null, pauseNotice: null });
    const { container } = render(<BillModalGate />);
    expect(container.querySelector('[data-bill-modal]')).toBeNull();
  });
});
