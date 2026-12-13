import { useMobileExperience } from '@/lib/useMobileExperience';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, MessageCircle, Wrench, XCircle } from 'lucide-react';
import { FeatureIntro, MobileFeaturePage } from '@/components/mobile/MobileFeature';
import { SubPage } from '@/components/SubPage';
import { Button, Card, CardContent, EmptyState } from '@/components/ui';
import { ServiceCatalog } from '@/features/help/ServiceCatalog';
import { useOpenMyChat } from '@/features/chat/useOpenMyChat';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { momentWords } from '@/lib/dateText';
import { pick, useLang, useT, type MessageKey, type TFunction } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth';
import type { Lang } from '@/store/lang';
import { serviceLabel } from '@dk/shared';
import type { Cadence, DealerService } from '@dk/shared/types';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { RowsSkeleton } from '@/components/skeleton/screens';

function formatDate(lang: Lang, iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return momentWords(d, lang, { day: true, month: 'short', time: true });
}

/**
 * The service's name in the reader's language. The names are shared data, not
 * catalog keys, so they come through `pick()` like every other bilingual field
 * on a contract rather than through `t()`.
 */
function serviceName(lang: Lang, serviceId: string): string {
  const label = serviceLabel(serviceId);
  return pick(lang, label.en, label.hi, label.or);
}

/** Plain-language cadence phrase — never the raw enum (adoption audit §6). */
const CADENCE_KEY: Record<Cadence, MessageKey> = {
  DAILY: 'services.runsDaily',
  WEEKLY: 'services.runsWeekly',
  MONTHLY: 'services.runsMonthly',
  YEARLY: 'services.runsYearly',
  ON_DEMAND: 'services.runsOnDemand',
};

function StatusPill({
  status,
  t,
}: {
  status: DealerService['status'];
  t: TFunction;
}) {
  const isActive = status === 'ACTIVE';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-meta font-medium',
        isActive
          ? 'bg-emerald-100 text-emerald-700'
          : 'bg-amber-100 text-amber-700',
      )}
    >
      {isActive ? (
        <CheckCircle2 width={12} strokeWidth={2} />
      ) : (
        <XCircle width={12} strokeWidth={2} />
      )}
      {isActive ? t('services.active') : t('services.paused')}
    </span>
  );
}

export function ServicesPage() {
  const mobile = useMobileExperience();
  const openChat = useOpenMyChat();
  const t = useT();
  const lang = useLang();
  const user = useAuthStore((s) => s.user);
  const dealerId = user?.dealerId ?? undefined;

  // `GET /v1/dealers/:id/services` is the route that exists. This page used to
  // ask for `/v1/dealer-services?dealerId=…`, which the backend has never
  // served — that router only registers PATCH/DELETE/POST on `/:dsId` — and it
  // caught the resulting 404 and returned `[]`, so every dealer who has ever
  // opened this screen was told they have no services at all. The catch is gone
  // with the bad path: a real failure now falls through to the error state this
  // page already renders, which is the only way the NEXT broken path gets seen.
  const servicesQuery = useQuery<DealerService[]>({
    queryKey: ['dealer-services', dealerId],
    enabled: !!dealerId,
    queryFn: () => api.get<DealerService[]>(`/v1/dealers/${dealerId}/services`),
  });

  const failed = servicesQuery.isError || (mobile && !servicesQuery.data && servicesQuery.fetchStatus === 'paused');

  if (mobile && !failed && !servicesQuery.data) {
    return (
      <MobileFeaturePage>
        <FeatureIntro title={t('services.title')} description={t('services.mobile.intro')} art="forecourt" />
        <LoadingPart><RowsSkeleton count={3} art={36} lines={['48%', '30%', '70%']} /></LoadingPart>
      </MobileFeaturePage>
    );
  }

  if (mobile && !failed && servicesQuery.data?.length) {
    return (
      <MobileFeaturePage>
        {servicesQuery.data.some(({ serviceId }) => serviceId === 'darpan') ? <Link to="/darpan" className="inline-block px-4 py-3 font-medium text-brand underline">
          {pick(lang, 'Darpan reports', 'दर्पण रिपोर्ट')}
        </Link> : null}
        <ServiceCatalog openChat={openChat} rows={servicesQuery.data.map((service) => ({
          service,
          title: serviceName(lang, service.serviceId),
          cadence: t(CADENCE_KEY[service.cadence]),
          last: service.lastRunAt ? formatDate(lang, service.lastRunAt) : null,
          next: service.status === 'ACTIVE' && service.nextRunAt ? formatDate(lang, service.nextRunAt) : null,
        }))} />
      </MobileFeaturePage>
    );
  }

  return (
    <SubPage title={t('services.title')} className="gap-3">
      {servicesQuery.isLoading ? (
        <LoadingPart className="py-2"><RowsSkeleton count={3} /></LoadingPart>
      ) : servicesQuery.isError ? (
        <EmptyState
          icon={<Wrench width={28} strokeWidth={1.5} />}
          title={t('services.errorTitle')}
          description={t('common.helpDesc')}
        />
      ) : !servicesQuery.data || servicesQuery.data.length === 0 ? (
        <EmptyState
          icon={<Wrench width={28} strokeWidth={1.5} />}
          title={t('services.emptyTitle')}
          description={t('services.emptyDesc')}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {servicesQuery.data.map((svc) => (
            <Card key={svc.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {/* The dealer's own word for the service, never the plugin
                        slug — `credit-dod-monitoring` is the name of a folder on
                        our server and it meant nothing to the person reading it. */}
                    <p className="truncate text-subheading text-text">
                      {serviceName(lang, svc.serviceId)}
                    </p>
                    <p className="mt-0.5 text-meta text-text-muted">
                      {t(CADENCE_KEY[svc.cadence])}
                    </p>
                  </div>
                  <StatusPill status={svc.status} t={t} />
                </div>
                {svc.serviceId === 'darpan' && <Link to="/darpan" className="mt-3 inline-block font-medium text-brand underline">
                  {pick(lang, 'Darpan reports', 'दर्पण रिपोर्ट')}
                </Link>}
                <div className="mt-3 grid grid-cols-2 gap-2 text-meta text-text-muted">
                  <div className="flex items-center gap-1.5">
                    <Clock width={12} strokeWidth={1.75} />
                    <span>{t('services.last', { date: formatDate(lang, svc.lastRunAt) })}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock width={12} strokeWidth={1.75} />
                    <span>{t('services.next', { date: formatDate(lang, svc.nextRunAt) })}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </SubPage>
  );
}
