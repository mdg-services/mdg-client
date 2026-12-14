import { ArrowLeft, ChevronRight, MessageCircle, X, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { useOpenMyChat } from '@/features/chat/useOpenMyChat';
import { afterOverlayCloses } from '@/lib/afterOverlayCloses';
import { useT } from '@/lib/i18n';
import { useDialog } from '@/lib/useDialog';
import { useGoBack } from '@/lib/useGoBack';
import './mobileSettings.css';
import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';

export function SettingsHero({ title, subtitle, art, onBack }: { title: string; subtitle?: string; art?: SceneSubject; onBack?: () => void }) {
  const t = useT();
  const back = useGoBack('/settings');
  return <header className="mobile-settings__hero">
    {art ? <SceneArt subject={art} priority /> : null}
    <button type="button" onClick={onBack ?? back} aria-label={t('common.back')}><ArrowLeft size={21} className="rtl:rotate-180" aria-hidden /></button>
    <h1>{title}</h1>
    {subtitle ? <p>{subtitle}</p> : null}
  </header>;
}

/** A row in Settings: its 3D picture when it has one (lib/art), else its line drawing on a tinted disc. */
export function SettingsDestination({ title, subtitle, Icon, art, onOpen, tone = 'blue', big = false }: { title: string; subtitle?: string; Icon: LucideIcon; art?: IconArt; onOpen: () => void; tone?: string; big?: boolean }) {
  return <button type="button" className="mobile-settings__destination" data-tone={tone} data-big={big || undefined} onClick={onOpen}>
    <span className="mobile-settings__symbol" data-has-art={art ? true : undefined}>{art ? <ArtIcon name={art} size={big ? 64 : 48} /> : <Icon size={22} aria-hidden />}</span>
    <span><strong>{title}</strong>{subtitle ? <small>{subtitle}</small> : null}</span>
    <ChevronRight size={18} className="rtl:rotate-180" aria-hidden />
  </button>;
}

export function OutletOverview({ code, onClose }: { code: string; onClose: () => void }) {
  const t = useT();
  const panel = useDialog(onClose);
  const openChat = useOpenMyChat();
  return (<div className="mobile-settings__scrim">
    <button type="button" className="mobile-settings__backdrop" aria-label={t('common.dismiss')} tabIndex={-1} onClick={onClose} />
    <div className="mobile-settings__sheet safe-bottom" role="dialog" aria-modal="true" aria-label={t('settings.mobile.outlet')} ref={panel} tabIndex={-1}>
      <header><h2>{t('settings.mobile.outlet')}</h2><button type="button" onClick={onClose} aria-label={t('common.dismiss')}><X size={21} aria-hidden /></button></header>
      <div className="mobile-settings__outlet"><SceneArt subject="forecourt" /><ArtIcon name="pump-details" size={30} /><p>{t('settings.mobile.outletCode', { code })}</p></div>
      <SettingsDestination title={t('settings.messageUs')} subtitle={t('settings.mobile.outletHelp')} Icon={MessageCircle} art="help" onOpen={() => { onClose(); afterOverlayCloses(openChat); }} />
    </div>
  </div>);
}

export function SettingsSection({ children, heading }: { children: ReactNode; heading?: string }) {
  return <section className="mobile-settings__group">{heading ? <h2>{heading}</h2> : null}{children}</section>;
}
