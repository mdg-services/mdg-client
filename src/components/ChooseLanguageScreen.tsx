import { QueryClientContext } from '@tanstack/react-query';
import * as React from 'react';
import { ArtIcon } from '@/components/ArtIcon';
import { useMobileExperience } from '@/lib/useMobileExperience';
import './mobileLanguage.css';
import { cn } from '@/lib/cn';

import { LanguageOptions, LanguageSample } from '@/components/LanguageChoice';
import { invalidateTodayFeed } from '@/hooks/api/useTodayFeed';
import { api } from '@/lib/api';
import { switchLang } from '@/lib/langSetup';
import { useAuthStore } from '@/store/auth';
import type { Lang } from '@/store/lang';
import { DEALER_LANGUAGES } from '@dk/shared/types';

/**
 * The words before a language is picked, in every language at once (a person who
 * has not chosen yet cannot be addressed in one). Kept as separate pieces, one
 * script each, so no line mixes Hindi and Odia letters inside a single string.
 */
const GROUP_LABEL = ['भाषा', 'Bhasha', 'Language'].join(' · ');
const CONTINUE_LABEL = ['आगे बढ़ें', 'Continue'].join(' · ');

/**
 * The first thing a dealer sees after signing in, once (owner, 17 Nov 2026):
 * which language should everything come in — the app, the chat, the report
 * cards, the notifications, the AI's answers.
 *
 * One screen, one big choice per language the server has switched on (up to thirteen: Hindi, Hinglish,
 * English, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Odia, Malayalam, Punjabi), each
 * named in its own script. Tapping one shows, in that language, what it
 * means and a message as it will really arrive; the button under it (also in
 * that language) saves it. Nothing else is asked. Shown to anyone whose account
 * has `langChosenAt: null` — new dealers, and every existing one once, since
 * Hinglish and English are new choices. Settings → Language changes it later.
 */
export function ChooseLanguageScreen() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [picked, setPicked] = React.useState<Lang | null>(null);
  // Owner's design (15 Dec 2026): a 3D globe-with-scripts picture, bigger rows, a navy Continue.
  const mobile = useMobileExperience();
  const qc = React.useContext(QueryClientContext);

  const confirm = React.useCallback(() => {
    if (!picked) return;
    // The language's words were already being fetched since the tap that picked it; switch once
    // they are in (a short wait at most), so no screen flashes English first.
    void switchLang(picked);
    // Show the app straight away; the save follows the person across phones.
    if (user) setUser({ ...user, lang: picked, langChosenAt: new Date().toISOString() });
    // Today mounts the moment the choice is confirmed and asks for its feed in parallel with
    // this save, so it may be answered in the old language: ask again once the save is done.
    void api
      .patch<{ ok: boolean; data: typeof user }>('/v1/me', { lang: picked })
      .then(() => {
        if (qc) invalidateTodayFeed(qc);
      })
      .catch(() => undefined);
  }, [picked, setUser, user, qc]);

  return (
    <div className={cn('flex min-h-full flex-1 flex-col bg-wa-bar safe-bottom', mobile && 'mobile-choose-lang')}>
      <div className={mobile ? 'flex-1 px-5 pb-4 pt-6' : 'flex-1 px-5 pb-4 pt-10'}>
        {mobile ? <ArtIcon name="lang-globe" size={150} className="mobile-choose-lang__art" /> : null}
        <h1 lang="hi" className="text-title leading-tight text-wa-bar-text">
          अपनी भाषा चुनें
        </h1>
        <p lang="en" className="mt-1 text-body leading-snug text-wa-meta">
          Apni bhasha chuniye · Choose your language
        </p>

        <div className="mt-6">
          <LanguageOptions value={picked} onPick={setPicked} label={GROUP_LABEL} />
        </div>

        {picked ? (
          <div className="mt-5">
            <LanguageSample lang={picked} revealOnMount />
          </div>
        ) : null}
      </div>

      <div className="sticky bottom-0 bg-wa-bar px-5 pb-5 pt-2">
        <button
          type="button"
          disabled={!picked}
          onClick={confirm}
          className={cn('flex min-h-[48px] w-full items-center justify-center rounded-lg bg-wa-accent px-3 py-2 text-center text-cta leading-snug text-white active:opacity-90 disabled:opacity-40', mobile && 'mobile-choose-lang__go')}
        >
          {picked ? DEALER_LANGUAGES[picked].confirm : CONTINUE_LABEL}
        </button>
      </div>
    </div>
  );
}

/** Does this signed-in person still have to pick? Only dealer logins, and only a `null` from the server. */
export function mustChooseLanguage(
  user: { role?: string; langChosenAt?: string | null } | null | undefined,
): boolean {
  if (!user) return false;
  if (user.role !== 'dealer-owner' && user.role !== 'dealer-staff') return false;
  // `undefined` = a server from before this screen existed: never block on it.
  return user.langChosenAt === null;
}
