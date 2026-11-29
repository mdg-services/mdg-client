import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The catalog chunks are not under test here: a language change would otherwise import its words.
vi.mock('@/lib/i18n', () => ({ loadCatalog: () => Promise.resolve() }));

describe('shellLangOf', () => {
  it('says nothing for the default nobody chose, and the code once it is the dealer\'s own', async () => {
    const { shellLangOf } = await import('./langSetup');
    expect(shellLangOf({ lang: 'hi', explicit: false })).toBeNull();
    expect(shellLangOf({ lang: 'hi', explicit: true })).toBe('hi');
    expect(shellLangOf({ lang: 'ta', explicit: false })).toBe('ta');
    expect(shellLangOf({ lang: 'ur', explicit: true })).toBe('ur');
  });
});

describe('telling the phone shell the language', () => {
  const post = vi.fn();
  const sent = () => post.mock.calls.map(([raw]) => JSON.parse(raw as string));

  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    window.ReactNativeWebView = { postMessage: post };
  });
  afterEach(() => {
    delete window.ReactNativeWebView;
  });

  it('says "none chosen yet" at start, then each language as it is picked, once', async () => {
    const { installLangLoader } = await import('./langSetup');
    const { useLangStore } = await import('@/store/lang');

    installLangLoader();
    expect(sent()).toEqual([{ type: 'lang:set', lang: null }]);

    // Choosing the default on purpose changes `explicit` only: the shell must still hear it.
    useLangStore.getState().setLang('hi');
    useLangStore.getState().setLang('ta');
    useLangStore.getState().setLang('ta');
    expect(sent()).toEqual([
      { type: 'lang:set', lang: null },
      { type: 'lang:set', lang: 'hi' },
      { type: 'lang:set', lang: 'ta' },
    ]);
  });

  it('tells the shell the saved language at start, and installs only once', async () => {
    localStorage.setItem('mdg.client.lang', JSON.stringify({ state: { lang: 'ur', explicit: true }, version: 0 }));
    const { installLangLoader } = await import('./langSetup');

    installLangLoader();
    installLangLoader();
    expect(sent()).toEqual([{ type: 'lang:set', lang: 'ur' }]);
  });

  it('does nothing outside the phone shell', async () => {
    delete window.ReactNativeWebView;
    const { installLangLoader } = await import('./langSetup');
    const { useLangStore } = await import('@/store/lang');

    installLangLoader();
    useLangStore.getState().setLang('bn');
    expect(post).not.toHaveBeenCalled();
  });
});
