import { useCallback, useState } from 'react';
import { SettingsHero } from '@/pages/settings/MobileSettings';
import { ArtIcon } from '@/components/ArtIcon';
import { portalArt } from './portalArt';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { useDialog } from '@/lib/useDialog';
import type { LoginRow } from './types';
import { ChevronRight, KeyRound, X } from 'lucide-react';

import { SubPage } from '@/components/SubPage';
import { Button, EmptyState } from '@/components/ui';
import { useLogins } from '@/hooks/api/useLogins';
import { useT } from '@/lib/i18n';

import { LoginCard, StatusChip } from './LoginCard';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { RowsSkeleton } from '@/components/skeleton/screens';

/** Grey blocks the shape of the cards, while the answer comes down the wire. */
function Skeleton() {
  const t = useT();
  return (
    <LoadingPart label={t('common.loading')}>
      <RowsSkeleton count={3} art={40} />
    </LoadingPart>
  );
}

/**
 * Settings → IDs & passwords: every portal login the outlet has, with its password a tap
 * away, a way to fill or change each one, and what each was before. Owner only — the
 * Settings row and the server both say so.
 */
export function LoginsPage() {
  const t = useT();
  const q = useLogins();

  const mobile = useMobileExperience();
  const [opened, setOpened] = useState<LoginRow['portal'] | null>(null);
  const close = useCallback(() => setOpened(null), []);
  const selected = q.data?.rows.find((row) => row.portal === opened);
  if (mobile && q.isPending) return (
    <div className="mobile-settings">
      <SettingsHero title={t('logins.title')} subtitle={t('logins.intro')} art="ids-vault" />
      <div className="mobile-settings__content"><Skeleton /></div>
    </div>
  );
  if (mobile && q.data && !q.isError) return (
    <div className="mobile-settings">
      <SettingsHero title={t('logins.title')} subtitle={t('logins.intro')} art="ids-vault" />
      <div className="mobile-settings__content">
        {q.data.rows.length ? <ul className="mobile-settings__group">
          {q.data.rows.map((row) => <li key={row.portal} className="mobile-logins__row" data-status={row.status}>
            <button type="button" className="mobile-settings__destination" onClick={() => setOpened(row.portal)}>
              <ArtIcon name={portalArt(row.portal)} size={64} className="mobile-logins__art" />
              <span><strong>{row.name}</strong><span className="mt-1 inline-flex"><StatusChip row={row} /></span></span>
              <ChevronRight size={18} className="rtl:rotate-180" aria-hidden />
            </button>
          </li>)}
        </ul> : <EmptyState icon={<KeyRound size={28} />} title={t('logins.empty')} description={t('logins.emptyDesc')} />}
        <p className="mobile-settings__copy mobile-logins__safe"><ArtIcon name="ids-safe" size={48} /><span>{t('logins.safe')}</span></p>
        {selected ? <LoginDetail key={selected.portal} row={selected} onClose={close} /> : null}
      </div>
    </div>
  );

  return (
    <SubPage title={t('logins.title')} className="gap-3">
      {q.isPending ? (
        <Skeleton />
      ) : q.isError || !q.data ? (
        <EmptyState
          title={t('common.loadFailed')}
          cta={
            <Button variant="secondary" onClick={() => void q.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-body text-text-muted">{t('logins.intro')}</p>
          {q.data.rows.length === 0 ? (
            <EmptyState
              icon={<KeyRound width={28} strokeWidth={1.5} />}
              title={t('logins.empty')}
              description={t('logins.emptyDesc')}
            />
          ) : (
            q.data.rows.map((row) => <LoginCard key={row.portal} row={row} />)
          )}
          <p className="pb-4 text-meta text-text-subtle">{t('logins.safe')}</p>
        </>
      )}
    </SubPage>
  );
}

function LoginDetail({ row, onClose }: { row: LoginRow; onClose: () => void }) {
  const t = useT();
  const panel = useDialog(onClose);
  return (
    <div className="mobile-settings__scrim">
      <button type="button" className="mobile-settings__backdrop" aria-label={t('common.dismiss')} tabIndex={-1} onClick={onClose} />
      <div className="mobile-settings__sheet safe-bottom max-h-[90dvh] overflow-y-auto" role="dialog" aria-modal="true" aria-label={row.name} tabIndex={-1} ref={panel}>
        <header><h2>{row.name}</h2><button type="button" onClick={onClose} aria-label={t('common.dismiss')}><X size={21} aria-hidden /></button></header>
        <LoginCard row={row} />
      </div>
    </div>
  );
}
