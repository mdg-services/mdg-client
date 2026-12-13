import { Check, ChevronDown, ChevronRight, CircleAlert, Clock, Droplet, FileText, Fuel, Info, Play, Video } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';

import { SceneArt } from '@/components/mobile/SceneArt';
import { GuideVideoSheet } from '@/features/help/GuideVideoSheet';
import { durationLabel, guideArtwork, guidePoster, playableVideos, videoSummary, videoTitle } from '@/features/help/helpView';
import { NarrationLine } from '@/features/help/NarrationLine';
import { useGuideVideos } from '@/features/help/useGuideVideos';
import { useLang, useT } from '@/lib/i18n';
import type { GuideVideoListItem, WaterIngressData } from '@dk/shared/types';

import { counts, hhmmWords, leadText, SLOT_WORD, slotRange, W } from './kinds/water_ingress';
import { stampWords } from './kinds/_supplyKit';
import { sayWords, type ReportStatusKey } from './types';
import './waterReader.css';

type Slot = WaterIngressData['slots'][number];

/**
 * The water-check report on a phone, built to reference 04b: a header with the forecourt and its
 * tank, one verdict, the day's windows as a line of ticks and a card per window with its own sky
 * (dawn, day, dusk, night), the latest check and the pump's hours, the how-to video, and the
 * portal's own names for the windows. Every word comes from the water report's own word table.
 * A recorded window says the check was recorded; nothing here says the tank is free of water.
 */
export function WaterReader({ data, name, titleId, when, details }: {
  data: WaterIngressData;
  name: string;
  titleId: string;
  when: string[];
  status: ReportStatusKey;
  statusWord?: string;
  details: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const guides = useGuideVideos();
  const guide = playableVideos(guides.data).find(({ id }) => id === 'svc_water_ingress');
  const [playing, setPlaying] = useState<GuideVideoListItem | null>(null);
  const close = useCallback(() => setPlaying(null), []);
  const slots = data.slots ?? [];
  const { total, done, missed, open } = counts(data);
  const match = slots.length > 0 && slots.length === data.totalSlots &&
    slots.filter((slot) => slot.state === 'recorded').length === data.recordedSlots &&
    slots.filter((slot) => slot.state === 'missed').length === data.missedSlots &&
    slots.filter((slot) => slot.state === 'open').length === data.openSlots;
  const tone = total === 0 || data.lastCheckFailed ? 'open' : missed > 0 ? 'missed' : open > 0 || data.dayState === 'running' ? 'open' : 'done';
  const hours = data.operating
    ? data.operating.allDay ? sayWords(W.allDay, lang) : sayWords(W.pumpHours(hhmmWords(data.operating.from, lang), hhmmWords(data.operating.to, lang)), lang)
    : sayWords(W.notOnPortal, lang);
  const tally = [
    `${done} ${t('report.specialist.recorded')}`,
    missed > 0 ? `${missed} ${t('report.specialist.missed')}` : null,
    open > 0 ? `${open} ${t('report.specialist.open')}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <div className="water-reader" data-kind="water_ingress">
      <header className="water-reader__hero" data-testid="report-title-band">
        <SceneArt subject="forecourt" className="water-reader__scene" priority />
        <SceneArt subject="pastel-water" className="water-reader__tank" priority />
        <span className="water-reader__plate" aria-hidden><Droplet size={24} strokeWidth={2} /></span>
        <div className="water-reader__title">
          <h1 id={titleId}>{name}</h1>
          {when.length ? <p data-testid="report-when">{when.join(' · ')}</p> : null}
        </div>
      </header>

      <section className="water-reader__verdict" data-tone={tone} aria-labelledby="water-verdict">
        <span className="water-reader__verdict-mark" aria-hidden>{tone === 'done' ? <Check size={26} strokeWidth={3} /> : tone === 'missed' ? <CircleAlert size={24} strokeWidth={2.4} /> : <Clock size={24} strokeWidth={2.4} />}</span>
        <div>
          <h2 id="water-verdict">{leadText(data, lang)}</h2>
          {total > 0 ? <p>{tally}</p> : null}
        </div>
      </section>

      {match ? (
        <section className="water-reader__day" aria-label={sayWords(W.gridTitle, lang)}>
          <div className="water-reader__line" aria-hidden>
            {slots.map((slot, index) => <span key={index} data-state={slot.state}>{slot.state === 'recorded' ? <Check size={11} strokeWidth={3.4} /> : slot.state === 'missed' ? <CircleAlert size={11} strokeWidth={2.8} /> : null}</span>)}
          </div>
          <ol className="water-reader__slots" aria-label={sayWords(W.slotsAria, lang)}>
            {slots.map((slot, index) => (
              <li key={index} data-state={slot.state} style={{ animationDelay: `${Math.min(index, 11) * 35}ms` }}>
                <span className="water-reader__corner" aria-hidden>{slot.state === 'recorded' ? <Check size={12} strokeWidth={3.4} /> : slot.state === 'missed' ? <CircleAlert size={12} strokeWidth={2.8} /> : <Clock size={12} strokeWidth={2.8} />}</span>
                <Sky slot={slot} />
                <strong><bdi>{slotRange(slot.startMin, slot.endMin, lang)}</bdi></strong>
                <span className="water-reader__chip">{sayWords(SLOT_WORD[slot.state], lang)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : slots.length > 0 ? <p className="water-reader__note"><Info size={18} aria-hidden />{t('report.specialist.waterUncertain')}</p> : null}

      <section className="water-reader__last">
        <span className="water-reader__last-plate" aria-hidden><Fuel size={22} /></span>
        <div>
          <h3>{sayWords(W.title, lang)}</h3>
          {data.lastCheckAt ? <p>{sayWords(W.lastChecked(stampWords(data.lastCheckAt, lang)), lang)}</p> : null}
          <p className="water-reader__hours" data-known={data.operating !== null}>{hours}</p>
        </div>
        <SceneArt subject="water-check" className="water-reader__ripple" />
      </section>

      {missed > 0 ? <p className="water-reader__note" data-tone="missed"><Info size={18} aria-hidden />{sayWords(missed === 1 ? W.missedOne : W.missedMany(missed), lang)}</p> : null}
      {data.lastCheckFailed ? <p className="water-reader__note"><Info size={18} aria-hidden />{sayWords(W.checkFailed(stampWords(data.lastCheckAt, lang)), lang)}</p> : null}
      {data.dayState === 'running' && total > 0 ? <p className="water-reader__note"><Info size={18} aria-hidden />{sayWords(W.notFinal, lang)}</p> : null}

      {guide ? <GuideRow guide={guide} onOpen={() => setPlaying(guide)} /> : null}

      {match ? (
        <details className="water-reader__names">
          <summary><Info size={19} aria-hidden /><span>{sayWords(W.moreTitle, lang)}</span><ChevronDown size={18} aria-hidden /></summary>
          <p>{sayWords(W.moreNote, lang)}</p>
          <ol>{slots.map((slot, index) => <li key={index}><bdi>{slot.label}</bdi><span data-state={slot.state}>{sayWords(SLOT_WORD[slot.state], lang)}</span></li>)}</ol>
        </details>
      ) : null}

      <details className="operating-reader__details water-reader__details">
        <summary><FileText size={20} aria-hidden /> <span>{t('report.quick.details')}</span> <ChevronRight size={19} aria-hidden /></summary>
        {details}
      </details>

      {playing ? <div data-report-subdialog><GuideVideoSheet id={playing.id} title={videoTitle(playing, lang)} poster={guidePoster(playing)} description={videoSummary(playing, lang)} onClose={close} /></div> : null}
    </div>
  );
}

/** The how-to video as one row: the poster with its length and a play mark, the title beside it. */
function GuideRow({ guide, onOpen }: { guide: GuideVideoListItem; onOpen: () => void }) {
  const t = useT();
  const lang = useLang();
  const [failed, setFailed] = useState(false);
  const poster = guidePoster(guide);
  const title = videoTitle(guide, lang);
  const duration = durationLabel(guide.durationMs);
  return (
    <button type="button" className="water-reader__guide" onClick={onOpen} aria-label={t('help.play', { title })}>
      <span className="water-reader__guide-poster">
        {poster && !failed ? <img src={poster} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <SceneArt subject={guideArtwork(guide.service)} />}
        <span className="water-reader__guide-play" aria-hidden><Play size={16} fill="currentColor" /></span>
        {duration ? <span className="water-reader__guide-time">{duration}</span> : null}
      </span>
      <span className="water-reader__guide-copy">
        <small><Video size={14} aria-hidden /> {t('help.title')}</small>
        <strong>{title}</strong>
        <NarrationLine langs={guide.langs} lang={lang} />
      </span>
    </button>
  );
}

/** A window's own sky, from its start hour: dawn over a hill, the day's sun, a low evening sun, the night's moon. */
function Sky({ slot }: { slot: Slot }) {
  const hour = Math.floor(slot.startMin / 60) % 24;
  const part = hour >= 4 && hour < 10 ? 'dawn' : hour >= 10 && hour < 16 ? 'day' : hour >= 16 && hour < 20 ? 'dusk' : 'night';
  return (
    <svg className="water-reader__sky" data-sky={part} viewBox="0 0 48 36" aria-hidden focusable="false">
      {part === 'night' ? (
        <>
          <path d="M28 6a12 12 0 1 0 10 18A10 10 0 0 1 28 6Z" fill="#b7a6f4" />
          <path d="M36 5l1.2 2.6L40 8.8l-2.8 1.2L36 12.6l-1.2-2.6-2.8-1.2 2.8-1.2Z" fill="#8f7be6" />
        </>
      ) : (
        <>
          <g stroke={part === 'dusk' ? '#f08a3c' : '#f5b42a'} strokeWidth="2.4" strokeLinecap="round">
            <path d="M24 3v4M10 9l3 3M38 9l-3 3M5 21h4M39 21h4" />
          </g>
          <circle cx="24" cy={part === 'day' ? 19 : 24} r="9" fill={part === 'dusk' ? '#f6a04d' : '#fcc63d'} />
          {part !== 'day' ? <path d="M2 34c8-9 16-9 22-5s14 4 22-3v8H2Z" fill={part === 'dawn' ? '#8fd3a1' : '#f3c9a2'} /> : null}
        </>
      )}
    </svg>
  );
}
