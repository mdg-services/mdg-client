import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, WifiOff } from 'lucide-react';
import * as React from 'react';

import { useLang, useT } from '@/lib/i18n';

import { newestSavedAt, savedAtWords, useOffline } from './network';

/** The longest the "Updating…" line stays up after the network comes back. */
const UPDATING_MAX_MS = 15_000;
/** While asks fail on a phone that says it is online, how often to try again. */
const RETRY_EVERY_MS = 15_000;

/**
 * The line at the top of every screen while the phone has no internet: the screen below keeps
 * showing what was saved, and this says how old it is. When the network comes back it turns into
 * "Back online. Updating…" until the screens have asked again, then goes.
 *
 * It replaces the phone shell's full-screen "You're offline" page, which used to cover the app
 * even when it had yesterday's report saved to show (mdg-app now draws that page only when the
 * app itself could not open).
 */
export function NetworkStrip() {
  const t = useT();
  const lang = useLang();
  const online = !useOffline();
  const client = useQueryClient();
  const fetching = useIsFetching();
  const [updating, setUpdating] = React.useState(false);
  const wasOffline = React.useRef(!online);

  React.useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setUpdating(false);
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setUpdating(true);
    const stop = window.setTimeout(() => setUpdating(false), UPDATING_MAX_MS);
    return () => window.clearTimeout(stop);
  }, [online]);

  // On a Wi-Fi with no internet behind it the phone never says "online again", so nothing would
  // ask by itself: try the screens on show again every so often, until one gets through.
  React.useEffect(() => {
    if (online || !navigator.onLine) return;
    const retry = window.setInterval(() => void client.refetchQueries({ type: 'active' }), RETRY_EVERY_MS);
    return () => window.clearInterval(retry);
  }, [online, client]);

  // Done once nothing is being asked for any more (a short pause first, so the line is readable).
  React.useEffect(() => {
    if (!updating || fetching > 0) return;
    const done = window.setTimeout(() => setUpdating(false), 900);
    return () => window.clearTimeout(done);
  }, [updating, fetching]);

  if (online && !updating) return null;

  if (!online) {
    const at = newestSavedAt(client);
    return (
      <p role="status" aria-live="polite" data-testid="network-strip" data-state="offline" className="network-strip network-strip--offline">
        <WifiOff width={18} strokeWidth={2.2} className="shrink-0" aria-hidden />
        <span>{at ? t('net.offline', { time: savedAtWords(at, lang) }) : t('net.offlineNoTime')}</span>
      </p>
    );
  }

  return (
    <p role="status" aria-live="polite" data-testid="network-strip" data-state="updating" className="network-strip network-strip--updating">
      <RefreshCw width={16} strokeWidth={2.2} className="shrink-0 animate-spin" aria-hidden />
      <span>{t('net.updating')}</span>
    </p>
  );
}
