import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as ApiModule from '@/lib/api';
import { api } from '@/lib/api';
import type * as I18nModule from '@/lib/i18n';
import { loadCatalog } from '@/lib/i18n';
import { useLangStore } from '@/store/lang';
import { useEnabledLangsStore } from '@/store/langsEnabled';
import { DEALER_LANGS } from '@dk/shared/types';

import {
  CATALOG_WAIT_MS,
  bootLang,
  installLangLoader,
  loadCatalogSoon,
  refreshEnabledLangs,
  switchLang,
} from './langSetup';

vi.mock('@/lib/api', async (importOriginal) => {
  const real = await importOriginal<typeof ApiModule>();
  return { ...real, api: { ...real.api, get: vi.fn() } };
});

// Everything stays real; the loader is wrapped so a test can hold a language's words back, or never deliver them.
vi.mock('@/lib/i18n', async (importOriginal) => {
  const real = await importOriginal<typeof I18nModule>();
  return { ...real, loadCatalog: vi.fn(real.loadCatalog) };
});

/** A words load that a test finishes by hand. */
function heldLoad(): { promise: Promise<void>; arrive: () => void } {
  let arrive!: () => void;
  const promise = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  return { promise, arrive };
}

/** A words load that never finishes: the chunk is stuck on a bad connection. */
const neverArrives = () => new Promise<void>(() => undefined);

beforeEach(() => {
  useLangStore.setState({ lang: 'hi', explicit: false });
  useEnabledLangsStore.setState({ enabled: DEALER_LANGS });
});

afterEach(() => {
  vi.useRealTimers();
  useEnabledLangsStore.setState({ enabled: DEALER_LANGS });
});

describe('loadCatalogSoon', () => {
  it("asks for the language's words", async () => {
    vi.mocked(loadCatalog).mockResolvedValue(undefined);
    await loadCatalogSoon('bn');
    expect(loadCatalog).toHaveBeenCalledTimes(1);
    expect(loadCatalog).toHaveBeenCalledWith('bn');
  });

  it('resolves as soon as the words are in, without waiting out the limit', async () => {
    vi.useFakeTimers();
    const held = heldLoad();
    vi.mocked(loadCatalog).mockReturnValue(held.promise);
    let done = false;
    const soon = loadCatalogSoon('ta').then(() => {
      done = true;
    });

    await vi.advanceTimersByTimeAsync(CATALOG_WAIT_MS / 3);
    expect(done).toBe(false);
    held.arrive();
    await soon;
    expect(done).toBe(true);
  });

  it('resolves within CATALOG_WAIT_MS even when the chunk never arrives', async () => {
    vi.useFakeTimers();
    vi.mocked(loadCatalog).mockReturnValue(neverArrives());
    let done = false;
    const soon = loadCatalogSoon('bn').then(() => {
      done = true;
    });

    // Still waiting one millisecond before the limit, so the wait really is the limit and not less.
    await vi.advanceTimersByTimeAsync(CATALOG_WAIT_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await soon;
    expect(done).toBe(true);
    expect(loadCatalog).toHaveBeenCalledWith('bn');
  });

  it('keeps the screen from waiting twice: words that land after the limit change nothing', async () => {
    vi.useFakeTimers();
    const held = heldLoad();
    vi.mocked(loadCatalog).mockReturnValue(held.promise);
    const soon = loadCatalogSoon('mr');
    await vi.advanceTimersByTimeAsync(CATALOG_WAIT_MS);
    await soon;
    // The chunk finally lands; nothing throws and nothing is asked for again.
    held.arrive();
    await vi.advanceTimersByTimeAsync(0);
    expect(loadCatalog).toHaveBeenCalledTimes(1);
  });
});

describe('switchLang', () => {
  it('loads the words first and flips the language only after they are in', async () => {
    vi.useFakeTimers();
    const order: string[] = [];
    const held = heldLoad();
    vi.mocked(loadCatalog).mockImplementation(async () => {
      await held.promise;
      order.push('words in');
    });
    const unsubscribe = useLangStore.subscribe((s, prev) => {
      if (s.lang !== prev.lang) order.push(`language ${s.lang}`);
    });
    try {
      const switching = switchLang('bn');
      await vi.advanceTimersByTimeAsync(0);
      expect(loadCatalog).toHaveBeenCalledWith('bn');
      // The words are still on their way: the app is still in Hindi, so no screen flashes English.
      expect(useLangStore.getState().lang).toBe('hi');

      held.arrive();
      await switching;
      expect(order).toEqual(['words in', 'language bn']);
      expect(useLangStore.getState().lang).toBe('bn');
    } finally {
      unsubscribe();
    }
  });

  it('is an explicit choice, the same as a tap on a language', async () => {
    vi.mocked(loadCatalog).mockResolvedValue(undefined);
    expect(useLangStore.getState().explicit).toBe(false);
    await switchLang('en');
    expect(useLangStore.getState().lang).toBe('en');
    expect(useLangStore.getState().explicit).toBe(true);
  });

  it('still switches, after the limit, when the words never arrive (they read English until they land)', async () => {
    vi.useFakeTimers();
    vi.mocked(loadCatalog).mockReturnValue(neverArrives());
    const switching = switchLang('te');

    await vi.advanceTimersByTimeAsync(CATALOG_WAIT_MS - 1);
    expect(useLangStore.getState().lang).toBe('hi');
    await vi.advanceTimersByTimeAsync(1);
    await switching;
    expect(useLangStore.getState().lang).toBe('te');
  });

  it('puts the page right to left for Urdu and back to left to right for the next language', async () => {
    await switchLang('ur');
    expect(useLangStore.getState().lang).toBe('ur');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ur');

    await switchLang('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('marks the page with the language it switched to, so Odia text gets its extra line height', async () => {
    await switchLang('or');
    expect(loadCatalog).toHaveBeenCalledWith('or');
    expect(useLangStore.getState().lang).toBe('or');
    expect(document.documentElement.lang).toBe('or');
    expect(document.documentElement.dir).toBe('ltr');
  });
});

describe('bootLang', () => {
  it('has the words of the language restored from storage ready before the first paint', async () => {
    useLangStore.setState({ lang: 'gu', explicit: true });
    vi.mocked(loadCatalog).mockResolvedValue(undefined);
    await bootLang();
    expect(loadCatalog).toHaveBeenCalledWith('gu');
    // Booting reads the language; it never changes it.
    expect(useLangStore.getState().lang).toBe('gu');
  });

  it('shows the app after the limit when the words are slow, rather than a blank screen', async () => {
    vi.useFakeTimers();
    useLangStore.setState({ lang: 'kn', explicit: true });
    vi.mocked(loadCatalog).mockReturnValue(neverArrives());
    let done = false;
    const booting = bootLang().then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(CATALOG_WAIT_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await booting;
    expect(done).toBe(true);
  });
});

describe('refreshEnabledLangs', () => {
  it('turns off the languages the server has switched off; the three base languages stay', async () => {
    vi.mocked(api.get).mockResolvedValue({ ok: true, data: { enabled: ['bn'] } } as never);
    await refreshEnabledLangs();
    expect(api.get).toHaveBeenCalledWith('/v1/languages');
    expect(useEnabledLangsStore.getState().enabled).toEqual(['hi', 'hl', 'en', 'bn']);
  });

  it('turns every language back on when the server says so', async () => {
    useEnabledLangsStore.getState().setEnabled(['bn']);
    expect(useEnabledLangsStore.getState().enabled).toHaveLength(4);
    vi.mocked(api.get).mockResolvedValue({
      ok: true,
      data: { enabled: [...DEALER_LANGS] },
    } as never);
    await refreshEnabledLangs();
    expect(useEnabledLangsStore.getState().enabled).toEqual(DEALER_LANGS);
  });

  it('keeps every language when the call fails (an older server, or no network), and does not throw', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('offline'));
    await expect(refreshEnabledLangs()).resolves.toBeUndefined();
    expect(useEnabledLangsStore.getState().enabled).toEqual(DEALER_LANGS);
    expect(useEnabledLangsStore.getState().enabled).toHaveLength(13);
  });

  it('after a good answer, a failed call leaves that answer in place', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ ok: true, data: { enabled: ['bn'] } } as never);
    await refreshEnabledLangs();
    expect(useEnabledLangsStore.getState().enabled).toEqual(['hi', 'hl', 'en', 'bn']);

    vi.mocked(api.get).mockRejectedValueOnce(new Error('offline'));
    await refreshEnabledLangs();
    expect(useEnabledLangsStore.getState().enabled).toEqual(['hi', 'hl', 'en', 'bn']);
  });

  it.each([
    ['an answer with no list', { ok: true, data: {} }],
    ['an empty list', { ok: true, data: { enabled: [] } }],
    ['a list of codes nobody knows', { ok: true, data: { enabled: ['xx', 'zz'] } }],
    ['a list that is not a list', { ok: true, data: { enabled: 'bn' } }],
    ['an answer with no data', { ok: true }],
  ])('keeps every language on %s', async (_what, answer) => {
    vi.mocked(api.get).mockResolvedValue(answer as never);
    await refreshEnabledLangs();
    expect(useEnabledLangsStore.getState().enabled).toEqual(DEALER_LANGS);
  });

  it('keeps every language when the call answers with nothing at all', async () => {
    vi.mocked(api.get).mockResolvedValue(undefined as never);
    await expect(refreshEnabledLangs()).resolves.toBeUndefined();
    expect(useEnabledLangsStore.getState().enabled).toEqual(DEALER_LANGS);
  });
});

// Last in the file: installing the loader is for the life of the page, so every test after it would see it.
describe('installLangLoader', () => {
  it('fetches the words of whatever language is set later, once per change, and installs only once', () => {
    vi.mocked(loadCatalog).mockResolvedValue(undefined);
    installLangLoader();
    installLangLoader();
    vi.mocked(loadCatalog).mockClear();

    // The account's language arriving after sign-in, say.
    useLangStore.setState({ lang: 'ta' });
    expect(loadCatalog).toHaveBeenCalledTimes(1);
    expect(loadCatalog).toHaveBeenCalledWith('ta');

    // Setting the same language again (or another field) asks for nothing.
    useLangStore.setState({ lang: 'ta', explicit: true });
    expect(loadCatalog).toHaveBeenCalledTimes(1);

    useLangStore.setState({ lang: 'ml' });
    expect(loadCatalog).toHaveBeenCalledTimes(2);
    expect(loadCatalog).toHaveBeenLastCalledWith('ml');
  });
});
