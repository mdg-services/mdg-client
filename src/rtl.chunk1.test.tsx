/**
 * Right-to-left sweep, chunk 1: the riskiest pieces, with `<html dir="rtl">` set the way the app
 * sets it for Urdu (store/lang.ts). jsdom has no layout, so this checks what the code decides —
 * the logical classes, the `rtl:` variants, the `dir` attributes, and the gesture sums — and that
 * the same component on a left-to-right page is exactly what it was.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PasswordInput } from '@/features/auth/PasswordInput';
import { SwipeToReply, SWIPE_EDGE_GUARD_PX } from '@/features/chat/SwipeToReply';
import { Rail, railOf } from '@/features/reports/kinds/fuel_order';
import { view as ledgerView } from '@/features/reports/kinds/ledger_watch';
import { ledgerData, reportOf } from '@/features/reports/kinds/_tankerMoney.fixtures';
import { dirSign, isRtlPage } from '@/lib/dir';
import { makeMessage } from '@/test/utils';

function setDir(dir: 'ltr' | 'rtl'): void {
  document.documentElement.dir = dir;
}

beforeEach(() => setDir('ltr'));
afterEach(() => {
  document.documentElement.dir = '';
  vi.unstubAllGlobals();
});

/** Every physical-side utility these files used to carry: none may be left in what they draw. */
const PHYSICAL = /(?:^|[\s"])(?:text-left|text-right|pr-\d|pl-\d|mr-\d|ml-\d|border-r|border-l|left-\d|right-\d|-mr-\d|-ml-\d)(?=[\s"])/;

describe('the page direction helper', () => {
  it('reads it at the moment of use', () => {
    expect(isRtlPage()).toBe(false);
    expect(dirSign()).toBe(1);
    setDir('rtl');
    expect(isRtlPage()).toBe(true);
    expect(dirSign()).toBe(-1);
    setDir('ltr');
    expect(dirSign()).toBe(1);
  });
});

describe('SwipeToReply on a right to left page', () => {
  const message = makeMessage({ id: 'row-1' });
  const row = (onReply: () => void) =>
    React.createElement(
      SwipeToReply,
      { message, onReply, 'data-mid': 'row-1' } as never,
      React.createElement('span', { 'data-testid': 'child' }, 'hi'),
    );

  const swipe = (target: Element, startX: number, dx: number) => {
    fireEvent.pointerDown(target, { pointerType: 'touch', pointerId: 1, clientX: startX, clientY: 0 });
    fireEvent.pointerMove(target, { pointerType: 'touch', pointerId: 1, clientX: startX + dx, clientY: 2 });
    fireEvent.pointerUp(target, { pointerType: 'touch', pointerId: 1, clientX: startX + dx, clientY: 2 });
  };

  it('places the reply icon on the start side and turns its arrow round, in either direction', () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      setDir(dir);
      const { container, unmount } = render(row(() => {}));
      const icon = container.querySelector('[aria-hidden]') as HTMLElement;
      expect(icon.className).toContain('start-3');
      expect(icon.className).not.toMatch(/(^|\s)left-3(\s|$)/);
      // The turn-round only bites under dir="rtl" (a Tailwind `rtl:` variant): the class is always there.
      expect(icon.querySelector('svg')!.getAttribute('class')).toContain('rtl:-scale-x-100');
      unmount();
    }
  });

  it('replies to a leftward swipe, and not to a rightward one', () => {
    setDir('rtl');
    const onReply = vi.fn();
    const { container } = render(row(onReply));
    swipe(container.firstElementChild!, 400, 90);
    expect(onReply).not.toHaveBeenCalled();
    swipe(container.firstElementChild!, 400, -90);
    expect(onReply).toHaveBeenCalledWith(message);
  });

  it('still replies to a rightward swipe, and not to a leftward one, on a left to right page', () => {
    const onReply = vi.fn();
    const { container } = render(row(onReply));
    swipe(container.firstElementChild!, 400, -90);
    expect(onReply).not.toHaveBeenCalled();
    swipe(container.firstElementChild!, 400, 90);
    expect(onReply).toHaveBeenCalledWith(message);
  });

  it('moves the row the way it is being dragged (translateX follows the finger)', () => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    for (const [dir, dx, expected] of [
      ['ltr', 40, 'translateX(40px)'],
      ['rtl', -40, 'translateX(-40px)'],
    ] as const) {
      setDir(dir);
      const { container, unmount } = render(row(() => {}));
      const target = container.firstElementChild!;
      fireEvent.pointerDown(target, { pointerType: 'touch', pointerId: 1, clientX: 400, clientY: 0 });
      fireEvent.pointerMove(target, { pointerType: 'touch', pointerId: 1, clientX: 400 + dx, clientY: 2 });
      const content = container.querySelector('[data-testid="child"]')!.parentElement as HTMLElement;
      expect(content.style.transform).toBe(expected);
      unmount();
    }
  });

  it('guards the edge the swipe starts from: the right edge in Urdu, the left edge otherwise', () => {
    const width = window.innerWidth;
    setDir('rtl');
    const rtl = vi.fn();
    const a = render(row(rtl));
    swipe(a.container.firstElementChild!, width - SWIPE_EDGE_GUARD_PX + 1, -90);
    expect(rtl).not.toHaveBeenCalled();
    swipe(a.container.firstElementChild!, width - SWIPE_EDGE_GUARD_PX, -90);
    expect(rtl).toHaveBeenCalledTimes(1);
    a.unmount();

    setDir('ltr');
    const ltr = vi.fn();
    const b = render(row(ltr));
    swipe(b.container.firstElementChild!, SWIPE_EDGE_GUARD_PX - 1, 90);
    expect(ltr).not.toHaveBeenCalled();
    swipe(b.container.firstElementChild!, SWIPE_EDGE_GUARD_PX, 90);
    expect(ltr).toHaveBeenCalledTimes(1);
  });
});

describe('the passbook (ledger_watch) on a right to left page', () => {
  const draw = () => {
    const Overlay = ledgerView.Overlay;
    return render(<Overlay data={ledgerData()} report={reportOf('ledger_watch')} lang="en" />);
  };

  it('says start and end, never left and right', () => {
    setDir('rtl');
    const { container } = draw();
    const classes = Array.from(container.querySelectorAll('[class]')).map((el) => ` ${el.getAttribute('class')} `);
    expect(classes.filter((c) => PHYSICAL.test(c))).toEqual([]);
    const all = classes.join('|');
    expect(all).toContain(' border-e ');
    expect(all).toContain(' text-start ');
    expect(all).toContain(' text-end ');
    expect(all).toContain(' pe-2 ');
    expect(all).toContain(' start-2 ');
  });

  it('keeps an amount left to right inside the line, and turns its direction arrow round', () => {
    setDir('rtl');
    draw();
    const [charged] = screen.getAllByTestId('ledger-row');
    const amount = within(charged!).getByText('₹1,062');
    expect(amount.tagName).toBe('BDI');
    expect(amount.getAttribute('dir')).toBe('ltr');
    expect(charged!.querySelector('svg.lucide-arrow-up-right')!.getAttribute('class')).toContain('rtl:-scale-x-100');
  });

  it('draws the very same page on a left to right one', () => {
    setDir('ltr');
    const ltr = draw();
    const ltrHtml = ltr.container.innerHTML;
    ltr.unmount();
    setDir('rtl');
    const rtl = draw();
    // Logical classes carry the direction in CSS, so the markup is one and the same.
    expect(rtl.container.innerHTML).toBe(ltrHtml);
  });
});

describe('the four-stop rail (fuel_order) on a right to left page', () => {
  const halves = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('li')).map((li) =>
      Array.from(li.querySelectorAll('span[aria-hidden="true"]'))
        .map((s) => s.getAttribute('class') ?? '')
        .filter((c) => /absolute (start|end)-/.test(c))
        .map((c) => (c.match(/(start-0 end-1\/2|start-1\/2 end-0)/) ?? [''])[0]),
    );

  it('runs its half-lines by start and end, so it fills from the right in Urdu', () => {
    setDir('rtl');
    const { container } = render(<Rail state={railOf('tanker_assigned', 'BR01GA1234')} lang="en" />);
    expect(halves(container)).toEqual([
      ['start-1/2 end-0'],
      ['start-0 end-1/2', 'start-1/2 end-0'],
      ['start-0 end-1/2', 'start-1/2 end-0'],
      ['start-0 end-1/2'],
    ]);
    expect(container.innerHTML).not.toMatch(/absolute left-|absolute right-/);
  });

  it('is the same markup on a left to right page', () => {
    setDir('ltr');
    const ltr = render(<Rail state={railOf('invoiced', 'BR01GA1234')} lang="en" />);
    const html = ltr.container.innerHTML;
    ltr.unmount();
    setDir('rtl');
    const rtl = render(<Rail state={railOf('invoiced', 'BR01GA1234')} lang="en" />);
    expect(rtl.container.innerHTML).toBe(html);
  });
});

describe('the password box on a right to left page', () => {
  it('keeps the eye on the end side and the room for it on the end side', () => {
    setDir('rtl');
    const { container } = render(<PasswordInput aria-label="Password" />);
    const input = container.querySelector('input')!;
    expect(input.className).toContain('pe-12');
    expect(input.className).not.toMatch(/(^|\s)pr-12(\s|$)/);
    const eye = container.querySelector('button')!;
    expect(eye.className).toContain('end-0');
    expect(eye.className).not.toMatch(/(^|\s)right-0(\s|$)/);
  });
});
