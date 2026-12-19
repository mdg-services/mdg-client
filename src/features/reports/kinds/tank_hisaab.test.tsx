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

  it('shows the sum, then what was left beside what should be', () => {
    render(<HisaabPage data={data()} lang="en" />);
    const cells = within(screen.getByTestId('hisaab-sum')).getAllByRole('listitem').map((li) => li.textContent);
    expect(cells).toEqual([
      'Was in the tank8 Dec1:00 am1,055 L',
      '+Came by tanker13,500 L',
      '−Sold from the nozzles12,575 L',
      '=Should be left1,980 L',
    ]);
    expect(screen.getByText('Tankers and nozzles')).toHaveTextContent('BR09GC8009');
    const left = screen.getByTestId('hisaab-left');
    expect(left).toHaveTextContent('Should be left (calculated)1,980 L');
    expect(left).toHaveTextContent('Actually left (dip)9 Dec, 6:30 pm1,939 L');
    expect(left).toHaveTextContent('Difference−41 L');
  });

  it('shows the meter readings the sale came from, at the two low points, adding up to the sale', () => {
    const nozzles = [
      { nozzleNo: 8, litres: 9000, meterStart: 1_725_088.91, meterEnd: 1_734_098.91, meterL: 9010 },
      { nozzleNo: 10, litres: 3575.4, meterStart: 232_832.05, meterEnd: 236_417.45, meterL: 3585.4 },
    ];
    render(<HisaabPage data={data({ nozzles })} lang="en" />);
    const card = screen.getByTestId('hisaab-readings');
    expect(card).toHaveTextContent('Meter readings8 Dec, 1:00 am → 9 Dec, 6:30 pm');
    expect(within(card).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Nozzle',
      'Opening8 Dec1:00 am',
      'Closing9 Dec6:30 pm',
      'Litres',
    ]);
    const rows = screen.getAllByTestId('hisaab-reading').map((r) => r.textContent);
    expect(rows).toEqual(['817,25,088.9117,34,098.919,010.0', '102,32,832.052,36,417.453,585.4']);
    expect(card).toHaveTextContent('Through the meters12,595 L');
    expect(card).toHaveTextContent('Testing (not a sale)−20 L');
    expect(card).toHaveTextContent('Sold from the nozzles12,575 L');
    // The nozzles are in the readings now: the other fold holds the tankers only.
    expect(screen.queryByText('Tankers and nozzles')).toBeNull();
    expect(screen.getByText('Tankers in between')).toHaveTextContent('BR09GC8009');
  });

  it('an older report without readings says so, in place of the table', () => {
    render(<HisaabPage data={data()} lang="hi" />);
    const card = screen.getByTestId('hisaab-readings');
    expect(card).toHaveTextContent('मीटर रीडिंग');
    expect(card).toHaveTextContent('इस रिपोर्ट में मीटर रीडिंग सेव नहीं हुई थी।');
    expect(within(card).queryByRole('table')).toBeNull();
  });

  it('says a normal loss is normal, and asks for nothing', () => {
    render(<HisaabPage data={data()} lang="en" />);
    const big = screen.getByTestId('hisaab-big');
    expect(big).toHaveAttribute('data-tone', 'mint');
    expect(big).toHaveTextContent('−41 L');
    expect(big).toHaveTextContent('Within normal loss (up to 61 L)');
    expect(screen.queryByTestId('hisaab-tip')).toBeNull();
    expect(view.alert(data(), 'en')).toBeNull();
  });

  it('never calls a normal surplus a loss', () => {
    render(<HisaabPage data={data({ shortL: -72.8 })} lang="en" />);
    const big = screen.getByTestId('hisaab-big');
    expect(big).toHaveTextContent('+73 L');
    expect(big).toHaveTextContent('This much extra is normal');
    expect(big).not.toHaveTextContent('loss');
  });

  it('a loss: how much, what is normal, and no word on who is at fault', () => {
    const d = data({ verdict: 'short', shortL: 210, to: { at: '2026-12-09T13:00:00.000Z', litres: 1769 } });
    const { container } = render(<HisaabPage data={d} lang="en" />);
    expect(screen.getByTestId('hisaab-big')).toHaveTextContent('Short 210 L');
    expect(screen.getByTestId('hisaab-big')).toHaveTextContent('Normal loss is up to 61 L');
    expect(screen.getByTestId('hisaab-tip')).toHaveTextContent('either came short in the tanker or was lost after that');
    expect(container.textContent).not.toMatch(/theft|stole|steal/i);
    expect(view.alert(d, 'en')).toMatchObject({ headline: 'Tank 2: 210 L short', severity: 'problem' });
  });

  it('extra fuel is a thing to check, not good news', () => {
    const d = data({ verdict: 'over', shortL: -150 });
    render(<HisaabPage data={d} lang="en" />);
    expect(screen.getByTestId('hisaab-big')).toHaveAttribute('data-tone', 'amber');
    expect(screen.getByTestId('hisaab-big')).toHaveTextContent('+150 L');
    expect(screen.getByTestId('hisaab-tip')).toHaveTextContent('5 litre measure');
    expect(view.alert(d, 'en')).toMatchObject({ headline: 'Tank 2: 150 L extra', severity: 'attention' });
  });

  it('stands up to a tanker with no number and no litres, and counts the ones left out', () => {
    render(<HisaabPage data={data({ droppedTankers: 2, tankers: [{ at: '2026-12-08T05:30:00.000Z', vehicleNo: null, invoiceNo: null, litres: null }] })} lang="en" />);
    expect(screen.getByText('Tankers and nozzles')).toHaveTextContent('3 tankers');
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
    for (const [lang, word] of [['hi', 'हिसाब'], ['hl', 'hisaab'], ['bn', overlayWord('bn', 'What was actually left?')!]] as const) {
      useLangStore.setState({ lang });
      const { container, unmount } = render(<HisaabPage data={data({ verdict: 'short', shortL: 210 })} lang={lang} />);
      expect(container.textContent).toContain(word);
      expect(container.textContent).not.toMatch(/\{\w+\}|Should be left|Came by tanker|Why it matters|Net difference/);
      unmount();
    }
  });
});
