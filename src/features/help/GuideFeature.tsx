import { Play } from 'lucide-react';
import { useState } from 'react';

import { SceneArt } from '@/components/mobile/SceneArt';
import { useLang, useT } from '@/lib/i18n';
import type { GuideVideoListItem } from '@dk/shared/types';

import { durationLabel, guideArtwork, videoTitle } from './helpView';
import { NarrationLine } from './NarrationLine';
import './guideFeature.css';

export function GuideFeature({ guide, onOpen }: { guide: GuideVideoListItem; onOpen: () => void }) {
  const t = useT();
  const lang = useLang();
  const title = videoTitle(guide, lang);
  const duration = durationLabel(guide.durationMs);
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <button type="button" className="guide-feature" onClick={onOpen} aria-label={t('help.play', { title })}>
      {guide.posterUrl && guide.posterUrl !== failed ? <img src={guide.posterUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(guide.posterUrl ?? null)} /> : <SceneArt subject={guideArtwork(guide.service)} className="guide-feature__guide-cover" />}
      {duration ? <span className="guide-feature__duration">{duration}</span> : null}
      <span className="guide-feature__play"><Play size={19} fill="currentColor" aria-hidden /></span>
      <span className="guide-feature__video-copy"><strong>{title}</strong><NarrationLine langs={guide.langs} lang={lang} /></span>
    </button>
  );
}
