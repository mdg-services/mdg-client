import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button, Card, CardContent, Input, useToast } from '@/components/ui';
import { ArtIcon } from '@/components/ArtIcon';
import { UserAvatar } from '@/components/UserAvatar';
import { toMobile } from '@/features/register/enroll';
import { ApiError, api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useLang, useT } from '@/lib/i18n';
import { isTallScript } from '@/lib/tallScript';
import { useAuthStore } from '@/store/auth';
import type { User } from '@dk/shared/types';

import { RoleBadge, StatusDot, roleLabel } from './RoleBadge';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { RowsSkeleton } from '@/components/skeleton/screens';

type InviteValues = { name: string; mobile: string; email: string; password: string };
/** Who the invite is for: a manager (a pump may have several), or a partner who is another owner. */
type InviteRole = 'dealer-staff' | 'dealer-owner';


/**
 * For the nine tall scripts only: an email may break after its "@" first ("owner@" / "904s.test"), not at any
 * letter. Every other language gets the contact as plain text, as it always did.
 */
function contactText(contact: string | undefined, tall: boolean): React.ReactNode {
  const at = tall && contact ? contact.indexOf('@') : -1;
  if (!contact || at < 0) return contact;
  return (
    <>
      {contact.slice(0, at + 1)}
      <wbr />
      {contact.slice(at + 1)}
    </>
  );
}

export function TeamSection({ mobile = false }: { mobile?: boolean }) {
  const toast = useToast();
  const t = useT();
  const tall = isTallScript(useLang());
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const dealerId = user?.dealerId;
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteRole, setInviteRole] = React.useState<InviteRole>('dealer-staff');
  const partner = inviteRole === 'dealer-owner';
  const [forbidden, setForbidden] = React.useState(false);

  const teamQuery = useQuery<User[]>({
    queryKey: ['dealer-users', dealerId],
    enabled: !!dealerId,
    queryFn: async () => {
      try {
        return await api.get<User[]>(`/v1/dealers/${dealerId}/users`);
      } catch (err) {
        if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
          setForbidden(true);
          return [];
        }
        throw err;
      }
    },
  });

  const toggle = useMutation({
    mutationFn: (target: User) =>
      api.patch<User>(`/v1/dealer-users/${target.id}`, {
        status: target.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['dealer-users', dealerId] });
      toast.success(t('common.done'));
    },
    onError: () => {
      toast.error(t('profile.actionFailed'));
    },
  });

  const inviteSchema = React.useMemo(
    () =>
      z.object({
        name: z.string().min(1, t('common.required')).max(120),
        // The manager or partner signs in with this number (onboarding v2); an email is optional.
        mobile: z
          .string()
          // The sign-in screen's own rule (`toMobile`): an extra digit or a letter is a typo
          // to fix, never a different number to send.
          .refine((v) => toMobile(v) !== null, t('register.mobileInvalid')),
        email: z.union([z.literal(''), z.string().trim().email(t('auth.emailInvalid'))]),
        password: z.string().min(8, t('profile.min8')),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteValues>({ resolver: zodResolver(inviteSchema) });

  const invite = useMutation({
    mutationFn: (values: InviteValues) =>
      api.post<User>('/v1/dealer-users', {
        dealerId,
        // "+91 98765 43210" → "9876543210": the sign-in name the server matches on.
        phone: toMobile(values.mobile) ?? values.mobile,
        ...(values.email.trim() ? { email: values.email.trim() } : {}),
        name: values.name,
        role: inviteRole,
        password: values.password,
      }),
    onSuccess: () => {
      toast.success(t(partner ? 'profile.partnerAdded' : 'profile.teammateAdded'));
      reset();
      setInviteOpen(false);
      void qc.invalidateQueries({ queryKey: ['dealer-users', dealerId] });
    },
    onError: (err) => {
      // The refusals an owner can act on get their own words; anything else
      // stays the general line. (A pump may have several managers, so a second
      // manager is never refused.)
      const msg = err instanceof ApiError ? err.message : '';
      if (err instanceof ApiError && err.status === 409 && /already has a Dealer Kavach login/i.test(msg)) {
        toast.error(t('profile.numberHasLogin'));
      } else if (err instanceof ApiError && err.status === 409 && /owners/i.test(msg)) {
        toast.error(t('profile.tooManyOwners'));
      } else if (err instanceof ApiError && err.status === 409 && /email/i.test(msg)) {
        toast.error(t('profile.emailInUse'));
      } else {
        toast.error(t('profile.teammateAddFailed'));
      }
    },
  });

  if (forbidden) return null;

  return (
    <Card>
      <CardContent>
        <div className={mobile ? "mb-3 flex flex-col items-stretch gap-2" : "mb-3 flex items-center justify-between"}>
          {mobile ? null : <p className="text-subheading text-text">{t('profile.team')}</p>}
          <Button
            className={mobile ? 'mobile-team__invite' : undefined}
            size={mobile ? "lg" : "sm"}
            variant={mobile ? "primary" : "secondary"}
            leftIcon={mobile ? <ArtIcon name="team-invite" size={34} /> : <UserPlus width={14} strokeWidth={1.75} />}
            onClick={() => setInviteOpen((v) => !v)}
          >
            {t('profile.invite')}
          </Button>
        </div>

        {inviteOpen ? (
          <form
            onSubmit={handleSubmit((v) => invite.mutate(v))}
            className="mb-4 flex flex-col gap-2 rounded-xl border border-border bg-surface-2 p-3"
            noValidate
          >
            <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-lg bg-surface p-1">
              {(['dealer-staff', 'dealer-owner'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  role="radio"
                  aria-checked={inviteRole === role}
                  onClick={() => setInviteRole(role)}
                  className={
                    inviteRole === role
                      ? 'rounded-md bg-brand px-2 py-1.5 text-meta font-semibold text-white'
                      : 'rounded-md px-2 py-1.5 text-meta font-medium text-text-muted active:bg-surface-2'
                  }
                >
                  {t(role === 'dealer-owner' ? 'profile.invitePartner' : 'profile.inviteManager')}
                </button>
              ))}
            </div>
            <Input
              placeholder={t('profile.fullName')}
              autoCapitalize="words"
              autoComplete="off"
              spellCheck={false}
              invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name ? (
              <p className="text-meta text-danger">{errors.name.message}</p>
            ) : null}
            <Input
              type="tel"
              placeholder={t(partner ? 'profile.partnerMobile' : 'profile.managerMobile')}
              inputMode="numeric"
              autoComplete="off"
              invalid={!!errors.mobile}
              {...register('mobile')}
            />
            {errors.mobile ? (
              <p className="text-meta text-danger">{errors.mobile.message}</p>
            ) : null}
            <Input
              type="email"
              placeholder={t('profile.emailOptional')}
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              invalid={!!errors.email}
              {...register('email')}
            />
            {errors.email ? (
              <p className="text-meta text-danger">{errors.email.message}</p>
            ) : null}
            <Input
              type="password"
              placeholder={t('profile.tempPassword')}
              // Teammate's temp password — signal a NEW credential so the OS
              // manager doesn't autofill the owner's own login here.
              autoComplete="new-password"
              invalid={!!errors.password}
              {...register('password')}
            />
            {errors.password ? (
              <p className="text-meta text-danger">{errors.password.message}</p>
            ) : (
              <p className="text-meta text-text-subtle">
                {t(partner ? 'profile.partnerNote' : 'profile.tempPasswordNote')}
              </p>
            )}
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                loading={invite.isPending}
                fullWidth
              >
                {t('profile.sendInvite')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setInviteOpen(false)}
              >
                {t('common.cancel')}
              </Button>
            </div>
          </form>
        ) : null}

        {teamQuery.isLoading ? (
          <LoadingPart className="py-2"><RowsSkeleton count={2} art={40} artShape="circle" chevron={false} /></LoadingPart>
        ) : teamQuery.isError ? (
          // NOT "No teammates yet". That is a confident statement about the
          // dealer's own staff, and a wrong one when the request simply failed —
          // the obvious next move is to invite the manager again, which then
          // fails on a duplicate email.
          <div className="flex flex-col items-center gap-2 py-4">
            <p className="text-center text-meta text-text-subtle">
              {t('common.loadFailed')}
            </p>
            <button
              type="button"
              onClick={() => void teamQuery.refetch()}
              className="rounded-full border border-border px-3 py-1 text-meta text-text-muted active:bg-surface-2"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : !teamQuery.data || teamQuery.data.length === 0 ? (
          <p className="py-4 text-center text-meta text-text-subtle">
            {t('profile.noTeammates')}
          </p>
        ) : (
          <ul className={mobile ? "mobile-team__list" : "flex flex-col divide-y divide-border"}>
            {teamQuery.data.map((member) => (
              <li
                key={member.id}
                className="flex items-center gap-3 py-2.5"
              >
                {/* Owner's design (14 Dec 2026): on the phone a person without a photo gets the 3D owner or manager. */}
                {mobile && !member.avatarKey ? (
                  <ArtIcon name={member.role === 'dealer-owner' ? 'team-owner' : 'team-manager'} size={64} className="mobile-team__avatar" />
                ) : (
                  <UserAvatar user={member} size={mobile ? 64 : 36} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {/* In the nine tall scripts only (index.css), whole names and emails, on a second line if need
                        be: a long role or "Suspend" word (Tamil) left "Ramesh Sh…" and "manager@90…". */}
                    <p className={cn('truncate text-meta font-medium text-text', tall && 'team-member-name')}>
                      {member.name}
                    </p>
                    {mobile ? null : <StatusDot status={member.status} />}
                  </div>
                  <p className={cn('truncate text-meta text-text-muted', tall && 'team-member-contact')}>
                    {contactText(member.email || member.phone, tall)}
                  </p>
                  {mobile ? (
                    <span className="mobile-team__chips">
                      <span className="mobile-team__chip" data-role={member.role}>
                        <ArtIcon name={member.role === 'dealer-owner' ? 'team-crown' : 'team-clipboard'} size={20} />
                        {roleLabel(member.role, t)}
                      </span>
                      <span className="mobile-team__chip" data-status={member.status === 'ACTIVE' ? 'active' : 'paused'}>
                        <ArtIcon name={member.status === 'ACTIVE' ? 'team-active' : 'team-paused'} size={18} />
                        {t(member.status === 'ACTIVE' ? 'profile.statusActive' : 'profile.statusPaused')}
                      </span>
                    </span>
                  ) : null}
                </div>
                {/* Hindi, Hinglish and English draw exactly this. For the nine tall scripts index.css caps the column at
                    45% of the row, so a long "Suspend" (Malayalam, Tamil) wraps onto a second line instead of
                    squeezing the name to one letter. */}
                <div className="team-role-col flex flex-col items-end gap-1">
                  {mobile ? null : <RoleBadge role={member.role} />}
                  {/* Only the MANAGER can be paused from here: a co-owner is
                      MDG's to change, and the server refuses it. */}
                  {member.id !== user?.id && member.role === 'dealer-staff' ? (
                    <button
                      type="button"
                      onClick={() => toggle.mutate(member)}
                      className="team-role-act text-meta font-medium text-text-muted underline-offset-2 hover:underline"
                    >
                      {member.status === 'ACTIVE'
                        ? t('profile.suspend')
                        : t('profile.activate')}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
