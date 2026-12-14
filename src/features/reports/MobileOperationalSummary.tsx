import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronRight, Droplet, FileText, Info, Fuel, Landmark } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import { BrandMark } from '@/components/BrandMark';
import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import type { IconArt } from '@/lib/art';
import { useLang, useT } from '@/lib/i18n';
import type { CreditDodData, DsrVariationData, ReportData, ReportDetail, StockCheckData } from '@dk/shared/types';

import { MobileSpecialistSummary } from './MobileSpecialistSummary';
import { WaterReader } from './WaterReader';
import { kindStyle } from './kindStyle';
import { isLocked, liveCredit } from './kinds/credit_dod';
import { DsrTables } from './kinds/dsr_sales';
import { fuelName, litres, signed } from './kinds/dsr_sales/fmt';
import { deviationWords, rangeWords, VariationDetails } from './kinds/dsr_variation';

import { hasNoReading } from './kinds/stock_check';
import { clockWords, dayWords } from './reportView';
import { StatusBadge } from './StatusBadge';
import { type ReportStatusKey } from './types';
import './mobileOperational.css';

/** The 3D nozzle for a fuel: green diesel, yellow petrol, pink XP95. */
function nozzleOf(key: string): IconArt | undefined {
  return key === 'HSD' || key === 'XG' ? 'nozzle-diesel' : key === 'MS' ? 'nozzle-petrol' : key === 'XP' ? 'nozzle-xp95' : undefined;
}

const scenes: Partial<Record<ReportData['kind'], SceneSubject>> = {
  dsr_sales: 'ledger',
  dsr_variation: 'storage-tanks',
  stock_check: 'pastel-stock',
  credit_dod: 'pastel-credit',
  load_plan: 'pastel-order',
  fuel_order: 'pastel-tanker',
  tanker_density: 'pastel-density',
  tt_ack: 'pastel-receipt',
  water_ingress: 'pastel-water',
  ro_supply: 'pastel-supply',
  calibration_claim: 'fuel-stock',
  ledger_watch: 'ledger',
  du_otp: 'fuel-stock',
  declaration_filed: 'paperwork',
  mock_drill: 'pastel-drill',
  electrical_audit: 'safety-kit',
  paper_expiry: 'pastel-document',
  announcement: 'pastel-announcement',
};

const explanations = {
  dsr_variation: 'report.enhance.variationIntro',
  dsr_sales: 'report.enhance.salesIntro',
  stock_check: 'report.enhance.stockIntro',
  credit_dod: 'report.enhance.creditIntro',
  load_plan: 'report.enhance.planIntro',
  fuel_order: 'report.enhance.orderIntro',
  tanker_density: 'report.enhance.densityIntro',
  tt_ack: 'report.enhance.receiptIntro',
  water_ingress: 'report.enhance.waterIntro',
  ro_supply: 'report.enhance.supplyIntro',
  mock_drill: 'report.enhance.drillIntro',
  announcement: 'report.enhance.newsIntro',
} as const;

export function operationalKind(data: ReportData): boolean {
  return scenes[data.kind] !== undefined;
}

export function MobileOperationalSummary({ data, report, name, titleId, when, status, statusWord, details }: {
  data: ReportData;
  report: ReportDetail;
  name: string;
  titleId: string;
  when: string[];
  status: ReportStatusKey;
  statusWord?: string;
  details: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const subject = scenes[data.kind];
  const intro = explanations[data.kind as keyof typeof explanations];
  const overviewStatus = data.kind === 'dsr_sales' && status === 'ok' ? 'info'
    : data.kind === 'stock_check' && data.fuels?.some((fuel) => fuel.tanks?.some(hasNoReading)) ? 'attention'
    : data.kind === 'ro_supply' && (data.read !== 'ok' || data.lastGoodIsOld) && status === 'ok' ? 'attention'
    : status;
  const detailText = data.kind === 'dsr_sales' ? t('report.overview.ledger') : t('report.quick.details');
  if (data.kind === 'water_ingress' && Array.isArray(data.slots)) {
    return <WaterReader data={data} name={name} titleId={titleId} when={when} status={status} {...(statusWord ? { statusWord } : {})} />;
  }
  return (
    <div className="operating-reader" data-kind={data.kind}>
      <div className="operating-reader__hero" data-testid="report-title-band" style={{ '--report-visual': kindStyle(data.kind).soft } as CSSProperties}>
        {subject ? <SceneArt subject={subject} priority /> : null}
        <div className="operating-reader__hero-copy">
          <p className="operating-reader__brand"><BrandMark size={22} />{t('app.brand')}</p>
          <h1 id={titleId}>{name}</h1>
          {intro ? <p>{t(intro)}</p> : null}
        </div>
      </div>
      <div className="operating-reader__content">
        {when.length > 0 || overviewStatus !== 'info' || statusWord ? (
          <div className="operating-reader__stamp">
            {when.length ? <p data-testid="report-when"><CalendarDays size={17} aria-hidden /> {when.join(' · ')}</p> : null}
            {overviewStatus !== 'info' || statusWord ? <StatusBadge status={overviewStatus} lang={lang} word={statusWord} /> : null}
          </div>
        ) : null}
        {data.kind === 'dsr_variation' ? <VariationOverview data={data} /> : null}
        {data.kind === 'stock_check' ? <StockOverview data={data} /> : null}
        {data.kind === 'credit_dod' ? <CreditOverview snapshot={data} /> : null}
        <MobileSpecialistSummary data={data} report={report} status={status} />
        {data.kind === 'announcement' ? details
          // The DSR page is its table, straight away (owner, 14 Dec 2026).
          : data.kind === 'dsr_sales' ? <div className="operating-reader__dsr"><DsrTables data={data} lang={lang} /></div>
          : <details className="operating-reader__details">
            <summary><FileText size={20} aria-hidden /> <span>{detailText}</span> <ChevronRight size={19} aria-hidden /></summary>
            {data.kind === 'dsr_variation' ? <VariationDetails data={data} lang={lang} /> : details}
          </details>}
      </div>
    </div>
  );
}

function VariationOverview({ data }: { data: DsrVariationData }) {
  const t = useT();
  const lang = useLang();
  if (data.beforeInspection) return <p className="operating-reader__notice">{t('report.overview.beforeInspection')}</p>;
  const products = Array.isArray(data.products) ? data.products.filter(({ variation }) => variation && Number.isFinite(variation.variationL)) : [];
  return (
    <div className="operating-reader__stack">
      {products.map(({ key, variation: v }) => {
        const width = v.highEdgeL - v.lowEdgeL;
        const dot = width > 0 ? Math.max(0, Math.min(100, (v.variationL - v.lowEdgeL) / width * 100)) : null;
        const zero = width > 0 && v.lowEdgeL < 0 && v.highEdgeL > 0 ? (-v.lowEdgeL / width) * 100 : null;
        return (
          <section key={key} className="operating-reader__range" data-tone={v.tone === 'ok' ? 'mint' : 'rose'} data-fuel={key}>
            <div className="operating-reader__range-head">
              <span className="operating-reader__fuel-art" aria-hidden>{nozzleOf(key) ? <ArtIcon name={nozzleOf(key)!} size={46} /> : <Fuel size={24} />}</span>
              <div className="operating-reader__range-copy">
                <h2>{fuelName(key, lang)}</h2>
                <p>{deviationWords(v, lang)}</p>
                <p>{rangeWords(v, lang)}</p>
              </div>
              <strong><bdi>{signed(v.variationL)} L</bdi></strong>
            </div>
            {dot !== null ? <>
              <span className="operating-reader__range-track" aria-hidden style={zero !== null ? ({ '--zero': `${zero}%` } as CSSProperties) : undefined}>
                {zero !== null ? <i /> : null}
                <span style={{ insetInlineStart: `${dot}%` }} />
              </span>
              <span className="operating-reader__range-labels" aria-hidden>
                <bdi>{signed(v.lowEdgeL)} L</bdi>
                {zero !== null ? <bdi className="operating-reader__range-zero" style={{ insetInlineStart: `${zero}%` }}>0 L</bdi> : null}
                <bdi>{signed(v.highEdgeL)} L</bdi>
              </span>
            </> : null}
          </section>
        );
      })}
    </div>
  );
}

function StockOverview({ data }: { data: StockCheckData }) {
  const t = useT();
  const lang = useLang();
  const fuels = Array.isArray(data.fuels) ? data.fuels : [];
  return (
    <>
      {data.stale ? <p className="operating-reader__notice">{t('report.overview.oldReading')} {data.readingAt ? clockWords(data.readingAt, lang) : ''}</p> : null}
      {fuels.map((fuel) => (
        <section key={fuel.fuelKey} className="operating-reader__tank-group" data-fuel={fuel.fuelKey}>
          <h2><Droplet size={17} aria-hidden /> <span>{fuelName(fuel.fuelKey, lang)}</span>{fuel.tanksRead > 0 ? <bdi>{litres(fuel.totalL)}</bdi> : null}</h2>
          <ul className="operating-reader__tank-list">
            {(fuel.tanks ?? []).map((tank) => {
              const missing = hasNoReading(tank);
              const capacity = tank.capacityL && tank.capacityL > 0 ? tank.capacityL : null;
              const percentage = !missing && capacity !== null ? Math.round(tank.litres! / capacity * 100) : null;
              return (
                <li key={tank.tankNo} className="operating-reader__tank">
                  <div>
                    <h3>{t('report.overview.tank', { n: tank.tankNo })}</h3>
                    {missing ? <strong className="operating-reader__tank-missing">{t('report.overview.noReading')}</strong> : <strong><bdi>{litres(tank.litres!)}</bdi></strong>}
                    {capacity !== null ? <small>{t(tank.capacityEstimated ? 'report.overview.estimatedCapacity' : 'report.overview.capacity', { amount: litres(capacity) })}</small> : null}
                  </div>
                  <div className="operating-reader__tank-figure">
                    <span className="operating-reader__vessel" data-over={percentage !== null && percentage > 100} data-unknown={percentage === null}>
                      {percentage !== null ? <><span className="operating-reader__vessel-fill" aria-hidden style={{ inlineSize: `${Math.max(0, Math.min(percentage, 100))}%` }} /><bdi>{percentage}%</bdi></> : <span aria-hidden>—</span>}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {fuels.some((fuel) => fuel.tanks?.some(hasNoReading)) ? <p className="operating-reader__info"><Info size={18} aria-hidden />{t('report.enhance.gaugeNote')}</p> : null}
    </>
  );
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

function CreditOverview({ snapshot }: { snapshot: CreditDodData }) {
  const t = useT();
  const lang = useLang();
  const data = liveCredit(snapshot);
  const { limit, money, verdict } = data;
  const overdue = verdict === 'overdue' || verdict === 'overdue_lag';
  const depositLabel = verdict === 'advance' ? 'report.overview.advance' : overdue ? 'report.overview.overdue' : verdict === 'settled' ? 'report.overview.settled' : 'report.overview.due';
  return (
    <div className="operating-reader__credit">
      {data.backdated ? <p className="operating-reader__notice">{t('report.overview.backdated')} {dayWords(data.asOf, lang)}</p> : null}
      {isLocked(data) ? <p className="operating-reader__notice">{t('report.overview.creditLocked')}</p> : null}
      <div className="operating-reader__metrics">
        <div className="operating-reader__metric operating-reader__metric--wide operating-reader__credit-limit" data-tone="sky"><Landmark size={21} aria-hidden /><p>{t('report.overview.creditLimit')}</p><strong><bdi>{rupees.format(limit.current)}</bdi></strong></div>
        <div className="operating-reader__metric" data-tone="rose"><ArrowUpRight size={20} aria-hidden /><p>{t('report.overview.utilised')}</p><strong><bdi>{rupees.format(limit.availed)}</bdi></strong></div>
        <div className="operating-reader__metric" data-tone="mint"><ArrowDownRight size={20} aria-hidden /><p>{t('report.overview.available')}</p><strong><bdi>{rupees.format(limit.available)}</bdi></strong></div>
        <div className="operating-reader__metric operating-reader__metric--wide operating-reader__deposit" data-tone={overdue ? 'rose' : 'sand'}>
          <CalendarDays size={21} aria-hidden /><p>{t(depositLabel)}</p><strong><bdi>{rupees.format(money.amount)}</bdi></strong>
          {money.date ? <small>{t(money.dateIsApprox ? 'report.overview.approxDeadline' : 'report.overview.deadline', { day: dayWords(money.date, lang) })}</small> : null}
          {verdict === 'overdue_lag' ? <small>{t('report.overview.portalLag')}</small> : null}
        </div>
      </div>
    </div>
  );
}
