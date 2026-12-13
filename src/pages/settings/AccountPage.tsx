import { ChevronRight } from 'lucide-react';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { SettingsHero, SettingsSection } from './MobileSettings';
import { SubPage } from '@/components/SubPage';
import { useT } from '@/lib/i18n';

import { ChangePasswordCard } from './ChangePasswordCard';
import { DeleteAccountCard } from './DeleteAccountCard';

/** Settings → Account: changing the password, and deleting the account. */
export function SettingsAccountPage() {
  const t = useT();
  const mobile = useMobileExperience();
  if (mobile) return (
    <div className="mobile-settings">
      <SettingsHero title={t('settings.account')} subtitle={t('settings.accountDesc')} art="account-lock" />
      <div className="mobile-settings__content"><SettingsSection>
        <details><summary>{t('profile.changePassword')} <ChevronRight size={18} aria-hidden /></summary><ChangePasswordCard /></details>
        <DeleteAccountCard />
      </SettingsSection></div>
    </div>
  );
  return (
    <SubPage title={t('settings.account')} className="gap-3">
      <ChangePasswordCard />
      <DeleteAccountCard />
    </SubPage>
  );
}
