import { afterEach, describe, expect, it, vi } from 'vitest';

import { shareReportText } from './shareReport';

const copyText = vi.hoisted(() => vi.fn());
vi.mock('@/lib/clipboard', () => ({ copyText }));

const setShare = (fn: unknown) =>
  Object.defineProperty(navigator, 'share', { value: fn, configurable: true, writable: true });

afterEach(() => {
  copyText.mockReset();
  // jsdom has no share; leave it that way.
  delete (navigator as unknown as { share?: unknown }).share;
});

describe('shareReportText', () => {
  it('hands the text to the phone\'s share sheet when it has one', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setShare(share);
    expect(await shareReportText('  Diesel 412 L short  ', 'Stock variation')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ text: 'Diesel 412 L short', title: 'Stock variation' });
    expect(copyText).not.toHaveBeenCalled();
  });

  it('takes the invisible isolate marks of an Urdu page out of the text and the title before they leave the app', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setShare(share);
    const marked = 'ڈیزل \u2066\u2212520 L\u2069 کم\n\u2066Limit: \u2066\u20b960,00,000\u2069\u2069';
    expect(await shareReportText(marked, '\u2066Stock variation\u2069')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ text: 'ڈیزل \u2212520 L کم\nLimit: \u20b960,00,000', title: 'Stock variation' });
  });

  it('copies the same clean text, and a title that was only marks is left out', async () => {
    copyText.mockResolvedValue(true);
    expect(await shareReportText('\u2066Diesel 412 L short\u2069')).toBe('copied');
    expect(copyText).toHaveBeenCalledWith('Diesel 412 L short');
    const share = vi.fn().mockResolvedValue(undefined);
    setShare(share);
    await shareReportText('hello', '\u2066\u2069');
    expect(share).toHaveBeenCalledWith({ text: 'hello' });
  });

  it('says nothing to share for a text that was only marks', async () => {
    expect(await shareReportText('\u2066\u2069 ')).toBe('failed');
  });

  it('says nothing when the dealer closes the sheet', async () => {
    setShare(vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' })));
    expect(await shareReportText('hello')).toBe('cancelled');
    expect(copyText).not.toHaveBeenCalled();
  });

  it('copies instead when the sheet refuses for any other reason', async () => {
    setShare(vi.fn().mockRejectedValue(new Error('NotAllowedError')));
    copyText.mockResolvedValue(true);
    expect(await shareReportText('hello')).toBe('copied');
    expect(copyText).toHaveBeenCalledWith('hello');
  });

  it('copies when the phone has no share sheet (an Android app view)', async () => {
    copyText.mockResolvedValue(true);
    expect(await shareReportText('hello')).toBe('copied');
  });

  it('fails plainly when nothing worked, and for nothing to share', async () => {
    copyText.mockResolvedValue(false);
    expect(await shareReportText('hello')).toBe('failed');
    expect(await shareReportText('   ')).toBe('failed');
  });
});
