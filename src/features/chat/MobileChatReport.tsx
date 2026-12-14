import { ChevronRight } from 'lucide-react';

import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { kindArt, kindStyle } from '@/features/reports/kindStyle';
import { viewOfData } from '@/features/reports/registry';
import { dayWords } from '@/features/reports/reportView';
import { sayWords, type KindTile } from '@/features/reports/types';
import { useLang } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth';
import { reportDataForViewer, reportDataOf } from '@dk/shared';
import type { ReportKind, TodayReport } from '@dk/shared/types';
import { ArtIcon } from '@/components/ArtIcon';

const subjects: Record<ReturnType<typeof kindStyle>['group'], SceneSubject> = {
  sales_stock: 'fuel-nozzle', tanker: 'tanker', money: 'ledger', water_supply: 'water-check', papers: 'paperwork', mdg: 'service-office',
};

export function MobileChatReport({ kind, report, onOpen }: { kind: ReportKind; report: TodayReport | null | undefined; onOpen: () => void }) {
  const lang = useLang();
  const owner = useAuthStore((state) => state.user?.role) === 'dealer-owner';
  const style = kindStyle(kind);
  const raw = reportDataOf(report?.data, kind);
  const data = raw ? reportDataForViewer(raw, owner ? 'owner' : 'manager') : undefined;
  const day = dayWords(report?.day, lang);
  let tile: KindTile | null = null;
  if (data) {
    try { tile = viewOfData(data).tile(data, lang); }
    catch { /* Keep the original report openable even if its stored summary cannot be read. */ }
  }
  return (
    <div className="mobile-thread__report">
      <span className="mobile-thread__report-head"><ArtIcon name={kindArt(kind) ?? 'reports'} size={26} /><span><strong>{sayWords(style.names, lang)}</strong>{day ? <small>{day}</small> : null}</span></span>
      {tile ? <div className="mobile-thread__report-body">{kindArt(kind) ? <ArtIcon name={kindArt(kind)!} size={64} /> : <SceneArt subject={subjects[style.group]} />}<ul>
        {tile.rows?.length ? tile.rows.map((row, index) => <li key={index}><span>{row.label}</span><bdi>{row.value}</bdi></li>) : <li><bdi>{tile.value}</bdi></li>}
      </ul></div> : null}
      <button type="button" data-testid="report-button" data-kind={kind} data-no-swipe onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onOpen(); }}>
        {sayWords(style.button, lang)} <ChevronRight size={17} className="mobile-chat-next" aria-hidden />
      </button>
    </div>
  );
}
