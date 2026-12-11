import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLangStore, type Lang } from '@/store/lang';
import type { CalibrationClaimData, ReportDetail } from '@dk/shared/types';

import { reportOf as paperReportOf } from './_paperwork.fixtures';
import { creditData, ledgerData, reportOf } from './_tankerMoney.fixtures';
import { view as calibration } from './calibration_claim';
import { view as credit } from './credit_dod';
import { view as sales } from './dsr_sales';
import { fakeReport, ledgerRow, salesData, variationBlock, variationData } from './dsr_sales/fixtures';
import { view as variation } from './dsr_variation';
import { view as ledger } from './ledger_watch';

/**
 * Urdu (right to left): a figure, a time or an English line these reports draw or build themselves keeps its
 * own order ("₹12.75 L", "10,430 L", "4 nozzles", never "L 12.75₹"). Every other language draws the same
 * markup as before: no isolate characters, no new dir or bdi.
 */

const LRI = '⁦';
const PDI = '⁩';
const ISOLATES = /[⁦-⁩]/;

function setLang(lang: Lang): void {
  useLangStore.setState({ lang, explicit: true });
}

afterEach(() => useLangStore.setState({ lang: 'hi', explicit: false }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function draw(Overlay: (p: any) => React.ReactElement, data: unknown, report: ReportDetail, lang: Lang) {
  setLang(lang);
  return render(<Overlay data={data} report={report} lang={lang} />);
}

describe('credit_dod in Urdu', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-24T06:00:00.000Z'));
  });
  afterEach(() => vi.useRealTimers());

  const overdue = creditData({
    verdict: 'overdue',
    money: { amount: 230000, dueAmount: 124000, date: '2026-11-18', daysLeft: -6, dateIsApprox: false, daysIsMinimum: false, deadlines: 2 },
  });

  it('keeps the limit tiles, the amounts and the filled-in day and days in their own order', () => {
    draw(credit.Overlay, overdue, reportOf('credit_dod'), 'ur');
    const tiles = screen.getByTestId('limit-figures').textContent!;
    expect(tiles).toContain(`${LRI}₹60 L${PDI}`);
    expect(tiles).toContain(`${LRI}₹47.25 L${PDI}`);
    expect(tiles).toContain(`${LRI}₹12.75 L${PDI}`);
    expect(screen.getByTestId('credit-amount').textContent).toBe(`${LRI}₹2,30,000${PDI}`);
    expect(screen.getByTestId('exact-limit').textContent).toBe(`${LRI}₹60,00,000${PDI}`);
    const hero = screen.getByTestId('credit-hero').textContent!;
    // "18 Nov" and "6 days" filled into an Urdu sentence: never "Nov 18", "days 6".
    expect(hero).toContain(`${LRI}${LRI}18${PDI} Nov${PDI}`);
    expect(hero).toContain(`${LRI}${LRI}6${PDI} days${PDI}`);
    // Used and left under the ring: "₹47.25 L" never "L 47.25₹".
    expect(document.body.textContent).toContain(`${LRI}${LRI}₹47.25 L${PDI}${PDI}`);
  });

  it('shares lines with their figures in order', () => {
    const text = credit.share(overdue, 'ur');
    expect(text).toContain(`${LRI}₹60,00,000${PDI}`);
    expect(text).toContain(`${LRI}₹47,25,310.40${PDI}`);
  });

  it('an English page draws the markup and text it always drew', () => {
    const { container } = draw(credit.Overlay, overdue, reportOf('credit_dod'), 'en');
    expect(container.innerHTML).not.toMatch(ISOLATES);
    expect(container.querySelector('bdi')).toBeNull();
    expect(container.querySelector('[dir]')).toBeNull();
    expect(screen.getByTestId('limit-figures').textContent).toContain('₹12.75 L');
    expect(screen.getByTestId('credit-hero').textContent).toContain('18 Nov');
    expect(credit.share(overdue, 'en')).not.toMatch(ISOLATES);
  });
});

describe('ledger_watch in Urdu', () => {
  const data = ledgerData({ window: { from: '2026-11-01', to: '2026-11-24' } });

  it('keeps each row date, an English entry title and the window days in their own order', () => {
    draw(ledger.Overlay, data, reportOf('ledger_watch'), 'ur');
    const rows = screen.getAllByTestId('ledger-row');
    expect(within(rows[0]!).getByRole('rowheader').textContent).toBe(`${LRI}${LRI}14${PDI} Nov${PDI}`);
    expect(rows[0]!.textContent).toContain(`${LRI}Interest charged on the outstanding${PDI}`);
    expect(screen.getByTestId('ledger-window').textContent).toContain(`${LRI}${LRI}1${PDI} Nov${PDI}`);
    expect(ledger.share(data, 'ur')).toContain(`${LRI}₹1,062${PDI}`);
  });

  it('an English page draws the markup and text it always drew', () => {
    const { container } = draw(ledger.Overlay, data, reportOf('ledger_watch'), 'en');
    expect(container.innerHTML).not.toMatch(ISOLATES);
    // Only the amounts that were always set left to right (two rows, two totals).
    expect(container.querySelectorAll('bdi')).toHaveLength(4);
    expect(container.querySelectorAll('[dir]')).toHaveLength(4);
    expect(within(screen.getAllByTestId('ledger-row')[0]!).getByRole('rowheader').textContent).toBe('14 Nov');
    expect(ledger.share(data, 'en')).not.toMatch(ISOLATES);
  });
});

describe('calibration_claim in Urdu', () => {
  const claim: CalibrationClaimData = {
    kind: 'calibration_claim',
    v: 1,
    financialYear: '2026-27',
    nozzleCount: 12,
    nozzlesIncluded: 12,
    totalAmount: 12600,
    amountPerNozzle: 1050,
    reference: '99120',
    filedAt: '2026-11-24T08:00:00.000Z',
    units: [{ serial: 'DU-101', make: 'Gilbarco', nozzles: 4, included: true }],
  };

  it('keeps a dispenser\'s nozzle count in its own order: "4 nozzles", never "nozzles 4"', () => {
    const { container } = draw(calibration.Overlay, claim, paperReportOf('calibration_claim'), 'ur');
    const card = container.querySelector('li[data-included]')!;
    expect(card.textContent).toContain(`${LRI}${LRI}4${PDI} nozzles${PDI}`);
  });

  it('an English page draws the markup and text it always drew', () => {
    const { container } = draw(calibration.Overlay, claim, paperReportOf('calibration_claim'), 'en');
    expect(container.innerHTML).not.toMatch(ISOLATES);
    const card = container.querySelector('li[data-included]')!;
    expect(within(card as HTMLElement).getByText('4 nozzles')).toBeInTheDocument();
    expect(card.querySelector('[dir], bdi')).toBeNull();
  });
});

describe('dsr_sales in Urdu', () => {
  const withExtras = () => {
    const d = salesData();
    const first = d.products[0]!;
    d.products[0] = {
      ...first,
      retiredNozzles: [3, 5],
      sales: { ...first.sales, rows: [...first.sales.rows, ledgerRow({ day: '2026-11-21', remarks: 'Pump 2 serviced.' })] },
    };
    return d;
  };

  it('keeps the glance litres, the lead figures, a remark and the retired nozzle list in their own order', () => {
    const { container } = draw(sales.Overlay, withExtras(), fakeReport('dsr_sales'), 'ur');
    const text = container.textContent!;
    expect(text).toContain(`${LRI}10,430\u00a0L${PDI}`);
    expect(text).toContain(`${LRI}24,330\u00a0L${PDI}`);
    expect(text).toContain(`${LRI}10,430 L${PDI}`);
    expect(text).toContain(`${LRI}Pump ${LRI}2${PDI} serviced.${PDI}`);
    const retired = [...container.querySelectorAll('bdi[dir="ltr"]')].map((b) => b.textContent);
    expect(retired).toContain('3, 5');
    expect(sales.share(withExtras(), 'ur')).toContain(`${LRI}10,430 L${PDI}`);
  });

  it('an English page draws the markup and text it always drew', () => {
    const { container } = draw(sales.Overlay, withExtras(), fakeReport('dsr_sales'), 'en');
    expect(container.innerHTML).not.toMatch(ISOLATES);
    expect(container.querySelector('bdi')).toBeNull();
    expect(container.querySelector('[dir]')).toBeNull();
    expect(container.textContent).toContain('Retired nozzles (meter stopped): Diesel 3, 5');
    expect(sales.share(withExtras(), 'en')).not.toMatch(ISOLATES);
  });
});

describe('dsr_variation in Urdu', () => {
  const data = () =>
    variationData({
      products: [
        {
          key: 'HSD',
          tankNos: [4, 6, 8],
          variation: variationBlock({
            tone: 'low',
            variationL: -520,
            offL: -100,
            how: { meterSalesL: 4000, afterTestingL: 3990, totalStockL: 20000, dipStockL: 19480, dipSalesL: 4520 },
          }),
        },
      ],
    });

  it('keeps the English lines built here whole, with their figures and full stop in order', () => {
    const { container } = draw(variation.Overlay, data(), fakeReport('dsr_variation'), 'ur');
    const paragraphs = [...container.querySelectorAll('p, div')].map((el) => el.textContent ?? '');
    // "520 L short of zero. Allowed range: ... 310 L over." as one left-to-right run.
    expect(paragraphs).toContain(`${LRI}${LRI}520 L${PDI} short of zero. Allowed range: from ${LRI}420 L${PDI} short to ${LRI}310 L${PDI} over.${PDI}`);
    expect(paragraphs.some((p) => p.startsWith(`${LRI}+ ${LRI}0.5%${PDI} of sales`))).toBe(true);
    expect(paragraphs.some((p) => p.startsWith(`${LRI}Top up about ${LRI}100 L${PDI}`) && p.endsWith(`tank.${PDI}`))).toBe(true);
    // "How we worked this out": "4,000 L", never "L 4,000".
    expect(container.textContent).toContain(`${LRI}4,000 L${PDI}`);
    expect(variation.share(data(), 'ur')).toContain(`${LRI}${MINUS}520 L${PDI}`);
  });

  it('leaves the balance bar\'s number line alone', () => {
    const { container } = draw(variation.Overlay, data(), fakeReport('dsr_variation'), 'ur');
    const svg = container.querySelector('svg[role="img"]')!;
    expect(svg.textContent).not.toMatch(ISOLATES);
  });

  it('an English page draws the markup and text it always drew', () => {
    const { container } = draw(variation.Overlay, data(), fakeReport('dsr_variation'), 'en');
    expect(container.innerHTML).not.toMatch(ISOLATES);
    // The big number, the three table figures and the balance bar's wrapper were always left to right.
    expect(container.querySelectorAll('bdi')).toHaveLength(4);
    expect(container.querySelectorAll('[dir]')).toHaveLength(5);
    expect(container.textContent).toContain('+ 0.5% of sales for evaporation and handling (110 L)');
    expect(variation.share(data(), 'en')).not.toMatch(ISOLATES);
  });
});

const MINUS = '−';
