import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as ApiModule from '@/lib/api';
import { api } from '@/lib/api';
import { resetEmbeddedForTests } from '@/lib/embedMode';
import { useAuthStore } from '@/store/auth';
import { useLangStore } from '@/store/lang';
import { useEnabledLangsStore } from '@/store/langsEnabled';
import { usePushStore, type PushState } from '@/store/push';
import { renderWithProviders, resetStores, signIn } from '@/test/utils';
import { DEALER_LANGS, DEALER_LANGUAGES } from '@dk/shared/types';

vi.mock('@/lib/api', async (orig) => {
  const actual = await orig<typeof ApiModule>();
  return { ...actual, api: { ...actual.api, get: vi.fn(), patch: vi.fn() } };
});

const { SettingsPage } = await import('./SettingsPage');

/** A stand-in for each place a row leads, so the test reads where a tap went. */
const DESTINATIONS = [
  '/settings/profile',
  '/settings/account',
  '/settings/team',
  '/services',
  '/staff',
  '/payments',
  '/settings/help',
  '/settings/new-pump-guide',
  '/login',
];

function renderSettings(route = '/settings') {
  useLangStore.setState({ lang: 'en', explicit: true });
  return renderWithProviders(
    <Routes>
      <Route path="/chat" element={<Link to="/settings">open-settings</Link>} />
      <Route path="/settings" element={<SettingsPage />} />
      {DESTINATIONS.map((path) => (
        <Route key={path} path={path} element={<div>{`went:${path}`}</div>} />
      ))}
    </Routes>,
    { route, withRouter: true },
  );
}

const rows = () =>
  screen
    .getAllByRole('button')
    // Everything below the profile row and above the end, by its title text.
    .map((b) => b.textContent ?? '');

beforeEach(() => {
  vi.mocked(api.patch).mockResolvedValue({} as never);
  // The sheets lock the page's scroll, and jsdom has no `scrollTo` to do it with.
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});

afterEach(() => {
  resetStores();
  useEnabledLangsStore.setState({ enabled: DEALER_LANGS });
  usePushStore.setState({ pushState: 'unknown' });
  delete (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView;
});

describe('SettingsPage — what is on it', () => {
  it('lists the owner\'s rows in WhatsApp order, with a line saying what is behind each', () => {
    signIn({ id: 'owner', name: 'Ramesh Kumar', role: 'dealer-owner', email: 'ramesh@pump.in' });
    renderSettings();

    const text = rows();
    const order = [
      'Account',
      'Language',
      'Your team',
      'Your services',
      'Warriors & points',
      'Help videos',
      'Log out',
    ];
    const positions = order.map((title) => text.findIndex((t) => t.startsWith(title)));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);

    // Each row says one thing under its title.
    expect(screen.getByText('Change your password, or delete your account')).toBeInTheDocument();
    expect(screen.getByText('Add your manager or a partner')).toBeInTheDocument();
    expect(screen.getByText('Learn the app with short videos')).toBeInTheDocument();
  });

  it('for someone planning a pump: a Kavach Shuruaat row with the plan state, and no outlet rows', async () => {
    vi.mocked(api.get).mockResolvedValue({
      active: false,
      paidThrough: null,
      bill: { state: 'sent', amountPaise: 23482, autopay: true },
    } as never);
    signIn({ id: 'owner', name: 'Sunita', role: 'dealer-owner', dealerStatus: 'PLANNING' });
    renderSettings();

    expect(await screen.findByText('Waiting for payment')).toBeInTheDocument();
    expect(vi.mocked(api.get)).toHaveBeenCalledWith('/v1/me/planner');
    const text = rows();
    for (const gone of ['Your team', 'Your services', 'Warriors & points', 'IDs & passwords']) {
      expect(text.some((t) => t.startsWith(gone))).toBe(false);
    }
    fireEvent.click(screen.getByRole('button', { name: /Kavach Shuruaat/ }));
    expect(await screen.findByText('went:/settings/new-pump-guide')).toBeInTheDocument();
  });

  // ── billing ── What is due and the receipts, read-only; the owner's, like the bill.
  it('has a "Payments & receipts" row for the owner that leads to the read-only Payments page', () => {
    signIn({ role: 'dealer-owner' });
    renderSettings();
    expect(screen.getByText('Your bills, receipts and GST invoices')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Payments & receipts').closest('button')!);
    expect(screen.getByText('went:/payments')).toBeInTheDocument();
  });

  it('says it in Hindi, and leaves it out for a manager', () => {
    signIn({ role: 'dealer-owner' });
    renderSettings();
    cleanup();
    signIn({ role: 'dealer-staff' });
    renderSettings();
    expect(screen.queryByText('Payments & receipts')).not.toBeInTheDocument();
    cleanup();
    signIn({ role: 'dealer-owner' });
    useLangStore.setState({ lang: 'hi', explicit: true });
    renderWithProviders(
      <Routes>
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>,
      { route: '/settings', withRouter: true },
    );
    expect(screen.getByText('भुगतान और रसीदें')).toBeInTheDocument();
  });

  it('is headed Settings, with a back arrow', () => {
    signIn({ role: 'dealer-owner' });
    renderSettings();
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
  });

  it('shows the profile row first: name, role, and the phone', () => {
    signIn({ name: 'Ramesh Kumar', role: 'dealer-owner', email: 'r@pump.in', phone: '9876543210' });
    renderSettings();
    const profile = screen.getByText('Ramesh Kumar').closest('button')!;
    expect(within(profile).getByText('Owner')).toBeInTheDocument();
    expect(within(profile).getByText('9876543210')).toBeInTheDocument();
    // The phone, when there is one, stands in for the email.
    expect(within(profile).queryByText('r@pump.in')).not.toBeInTheDocument();
  });

  it('falls back to the email when no phone is on file', () => {
    signIn({ name: 'Ramesh Kumar', role: 'dealer-owner', email: 'r@pump.in' });
    renderSettings();
    expect(screen.getByText('r@pump.in')).toBeInTheDocument();
  });

  // Only the owner runs the team, and the server refuses everyone else.
  it('leaves "Your team" out for a manager, who still gets Warriors & points', () => {
    signIn({ role: 'dealer-staff' });
    renderSettings();
    expect(screen.queryByText('Your team')).not.toBeInTheDocument();
    expect(screen.getByText('Warriors & points')).toBeInTheDocument();
  });

  // MDG asks for papers, the register page and Pump health photos IN THE CHAT now,
  // so Settings has no door to a screen for any of them. A row coming back would
  // be a screen the app no longer has.
  it.each(['Your papers', 'Density register', 'Pump health'])(
    'has no "%s" row — that is asked in the chat now',
    (title) => {
      signIn({ role: 'dealer-owner' });
      renderSettings();
      expect(screen.queryByText(title)).not.toBeInTheDocument();
    },
  );

  it('never asks the server about the density service or a Kavach programme', () => {
    signIn({ role: 'dealer-owner' });
    renderSettings();
    expect(api.get).not.toHaveBeenCalled();
  });

  it('says so, with the bar still on screen, when nobody is signed in', () => {
    renderSettings();
    expect(screen.getByText('Not signed in')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });
});

describe('SettingsPage — where a row goes', () => {
  beforeEach(() => {
    signIn({ role: 'dealer-owner', name: 'Ramesh Kumar' });
  });

  it.each([
    ['Ramesh Kumar', '/settings/profile'],
    ['Account', '/settings/account'],
    ['Your team', '/settings/team'],
    ['Your services', '/services'],
    ['Warriors & points', '/staff'],
  ])('%s opens %s', (title, path) => {
    renderSettings();
    fireEvent.click(screen.getByText(title).closest('button')!);
    expect(screen.getByText(`went:${path}`)).toBeInTheDocument();
  });

  // The guide website is retired: the videos play in the app now.
  it('opens the Help videos screen inside the app, and never a web page', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    renderSettings();
    fireEvent.click(screen.getByText('Help videos').closest('button')!);
    expect(screen.getByText('went:/settings/help')).toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
  });
});

describe('SettingsPage — the back arrow', () => {
  beforeEach(() => signIn({ role: 'dealer-owner' }));

  it('goes back to where the dealer came from', async () => {
    renderSettings('/chat');
    fireEvent.click(screen.getByText('open-settings'));
    expect(await screen.findByText('Settings')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('open-settings')).toBeInTheDocument();
  });

  // Opened cold from a notification there is nothing behind it: Back would walk
  // off the app, so the arrow takes the dealer home — Today (ADR 0055).
  it('goes to Today when Settings was the first thing opened', async () => {
    useLangStore.setState({ lang: 'en', explicit: true });
    renderWithProviders(
      <Routes>
        <Route path="/" element={<div>today-page</div>} />
        <Route path="/chat" element={<div>chat-list</div>} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>,
      { route: '/settings', withRouter: true },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('today-page')).toBeInTheDocument();
    expect(screen.queryByText('chat-list')).not.toBeInTheDocument();
  });
});

describe('SettingsPage — the back arrow in the extension\'s side panel', () => {
  beforeEach(() => {
    signIn({ role: 'dealer-owner' });
    window.sessionStorage.setItem('dk.embed', 'extension');
    resetEmbeddedForTests({ framed: true });
  });
  afterEach(() => {
    window.sessionStorage.removeItem('dk.embed');
    resetEmbeddedForTests();
  });

  // The panel has no Today: opened cold, the arrow goes back to its chat.
  it('goes to the chat list when Settings was the first thing opened', async () => {
    useLangStore.setState({ lang: 'en', explicit: true });
    renderWithProviders(
      <Routes>
        <Route path="/" element={<div>today-page</div>} />
        <Route path="/chat" element={<div>chat-list</div>} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>,
      { route: '/settings', withRouter: true },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('chat-list')).toBeInTheDocument();
    expect(screen.queryByText('today-page')).not.toBeInTheDocument();
  });
});

describe('SettingsPage — language', () => {
  beforeEach(() => signIn({ role: 'dealer-owner' }));

  it('names the current language under the row', () => {
    renderSettings();
    const row = screen.getByText('Language').closest('button')!;
    expect(within(row).getByText('English')).toBeInTheDocument();
  });

  it('opens a sheet with every language, each named in its own script, in the registry order', () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    const sheet = screen.getByRole('dialog', { name: 'Language' });
    const options = within(sheet).getAllByRole('radio', { name: /./ });
    expect(options).toHaveLength(13);
    expect(options.map((o) => o.getAttribute('aria-label'))).toEqual(
      DEALER_LANGS.map((code) => DEALER_LANGUAGES[code].name),
    );
    // The first three are the base languages, spelled out so a registry mix-up cannot hide.
    expect(options.slice(0, 3).map((o) => o.getAttribute('aria-label'))).toEqual(['हिंदी', 'Hinglish', 'English']);
    expect(within(sheet).getByRole('radio', { name: 'English' })).toBeChecked();
    expect(within(sheet).getByRole('radio', { name: DEALER_LANGUAGES.or.name })).not.toBeChecked();
    // Each row shows its own hint, in its own letters.
    for (const code of DEALER_LANGS) {
      const row = within(sheet).getByRole('radio', { name: DEALER_LANGUAGES[code].name });
      expect(within(row).getByText(DEALER_LANGUAGES[code].hint)).toBeInTheDocument();
    }
    // The sample says what the current choice means, in that language.
    expect(within(sheet).getByTestId('language-sample')).toHaveTextContent('will now come in English');
  });

  it('switches the whole app at once, shows the sample, saves it, and closes on Done', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('radio', { name: 'हिंदी' }));

    // The account is updated and saved at once; the screens flip once the words are in (a short wait).
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'hi' });
    expect(useAuthStore.getState().user?.lang).toBe('hi');
    await waitFor(() => expect(useLangStore.getState().lang).toBe('hi'));
    expect(await screen.findByText('सेटिंग')).toBeInTheDocument();
    expect(screen.getByTestId('language-sample')).toHaveTextContent('हिंदी में आएँगे');
    fireEvent.click(screen.getByRole('button', { name: 'हो गया' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // The page stays in the new language.
    expect(screen.getByText('सेटिंग')).toBeInTheDocument();
  });

  it('switches to Hinglish: the page reads Hindi in English letters', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('radio', { name: 'Hinglish' }));
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'hl' });
    await waitFor(() => expect(useLangStore.getState().lang).toBe('hl'));
    expect(await screen.findByText(/Hinglish mein aayenge/)).toBeInTheDocument();
    expect(screen.getByTestId('language-sample')).toHaveTextContent('Hinglish mein aayenge');
  });

  it('switches to Odia: the page reads Odia, the language is saved, and the sample is in Odia', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('radio', { name: 'ଓଡ଼ିଆ' }));
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'or' });
    expect(useAuthStore.getState().user?.lang).toBe('or');
    await waitFor(() => expect(useLangStore.getState().lang).toBe('or'), { timeout: 3000 });
    expect(await screen.findByText(/ଓଡ଼ିଆରେ ଆସିବ/)).toBeInTheDocument();
    expect(screen.getByTestId('language-sample')).toHaveAttribute('lang', 'or');
    // Its name is the one thing that is never translated, so a lost reader finds the way back.
    expect(screen.getByRole('radio', { name: 'ଓଡ଼ିଆ' })).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'ହୋଇଗଲା' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // The row under "Settings → Language" now names Odia in Odia.
    expect(screen.getAllByText('ଓଡ଼ିଆ').length).toBeGreaterThan(0);
  });

  it('switches to Bengali: its own sample, saved as { lang: "bn" }, and the page is marked Bengali', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.bn.name }));
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'bn' });
    expect(useAuthStore.getState().user?.lang).toBe('bn');
    await waitFor(() => expect(useLangStore.getState().lang).toBe('bn'), { timeout: 3000 });
    const sample = await screen.findByTestId('language-sample');
    expect(sample).toHaveTextContent(DEALER_LANGUAGES.bn.sample.example);
    expect(sample).toHaveAttribute('lang', 'bn');
    expect(screen.getByRole('radio', { name: DEALER_LANGUAGES.bn.name })).toBeChecked();
    expect(document.documentElement.lang).toBe('bn');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('switches to Urdu: the page turns right to left and the sample is drawn right to left', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.ur.name }));
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'ur' });
    await waitFor(() => expect(useLangStore.getState().lang).toBe('ur'), { timeout: 3000 });
    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(document.documentElement.lang).toBe('ur');
    const sample = await screen.findByTestId('language-sample');
    expect(sample).toHaveAttribute('dir', 'rtl');
    expect(sample).toHaveTextContent(DEALER_LANGUAGES.ur.sample.example);
    // Switching back to a left-to-right language puts the page back.
    fireEvent.click(screen.getByRole('radio', { name: 'English' }));
    await waitFor(() => expect(document.documentElement.dir).toBe('ltr'));
  });

  it('the kill switch: with only Bengali left on, the sheet lists Hindi, Hinglish, English and Bengali', () => {
    useEnabledLangsStore.getState().setEnabled(['bn']);
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    const sheet = screen.getByRole('dialog', { name: 'Language' });
    const options = within(sheet).getAllByRole('radio', { name: /./ });
    expect(options.map((o) => o.getAttribute('aria-label'))).toEqual(
      (['hi', 'hl', 'en', 'bn'] as const).map((code) => DEALER_LANGUAGES[code].name),
    );
    expect(within(sheet).queryByRole('radio', { name: DEALER_LANGUAGES.or.name })).not.toBeInTheDocument();
  });

  it('does not call the server when the dealer picks the language they already have', () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('radio', { name: 'English' }));
    expect(api.patch).not.toHaveBeenCalled();
  });

  it('survives a failed save: the language still switches', async () => {
    vi.mocked(api.patch).mockRejectedValue(new Error('offline'));
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('radio', { name: 'हिंदी' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalled());
    await waitFor(() => expect(useLangStore.getState().lang).toBe('hi'));
  });

  // A sheet that Back walked straight through would take the dealer off Settings.
  it("closes on the phone's Back button and leaves Settings where it is", async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    act(() => window.history.back());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('closes on a tap outside it', () => {
    renderSettings();
    fireEvent.click(screen.getByText('Language').closest('button')!);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('SettingsPage — log out', () => {
  let logout: ReturnType<typeof vi.fn>;
  const realLogout = useAuthStore.getState().logout;

  beforeEach(() => {
    signIn({ role: 'dealer-owner' });
    // The real one reaches for the push bridge and a network; what matters here
    // is that it was called, and that the session ended.
    logout = vi.fn(() => useAuthStore.setState({ token: null, user: null }));
    useAuthStore.setState({ logout: logout as unknown as () => void });
  });
  afterEach(() => useAuthStore.setState({ logout: realLogout }));

  it('is the last row, in red, and asks before it does anything', () => {
    renderSettings();
    const row = screen.getByText('Log out').closest('button')!;
    expect(screen.getByText('Log out').className).toContain('text-danger');
    expect(rows().at(-1)).toBe('Log out');

    fireEvent.click(row);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('keeps the dealer signed in when they cancel', () => {
    renderSettings();
    fireEvent.click(screen.getByText('Log out').closest('button')!);
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('signs out and goes to the login screen when they confirm', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Log out').closest('button')!);
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Log out' }));
    expect(logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('went:/login')).toBeInTheDocument();
  });

  it('is cancelled by the phone\'s Back button', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Log out').closest('button')!);
    act(() => window.history.back());
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(logout).not.toHaveBeenCalled();
  });
});

describe('SettingsPage — the legal pages', () => {
  beforeEach(() => signIn({ role: 'dealer-owner' }));

  it('has a Privacy policy row and a Terms of service row, above Log out', () => {
    renderSettings();
    const text = rows();
    const privacy = text.findIndex((t) => t.startsWith('Privacy policy'));
    const terms = text.findIndex((t) => t.startsWith('Terms of service'));
    expect(privacy).toBeGreaterThan(text.findIndex((t) => t.startsWith('Help videos')));
    expect(terms).toBe(privacy + 1);
    expect(text.at(-1)).toBe('Log out');
  });

  // The website pages open in the phone's own browser (the shell hands an https
  // link to Safari or Chrome), and never replace the app's own screen.
  it.each([
    ['Privacy policy', 'https://mdgservices.in/privacy'],
    ['Terms of service', 'https://mdgservices.in/terms'],
  ])('%s opens %s in a new window, cut off from the app', (title, url) => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    renderSettings();
    fireEvent.click(screen.getByText(title).closest('button')!);
    expect(open).toHaveBeenCalledWith(url, '_blank', 'noopener');
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('says both in Hindi', () => {
    renderSettings();
    cleanup();
    signIn({ role: 'dealer-owner' });
    useLangStore.setState({ lang: 'hi', explicit: true });
    renderWithProviders(
      <Routes>
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>,
      { route: '/settings', withRouter: true },
    );
    expect(screen.getByText('प्राइवेसी पॉलिसी')).toBeInTheDocument();
    expect(screen.getByText('सेवा की शर्तें')).toBeInTheDocument();
  });
});

describe('SettingsPage — the Notifications row', () => {
  let postMessage: ReturnType<typeof vi.fn>;
  const posted = () => postMessage.mock.calls.map(([raw]) => JSON.parse(raw as string));

  beforeEach(() => {
    signIn({ role: 'dealer-owner' });
    postMessage = vi.fn();
  });

  function renderInApp(state: PushState) {
    (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView = { postMessage };
    usePushStore.setState({ pushState: state });
    return renderSettings();
  }

  // A browser has no phone to switch anything on.
  it('is not there outside the app', () => {
    usePushStore.setState({ pushState: 'ask' });
    renderSettings();
    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();
  });

  it('is not there where there is nothing to turn on (Expo Go, a build with no notifications)', () => {
    renderInApp('unavailable');
    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();
  });

  it('sits with the other settings, after Language and before the team', () => {
    renderInApp('on');
    const text = rows();
    const at = (title: string) => text.findIndex((t) => t.startsWith(title));
    expect(at('Notifications')).toBeGreaterThan(at('Language'));
    expect(at('Notifications')).toBeLessThan(at('Your team'));
  });

  it.each([
    ['on', 'On'],
    ['off', 'Off — tap to turn on in Settings'],
    ['ask', 'Not turned on yet'],
    // An older shell that never said: asking again is harmless, so it reads as "not yet".
    ['unknown', 'Not turned on yet'],
  ] as const)('while %s it says "%s"', (state, line) => {
    renderInApp(state);
    const row = screen.getByText('Notifications').closest('button')!;
    expect(within(row).getByText(line)).toBeInTheDocument();
  });

  it('never asked: a tap lets the phone show its prompt', () => {
    renderInApp('ask');
    fireEvent.click(screen.getByText('Notifications').closest('button')!);
    expect(posted()).toEqual([{ type: 'push:register' }]);
  });

  it('refused: a tap opens the phone\'s Settings — asking again cannot work', () => {
    renderInApp('off');
    fireEvent.click(screen.getByText('Notifications').closest('button')!);
    expect(posted()).toEqual([{ type: 'permission:openSettings' }]);
  });

  it('on: a tap opens the phone\'s Settings, so it can be changed', () => {
    renderInApp('on');
    fireEvent.click(screen.getByText('Notifications').closest('button')!);
    expect(posted()).toEqual([{ type: 'permission:openSettings' }]);
  });

  it('follows the phone: the line changes the moment the answer arrives', () => {
    renderInApp('ask');
    act(() => usePushStore.setState({ pushState: 'on' }));
    const row = screen.getByText('Notifications').closest('button')!;
    expect(within(row).getByText('On')).toBeInTheDocument();
  });

  it('says it in Hindi', () => {
    renderInApp('off');
    cleanup();
    (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView = { postMessage };
    signIn({ role: 'dealer-owner' });
    useLangStore.setState({ lang: 'hi', explicit: true });
    renderWithProviders(
      <Routes>
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>,
      { route: '/settings', withRouter: true },
    );
    expect(screen.getByText('नोटिफ़िकेशन')).toBeInTheDocument();
    expect(screen.getByText('बंद — सेटिंग में चालू करने के लिए दबाइए')).toBeInTheDocument();
  });
});
