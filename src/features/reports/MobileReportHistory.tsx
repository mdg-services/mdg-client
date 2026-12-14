import { ArrowRight, Check, ChevronRight, Settings2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { useLang, useT } from '@/lib/i18n';
import type { ReportKind } from '@dk/shared/types';

import type { KindGroup } from './kindStyle';
import { kindStyle, kindArt } from './kindStyle';
import { viewOfData } from './registry';
import { dataOfRow, rowHeadline, rowStatus, type HistoryRow } from './reportsHistoryView';
import { clockWords } from './reportView';
import { StatusBadge } from './StatusBadge';
import { sayWords, type KindTile } from './types';
import './mobileReportHistory.css';
import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';

export const groupVisual: Record<KindGroup, { image: SceneSubject; tone: string }> = {
  sales_stock: { image: 'fuel-nozzle', tone: 'aqua' },
  tanker: { image: 'tanker', tone: 'sand' },
  money: { image: 'ledger', tone: 'lilac' },
  water_supply: { image: 'water-check', tone: 'aqua' },
  papers: { image: 'paperwork', tone: 'sand' },
  mdg: { image: 'service-office', tone: 'mint' },
};

/** The report-type tiles' 3D pictures (owner's design, 15 Dec 2026). */
const TILE_ART: Record<KindGroup, IconArt> = {
  sales_stock: 'rep-sales',
  tanker: 'rep-tanker',
  money: 'rep-money',
  water_supply: 'rep-stock',
  papers: 'rep-safety',
  mdg: 'rep-mdg',
};

const rowScenes: Partial<Record<ReportKind, SceneSubject>> = {
  dsr_variation: 'storage-tanks',
  stock_check: 'storage-tanks',
  du_otp: 'fuel-stock',
  mock_drill: 'safety-kit',
  electrical_audit: 'safety-kit',
};

type Selection = KindGroup | 'all';

export function MobileHistory({ selection, filters, onSelect, children }: {
  selection: Selection;
  filters: ReadonlyArray<{ id: Selection; label: string }>;
  onSelect: (selection: Selection) => void;
  children: ReactNode;
}) {
  const t = useT();
  const label = filters.find(({ id }) => id === selection)?.label;
  return (
    <div className="mobile-history" data-testid="reports-page">
      <header className="mobile-history__hero">
        <SceneArt subject="reports-hero" priority />
        <div className="mobile-history__hero-heading">
          <div><h1>{t('tabs.reports')}</h1><p>{t('reports.mobile.fromPump')}</p></div>
          <Link to="/settings" aria-label={t('settings.title')}><Settings2 size={20} aria-hidden /></Link>
        </div>
        <div className="mobile-history__hero-actions">
          <button type="button" data-testid="reports-chip-all" aria-pressed={selection === 'all'} onClick={() => onSelect('all')}>
            {selection === 'all' ? <Check size={18} aria-hidden /> : <ArtIcon name="all-reports" size={24} />}
            {t('reports.mobile.all')}
          </button>
          <a href="#report-history-results"><ArtIcon name="history" size={24} /> {t('reports.mobile.history')} <ArrowRight size={16} className="mobile-history__next" aria-hidden /></a>
        </div>
      </header>
      <section className="mobile-history__families" aria-labelledby="report-families-heading">
        <h2 id="report-families-heading">{t('reports.mobile.types')}</h2>
        <ul aria-label={t('reports.filterLabel')}>
          {filters.filter((filter): filter is { id: KindGroup; label: string } => filter.id !== 'all').map(({ id, label: title }) => {
            const { tone } = groupVisual[id];
            return (
              <li key={id} data-tone={tone}>
                <button data-testid={`reports-chip-${id}`} type="button" aria-pressed={id === selection} onClick={() => onSelect(id)}>
                  <ArtIcon name={TILE_ART[id]} size={64} />
                  <span>{title}</span>
                  {id === selection ? <Check size={15} className="mobile-history__selected" aria-hidden /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="mobile-history__results" aria-labelledby="report-history-results">
        <h2 id="report-history-results">{selection === 'all' ? t('reports.mobile.recent') : label}</h2>
        {children}
      </section>
    </div>
  );
}

export function MobileHistoryCard({ row, onOpen }: { row: HistoryRow; onOpen: (row: HistoryRow) => void }) {
  const t = useT();
  const lang = useLang();
  const { report } = row;
  const style = kindStyle(report.kind);
  const { image, tone } = groupVisual[style.group];
  const headline = rowHeadline(report, lang);
  const status = rowStatus(report, lang);
  const time = clockWords(report.sentAt, lang);
  const data = dataOfRow(report);
  let tile: KindTile | null = null;
  if (data && !row.picture && !row.replaced) {
    try {
      tile = viewOfData(data).tile(data, lang);
    } catch {
      // A snapshot may come from an older reader. The original headline remains available.
    }
  }
  const flags = [row.replaced && t('reports.tagReplaced'), row.corrected && t('reports.tagCorrected'), row.picture && t('reports.tagPicture')].filter(Boolean);
  return (
    <li>
      <button type="button" data-testid="report-history-row" data-kind={report.kind} data-replaced={row.replaced || undefined} className="mobile-history__card" data-tone={!row.replaced && status === 'problem' ? 'rose' : tone} onClick={() => onOpen(row)}>
        <span className="mobile-history__art">{kindArt(report.kind) ? <ArtIcon name={kindArt(report.kind)!} size={56} lazy /> : <SceneArt subject={rowScenes[report.kind] ?? image} />}</span>
        <span className="mobile-history__card-content">
          <strong>{sayWords(style.names, lang)}</strong>
          {time ? <span className="mobile-history__when">{time}</span> : null}
          {tile?.rows?.length ? (
            <span className="mobile-history__figures">
              {tile.rows.map((item, index) => <span key={index}><span>{item.label}</span><bdi>{item.value}</bdi></span>)}
            </span>
          ) : tile?.value ? (
            <span className="mobile-history__figures"><span><bdi>{tile.value}</bdi></span></span>
          ) : <span className="mobile-history__headline">{headline}</span>}
          {flags.length || (!row.replaced && status !== 'info') ? (
            <span className="mobile-history__flags">
              {!row.replaced && status !== 'info' ? <StatusBadge status={status} lang={lang} /> : null}
              {flags.map((flag) => <span key={String(flag)}>{flag}</span>)}
            </span>
          ) : null}
        </span>
        <ChevronRight size={16} className="mobile-history__next" aria-hidden />
      </button>
    </li>
  );
}
