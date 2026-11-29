import { cleanup, screen } from '@testing-library/react';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLangStore } from '@/store/lang';
import { renderWithProviders } from '@/test/utils';
import type { KavachDealerView, TodayReport } from '@dk/shared/types';

import tailwindConfig from '../../../tailwind.config';

import { KavachTile } from './KavachTile';
import { GhostTile, PumpTile, TILE_RULE } from './PumpTile';
import { TILE_SLOTS, type TileItem } from './todayView';

/**
 * The thin rule between the tiles of "Your pump today" is drawn by each tile on its own end
 * edge (an inset shadow cannot take logical sides), so it is ONE exported rule that every tile
 * uses: left to right it hangs on the right and bottom edge, right to left on the left and bottom.
 * A tile with its own copy of it would draw its hairline on the wrong side in Urdu.
 */

afterEach(() => cleanup());

beforeEach(() => {
  useLangStore.setState({ lang: 'en', explicit: true });
});

const report: TodayReport = {
  id: 'r1',
  kind: 'dsr_sales',
  status: 'ok',
  sentAt: '2026-11-24T06:00:00.000Z',
  headline: 'Sales 24,330 L',
  attachments: [],
  conversationId: 'c1',
  messageId: 'm1',
};

const item: TileItem = {
  slot: TILE_SLOTS[0]!,
  report,
  kind: 'dsr_sales',
  tile: { value: '24,330 L', sub: 'Yesterday', status: 'ok' },
  day: '2026-11-24',
};

const kavach = { on: true, now: [], waiting: [], done: [], summary: { pct: 82 } } as unknown as KavachDealerView;

describe('the rule between the Today tiles', () => {
  it('hangs on the end edge: right and bottom left to right, left and bottom right to left', () => {
    expect(TILE_RULE.split(' ')).toEqual([
      'shadow-[inset_-1px_-1px_0_var(--color-border)]',
      'rtl:shadow-[inset_1px_-1px_0_var(--color-border)]',
    ]);
  });

  it('is written by Tailwind: the plain rule for every page, the turned-over one only under dir="rtl"', async () => {
    const result = await postcss([
      tailwindcss({ ...tailwindConfig, content: [{ raw: `<i class="${TILE_RULE}"></i>` }] }),
    ]).process('@tailwind utilities;', { from: undefined });
    const rules = new Map<string, string>();
    result.root.walkRules((rule) => {
      rules.set(rule.selector.replace(/\\/g, ''), rule.toString().replace(/\s+/g, ' '));
    });
    const plain = [...rules].find(([sel]) => sel.includes('shadow-[inset_-1px') && !sel.includes('rtl'));
    const turned = [...rules].find(([sel]) => sel.includes('rtl') && sel.includes('shadow-[inset_1px'));
    expect(plain, 'the left-to-right rule is emitted').toBeDefined();
    expect(plain![0]).not.toContain('dir');
    expect(plain![1]).toContain('inset -1px -1px 0 var(--color-border)');
    expect(turned, 'the right-to-left rule is emitted').toBeDefined();
    expect(turned![0]).toContain('[dir="rtl"]');
    expect(turned![1]).toContain('inset 1px -1px 0 var(--color-border)');
  });

  it.each(['ltr', 'rtl'] as const)('every kind of tile carries that one rule (%s page)', (dir) => {
    document.documentElement.dir = dir;
    try {
      renderWithProviders(
        <ul>
          <PumpTile item={item} onOpen={vi.fn()} />
          <GhostTile slot={TILE_SLOTS[1]!} />
          <KavachTile view={kavach} onOpen={vi.fn()} />
        </ul>,
        { withRouter: false },
      );
      const tiles = [
        document.querySelector('[data-tile="sales"]'),
        document.querySelector(`[data-ghost-tile="${TILE_SLOTS[1]!.id}"]`),
        screen.getByText('82%').closest('li'),
      ];
      for (const tile of tiles) {
        expect(tile).not.toBeNull();
        for (const cls of TILE_RULE.split(' ')) expect(tile).toHaveClass(cls);
      }
    } finally {
      document.documentElement.dir = 'ltr';
    }
  });

  it('is written once: no tile file keeps a rule of its own', () => {
    const sources = import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<
      string,
      string
    >;
    const withOwnRule = Object.entries(sources)
      .filter(([file]) => !file.endsWith('.test.tsx'))
      .filter(([, text]) => /shadow-\[inset_/.test(text))
      .map(([file]) => file);
    expect(withOwnRule).toEqual(['./PumpTile.tsx']);
  });
});
