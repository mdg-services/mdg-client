import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api';
import { useLangStore } from '@/store/lang';

import { NetworkStrip } from './NetworkStrip';
import { resetReachForTest, watchReach } from './network';

function renderStrip(client = new QueryClient()) {
  return render(
    <QueryClientProvider client={client}>
      <NetworkStrip />
    </QueryClientProvider>,
  );
}

describe('the line at the top while there is no internet', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en', explicit: true }));
  afterEach(() => {
    act(() => onlineManager.setOnline(true));
    vi.useRealTimers();
  });

  it('is not there while the phone is online', () => {
    renderStrip();
    expect(screen.queryByTestId('network-strip')).toBeNull();
  });

  it('says there is no internet and when the saved copy is from', () => {
    const client = new QueryClient();
    client.setQueryData(['today-feed'], { rows: [] }, { updatedAt: new Date().setHours(16, 2, 0, 0) });
    renderStrip(client);
    act(() => onlineManager.setOnline(false));
    expect(screen.getByTestId('network-strip')).toHaveTextContent('No internet. Last updated 4:02 pm.');
  });

  it('says "Updating…" when the internet is back, then goes', () => {
    vi.useFakeTimers();
    renderStrip();
    act(() => onlineManager.setOnline(false));
    act(() => onlineManager.setOnline(true));
    expect(screen.getByTestId('network-strip')).toHaveTextContent('Back online. Updating…');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByTestId('network-strip')).toBeNull();
  });

  it('speaks Hindi to a Hindi reader', () => {
    useLangStore.setState({ lang: 'hi', explicit: true });
    renderStrip();
    act(() => onlineManager.setOnline(false));
    expect(screen.getByTestId('network-strip')).toHaveTextContent('इंटरनेट नहीं है। जो सेव है वही दिख रहा है।');
  });
});

describe('a Wi-Fi with no internet behind it', () => {
  afterEach(() => resetReachForTest());

  it('counts as no internet once an ask fails for want of a connection, until one gets through', async () => {
    useLangStore.setState({ lang: 'en', explicit: true });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    watchReach(client);
    renderStrip(client);
    await act(async () => {
      await client.fetchQuery({ queryKey: ['today-feed'], queryFn: () => Promise.reject(new ApiError(0, 'NETWORK_ERROR', 'Failed to fetch')) }).catch(() => {});
    });
    expect(screen.getByTestId('network-strip')).toHaveAttribute('data-state', 'offline');
    await act(async () => {
      await client.fetchQuery({ queryKey: ['today-feed'], queryFn: () => Promise.resolve({ rows: [] }) });
    });
    expect(screen.getByTestId('network-strip')).toHaveAttribute('data-state', 'updating');
  });

  it('does not count a refusal from the server as no internet', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    watchReach(client);
    renderStrip(client);
    await act(async () => {
      await client.fetchQuery({ queryKey: ['me'], queryFn: () => Promise.reject(new ApiError(500, 'SERVER', 'boom')) }).catch(() => {});
    });
    expect(screen.queryByTestId('network-strip')).toBeNull();
  });
});
