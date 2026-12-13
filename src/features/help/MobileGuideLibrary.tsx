import { ChevronRight, MessageCircle, Play } from 'lucide-react';
import { useState } from 'react';

import { FeatureIntro } from '@/components/mobile/MobileFeature';
import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { Button } from '@/components/ui';
import { useLang, useT } from '@/lib/i18n';
import type { GuideVideoListItem } from '@dk/shared/types';

import { durationLabel, videoSummary, videoTitle } from './helpView';
import { NarrationLine } from './NarrationLine';
import './mobileGuide.css';

const GUIDE_SCENES: Record<string, SceneSubject> = {
  'dsr-report': 'fuel-nozzle',
  'credit-dod-monitoring': 'ledger',
  'load-planner': 'tanker',
  'stock-check': 'storage-tanks',
  'water-ingress-testing': 'water-check',
  'washroom-declaration': 'paperwork',
  'inspection-reports': 'safety-kit',
};

export function MobileGuideCards({ videos, onPlay }: { videos: GuideVideoListItem[]; onPlay: (video: GuideVideoListItem) => void }) {
  const featured = videos.find((video) => video.id === 'app_tour') ?? videos[0];
  const ordered = [featured, ...videos.filter((video) => video.id !== featured?.id)];
  return (
    <ul className="mobile-guides__list" data-testid="help-videos">
      {ordered.map((video, index) => video ? <li key={video.id}><GuideCard video={video} featured={index === 0} onPlay={() => onPlay(video)} /></li> : null)}
    </ul>
  );
}

function GuideCard({ video, featured, onPlay }: { video: GuideVideoListItem; featured: boolean; onPlay: () => void }) {
  const t = useT();
  const lang = useLang();
  const title = videoTitle(video, lang);
  const summary = videoSummary(video, lang);
  const length = durationLabel(video.durationMs);
  const [failed, setFailed] = useState<string | null>(null);
  const poster = video.posterUrl && failed !== video.posterUrl ? video.posterUrl : null;
  const fallback = video.service ? GUIDE_SCENES[video.service] : undefined;
  const art = featured ? 'guide-cover' : fallback ?? 'learning-guides';
  return (
    <button className="mobile-guides__card" type="button" data-featured={featured} onClick={onPlay} aria-label={t('help.play', { title })}>
      <span className="mobile-guides__cover">
        {poster ? <img src={poster} alt="" decoding="async" loading={featured ? 'eager' : 'lazy'} referrerPolicy="no-referrer" onError={() => setFailed(poster)} /> : <SceneArt subject={art} className={art === 'guide-cover' ? undefined : 'mobile-guides__illustration'} />}
        <span><Play size={13} fill="currentColor" aria-hidden />{length}</span>
      </span>
      <span className="mobile-guides__description">
        <strong>{title}</strong>
        {summary ? <small>{summary}</small> : null}
        <NarrationLine langs={video.langs} lang={lang} />
      </span>
      <ChevronRight size={17} className="mobile-guides__next rtl:rotate-180" aria-hidden />
    </button>
  );
}

export function GuideLibraryIntro() {
  const t = useT();
  return <FeatureIntro title={t('help.title')} description={t('help.mobile.intro')} art="learning-guides" />;
}

export function GuideSupport({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  return (
    <aside className="mobile-guides__support">
      <SceneArt subject="help-team" />
      <div><strong>{t('help.askInChat')}</strong><p>{t('help.askInChatDesc')}</p></div>
      <Button variant="secondary" onClick={onOpen} fullWidth leftIcon={<MessageCircle size={18} aria-hidden />}>{t('settings.messageUs')}</Button>
    </aside>
  );
}
