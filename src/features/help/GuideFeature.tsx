import { Play } from 'lucide-react';
import { useState } from 'react';

import { SceneArt } from '@/components/mobile/SceneArt';
import { useLang, useT } from '@/lib/i18n';
import type { GuideVideoListItem } from '@dk/shared/types';

import { guidePoster, durationLabel, guideArtwork, videoTitle } from './helpView';
import { NarrationLine } from './NarrationLine';
import './guideFeature.css';

export function GuideFeature({ guide, onOpen }: { guide: GuideVideoListItem; onOpen: () => void }) {
  const t = useT();
  const lang = useLang();
  const title = videoTitle(guide, lang);
  const duration = durationLabel(guide.durationMs);
  const [failed, setFailed] = useState<string | null>(null);
  const poster = guidePoster(guide);
  return (
    <button type="button" className="guide-feature" onClick={onOpen} aria-label={t('help.play', { title })}>
      {poster && poster !== failed ? <img src={poster} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(poster ?? null)} /> : <SceneArt subject={guideArtwork(guide.service)} className="guide-feature__guide-cover" />}
      {duration ? <span className="guide-feature__duration">{duration}</span> : null}
      <span className="guide-feature__play"><Play size={19} fill="currentColor" aria-hidden /></span>
      <span className="guide-feature__video-copy"><strong>{title}</strong><NarrationLine langs={guide.langs} lang={lang} /></span>
    </button>
  );
}
