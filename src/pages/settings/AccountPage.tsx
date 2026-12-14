import { ChevronRight } from 'lucide-react';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { ArtIcon } from '@/components/ArtIcon';
import { SettingsHero } from './MobileSettings';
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
      <SettingsHero title={t('settings.account')} subtitle={t('settings.accountDesc')} art="account-key" />
      {/* Owner's design (15 Dec 2026): change password and delete as two separate picture cards. */}
      <div className="mobile-settings__content mobile-account">
        <details className="mobile-account__password"><summary><ArtIcon name="acct-key" size={64} /><span>{t('profile.changePassword')}</span><ChevronRight size={18} aria-hidden /></summary><ChangePasswordCard /></details>
        <div className="mobile-account__delete"><ArtIcon name="acct-bin" size={64} className="mobile-account__bin" /><DeleteAccountCard /></div>
      </div>
    </div>
  );
  return (
    <SubPage title={t('settings.account')} className="gap-3">
      <ChangePasswordCard />
      <DeleteAccountCard />
    </SubPage>
  );
}
