import { cn } from '@/lib/cn';
import { useMobileExperience } from '@/lib/useMobileExperience';
import type { ReportKind } from '@dk/shared/types';

export type Illustration = ReportKind | 'forecourt' | 'help' | 'checklist' | 'empty';

/** Editorial artwork. Report values and evidence are rendered separately. */
export function MobileIllustration({
  subject,
  className,
}: {
  subject: Illustration;
  className?: string;
}) {
  const mobile = useMobileExperience();
  if (!mobile) return null;

  return (
    <img
      aria-hidden
      alt=""
      src={`/illustrations/${subject}.svg`}
      width={130}
      height={76}
      decoding="async"
      loading="lazy"
      draggable={false}
      className={cn('dk-illustration shrink-0 object-contain', className)}
    />
  );
}
