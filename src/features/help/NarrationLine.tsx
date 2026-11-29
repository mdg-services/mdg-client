import { useT } from '@/lib/i18n';
import type { Lang } from '@/store/lang';
import type { DealerLang } from '@dk/shared/types';

import { narrationNote } from './helpView';

/**
 * The one small line under a video's title that says which voice is in it (ADR 0062): "In বাংলা" when the video has a
 * cut narrated in the reader's own language, "Narrated in Hindi" (in the reader's language) when it has only the Hindi
 * one, and nothing for a Hindi or Hinglish reader. Shared by the Help list and the "Your videos" list, so both say the
 * same thing in the same way. Quiet on purpose: micro text in the muted colour, never a badge.
 */
export function NarrationLine({
  langs,
  lang,
}: {
  /** The languages the video has its own narrated cut in (`GuideVideoListItem.langs`); absent = Hindi only. */
  langs: readonly DealerLang[] | undefined;
  /** The reader's language. */
  lang: Lang;
}) {
  const t = useT();
  const note = narrationNote(langs, lang);
  if (!note) return null;
  return (
    <span
      data-testid="video-narration"
      data-narration={note.kind}
      className="mt-0.5 block text-micro leading-snug text-wa-meta"
    >
      {note.kind === 'own' ? note.label : t('help.narratedInHindi')}
    </span>
  );
}
