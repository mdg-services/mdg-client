import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  DEALER_LANGUAGES,
  DEFAULT_DEALER_LANG,
  isDealerLang,
  isRtl,
  type DealerLang,
  type User,
} from '@dk/shared/types';

/**
 * The languages the dealer app speaks — one list for the whole system,
 * `shared/types/dealerLanguage.ts`. Hindi is the default (ADR 0008).
 */
export type Lang = DealerLang;

interface LangState {
  lang: Lang;
  /**
   * True once the member has *explicitly* chosen a language via the toggle.
   * Once set, a returning-member server preference never silently overrides it.
   */
  explicit: boolean;
  /** Set the language and mark the choice as explicit (a deliberate user pick). */
  setLang: (lang: Lang) => void;
  /**
   * Adopt the language stored on the member's account (best-effort, on load),
   * but ONLY if the member has not already made an explicit local choice. This
   * lets a returning member land in their saved language without stomping a
   * fresh pick made on this device.
   */
  setLangFromUser: (user: Pick<User, 'lang'> | null | undefined) => void;
}

export const useLangStore = create<LangState>()(
  persist(
    (set, get) => ({
      // Hindi-first: the dealer audience reads Hindi more comfortably (ADR 0008).
      lang: DEFAULT_DEALER_LANG,
      explicit: false,
      setLang: (lang) => set({ lang, explicit: true }),
      setLangFromUser: (user) => {
        if (get().explicit) return;
        const serverLang = user?.lang;
        if (isDealerLang(serverLang)) {
          // Adopt without marking explicit — it's the account default, not a
          // deliberate on-device pick.
          set({ lang: serverLang });
        }
      },
    }),
    {
      name: 'mdg.client.lang',
      partialize: (s) => ({ lang: s.lang, explicit: s.explicit }),
    },
  ),
);

/**
 * What `<html lang>` says for each language (`DEALER_LANGUAGES[lang].htmlLang`). The page starts as
 * `en` (index.html); keeping it true matters: the stylesheet gives Indic text its extra line room under
 * `html:lang(xx)` (index.css), and a phone that has to pick a font for Indic letters goes by it.
 * Hinglish is Hindi in Latin letters (`hi-Latn`).
 */
/** The `lang="…"` value for text written in `lang` (for a `lang` attribute on one element). */
export function htmlLangOf(lang: Lang): string {
  return DEALER_LANGUAGES[lang].htmlLang;
}

/**
 * Point `<html lang>` and `<html dir>` at the reader's language: Urdu reads right to left, so the whole page mirrors
 * (logical Tailwind properties and `rtl:` variants do the rest). A no-op where there is no page (and never throws).
 */
export function applyDocumentLang(lang: Lang): void {
  try {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = htmlLangOf(lang);
      document.documentElement.dir = isRtl(lang) ? 'rtl' : 'ltr';
    }
  } catch {
    // No document to mark: nothing to do.
  }
}

// Mark the page now (the language was just restored from storage) and on every change.
applyDocumentLang(useLangStore.getState().lang);
useLangStore.subscribe((s) => applyDocumentLang(s.lang));

/** Imperative accessor for use outside React (e.g. formatting helpers). */
export function getLang(): Lang {
  return useLangStore.getState().lang;
}
