import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import type { KindTile } from '@/features/reports/types';
import { useLangStore } from '@/store/lang';
import { renderWithProviders } from '@/test/utils';
import type { TodayReport } from '@dk/shared/types';

import { PumpTile, TILE_LINES_MAX, tileIsWide, tileLines } from './PumpTile';
import { TILE_SLOTS, type TileItem } from './todayView';

const slot = (id: string) => TILE_SLOTS.find((s) => s.id === id)!;

function item(id: string, kind: TileItem['kind'], tile: KindTile): TileItem {
  return {
    slot: slot(id),
    kind,
    tile,
    day: '2026-11-26',
    report: { messageId: `m-${id}`, conversationId: 'c1', kind, sentAt: '2026-11-26T01:00:00.000Z' } as TodayReport,
  };
}

describe('tileLines', () => {
  it('cuts a sub at its dots so each fact has a line', () => {
    expect(tileLines({ value: '₹1,24,000', sub: 'by 27 Nov · 3 days left' })).toEqual(['by 27 Nov', '3 days left']);
  });

  it('prefers the kind\'s own lines, and an empty list means no lines', () => {
    expect(tileLines({ value: 'x', sub: 'a · b', lines: ['only this'] })).toEqual(['only this']);
    expect(tileLines({ value: 'x', sub: 'a · b', lines: [] })).toEqual([]);
  });

  it('shows no more than the cap, and never an empty line', () => {
    const many = { value: 'x', sub: 'a · b · · c · d · e' };
    expect(tileLines(many)).toHaveLength(TILE_LINES_MAX);
    expect(tileLines(many)).not.toContain('');
    expect(tileLines({ value: 'x' })).toEqual([]);
  });
});

describe('tileIsWide', () => {
  it('is wide for a wide slot, or for a ledger of two or more rows, and not for one row', () => {
    const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `F${i}`, value: '1 L' }));
    expect(tileIsWide({ slot: slot('sales'), tile: { value: 'x' } })).toBe(true);
    expect(tileIsWide({ slot: slot('stock'), tile: { value: 'x', rows: rows(2) } })).toBe(true);
    expect(tileIsWide({ slot: slot('stock'), tile: { value: 'x', rows: rows(1) } })).toBe(false);
    expect(tileIsWide({ slot: slot('stock'), tile: { value: 'x' } })).toBe(false);
  });
});

describe('PumpTile', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en', explicit: true }));

  it('draws a ledger: one row per fuel with the figure beside the name, then the small facts', () => {
    const tile: KindTile = {
      value: 'Petrol 4,744 L · Diesel 14,920 L',
      sub: 'Old reading · Read 6:00 am',
      status: 'attention',
      rows: [
        { label: 'Petrol', value: '4,744 L' },
        { label: 'Diesel', value: '14,920 L', hint: 'low' },
      ],
      lines: ['Old reading · Read 6:00 am', '1 tank not reading'],
    };
    const { container } = renderWithProviders(<ul><PumpTile item={item('stock', 'stock_check', tile)} today="2026-11-26" onOpen={() => {}} /></ul>);
    const rows = container.querySelectorAll('[data-tile-row]');
    expect(rows).toHaveLength(2);
    expect(within(rows[1] as HTMLElement).getByText('Diesel')).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText('14,920 L')).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText('low')).toBeTruthy();
    const lines = container.querySelector('[data-tile-lines]')!;
    expect(lines.children).toHaveLength(2);
    // Two or more rows take the full width.
    expect(container.querySelector('li')!.className).toContain('col-span-full');
    // The big single value is gone: the figures are the rows.
    expect(container.querySelector('[data-tile-value]')).toBeNull();
    expect(screen.getByText('Needs a look')).toBeTruthy();
  });

  it('draws one row as a small name over its big figure, in a half-width tile', () => {
    const tile: KindTile = { value: 'Diesel +908 L', status: 'problem', rows: [{ label: 'Diesel', value: '+908 L', hint: 'Over' }] };
    const { container } = renderWithProviders(<ul><PumpTile item={item('variation', 'dsr_variation', tile)} today="2026-11-26" onOpen={() => {}} /></ul>);
    expect(screen.getByText('Diesel · Over')).toBeTruthy();
    expect(container.querySelector('[data-tile-value]')!.textContent).toBe('+908 L');
    expect(container.querySelector('li')!.className).not.toContain('col-span-full');
  });

  it('on an Urdu page keeps each figure and English line in its own order, and draws no direction anywhere else', () => {
    const ledger: KindTile = {
      value: 'x',
      status: 'attention',
      rows: [
        { label: 'ڈیزل', value: '10,430 L', hint: '+6%' },
        { label: 'پیٹرول', value: '4,210 L', hint: '−4%' },
      ],
      lines: ['1 tank not reading', 'آج پڑھا گیا'],
    };
    const figure: KindTile = { value: 'x', status: 'problem', rows: [{ label: 'ڈیزل', value: '−520 L', hint: 'کم' }] };
    const draw = () => {
      const a = renderWithProviders(<ul><PumpTile item={item('stock', 'stock_check', ledger)} today="2026-11-26" onOpen={() => {}} /></ul>);
      const b = renderWithProviders(<ul><PumpTile item={item('variation', 'dsr_variation', figure)} today="2026-11-26" onOpen={() => {}} /></ul>);
      return { a: a.container, b: b.container, done: () => { a.unmount(); b.unmount(); } };
    };

    useLangStore.setState({ lang: 'ur', explicit: true });
    let { a, b, done } = draw();
    // Each figure, hint and English line is an inner left-to-right run; the boxes keep the tile's alignment.
    const ltr = (el: Element) => el.querySelector('bdi')?.getAttribute('dir') ?? null;
    expect([...a.querySelectorAll('[data-tile-row-value]')].map(ltr)).toEqual(['ltr', 'ltr']);
    expect(within(a.querySelectorAll('[data-tile-row]')[0] as HTMLElement).getByText('+6%').tagName).toBe('BDI');
    const lines = [...a.querySelector('[data-tile-lines]')!.children];
    expect(lines.map(ltr)).toEqual(['ltr', null]);
    expect(a.querySelectorAll('[dir]:not(bdi)')).toHaveLength(0);
    expect(b.querySelector('[data-tile-value]')!.getAttribute('dir')).toBeNull();
    expect(ltr(b.querySelector('[data-tile-value]')!)).toBe('ltr');
    expect(b.querySelector('[data-tile-value]')!.textContent).toBe('−520 L');
    done();

    for (const lang of ['en', 'hi'] as const) {
      useLangStore.setState({ lang, explicit: true });
      ({ a, b, done } = draw());
      expect(a.querySelectorAll('[dir], bdi')).toHaveLength(0);
      expect(b.querySelectorAll('[dir], bdi')).toHaveLength(0);
      done();
    }
  });

  it('puts the facts of a plain tile on separate lines and keeps its spoken label whole', () => {
    const tile: KindTile = { value: '₹23,46,861.82', sub: 'by 30 Nov · 3 days left', status: 'attention' };
    const { container } = renderWithProviders(<ul><PumpTile item={item('dues', 'credit_dod', tile)} today="2026-11-26" onOpen={() => {}} /></ul>);
    expect(container.querySelector('[data-tile-lines]')!.children).toHaveLength(2);
    expect(screen.getByRole('button').getAttribute('aria-label')).toContain('by 30 Nov · 3 days left');
  });
});
