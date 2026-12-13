import { useMobileExperience } from '@/lib/useMobileExperience';
import { SettingsHero } from './MobileSettings';
import { Navigate } from 'react-router-dom';

import { SubPage } from '@/components/SubPage';
import { useT } from '@/lib/i18n';
import { useAuthStore } from '@/store/auth';

import { TeamSection } from './TeamSection';

/**
 * Settings → Your team: the people who can sign in to this pump, and the owner's
 * way to add or pause the manager. Owner only — the row that leads here is the
 * owner's, and so is the server's refusal for anyone else, so a link typed in by
 * hand goes back to Settings rather than to a page that can only say "no".
 */
export function SettingsTeamPage() {
  const t = useT();
  const mobile = useMobileExperience();
  const role = useAuthStore((s) => s.user?.role);
  if (role !== 'dealer-owner') return <Navigate to="/settings" replace />;
  if (mobile) return <div className="mobile-settings"><SettingsHero title={t('settings.team')} subtitle={t('settings.teamDesc')} art="forecourt-team" /><div className="mobile-settings__content"><TeamSection mobile /></div></div>;
  return (
    <SubPage title={t('settings.team')} className="gap-3">
      <TeamSection />
    </SubPage>
  );
}
