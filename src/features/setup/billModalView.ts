import type { OutletSetupView } from '@dk/shared/types';

/**
 * What the bill pop-up and the card in the chat say about the outlet (owner, 17 Dec 2026):
 * `paused` — the services stopped for an unpaid bill; `notice` — a bill is past its day and
 * the services pause after `payBy`; null — nothing to say. An outlet served free is never
 * told anything (the server sends it neither field).
 */
export type BillState = { kind: 'paused' } | { kind: 'notice'; payBy: string } | null;

export function billState(view: OutletSetupView | undefined): BillState {
  if (!view) return null;
  if (view.paused) return { kind: 'paused' };
  if (view.pauseNotice) return { kind: 'notice', payBy: view.pauseNotice.payBy };
  return null;
}

/** Where the pop-up remembers that it was closed: this open of the app, per state. */
export const billModalKey = (s: NonNullable<BillState>): string =>
  s.kind === 'paused' ? 'dk.billModal.closed.paused' : `dk.billModal.closed.notice.${s.payBy}`;
