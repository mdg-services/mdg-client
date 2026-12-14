import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';
import type { DeclarationFiledData, DuOtpData, ElectricalAuditData, PaperExpiryData } from '@dk/shared/types';

import { DeclPage } from './declaration_filed';
import { DuOtpPage } from './du_otp';
import { AuditPage } from './electrical_audit';
import { LedgerPage } from './ledger_watch';
import { PaperPage } from './paper_expiry';
import { reportOf } from './_paperwork.fixtures';
import { ledgerData } from './_tankerMoney.fixtures';

const DAY = '2026-12-14';
const arts = (el: Element | null): Array<string | null> => [...(el?.querySelectorAll('img') ?? [])].map((i) => i.getAttribute('data-art'));
const inDays = (n: number): string => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

describe('the third five one-page reports', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en' }));

  it('papers: how many need attention, grouped under each tanker, each with its own picture and ring', () => {
    const data = {
      kind: 'paper_expiry', v: 1, scope: 'tanker', allLapsed: false, moreCount: 0, sentOn: DAY,
      items: [
        { vehicleReg: 'BR01GA1234', docType: 'fitness-license', docLabel: 'Fitness', daysLeft: 6, validUntil: inDays(6) },
        { vehicleReg: 'BR09GC8009', docType: 'explosive-license', docLabel: 'Explosive', daysLeft: -3, validUntil: inDays(-3) },
      ],
    } as unknown as PaperExpiryData;
    const { container } = render(<PaperPage data={data} lang="en" />);
    expect(screen.getByTestId('paper-big')).toHaveTextContent('2 papers need attention');
    expect(screen.getByTestId('paper-big')).toHaveTextContent('1 ran out');
    expect(container.querySelectorAll('.rp-group')).toHaveLength(2);
    expect(arts(container.querySelector('[data-vehicle="BR01GA1234"]'))).toContain('paper-fitness');
    expect(container.querySelector('[data-vehicle="BR09GC8009"] .rp-paper')).toHaveAttribute('data-lapsed', 'yes');
  });

  it('ledger: the two totals once, each entry once with the picture of its kind', () => {
    render(<LedgerPage data={ledgerData()} lang="en" />);
    expect(screen.getAllByTestId('total-charged')).toHaveLength(1);
    expect(screen.getByTestId('total-received')).toHaveTextContent('63,877');
    const rows = screen.getAllByTestId('ledger-row');
    expect(rows).toHaveLength(2);
    expect(arts(rows[0] ?? null)[0]).toBe('ledger-interest');
  });

  it('DU OTP: green padlock when filed, red with what we need when supply stopped', () => {
    const event = { otpId: 'o1', duMake: 'Gilbarco', duModel: 'Encore', duSerial: 'GB-1', nozzleNo: '1', transactionDate: DAY, transactionDateText: '', groupKey: 'GB-1', reasons: ['e_calibration'], papers: { certificate: true, serviceReport: true, other: false } };
    const base = { kind: 'du_otp', v: 1, outletCode: '12E', phase: 'submitted', events: [event], moreCount: 0 } as unknown as DuOtpData;
    const { rerender } = render(<DuOtpPage data={base} lang="en" />);
    expect(screen.getByTestId('du-big')).toHaveAttribute('data-tone', 'mint');
    expect(arts(screen.getByTestId('du-big'))).toEqual(['duotp-filed']);
    expect(screen.getAllByTestId('du-card')).toHaveLength(1);
    expect(screen.queryByTestId('du-need')).toBeNull();
    rerender(<DuOtpPage data={{ ...base, phase: 'pending', supplyBlocked: true }} lang="en" />);
    expect(screen.getByTestId('du-big')).toHaveAttribute('data-tone', 'rose');
    expect(screen.getAllByText(/Supply is stopped/)).toHaveLength(1);
    expect(screen.getByTestId('du-need')).toBeInTheDocument();
  });

  it('declaration: the streak and the 14 days once, and the next day due', () => {
    const data = {
      kind: 'declaration_filed', v: 1, declaration: 'safety', how: 'submitted', day: DAY, filedAt: `${DAY}T03:05:00.000Z`, late: false, everyDays: 1,
      nextDueDay: '2026-12-15', outletCode: '12E', streak: 12, recentDays: ['2026-12-12', '2026-12-13', DAY], previousDay: '2026-12-13', ref: 'x',
    } as unknown as DeclarationFiledData;
    const { container } = render(<DeclPage data={data} report={reportOf('declaration_filed')} lang="en" />);
    expect(screen.getByTestId('decl-big')).toHaveTextContent('Safety declaration filed');
    expect(screen.getByTestId('decl-streak')).toHaveTextContent('12 days in a row');
    expect(container.querySelectorAll('.rp-cal li')).toHaveLength(14);
    expect(container.querySelectorAll('.rp-cal li[data-filed="yes"]')).toHaveLength(3);
    expect(screen.getByTestId('decl-next')).toHaveTextContent('15 Dec');
  });

  it('electrical audit: the points once in the status, each audit with its own points and state', () => {
    const data = {
      kind: 'electrical_audit', v: 1, outcome: 'partly', pointsTotal: 14, filedAt: `${DAY}T05:20:00.000Z`,
      audits: [{ auditNo: 'EA-1', auditDate: '2026-12-02', points: 9, confirmed: true }, { auditNo: 'EA-2', auditDate: '2026-12-09', points: 5, confirmed: false }],
    } as unknown as ElectricalAuditData;
    const { container } = render(<AuditPage data={data} lang="en" />);
    expect(screen.getByTestId('audit-big')).toHaveAttribute('data-tone', 'amber');
    const items = container.querySelectorAll('.rp-audits > li');
    expect([...items].map((i) => i.getAttribute('data-state'))).toEqual(['done', 'partly']);
    expect(screen.getByText('Still open on the portal: 5 points')).toBeInTheDocument();
  });
});
