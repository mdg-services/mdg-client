import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as ApiModule from '@/lib/api';
import { api } from '@/lib/api';
import type * as I18nModule from '@/lib/i18n';
import { loadCatalog } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth';
import { useLangStore } from '@/store/lang';
import { useEnabledLangsStore } from '@/store/langsEnabled';
import { renderWithProviders, resetStores, signIn } from '@/test/utils';
import { DEALER_LANGS, DEALER_LANGUAGES, type DealerLang } from '@dk/shared/types';

vi.mock('@/lib/api', async (importOriginal) => {
  const real = await importOriginal<typeof ApiModule>();
  return { ...real, api: { ...real.api, patch: vi.fn() } };
});

// Everything stays real; the loader is wrapped so a test can see which language's words were asked for.
vi.mock('@/lib/i18n', async (importOriginal) => {
  const real = await importOriginal<typeof I18nModule>();
  return { ...real, loadCatalog: vi.fn(real.loadCatalog) };
});

const { ChooseLanguageScreen, mustChooseLanguage } = await import('./ChooseLanguageScreen');

/** The order the picker lists them in (the registry's order), thirteen by default. */
const PICKER_ORDER: DealerLang[] = ['hi', 'hl', 'en', 'bn', 'mr', 'te', 'ta', 'gu', 'ur', 'kn', 'or', 'ml', 'pa'];

/** The letters each language's own name must be written in (Unicode script), never Latin for an Indic language. */
const NAME_SCRIPT: Record<DealerLang, string> = {
  hi: 'Devanagari',
  hl: 'Latin',
  en: 'Latin',
  bn: 'Bengali',
  mr: 'Devanagari',
  te: 'Telugu',
  ta: 'Tamil',
  gu: 'Gujarati',
  ur: 'Arabic',
  kn: 'Kannada',
  or: 'Oriya',
  ml: 'Malayalam',
  pa: 'Gurmukhi',
};

/** The confirm button the picker shows before anything is picked (Hindi and English together). */
const CONTINUE = /Continue/;

/** The confirm button's wording once `code` is picked: the language's own. */
const confirmOf = (code: DealerLang) => DEALER_LANGUAGES[code].confirm;

beforeEach(() => {
  resetStores();
  useEnabledLangsStore.setState({ enabled: DEALER_LANGS });
  vi.mocked(api.patch).mockResolvedValue({ ok: true, data: {} } as never);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  useEnabledLangsStore.setState({ enabled: DEALER_LANGS });
});

describe('the first-open language picker', () => {
  it('lists every enabled language in its own script, in the registry order, and nothing is picked yet', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    const options = screen.getAllByRole('radio');
    expect(options).toHaveLength(13);
    expect(options.map((o) => o.getAttribute('aria-label'))).toEqual(
      PICKER_ORDER.map((code) => DEALER_LANGUAGES[code].name),
    );
    // The first three are the base languages, spelled out so a registry mix-up cannot hide.
    expect(options.slice(0, 3).map((o) => o.getAttribute('aria-label'))).toEqual(['हिंदी', 'Hinglish', 'English']);
    expect(options.every((o) => o.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(screen.queryByTestId('language-sample')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: CONTINUE })).toBeDisabled();
  });

  it('shows each language by its own name and hint, in its own letters, marked with its own lang', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    for (const code of PICKER_ORDER) {
      const info = DEALER_LANGUAGES[code];
      const row = screen.getByRole('radio', { name: info.name });
      expect(row).toHaveAttribute('lang', info.htmlLang);
      expect(within(row).getByText(info.name)).toBeInTheDocument();
      expect(within(row).getByText(info.hint)).toBeInTheDocument();
      // The name is written in the language's own script (a lost reader recognises it on sight).
      expect(info.name).toMatch(new RegExp(`\\p{Script=${NAME_SCRIPT[code]}}`, 'u'));
      expect(row.querySelector('[dir]')).toHaveAttribute('dir', info.dir);
    }
  });

  it('has a Hindi and English heading only: the Odia-only heading line is gone', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    const { container } = renderWithProviders(<ChooseLanguageScreen />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('अपनी भाषा चुनें');
    expect(heading).toHaveAttribute('lang', 'hi');
    expect(screen.getByText('Apni bhasha chuniye · Choose your language')).toHaveAttribute('lang', 'en');
    // Nothing outside the list of languages is marked Odia: the only Odia on the screen is its own row.
    const list = screen.getByRole('radiogroup');
    const odiaOutsideList = [...container.querySelectorAll('[lang="or"]')].filter((el) => !list.contains(el));
    expect(odiaOutsideList).toHaveLength(0);
    // And no line of the heading block carries Odia letters.
    const headingBlock = heading.parentElement!;
    const outsideTheList = [...headingBlock.children].filter((el) => el !== list.parentElement);
    for (const el of outsideTheList) expect(el.textContent).not.toMatch(/\p{Script=Oriya}/u);
  });

  it('shows a sample in the picked language, with the button in it too', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    fireEvent.click(screen.getByRole('radio', { name: 'Hinglish' }));
    expect(screen.getByTestId('language-sample')).toHaveTextContent(
      'Aaj ki DSR report taiyaar hai',
    );
    expect(screen.getByRole('button', { name: 'Aage badhein' })).toBeEnabled();

    fireEvent.click(screen.getByRole('radio', { name: 'English' }));
    expect(screen.getByTestId('language-sample')).toHaveTextContent("Today's DSR report is ready");
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
  });

  it('offers Odia: its name, its sample and its own confirm button', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);

    const odia = screen.getByRole('radio', { name: DEALER_LANGUAGES.or.name });
    expect(odia).toHaveAttribute('lang', 'or');
    fireEvent.click(odia);
    expect(odia).toHaveAttribute('aria-checked', 'true');
    const sample = screen.getByTestId('language-sample');
    expect(sample).toHaveTextContent(DEALER_LANGUAGES.or.sample.example);
    expect(sample).toHaveAttribute('lang', 'or');
    expect(sample).toHaveAttribute('dir', 'ltr');
    expect(screen.getByRole('button', { name: confirmOf('or') })).toBeEnabled();
  });

  it('shows every language its own sample and its own confirm text when it is picked', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    for (const code of PICKER_ORDER) {
      const info = DEALER_LANGUAGES[code];
      fireEvent.click(screen.getByRole('radio', { name: info.name }));
      expect(screen.getByRole('radio', { name: info.name })).toHaveAttribute('aria-checked', 'true');
      const sample = screen.getByTestId('language-sample');
      expect(sample).toHaveTextContent(info.sample.explain);
      expect(sample).toHaveTextContent(info.sample.example);
      expect(sample).toHaveAttribute('lang', info.htmlLang);
      expect(sample).toHaveAttribute('dir', info.dir);
      expect(screen.getByRole('button', { name: info.confirm })).toBeEnabled();
      // One radio at a time is on.
      expect(screen.getAllByRole('radio').filter((o) => o.getAttribute('aria-checked') === 'true')).toHaveLength(1);
    }
  });

  it("draws Urdu's sample right to left, and every other language's left to right", () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.ur.name }));
    const sample = screen.getByTestId('language-sample');
    expect(sample).toHaveAttribute('dir', 'rtl');
    expect(sample).toHaveAttribute('lang', 'ur');
    expect(screen.getByRole('button', { name: confirmOf('ur') })).toBeEnabled();
    // The Urdu row itself is laid out right to left, so its name and hint align the way an Urdu reader expects.
    expect(screen.getByRole('radio', { name: DEALER_LANGUAGES.ur.name }).querySelector('[dir]')).toHaveAttribute(
      'dir',
      'rtl',
    );

    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.bn.name }));
    expect(screen.getByTestId('language-sample')).toHaveAttribute('dir', 'ltr');
  });

  it('starts loading the words of a language the moment its row is tapped', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    expect(loadCatalog).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.bn.name }));
    expect(loadCatalog).toHaveBeenCalledWith('bn');
    // Nothing is switched yet: tapping a row only picks it and warms its words.
    expect(useLangStore.getState().lang).toBe('hi');
    expect(api.patch).not.toHaveBeenCalled();
  });

  it('picking Bengali shows its sample and its own confirm text, and confirming saves { lang: "bn" }', async () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.bn.name }));
    const sample = screen.getByTestId('language-sample');
    expect(sample).toHaveTextContent('আজকের DSR রিপোর্ট তৈরি');
    expect(sample).toHaveAttribute('lang', 'bn');
    const confirm = screen.getByRole('button', { name: 'এগিয়ে যান' });
    expect(confirm).toBeEnabled();

    fireEvent.click(confirm);
    expect(api.patch).toHaveBeenCalledTimes(1);
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'bn' });
    // The account is updated at once; the screens switch once the words are in.
    expect(useAuthStore.getState().user?.lang).toBe('bn');
    await waitFor(() => expect(useLangStore.getState().lang).toBe('bn'));
    expect(document.documentElement.lang).toBe('bn');
    expect(document.documentElement.dir).toBe('ltr');
    expect(mustChooseLanguage(useAuthStore.getState().user)).toBe(false);
  });

  it('confirming Urdu turns the page right to left', async () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.ur.name }));
    fireEvent.click(screen.getByRole('button', { name: confirmOf('ur') }));
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'ur' });
    await waitFor(() => expect(useLangStore.getState().lang).toBe('ur'));
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ur');
  });

  it('switches through switchLang: the words are asked for again when the choice is confirmed', async () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.ta.name }));
    expect(loadCatalog).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: confirmOf('ta') }));
    expect(loadCatalog).toHaveBeenCalledTimes(2);
    expect(vi.mocked(loadCatalog).mock.calls.every(([code]) => code === 'ta')).toBe(true);
    await waitFor(() => expect(useLangStore.getState().lang).toBe('ta'));
  });

  it('saves Odia to the account and shows the app in it once its words are in', async () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.or.name }));
    fireEvent.click(screen.getByRole('button', { name: confirmOf('or') }));
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'or' });
    await waitFor(() => expect(useLangStore.getState().lang).toBe('or'));
    // The page itself is marked Odia, which is what gives Odia text its extra line height.
    expect(document.documentElement.lang).toBe('or');
    expect(mustChooseLanguage(useAuthStore.getState().user)).toBe(false);
  });

  it('scrolls the sample into view when a language is picked (the list is thirteen rows long)', () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    const scroll = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scroll;
    try {
      renderWithProviders(<ChooseLanguageScreen />);
      expect(scroll).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('radio', { name: DEALER_LANGUAGES.or.name }));
      expect(scroll).toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('saves the choice to the account and lets the app through', async () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    fireEvent.click(screen.getByRole('radio', { name: 'Hinglish' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aage badhein' }));
    expect(api.patch).toHaveBeenCalledWith('/v1/me', { lang: 'hl' });
    const user = useAuthStore.getState().user;
    expect(user?.lang).toBe('hl');
    expect(mustChooseLanguage(user)).toBe(false);
    await waitFor(() => expect(useLangStore.getState().lang).toBe('hl'));
  });

  it('the kill switch: with only Bengali left on, the picker lists Hindi, Hinglish, English and Bengali', () => {
    useEnabledLangsStore.getState().setEnabled(['bn']);
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    const options = screen.getAllByRole('radio');
    expect(options.map((o) => o.getAttribute('aria-label'))).toEqual(
      (['hi', 'hl', 'en', 'bn'] as const).map((code) => DEALER_LANGUAGES[code].name),
    );
    expect(screen.queryByRole('radio', { name: DEALER_LANGUAGES.or.name })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: DEALER_LANGUAGES.ur.name })).not.toBeInTheDocument();
  });

  it('the kill switch can be switched back on: every language returns to the list', () => {
    useEnabledLangsStore.getState().setEnabled(['bn']);
    signIn({ role: 'dealer-owner', langChosenAt: null });
    renderWithProviders(<ChooseLanguageScreen />);
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    act(() => useEnabledLangsStore.getState().setEnabled(DEALER_LANGS));
    expect(screen.getAllByRole('radio')).toHaveLength(13);
  });
});

describe('the Today feed after the choice', () => {
  it('is asked for again once the save has gone through, so its words follow the new language', async () => {
    signIn({ role: 'dealer-owner', langChosenAt: null });
    const { queryClient } = renderWithProviders(<ChooseLanguageScreen />);
    // Today was answered in the old language while the choice was being saved.
    queryClient.setQueryData(['today-feed'], { day: '2026-11-24' });
    expect(queryClient.getQueryState(['today-feed'])?.isInvalidated).toBe(false);
    fireEvent.click(screen.getByRole('radio', { name: 'English' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(queryClient.getQueryState(['today-feed'])?.isInvalidated).toBe(true));
  });

  it('is left as it was when the save fails', async () => {
    vi.mocked(api.patch).mockRejectedValue(new Error('offline'));
    signIn({ role: 'dealer-owner', langChosenAt: null });
    const { queryClient } = renderWithProviders(<ChooseLanguageScreen />);
    queryClient.setQueryData(['today-feed'], { day: '2026-11-24' });
    fireEvent.click(screen.getByRole('radio', { name: 'English' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalled());
    await Promise.resolve();
    expect(queryClient.getQueryState(['today-feed'])?.isInvalidated).toBe(false);
  });
});

describe('who is asked', () => {
  it('a dealer login whose account says it never chose', () => {
    expect(mustChooseLanguage({ role: 'dealer-owner', langChosenAt: null })).toBe(true);
    expect(mustChooseLanguage({ role: 'dealer-staff', langChosenAt: null })).toBe(true);
  });

  it('nobody who chose, no admin, and nobody on a server too old to say', () => {
    expect(mustChooseLanguage({ role: 'dealer-owner', langChosenAt: '2026-11-17T10:00:00Z' })).toBe(
      false,
    );
    expect(mustChooseLanguage({ role: 'admin', langChosenAt: null })).toBe(false);
    expect(mustChooseLanguage({ role: 'dealer-owner' })).toBe(false);
    expect(mustChooseLanguage(null)).toBe(false);
  });
});
