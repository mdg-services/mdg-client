import { useMobileExperience } from '@/lib/useMobileExperience';
import {
  ArrowLeftRight,
  BatteryWarning,
  Bell,
  Compass,
  FileText,
  Fuel,
  Globe,
  GraduationCap,
  KeyRound,
  LockKeyhole,
  LogOut,
  ReceiptText,
  ShieldCheck,
  UserRound,
  Users,
  UsersRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router-dom';

import { AppBar } from '@/components/AppBar';
import { LANGUAGE_NAMES, LanguageSheet } from '@/components/LanguageSheet';
import { Button, EmptyState } from '@/components/ui';
import { UserAvatar } from '@/components/UserAvatar';
import { OutletSheet } from '@/features/outlets/OutletSheet';
import { hasOtherOutlets, useCurrentOutlet, useOutlets } from '@/features/outlets/useOutlets';
import { isPlannerUser } from '@/features/planner/isPlanner';
import { planSummary } from '@/features/planner/planView';
import { usePlannerView } from '@/features/planner/usePlanner';
import { BatteryGuideSheet, batteryGuideMaker } from '@/features/push/BatteryGuide';
import { requestPushPermission } from '@/hooks/usePushBridge';
import { cn } from '@/lib/cn';
import { isEmbedded } from '@/lib/embedMode';
import { useLang, useT } from '@/lib/i18n';
import { PRIVACY_URL, TERMS_URL, openWebPage } from '@/lib/legalLinks';
import { isNativeShell, openNativeAppSettings } from '@/lib/nativeBridge';
import { useDialog } from '@/lib/useDialog';
import { useGoBack } from '@/lib/useGoBack';
import { useAuthStore } from '@/store/auth';
import { usePushStore } from '@/store/push';
import { dealerCodeLabel } from '@dk/shared';

import { OutletOverview, SettingsDestination, SettingsHero, SettingsSection } from './settings/MobileSettings';
import { roleLabel } from './settings/RoleBadge';

/**
 * Settings — where everything that is not the chat lives, laid out the way
 * WhatsApp lays out its own: the member's profile first, then one row per thing,
 * each a grey icon, a title and one line saying what is behind it.
 *
 * It is reached from the ⋮ menu on the chat list and nowhere else; there is no
 * bottom bar to put it on. That makes every row here the ONLY door to its
 * screen, so a row that is hidden is a screen the dealer cannot reach — which is
 * why each condition below is the same one the screen behind it enforces (the
 * team is the owner's; warriors belong to an owner or a manager) and no row is
 * hidden for any other reason.
 *
 * THERE IS NO ROW FOR PAPERS, THE DENSITY REGISTER OR PUMP HEALTH. MDG asks for
 * each of those in the chat, on a message with a "Send photo" button, so there
 * is no screen left to point at — the same way the strip under the top bar went.
 *
 * `/profile` mounts this same page, a second route rather than a redirect: a
 * link that is already out there must land here with nothing lost on the way.
 */
export function SettingsPage() {
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  // Opened cold (a notification) there is nothing behind it: home is Today, and
  // the extension's panel, which has no Today, goes back to its chat.
  const goBack = useGoBack(isEmbedded() ? '/chat' : '/');
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [languageOpen, setLanguageOpen] = React.useState(false);
  const [confirmingLogout, setConfirmingLogout] = React.useState(false);
  const closeLanguage = React.useCallback(() => setLanguageOpen(false), []);
  const closeLogout = React.useCallback(() => setConfirmingLogout(false), []);
  // ── one person, several pumps ── the row and its sheet (nothing for a one-pump login)
  const outlets = useOutlets();
  const mobile = useMobileExperience();
  const currentOutlet = useCurrentOutlet(mobile);
  const [outletsOpen, setOutletsOpen] = React.useState(false);
  const [currentOutletOpen, setCurrentOutletOpen] = React.useState(false);
  const closeCurrentOutlet = React.useCallback(() => setCurrentOutletOpen(false), []);
  const closeOutlets = React.useCallback(() => setOutletsOpen(false), []);
  // ── notifications ── only the phone's own app has anything to switch
  const pushState = usePushStore((s) => s.pushState);
  const canAskAgain = usePushStore((s) => s.canAskAgain);
  const showNotifications = isNativeShell() && pushState !== 'unavailable';
  // Phones whose battery saver hides notifications get the steps here too (ADR 0040 §7).
  const showBatteryGuide = showNotifications && batteryGuideMaker() !== null;
  const [batteryOpen, setBatteryOpen] = React.useState(false);
  const closeBattery = React.useCallback(() => setBatteryOpen(false), []);
  // ── New Pump Guide (ADR 0058) ── a planner's row says where the plan stands
  const planView = usePlannerView();

  const bar = <AppBar title={t('settings.title')} onBack={goBack} />;

  if (!user) {
    return (
      <>
        {bar}
        <EmptyState
          title={t('profile.notSignedIn')}
          description={t('profile.notSignedInDesc')}
        />
      </>
    );
  }

  const isOwner = user.role === 'dealer-owner';
  // Someone planning a pump has no outlet: no portal logins, team, services or
  // warriors (the screens behind those rows would have nothing to show), and a New
  // Pump Guide row instead.
  const planner = isPlannerUser(user);
  const canManageStaff = !planner && (isOwner || user.role === 'dealer-staff');
  const planState = planView.data ? planSummary(planView.data).state : null;
  // The phone number when there is one, else the email — the line WhatsApp keeps
  // under a member's name.
  const contact = user.phone || user.email;

  // Granted, or refused for good, the only door left is the phone's Settings.
  // Never asked, or refused with the phone still willing, the phone itself can be
  // made to ask — and an `unknown` state (an older shell that never said) reads
  // the same, because asking again is harmless.
  const notificationsOn = pushState === 'on';
  const notificationsOff = pushState === 'off';
  const onNotifications = () => {
    if (notificationsOn || (notificationsOff && !canAskAgain)) openNativeAppSettings();
    else requestPushPermission();
  };

  const onLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const outletCode = currentOutlet.data?.code ? dealerCodeLabel(currentOutlet.data.code) : null;
  if (mobile) return (
    <div className="mobile-settings">
      <SettingsHero title={t('settings.title')} subtitle={t('settings.mobile.lead')} art="forecourt" onBack={goBack} />
      <div className="mobile-settings__content">
        <SettingsSection>
          <SettingsDestination art="profile-you" Icon={UserRound} title={t('settings.profileTitle')} subtitle={`${user.name} · ${roleLabel(user.role, t)}`} onOpen={() => navigate('/settings/profile')} />
          {outletCode ? <SettingsDestination art="pump-details" Icon={Fuel} tone="amber" title={t('settings.mobile.outlet')} subtitle={t('settings.mobile.outletCode', { code: outletCode })} onOpen={() => setCurrentOutletOpen(true)} /> : null}
          {planner ? <SettingsDestination art="new-pump-plan" Icon={Compass} tone="amber" title={t('planner.settingsRow')} subtitle={planState ? t(`planner.state.${planState}`) : undefined} onOpen={() => navigate('/settings/new-pump-guide')} /> : null}
          <SettingsDestination art="account-password" Icon={KeyRound} tone="green" title={t('settings.account')} subtitle={t('settings.accountDesc')} onOpen={() => navigate('/settings/account')} />
          <SettingsDestination art="language" Icon={Globe} tone="violet" title={t('profile.language')} subtitle={LANGUAGE_NAMES[lang]} onOpen={() => setLanguageOpen(true)} />
          {showNotifications ? <SettingsDestination art="notifications" Icon={Bell} tone="violet" title={t('settings.notifications')} subtitle={t(notificationsOn ? 'settings.notificationsOn' : notificationsOff ? 'settings.notificationsOff' : 'settings.notificationsAsk')} onOpen={onNotifications} /> : null}
          {showBatteryGuide ? <SettingsDestination art="battery-guide" Icon={BatteryWarning} title={t('settings.batteryGuide')} subtitle={t('settings.batteryGuideDesc')} onOpen={() => setBatteryOpen(true)} /> : null}
        </SettingsSection>
        <SettingsSection heading={t('settings.mobile.outletWork')}>
          {isOwner && !planner ? <>
            <SettingsDestination art="team-owners-managers" Icon={UsersRound} tone="amber" title={t('settings.team')} subtitle={t('settings.teamDesc')} onOpen={() => navigate('/settings/team')} />
            <SettingsDestination art="ids-passwords" Icon={LockKeyhole} title={t('logins.title')} subtitle={t('logins.rowDesc')} onOpen={() => navigate('/settings/logins')} />
          </> : null}
          {!planner ? <SettingsDestination art="all-services" Icon={Wrench} title={t('profile.yourServices')} subtitle={t('profile.servicesRowDesc')} onOpen={() => navigate('/services')} /> : null}
          {canManageStaff ? <SettingsDestination art="warriors" Icon={Users} tone="violet" title={t('profile.staffPoints')} subtitle={t('profile.staffPointsDesc')} onOpen={() => navigate('/staff')} /> : null}
          {isOwner ? <SettingsDestination art="payments-bills" Icon={ReceiptText} title={t('settings.payments')} subtitle={t('settings.paymentsDesc')} onOpen={() => navigate('/payments')} /> : null}
        </SettingsSection>
        <SettingsSection>
          <SettingsDestination art="help" Icon={GraduationCap} title={t('settings.help')} subtitle={t('settings.helpDesc')} onOpen={() => navigate('/settings/help')} />
          <SettingsDestination art="privacy-shield" Icon={ShieldCheck} tone="green" title={t('legal.privacyPolicy')} onOpen={() => openWebPage(PRIVACY_URL)} />
          <SettingsDestination art="sign-a-letter" Icon={FileText} title={t('legal.termsOfService')} onOpen={() => openWebPage(TERMS_URL)} />
          <SettingsDestination art="exit-door" Icon={LogOut} tone="danger" title={t('settings.logout')} onOpen={() => setConfirmingLogout(true)} />
        </SettingsSection>
      </div>
      {currentOutletOpen && outletCode ? <OutletOverview code={outletCode} onClose={closeCurrentOutlet} /> : null}
      {languageOpen ? <LanguageSheet onClose={closeLanguage} /> : null}
      {batteryOpen ? <BatteryGuideSheet onClose={closeBattery} /> : null}
      {confirmingLogout ? <LogoutConfirm onCancel={closeLogout} onConfirm={onLogout} /> : null}
    </div>
  );

  return (
    <>
      {bar}
      <div className="flex flex-1 flex-col bg-wa-bar pb-6">
        <button
          type="button"
          onClick={() => navigate('/settings/profile')}
          className="flex w-full items-center gap-4 border-b border-wa-divider px-4 py-4 text-start active:bg-wa-row-active"
        >
          <UserAvatar user={user} size={64} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-heading text-wa-bar-text">
              {user.name}
            </span>
            <span className="block truncate text-meta text-wa-meta">
              {roleLabel(user.role, t)}
            </span>
            {contact ? (
              <span className="block truncate text-meta text-wa-meta">
                <bdi dir="ltr">{contact}</bdi>
              </span>
            ) : null}
          </span>
        </button>

        <ul>
          {hasOtherOutlets(outlets.data) ? (
            <Row
              icon={ArrowLeftRight}
              title={t('outlets.switchRow')}
              subtitle={t('outlets.switchRowDesc', { code: dealerCodeLabel(outlets.data.current.code) })}
              onClick={() => setOutletsOpen(true)}
            />
          ) : null}
          {planner ? (
            <Row
              icon={Compass}
              title={t('planner.settingsRow')}
              subtitle={planState ? t(`planner.state.${planState}`) : undefined}
              onClick={() => navigate('/settings/new-pump-guide')}
            />
          ) : null}
          <Row
            icon={KeyRound}
            title={t('settings.account')}
            subtitle={t('settings.accountDesc')}
            onClick={() => navigate('/settings/account')}
          />
          {isOwner && !planner ? (
            <Row
              icon={LockKeyhole}
              title={t('logins.title')}
              subtitle={t('logins.rowDesc')}
              onClick={() => navigate('/settings/logins')}
            />
          ) : null}
          <Row
            icon={Globe}
            title={t('profile.language')}
            subtitle={LANGUAGE_NAMES[lang]}
            onClick={() => setLanguageOpen(true)}
          />
          {showNotifications ? (
            <Row
              icon={Bell}
              title={t('settings.notifications')}
              subtitle={
                notificationsOn
                  ? t('settings.notificationsOn')
                  : notificationsOff
                    ? t('settings.notificationsOff')
                    : t('settings.notificationsAsk')
              }
              onClick={onNotifications}
            />
          ) : null}
          {showBatteryGuide ? (
            <Row
              icon={BatteryWarning}
              title={t('settings.batteryGuide')}
              subtitle={t('settings.batteryGuideDesc')}
              onClick={() => setBatteryOpen(true)}
            />
          ) : null}
          {isOwner && !planner ? (
            <Row
              icon={UsersRound}
              title={t('settings.team')}
              subtitle={t('settings.teamDesc')}
              onClick={() => navigate('/settings/team')}
            />
          ) : null}
          {planner ? null : (
            <Row
              icon={Wrench}
              title={t('profile.yourServices')}
              subtitle={t('profile.servicesRowDesc')}
              onClick={() => navigate('/services')}
            />
          )}
          {canManageStaff ? (
            <Row
              icon={Users}
              title={t('profile.staffPoints')}
              subtitle={t('profile.staffPointsDesc')}
              onClick={() => navigate('/staff')}
            />
          ) : null}
          {/* ── billing ── What is due and the receipts: the read-only Payments page.
              The owner's, like the bill itself. Inside the app that page shows what
              is due and what was paid and nothing to pay with (ADR 0022 §1). */}
          {isOwner ? (
            <Row
              icon={ReceiptText}
              title={t('settings.payments')}
              subtitle={t('settings.paymentsDesc')}
              onClick={() => navigate('/payments')}
            />
          ) : null}
          {/* ── /billing ── */}
          {/* MDG's short videos, played inside the app. This used to open the
              separate video website; that site is retired and the list now comes
              from the server, so a new video needs no new app. */}
          <Row
            icon={GraduationCap}
            title={t('settings.help')}
            subtitle={t('settings.helpDesc')}
            onClick={() => navigate('/settings/help')}
          />
          <Row
            icon={ShieldCheck}
            title={t('legal.privacyPolicy')}
            onClick={() => openWebPage(PRIVACY_URL)}
          />
          <Row
            icon={FileText}
            title={t('legal.termsOfService')}
            onClick={() => openWebPage(TERMS_URL)}
          />
          <Row
            icon={LogOut}
            mirror
            title={t('settings.logout')}
            danger
            onClick={() => setConfirmingLogout(true)}
          />
        </ul>
      </div>

      {languageOpen ? <LanguageSheet onClose={closeLanguage} /> : null}
      {outletsOpen ? <OutletSheet onClose={closeOutlets} /> : null}
      {batteryOpen ? <BatteryGuideSheet onClose={closeBattery} /> : null}
      {confirmingLogout ? (
        <LogoutConfirm onCancel={closeLogout} onConfirm={onLogout} />
      ) : null}
    </>
  );
}

/** One line of Settings: a 24px icon, a title, and (usually) one grey line under it. */
function Row({
  icon: Icon,
  title,
  subtitle,
  onClick,
  danger,
  mirror,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  onClick: () => void;
  danger?: boolean;
  /** A direction-bearing icon (the log-out arrow): turned to face the reading direction. */
  mirror?: boolean;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[64px] w-full items-center gap-6 px-5 py-2.5 text-start active:bg-wa-row-active"
      >
        <span
          aria-hidden
          className={cn(
            'flex h-6 w-6 shrink-0 items-center justify-center',
            danger ? 'text-danger' : 'text-wa-bar-icon',
          )}
        >
          <Icon width={24} height={24} strokeWidth={1.75} className={mirror ? 'rtl:-scale-x-100' : undefined} />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              'block truncate text-body',
              danger ? 'text-danger' : 'text-wa-bar-text',
            )}
          >
            {title}
          </span>
          {subtitle ? (
            <span className="block truncate text-meta text-wa-meta">{subtitle}</span>
          ) : null}
        </span>
      </button>
    </li>
  );
}

/**
 * "Log out?" — asked, because signing out of a pump's phone is not something to
 * do with a stray tap: the dealer needs their email and password to come back.
 */
function LogoutConfirm({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useT();
  const panelRef = useDialog(onCancel);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <button
        type="button"
        aria-label={t('common.cancel')}
        tabIndex={-1}
        onClick={onCancel}
        className="absolute inset-0 bg-black/40"
      />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="logout-title"
        aria-describedby="logout-desc"
        tabIndex={-1}
        className="relative w-full max-w-sm rounded-2xl bg-wa-bar p-6 shadow-lg outline-none animate-in"
      >
        <p id="logout-title" className="text-heading text-wa-bar-text">
          {t('settings.logoutTitle')}
        </p>
        <p id="logout-desc" className="mt-2 text-meta text-wa-meta">
          {t('settings.logoutDesc')}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {t('settings.logout')}
          </Button>
        </div>
      </div>
    </div>
  );
}
