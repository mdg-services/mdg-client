import { useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useMobileExperience } from '@/lib/useMobileExperience';
// Built into the code, not fetched: this page shows exactly when nothing can be fetched.
import wifiOff from '@/assets/art/icons/wifi-off.webp?inline';

import { OfflineArt } from './OfflineArt';
import './mobileNetwork.css';

/**
 * Drawn instead of a screen when the phone has no internet AND nothing was saved to show (the first
 * open on this phone, or a saved copy more than a day old). With anything saved, the screen shows
 * that under NetworkStrip instead. "Try again" asks every screen on show once more; the app also
 * asks by itself the moment the network returns.
 */
export function OfflinePage() {
  const t = useT();
  const client = useQueryClient();
  // Owner's design (15 Dec 2026): a 3D wifi-off picture and a navy Try again.
  const mobile = useMobileExperience();
  return (
    <section data-testid="offline-page" className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      {mobile ? <img src={wifiOff} alt="" width={200} height={118} className="mobile-offline__art" /> : <OfflineArt className="w-56 max-w-full" />}
      <h1 className="mt-6 text-title text-text">{t('net.page.title')}</h1>
      <p className="mt-2 max-w-[22rem] text-body text-text-muted">{t('net.page.desc')}</p>
      <Button
        size="lg"
        className={mobile ? 'mobile-offline__retry mt-8 w-full max-w-[20rem]' : 'mt-8 w-full max-w-[20rem]'}
        leftIcon={<RefreshCw width={20} strokeWidth={2.2} aria-hidden />}
        onClick={() => void client.refetchQueries({ type: 'active' })}
      >
        {t('net.page.retry')}
      </Button>
    </section>
  );
}
