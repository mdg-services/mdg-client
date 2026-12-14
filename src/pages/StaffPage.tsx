import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ImageIcon,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Trophy,
  UserPlus,
} from 'lucide-react';
import * as React from 'react';



import { ArtIcon } from '@/components/ArtIcon';
import { SceneArt } from '@/components/mobile/SceneArt';
import { OilCompanyMark } from '@/components/mobile/OilCompanyMark';
import { companyLabel } from '@/features/setup/cardView';
import { useOutletSetup } from '@/features/setup/useOutletSetup';
import { FeatureIntro, MobileFeaturePage } from '@/components/mobile/MobileFeature';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { PhotoViewer } from '@/components/PhotoViewer';
import { SubPage } from '@/components/SubPage';
import { Avatar, Button, EmptyState, useToast } from '@/components/ui';
import { useOpenMyChat } from '@/features/chat/useOpenMyChat';
import { AddEmployeeForm } from '@/features/staff/AddEmployeeForm';
import { EditWorkerDialog } from '@/features/staff/EditWorkerDialog';
import { GivePointsFlow } from '@/features/staff/GivePointsFlow';
import { PendingSubmissionPanel } from '@/features/staff/PendingSubmissionPanel';
import { useDealerWorkItems } from '@/hooks/api/useDealerWorkItems';
import {
  useEmployees,
  useUpdateEmployee,
  type PointsWindow,
} from '@/hooks/api/useEmployees';
import { useStaffBatches, useStaffDraft } from '@/hooks/api/useStaffDraft';
import { useStaffDraftSync } from '@/hooks/api/useStaffDraftSync';
import { cn } from '@/lib/cn';
import { useLang, useT } from '@/lib/i18n';
import { fmtPoints } from '@/lib/staff';
import { useAuthStore } from '@/store/auth';
import { useStaffDraftStore } from '@/store/staffDraft';
import { STAFF_DAILY_POINT_TARGET } from '@dk/shared/types';
import type { EmployeeWithPoints } from '@dk/shared/types';
import '@/features/staff/mobileStaff.css';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { Bone } from '@/components/skeleton/Bone';
import { RowsSkeleton } from '@/components/skeleton/screens';

function WindowToggle({
  value,
  onChange,
  mobile = false,
}: {
  value: PointsWindow;
  mobile?: boolean;
  onChange: (w: PointsWindow) => void;
}) {
  const t = useT();
  const options: { value: PointsWindow; label: string }[] = [
    { value: 'today', label: t('staff.windowToday') },
    { value: 'month', label: t('staff.windowMonth') },
  ];
  return (
    <div
      role="radiogroup"
      aria-label={t('staff.title')}
      className={mobile ? "mobile-staff__window" : "inline-flex items-center rounded-full bg-surface-2 p-0.5"}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'flex min-h-[44px] items-center justify-center rounded-full px-4 text-meta font-medium transition-colors',
              active
                ? 'bg-brand text-text-inverse shadow-sm'
                : 'text-text-muted hover:text-text',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function LeaderboardRow({
  employee,
  window,
  onEdit,
  mobile = false,
}: {
  employee: EmployeeWithPoints;
  window: PointsWindow;
  onEdit: (e: EmployeeWithPoints) => void;
  mobile?: boolean;
}) {
  const t = useT();
  const reached = employee.pointsInWindow >= STAFF_DAILY_POINT_TARGET;
  // On leave today (today view) explains a 0 — they were off, they didn't slack.
  const onLeaveToday = window === 'today' && employee.onLeaveToday;
  // Only stand in "छुट्टी" for the number when there's nothing earned to show —
  // leave must never look like it wiped out points they actually earned.
  const showLeaveInsteadOfPoints = onLeaveToday && employee.pointsInWindow <= 0;
  // In the month view, show how many days off contributed to a lower total.
  const leaveDays = window === 'month' ? employee.leaveDaysInWindow : 0;
  return (
    <li
      className={cn(
        mobile ? 'mobile-staff__person' : 'flex items-center gap-3 rounded-2xl border border-border bg-surface px-3 py-3',
        onLeaveToday && 'bg-surface-2/50',
      )}
    >
      {mobile ? <ArtIcon name="warrior-face" size={52} className="mobile-staff__avatar" /> : <Avatar name={employee.name} size={44} />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-subheading text-text">
          {employee.name}
        </p>
        {employee.designation ? (
          <p className="truncate text-meta text-text-muted">
            {employee.designation}
          </p>
        ) : null}
        {onLeaveToday ? (
          <span className="mt-1 inline-flex items-center rounded-full bg-warning-soft px-2 py-0.5 text-meta font-medium text-warning">
            {t('staff.onLeave')}
          </span>
        ) : reached ? (
          <span className="mt-1 inline-flex items-center rounded-full bg-success-soft px-2 py-0.5 text-meta font-medium text-success">
            {t('staff.reached')}
          </span>
        ) : leaveDays > 0 ? (
          <span className="mt-1 inline-flex items-center rounded-full bg-warning-soft px-2 py-0.5 text-meta font-medium text-warning">
            {t('staff.leaveDays', { n: leaveDays })}
          </span>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end leading-none">
        {showLeaveInsteadOfPoints ? (
          <span className="text-meta font-semibold text-warning">
            {t('staff.onLeaveShort')}
          </span>
        ) : (
          <>
            <span className="text-title font-bold tabular-nums text-text">
              {fmtPoints(employee.pointsInWindow)}
            </span>
            <span className="mt-0.5 text-meta text-text-subtle">
              {t('staff.points')}
            </span>
          </>
        )}
      </div>
      <button
        type="button"
        aria-label={t('staff.editWorker')}
        onClick={() => onEdit(employee)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-subtle active:bg-surface-2"
      >
        {mobile ? <ChevronRight size={18} className="rtl:rotate-180" aria-hidden /> : <Pencil width={16} strokeWidth={1.75} />}
      </button>
    </li>
  );
}

function RemovedRoster({
  employees,
  onReactivate,
  pendingId,
}: {
  employees: EmployeeWithPoints[];
  onReactivate: (e: EmployeeWithPoints) => void;
  pendingId: string | null;
}) {
  const t = useT();
  const [open, setOpen] = React.useState(false);
  if (employees.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 self-start px-1 text-meta font-semibold text-text-muted active:opacity-70"
      >
        {open ? (
          <ChevronUp width={14} strokeWidth={2} />
        ) : (
          <ChevronDown width={14} strokeWidth={2} />
        )}
        {open ? t('staff.hideRemoved') : t('staff.showRemoved', { n: employees.length })}
      </button>
      {open ? (
        <ul className="flex flex-col gap-1.5">
          {employees.map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-surface-2/60 px-3 py-2.5"
            >
              <Avatar name={e.name} size={36} />
              <span className="min-w-0 flex-1 truncate text-meta font-medium text-text-muted">
                {e.name}
              </span>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<RotateCcw width={14} strokeWidth={1.75} />}
                loading={pendingId === e.id}
                onClick={() => onReactivate(e)}
              >
                {t('staff.reactivate')}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PastSubmissions({ dealerId }: { dealerId: string | undefined }) {
  const t = useT();
  const [open, setOpen] = React.useState(false);
  // View the hardcopy in an in-app lightbox (matching chat) rather than a
  // target=_blank that would bounce the user out to the OS browser.
  const [lightbox, setLightbox] = React.useState<string | null>(null);
  const batchesQuery = useStaffBatches(dealerId, open);
  const batches = batchesQuery.data ?? [];

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 self-start px-1 text-meta font-semibold text-text-muted active:opacity-70"
      >
        {open ? (
          <ChevronUp width={14} strokeWidth={2} />
        ) : (
          <ChevronDown width={14} strokeWidth={2} />
        )}
        {t('staff.pastSubmissions')}
      </button>
      {open ? (
        batchesQuery.isLoading ? (
          <LoadingPart className="py-2"><RowsSkeleton count={2} artShape="none" chevron={false} /></LoadingPart>
        ) : batchesQuery.isError ? (
          // NOT "no past submissions". A dealer who has submitted every day for
          // a month, told there is no record of any of it, has been given a
          // reason to stop trusting the screen.
          <div className="flex flex-col items-start gap-2 px-1 py-2">
            <p className="text-meta text-text-subtle">{t('common.loadFailed')}</p>
            <button
              type="button"
              onClick={() => void batchesQuery.refetch()}
              className="rounded-full border border-border px-3 py-1 text-meta text-text-muted active:bg-surface-2"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : batches.length === 0 ? (
          <p className="px-1 py-2 text-meta text-text-subtle">
            {t('staff.pastEmpty')}
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {batches.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-meta font-medium text-text">{b.workDate}</p>
                  <p className="text-meta text-text-muted">
                    {t('staff.batchSummary', {
                      points: fmtPoints(b.totalPoints),
                      workers: b.employeeCount,
                    })}
                  </p>
                </div>
                {b.hardCopyImageUrl ? (
                  <button
                    type="button"
                    onClick={() => setLightbox(b.hardCopyImageUrl!)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-meta font-semibold text-text active:opacity-70"
                  >
                    <ImageIcon width={14} strokeWidth={1.75} />
                    {t('staff.viewHardcopy')}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )
      ) : null}

      {lightbox ? (
        // Zoomable, because a hardcopy is a photographed sheet of handwriting:
        // fit to a phone screen it is legible only to whoever wrote it.
        <PhotoViewer
          src={lightbox}
          alt={t('staff.viewHardcopy')}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </div>
  );
}

export function StaffPage() {
  const t = useT();
  const mobile = useMobileExperience();
  const lang = useLang();
  const company = useOutletSetup({ enabled: mobile }).data?.company;
  const openMyChat = useOpenMyChat();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const dealerId = user?.dealerId ?? undefined;

  const [window, setWindow] = React.useState<PointsWindow>('today');
  const [addOpen, setAddOpen] = React.useState(false);
  const [giveOpen, setGiveOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<EmployeeWithPoints | null>(null);

  // Roster INCLUDES removed (INACTIVE) workers so the "show removed" toggle can
  // list and reactivate them; the leaderboard shows only the active ones.
  const employeesQuery = useEmployees(dealerId, window, true);
  const employees = employeesQuery.data ?? [];
  const activeEmployees = React.useMemo(
    () => employees.filter((e) => e.status === 'ACTIVE'),
    [employees],
  );
  const removedEmployees = React.useMemo(
    () => employees.filter((e) => e.status === 'INACTIVE'),
    [employees],
  );
  const sorted = React.useMemo(
    () =>
      [...activeEmployees].sort((a, b) => b.pointsInWindow - a.pointsInWindow),
    [activeEmployees],
  );

  const workItemsQuery = useDealerWorkItems(dealerId);
  const workItems = workItemsQuery.data ?? [];

  const draftQuery = useStaffDraft(dealerId);
  const draftSync = useStaffDraftSync(dealerId, draftQuery.data);
  const draftEntries = useStaffDraftStore((s) =>
    dealerId ? s.byDealer[dealerId]?.entries : undefined,
  );
  const hasDraft = (draftEntries?.length ?? 0) > 0;

  const update = useUpdateEmployee(dealerId);
  const [reactivatingId, setReactivatingId] = React.useState<string | null>(null);

  const onReactivate = (e: EmployeeWithPoints) => {
    setReactivatingId(e.id);
    update.mutate(
      { id: e.id, input: { status: 'ACTIVE' } },
      {
        onSuccess: () => toast.success(t('staff.reactivated')),
        onSettled: () => setReactivatingId(null),
      },
    );
  };

  const hasActiveWorkers = activeEmployees.length > 0;
  const showEmpty = !hasActiveWorkers && !addOpen && !hasDraft;

  const body = (
    <>
      {mobile && hasActiveWorkers ? (
        // The team's points for the chosen window: the page's one big figure (owner's design, 15 Dec 2026).
        <section className="mobile-staff__team" aria-live="polite">
          <ArtIcon name="warriors-trophy" size={92} />
          <div>
            <p>{t(window === 'today' ? 'staff.mobile.teamToday' : 'staff.mobile.teamMonth')}</p>
            <strong>{fmtPoints(activeEmployees.reduce((sum, e) => sum + e.pointsInWindow, 0))} <small>{t('staff.points')}</small></strong>
          </div>
        </section>
      ) : null}
      <div className="flex items-center justify-end gap-2">
        <WindowToggle value={window} onChange={setWindow} mobile={mobile} />
      </div>

      {employeesQuery.isLoading ? (
        <LoadingPart className="flex flex-col gap-3">
          <div className="flex gap-2"><Bone w="50%" h={46} r={23} /><Bone w="50%" h={46} r={23} /></div>
          <RowsSkeleton count={3} art={44} artShape="circle" lines={['40%', '28%']} />
        </LoadingPart>
      ) : employeesQuery.isError ? (
        <div className="flex flex-1 flex-col gap-4">
          <EmptyState
            icon={<Trophy width={28} strokeWidth={1.5} />}
            title={t('staff.errorTitle')}
            description={t('common.helpDesc')}
            cta={
              <Button
                variant="secondary"
                leftIcon={<MessageCircle width={16} strokeWidth={1.75} />}
                onClick={openMyChat}
              >
                {t('staff.messageUs')}
              </Button>
            }
          />
        </div>
      ) : showEmpty ? (
        <EmptyState
          icon={<UserPlus width={28} strokeWidth={1.5} />}
          title={t('staff.emptyTitle')}
          description={t('staff.emptyDesc')}
          cta={
            <Button
              leftIcon={<UserPlus width={16} strokeWidth={1.75} />}
              onClick={() => setAddOpen(true)}
            >
              {t('staff.addWorker')}
            </Button>
          }
        />
      ) : (
        <>
          {/* Primary + secondary actions */}
          <div className={mobile ? "mobile-staff__actions" : "flex gap-2"}>
            <Button
              fullWidth
              size="lg"
              leftIcon={mobile ? <ArtIcon name="warriors-trophy" size={28} /> : <Plus width={18} strokeWidth={2} />}
              disabled={!hasActiveWorkers}
              onClick={() => setGiveOpen(true)}
            >
              {t('staff.givePoints')}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              leftIcon={mobile ? <ArtIcon name="warriors-add" size={28} /> : <UserPlus width={18} strokeWidth={1.75} />}
              onClick={() => setAddOpen((v) => !v)}
            >
              {t('staff.addWorker')}
            </Button>
          </div>

          {addOpen ? (
            <AddEmployeeForm
              dealerId={dealerId}
              onDone={() => setAddOpen(false)}
              onCancel={() => setAddOpen(false)}
            />
          ) : null}

          <PendingSubmissionPanel
            dealerId={dealerId}
            workItems={workItems}
            employees={employees}
            sync={draftSync}
          />

          {hasActiveWorkers ? (
            <section className={mobile ? "mobile-staff__leaderboard" : undefined}>
              {mobile ? <h2>{t('staff.mobile.roster', { n: sorted.length })}</h2> : null}
              <p className="px-1 text-meta text-text-subtle">{t('staff.targetLegend')}</p>
              <ul className={mobile ? "mobile-staff__list" : "flex flex-col gap-2"}>
              {sorted.map((e) => (
                <LeaderboardRow
                  key={e.id}
                  employee={e}
                  window={window}
                  onEdit={setEditing}
                  mobile={mobile}
                />
              ))}
              </ul>
            </section>
          ) : null}

          <RemovedRoster
            employees={removedEmployees}
            onReactivate={onReactivate}
            pendingId={reactivatingId}
          />

          <PastSubmissions dealerId={dealerId} />
        </>
      )}

      {giveOpen ? (
        <GivePointsFlow
          dealerId={dealerId}
          employees={sorted}
          onClose={() => setGiveOpen(false)}
        />
      ) : null}

      {editing ? (
        <EditWorkerDialog
          dealerId={dealerId}
          employee={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
  if (mobile) return (
    <MobileFeaturePage>
      <FeatureIntro title={t('staff.title')} description={t('staff.mobile.intro')} art="warriors-hero" />
      {company ? <div className="mobile-staff__company"><OilCompanyMark company={company} />{companyLabel(company, lang)}</div> : null}
      {body}
    </MobileFeaturePage>
  );
  return (
    <SubPage title={t('staff.title')} className="gap-4">
      {body}
    </SubPage>
  );
}
