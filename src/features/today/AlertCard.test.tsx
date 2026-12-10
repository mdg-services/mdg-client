import { beforeEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';
import { renderWithProviders } from '@/test/utils';
import type { TodayReport } from '@dk/shared/types';

import { AlertCard } from './AlertCard';
import type { AlertItem } from './todayModel';

const alert = (headline: string, line: string): AlertItem => ({
  report: { messageId: 'm1', conversationId: 'c1', kind: 'dsr_variation', sentAt: '2026-11-26T01:00:00.000Z' } as TodayReport,
  headline,
  line,
  severity: 'problem',
  weight: 0,
  fromWords: false,
});

describe('AlertCard', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en', explicit: true }));

  it('on an Urdu page sets an English line left to right, so its full stop stays at its end', () => {
    useLangStore.setState({ lang: 'ur', explicit: true });
    const { container } = renderWithProviders(
      <ul><AlertCard item={alert('اسٹاک حد سے کم ہے', 'Your stock is 100 L below the permitted limit. You may be asked to explain.')} onOpen={() => {}} /></ul>,
    );
    const [, headline, line] = [...container.querySelectorAll('p')];
    expect(headline!.querySelector('bdi')).toBeNull();
    expect(line!.getAttribute('dir')).toBeNull(); // the card keeps its alignment
    expect(line!.querySelector('bdi')!.getAttribute('dir')).toBe('ltr');
    expect(line!.querySelector('bdi')!.textContent).toBe('Your stock is 100 L below the permitted limit. You may be asked to explain.');
  });

  it('draws no direction on any other page', () => {
    const { container } = renderWithProviders(
      <ul><AlertCard item={alert('Stock below the limit', 'Your stock is 100 L below the permitted limit.')} onOpen={() => {}} /></ul>,
    );
    expect(container.querySelectorAll('[dir], bdi')).toHaveLength(0);
  });
});
