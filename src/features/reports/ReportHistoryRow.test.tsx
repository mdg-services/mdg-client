import { beforeEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';
import { renderWithProviders } from '@/test/utils';
import type { TodayReport } from '@dk/shared/types';

import { ReportHistoryRow } from './ReportHistoryRow';

const LRI = '⁦';
const PDI = '⁩';

// A report with no snapshot reads its sent headline, so the row shows exactly these words.
const row = (headline: string) => ({
  report: { messageId: 'm1', conversationId: 'c1', kind: 'dsr_variation', sentAt: '2026-11-26T10:30:00.000Z', headline, status: 'problem' } as TodayReport,
  replaced: false,
  corrected: false,
  picture: false,
});

const summary = (c: HTMLElement) => c.querySelector('[data-testid="report-history-row"] > span > span:nth-child(2)')!;

describe('ReportHistoryRow', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en', explicit: true }));

  it('on an Urdu page keeps a figure in an Urdu summary, and the time, in their own order', () => {
    useLangStore.setState({ lang: 'ur', explicit: true });
    const { container } = renderWithProviders(<ul><ReportHistoryRow row={row('ڈیزل −520 L (کم)')} onOpen={() => {}} /></ul>);
    expect(summary(container).textContent).toBe(`ڈیزل ${LRI}−520 L${PDI} (کم)`);
    expect(summary(container).getAttribute('dir')).toBeNull();
    expect(container.querySelector('.tabular-nums')!.getAttribute('dir')).toBe('ltr');
  });

  it('on an Urdu page an English headline is wrapped whole and the block takes no direction of its own, so it sits on the same side as its Urdu neighbours', () => {
    useLangStore.setState({ lang: 'ur', explicit: true });
    const { container } = renderWithProviders(<ul><ReportHistoryRow row={row('We submitted this to IndianOil. Nothing to do.')} onOpen={() => {}} /></ul>);
    expect(summary(container).textContent).toBe(`${LRI}We submitted this to IndianOil. Nothing to do.${PDI}`);
    expect(summary(container).getAttribute('dir')).toBeNull();
  });

  it('draws the same words and no direction on any other page', () => {
    const { container } = renderWithProviders(<ul><ReportHistoryRow row={row('Diesel −520 L (short)')} onOpen={() => {}} /></ul>);
    expect(summary(container).textContent).toBe('Diesel −520 L (short)');
    expect(container.querySelectorAll('[dir]')).toHaveLength(0);
  });
});
