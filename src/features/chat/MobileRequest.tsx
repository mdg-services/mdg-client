import { ChevronRight, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { useT } from '@/lib/i18n';
import { useDialog } from '@/lib/useDialog';
import './mobileRequest.css';

export function MobileRequest({ title, art, children }: { title: string; art: SceneSubject; children: ReactNode }) {
  const t = useT();
  const [opened, setOpened] = useState(false);
  const [visited, setVisited] = useState(false);
  const close = () => setOpened(false);
  const panel = useDialog(close, { active: opened, lockScroll: false });
  return (
    <>
      <button type="button" className="mobile-request" aria-haspopup="dialog" onClick={() => { setVisited(true); setOpened(true); }}>
        <SceneArt subject={art} />
        <span><strong>{title}</strong><small>{t('chat.mobile.requestDetails')}</small></span>
        <ChevronRight size={17} className="rtl:rotate-180" aria-hidden />
      </button>
      {visited ? createPortal(
        <div hidden={!opened} className="mobile-request__overlay" data-no-swipe>
          <button type="button" aria-hidden tabIndex={-1} className="mobile-request__veil" onClick={close} />
          <div className="mobile-request__sheet safe-bottom" role="dialog" aria-modal={opened || undefined} aria-label={title} tabIndex={-1} ref={panel}>
            <span className="mobile-request__handle" aria-hidden />
            <header><div><h2>{title}</h2></div><SceneArt subject={art} /><button type="button" onClick={close} aria-label={t('common.dismiss')}><X size={21} aria-hidden /></button></header>
            <div className="mobile-request__content">{children}</div>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
