import { ArtIcon } from '@/components/ArtIcon';
import { SceneArt } from '@/components/mobile/SceneArt';
import type { IconArt } from '@/lib/art';
import { Check, CircleAlert, Clock, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { GuideVideoSheet } from '@/features/help/GuideVideoSheet';
import { GuideFeature } from '@/features/help/GuideFeature';
import { guidePoster, playableVideos, videoSummary, videoTitle } from '@/features/help/helpView';
import { useGuideVideos } from '@/features/help/useGuideVideos';
import { useLang, useT } from '@/lib/i18n';
import type { Lang } from '@/store/lang';
import type { GuideVideoListItem, ReportData, ReportDetail, WaterIngressData } from '@dk/shared/types';
import { useCallback, useState } from 'react';

import { fmtDayTime } from './kinds/_paperwork';
import { viewOfData } from './registry';
import { StatusBadge } from './StatusBadge';
import type { ReportStatusKey } from './types';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** A 3D picture by name; a line icon only for the tick and alert marks of status rows. */
type Mark = { art?: IconArt; Icon?: LucideIcon };

function Row({ title, secondary, value, art = 'reports', Icon }: { title: ReactNode; secondary?: ReactNode; value?: ReactNode } & Mark) {
  return <div className="operating-reader__fact-row">{Icon ? <Icon size={19} aria-hidden /> : <ArtIcon name={art} size={26} />}<div><strong>{title}</strong>{secondary ? <p>{secondary}</p> : null}</div>{value ? <bdi>{value}</bdi> : null}</div>;
}



function WaterSummary({ data, lang, headline, status }: { data: WaterIngressData; lang: Lang; headline: string; status: ReportStatusKey }) {
  const t = useT();
  const guides = useGuideVideos();
  const guide = playableVideos(guides.data).find(({ id }) => id === 'svc_water_ingress');
  const [playing, setPlaying] = useState<GuideVideoListItem | null>(null);
  const close = useCallback(() => setPlaying(null), []);
  const slots = data.slots ?? [];
  const match = slots.length === data.totalSlots &&
    slots.filter((slot) => slot.state === 'recorded').length === data.recordedSlots &&
    slots.filter((slot) => slot.state === 'missed').length === data.missedSlots &&
    slots.filter((slot) => slot.state === 'open').length === data.openSlots;
  return <>
    <section className="water-check" aria-label={t('report.specialist.waterSlots')}>
      <header className="water-check__summary" data-status={status}>
        <div><ArtIcon name="water-checks" size={28} /><h2>{t('report.specialist.waterSlots')}</h2></div>
        {data.totalSlots > 0 ? <div className="water-check__counts">
          <div><strong><bdi>{data.recordedSlots} / {data.totalSlots}</bdi></strong><span>{t('report.specialist.recorded')}</span></div>
          {data.missedSlots > 0 ? <div data-state="missed"><strong>{data.missedSlots}</strong><span>{t('report.specialist.missed')}</span></div> : null}
          {data.openSlots > 0 ? <div data-state="open"><strong>{data.openSlots}</strong><span>{t('report.specialist.open')}</span></div> : null}
        </div> : null}
        {data.totalSlots === 0 || data.lastCheckFailed ? <p>{headline}</p> : null}
      </header>
      {match && slots.length > 0 ? <>
        <ol className="operating-reader__slots" aria-label={t('report.specialist.waterSlots')}>
          {slots.map((slot, index) => {
            const word = t(`report.specialist.${slot.state}`);
            return <li key={index} aria-label={`${slot.label}: ${word}`} data-state={slot.state}><span aria-hidden>{slot.state === 'recorded' ? <Check size={15} /> : slot.state === 'missed' ? <CircleAlert size={14} /> : <Clock size={15} />}</span><small>{index + 1}</small></li>;
          })}
        </ol>
      </> : slots.length > 0 ? <p className="operating-reader__notice">{t('report.specialist.waterUncertain')}</p> : null}
    </section>
    {data.lastCheckAt ? <div className="operating-reader__fact-list"><Row title={t('report.specialist.lastCheck')} value={fmtDayTime(data.lastCheckAt, lang)} art="clock" /></div> : null}
    {match && slots.length > 0 ? (
        <details className="water-check__times">
          <summary>{t('report.enhance.slotTimes')}</summary>
          <ol>{slots.map((slot, index) => <li key={index}><bdi>{slot.label}</bdi><span data-state={slot.state}>{t(`report.specialist.${slot.state}`)}</span></li>)}</ol>
        </details>
    ) : null}
    {data.missedSlots > 0 ? <p className="operating-reader__info"><ArtIcon name="info" size={24} />{t('report.enhance.missedNote', { n: data.missedSlots })}</p> : null}
    {guide ? <div className="operating-reader__guide"><GuideFeature guide={guide} onOpen={() => setPlaying(guide)} /></div> : null}
    {playing ? <div data-report-subdialog><GuideVideoSheet id={playing.id} title={videoTitle(playing, lang)} poster={guidePoster(playing)} description={videoSummary(playing, lang)} onClose={close} /></div> : null}
  </>;
}

export function MobileSpecialistSummary({ data, report, status }: { data: ReportData; report: ReportDetail; status: ReportStatusKey }) {
  const t = useT();
  const lang = useLang();
  const headline = viewOfData(data).headline(data, lang);
  switch (data.kind) {
    // The plan's page (verdict, totals, lorry, days) is drawn by PlanPage, each figure once.
    case 'load_plan': return null;
    // The fuel order draws its own page (OrderPage).
    case 'fuel_order': return null;
    // Tanker density draws its own page (DensityPage).
    case 'tanker_density': return null;
    // The tanker receipt draws its own page (ReceiptPage).
    case 'tt_ack': return null;
    case 'water_ingress': return <WaterSummary data={data} lang={lang} headline={headline} status={status} />;
    // Supply status draws its own page (SupplyPage): the big status, the checks and the work, each once.
    case 'ro_supply': return null;
    // The calibration claim draws its own page (ClaimPage).
    case 'calibration_claim': return null;
    // Other ledger entries draw their own page (LedgerPage).
    case 'ledger_watch': return null;
    // DU OTP draws its own page (DuOtpPage).
    case 'du_otp': return null;
    // The declaration draws its own page (DeclPage), photos included.
    case 'declaration_filed': return null;
    // Mock drill draws its own page (DrillPage), photos included.
    case 'mock_drill': return null;
    // The electrical audit draws its own page (AuditPage).
    case 'electrical_audit': return null;
    case 'paper_expiry': return null;
    // Tank Hisaab draws its own page (HisaabPage).
    case 'tank_hisaab': return null;
    default: return null;
  }
}
