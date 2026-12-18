import { ChevronRight } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import { BrandMark } from '@/components/BrandMark';
import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import type { IconArt } from '@/lib/art';
import { useLang, useT } from '@/lib/i18n';
import { rtlReady } from '@/lib/textDir';
import { isRtl, type DsrVariationData, type ReportData, type ReportDetail } from '@dk/shared/types';

import { HisaabPeriod, HisaabTanks } from './kinds/_hisaabTanks';
import { ClaimPage } from './kinds/calibration_claim';
import { CreditPage } from './kinds/credit_dod';
import { DeclPage } from './kinds/declaration_filed';
import { DsrTables } from './kinds/dsr_sales';
import { fuelName, signed } from './kinds/dsr_sales/fmt';
import { deviationWords, rangeWords, VariationDetails } from './kinds/dsr_variation';
import { DuOtpPage } from './kinds/du_otp';
import { OrderPage } from './kinds/fuel_order';
import { PlanPage } from './kinds/load_plan';
import { DrillPage } from './kinds/mock_drill';
import { PaperPage } from './kinds/paper_expiry';
import { SupplyPage } from './kinds/ro_supply';
import { HisaabPage } from './kinds/tank_hisaab';
import { DensityPage } from './kinds/tanker_density';
import { ReceiptPage } from './kinds/tt_ack';
import { LedgerPage } from './kinds/ledger_watch';
import { AuditPage } from './kinds/electrical_audit';
import { hasNoReading, StockPage } from './kinds/stock_check';
import { kindStyle } from './kindStyle';
import { MobileSpecialistSummary } from './MobileSpecialistSummary';
import { fuelArt } from './nozzle';
import { StatusBadge } from './StatusBadge';
import { type ReportStatusKey } from './types';
import { WaterReader } from './WaterReader';
import './mobileOperational.css';

const scenes: Partial<Record<ReportData['kind'], SceneSubject>> = {
  dsr_sales: 'ledger',
  dsr_variation: 'storage-tanks',
  stock_check: 'pastel-stock',
  credit_dod: 'credit-desk',
  load_plan: 'pastel-order',
  fuel_order: 'order-hero',
  tanker_density: 'density-hero',
  tt_ack: 'ttack-hero',
  water_ingress: 'pastel-water',
  ro_supply: 'supply-depot',
  calibration_claim: 'claim-pump',
  ledger_watch: 'ledger-hero',
  du_otp: 'duotp-hero',
  declaration_filed: 'decl-hero',
  mock_drill: 'pastel-drill',
  electrical_audit: 'audit-hero',
  paper_expiry: 'paper-hero',
  tank_hisaab: 'hisaab-hero',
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
  tank_hisaab: 'report.enhance.hisaabIntro',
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
        {data.kind === 'tank_hisaab' ? <HisaabPeriod report={report} data={data} lang={lang} /> : null}
        <div className="operating-reader__hero-copy">
          <p className="operating-reader__brand"><BrandMark size={22} />{t('app.brand')}</p>
          <h1 id={titleId}>{name}</h1>
          {intro ? <p>{t(intro)}</p> : null}
          <span className="operating-reader__accent" aria-hidden />
        </div>
      </div>
      <div className="operating-reader__content">
        {/* Stock check carries its own reading date and age (owner's design, 14 Dec 2026); Tank Hisaab its dates and its answer. */}
        {data.kind !== 'stock_check' && data.kind !== 'tank_hisaab' && (when.length > 0 || overviewStatus !== 'info' || statusWord) ? (
          <div className="operating-reader__stamp">
            {when.length ? <p data-testid="report-when"><ArtIcon name="calendar" size={22} /> {when.join(' · ')}</p> : null}
            {(overviewStatus !== 'info' || statusWord) && data.kind !== 'credit_dod' ? <StatusBadge status={overviewStatus} lang={lang} word={statusWord} /> : null}
          </div>
        ) : null}
        {data.kind === 'dsr_variation' ? <VariationOverview data={data} /> : null}
        <MobileSpecialistSummary data={data} report={report} status={status} />
        {data.kind === 'announcement' ? details
          // The DSR page is its table, straight away (owner, 14 Dec 2026).
          : data.kind === 'dsr_sales' ? <div className="operating-reader__dsr"><DsrTables data={data} lang={lang} /></div>
          // Credit & DOD is one page, each figure once (owner, 14 Dec 2026).
          // Stock check is one page too: each tank once, with its water and own time.
          : data.kind === 'stock_check' ? <StockPage data={data} lang={lang} />
          // Next tanker plan: one page to the owner's design (14 Dec 2026).
          : data.kind === 'load_plan' ? <PlanPage data={data} lang={lang} />
          // Supply status: one page with a big overall status first (owner, 14 Dec 2026).
          : data.kind === 'ro_supply' ? <SupplyPage data={data} report={report} lang={lang} />
          : data.kind === 'mock_drill' ? <DrillPage data={data} report={report} lang={lang} />
          : data.kind === 'calibration_claim' ? <ClaimPage data={data} lang={lang} />
          : data.kind === 'fuel_order' ? <OrderPage data={data} lang={lang} />
          : data.kind === 'tanker_density' ? <DensityPage data={data} lang={lang} />
          : data.kind === 'tt_ack' ? <ReceiptPage data={data} lang={lang} />
          : data.kind === 'tank_hisaab' ? <HisaabPage data={data} lang={lang} tanks={<HisaabTanks report={report} data={data} lang={lang} />} />
          : data.kind === 'paper_expiry' ? <PaperPage data={data} lang={lang} />
          : data.kind === 'ledger_watch' ? <LedgerPage data={data} lang={lang} />
          : data.kind === 'du_otp' ? <DuOtpPage data={data} lang={lang} />
          : data.kind === 'declaration_filed' ? <DeclPage data={data} report={report} lang={lang} />
          : data.kind === 'electrical_audit' ? <AuditPage data={data} lang={lang} />
          : data.kind === 'credit_dod' ? <CreditPage data={data} lang={lang} useHeading={t('report.overview.creditUse')} />
          : <details className="operating-reader__details">
            <summary><ArtIcon name="reports" size={26} /> <span>{detailText}</span> <ChevronRight size={19} aria-hidden /></summary>
            {data.kind === 'dsr_variation' ? <VariationDetails data={data} lang={lang} /> : details}
          </details>}
      </div>
    </div>
  );
}

function VariationOverview({ data }: { data: DsrVariationData }) {
  const t = useT();
  const lang = useLang();
  const rtl = isRtl(lang);
  if (data.beforeInspection) return <p className="operating-reader__notice">{t('report.overview.beforeInspection')}</p>;
  const products = Array.isArray(data.products) ? data.products.filter(({ variation }) => variation && Number.isFinite(variation.variationL)) : [];
  return (
    <div className="operating-reader__stack">
      {products.map(({ key, variation: v }) => {
        const width = v.highEdgeL - v.lowEdgeL;
        const dot = width > 0 ? Math.max(0, Math.min(100, (v.variationL - v.lowEdgeL) / width * 100)) : null;
        const zero = width > 0 && v.lowEdgeL < 0 && v.highEdgeL > 0 ? (-v.lowEdgeL / width) * 100 : null;
        const deviation = deviationWords(v, lang);
        const range = rangeWords(v, lang);
        return (
          <section key={key} className="operating-reader__range" data-tone={v.tone === 'ok' ? 'mint' : 'rose'} data-fuel={key}>
            <div className="operating-reader__range-head">
              <span className="operating-reader__fuel-art" aria-hidden><ArtIcon name={fuelArt(key)} size={46} /></span>
              <div className="operating-reader__range-copy">
                <h2>{fuelName(key, lang)}</h2>
                <p>{rtl ? rtlReady(deviation) : deviation}</p>
                <p>{rtl ? rtlReady(range) : range}</p>
              </div>
              <strong><bdi>{signed(v.variationL)} L</bdi></strong>
            </div>
            {dot !== null ? <>
              <span className="operating-reader__range-track" dir={rtl ? 'ltr' : undefined} aria-hidden style={zero !== null ? ({ '--zero': `${zero}%` } as CSSProperties) : undefined}>
                {zero !== null ? <i /> : null}
                <span style={{ insetInlineStart: `${dot}%` }} />
              </span>
              <span className="operating-reader__range-labels" dir={rtl ? 'ltr' : undefined} aria-hidden>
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

