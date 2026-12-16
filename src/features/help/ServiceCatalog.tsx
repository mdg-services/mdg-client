import { ChevronRight, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import { FeatureFact, FeatureIntro } from '@/components/mobile/MobileFeature';
import type { IconArt } from '@/lib/art';
import { Button } from '@/components/ui';
import { afterOverlayCloses } from '@/lib/afterOverlayCloses';
import { useDialog } from '@/lib/useDialog';
import { useT, type MessageKey } from '@/lib/i18n';
import type { DealerService } from '@dk/shared/types';

import './serviceCatalog.css';

export interface CatalogService {
  service: DealerService;
  title: string;
  cadence: string;
  last: string | null;
  next: string | null;
}

/** The services that carry a one-line explanation under their name. */
const DESCRIPTIONS: Partial<Record<string, MessageKey>> = {
  'inspection-reports': 'services.mobile.inspection',
  'hpcl-inspection-reports': 'services.mobile.inspection',
  'iras-shift-data': 'services.mobile.iras',
  'credit-dod-monitoring': 'services.mobile.credit',
};

/**
 * The 3D picture for each service (lib/art). A service that also sends a report uses that
 * report's picture (reports/kindStyle KIND_ART), so the dealer sees one picture for one thing
 * across Today, Reports, chat and this page.
 */
const SERVICE_ART: Record<string, IconArt> = {
  'dsr-report': 'daily-sales',
  'stock-check': 'tank-stock',
  // A stand-in until its own picture is drawn.
  'tank-hisaab': 'stock-variation',
  'load-planner': 'next-tanker-plan',
  'tt-density': 'tanker-density',
  'fuel-indent': 'fuel-order',
  'ro-supply-status': 'fuel-order',
  'tt-acknowledgement': 'tanker',
  'du-otp-acknowledgement': 'maintenance-complaint',
  'credit-dod-monitoring': 'credit-dod',
  'calibration-claim': 'calibration-subsidy',
  'water-ingress-testing': 'water-checks',
  'dealer-declarations': 'declaration-filed',
  'mock-drill': 'mock-drill',
  'electrical-audit': 'electrical-audit',
  'tanker-documents': 'papers-running-out',
  'maintenance-complaints': 'maintenance-complaint',
  'work-permits': 'work-permit',
  'inspection-reports': 'setup-steps',
  'hpcl-inspection-reports': 'setup-steps',
  'iras-shift-data': 'reports',
  'bpcl-iot-data': 'reports',
  'hpcl-portal-data': 'reports',
  'hpcl-account': 'fuel-order',
  'darpan': 'team-owners-managers',
  'custom-request': 'help',
  'sdms-password-reset': 'portal-login-password',
  'iras-password-reset': 'portal-login-password',
};

export function serviceArt(id: string): IconArt {
  return SERVICE_ART[id] ?? 'all-services';
}

function ServiceSymbol({ row, size = 46 }: { row: CatalogService; size?: number }) {
  return <ArtIcon name={serviceArt(row.service.serviceId)} size={size} lazy={size < 50} />;
}

function ServiceState({ row }: { row: CatalogService }) {
  const t = useT();
  const active = row.service.status === 'ACTIVE';
  return <span className="catalog-service__state" data-active={active}>{t(active ? 'services.active' : 'services.paused')}</span>;
}

function serviceDescription(row: CatalogService): MessageKey | undefined {
  return DESCRIPTIONS[row.service.serviceId];
}

function CatalogContact({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  return (
    <aside className="feature-notice catalog-service__contact">
      <span className="catalog-service__contact-words"><ArtIcon name="help" size={40} lazy /><p>{t('services.mobile.contact')}</p></span>
      <Button variant="secondary" size="lg" onClick={onOpen} leftIcon={<MessageCircle size={19} aria-hidden />}>{t('settings.messageUs')}</Button>
    </aside>
  );
}

function ServiceDetail({ row, onClose, openChat }: { row: CatalogService; onClose: () => void; openChat: () => void }) {
  const t = useT();
  const panel = useDialog(onClose);
  const description = serviceDescription(row);
  return (
    <div className="catalog-service__scrim">
      <button className="catalog-service__veil" type="button" onClick={onClose} aria-label={t('common.dismiss')} tabIndex={-1} />
      <div className="catalog-service__detail safe-bottom" role="dialog" aria-modal="true" aria-label={row.title} ref={panel} tabIndex={-1}>
        <div className="catalog-service__handle" aria-hidden />
        <button className="catalog-service__close" type="button" onClick={onClose} aria-label={t('common.dismiss')}><X size={20} aria-hidden /></button>
        <header className="catalog-service__hero">
          <ServiceSymbol row={row} size={84} />
          <div><h2>{row.title}</h2><ServiceState row={row} /></div>
        </header>
        {description ? <p className="catalog-service__about">{t(description)}</p> : null}
        <dl className="feature-facts">
          <FeatureFact art="calendar" artSize={36} label={t('services.mobile.schedule')} value={row.cadence} />
          <FeatureFact art="history" artSize={36} label={t('services.mobile.last')} value={row.last ?? '—'} />
          {row.next ? <FeatureFact art="clock" artSize={36} label={t('services.mobile.next')} value={row.next} /> : null}
        </dl>
        <CatalogContact onOpen={() => { onClose(); afterOverlayCloses(openChat); }} />
      </div>
    </div>
  );
}

export function ServiceCatalog({ rows, openChat }: { rows: CatalogService[]; openChat: () => void }) {
  const t = useT();
  const [opened, setOpened] = useState<string | null>(null);
  const selected = rows.find((row) => row.service.id === opened);
  return (
    <div className="catalog-service">
      <FeatureIntro title={t('services.title')} description={t('services.mobile.intro')} art="forecourt" />
      <ul className="catalog-service__list">
        {rows.map((row) => {
          const description = serviceDescription(row);
          return (
            <li key={row.service.id}>
              <button type="button" onClick={() => setOpened(row.service.id)}>
                <span className="catalog-service__identity">
                  <ServiceSymbol row={row} />
                  <span className="catalog-service__name"><strong>{row.title}</strong>{description ? <small>{t(description)}</small> : null}</span>
                  <ServiceState row={row} />
                  <ChevronRight size={16} className="rtl:rotate-180" aria-hidden />
                </span>
                <span className="catalog-service__times" data-next={Boolean(row.next)}>
                  <span><ArtIcon name="calendar" size={20} lazy />{row.cadence}</span>
                  <span><small>{t('services.mobile.last')}</small>{row.last ?? '—'}</span>
                  {row.next ? <span><small>{t('services.mobile.next')}</small>{row.next}</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <CatalogContact onOpen={openChat} />
      {selected ? <ServiceDetail row={selected} onClose={() => setOpened(null)} openChat={openChat} /> : null}
    </div>
  );
}
