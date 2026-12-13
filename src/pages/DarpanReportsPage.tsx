import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { PhotoThumb } from '@/components/PhotoViewer';
import { SubPage } from '@/components/SubPage';
import { Card, CardContent } from '@/components/ui';
import { api } from '@/lib/api';
import { pick, useLang } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { RowsSkeleton } from '@/components/skeleton/screens';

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

export function DarpanReportView({ report }: { report: DarpanReport }) {
  const lang = useLang();
  const text = (en: string, hi: string) => pick(lang, en, hi);
  const status = {
    submitted: text('Submitted', 'जमा हुआ'),
    pending: text('Pending', 'बाकी'),
    failed: text('Pending — needs attention', 'बाकी — ध्यान देना है'),
    carried: text('Carried forward', 'आगे के लिए रखा गया'),
  };
  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-subheading text-text">{report.day}</h2>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-meta text-emerald-800">
            {report.submitted} {text('confirmed', 'पुष्टि हुई')}
          </span>
        </div>
        <p className="text-body text-text-muted">
          {text('Daily target', 'दैनिक लक्ष्य')}: {report.target} · {text('Pending', 'बाकी')}:{' '}
          {report.pending} · {text('Carried forward', 'आगे रखा')}: {report.carried}
        </p>
        {report.submitted === 0 && (
          <p className="rounded-lg bg-amber-50 p-3 text-body text-amber-900">
            {text(
              'No confirmed submissions for this day yet.',
              'इस दिन के लिए अभी किसी जमा होने की पुष्टि नहीं हुई है।',
            )}
          </p>
        )}
        <ul className="divide-y divide-border" aria-label={text('People', 'लोग')}>
          {report.entries.map((entry, i) => (
            <li key={`${entry.mobile}-${i}`} className="flex justify-between gap-3 py-3">
              <div>
                <p className="font-medium text-text">{entry.name}</p>
                <p className="text-meta text-text-muted">{entry.mobile}</p>
              </div>
              <span className="text-meta text-text-muted">{status[entry.status]}</span>
            </li>
          ))}
        </ul>
        <section aria-label={text('Confirmation screenshots', 'पुष्टि के स्क्रीनशॉट')}>
          <h3 className="mb-2 text-subheading">
            {text('Confirmation screenshots', 'पुष्टि के स्क्रीनशॉट')}
          </h3>
          {report.screenshots.length ? (
            <div className="flex flex-wrap gap-3">
              {report.screenshots.map((shot, i) => (
                <PhotoThumb
                  key={shot.filename + i}
                  url={shot.url}
                  label={`${text('Confirmation', 'पुष्टि')} ${i + 1}`}
                />
              ))}
            </div>
          ) : (
            <p className="text-meta text-text-muted">
              {text(
                'No confirmation screenshots saved yet.',
                'अभी कोई पुष्टि का स्क्रीनशॉट सहेजा नहीं गया है।',
              )}
            </p>
          )}
        </section>
        <p className="text-meta text-text-muted">
          {report.sentAt
            ? text(
                'Nightly summary sent to your chat.',
                'रात की रिपोर्ट आपके चैट में भेज दी गई है।',
              )
            : text(
                'Summary scheduled for 10 pm IST the following day.',
                'रिपोर्ट अगले दिन रात दस बजे भेजी जाएगी।',
              )}
        </p>
      </CardContent>
    </Card>
  );
}

export function DarpanReportsPage() {
  const lang = useLang();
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
    <SubPage title={pick(lang, 'Darpan reports', 'दर्पण रिपोर्ट')} className="gap-4">
      <label className="flex items-center justify-between gap-3 text-body">
        {pick(lang, 'Day', 'दिन')}
        <input
          type="date"
          value={day ?? ''}
          onChange={(e) => setParams(e.target.value ? { day: e.target.value } : {})}
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
      </label>
      {reports.isLoading ? (
        <LoadingPart><RowsSkeleton count={3} artShape="none" /></LoadingPart>
      ) : reports.isError ? (
        <div role="alert" className="space-y-3">
          <p>{pick(lang, 'Could not load Darpan reports.', 'दर्पण रिपोर्ट नहीं खुली।')}</p>
          <button type="button" onClick={() => void reports.refetch()}>
            {pick(lang, 'Try again', 'फिर कोशिश करें')}
          </button>
        </div>
      ) : reports.data?.length ? (
        reports.data.map((report) => <DarpanReportView key={report.day} report={report} />)
      ) : (
        <p className="text-body text-text-muted">
          {pick(
            lang,
            'No Darpan entries for this period.',
            'इस समय के लिए कोई दर्पण एंट्री नहीं है।',
          )}
        </p>
      )}
    </SubPage>
  );
}
