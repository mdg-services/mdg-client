import { Check, ChevronRight } from 'lucide-react';

import { ArtIcon } from '@/components/ArtIcon';

import { BrandMark } from '@/components/BrandMark';
import { LANGUAGE_NAMES } from '@/components/LanguageSheet';
import { SceneArt } from '@/components/mobile/SceneArt';
import { useLang, useT } from '@/lib/i18n';
import './mobileEnrollment.css';

export function MobileBrand() {
  const t = useT();
  return <span className="mobile-enroll__brand"><BrandMark size={29} /> {t('app.brand')}</span>;
}

export function MobileWelcome({ onRun, onPlan, onSignIn, onLanguage }: { onRun: () => void; onPlan: () => void; onSignIn: () => void; onLanguage: () => void }) {
  const t = useT();
  const lang = useLang();
  // Owner's design (14 Dec 2026): the forecourt under its shield fills the top, each choice carries its own picture.
  return <div className="mobile-enroll mobile-welcome">
    <MobileBrand />
    <header className="mobile-welcome__hero">
      <div><h1>{t('welcome.title')}</h1><p>{t('welcome.lead')}</p></div>
      <SceneArt subject="welcome-forecourt" priority sizes="100vw" />
    </header>
    <ul className="mobile-welcome__choices">
      <li><button type="button" data-tone="blue" onClick={onRun}><ArtIcon name="welcome-run" size={96} /><span><strong>{t('welcome.runPump')}</strong><small>{t('welcome.mobile.existing')}</small></span><ChevronRight className="rtl:rotate-180" size={22} aria-hidden /></button></li>
      <li><button type="button" data-tone="amber" onClick={onPlan}><ArtIcon name="welcome-open" size={96} /><span><strong>{t('welcome.openPump')}</strong><small>{t('welcome.mobile.planned')}</small></span><ChevronRight className="rtl:rotate-180" size={22} aria-hidden /></button></li>
    </ul>
    <button className="mobile-enroll__primary" type="button" onClick={onSignIn}>{t('auth.signIn')}</button>
    <button className="mobile-welcome__language" type="button" onClick={onLanguage} aria-label={t('profile.language')}><ArtIcon name="welcome-globe" size={26} />{LANGUAGE_NAMES[lang]}</button>
  </div>;
}

export function EnrollmentSteps({ current, steps }: { current: number; steps: readonly { title: string }[] }) {
  return <ol className="mobile-enroll__steps">
    {steps.map(({ title }, index) => <li key={title} data-completed={index < current} aria-current={index === current ? 'step' : undefined}>
      <span aria-hidden>{index < current ? <Check size={15} /> : index + 1}</span>
      <small>{title}</small>
    </li>)}
  </ol>;
}
