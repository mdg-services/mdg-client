import type { SceneSubject } from '@/components/mobile/SceneArt';

import { formatDuration } from '@/lib/uploadAttachment';
import type { Lang } from '@/store/lang';
import type { DealerLang, GuideVideoListItem } from '@dk/shared/types';
import { DEALER_LANGUAGES, sayIn } from '@dk/shared/types';

/**
 * What the Help videos screen decides before it draws anything.
 *
 * Kept as plain functions so the rules are checkable without a screen: which
 * videos are shown, in which language their words are, and how a start second
 * becomes a link.
 */

/**
 * The videos a dealer can actually watch. The server already leaves out what must
 * not appear in the app (a video for WhatsApp only, the team's own videos); this
 * drops the ones it knows about but has not got a file for yet. A row that
 * cannot play is a dead control, and a dealer on a slow link should never have to
 * find that out by tapping it.
 */
export function playableVideos(list: GuideVideoListItem[] | undefined): GuideVideoListItem[] {
  return (list ?? []).filter((v) => v.available);
}

const guideScenes: Partial<Record<string, SceneSubject>> = {
  'dsr-report': 'fuel-nozzle',
  'credit-dod-monitoring': 'pastel-credit',
  'load-planner': 'pastel-order',
  'stock-check': 'pastel-stock',
  'water-ingress-testing': 'pastel-water',
  'ro-supply-status': 'pastel-supply',
  'mock-drill': 'pastel-drill',
  'tt-density': 'pastel-density',
  'washroom-declaration': 'pastel-document',
  'inspection-reports': 'safety-kit',
};

export function guideArtwork(service: GuideVideoListItem['service']): SceneSubject {
  return (service && guideScenes[service]) || 'guide-cover';
}

/** Some catalogue versions also send a poster with the list item. */
export function guidePoster(video: GuideVideoListItem): string | undefined {
  return 'posterUrl' in video && typeof video.posterUrl === 'string' ? video.posterUrl : undefined;
}

/** The video's own words follow the dealer's language; the voice in it is Hindi either way. */
export function videoTitle(v: GuideVideoListItem, lang: Lang): string {
  return sayIn(v.title, lang);
}

export function videoSummary(v: GuideVideoListItem, lang: Lang): string {
  return sayIn(v.summary, lang);
}

/**
 * What a video row says, in a small line under its title, about the VOICE in the video (ADR 0062):
 *
 *  - `own`: the video has a cut narrated in this reader's own language — "In বাংলা", the language's name in its own
 *    script (never translated: a lost reader must find it) with the English "In" before it, written as it is.
 *  - `hindi`: the reader reads another language and the video is only narrated in Hindi — said in the reader's
 *    language (`help.narratedInHindi`), so nobody presses play expecting words they can follow.
 *  - nothing for a Hindi or Hinglish reader: Hindi is what they hear, so there is nothing to say.
 *
 * `langs` is the languages the video has an uploaded cut in (`GuideVideoListItem.langs`); absent, from a video with no
 * cuts or a server that does not send it, means Hindi only.
 */
export type NarrationNote = { kind: 'own'; label: string } | { kind: 'hindi' };

export function narrationNote(langs: readonly DealerLang[] | undefined, lang: Lang): NarrationNote | null {
  if (lang === 'hi' || lang === 'hl') return null;
  if (langs?.includes(lang)) return { kind: 'own', label: `In ${DEALER_LANGUAGES[lang].name}` };
  return { kind: 'hindi' };
}

/** "0:49", or nothing when the length is not known (the row simply has no chip). */
export function durationLabel(ms: number | undefined): string {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return '';
  return formatDuration(ms);
}

/**
 * The address the <video> plays. A start second is added as a media fragment
 * (`#t=`); with none, `#t=0.1` makes the phone show the first frame instead of a
 * black box. A link that already carries a fragment is left alone.
 */
export function playableSrc(url: string, startSec: number): string {
  if (url.includes('#')) return url;
  return `${url}#t=${startSec > 0 ? startSec : 0.1}`;
}
