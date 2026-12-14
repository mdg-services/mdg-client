import { ArtIcon } from '@/components/ArtIcon';
import { SceneArt } from '@/components/mobile/SceneArt';
import type { IconArt } from '@/lib/art';
import { Check, ChevronRight, CircleAlert, Clock, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { GuideVideoSheet } from '@/features/help/GuideVideoSheet';
import { GuideFeature } from '@/features/help/GuideFeature';
import { guidePoster, playableVideos, videoSummary, videoTitle } from '@/features/help/helpView';
import { useGuideVideos } from '@/features/help/useGuideVideos';
import { useLang, useT } from '@/lib/i18n';
import type { Lang } from '@/store/lang';
import type { FuelOrderData, GuideVideoListItem, LoadPlanData, ReportData, ReportDetail, TtAckData, WaterIngressData } from '@dk/shared/types';
import { useCallback, useState } from 'react';

import { fuelArt } from './nozzle';
import { auditState } from './kinds/electrical_audit';
import { groupEvents } from './kinds/du_otp';
import { fuelName, litres } from './kinds/dsr_sales/fmt';
import { railOf, stageWords } from './kinds/fuel_order';
import { planIsOld } from './kinds/load_plan';
import { docName, itemSentence, leafStatus, liveData } from './kinds/paper_expiry';
import { photoUrl, usePhotoViewer, fmtDayTime, fmtMinutes } from './kinds/_paperwork';
import { rowText as supplyConditionText, verdictOf } from './kinds/ro_supply';
import { readableLines } from './kinds/tanker_density';
import { rowShortLitres, summarise } from './kinds/tt_ack';
import { viewOfData } from './registry';
import { dayWords } from './reportView';
import { StatusBadge } from './StatusBadge';
import { sayWords, type ReportStatusKey } from './types';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** A 3D picture by name; a line icon only for the tick and alert marks of status rows. */
type Mark = { art?: IconArt; Icon?: LucideIcon };

function Outcome({ children, tone = 'sky', art = 'reports' }: { children: ReactNode; tone?: string; art?: IconArt }) {
  return <div className="operating-reader__outcome" data-tone={tone}><ArtIcon name={art} size={34} /><div>{children}</div></div>;
}

function Fact({ label, value, tone = 'sky', art = 'reports' }: { label: string; value: ReactNode; tone?: string; art?: IconArt }) {
  return <div className="operating-reader__metric" data-tone={tone}><ArtIcon name={art} size={28} /><p>{label}</p><strong><bdi>{value}</bdi></strong></div>;
}

function Row({ title, secondary, value, art = 'reports', Icon }: { title: ReactNode; secondary?: ReactNode; value?: ReactNode } & Mark) {
  return <div className="operating-reader__fact-row">{Icon ? <Icon size={19} aria-hidden /> : <ArtIcon name={art} size={26} />}<div><strong>{title}</strong>{secondary ? <p>{secondary}</p> : null}</div>{value ? <bdi>{value}</bdi> : null}</div>;
}

function PlanSummary({ data, lang, headline }: { data: LoadPlanData; lang: Lang; headline: string }) {
  const t = useT();
  const old = planIsOld(data);
  const quantities = new Map<string, number>();
  for (const truck of data.order?.trucks ?? []) for (const { product, litres: amount } of truck.chambers ?? []) {
    if (product && Number.isFinite(amount) && amount > 0) quantities.set(product, (quantities.get(product) ?? 0) + amount);
  }
  const projection = data.projection ?? [];
  const arrival = data.order?.arriveDate ?? data.order?.arriveOn;
  const stock = arrival ? projection.find((day) => day.date === arrival)?.cover ?? [] : [];
  const projectedPools = stock.flatMap((point) => {
    const pool = data.pools?.find(({ key }) => key === point.poolKey);
    return pool && Number.isFinite(point.stockL) ? [{ pool, amount: point.stockL }] : [];
  });
  return (
    <>
      <Outcome tone={old ? 'sky' : data.severity === 'calm' ? 'mint' : 'sand'} art="calendar">
        <strong>{old ? t('report.specialist.savedPlan', { date: dayWords(data.planDay, lang) }) : headline}</strong>
        {data.order?.orderOn ? <p>{t('report.specialist.plannedOrder', { date: dayWords(data.order.orderOn, lang) })}</p> : null}
      </Outcome>
      {quantities.size ? <div className="operating-reader__metrics">{[...quantities].map(([product, amount]) => <Fact key={product} label={fuelName(product, lang)} value={litres(amount)} art={fuelArt(product)} />)}</div> : null}
      {projectedPools.length > 0 && arrival ? <section className="operating-reader__projection">
        <h3>{t('report.enhance.projectedStock', { day: dayWords(arrival, lang) })}</h3>
        <div className="operating-reader__metrics">{projectedPools.map(({ pool, amount }) =>
          <Fact key={pool.key} label={fuelName(pool.product, lang)} value={litres(amount)} tone="mint" art={fuelArt(pool.product)} />,
        )}</div>
      </section> : null}
      {projection.length ? (
        <section className="operating-reader__projection">
          <h3>{t('report.specialist.projection')}</h3>
          <ul className="operating-reader__fact-list">
            {projection.map((day) => {
              const fuel = Object.entries(day.litresByProduct ?? {})
                .filter(([, amount]) => Number.isFinite(amount) && amount > 0)
                .map(([key, amount]) => `${fuelName(key, lang)} ${litres(amount)}`);
              return <li key={day.date}>
                <Row art="calendar" title={dayWords(day.date, lang)}
                  secondary={day.depotClosed ? t('report.specialist.depotClosed') : day.tankers === 0 ? t('report.specialist.noPlannedOrder') : fuel.join(' · ')}
                  value={day.tankers > 0 ? t('report.specialist.plannedTankers', { n: day.tankers }) : undefined} />
              </li>;
            })}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function OrderSummary({ data, lang, headline }: { data: FuelOrderData; lang: Lang; headline: string }) {
  const t = useT();
  const { current, stopped } = railOf(data.stage, data.ttNo);
  const stages = ['waiting', 'tanker_assigned', 'invoiced', 'closed'] as const;
  return <>
    <Outcome art="tanker"><strong>{headline}</strong>{data.orderNo || data.ttNo ? <p>{[data.orderNo, data.ttNo].filter(Boolean).join(' · ')}</p> : null}</Outcome>
    {!stopped && current >= 0 ? <ol className="operating-reader__milestones">{stages.map((stage, index) => {
      const stamp = index === 2 && current >= 2 ? data.loadAt ?? data.shipmentAt : undefined;
      return <li key={stage} aria-current={index === current ? 'step' : undefined} data-state={index < current ? 'past' : index === current ? 'current' : 'future'}><span>{index < current ? <Check size={15} aria-hidden /> : index === current ? <ArtIcon name="tanker" size={18} /> : null}</span><div><strong>{stage === 'closed' ? t('report.specialist.closedOnPortal') : sayWords(stageWords(stage, data.ttNo), lang)}</strong>{stamp ? <small>{stamp}</small> : null}</div></li>;
    })}</ol> : null}
    {data.lines.length ? <section className="operating-reader__order-lines">
      <header><div><h2>{t('report.enhance.orderFuel')}</h2>{data.totalKl !== null ? <strong><bdi>{data.totalKl} KL</bdi></strong> : null}</div><SceneArt subject="pastel-tanker" /></header>
      <div className="operating-reader__fact-list">{data.lines.map((line, index) => <Row key={index} title={line.product ? fuelName(line.product, lang) : line.material} value={line.kl === null ? undefined : `${line.kl} KL`} art={fuelArt(line.product)} />)}</div>
    </section> : null}
  </>;
}

function ReceiptSummary({ data, lang }: { data: TtAckData; lang: Lang }) {
  const t = useT();
  const { outcome } = summarise(data);
  return <>
    <Outcome art="declaration-filed" tone={outcome === 'ok' ? 'mint' : 'sand'}>
      <strong>{t('report.specialist.receiptEntered')}</strong>
      <p>{[data.vehicleNo, fmtDayTime(data.ackedAt, lang)].filter(Boolean).join(' · ')}</p>
    </Outcome>
    {data.rows.length > 0 ? <section className="operating-reader__projection">
      <h3>{t('report.enhance.receiptInvoices')}</h3>
      <div className="operating-reader__fact-list">
        {data.rows.map((row) => {
          const short = row.short === 'short' ? rowShortLitres(row) : null;
          const state = row.short === 'none' ? t('report.enhance.noShortage') : row.short === 'unknown' ? t('report.overview.noReading') : t('report.enhance.shortage');
          return <Row key={row.invoiceNo} art="payments-bills" title={row.invoiceNo} secondary={dayWords(row.invoiceDate, lang)} value={short === null ? state : `${state} · ${litres(short)}`} />;
        })}
      </div>
    </section> : null}
  </>;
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

function Evidence({ report, photos }: { report: ReportDetail; photos: { key: string; mime: string }[] }) {
  const t = useT();
  const items = photos.map(({ key, mime }, index) => ({ key, mime, label: t('report.specialist.photo', { n: index + 1 }) }));
  const { open, viewer } = usePhotoViewer(report, items);
  const signed = items.flatMap((item) => {
    const url = photoUrl(report, item.key);
    return url ? [{ ...item, url }] : [];
  });
  if (!signed.length) return null;
  return <section className="operating-reader__evidence">
    <h2>{t('report.specialist.evidence')}</h2>
    <div>{signed.map((item) => <button type="button" key={item.key} onClick={() => open(item.key)}><img src={item.url} alt={item.label} loading="lazy" /><span>{item.label}<ChevronRight size={15} aria-hidden /></span></button>)}</div>
    {viewer ? <div data-report-subdialog>{viewer}</div> : null}
  </section>;
}

export function MobileSpecialistSummary({ data, report, status }: { data: ReportData; report: ReportDetail; status: ReportStatusKey }) {
  const t = useT();
  const lang = useLang();
  const headline = viewOfData(data).headline(data, lang);
  switch (data.kind) {
    case 'load_plan': return <PlanSummary data={data} lang={lang} headline={headline} />;
    case 'fuel_order': return <OrderSummary data={data} lang={lang} headline={headline} />;
    case 'tanker_density': return <>
      <Outcome art="tanker"><strong>{data.vehicleNo || headline}</strong><p>{t('report.quick.fromInvoice')} · {dayWords(data.invoiceDate, lang)}</p></Outcome>
      <div className="operating-reader__stack">{readableLines(data).map((line, index) => (
        <section className="operating-reader__density" key={index} data-tone={line.family === 'PETROL' ? 'sand' : 'sky'}>
          <div><p><ArtIcon name={fuelArt(line.productKey)} size={24} /> {fuelName(line.productKey, lang) || line.productKey}</p>
          <strong><bdi>{line.density15Raw.trim()}</bdi></strong>
          {line.quantity !== null ? <small><bdi>{line.quantity} {line.unit}</bdi></small> : null}</div>
          <SceneArt subject="pastel-density" />
        </section>
      ))}</div>
      {readableLines(data).length > 0 ? <p className="operating-reader__info"><ArtIcon name="info" size={24} />{t('report.enhance.densityAction')}</p> : null}
    </>;
    case 'tt_ack': return <ReceiptSummary data={data} lang={lang} />;
    case 'water_ingress': return <WaterSummary data={data} lang={lang} headline={headline} status={status} />;
    case 'ro_supply': return <>
      <Outcome tone={verdictOf(data) === 'clear' && data.read === 'ok' && !data.lastGoodIsOld ? 'mint' : 'sand'} art="tanker">
        <strong>{data.read !== 'ok' || data.lastGoodIsOld ? t('report.specialist.partialRead') : headline}</strong>
        {data.blocked === true && (data.read !== 'ok' || data.lastGoodIsOld) ? <p>{headline}</p> : null}
      </Outcome>
      <div className="operating-reader__fact-list">{data.rows.map((row, index) => <Row key={index} Icon={row.mark === 'YES' ? Check : CircleAlert} title={supplyConditionText(row, lang)} value={row.mark === 'UNKNOWN' ? t('report.overview.noReading') : <StatusBadge status={row.mark === 'YES' ? 'ok' : 'attention'} lang={lang} />} />)}</div>
    </>;
    case 'calibration_claim': return <>
      <div className="operating-reader__metrics"><Fact label={t('report.specialist.includedNozzles')} value={data.nozzlesIncluded} art="calibration-subsidy" /><Fact label={t('report.specialist.perNozzle')} value={money.format(data.amountPerNozzle)} tone="sand" art="rupee" /></div>
      <Outcome art="calibration-subsidy" tone="sand"><strong className="operating-reader__counter"><bdi>{money.format(data.totalAmount)}</bdi></strong><p>{headline}</p></Outcome>
      <div className="operating-reader__fact-list"><Row title={t('report.specialist.financialYear')} value={data.financialYear} art="calendar" /></div>
      <p className="operating-reader__notice">{t('report.specialist.filedClaim')}</p>
    </>;
    case 'ledger_watch': return <>
      <div className="operating-reader__metrics"><Fact label={t('report.specialist.charged')} value={money.format(data.charged)} tone="rose" art="money-out" /><Fact label={t('report.specialist.received')} value={money.format(data.received)} tone="mint" art="money-in" /></div>
      <p className="operating-reader__notice">{t(data.totalsScope === 'window' ? 'report.specialist.ledgerPeriod' : 'report.specialist.ledgerShown')}</p>
      <div className="operating-reader__fact-list">{data.movements.slice(0, 3).map((movement, index) => <Row key={index} title={lang === 'hi' ? movement.title.hi : movement.title.en} secondary={dayWords(movement.date, lang)} value={money.format(movement.amount)} art={movement.direction === 'CHARGED' ? 'money-out' : 'money-in'} />)}</div>
    </>;
    case 'du_otp': return <>
      <Outcome tone={data.phase === 'submitted' ? 'mint' : data.supplyBlocked ? 'rose' : 'sand'} art="maintenance-complaint"><strong>{headline}</strong></Outcome>
      <div className="operating-reader__fact-list">{groupEvents(data.events).slice(0, 4).map((group) => <Row key={group.key} art="maintenance-complaint" title={[group.make, group.model, group.serial].filter(Boolean).join(' · ')} secondary={group.events.map((event) => [event.nozzleNo, event.transactionDate ? dayWords(event.transactionDate, lang) : event.transactionDateText, event.portalStatus, event.reasons?.join(', ')].filter(Boolean).join(' · ')).join(' / ')} />)}</div>
    </>;
    case 'declaration_filed': return <>
      <Outcome tone="mint" art="declaration-filed"><strong>{headline}</strong><p>{fmtDayTime(data.filedAt, lang)}</p></Outcome>
      <div className="operating-reader__fact-list"><Row title={t('report.specialist.filingDay')} value={dayWords(data.day, lang)} art="calendar" />{data.nextDueDay ? <Row title={t('report.specialist.nextDue')} value={dayWords(data.nextDueDay, lang)} art="calendar" /> : null}</div>
      {data.photos?.length ? <Evidence report={report} photos={data.photos} /> : null}
    </>;
    case 'mock_drill': return <>
      <Outcome tone={data.portalState === 'returned' ? 'rose' : data.stage === 'filed' ? 'mint' : 'sand'} art="mock-drill"><strong>{headline}</strong><p>{[data.scenario.label, data.durationMinutes !== null ? fmtMinutes(data.durationMinutes, lang) : null].filter(Boolean).join(' · ')}</p></Outcome>
      <Evidence report={report} photos={data.photos} />
    </>;
    case 'electrical_audit': return <>
      <Outcome art="electrical-audit" tone={data.outcome === 'submitted' ? 'mint' : 'sand'}><strong>{headline}</strong><p>{fmtDayTime(data.filedAt, lang)}</p></Outcome>
      <div className="operating-reader__fact-list">{data.audits.map((audit) => <Row key={audit.auditNo} title={audit.auditNo} secondary={audit.auditDate} {...(auditState(data, audit) === 'done' ? { Icon: Check } : { art: 'electrical-audit' as const })} />)}</div>
    </>;
    case 'paper_expiry': {
      const live = liveData(data);
      return <>
        <Outcome art="papers-running-out" tone={live.allLapsed ? 'rose' : 'sand'}><strong>{headline}</strong></Outcome>
        <div className="operating-reader__fact-list">{live.items.slice(0, 4).map((item, index) => <Row key={index} title={item.vehicleReg ? `${item.vehicleReg} · ${docName(item, lang)}` : docName(item, lang)} secondary={itemSentence(item, lang)} value={<StatusBadge status={leafStatus(item.daysLeft)} lang={lang} />} />)}</div>
      </>;
    }
    default: return null;
  }
}
