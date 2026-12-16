import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';
import { overlayWord, registerWords } from '@dk/shared';
import type { TankHisaabData } from '@dk/shared/types';

import { words as bn } from '../../../../shared/src/words/bn';

import { HisaabPage, view } from './tank_hisaab';

/** 15E, diesel, 8–9 December 2026, with the end changed per test. */
function data(over: Partial<TankHisaabData> = {}): TankHisaabData {
  return {
    kind: 'tank_hisaab',
    v: 1,
    capturedAt: '2026-12-10T00:00:00.000Z',
    outletCode: '15E',
    cycleId: 'c1',
    tankNo: 2,
    fuelKey: 'HSD',
    verdict: 'ok',
    from: { at: '2026-12-07T19:30:00.000Z', litres: 1055 },
    to: { at: '2026-12-09T13:00:00.000Z', litres: 1939 },
    tankers: [{ at: '2026-12-08T05:30:00.000Z', vehicleNo: 'BR09GC8009', invoiceNo: '7010045406', litres: 13_500 }],
    droppedTankers: 0,
    nozzles: [{ nozzleNo: 8, litres: 9000 }, { nozzleNo: 10, litres: 3575.4 }],
    invoicedL: 13_500,
    soldL: 12_575.4,
    testL: 20,
    expectedL: 1979.6,
    shortL: 40.6,
    allowedL: 61.4,
    ...over,
  };
}

describe('Tank Hisaab', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en' }));

  it('shows the sum line by line, each figure once', () => {
    render(<HisaabPage data={data()} lang="en" />);
    const rows = within(screen.getByTestId('hisaab-sum')).getAllByRole('listitem').map((li) => li.textContent);
    expect(rows).toEqual([
      'Was in the tank8 Dec, 1:00 am1,055 L',
      'Came by tanker+ 13,500 L',
      'Sold from the nozzles− 12,575 L',
      'Should be left1,980 L',
      'Was left9 Dec, 6:30 pm1,939 L',
    ]);
    expect(screen.getByTestId('hisaab-tanker')).toHaveTextContent('BR09GC8009');
  });

  it('says a normal loss is normal, and asks for nothing', () => {
    render(<HisaabPage data={data()} lang="en" />);
    expect(screen.getByTestId('hisaab-big')).toHaveAttribute('data-tone', 'mint');
    expect(screen.getByTestId('hisaab-big')).toHaveTextContent('Only 41 L less, which is normal.');
    expect(screen.queryByTestId('hisaab-tip')).toBeNull();
    expect(view.alert(data(), 'en')).toBeNull();
  });

  it('a loss: how much, what is normal, and no word on who is at fault', () => {
    const d = data({ verdict: 'short', shortL: 210, to: { at: '2026-12-09T13:00:00.000Z', litres: 1769 } });
    const { container } = render(<HisaabPage data={d} lang="en" />);
    expect(screen.getByTestId('hisaab-big')).toHaveTextContent('Short 210 L');
    expect(screen.getByTestId('hisaab-big')).toHaveTextContent('a loss of up to 61 L is normal');
    expect(screen.getByTestId('hisaab-tip')).toHaveTextContent('either came short in the tanker or was lost after that');
    expect(container.textContent).not.toMatch(/theft|stole|steal/i);
    expect(view.alert(d, 'en')).toMatchObject({ headline: 'Tank 2: 210 L short', severity: 'problem' });
  });

  it('extra fuel is a thing to check, not good news', () => {
    const d = data({ verdict: 'over', shortL: -150 });
    render(<HisaabPage data={d} lang="en" />);
    expect(screen.getByTestId('hisaab-big')).toHaveAttribute('data-tone', 'amber');
    expect(screen.getByTestId('hisaab-tip')).toHaveTextContent('5 litre measure');
    expect(view.alert(d, 'en')).toMatchObject({ headline: 'Tank 2: 150 L extra', severity: 'attention' });
  });

  it('stands up to a tanker with no number and no litres, and counts the ones left out', () => {
    render(<HisaabPage data={data({ droppedTankers: 2, tankers: [{ at: '2026-12-08T05:30:00.000Z', vehicleNo: null, invoiceNo: null, litres: null }] })} lang="en" />);
    expect(screen.getByTestId('hisaab-tanker')).toHaveTextContent('Tanker number not recorded');
    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it('shares the whole sum as text', () => {
    const text = view.share(data({ verdict: 'short', shortL: 210 }), 'en');
    expect(text).toContain('Tank Hisaab · Tank 2 (Diesel)');
    expect(text).toContain('8 Dec: BR09GC8009, 13,500 L');
    expect(text).toContain('Short 210 L');
  });

  it('is written in Hindi, Hinglish and another language', () => {
    registerWords('bn', bn);
    for (const [lang, word] of [['hi', 'हिसाब'], ['hl', 'hisaab'], ['bn', overlayWord('bn', 'How it adds up')!]] as const) {
      useLangStore.setState({ lang });
      const { container, unmount } = render(<HisaabPage data={data({ verdict: 'short', shortL: 210 })} lang={lang} />);
      expect(container.textContent).toContain(word);
      expect(container.textContent).not.toMatch(/\{\w+\}|Should be left|Came by tanker/);
      unmount();
    }
  });
});
