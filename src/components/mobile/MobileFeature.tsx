import type { ReactNode } from 'react';
import { ArrowLeft, type LucideIcon } from 'lucide-react';

import { useT } from '@/lib/i18n';
import { useGoBack } from '@/lib/useGoBack';

import { SceneArt, type SceneSubject } from './SceneArt';
import './mobileFeature.css';

export function FeatureIntro({ title, description, art }: { title: string; description?: string; art?: SceneSubject }) {
  return (
    <header className="feature-intro" data-art={Boolean(art)}>
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {art ? <SceneArt subject={art} className="feature-intro__art" priority /> : null}
    </header>
  );
}

export function FeatureFact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: ReactNode }) {
  return (
    <div className="feature-fact">
      <Icon size={19} strokeWidth={1.85} aria-hidden />
      <div><dt>{label}</dt><dd>{value}</dd></div>
    </div>
  );
}

export function MobileFeaturePage({ children, fallback = '/settings' }: { children: ReactNode; fallback?: string }) {
  const t = useT();
  const back = useGoBack(fallback);
  return (
    <div className="feature-page">
      <button type="button" className="feature-page__back" onClick={back} aria-label={t('common.back')}>
        <ArrowLeft size={22} className="rtl:rotate-180" aria-hidden />
      </button>
      {children}
    </div>
  );
}

export function FeatureState({ title, description, art, action, kind = 'empty' }: {
  title: string;
  description?: string;
  art: SceneSubject;
  action?: ReactNode;
  kind?: 'empty' | 'error' | 'loading';
}) {
  return (
    <section className="feature-state" data-kind={kind} role={kind === 'loading' ? 'status' : undefined} aria-busy={kind === 'loading' || undefined}>
      <SceneArt subject={art} className="feature-state__art" />
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {kind === 'loading' ? <div className="feature-state__loading" aria-hidden><span /><span /><span /></div> : null}
      {action ? <div className="feature-state__action">{action}</div> : null}
    </section>
  );
}
