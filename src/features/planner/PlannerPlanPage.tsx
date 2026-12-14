import { ArtIcon } from '@/components/ArtIcon';
import { Navigate } from 'react-router-dom';

import { FeatureIntro, MobileFeaturePage } from '@/components/mobile/MobileFeature';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { AppBar } from '@/components/AppBar';
import { useT } from '@/lib/i18n';
import { useGoBack } from '@/lib/useGoBack';

import { useIsPlanner } from './isPlanner';
import { PumpOpenCard } from './PlannerHome';
import { PlanStateCard } from './PlanStateCard';

/**
 * Settings → New Pump Guide: the plan's state with its one button, and the way to
 * Dealer Kavach once the pump opens. Someone who is not a planner (or who has just
 * switched) has nothing here and goes to Settings.
 */
export function PlannerPlanPage() {
  const t = useT();
  const goBack = useGoBack('/settings');
  const planner = useIsPlanner();
  const mobile = useMobileExperience();
  if (!planner) return <Navigate to="/settings" replace />;
  if (mobile) return (
    <MobileFeaturePage>
      <FeatureIntro title={t('planner.title')} description={t('planner.mobile.intro')} />
      <PlanStateCard presentation="detail" />
      <PumpOpenCard />
      <p className="feature-notice mobile-planner__note"><ArtIcon name="decl-shield" size={30} /><span>{t('planner.notAdvice')}</span></p>
    </MobileFeaturePage>
  );
  return (
    <>
      <AppBar title={t('planner.title')} onBack={goBack} />
      <div className="flex flex-1 flex-col gap-6 bg-bg px-4 pb-10 pt-4">
        <PlanStateCard />
        <PumpOpenCard />
        <p className="text-meta leading-relaxed text-text-subtle">{t('planner.notAdvice')}</p>
      </div>
    </>
  );
}
