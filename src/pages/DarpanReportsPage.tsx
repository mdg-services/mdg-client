import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { ArtIcon } from '@/components/ArtIcon';
import { SceneArt } from '@/components/mobile/SceneArt';
import { PhotoThumb } from '@/components/PhotoViewer';
import { SubPage } from '@/components/SubPage';
import { api } from '@/lib/api';
import type { IconArt } from '@/lib/art';
import { useT } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { RowsSkeleton } from '@/components/skeleton/screens';

import './darpanReports.css';

export interface DarpanReport {
  day: string;
  target: number;
  submitted: number;
  pending: number;
  carried: number;
  scheduledFor: string;
  sentAt: string | null;
  entries: Array<{
    name: string;
    mobile: string;
    status: 'pending' | 'submitted' | 'failed' | 'carried';
    submittedAt: string | null;
  }>;
  screenshots: Array<{ filename: string; url: string }>;
}

const STATUS_ART: Record<DarpanReport['entries'][number]['status'], IconArt> = {
  submitted: 'team-active',
  pending: 'darpan-pending',
  failed: 'darpan-pending',
  carried: 'darpan-carried',
};
const FACES: IconArt[] = ['darpan-a', 'darpan-b', 'darpan-c'];

/**
 * One day of Darpan, to the owner's design (14 Dec 2026): the day's answer once, big ("1 of 3 confirmed"), then
 * what is still open as two picture tiles, then each person with a face and a status chip. The confirmed count is
 * said in the big line only, never again in a tile.
 */
export function DarpanReportView({ report }: { report: DarpanReport }) {
  const t = useT();
  const tone = report.submitted >= report.target ? 'mint' : report.submitted > 0 ? 'amber' : 'rose';
  return (
    <section className="darpan-day" aria-label={report.day}>
      <div className="darpan-day__big" data-tone={tone}>
        <ArtIcon name={report.submitted > 0 ? 'darpan-ok' : 'darpan-pending'} size={72} />
        <div>
          <p className="darpan-day__date">{report.day}</p>
          <h2>{t('darpan.page.confirmed', { n: report.submitted, target: report.target })}</h2>
          {report.submitted === 0 ? <p>{t('darpan.page.none')}</p> : null}
        </div>
      </div>
      {report.pending || report.carried ? (
        <div className="darpan-day__tiles">
          {report.pending ? <div data-tone="amber"><ArtIcon name="darpan-pending" size={40} /><strong>{report.pending}</strong><span>{t('darpan.status.pending')}</span></div> : null}
          {report.carried ? <div data-tone="lilac"><ArtIcon name="darpan-carried" size={40} /><strong>{report.carried}</strong><span>{t('darpan.status.carried')}</span></div> : null}
        </div>
      ) : null}
      <ul className="darpan-day__people">
        {report.entries.map((entry, i) => (
          <li key={`${entry.mobile}-${i}`}>
            <ArtIcon name={FACES[i % FACES.length]!} size={52} />
            <span className="darpan-day__who"><strong>{entry.name}</strong><bdi dir="ltr">{entry.mobile}</bdi></span>
            <span className="darpan-day__chip" data-status={entry.status}>
              <ArtIcon name={STATUS_ART[entry.status]} size={18} />
              {t(`darpan.status.${entry.status}`)}
            </span>
          </li>
        ))}
      </ul>
      <div className="darpan-day__shots">
        <ArtIcon name="darpan-shots" size={60} />
        <div>
          <h3>{t('darpan.page.shots')}</h3>
          {report.screenshots.length ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {report.screenshots.map((shot, i) => (
                <PhotoThumb key={shot.filename + i} url={shot.url} label={`${t('darpan.page.shots')} ${i + 1}`} />
              ))}
            </div>
          ) : (
            <p>{t('darpan.page.noShots')}</p>
          )}
        </div>
      </div>
      <p className="darpan-day__foot">{t(report.sentAt ? 'darpan.page.sent' : 'darpan.page.scheduled')}</p>
    </section>
  );
}

export function DarpanReportsPage() {
  const t = useT();
  const dealerId = useAuthStore((s) => s.user?.dealerId);
  const [params, setParams] = useSearchParams();
  const day = params.get('day') || undefined;
  const reports = useQuery({
    queryKey: ['darpan-reports', dealerId, day],
    enabled: !!dealerId,
    queryFn: () => api.get<DarpanReport[]>('/v1/me/darpan/reports', { day }),
    refetchInterval: 60_000,
  });
  return (
    <SubPage title={t('darpan.page.title')} className="darpan-page gap-4">
      <SceneArt subject="darpan-hero" className="darpan-page__hero" priority />
      <label className="darpan-page__day">
        {t('darpan.page.day')}
        <input type="date" value={day ?? ''} onChange={(e) => setParams(e.target.value ? { day: e.target.value } : {})} />
      </label>
      {reports.isLoading ? (
        <LoadingPart><RowsSkeleton count={3} artShape="none" /></LoadingPart>
      ) : reports.isError ? (
        <div role="alert" className="space-y-3">
          <p>{t('darpan.page.loadFailed')}</p>
          <button type="button" onClick={() => void reports.refetch()}>{t('common.retry')}</button>
        </div>
      ) : reports.data?.length ? (
        reports.data.map((report) => <DarpanReportView key={report.day} report={report} />)
      ) : (
        <p className="text-body text-text-muted">{t('darpan.page.empty')}</p>
      )}
    </SubPage>
  );
}
