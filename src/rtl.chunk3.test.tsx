import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PdfViewer } from '@/components/PdfViewer';
import { ChatSearchBar, ChatSelectionBar } from '@/features/chat/ChatBars';
import { MessageBubble } from '@/features/chat/MessageBubble';
import { GstDocuments } from '@/features/payments/GstDocuments';
import { useLangStore } from '@/store/lang';
import { makeMessage, renderWithProviders } from '@/test/utils';
import type { DealerPayment } from '@dk/shared/types';

// Right to left sweep, chunk 3. jsdom has no layout, so this reads classes and attributes, not pixels:
// the logical classes (`ms-`, `end-`, `text-start`, `rounded-ss-none`) and the `rtl:` variants are what
// make Urdu mirror; the same markup must come out for a left-to-right page.

const h = vi.hoisted(() => ({ openPdf: vi.fn(), download: vi.fn() }));
vi.mock('@/lib/pdf', async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  openPdf: h.openPdf,
}));
vi.mock('@/features/payments/useGstDownload', () => ({
  useGstDownload: () => ({ busyId: null, download: h.download }),
}));

const setDir = (dir: 'rtl' | 'ltr') => {
  document.documentElement.dir = dir;
};

/** The markup with React's generated ids made alike, so two renders can be compared. */
const normal = (html: string) => html.replace(/:r[0-9a-z]+:/g, ':r:');

/** Every physical-direction utility the sweep replaced: none may be left in the markup. */
const PHYSICAL = /(^|[\s"'])(-?(ml|mr|pl|pr|left|right)-(?!1\/2)[\w[.\]/-]+|text-(left|right)|rounded-(tl|tr|bl|br)-)/;

beforeEach(() => {
  useLangStore.setState({ lang: 'en', explicit: false });
  h.openPdf.mockReset();
  h.download.mockReset();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    {} as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => {
  cleanup();
  setDir('ltr');
  vi.restoreAllMocks();
});

describe('MessageBubble in a right-to-left page', () => {
  const bubble = (mine: boolean) =>
    render(
      <MessageBubble
        message={makeMessage({ id: `m-${mine ? 'out' : 'in'}`, senderId: mine ? 'u1' : 'u2' })}
        mine={mine}
        currentUserId="u1"
        first
      />,
    );

  it('hangs the tail and squares the corner on the side the sender sits, for mine and for theirs', () => {
    setDir('rtl');
    const { container, unmount } = bubble(true);
    const outTail = container.querySelector('[data-tail]')!;
    // Mine: the tail is at the bubble's end, drawn mirrored in a left-to-right page and upright in a right-to-left one.
    expect(outTail.getAttribute('class')).toContain('-end-[7px]');
    expect(outTail.getAttribute('class')).toContain('scale-x-[-1]');
    expect(outTail.getAttribute('class')).toContain('rtl:scale-x-100');
    expect(outTail.parentElement!.className).toContain('rounded-se-none');
    unmount();

    const inView = bubble(false);
    const inTail = inView.container.querySelector('[data-tail]')!;
    // Theirs: the tail is at the bubble's start, and mirrored only in a right-to-left page.
    expect(inTail.getAttribute('class')).toContain('-start-[7px]');
    expect(inTail.getAttribute('class')).toContain('rtl:scale-x-[-1]');
    expect(inTail.parentElement!.className).toContain('rounded-ss-none');
  });

  it('keeps the time left to right and puts it at the bubble end', () => {
    setDir('rtl');
    const { container } = bubble(true);
    const stamp = container.querySelector('span[dir="ltr"]');
    expect(stamp?.textContent).toMatch(/\d/);
    expect(container.querySelector('.absolute.end-\\[8px\\]')).toBeTruthy();
  });

  it('draws the same markup for a left-to-right page, with no physical-direction class left', () => {
    setDir('ltr');
    const ltr = bubble(true);
    const ltrHtml = normal(ltr.container.innerHTML);
    ltr.unmount();
    setDir('rtl');
    const rtl = bubble(true);
    expect(normal(rtl.container.innerHTML)).toBe(ltrHtml);
    expect(ltrHtml).not.toMatch(PHYSICAL);
  });
});

describe('The chat bars point the reading direction', () => {
  it('flips the back arrow and the reply arrow in a right-to-left page, and leaves up and down alone', () => {
    setDir('rtl');
    const search = render(
      <ChatSearchBar
        value="x"
        onChange={() => {}}
        onClose={() => {}}
        status={null}
        onOlder={() => {}}
        onNewer={() => {}}
        canOlder
        canNewer
      />,
    );
    expect(search.container.querySelector('.lucide-arrow-left')!.getAttribute('class')).toContain(
      'rtl:-scale-x-100',
    );
    expect(search.container.querySelector('.lucide-arrow-up')!.getAttribute('class')).not.toContain('rtl:');
    expect(search.container.querySelector('.lucide-arrow-down')!.getAttribute('class')).not.toContain('rtl:');
    const searchHtml = normal(search.container.innerHTML);
    search.unmount();

    const selection = render(<ChatSelectionBar count={1} onClear={() => {}} onReply={() => {}} />);
    expect(selection.container.querySelector('.lucide-reply')!.getAttribute('class')).toContain(
      'rtl:-scale-x-100',
    );
    selection.unmount();

    // The same bar in a left-to-right page is the same markup: the flip is a CSS variant, not a branch.
    setDir('ltr');
    const again = render(
      <ChatSearchBar
        value="x"
        onChange={() => {}}
        onClose={() => {}}
        status={null}
        onOlder={() => {}}
        onNewer={() => {}}
        canOlder
        canNewer
      />,
    );
    expect(normal(again.container.innerHTML)).toBe(searchHtml);
  });
});

describe('GST document rows in a right-to-left page', () => {
  const payment = {
    id: 'p1',
    creditNotes: [],
    invoice: {
      id: 'inv1',
      kind: 'invoice',
      number: 'MDG/26-27/0042',
      issuedAt: '2026-11-02T10:00:00.000Z',
      againstNumber: null,
      taxablePaise: 100000,
      igstPaise: 0,
      cgstPaise: 9000,
      sgstPaise: 9000,
      roundOffPaise: 0,
      totalPaise: 118000,
    },
  } as unknown as DealerPayment;

  it('ends each figure at the line end and keeps numbers and amounts left to right', () => {
    setDir('rtl');
    const { container } = renderWithProviders(<GstDocuments payment={payment} />);
    const values = Array.from(container.querySelectorAll('dd'));
    expect(values.length).toBeGreaterThan(4);
    for (const dd of values) {
      expect(dd.className).toContain('text-end');
      expect(dd.className).not.toContain('text-right');
    }
    // Invoice number, taxable, CGST, SGST and total are isolated; the date is words and stays free.
    expect(container.querySelectorAll('dd bdi[dir="ltr"]')).toHaveLength(5);
    expect(screen.getByText('MDG/26-27/0042').closest('bdi')).toHaveAttribute('dir', 'ltr');
  });

  it('draws the same markup for a left-to-right page', () => {
    setDir('ltr');
    const ltr = renderWithProviders(<GstDocuments payment={payment} />);
    const ltrHtml = normal(ltr.container.innerHTML);
    ltr.unmount();
    setDir('rtl');
    const rtl = renderWithProviders(<GstDocuments payment={payment} />);
    expect(normal(rtl.container.innerHTML)).toBe(ltrHtml);
    expect(ltrHtml).not.toMatch(PHYSICAL);
  });
});

describe('The PDF reader in a right-to-left page', () => {
  const doc = () => {
    const page = {
      getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }),
      render: () => ({ promise: Promise.resolve(), cancel: vi.fn() }),
    };
    return { numPages: 1, getPage: vi.fn(() => Promise.resolve(page)), destroy: vi.fn() };
  };

  it('lays the pages out left to right once they are drawn, so a zoomed page opens at its left edge', async () => {
    setDir('rtl');
    h.openPdf.mockResolvedValue(doc());
    renderWithProviders(
      <PdfViewer title="invoice.pdf" load={() => Promise.resolve(new ArrayBuffer(8))} onClose={() => {}} />,
    );
    const dialog = screen.getByRole('dialog', { name: 'invoice.pdf' });
    const scroller = () => dialog.querySelector('.overflow-auto')!;
    // While it opens, the words follow the page's own direction.
    expect(scroller().hasAttribute('dir')).toBe(false);
    await waitFor(() => expect(scroller().getAttribute('dir')).toBe('ltr'));
    // The zoom buttons sit at the end of the screen, which is the left in a right-to-left page.
    const zoomIn = within(dialog).getByRole('button', { name: 'Zoom in' });
    expect(zoomIn.parentElement!.className).toContain('end-4');
    expect(zoomIn.parentElement!.className).not.toContain('right-4');
  });
});
