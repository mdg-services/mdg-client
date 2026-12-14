import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import * as React from 'react';
import { useForm } from 'react-hook-form';



import { ArtIcon } from '@/components/ArtIcon';
import { Button, Input, useToast } from '@/components/ui';
import type { IconArt } from '@/lib/art';
import { useMobileExperience } from '@/lib/useMobileExperience';
import {
  useRemoveEmployeeLeave,
  useSetEmployeeLeave,
  useUpdateEmployee,
} from '@/hooks/api/useEmployees';
import { useT } from '@/lib/i18n';
import { istDate } from '@/lib/staff';
import { useBackToClose } from '@/lib/useBackToClose';
import { useScrollLock } from '@/lib/useScrollLock';
import './mobileStaff.css';
import { createEmployeeSchema } from '@dk/shared/schemas';
import type { EmployeeWithPoints } from '@dk/shared/types';

interface EditWorkerValues {
  name: string;
  phone?: string;
  designation?: string;
}

/**
 * Rename a worker (name + optional role/phone) or soft-remove them (status →
 * INACTIVE, which keeps their point history). Removal asks for a confirm first.
 */
export function EditWorkerDialog({
  dealerId,
  employee,
  onClose,
}: {
  dealerId: string | undefined;
  employee: EmployeeWithPoints;
  onClose: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const update = useUpdateEmployee(dealerId);
  const setLeave = useSetEmployeeLeave(dealerId);
  const removeLeave = useRemoveEmployeeLeave(dealerId);
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  // Owner's design (15 Dec 2026): on the phone a bottom sheet with a 3D face,
  // 3D pictures on the leave buttons and fields, navy Save, soft red Remove.
  const mobile = useMobileExperience();
  const field = (art: IconArt, input: React.ReactNode) =>
    mobile ? <div className="mobile-edit-worker__field"><ArtIcon name={art} size={30} />{input}</div> : input;
  // Lock the StaffPage behind the dialog so its backdrop doesn't scroll the page.
  useScrollLock();
  // The phone's Back button closes the sheet, not the screen behind it.
  useBackToClose(onClose);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditWorkerValues>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      name: employee.name,
      phone: employee.phone ?? '',
      designation: employee.designation ?? '',
    },
  });

  const onSave = handleSubmit((values) => {
    update.mutate(
      {
        id: employee.id,
        input: {
          name: values.name.trim(),
          phone: values.phone?.trim() || undefined,
          designation: values.designation?.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success(t('staff.workerUpdated'));
          onClose();
        },
      },
    );
  });

  const onRemove = () => {
    update.mutate(
      { id: employee.id, input: { status: 'INACTIVE' } },
      {
        onSuccess: () => {
          toast.success(t('staff.workerRemoved'));
          onClose();
        },
      },
    );
  };

  // Leave (छुट्टी). The primary action is today ("who's off today"); a smaller
  // option covers yesterday, since owners often realise a day late.
  const yesterdayIST = istDate(new Date(Date.now() - 864e5));
  const markLeave = (date?: string) => {
    setLeave.mutate(
      { id: employee.id, date },
      {
        onSuccess: () => {
          toast.success(
            t(date === yesterdayIST ? 'staff.leaveMarkedYesterday' : 'staff.leaveMarked', {
              name: employee.name,
            }),
          );
          onClose();
        },
      },
    );
  };

  const onClearLeave = () => {
    removeLeave.mutate(
      { id: employee.id, date: istDate() },
      {
        onSuccess: () => {
          toast.success(t('staff.leaveCleared', { name: employee.name }));
          onClose();
        },
      },
    );
  };

  const leaveBusy = setLeave.isPending || removeLeave.isPending;

  return (
    <div className={mobile ? 'mobile-edit-worker fixed inset-0 z-50 flex items-end justify-center' : 'fixed inset-0 z-50 flex items-center justify-center p-4'}>
      <button
        type="button"
        aria-label={t('common.cancel')}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div className={mobile ? 'mobile-edit-worker__sheet animate-in relative w-full safe-bottom' : 'animate-in relative w-full max-w-sm rounded-2xl border border-border bg-surface p-4 shadow-lg'}>
        {mobile ? <span className="mobile-edit-worker__handle" aria-hidden /> : null}
        <div className={mobile ? 'mobile-edit-worker__head' : 'mb-3 flex items-center justify-between'}>
          <h2 className={mobile ? undefined : 'text-meta font-semibold text-text'}>
            {t('staff.editWorker')}
          </h2>
          {mobile ? <ArtIcon name="warrior-face" size={84} className="mobile-edit-worker__face" /> : null}
          <button
            type="button"
            aria-label={t('common.cancel')}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-muted active:bg-surface-2"
          >
            <X width={18} strokeWidth={1.75} />
          </button>
        </div>

        {/* Leave (छुट्टी) first — a resistant owner glancing at a "0" row needs to
            find this immediately, not scroll past the Save button. */}
        <div className={mobile ? 'mobile-edit-worker__leave' : 'mb-3 rounded-xl border border-border bg-surface-2/40 p-3'}>
          {employee.onLeaveToday ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-warning-soft px-2 py-0.5 text-meta font-medium text-warning">
                  {t('staff.onLeave')}
                </span>
                <span className="truncate text-meta text-text-muted">
                  {t('staff.leaveTodayHint')}
                </span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={leaveBusy}
                onClick={onClearLeave}
              >
                {t('staff.clearLeave')}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-meta text-text-muted">{t('staff.markLeaveHint')}</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  loading={leaveBusy}
                  leftIcon={mobile ? <ArtIcon name="leave-cal" size={28} /> : undefined}
                  onClick={() => markLeave()}
                >
                  {t('staff.markLeave')}
                </Button>
                <Button
                  type="button"
                  variant={mobile ? 'secondary' : 'ghost'}
                  size="sm"
                  fullWidth={mobile}
                  loading={leaveBusy}
                  leftIcon={mobile ? <ArtIcon name="leave-cal" size={28} /> : undefined}
                  onClick={() => markLeave(yesterdayIST)}
                >
                  {t('staff.markLeaveYesterday')}
                </Button>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={onSave} className="flex flex-col gap-2" noValidate>
          <label className="px-1 text-subheading text-text-muted">
            {t('staff.workerName')}
          </label>
          {field('field-person', <Input
            autoFocus
            autoCapitalize="words"
            autoComplete="off"
            spellCheck={false}
            invalid={!!errors.name}
            placeholder={t('staff.form.namePlaceholder')}
            {...register('name')}
          />)}
          {errors.name ? (
            <p className="px-1 text-meta text-danger">
              {t('staff.form.nameRequired')}
            </p>
          ) : null}

          <label className="mt-1 px-1 text-subheading text-text-muted">
            {t('staff.workerDesignation')}
          </label>
          {field('role-vest', <Input
            placeholder={t('staff.form.designationPlaceholder')}
            autoCapitalize="words"
            spellCheck={false}
            {...register('designation')}
          />)}

          <label className="mt-1 px-1 text-subheading text-text-muted">
            {t('staff.workerPhone')}
          </label>
          {field('field-phone', <Input
            type="tel"
            inputMode="tel"
            placeholder={t('staff.form.phonePlaceholder')}
            {...register('phone')}
          />)}

          <Button
            type="submit"
            size={mobile ? 'lg' : 'md'}
            fullWidth
            className={mobile ? 'mobile-edit-worker__save mt-3' : 'mt-2'}
            leftIcon={mobile ? <ArtIcon name="save-tick" size={28} /> : undefined}
            loading={update.isPending && !confirmRemove}
          >
            {t('staff.saveChanges')}
          </Button>
        </form>

        <div className={mobile ? 'mt-2' : 'mt-3 border-t border-border pt-3'}>
          {confirmRemove ? (
            <div className="flex flex-col gap-2">
              <p className="text-meta text-text-muted">
                {t('staff.removeWorkerConfirm', { name: employee.name })}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="danger"
                  size="md"
                  fullWidth
                  loading={update.isPending}
                  onClick={onRemove}
                >
                  {t('staff.removeWorker')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => setConfirmRemove(false)}
                >
                  {t('common.cancel')}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="md"
              fullWidth
              className={mobile ? 'mobile-edit-worker__remove' : 'text-danger'}
              leftIcon={mobile ? <ArtIcon name="remove-bin" size={24} /> : undefined}
              onClick={() => setConfirmRemove(true)}
            >
              {t('staff.removeWorker')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
