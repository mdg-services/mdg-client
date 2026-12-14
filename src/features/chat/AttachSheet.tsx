import { Camera, FileText, Image as ImageIcon, X } from 'lucide-react';
import * as React from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';
import { useT, type MessageKey } from '@/lib/i18n';
import { detectPlatform } from '@/lib/nativeBridge';
import { useDialog } from '@/lib/useDialog';
import { useMobileExperience } from '@/lib/useMobileExperience';
import './mobileChat.css';

export type AttachChoice = 'document' | 'camera' | 'gallery';

/**
 * Three round coloured buttons on a card over the composer — WhatsApp's attach
 * menu, so "the paperclip" means to a dealer here what it means in the app they
 * already use all day. Colours are the app's own tokens (blue, red, green), one
 * per choice, so the three read apart at a glance.
 *
 * It only CHOOSES. The file inputs live in the composer, which stays mounted
 * when this goes away: a picker opened from an element that is unmounted in the
 * same tap can lose its result on an Android WebView.
 */
const CHOICES: {
  choice: AttachChoice;
  labelKey: MessageKey;
  tone: string;
  Icon: typeof Camera;
}[] = [
  { choice: 'document', labelKey: 'composer.attachDocument', tone: 'bg-info', Icon: FileText },
  { choice: 'camera', labelKey: 'composer.attachCamera', tone: 'bg-danger', Icon: Camera },
  { choice: 'gallery', labelKey: 'composer.attachGallery', tone: 'bg-wa-accent', Icon: ImageIcon },
];

/** Owner's design (15 Dec 2026): a soft 3D picture on each choice. */
const MOBILE_ART: Record<AttachChoice, IconArt> = { camera: 'attach-camera', gallery: 'attach-gallery', document: 'attach-doc' };

export function AttachSheet({
  onClose,
  onChoose,
}: {
  onClose: () => void;
  onChoose: (choice: AttachChoice) => void;
}) {
  const t = useT();
  // An iPhone has no "gallery" — what it has is called Photos.
  const ios = detectPlatform() === 'ios';
  const mobile = useMobileExperience();
  const panel = useDialog(onClose, { lockScroll: false });

  if (mobile) return (
    <div className="mobile-attach__scrim" data-no-swipe>
      <button type="button" aria-hidden tabIndex={-1} className="mobile-attach__backdrop" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={t('composer.attach')} tabIndex={-1} ref={panel} className="mobile-attach__sheet safe-bottom">
        <span className="mobile-attach__handle" aria-hidden />
        <header><h2>{t('composer.attach')}</h2><button type="button" aria-label={t('common.dismiss')} onClick={onClose}><X size={20} aria-hidden /></button></header>
        <div className="mobile-attach__choices">
          {[CHOICES[1], CHOICES[2], CHOICES[0]].map(({ choice, labelKey }) => (
            <button key={choice} type="button" data-choice={choice} onClick={() => onChoose(choice)}>
              <ArtIcon name={MOBILE_ART[choice]} size={64} />
              {t(choice === 'gallery' && ios ? 'composer.attachPhotos' : labelKey)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-no-swipe
      className="fixed inset-0 z-50 flex flex-col justify-end"
    >
      <button
        type="button"
        aria-label={t('common.dismiss')}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-wa-viewer opacity-25"
      />
      <div className="safe-bottom relative mx-auto w-full max-w-md px-3">
        <div role="dialog" aria-modal="true" aria-label={t('composer.attach')} tabIndex={-1} ref={panel} className="dk-action-sheet grid grid-cols-3 gap-y-4 rounded-2xl bg-wa-chip px-4 py-5 shadow-lg animate-in">
          {CHOICES.map(({ choice, labelKey, tone, Icon }) => (
            <button
              key={choice}
              type="button"
              onClick={() => onChoose(choice)}
              className="flex flex-col items-center gap-2 active:opacity-70"
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-full text-text-inverse ${tone}`}
              >
                <Icon width={26} strokeWidth={1.75} />
              </span>
              <span className="text-meta text-wa-chip-text">
                {t(choice === 'gallery' && ios ? 'composer.attachPhotos' : labelKey)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
