/**
 * The Today screen with fixed data, for the layout check (scripts/layoutCheck.mjs) and for
 * before/after pictures. Not part of the app: built on its own by vite.layout.config.ts.
 *
 * ?lang=hl&case=owner   lang: any dealer language; case: a name in fixtures.ts
 * &view=water           the phone water-check report of that data instead of Today
 * &view=report&sheet=   the daily DSR message (both sheets) on the report screen; sheet=variation
 *                       opens its variation page, nothing its DSR page
 */
import '@/index.css';
import '@/styles/statusBar.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

import { ToastProvider } from '@/components/ui';

import { guideVideosKey } from '@/features/help/useGuideVideos';
import { MobileToday } from '@/features/today/MobileToday';
import { WaterReader } from '@/features/reports/WaterReader';
import { ReportOverlay } from '@/features/reports/ReportOverlay';
import { reportKey } from '@/features/reports/useReport';
import '@/features/reports/waterReader.css';
import { buildAlertsAndCovered, buildTiles } from '@/features/today/todayModel';
import { doneReports, earlierReports, workTasks } from '@/features/today/todayView';
import { kindStyle } from '@/features/reports/kindStyle';
import { sayWords } from '@/features/reports/types';
import { loadCatalog } from '@/lib/i18n';
import { useLangStore, type Lang } from '@/store/lang';
import type { ReportKind } from '@dk/shared/types';

import { CASES, dsrDetail, guides, kavachView, type CaseName } from './fixtures';

async function start() {
  const params = new URLSearchParams(window.location.search);
  const lang = (params.get('lang') ?? 'hl') as Lang;
  const name = (params.get('case') ?? 'owner') as CaseName;
  useLangStore.setState({ lang, explicit: true });
  await loadCatalog(lang);
  const feed = CASES[name]();
  const kindName = (kind: ReportKind) => sayWords(kindStyle(kind).names, lang);
  const { items: alerts, covered } = buildAlertsAndCovered(feed, lang, true, kindName);
  const shown = new Set([...alerts.filter((a) => a.fromWords).map((a) => a.report.messageId), ...covered]);
  const data = {
    day: feed.day,
    tasks: workTasks(feed, false),
    alerts,
    tiles: buildTiles(feed, lang, true),
    earlier: earlierReports(feed, true, shown),
    done: doneReports(feed),
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(guideVideosKey, guides());
  const noop = () => {};
  const water = feed.reports.find((r) => r.kind === 'water_ingress');
  const dsr = dsrDetail();
  client.setQueryData(reportKey(dsr.messageId), dsr);
  const sheet = params.get('sheet');
  const screen =
    params.get('view') === 'report' ? (
      <ReportOverlay
        conversationId={dsr.conversationId}
        messageId={dsr.messageId}
        {...(sheet ? { sheet: sheet as 'sales' | 'variation' } : {})}
        onClose={noop}
        onOpenNewer={noop}
        onSeeInChat={noop}
        onGoToday={noop}
      />
    ) : params.get('view') === 'water' && water ? (
      <WaterReader
        data={(water as unknown as { data: React.ComponentProps<typeof WaterReader>['data'] }).data}
        name={kindName('water_ingress')}
        titleId="water-title"
        when={['Sat, 12 Dec']}
        status={water.status}
      />
    ) : null;
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <ToastProvider>
      <MemoryRouter>
        {screen ?? <MobileToday
          greeting={{ title: 'Namaste, Aryan ji', line: 'Monday, 14 December' }}
          owner
          data={data}
          kavach={kavachView()}
          state="ready"
          setup={false}
          onRetryFeed={noop}
          work={{ photoFor: () => undefined, onPhoto: noop, onRetry: () => false, onOpen: noop }}
          notices={null}
          onOpenReport={noop}
          onOpenMessage={noop}
        />}
      </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
  document.documentElement.dataset.ready = 'true';
}

void start();
