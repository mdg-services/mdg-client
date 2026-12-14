import { Camera, MessageCircle } from 'lucide-react';
import * as React from 'react';
import type { ReactNode } from 'react';

import { SubPageBar } from '@/components/SubPage';
import { EmptyState, useToast } from '@/components/ui';
import { UserAvatar } from '@/components/UserAvatar';
import { useOpenMyChat } from '@/features/chat/useOpenMyChat';
import { AvatarFileError, useRemoveMyAvatar, useSetMyAvatar } from '@/hooks/api/useMyAvatar';
import { useT } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/auth';

import { ArtIcon } from '@/components/ArtIcon';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { SettingsDestination, SettingsHero, SettingsSection } from './MobileSettings';
import { StatusDot, roleLabel } from './RoleBadge';

/**
 * Settings → the profile row: who this login is, in the big-avatar layout
 * WhatsApp gives its own profile screen.
 *
 * The fields are read-only, and the page says so rather than showing fields that
 * look editable: a dealer cannot change their own name, email or phone from the app
 * (the account is MDG's record of who runs the pump), so the way to ask is a message
 * to the MDG team. The one thing a person does change here is their own picture.
 */
export function SettingsProfilePage() {
  const t = useT();
  const openMyChat = useOpenMyChat();
  const mobile = useMobileExperience();
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return (
      <>
        <SubPageBar title={t('settings.profileTitle')} />
        <EmptyState
          title={t('profile.notSignedIn')}
          description={t('profile.notSignedInDesc')}
        />
      </>
    );
  }

  if (mobile) return (
    <div className="mobile-settings">
      <SettingsHero title={t('settings.profileTitle')} />
      <div className="mobile-settings__content">
        {/* Owner's design (14 Dec 2026): the name and role once, in the card; the list keeps what the card does not show. */}
        <div className="mobile-settings__profile-card"><PhotoEditor user={user} compact /><div><h2>{user.name}</h2><p className="mobile-profile__role"><ArtIcon name={user.role === 'dealer-owner' ? 'team-crown' : 'team-clipboard'} size={22} />{roleLabel(user.role, t)}</p></div><ArtIcon name="profile-pump" size={110} className="mobile-profile__pump" /></div>
        <SettingsSection heading={t('settings.mobile.personal')}>
          <dl className="mobile-settings__facts mobile-profile__facts">
            {([
              ['profile-phone', t('settings.fieldPhone'), user.phone || t('settings.notAdded')], ['profile-email', t('auth.email'), user.email || t('settings.notAdded')],
              ['profile-status', t('settings.fieldStatus'), user.status === 'ACTIVE' ? t('profile.statusActive') : t('profile.statusPaused')],
            ] as const).map(([art, label, value]) => (
              <div key={label}><ArtIcon name={art} size={44} /><div><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div></div>
            ))}
          </dl>
        </SettingsSection>
        <SettingsDestination art="profile-chat" Icon={MessageCircle} title={t('settings.messageUs')} subtitle={t('settings.profileHint')} onOpen={openMyChat} />
      </div>
    </div>
  );

  return (
    <>
      <SubPageBar title={t('settings.profileTitle')} />
      <div className="flex flex-1 flex-col bg-wa-bar pb-6">
        <PhotoEditor user={user} />

        <dl className="divide-y divide-wa-divider border-y border-wa-divider">
          <Field label={t('settings.fieldName')} value={user.name} />
          <Field label={t('settings.fieldRole')} value={roleLabel(user.role, t)} />
          {/* A dealer who registered with a mobile number only has no email: say so
              instead of leaving a blank. */}
          <Field label={t('auth.email')} value={user.email || t('settings.notAdded')} />
          <Field label={t('settings.fieldPhone')} value={user.phone || t('settings.notAdded')} />
          <Field
            label={t('settings.fieldStatus')}
            value={
              <span className="inline-flex items-center gap-2">
                <StatusDot status={user.status} />
                {user.status === 'ACTIVE' ? t('profile.statusActive') : t('profile.statusPaused')}
              </span>
            }
          />
        </dl>

        <p className="px-5 pt-5 text-meta text-wa-meta">{t('settings.profileHint')}</p>
        <button
          type="button"
          onClick={openMyChat}
          className="mx-5 mt-3 flex h-11 items-center gap-2 self-start rounded-full border border-wa-divider px-4 text-meta font-medium text-wa-accent-strong active:bg-wa-row-active"
        >
          <MessageCircle width={18} strokeWidth={1.75} />
          {t('settings.messageUs')}
        </button>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="px-5 py-3">
      <dt className="text-meta text-wa-meta">{label}</dt>
      <dd className="mt-0.5 break-words text-body text-wa-bar-text">{value}</dd>
    </div>
  );
}

/**
 * The big picture at the top, tap it to choose a photo. "Add photo" / "Change photo"
 * sits under it as words too, because a camera badge alone is easy to miss; "Remove
 * photo" shows only once there is one to remove.
 */
function PhotoEditor({ user, compact = false }: { user: { name: string; avatarKey?: string | null }; compact?: boolean }) {
  const t = useT();
  const toast = useToast();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const set = useSetMyAvatar();
  const remove = useRemoveMyAvatar();
  const busy = set.isPending || remove.isPending;
  const has = !!user.avatarKey;

  const onPick = (files: FileList | null) => {
    const file = files?.[0];
    // Clear the field so choosing the same photo again still fires `change`.
    if (inputRef.current) inputRef.current.value = '';
    if (!file) return;
    set.mutate(file, {
      onSuccess: () => toast.success(t('profile.photoSaved')),
      onError: (e) =>
        toast.error(t(e instanceof AvatarFileError ? 'profile.photoBadType' : 'profile.photoFailed')),
    });
  };

  return (
    <div className={compact ? "flex flex-col items-center" : "flex flex-col items-center px-4 pb-6 pt-8"}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="hidden"
        data-testid="profile-photo-input"
        onChange={(e) => onPick(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-label={t(has ? 'profile.photoChange' : 'profile.photoAdd')}
        className={cn('relative rounded-full active:opacity-80', busy && 'opacity-60')}
      >
        <UserAvatar user={user} size={compact ? 68 : 112} />
        <span
          aria-hidden
          className="absolute bottom-0 end-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-wa-bar bg-wa-accent text-white"
        >
          <Camera width={18} strokeWidth={1.75} />
        </span>
      </button>
      <div className={`flex items-center text-meta font-medium ${compact ? 'flex-col gap-1 pt-1' : 'mt-3 gap-4'}`}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="text-wa-accent-strong active:opacity-70"
        >
          {t(has ? 'profile.photoChange' : 'profile.photoAdd')}
        </button>
        {has ? (
          <button
            type="button"
            onClick={() =>
              remove.mutate(undefined, {
                onSuccess: () => toast.success(t('profile.photoRemoved')),
                onError: () => toast.error(t('profile.photoFailed')),
              })
            }
            disabled={busy}
            className="text-wa-meta active:opacity-70"
          >
            {t('profile.photoRemove')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
