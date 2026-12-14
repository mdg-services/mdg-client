import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';
import type { CalibrationClaimData, MockDrillData } from '@dk/shared/types';

import { ClaimPage } from './calibration_claim';
import { OrderPage } from './fuel_order';
import { DrillPage } from './mock_drill';
import { reportOf } from './_paperwork.fixtures';
import { densityData, fuelOrderData, ttAckData } from './_tankerMoney.fixtures';
import { DensityPage } from './tanker_density';
import { ReceiptPage } from './tt_ack';

const DAY = '2026-12-14';
const drill = (over: Partial<MockDrillData> = {}): MockDrillData =>
  ({
    kind: 'mock_drill', v: 1, outletCode: '12E', stage: 'filed', submissionId: 'md1', mode: 'new',
    scenario: { id: 'fire-forecourt', family: 'fire', label: 'Fire at the forecourt' },
    drillDay: DAY, startTime: '06:45', durationMinutes: 35, allClear: `${DAY} 07:20`, level: '1', personsPresent: 4,
    response: [{ step: 0, expectedSec: 30, actualSec: 25 }, { step: 3, expectedSec: 120, actualSec: 150 }],
    photos: [], receivedAt: `${DAY}T01:30:00.000Z`, filedAt: `${DAY}T02:10:00.000Z`, portalState: 'pending_approval',
    ...over,
  }) as unknown as MockDrillData;
const claim = (over: Partial<CalibrationClaimData> = {}): CalibrationClaimData =>
  ({
    kind: 'calibration_claim', v: 1, financialYear: '2026-27', nozzleCount: 8, nozzlesIncluded: 8, totalAmount: 8400, amountPerNozzle: 1050,
    reference: '99120', filedAt: `${DAY}T08:00:00.000Z`,
    units: [{ serial: 'DU-101', make: 'Gilbarco', nozzles: 4, included: true }, { serial: 'DU-102', make: null, nozzles: 4, included: true }],
    ...over,
  }) as unknown as CalibrationClaimData;
const arts = (el: Element | null): Array<string | null> => [...(el?.querySelectorAll('img') ?? [])].map((i) => i.getAttribute('data-art'));

describe('the five one-page reports', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en' }));

  it('mock drill: a big status, each fact once, a picture per step, late steps marked', () => {
    const { container, rerender } = render(<DrillPage data={drill()} report={reportOf('mock_drill')} lang="en" />);
    const big = screen.getByTestId('drill-big');
    expect(big).toHaveAttribute('data-tone', 'mint');
    expect(big).toHaveTextContent('Mock drill filed');
    expect(screen.getAllByText('35 min')).toHaveLength(1);
    expect(arts(container.querySelector('.rp-steps'))).toEqual(['drill-siren', 'drill-fire-team']);
    expect(container.querySelector('[data-step="3"]')).toHaveAttribute('data-late', 'true');
    rerender(<DrillPage data={drill({ portalState: 'returned' } as Partial<MockDrillData>)} report={reportOf('mock_drill')} lang="en" />);
    expect(screen.getByTestId('drill-big')).toHaveAttribute('data-tone', 'rose');
    expect(arts(screen.getByTestId('drill-big'))).toEqual(['drill-returned']);
    rerender(<DrillPage data={drill({ headCountShort: 2 } as Partial<MockDrillData>)} report={reportOf('mock_drill')} lang="en" />);
    expect(screen.getByText('2 short')).toBeInTheDocument();
  });

  it('calibration claim: the amount once, each dispenser with its nozzles, left-out dispensers greyed', () => {
    const { container } = render(<ClaimPage data={claim({ nozzleCount: 8, nozzlesIncluded: 4, totalAmount: 4200, units: [{ serial: 'DU-101', make: 'Gilbarco', nozzles: 4, included: true }, { serial: 'DU-102', make: null, nozzles: 4, included: false }] } as Partial<CalibrationClaimData>)} lang="en" />);
    expect(screen.getByTestId('claim-big')).toHaveTextContent('Claim filed');
    expect(screen.getAllByText('₹4,200')).toHaveLength(1);
    expect(screen.getByText('4/8')).toBeInTheDocument();
    const units = container.querySelectorAll('.rp-units > li');
    expect(units).toHaveLength(2);
    expect(units[1]).toHaveAttribute('data-included', 'no');
    expect(units[0]?.querySelectorAll('.rp-units__nozzles img')).toHaveLength(4);
    expect(screen.getByText('99120')).toBeInTheDocument();
  });

  it('fuel order: the stage picture, the journey lit to the current stop, the tanker plate once', () => {
    const { container, rerender } = render(<OrderPage data={fuelOrderData()} lang="en" />);
    expect(arts(screen.getByTestId('event-banner'))).toEqual(['order-assigned']);
    const stops = container.querySelectorAll('.rp-journey > li');
    expect([...stops].map((s) => s.getAttribute('data-state'))).toEqual(['past', 'current', 'future', 'future']);
    expect(screen.getAllByTestId('number-plate')).toHaveLength(1);
    rerender(<OrderPage data={fuelOrderData({ event: 'placed', stage: 'waiting', ttNo: null })} lang="en" />);
    expect(screen.queryByTestId('number-plate-empty')).toBeNull();
    expect(arts(screen.getByTestId('event-banner'))).toEqual(['order-waiting']);
    rerender(<OrderPage data={fuelOrderData({ event: 'refused', stage: 'refused', ttNo: null, reasonCode: 'shortage_of_funds', shortByRs: 42000 })} lang="en" />);
    expect(screen.getByTestId('event-banner')).toHaveAttribute('data-tone', 'rose');
    expect(arts(screen.getByTestId('event-banner'))).toEqual(['order-credit']);
    expect(container.querySelector('.rp-journey')).toHaveAttribute('data-stopped', 'true');
  });

  it('tanker density: one card per fuel with its density, quantity and tank, and the invoice once', () => {
    render(<DensityPage data={densityData({ lines: [{ family: 'DIESEL', productKey: 'HSD', density15Raw: '820.500', quantity: 8, unit: 'KL', tankNo: 'T018' }, { family: 'PETROL', productKey: 'MS', density15Raw: '742.300', quantity: 4, unit: 'KL', tankNo: 'T011' }] })} lang="en" />);
    expect(screen.getByTestId('density-big')).toHaveTextContent('Tanker arrived');
    const blocks = screen.getAllByTestId('density-block');
    expect(blocks).toHaveLength(2);
    expect(blocks[1]).toHaveAttribute('data-tone', 'peach');
    expect(within(blocks[0] as HTMLElement).getByTestId('density-digits')).toHaveTextContent('820.500');
    expect(within(blocks[0] as HTMLElement).getByText('T018')).toBeInTheDocument();
    expect(screen.getAllByText('7010045406')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Copy all/ })).toBeNull();
  });

  it('tanker receipt: green when nothing is short, red with the litres when short', () => {
    const { rerender } = render(<ReceiptPage data={ttAckData()} lang="en" />);
    expect(screen.getByTestId('receipt-big')).toHaveAttribute('data-tone', 'mint');
    expect(screen.getByTestId('receipt-big')).toHaveTextContent('Received, no shortage');
    expect(screen.getAllByTestId('number-plate')).toHaveLength(1);
    expect(screen.getByText('No shortage')).toBeInTheDocument();
    rerender(<ReceiptPage data={ttAckData({ anyShort: true, rows: [{ invoiceNo: '7010045406', invoiceDate: '2026-11-23', short: 'short', totalShortL: 60, claimShortL: 35, products: [{ code: 'HSD', totalShortL: 60, claimShortL: 35 }] }] })} lang="en" />);
    expect(screen.getByTestId('receipt-big')).toHaveAttribute('data-tone', 'rose');
    expect(arts(screen.getByTestId('receipt-big'))).toEqual(['tt-short']);
    expect(screen.getByTestId('slip-row')).toHaveAttribute('data-short', 'short');
  });
});
