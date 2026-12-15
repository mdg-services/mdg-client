import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import { useForm } from 'react-hook-form';


import { ArtIcon } from '@/components/ArtIcon';
import { Button, Input } from '@/components/ui';
import { useAddEmployee } from '@/hooks/api/useEmployees';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { createEmployeeSchema } from '@dk/shared/schemas';

type AddEmployeeValues = {
  name: string;
  phone?: string;
  designation?: string;
};

/**
 * Inline-expand "add a worker" form (mirrors the Profile invite form): a single
 * required field (name) plus two optional ones — no piled-on fields (adoption
 * rule 10). On success the parent collapses it; the toast + invalidate live in
 * the mutation hook.
 */
export function AddEmployeeForm({
  dealerId,
  onDone,
  onCancel,
}: {
  dealerId: string | undefined;
  onDone: () => void;
  onCancel: () => void;
}) {
  // On the phone (15 Dec 2026): a soft card with a heading and a 3D picture per field,
  // and our navy Save in place of black.
  const mobile = useMobileExperience();
  const t = useT();
  const addEmployee = useAddEmployee(dealerId);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AddEmployeeValues>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: { name: '', phone: '', designation: '' },
  });

  const onSubmit = handleSubmit((values) => {
    const name = values.name.trim();
    if (!name) {
      setError('name', { message: t('staff.form.nameRequired') });
      return;
    }
    addEmployee.mutate(
      {
        name,
        phone: values.phone?.trim() || undefined,
        designation: values.designation?.trim() || undefined,
      },
      {
        onSuccess: () => {
          reset({ name: '', phone: '', designation: '' });
          onDone();
        },
      },
    );
  });

  return (
    <form
      onSubmit={onSubmit}
      className={cn('flex flex-col gap-2 rounded-2xl border border-border bg-surface-2 p-3', mobile && 'mobile-add-warrior')}
      noValidate
    >
      {mobile ? (
        <p className="mobile-add-warrior__head">
          <ArtIcon name="warriors-add" size={44} />
          {t('staff.addWorker')}
        </p>
      ) : null}
      {mobile ? <ArtIcon name="field-person" size={34} className="mobile-add-warrior__icon" /> : null}
      <Input
        placeholder={t('staff.form.namePlaceholder')}
        autoFocus
        autoCapitalize="words"
        autoComplete="off"
        spellCheck={false}
        invalid={!!errors.name}
        {...register('name')}
      />
      {errors.name ? (
        <p className="text-meta text-danger">
          {errors.name.message || t('staff.form.nameRequired')}
        </p>
      ) : null}

      {mobile ? <ArtIcon name="field-phone" size={34} className="mobile-add-warrior__icon" /> : null}
      <Input
        type="tel"
        inputMode="tel"
        placeholder={t('staff.form.phonePlaceholder')}
        {...register('phone')}
      />

      {mobile ? <ArtIcon name="role-vest" size={34} className="mobile-add-warrior__icon" /> : null}
      <Input
        placeholder={t('staff.form.designationPlaceholder')}
        autoCapitalize="words"
        spellCheck={false}
        {...register('designation')}
      />

      <div className="mt-1 flex gap-2">
        <Button type="submit" size="md" loading={addEmployee.isPending} fullWidth>
          {t('staff.form.save')}
        </Button>
        <Button type="button" size="md" variant="ghost" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}
