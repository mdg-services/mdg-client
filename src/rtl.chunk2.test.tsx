import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Composer } from '@/features/chat/Composer';
import { MediaViewer, type MediaViewerItem } from '@/features/chat/MediaViewer';
import { TILE_RULE } from '@/features/today/PumpTile';
import { EarlierRow } from '@/features/today/TodayRows';
import { WorkCarousel } from '@/features/today/WorkCarousel';
import { useLangStore } from '@/store/lang';
import { renderWithProviders } from '@/test/utils';
import type { TodayReport, TodayTask } from '@dk/shared/types';

/**
 * Right-to-left sweep, chunk 2. jsdom lays nothing out, so these tests read what the code does
 * with `<html dir>`: the classes it carries, the scroll offsets it asks for, the way a swipe is
 * read. Each one is run with `dir="rtl"` and again with `dir="ltr"` to show the left-to-right
 * page behaves exactly as before.
 */

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/api', () => ({ api }));

const recorder = vi.hoisted(() => ({
  supported: true,
  status: 'idle' as 'idle' | 'recording' | 'interrupted' | 'error',
  elapsedMs: 0,
  muted: false,
  interruptReason: null as null | 'ended' | 'error',
  session: 0,
  start: vi.fn(),
  stop: vi.fn(),
  cancel: vi.fn(),
  getLevels: vi.fn(() => [] as number[]),
  currentSession: vi.fn((): number => recorder.session),
}));
vi.mock('@/lib/useVoiceRecorder', () => ({ useVoiceRecorder: () => recorder }));

vi.mock('@/lib/nativeBridge', async (orig) => ({
  ...(await orig<typeof import('@/lib/nativeBridge')>()),
  isNativeShell: vi.fn(() => true),
  requestNativeMicPermission: vi.fn(),
  openNativeAppSettings: vi.fn(),
  postToNative: vi.fn(),
  detectPlatform: vi.fn(() => 'android'),
  getInjectedPushToken: vi.fn(() => null),
  requestNativeDownload: vi.fn(),
  nativeHas: vi.fn((feature: string) => feature === 'mic-ready'),
  requestNativeMicStatus: vi.fn(async () => null),
  openAppStore: vi.fn(),
  haptic: vi.fn(),
}));

const setDir = (dir: 'rtl' | 'ltr') => {
  document.documentElement.dir = dir;
};

beforeEach(() => {
  useLangStore.setState({ lang: 'en', explicit: true });
  api.get.mockReset();
  recorder.start.mockReset();
  recorder.cancel.mockReset();
  recorder.session = 0;
  try {
    window.localStorage.clear();
  } catch {
    /* no storage */
  }
});

// Unmount before the shared teardown resets the stores, then put the page back.
afterEach(() => {
  cleanup();
  clockSpy?.mockRestore();
  clockSpy = null;
  setDir('ltr');
});

// ── Today: the one-card work slider ──────────────────────────────────────────

function task(n: number): TodayTask {
  return {
    id: `t${n}`,
    kind: 'ask',
    title: `Task ${n}`,
    since: '2026-11-23T06:00:00.000Z',
    conversationId: 'c1',
    messageId: `m${n}`,
  };
}

function renderCarousel() {
  const utils = renderWithProviders(
    <WorkCarousel
      tasks={[task(1), task(2), task(3)]}
      labelledBy="work-heading"
      photoFor={() => undefined}
      onPhoto={vi.fn()}
      onRetry={() => false}
      onOpen={vi.fn()}
    />,
    { withRouter: false },
  );
  const track = screen.getByTestId('today-work-slider').firstElementChild as HTMLElement;
  Object.defineProperty(track, 'clientWidth', { value: 300, configurable: true });
  const scrollTo = vi.fn();
  (track as unknown as { scrollTo: typeof scrollTo }).scrollTo = scrollTo;
  return { ...utils, track, scrollTo };
}

describe('WorkCarousel in a right-to-left page', () => {
  it('scrolls to negative offsets (the row starts at the right edge) and reads them back', () => {
    setDir('rtl');
    const { track, scrollTo } = renderCarousel();

    fireEvent.click(screen.getByRole('button', { name: 'Next task' }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: -300 }));
    fireEvent.click(screen.getByRole('button', { name: 'Next task' }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: -600 }));

    // The phone has scrolled by itself (a swipe): `scrollLeft` is 0 at the start, then negative.
    Object.defineProperty(track, 'scrollLeft', { value: -300, configurable: true });
    fireEvent.scroll(track);
    expect(screen.getByTestId('today-work-position')).toHaveTextContent('2 of 3');
  });

  it('keeps the arrows turned to face the reading direction', () => {
    setDir('rtl');
    renderCarousel();
    const prev = screen.getByRole('button', { name: 'Previous task' });
    const next = screen.getByRole('button', { name: 'Next task' });
    expect(prev.querySelector('svg')).toHaveClass('rtl:rotate-180');
    expect(next.querySelector('svg')).toHaveClass('rtl:rotate-180');
  });
});

describe('WorkCarousel in a left-to-right page (unchanged)', () => {
  it('scrolls to positive offsets and reads them back', () => {
    setDir('ltr');
    const { track, scrollTo } = renderCarousel();

    fireEvent.click(screen.getByRole('button', { name: 'Next task' }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 300 }));

    Object.defineProperty(track, 'scrollLeft', { value: 600, configurable: true });
    fireEvent.scroll(track);
    expect(screen.getByTestId('today-work-position')).toHaveTextContent('3 of 3');
  });
});

// ── The picture viewer: strip, swipe, keys ───────────────────────────────────

function pic(n: number): MediaViewerItem {
  return {
    key: `m${n}:chat/c1/uuid-pic${n}.jpg`,
    attachment: {
      storageKey: `chat/c1/uuid-pic${n}.jpg`,
      filename: `pic${n}.jpg`,
      contentType: 'image/jpeg',
      size: 1000,
      kind: 'image',
      url: `https://s3.test/pic${n}?sig=old`,
    },
    source: { conversationId: 'c1', messageId: `m${n}` },
    senderLabel: `Sender ${n}`,
    createdAt: new Date(2024, 2, 5, 15, 40).toISOString(),
  };
}

const three = [pic(1), pic(2), pic(3)];

function renderViewer(initialIndex = 1) {
  renderWithProviders(
    <MediaViewer items={three} initialKey={three[initialIndex]!.key} onClose={vi.fn()} />,
    { withRouter: false },
  );
  const root = screen.getByTestId('media-viewer');
  Object.defineProperty(root, 'clientWidth', { value: 360, configurable: true });
  Object.defineProperty(root, 'clientHeight', { value: 720, configurable: true });
  const frame = screen.getByTestId('viewer-frame');
  frame.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 360, height: 720, right: 360, bottom: 720, x: 0, y: 0 }) as DOMRect;
  Object.defineProperty(frame, 'clientWidth', { value: 360, configurable: true });
  Object.defineProperty(frame, 'clientHeight', { value: 720, configurable: true });
  const img = frame.querySelector('img');
  if (img) {
    Object.defineProperty(img, 'offsetWidth', { value: 360, configurable: true });
    Object.defineProperty(img, 'offsetHeight', { value: 480, configurable: true });
  }
  return { frame };
}

let clock = 0;
let clockSpy: { mockRestore: () => void } | null = null;
/** Time is ours to advance, so a test drag has a speed (the viewer reads release speed from it). */
function startClock(): void {
  clock = 1_000_000;
  clockSpy = vi.spyOn(Date, 'now').mockImplementation(() => clock);
}
function drag(el: HTMLElement, fromX: number, toX: number): void {
  const t = (x: number) => ({ clientX: x, clientY: 400 });
  fireEvent.touchStart(el, { touches: [t(fromX)] });
  clock += 100;
  fireEvent.touchMove(el, { touches: [t((fromX + toX) / 2)] });
  clock += 100;
  fireEvent.touchMove(el, { touches: [t(toX)] });
  fireEvent.touchEnd(el, { touches: [] });
}
const settle = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 230));
  });
const activeAlt = () => within(screen.getByTestId('viewer-frame')).getByRole('img').getAttribute('alt');
const slides = () => screen.getAllByTestId('viewer-slide') as HTMLElement[];

describe('MediaViewer in a right-to-left page', () => {
  beforeEach(() => {
    startClock();
    setDir('rtl');
  });

  it('lays the strip out from the right edge: later pictures sit on the left', () => {
    renderViewer(1);
    const [older, current, newer] = slides();
    expect(older!.style.right).toBe('-100%');
    expect(current!.style.right).toBe('0%');
    expect(newer!.style.right).toBe('100%');
    expect(newer!.style.left).toBe('');
  });

  it('a swipe to the right turns to the NEXT picture, a swipe to the left to the previous one', async () => {
    const { frame } = renderViewer(1);
    drag(frame, 100, 300);
    await settle();
    expect(activeAlt()).toBe('pic3.jpg');

    cleanup();
    const second = renderViewer(1);
    drag(second.frame, 300, 100);
    await settle();
    expect(activeAlt()).toBe('pic1.jpg');
  });

  it('the strip follows the finger on screen while it drags', () => {
    const { frame } = renderViewer(1);
    fireEvent.touchStart(frame, { touches: [{ clientX: 180, clientY: 360 }] });
    fireEvent.touchMove(frame, { touches: [{ clientX: 240, clientY: 362 }] });
    fireEvent.touchMove(frame, { touches: [{ clientX: 300, clientY: 364 }] });
    expect(screen.getByTestId('viewer-track').style.transform).toBe('translate3d(120px, 0px, 0)');
    fireEvent.touchEnd(frame, { touches: [] });
  });

  it('the arrow keys point the way the picture comes from: left is forward', async () => {
    renderViewer(0);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    await settle();
    expect(activeAlt()).toBe('pic2.jpg');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await settle();
    expect(activeAlt()).toBe('pic1.jpg');
  });

  it('turns the back arrow to point the reading direction', () => {
    renderViewer(1);
    const back = screen.getByRole('button', { name: 'Back' });
    expect(back.querySelector('svg')).toHaveClass('rtl:-scale-x-100');
  });
});

describe('MediaViewer in a left-to-right page (unchanged)', () => {
  beforeEach(() => {
    startClock();
    setDir('ltr');
  });

  it('lays the strip out from the left edge, as before', () => {
    renderViewer(1);
    const [older, current, newer] = slides();
    expect(older!.style.left).toBe('-100%');
    expect(current!.style.left).toBe('0%');
    expect(newer!.style.left).toBe('100%');
    expect(newer!.style.right).toBe('');
  });

  it('a swipe left turns to the next picture, a swipe right to the previous one', async () => {
    const { frame } = renderViewer(1);
    drag(frame, 300, 100);
    await settle();
    expect(activeAlt()).toBe('pic3.jpg');

    cleanup();
    const second = renderViewer(1);
    drag(second.frame, 100, 300);
    await settle();
    expect(activeAlt()).toBe('pic1.jpg');
  });

  it('the arrow keys keep their old meaning: right is forward', async () => {
    renderViewer(0);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await settle();
    expect(activeAlt()).toBe('pic2.jpg');
  });
});

// ── The composer: slide to cancel a voice note ───────────────────────────────

describe('Composer slide-to-cancel', () => {
  function pressMic() {
    // The mic never finishes opening: the press-and-hold overlay stays up.
    recorder.start.mockImplementation(() => {
      recorder.session += 1;
      return new Promise(() => {});
    });
    renderWithProviders(<Composer onSend={vi.fn()} />);
    const mic = screen.getByRole('button', { name: 'Record voice message' });
    fireEvent.pointerDown(mic, { pointerId: 1, clientX: 0, clientY: 0 });
    return mic;
  }

  it('right to left: sliding RIGHT (towards the message box) arms cancel, sliding left does not', async () => {
    setDir('rtl');
    const mic = pressMic();
    expect(screen.getByText('Slide to cancel')).toBeInTheDocument();

    await act(async () => {
      fireEvent.pointerMove(mic, { pointerId: 1, clientX: -120, clientY: 0 });
    });
    expect(screen.getByText('Slide to cancel')).toBeInTheDocument();

    await act(async () => {
      fireEvent.pointerMove(mic, { pointerId: 1, clientX: 120, clientY: 0 });
    });
    expect(screen.queryByText('Slide to cancel')).not.toBeInTheDocument();
    // The hint rides along with the finger, to the right.
    const hint = screen.getByText('Release to cancel').parentElement as HTMLElement;
    expect(hint.style.transform).toBe('translateX(120px)');
  });

  it('right to left: the overlay sits between the page edges and clears the mic at the end', () => {
    setDir('rtl');
    pressMic();
    const overlay = screen.getByText('Slide to cancel').closest('.absolute') as HTMLElement;
    expect(overlay).toHaveClass('start-2');
    expect(overlay).toHaveClass('end-[3.875rem]');
    expect(overlay.className).not.toMatch(/(^|\s)(left|right)-/);
    // The chevron before "Slide to cancel" is turned over.
    expect(overlay.querySelector('svg.rtl\\:-scale-x-100')).not.toBeNull();
  });

  it('left to right: sliding LEFT arms cancel, as before', async () => {
    setDir('ltr');
    const mic = pressMic();
    await act(async () => {
      fireEvent.pointerMove(mic, { pointerId: 1, clientX: 120, clientY: 0 });
    });
    expect(screen.getByText('Slide to cancel')).toBeInTheDocument();

    await act(async () => {
      fireEvent.pointerMove(mic, { pointerId: 1, clientX: -120, clientY: 0 });
    });
    expect(screen.queryByText('Slide to cancel')).not.toBeInTheDocument();
    const hint = screen.getByText('Release to cancel').parentElement as HTMLElement;
    expect(hint.style.transform).toBe('translateX(-120px)');
  });
});

// ── Class names that follow the page direction ───────────────────────────────

describe('logical classes', () => {
  const report: TodayReport = {
    id: 'r1',
    kind: 'dsr_sales',
    status: 'ok',
    sentAt: '2026-11-24T06:00:00.000Z',
    headline: 'Sales 24,330 L',
    attachments: [],
    conversationId: 'c1',
    messageId: 'm1',
  };

  it.each(['rtl', 'ltr'] as const)('an earlier-report row uses start-aligned text and a mirrored chevron (%s)', (dir) => {
    setDir(dir);
    renderWithProviders(
      <ul>
        <EarlierRow report={report} today="2026-11-24" onOpen={vi.fn()} onSeeInChat={vi.fn()} />
      </ul>,
      { withRouter: false },
    );
    const button = screen.getByRole('button');
    expect(button).toHaveClass('text-start');
    expect(button).not.toHaveClass('text-left');
    // The row's own icon comes first; the chevron at the end is the one that points.
    expect(Array.from(button.querySelectorAll('svg')).at(-1)).toHaveClass('rtl:-scale-x-100');
  });

  it('a tile rules its end edge on the left in a right-to-left page', () => {
    expect(TILE_RULE).toContain('shadow-[inset_-1px_-1px_0_var(--color-border)]');
    expect(TILE_RULE).toContain('rtl:shadow-[inset_1px_-1px_0_var(--color-border)]');
  });
});
