import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MessageBubble } from '@/features/chat/MessageBubble';
import type { ApiError } from '@/lib/api';
import { useLangStore } from '@/store/lang';
import { makeMessage, renderWithProviders, signIn } from '@/test/utils';
import type { DsrMonthTotalSaveResult, DsrMonthTotalView } from '@dk/shared/types';

const h = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api', async (orig) => ({
  ...(await orig<{ ApiError: typeof ApiError }>()),
  api: { get: h.get, put: h.put },
}));

const PATH = '/v1/me/dsr-month-total';

function view(over: Partial<DsrMonthTotalView> = {}): DsrMonthTotalView {
  return {
    month: '2026-11',
    title: { en: "This month's earlier sales" },
    intro: { en: 'Our DSR starts on 20 Nov.' },
    fuels: [
      { key: 'MS', label: { en: 'PETROL' }, through: '2026-11-19', throughLabel: { en: '19 Nov' }, value: null },
      { key: 'HSD', label: { en: 'DIESEL' }, through: '2026-11-19', throughLabel: { en: '19 Nov' }, value: null },
    ],
    complete: false,
    open: true,
    closedNote: { en: 'The month has changed.' },
    canEdit: true,
    ...over,
  };
}

beforeEach(() => {
  useLangStore.setState({ lang: 'en', explicit: false });
  signIn({ role: 'dealer-owner', dealerId: 'd1' });
  h.get.mockReset();
  h.put.mockReset();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function render(v: DsrMonthTotalView) {
  h.get.mockResolvedValue(v);
  const message = makeMessage({
    id: 'mt-msg',
    senderId: 'system-user',
    senderRole: 'admin',
    senderName: 'MDG',
    system: true,
    body: "This month's total does not include the days before our first report.",
    dsrMonthTotal: {},
  });
  return renderWithProviders(<MessageBubble message={message} mine={false} />);
}

describe('the month total box', () => {
  it('asks per fuel and saves only when every fuel has a figure', async () => {
    render(view());
    const petrol = await screen.findByLabelText('PETROL · 19 Nov');
    const diesel = screen.getByLabelText('DIESEL · 19 Nov');
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();

    fireEvent.change(petrol, { target: { value: '18500' } });
    expect(save).toBeDisabled();
    fireEvent.change(diesel, { target: { value: '42000' } });
    expect(save).toBeEnabled();

    const done: DsrMonthTotalSaveResult = {
      saved: true,
      view: view({
        complete: true,
        fuels: view().fuels.map((f) => ({ ...f, value: f.key === 'MS' ? 18500 : 42000 })),
      }),
    };
    h.put.mockResolvedValue(done);
    fireEvent.click(save);
    await waitFor(() => expect(h.put).toHaveBeenCalledWith(PATH, { values: { MS: 18500, HSD: 42000 } }));
    expect(await screen.findByText('18,500 L')).toBeInTheDocument();
    expect(screen.getByText('42,000 L')).toBeInTheDocument();
  });

  it('puts a doubted figure back once, and sends it again on "yes, this is right"', async () => {
    render(view({ fuels: [view().fuels[0]!] }));
    fireEvent.change(await screen.findByLabelText('PETROL · 19 Nov'), { target: { value: '900000' } });
    h.put.mockResolvedValueOnce({
      saved: false,
      view: view({ fuels: [view().fuels[0]!] }),
      doubts: [{ key: 'MS', words: { en: 'PETROL: 9,00,000 L looks far too high.' } }],
      confirmLabel: { en: 'Yes, this is right' },
    } satisfies DsrMonthTotalSaveResult);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('PETROL: 9,00,000 L looks far too high.')).toBeInTheDocument();

    h.put.mockResolvedValueOnce({
      saved: true,
      view: view({ complete: true, fuels: [{ ...view().fuels[0]!, value: 900000 }] }),
    } satisfies DsrMonthTotalSaveResult);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, this is right' }));
    await waitFor(() =>
      expect(h.put).toHaveBeenLastCalledWith(PATH, { values: { MS: 900000 }, confirm: true }),
    );
  });

  it('only says so once the month is over', async () => {
    render(view({ open: false, fuels: [] }));
    expect(await screen.findByText('The month has changed.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  });
});
