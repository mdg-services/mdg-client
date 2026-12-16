import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { useAuthStore } from '@/store/auth';
import { useLangStore } from '@/store/lang';
import type { ReportDetail, TankHisaabData, TodayReport } from '@dk/shared/types';

import { reportHistoryKey } from '../useReportHistory';

import { HisaabPeriod, HisaabTanks, resultsAround } from './_hisaabTanks';

function result(id: string, tankNo: number, to: string, over: Partial<TankHisaabData> = {}, sentAt = `${to}T20:00:00.000Z`): ReportDetail {
  const data = {
    kind: 'tank_hisaab', v: 1, cycleId: id, tankNo, fuelKey: tankNo === 5 ? 'MS' : 'HSD', verdict: 'ok', outletCode: '1E', capturedAt: sentAt,
    from: { at: '2026-12-01T06:00:00.000Z', litres: 1000 }, to: { at: `${to}T06:00:00.000Z`, litres: 1000 }, tankers: [], droppedTankers: 0, nozzles: [],
    invoicedL: 0, soldL: 0, testL: 0, expectedL: 0, shortL: 10, allowedL: 60, ...over,
  } as TankHisaabData;
  return { id: `m-${id}`, kind: 'tank_hisaab', status: 'ok', sentAt, headline: '', attachments: [], conversationId: 'c', messageId: `m-${id}`, data, live: {} } as unknown as ReportDetail;
}

const Where = () => <output data-testid="where">{useLocation().pathname}</output>;

function show(open: ReportDetail, sent: TodayReport[], what: 'tanks' | 'period') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(reportHistoryKey(['tank_hisaab']), { pages: [{ items: sent }], pageParams: [undefined] });
  const Part = what === 'tanks' ? HisaabTanks : HisaabPeriod;
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/report/c/${open.messageId}`]}>
        <Routes>
          <Route path="*" element={<><Part report={open} data={open.data as TankHisaabData} lang="en" /><Where /></>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('the other Tank Hisaab reports around the open one', () => {
  // Signed out, so the cached list is used and nothing is fetched.
  beforeEach(() => {
    useAuthStore.setState({ token: null });
    useLangStore.setState({ lang: 'en' });
  });

  it('keeps a corrected result once, as it was last sent, but never swaps the one that is open', () => {
    const first = result('a', 5, '2026-12-10', {}, '2026-12-10T10:00:00.000Z');
    const fixed = { ...result('a', 5, '2026-12-10', { shortL: 0 }, '2026-12-11T10:00:00.000Z'), messageId: 'm-a2' };
    const other = result('b', 6, '2026-12-12');
    expect(resultsAround(other, [first, fixed]).map((r) => r.report.messageId)).toEqual(['m-b', 'm-a2']);
    expect(resultsAround(first, [fixed, other]).map((r) => r.report.messageId)).toEqual(['m-b', 'm-a']);
  });

  it('lists the newest result of each tank, marks the open one, and opens another', () => {
    const open = result('new5', 5, '2026-12-15');
    show(open, [result('old5', 5, '2026-12-10'), result('t6', 6, '2026-12-14', { verdict: 'short', shortL: 91 })], 'tanks');
    const rows = within(screen.getByTestId('hisaab-tanks')).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Tank 5 · Petrol');
    expect(within(rows[0]!).queryByRole('button')).toBeNull();
    expect(rows[1]).toHaveTextContent('−91 LShort');
    fireEvent.click(within(rows[1]!).getByRole('button'));
    expect(screen.getByTestId('where')).toHaveTextContent('/report/c/m-t6');
  });

  it('shows no list when the outlet has one tank to show', () => {
    const open = result('new5', 5, '2026-12-15');
    show(open, [result('old5', 5, '2026-12-10')], 'tanks');
    expect(screen.queryByTestId('hisaab-tanks')).toBeNull();
  });

  it('opens the same tank’s other dates from the pill, and is only a label when there are none', () => {
    const open = result('new5', 5, '2026-12-15');
    const { unmount } = show(open, [result('old5', 5, '2026-12-10'), result('t6', 6, '2026-12-14')], 'period');
    expect(screen.getByTestId('hisaab-period')).toHaveTextContent('1 Dec – 15 Dec');
    const picker = screen.getByRole('combobox', { name: 'Choose other dates' });
    expect(within(picker).getAllByRole('option')).toHaveLength(2);
    fireEvent.change(picker, { target: { value: 'old5' } });
    expect(screen.getByTestId('where')).toHaveTextContent('/report/c/m-old5');
    unmount();
    show(open, [], 'period');
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});
