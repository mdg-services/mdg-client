import { ChevronRight, Droplets, Truck, X } from 'lucide-react';
import type { RefObject } from 'react';

import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { useLang, useT } from '@/lib/i18n';
import type { ReportData } from '@dk/shared/types';

import { kindStyle } from './kindStyle';
import { readableLines } from './kinds/tanker_density';
import { viewOfData } from './registry';
import { fuelName } from './kinds/_fmtTankerMoney';
import { StatusBadge } from './StatusBadge';
import { sayWords, type ReportStatusKey } from './types';
import type { Lang } from '@/store/lang';
import './quickReport.css';

interface Preview {
  kind: 'water_ingress' | 'tanker_density';
  subject: SceneSubject;
  figure?: string | undefined;
  note?: string | undefined;
  facts?: { label: string; value: string }[];
}

export function quickReportPreview(data: ReportData, lang: Lang): Preview | null {
  if (data.kind === 'water_ingress' && Array.isArray(data.slots)) {
    const tile = viewOfData(data).tile(data, lang);
    return tile ? { kind: data.kind, subject: 'water-check', figure: tile.value, note: tile.sub } : null;
  }
  if (data.kind === 'tanker_density' && Array.isArray(data.lines)) {
    const facts = readableLines(data).slice(0, 2).map((line) => ({ label: fuelName(line.productKey, lang) || line.productKey, value: line.density15Raw.trim() }));
    return facts.length ? { kind: data.kind, subject: 'tanker', note: data.vehicleNo?.trim() || undefined, facts } : null;
  }
  return null;
}

export function QuickReportSheet({ preview, panelRef, titleId, time, status, statusWord, onClose, onExpand }: {
  preview: Preview;
  panelRef: RefObject<HTMLDivElement>;
  titleId: string;
  time: string;
  status: ReportStatusKey;
  statusWord?: string | undefined;
  onClose: () => void;
  onExpand: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const Icon = preview.kind === 'water_ingress' ? Droplets : Truck;
  return (
    <>
      <div className="quick-report-scrim" aria-hidden onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="quick-report safe-bottom" data-testid="report-overlay" data-kind={preview.kind}>
        <div data-testid="quick-report-preview" className="quick-report__content">
          <div className="quick-report__grabber" aria-hidden />
          <header className="quick-report__heading">
            <span className="quick-report__plate"><Icon size={22} aria-hidden /></span>
            <div><h2 id={titleId}>{sayWords(kindStyle(preview.kind).names, lang)}</h2>{time ? <p>{time}</p> : null}</div>
            <button type="button" data-testid="report-close" onClick={onClose} aria-label={t('report.closeLabel')}><X size={22} aria-hidden /></button>
          </header>
          <div className="quick-report__summary">
            <SceneArt subject={preview.subject} />
            {preview.figure ? <p className="quick-report__metric"><bdi>{preview.figure}</bdi></p> : null}
            {preview.note ? <p>{preview.note}</p> : null}
            {preview.kind === 'tanker_density' ? <p>{t('report.quick.fromInvoice')}</p> : null}
            {status !== 'info' || statusWord ? <StatusBadge status={status} lang={lang} {...(statusWord ? { word: statusWord } : {})} /> : null}
            {preview.facts ? (
              <dl className="quick-report__facts">
                {preview.facts.map(({ label, value }, index) => <div key={index}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}
              </dl>
            ) : null}
          </div>
          <button type="button" className="quick-report__expand" onClick={onExpand}>
            {t('report.quick.details')} <ChevronRight size={20} aria-hidden />
          </button>
        </div>
      </div>
    </>
  );
}
