import { Check, ChevronRight, Construction, Fuel, Globe } from 'lucide-react';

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
  return <div className="mobile-enroll mobile-welcome">
    <MobileBrand />
    <header className="mobile-welcome__hero">
      <SceneArt subject="welcome-team" priority />
      <div><h1>{t('welcome.title')}</h1><p>{t('welcome.lead')}</p></div>
    </header>
    <ul className="mobile-welcome__choices">
      <li><button type="button" data-tone="blue" onClick={onRun}><Fuel size={25} aria-hidden /><span><strong>{t('welcome.runPump')}</strong><small>{t('welcome.mobile.existing')}</small></span><ChevronRight className="rtl:rotate-180" size={19} aria-hidden /></button></li>
      <li><button type="button" data-tone="amber" onClick={onPlan}><Construction size={25} aria-hidden /><span><strong>{t('welcome.openPump')}</strong><small>{t('welcome.mobile.planned')}</small></span><ChevronRight className="rtl:rotate-180" size={19} aria-hidden /></button></li>
    </ul>
    <button className="mobile-enroll__primary" type="button" onClick={onSignIn}>{t('auth.signIn')}</button>
    <button className="mobile-welcome__language" type="button" onClick={onLanguage} aria-label={t('profile.language')}><Globe size={18} aria-hidden />{LANGUAGE_NAMES[lang]}</button>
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
