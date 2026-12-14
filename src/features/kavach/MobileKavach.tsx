import { Check, ChevronRight, Clock, ListChecks } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { ArtIcon } from '@/components/ArtIcon';
import { BrandMark } from '@/components/BrandMark';
import { SceneArt } from '@/components/mobile/SceneArt';
import { useLang, useT, type MessageKey } from '@/lib/i18n';
import type { KavachDealerItem, KavachDealerView } from '@dk/shared/types';

import { pctOf, sentenceOf, type KavachSections } from './kavachView';
import './mobileKavach.css';

export function MobileKavachHeader() {
  const t = useT();
  return <header className="mobile-kavach__hero">
    <div><p><BrandMark size={25} />{t('app.brand')}</p><Link to="/settings" aria-label={t('settings.title')}><ArtIcon name="profile-you" size={30} /></Link></div>
    <h1>{t('kavach.title')}</h1>
    <p>{t('kavach.mobile.lead')}</p>
  </header>;
}

export function MobileKavach({ view, sections, owner, drawRow }: {
  view: KavachDealerView;
  sections: KavachSections;
  owner: boolean;
  drawRow: (item: KavachDealerItem, section: keyof KavachSections) => ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const [queue, setQueue] = useState<'now' | 'waiting' | 'done'>('now');
  const pct = pctOf(view);
  const labels: Record<typeof queue, MessageKey> = { now: 'kavach.sec.now', waiting: 'kavach.sec.waiting', done: 'kavach.sec.done' };
  const icons = { now: ListChecks, waiting: Clock, done: Check };
  const additional = [
    ['week', 'kavach.sec.week'], ['others', owner ? 'kavach.sec.managerDoes' : 'kavach.sec.ownerDoes'],
    ['data', 'kavach.sec.data'], ['upcoming', 'kavach.sec.upcoming'], ['events', 'kavach.sec.events'],
  ] as const;
  return (
    <>
      <section className="mobile-kavach__progress-card" aria-label={t('kavach.mobile.progress')} data-testid="kavach-summary">
        <div className="mobile-kavach__ring" data-testid="kavach-ring">
          {/* The month's score is the page's main figure (owner, 15 Dec 2026): a large ring, the percent inside. */}
          <svg viewBox="0 0 42 42" aria-hidden>
            <defs><linearGradient id="kavach-ring-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3cb46e" /><stop offset="1" stopColor="#1d7a45" /></linearGradient></defs>
            <circle cx="21" cy="21" r="17.5" fill="none" stroke="#dcefe2" strokeWidth="3.4" />
            {pct !== null ? <circle cx="21" cy="21" r="17.5" fill="none" pathLength="100" strokeDasharray={`${pct} 100`} stroke="url(#kavach-ring-fill)" strokeWidth="3.4" strokeLinecap="round" transform="rotate(-90 21 21)" /> : null}
          </svg>
          <strong data-testid="kavach-pct">{pct === null ? '–' : `${pct}%`}</strong>
        </div>
        <div><h2>{t('kavach.mobile.progress')}</h2><p data-testid="kavach-sentence">{sentenceOf(view, lang)}</p></div>
      </section>
      <div className="mobile-kavach__switch" role="group" aria-label={t('kavach.mobile.queues')}>
        {(['now', 'waiting', 'done'] as const).map((choice) => {
          const Icon = icons[choice];
          return <button key={choice} type="button" data-queue={choice} aria-pressed={choice === queue} onClick={() => setQueue(choice)}><Icon size={16} aria-hidden /><span>{t(labels[choice])}</span>{sections[choice].length > 0 ? <b>{sections[choice].length}</b> : null}</button>;
        })}
      </div>
      <section className="mobile-kavach__queue" aria-labelledby="mobile-kavach-queue">
        <h2 id="mobile-kavach-queue">{t(labels[queue])}</h2>
        {sections[queue].length ? <ul>{sections[queue].map((item) => drawRow(item, queue))}</ul> : <p className="mobile-kavach__clear">{t(queue === 'now' ? 'kavach.sec.nowClear' : 'kavach.mobile.none')}</p>}
      </section>
      {additional.filter(([key]) => sections[key].length).map(([key, label]) => (
        <details className="mobile-kavach__other" key={key}>
          <summary><span>{t(label)}</span><span>{sections[key].length} <ChevronRight size={15} aria-hidden /></span></summary>
          <ul>{sections[key].map((item) => drawRow(item, key))}</ul>
        </details>
      ))}
      <Link to="/settings/help" className="mobile-kavach__guide"><SceneArt subject="service-guide" /><span><strong>{t('help.title')}</strong><small>{t('help.intro')}</small></span><ChevronRight size={19} aria-hidden /></Link>
    </>
  );
}
