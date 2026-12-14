import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';

import { reportDetail, supply } from './_supplyTestKit';
import { SupplyPage } from './ro_supply';

describe('Supply status: one page', () => {
  beforeEach(() => useLangStore.setState({ lang: 'en' }));

  it('leads with a big red status when anything is pending, then each check once with its picture', () => {
    const { container } = render(<SupplyPage data={supply()} report={reportDetail({ kind: 'ro_supply' })} lang="en" />);
    const big = screen.getByTestId('supply-big');
    expect(big).toHaveAttribute('data-tone', 'rose');
    expect(big).toHaveTextContent('2 items pending');
    expect(big.querySelector('img')).toHaveAttribute('data-art', 'supply-at-risk');
    const rows = screen.getAllByTestId('supply-row');
    expect(rows).toHaveLength(4);
    expect(rows[0]?.querySelector('img')).toHaveAttribute('data-art', 'supply-otp');
    expect(within(rows[0] as HTMLElement).getByText('Pending')).toBeInTheDocument();
    expect(within(rows[2] as HTMLElement).getByText('Automation data is reaching the portal')).toBeInTheDocument();
    expect(container.querySelectorAll('.supply-action')).toHaveLength(2);
    expect(screen.getAllByTestId('supply-fixer')[0]).toHaveTextContent('Who fixes it: You');
    expect(screen.getByTestId('supply-fine')).toHaveTextContent('2 checks are all fine');
    expect(screen.getByTestId('supply-rule')).toBeInTheDocument();
  });

  it('is red when stopped, green when all clear, amber when the portal could not be read', () => {
    const { rerender } = render(<SupplyPage data={supply({ blocked: true })} report={reportDetail({ kind: 'ro_supply' })} lang="en" />);
    expect(screen.getByTestId('supply-big')).toHaveAttribute('data-tone', 'rose');
    expect(screen.getByTestId('supply-big')).toHaveTextContent('Fuel lifting stopped');
    rerender(<SupplyPage data={supply({ failingCount: 0, rows: [] })} report={reportDetail({ kind: 'ro_supply' })} lang="en" />);
    expect(screen.getByTestId('supply-big')).toHaveAttribute('data-tone', 'mint');
    expect(screen.queryByTestId('supply-fine')).toBeNull();
    rerender(<SupplyPage data={supply({ blocked: null, failingCount: 0, rows: [] })} report={reportDetail({ kind: 'ro_supply' })} lang="en" />);
    expect(screen.getByTestId('supply-big')).toHaveAttribute('data-tone', 'amber');
  });

  it('says when the list is old or only partly read, and marks an unread check as not sure', () => {
    render(
      <SupplyPage
        data={supply({ lastGoodIsOld: true, read: 'partial', unknownCount: 1, rows: [{ cond: 'mock_drill', mark: 'UNKNOWN', portalText: 'Quaterly Mock Drill Not Conducted' }] })}
        report={reportDetail({ kind: 'ro_supply' })}
        lang="en"
      />,
    );
    expect(screen.getByTestId('supply-old-good')).toBeInTheDocument();
    expect(screen.getByTestId('supply-unknown')).toBeInTheDocument();
    expect(screen.getByText('Not sure')).toBeInTheDocument();
  });
});
