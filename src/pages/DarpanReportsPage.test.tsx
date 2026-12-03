import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';

import { DarpanReportView, type DarpanReport } from './DarpanReportsPage';

beforeEach(() => {
  useLangStore.setState({ lang: 'en', explicit: true });
});
const pending: DarpanReport = {
  day: '2026-12-04',
  target: 5,
  submitted: 0,
  pending: 1,
  carried: 0,
  scheduledFor: '2026-12-05T16:30:00Z',
  sentAt: null,
  entries: [{ name: 'Aryan', mobile: '••••••1234', status: 'pending', submittedAt: null }],
  screenshots: [],
};

it('shows pending entries without inventing submission success or screenshots', () => {
  render(<DarpanReportView report={pending} />);
  expect(screen.getByText('Aryan')).toBeInTheDocument();
  expect(screen.getByText('••••••1234')).toBeInTheDocument();
  expect(screen.getByText('No confirmed submissions for this day yet.')).toBeInTheDocument();
  expect(screen.getByText('No confirmation screenshots saved yet.')).toBeInTheDocument();
  expect(
    screen.getByText('Summary scheduled for 10 pm IST the following day.'),
  ).toBeInTheDocument();
});

it('shows confirmation evidence inside the app and distinguishes a sent nightly report', () => {
  render(
    <DarpanReportView
      report={{
        ...pending,
        submitted: 1,
        pending: 0,
        sentAt: '2026-12-05T16:30:00Z',
        entries: [
          { ...pending.entries[0]!, status: 'submitted', submittedAt: '2026-12-04T05:00:00Z' },
        ],
        screenshots: [
          { filename: 'darpan-success-1.png', url: 'https://example.invalid/evidence.png' },
        ],
      }}
    />,
  );
  expect(screen.getByText('Submitted')).toBeInTheDocument();
  expect(screen.getByText('Nightly summary sent to your chat.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Confirmation 1' })).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
