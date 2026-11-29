import * as React from 'react';

import { cn } from '@/lib/cn';
import { loadCatalog } from '@/lib/i18n';
import { useEnabledLangs } from '@/store/langsEnabled';
import { htmlLangOf, type Lang } from '@/store/lang';
import { DEALER_LANGUAGES, type DealerScript } from '@dk/shared/types';

/** Scripts whose letters are taller than Latin and Devanagari ones (stacked marks, conjuncts, Naskh): they get more line height. */
const TALL_SCRIPTS: ReadonlySet<DealerScript> = new Set(['orya', 'beng', 'telu', 'taml', 'gujr', 'knda', 'mlym', 'guru', 'arab']);
function leadingOf(script: DealerScript): string {
  return TALL_SCRIPTS.has(script) ? 'leading-relaxed' : 'leading-snug';
}

/**
 * The two pieces both language screens are made of: the list of languages, and
 * the sample that shows what picking one means. Used by the first-open picker
 * (`ChooseLanguageScreen`) and by Settings → Language (`LanguageSheet`).
 *
 * Every word here is the language's OWN (its name, its hint, its sample), never
 * the app's current language: a person who has landed in a language they cannot
 * read must still find theirs. The list is `DEALER_LANGS`, so a language added
 * there shows up here with nothing else to change.
 *
 * Thirteen rows at most (the languages the server has switched on, `useEnabledLangs`):
 * `min-h-[60px]` is a floor, not a height, and the screens around it scroll, so a small
 * phone shows the first rows and scrolls to the rest. Indic and Arabic-script letters are
 * taller than Latin ones, so those rows and samples are given more line height
 * (`leading-relaxed`). Urdu reads right to left: its name, hint and sample carry
 * `dir="rtl"` so they align and break the way an Urdu reader expects, whatever the
 * page's own direction is. Picking a row starts fetching that language's words, so the
 * confirm button is instant.
 */
export function LanguageOptions({
  value,
  onPick,
  label,
  langs,
}: {
  value: Lang | null;
  onPick: (lang: Lang) => void;
  label: string;
  /** Which languages to list; default: the ones the server has switched on. */
  langs?: readonly Lang[];
}) {
  const enabled = useEnabledLangs();
  const list = langs ?? enabled;
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
      {list.map((code) => {
        const info = DEALER_LANGUAGES[code];
        const on = code === value;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={info.name}
            lang={htmlLangOf(code)}
            onClick={() => {
              void loadCatalog(code);
              onPick(code);
            }}
            className={cn(
              'flex min-h-[60px] w-full items-center gap-4 rounded-lg border-2 px-4 text-start active:bg-wa-row-active',
              on ? 'border-wa-accent bg-wa-select' : 'border-wa-divider bg-wa-bar',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                on ? 'border-wa-accent' : 'border-wa-bar-icon',
              )}
            >
              {on ? <span className="h-2.5 w-2.5 rounded-full bg-wa-accent" /> : null}
            </span>
            <span className="min-w-0 flex-1" dir={info.dir}>
              <span className={cn('block text-start text-subheading text-wa-bar-text', leadingOf(info.script))}>
                {info.name}
              </span>
              <span className={cn('block text-start text-meta text-wa-meta', leadingOf(info.script))}>
                {info.hint}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * What picking `lang` means, said in `lang`: one plain line, then a message from
 * MDG exactly as it will arrive — a chat bubble on the chat's own wallpaper.
 *
 * The sample sits BELOW four rows, so on a small phone it starts off screen: when
 * the language changes it scrolls itself into view (clear of the sticky button
 * under it). `revealOnMount` does the same when it first appears, for the screen
 * that draws it only after a pick; the Settings sheet opens on the current
 * language and must not jump.
 */
export function LanguageSample({
  lang,
  revealOnMount = false,
}: {
  lang: Lang;
  revealOnMount?: boolean;
}) {
  const info = DEALER_LANGUAGES[lang];
  const ref = React.useRef<HTMLDivElement>(null);
  const first = React.useRef(true);
  React.useEffect(() => {
    const isFirst = first.current;
    first.current = false;
    if (isFirst && !revealOnMount) return;
    // jsdom and a few old WebViews have no scrollIntoView: nothing to do there.
    ref.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [lang, revealOnMount]);
  const lead = leadingOf(info.script);
  return (
    <div
      ref={ref}
      data-testid="language-sample"
      lang={htmlLangOf(lang)}
      dir={info.dir}
      aria-live="polite"
      className="scroll-mb-24 rounded-lg bg-wa-wallpaper p-3"
    >
      <p className={cn('text-meta text-wa-bubble-text', lead)}>{info.sample.explain}</p>
      <div className="mt-2 max-w-[85%] rounded-lg rounded-ss-none bg-wa-in px-3 py-2 shadow-sm">
        <p className="text-meta font-medium text-wa-accent">MDG</p>
        <p className={cn('text-body text-wa-bubble-text', lead)}>{info.sample.example}</p>
      </div>
    </div>
  );
}
