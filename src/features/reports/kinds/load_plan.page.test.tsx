import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLangStore } from '@/store/lang';

import { loadPlanData } from './dsr_sales/fixtures';
import { PlanPage } from './load_plan';

describe('Next tanker plan: one page', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-24T06:00:00Z'));
    useLangStore.setState({ lang: 'en' });
  });
  afterEach(() => vi.useRealTimers());

  it('says what to order once: the verdict, the litres per fuel, one lorry and the four days', () => {
    const { container } = render(<PlanPage data={loadPlanData()} lang="en" />);
    const verdict = screen.getByTestId('plan-verdict');
    expect(verdict).toHaveAttribute('data-tone', 'amber');
    expect(verdict).toHaveTextContent('Order today: 1 tanker');
    expect(verdict.querySelector('img')).toHaveAttribute('data-art', 'plan-order-today');
    expect(screen.getAllByTestId('plan-fuel-total').map((el) => el.textContent)).toEqual(['Petrol2,000 L', 'Diesel8,000 L']);
    expect(container.querySelectorAll('[data-truck]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-chamber]')).toHaveLength(4);
    expect(container.querySelectorAll('.plan-days > li')).toHaveLength(4);
    expect(container.querySelector('[data-cell="closed"] img')).toHaveAttribute('data-art', 'plan-depot-closed');
    expect(container.querySelector('[data-cell="order"] img')).toHaveAttribute('data-art', 'tanker');
    expect(container.querySelector('[data-cell="none"] img')).toHaveAttribute('data-art', 'calendar');
    expect([...container.querySelectorAll('.plan-truck__chamber')].map((el) => el.textContent)).toEqual(['≈4,000 LTank 4', '4,000 LTank 6', '2,000 LTank 1', '–']);
    expect(screen.getByText(/Arrives about 4:00 pm/)).toBeInTheDocument();
  });

  it('marks the pool at its minimum and the one without enough days of sales', () => {
    render(<PlanPage data={loadPlanData()} lang="en" />);
    expect(screen.getByTestId('at-minimum')).toHaveTextContent('At the minimum');
    expect(screen.getByTestId('few-days')).toHaveTextContent('not enough days of sales yet');
  });

  it('shows the fuel on the way and the deposit to make, each with its picture', () => {
    render(<PlanPage data={loadPlanData()} lang="en" />);
    expect(screen.getByTestId('on-the-way')).toHaveTextContent('About 6,000 L Diesel · Invoice 22 Nov, BR01GA1234');
    const credit = screen.getByTestId('credit-line');
    expect(credit).toHaveAttribute('data-tone', 'amber');
    expect(within(credit).getByText('Deposit about ₹40,000 before ordering')).toBeInTheDocument();
    expect(credit.querySelector('img')).toHaveAttribute('data-art', 'plan-deposit-needed');
  });

  it('is red when fuel is running out, green when no order is needed, and hides the money from a manager', () => {
    const { rerender } = render(<PlanPage data={loadPlanData({ severity: 'urgent', verdict: { ...loadPlanData().verdict, code: 'ORDER_NOW_RUNNING_OUT' } })} lang="en" />);
    expect(screen.getByTestId('plan-verdict')).toHaveAttribute('data-tone', 'rose');
    expect(screen.getByTestId('plan-verdict')).toHaveTextContent('Order now: Diesel is running out');
    rerender(<PlanPage data={loadPlanData({ severity: 'calm', order: null, verdict: { ...loadPlanData().verdict, code: 'NEXT_ORDER', nextOrderOn: '2026-11-27' }, credit: null })} lang="en" />);
    expect(screen.getByTestId('plan-verdict')).toHaveAttribute('data-tone', 'mint');
    expect(screen.queryByTestId('plan-fuel-total')).toBeNull();
    expect(screen.queryByTestId('credit-line')).toBeNull();
  });

  it('warns that an old plan is old before anything else', () => {
    vi.setSystemTime(new Date('2026-11-28T06:00:00Z'));
    render(<PlanPage data={loadPlanData()} lang="en" />);
    const verdict = screen.getByTestId('plan-verdict');
    expect(verdict).toHaveAttribute('data-tone', 'sky');
    expect(screen.getByTestId('old-plan')).toHaveTextContent('Check the date before you order.');
  });
});
