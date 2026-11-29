import { api } from '@/lib/api';
import { loadCatalog } from '@/lib/i18n';
import { postToNative } from '@/lib/nativeBridge';
import { useEnabledLangsStore } from '@/store/langsEnabled';
import { useLangStore, type Lang } from '@/store/lang';
import { DEFAULT_DEALER_LANG } from '@dk/shared/types';

/**
 * Starting up in, and switching to, a language (ADR 0062).
 *
 * A language beyond Hindi, Hinglish and English is a separate chunk of words (`i18n.<code>.ts`) and,
 * where one is written, a words overlay. Both are fetched the first time somebody reads that
 * language, so a Hindi or English reader never downloads a byte of them.
 */

/** How long a screen waits for a language's words before it shows what it has (English for a gap). */
export const CATALOG_WAIT_MS = 1500;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Load a language's words, but never wait longer than {@link CATALOG_WAIT_MS}: the catalog keeps loading and the screen redraws when it lands. */
export async function loadCatalogSoon(lang: Lang): Promise<void> {
  await Promise.race([loadCatalog(lang), wait(CATALOG_WAIT_MS)]);
}

/**
 * Switch the app to `lang`: fetch its words first (briefly), then flip every screen at once, so
 * there is no flash of English between the tap and the new words.
 */
export async function switchLang(lang: Lang): Promise<void> {
  await loadCatalogSoon(lang);
  useLangStore.getState().setLang(lang);
}

/** Before the first paint: the language restored from storage has its words ready (or a short wait is over). */
export async function bootLang(): Promise<void> {
  await loadCatalogSoon(useLangStore.getState().lang);
}

/**
 * What to tell the phone shell about the reader's language: the code once it is the dealer's own
 * (picked on this phone, or read off their account), `null` while it is only the default nobody
 * chose, so the shell keeps its English + Hindi lines for a dealer who has not picked yet.
 */
export function shellLangOf(state: { lang: Lang; explicit: boolean }): Lang | null {
  return state.explicit || state.lang !== DEFAULT_DEALER_LANG ? state.lang : null;
}

/**
 * Keep the words loaded whatever changes the language later (the account's language arriving after
 * sign-in, a reader language set from the server). Idempotent.
 *
 * It also tells the phone shell the language (`lang:set`, mdg-app lib/shellStrings.ts): the shell
 * draws its own offline and load-failure screens, and cannot ask this page for the language when the
 * page is what failed to load. Said on every page load and whenever it changes; a no-op in a browser.
 */
let installed = false;
export function installLangLoader(): void {
  if (installed) return;
  installed = true;
  let last = useLangStore.getState().lang;
  useLangStore.subscribe((s) => {
    if (s.lang === last) return;
    last = s.lang;
    void loadCatalog(s.lang);
  });

  // `told` starts unset so the first call always speaks, even for "none chosen yet": that clears
  // a language the shell kept from an earlier install. It tracks what was SAID, not the language,
  // because choosing the default language on purpose changes `explicit` and nothing else.
  let told: Lang | null | undefined;
  const tellShell = (s: { lang: Lang; explicit: boolean }) => {
    const next = shellLangOf(s);
    if (next === told) return;
    told = next;
    postToNative({ type: 'lang:set', lang: next });
  };
  tellShell(useLangStore.getState());
  useLangStore.subscribe(tellShell);
}

/** Ask the server which languages are on (the kill switch). Silent on any failure: every language stays offered. */
export async function refreshEnabledLangs(): Promise<void> {
  try {
    const res = await api.get<{ ok: boolean; data?: { enabled?: unknown } }>('/v1/languages');
    useEnabledLangsStore.getState().setEnabled(res.data?.enabled);
  } catch {
    // An older server, or no network: keep offering every language.
  }
}
