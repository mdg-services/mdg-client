import { Droplets, Truck, PackageCheck, FlaskConical } from 'lucide-react';
import { BarChart3, CalendarDays, ChevronRight, ClipboardCheck, Clock, Coins, Gauge, MessageCircle, Wrench, X } from 'lucide-react';
import { useState } from 'react';

import { FeatureFact, FeatureIntro } from '@/components/mobile/MobileFeature';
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

const TYPES = [
  { ids: ['inspection-reports', 'hpcl-inspection-reports'], Icon: ClipboardCheck, tone: 'blue', description: 'services.mobile.inspection' },
  { ids: ['iras-shift-data'], Icon: BarChart3, tone: 'accent', description: 'services.mobile.iras' },
  { ids: ['credit-dod-monitoring'], Icon: Coins, tone: 'warning', description: 'services.mobile.credit' },
  { ids: ['load-planner'], Icon: Gauge, tone: 'success' },
  { ids: ['tt-density'], Icon: FlaskConical, tone: 'success' },
  { ids: ['water-ingress-testing'], Icon: Droplets, tone: 'blue' },
  { ids: ['ro-supply-status'], Icon: Truck, tone: 'blue' },
  { ids: ['tt-acknowledgement'], Icon: PackageCheck, tone: 'success' },
] as const;

function appearance(id: string) {
  return TYPES.find((type) => (type.ids as readonly string[]).includes(id)) ?? { Icon: Wrench, tone: 'blue' };
}

function ServiceSymbol({ row }: { row: CatalogService }) {
  const { Icon, tone } = appearance(row.service.serviceId);
  return <span className="feature-plate" data-tone={tone}><Icon size={23} strokeWidth={1.8} aria-hidden /></span>;
}

function ServiceState({ row }: { row: CatalogService }) {
  const t = useT();
  const active = row.service.status === 'ACTIVE';
  return <span className="catalog-service__state" data-active={active}>{t(active ? 'services.active' : 'services.paused')}</span>;
}

function serviceDescription(row: CatalogService): MessageKey | undefined {
  const type = appearance(row.service.serviceId);
  return 'description' in type ? type.description : undefined;
}

function CatalogContact({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  return (
    <aside className="feature-notice grid gap-3">
      <p>{t('services.mobile.contact')}</p>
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
        <header><ServiceSymbol row={row} /><div><h2>{row.title}</h2><ServiceState row={row} /></div><button type="button" onClick={onClose} aria-label={t('common.dismiss')}><X size={20} aria-hidden /></button></header>
        {description ? <p>{t(description)}</p> : null}
        <dl className="feature-facts">
          <FeatureFact icon={CalendarDays} label={t('services.mobile.schedule')} value={row.cadence} />
          <FeatureFact icon={Clock} label={t('services.mobile.last')} value={row.last ?? '—'} />
          {row.next ? <FeatureFact icon={CalendarDays} label={t('services.mobile.next')} value={row.next} /> : null}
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
                  <span><CalendarDays size={14} aria-hidden />{row.cadence}</span>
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
