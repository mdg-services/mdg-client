import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as ApiModule from '@/lib/api';
import { ApiError, api } from '@/lib/api';
import { useLangStore, type Lang } from '@/store/lang';
import { makeAutopayStatus } from '@/test/payments';
import { renderWithProviders, resetStores, signIn } from '@/test/utils';
import type { DealerAutopayStatus, GuideVideoListItem, GuideVideoPlay } from '@dk/shared/types';

vi.mock('@/lib/api', async (orig) => {
  const actual = await orig<typeof ApiModule>();
  return { ...actual, api: { ...actual.api, get: vi.fn() } };
});

const { HelpVideosPage } = await import('./HelpVideosPage');

function video(over: Partial<GuideVideoListItem> = {}): GuideVideoListItem {
  return {
    id: 'app_tour',
    title: { hi: 'ऐप कैसे चलाएं', en: 'How the app works' },
    summary: { hi: 'चैट, रिपोर्ट और सेटिंग', en: 'Chat, reports and settings' },
    durationMs: 94_900,
    service: null,
    available: true,
    ...over,
  };
}

function play(over: Partial<GuideVideoPlay> = {}): GuideVideoPlay {
  return {
    id: 'app_tour',
    title: { hi: 'ऐप कैसे चलाएं', en: 'How the app works' },
    url: 'https://bucket.test/guides/app-tour-hi-v2.mp4?sig=abc',
    durationMs: 94_900,
    startSec: 0,
    ...over,
  };
}

const AUTOPAY_PATH = '/v1/payments/me/autopay';

/**
 * The server answers by address: the list, one video, or the owner's autopay
 * (nothing to show unless a test says otherwise; `'pending'` never answers).
 */
function serve(
  list: GuideVideoListItem[] | Error,
  playFor: (id: string) => GuideVideoPlay | Error = () => play(),
  autopay: DealerAutopayStatus | Error | 'pending' = makeAutopayStatus(null),
) {
  vi.mocked(api.get).mockImplementation(((path: string) => {
    if (path === AUTOPAY_PATH) {
      if (autopay === 'pending') return new Promise(() => undefined);
      return autopay instanceof Error ? Promise.reject(autopay) : Promise.resolve(autopay);
    }
    if (path === '/v1/me/guide-videos') {
      return list instanceof Error ? Promise.reject(list) : Promise.resolve(list);
    }
    const id = decodeURIComponent(path.replace('/v1/me/guide-videos/', ''));
    const out = playFor(id);
    return out instanceof Error ? Promise.reject(out) : Promise.resolve(out);
  }) as never);
}

function renderPage(lang: Lang = 'en', role: 'dealer-owner' | 'dealer-staff' = 'dealer-owner') {
  signIn({ id: 'owner', role });
  useLangStore.setState({ lang, explicit: true });
  return renderWithProviders(
    <Routes>
      <Route path="/settings/help" element={<HelpVideosPage />} />
      <Route path="/settings/autopay" element={<div>went:autopay</div>} />
      <Route path="/settings" element={<div>went:settings</div>} />
      <Route path="/chat" element={<div>went:chat</div>} />
      <Route path="/chat/:id" element={<div>went:thread</div>} />
    </Routes>,
    { route: '/settings/help', withRouter: true },
  );
}

beforeEach(() => {
  vi.mocked(api.get).mockReset();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  // jsdom has no media: a <video> there never loads and never plays.
  vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
});

afterEach(() => resetStores());

describe('HelpVideosPage — the list', () => {
  it('asks the server for this member\'s videos and lists each with its length', async () => {
    serve([
      video(),
      video({ id: 'add_manager', title: { hi: 'मैनेजर जोड़ें', en: 'Add your manager' }, durationMs: 60_000 }),
    ]);
    renderPage();

    expect(await screen.findByText('How the app works')).toBeInTheDocument();
    expect(screen.getByText('Add your manager')).toBeInTheDocument();
    // It says which phone is asking, so an iPhone is not shown Android-only steps.
    expect(api.get).toHaveBeenCalledWith('/v1/me/guide-videos', { platform: 'web' });
    expect(screen.getByText('1:35')).toBeInTheDocument();
    expect(screen.getByText('1:00')).toBeInTheDocument();
    expect(screen.getAllByText('Chat, reports and settings')).toHaveLength(2);
  });

  // Some videos walk through screens that exist only on Android. The server
  // drops those for an iPhone, but only if the request says which phone it is.
  it.each(['ios', 'android'] as const)('says it is %s when the shell does', async (platform) => {
    (window as unknown as { __DK_NATIVE_PLATFORM__?: string }).__DK_NATIVE_PLATFORM__ = platform;
    try {
      serve([video()]);
      renderPage();
      expect(await screen.findByText('How the app works')).toBeInTheDocument();
      expect(api.get).toHaveBeenCalledWith('/v1/me/guide-videos', { platform });
    } finally {
      delete (window as unknown as { __DK_NATIVE_PLATFORM__?: string }).__DK_NATIVE_PLATFORM__;
    }
  });

  it('is headed Help videos with a back arrow, and says it in Hindi when the app is in Hindi', async () => {
    serve([video()]);
    renderPage('hi');
    expect(await screen.findByText('ऐप कैसे चलाएं')).toBeInTheDocument();
    expect(screen.getByText('मदद के वीडियो')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'वापस' })).toBeInTheDocument();
  });

  it('leaves out a video that has no file yet, instead of showing a row that cannot play', async () => {
    serve([video(), video({ id: 'papers', title: { hi: 'कागज़', en: 'Papers' }, available: false })]);
    renderPage();
    expect(await screen.findByText('How the app works')).toBeInTheDocument();
    expect(screen.queryByText('Papers')).not.toBeInTheDocument();
  });

  it('says there are no videos, and still offers the chat, when none can play', async () => {
    serve([video({ available: false })]);
    renderPage();
    expect(await screen.findByText('No videos yet')).toBeInTheDocument();
    expect(screen.getByText('Ask in chat')).toBeInTheDocument();
  });

  it('says it could not load, with a way to try again and a way out', async () => {
    serve(new ApiError(500, 'INTERNAL', 'boom'));
    renderPage();
    expect(await screen.findByText('The videos did not load')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();

    serve([video()]);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('How the app works')).toBeInTheDocument();
  });

  it('shows no address of the old video website, and nothing about paying', async () => {
    serve([video()]);
    const { container } = renderPage();
    await screen.findByText('How the app works');
    expect(container.innerHTML).not.toMatch(/guide\.mdgservices/i);
    expect(container.querySelector('a[href]')).toBeNull();
    expect(container.textContent ?? '').not.toMatch(/\b(pay|payment|razorpay|upi)\b/i);
  });
});

/**
 * The words and the voice, in the reader's language (ADR 0062). The library writes a video's title and summary in as
 * many languages as it has, and says which languages have a cut narrated in them (`langs`). A line under the title
 * says which voice is in the video: nothing for a Hindi or Hinglish reader, "In <language>" when the video has that
 * reader's own cut, "Narrated in Hindi" (in the reader's words) when it has only Hindi.
 */
describe('HelpVideosPage — the words and the voice in the reader\u2019s language', () => {
  const dsr = (over: Partial<GuideVideoListItem> = {}) =>
    video({
      id: 'svc_dsr',
      title: { hi: 'रोज़ की बिक्री', en: 'The daily sales report', bn: 'দৈনিক বিক্রির রিপোর্ট', mr: 'रोजचा विक्री अहवाल' },
      summary: { hi: 'हर दिन की बिक्री', en: 'Every day of sales', bn: 'প্রতিদিনের বিক্রি' },
      langs: ['bn'],
      ...over,
    });
  const note = () => screen.queryByTestId('video-narration');

  it('shows a Bengali reader the Bengali words and "In বাংলা", for a video that has the Bengali cut', async () => {
    serve([dsr()]);
    renderPage('bn');
    expect(await screen.findByText('দৈনিক বিক্রির রিপোর্ট')).toBeInTheDocument();
    expect(screen.getByText('প্রতিদিনের বিক্রি')).toBeInTheDocument();
    expect(note()).toHaveTextContent('In বাংলা');
    expect(note()).toHaveAttribute('data-narration', 'own');
    expect(screen.queryByText('Narrated in Hindi')).not.toBeInTheDocument();
  });

  it('says nothing about the voice to a Hindi reader, and shows them the Hindi words', async () => {
    serve([dsr()]);
    renderPage('hi');
    expect(await screen.findByText('रोज़ की बिक्री')).toBeInTheDocument();
    expect(note()).not.toBeInTheDocument();
    expect(screen.queryByText('हिंदी में सुनाया गया')).not.toBeInTheDocument();
  });

  it('says nothing about the voice to a Hinglish reader either (Hindi is what they hear)', async () => {
    serve([dsr(), video()]);
    renderPage('hl');
    // Hinglish reads the English words of a video, and hears Hindi.
    expect(await screen.findByText('The daily sales report')).toBeInTheDocument();
    expect(note()).not.toBeInTheDocument();
    expect(screen.queryByText('Hindi mein bola gaya')).not.toBeInTheDocument();
  });

  it('tells a Marathi reader the video is narrated in Hindi when the only cut besides Hindi is Bengali, with the Marathi title', async () => {
    serve([dsr()]);
    renderPage('mr');
    expect(await screen.findByText('रोजचा विक्री अहवाल')).toBeInTheDocument();
    // Marathi has its own words for the line now: the reader is told in Marathi that the voice is Hindi.
    expect(note()).toHaveTextContent('हिंदीमध्ये सांगितलेले');
    expect(note()).toHaveAttribute('data-narration', 'hindi');
  });

  it('tells an English reader a Hindi-only video is narrated in Hindi, and says it in Hindi words nowhere', async () => {
    serve([video()]);
    renderPage('en');
    expect(await screen.findByText('How the app works')).toBeInTheDocument();
    expect(note()).toHaveTextContent('Narrated in Hindi');
  });

  it('says it once per video, under that video, and only on the videos that need it', async () => {
    serve([
      dsr(),
      video({ id: 'add_manager', title: { hi: 'मैनेजर जोड़ें', en: 'Add your manager', bn: 'ম্যানেজার যোগ করুন' }, langs: ['bn', 'mr'] }),
      video({ id: 'papers', title: { hi: 'कागज़', en: 'Papers' } }),
    ]);
    renderPage('bn');
    await screen.findByText('দৈনিক বিক্রির রিপোর্ট');
    const rows = within(screen.getByTestId('help-videos')).getAllByRole('listitem');
    // Bengali cut on the first two; the third is Hindi only, so a Bengali reader is told so.
    expect(within(rows[0]!).getByTestId('video-narration')).toHaveTextContent('In বাংলা');
    expect(within(rows[1]!).getByTestId('video-narration')).toHaveTextContent('In বাংলা');
    expect(within(rows[2]!).getByTestId('video-narration')).toHaveTextContent('হিন্দিতে বলা');
    expect(screen.getAllByTestId('video-narration')).toHaveLength(3);
  });

  it('reads English words for a language the video has no words in, and still says which voice it has', async () => {
    serve([dsr({ title: { hi: 'रोज़ की बिक्री', en: 'The daily sales report' }, summary: { hi: 'सार', en: 'Every day of sales' }, langs: ['bn'] })]);
    renderPage('mr');
    expect(await screen.findByText('The daily sales report')).toBeInTheDocument();
    expect(screen.getByText('Every day of sales')).toBeInTheDocument();
    expect(note()).toHaveTextContent('हिंदीमध्ये सांगितलेले');
  });
});

describe('HelpVideosPage — the chapters of the cut being played', () => {
  const chaptersOf = (...labels: string[]) =>
    labels.map((label, i) => ({ startSec: i * 20, label: { hi: label, en: label, bn: label } }));

  it('shows no row to jump from while a video has one chapter or none', async () => {
    serve([video()], () => play({ chapters: chaptersOf('Start') }));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));
    await screen.findByTestId('guide-video');
    expect(screen.queryByTestId('guide-video-chapters')).not.toBeInTheDocument();
  });

  it('lists the chapters the server sent, named in the reader’s language, and the first is lit', async () => {
    serve([video()], () =>
      play({
        chapters: [
          { startSec: 0, label: { hi: 'शुरू', en: 'Start', bn: 'শুরু' } },
          { startSec: 14, label: { hi: 'आगे', en: 'Next', bn: 'পরে' } },
          { startSec: 33, label: { hi: 'आख़िर', en: 'End', bn: 'শেষ' } },
        ],
      }),
    );
    renderPage('bn');
    fireEvent.click(await screen.findByRole('button', { name: /^প্লে করুন / }));
    const strip = await screen.findByTestId('guide-video-chapters');
    expect(within(strip).getAllByRole('button').map((b) => b.textContent)).toEqual(['শুরু', 'পরে', 'শেষ']);
    expect(within(strip).getByRole('button', { name: 'শুরু' })).toHaveAttribute('aria-current', 'true');
    expect(within(strip).getByRole('button', { name: 'পরে' })).not.toHaveAttribute('aria-current');
  });

  it('jumps the film to a chapter on a tap, and lights that chapter', async () => {
    serve([video()], () => play({ chapters: chaptersOf('One', 'Two', 'Three') }));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));
    const el = (await screen.findByTestId('guide-video')) as HTMLVideoElement;
    fireEvent.click(within(await screen.findByTestId('guide-video-chapters')).getByRole('button', { name: 'Three' }));
    expect(el.currentTime).toBe(40);
    expect(screen.getByRole('button', { name: 'Three' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'One' })).not.toHaveAttribute('aria-current');
  });

  it('lights the chapter the film opens in when it opens at one', async () => {
    serve([video()], () => play({ startSec: 25, chapters: chaptersOf('One', 'Two', 'Three') }));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));
    await screen.findByTestId('guide-video');
    expect(await screen.findByRole('button', { name: 'Two' })).toHaveAttribute('aria-current', 'true');
  });
});

describe('HelpVideosPage — playing', () => {
  it('opens the in-app player with a fresh link for the video that was tapped', async () => {
    serve([video()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));

    const sheet = await screen.findByRole('dialog', { name: 'How the app works' });
    const el = await within(sheet).findByTestId('guide-video');
    expect(el.getAttribute('src')).toBe('https://bucket.test/guides/app-tour-hi-v2.mp4?sig=abc#t=0.1');
    // The native timeline fills left to right in every language, also inside a right to left page.
    expect(el).toHaveAttribute('dir', 'ltr');
    expect(api.get).toHaveBeenCalledWith('/v1/me/guide-videos/app_tour', { start: undefined });
  });

  it('opens at the chapter the server names', async () => {
    serve([video()], () => play({ startSec: 46 }));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));
    const el = await screen.findByTestId('guide-video');
    expect(el.getAttribute('src')).toMatch(/#t=46$/);
  });

  it('closes on the cross, and the list is still there', async () => {
    serve([video()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));
    await screen.findByTestId('guide-video');
    fireEvent.click(screen.getByRole('button', { name: 'Close video' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('How the app works')).toBeInTheDocument();
  });

  it("closes on the phone's Back button and does not leave the screen", async () => {
    serve([video()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));
    await screen.findByTestId('guide-video');
    act(() => window.history.back());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('How the app works')).toBeInTheDocument();
  });

  it('asks for one fresh link when the phone cannot play the first, then says so in words', async () => {
    let n = 0;
    serve([video()], () => play({ url: `https://bucket.test/v.mp4?sig=${++n}` }));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));

    const first = await screen.findByTestId('guide-video');
    expect(first.getAttribute('src')).toContain('sig=1');
    fireEvent.error(first);
    await waitFor(() => expect(screen.getByTestId('guide-video').getAttribute('src')).toContain('sig=2'));

    fireEvent.error(screen.getByTestId('guide-video'));
    expect(await screen.findByText("This video didn't play. Tap to try again.")).toBeInTheDocument();
    expect(screen.queryByTestId('guide-video')).not.toBeInTheDocument();

    // A tap tries again from the start.
    fireEvent.click(screen.getByText("This video didn't play. Tap to try again."));
    await waitFor(() => expect(screen.getByTestId('guide-video').getAttribute('src')).toContain('sig=3'));
  });

  it('says so when the server will not give a link', async () => {
    serve([video()], () => new ApiError(404, 'NOT_FOUND', 'no'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Play How the app works' }));
    expect(await screen.findByText("This video didn't play. Tap to try again.")).toBeInTheDocument();
  });
});

describe('HelpVideosPage — ask in chat', () => {
  it('opens the member\'s chat (the list, when none is loaded yet)', async () => {
    serve([video()]);
    renderPage();
    await screen.findByText('How the app works');
    fireEvent.click(screen.getByText('Ask in chat').closest('button')!);
    expect(await screen.findByText('went:chat')).toBeInTheDocument();
  });

  it('is offered on a failed load too', async () => {
    serve(new ApiError(500, 'INTERNAL', 'boom'));
    renderPage();
    await screen.findByText('The videos did not load');
    expect(screen.getByText('Ask in chat')).toBeInTheDocument();
  });
});

describe('HelpVideosPage — the back arrow', () => {
  it('goes to Settings when the screen was opened cold', async () => {
    serve([video()]);
    renderPage();
    await screen.findByText('How the app works');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('went:settings')).toBeInTheDocument();
  });
});

describe('HelpVideosPage — the autopay row', () => {
  /** The row is a button whose first line is "Autopay" (or ऑटोपे). */
  const row = (title = 'Autopay') => screen.queryByRole('button', { name: new RegExp(`^${title}`) });

  it('shows at the very top, above the intro and the videos, for the owner', async () => {
    serve([video()], undefined, makeAutopayStatus());
    renderPage();

    const autopay = await screen.findByRole('button', { name: /^Autopay/ });
    expect(within(autopay).getByText('₹3,540 a month · next 24 Nov')).toBeInTheDocument();
    const intro = screen.getByText('Short videos in Hindi. Tap one to watch.');
    const list = await screen.findByTestId('help-videos');
    // Document order: the autopay row, then the intro, then the videos.
    expect(autopay.compareDocumentPosition(intro) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(autopay.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith(AUTOPAY_PATH);
  });

  it('says what each state is, in two lines that wrap and are never cut', async () => {
    const states = [
      [{ state: 'setting_up', nextDebitOn: null }, 'Waiting for your approval'],
      [{ state: 'on' }, '₹3,540 a month · next 24 Nov'],
      [{ state: 'failing' }, 'Last payment did not go through'],
      [{ state: 'off', nextDebitOn: null }, 'Off · works till 24 Nov'],
    ] as const;
    for (const [over, words] of states) {
      serve([video()], undefined, makeAutopayStatus(over));
      const view = renderPage();
      const sub = await screen.findByText(words);
      expect(sub.className).not.toMatch(/truncate|line-clamp/);
      view.unmount();
      resetStores();
    }
  });

  it('is in Hindi when the app is', async () => {
    serve([video()], undefined, makeAutopayStatus());
    renderPage('hi');

    const autopay = await screen.findByRole('button', { name: /^ऑटोपे/ });
    expect(within(autopay).getByText(/^₹3,540 हर महीने · अगली 24 नव/)).toBeInTheDocument();
  });

  it('opens the Autopay screen', async () => {
    serve([video()], undefined, makeAutopayStatus());
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^Autopay/ }));
    expect(await screen.findByText('went:autopay')).toBeInTheDocument();
  });

  it('is not there when there is no autopay to show', async () => {
    serve([video()], undefined, makeAutopayStatus(null));
    renderPage();
    await screen.findByText('How the app works');
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(AUTOPAY_PATH));
    expect(row()).not.toBeInTheDocument();
    expect(screen.queryByText(/Waiting for your approval|a month/)).not.toBeInTheDocument();
  });

  it('is not there for a manager, who is not even asked about it', async () => {
    serve([video()], undefined, makeAutopayStatus());
    renderPage('en', 'dealer-staff');
    await screen.findByText('How the app works');
    expect(row()).not.toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith(AUTOPAY_PATH);
  });

  it('is not there while it loads, and the videos do not wait on it', async () => {
    serve([video()], undefined, 'pending');
    renderPage();
    expect(await screen.findByText('How the app works')).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(AUTOPAY_PATH));
    expect(row()).not.toBeInTheDocument();
    expect(screen.getByText('Ask in chat')).toBeInTheDocument();
  });

  // A row that vanished when the link was slow left the owner with no way to find
  // the stop button. It stays, leads to the Autopay screen (which has its own
  // Try again), and the videos still show.
  it('is still there when it fails, saying so, and the videos still show', async () => {
    serve([video()], undefined, new ApiError(500, 'INTERNAL', 'boom'));
    renderPage();
    expect(await screen.findByText('How the app works')).toBeInTheDocument();
    const autopay = await screen.findByRole('button', { name: /^Autopay/ });
    expect(within(autopay).getByText('Could not load just now. Tap to open.')).toBeInTheDocument();
    expect(screen.queryByText("We couldn't load your autopay")).not.toBeInTheDocument();
    // No amount or date is made up.
    expect(within(autopay).queryByText(/₹/)).not.toBeInTheDocument();

    fireEvent.click(autopay);
    expect(await screen.findByText('went:autopay')).toBeInTheDocument();
  });

  it('says the same in Hindi when it fails', async () => {
    serve([video()], undefined, new ApiError(0, 'TIMEOUT', 'Request timed out'));
    renderPage('hi');
    const autopay = await screen.findByRole('button', { name: /^ऑटोपे/ });
    expect(within(autopay).getByText('अभी लोड नहीं हुआ। खोलने के लिए छुएँ।')).toBeInTheDocument();
  });

  it('is not drawn for a manager even though nothing was asked', async () => {
    serve([video()], undefined, new ApiError(500, 'INTERNAL', 'boom'));
    renderPage('en', 'dealer-staff');
    await screen.findByText('How the app works');
    expect(row()).not.toBeInTheDocument();
  });

  it('is there beside a failed video list too, so the owner can still reach it', async () => {
    serve(new ApiError(500, 'INTERNAL', 'boom'), undefined, makeAutopayStatus());
    renderPage();
    expect(await screen.findByText('The videos did not load')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^Autopay/ })).toBeInTheDocument();
  });

  it('adds no link to the page', async () => {
    serve([video()], undefined, makeAutopayStatus());
    const { container } = renderPage();
    await screen.findByRole('button', { name: /^Autopay/ });
    await screen.findByText('How the app works');
    expect(container.querySelector('a[href]')).toBeNull();
    expect(container.innerHTML).not.toMatch(/guide\.mdgservices|razorpay/i);
  });
});
