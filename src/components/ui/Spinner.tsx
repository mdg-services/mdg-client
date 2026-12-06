import { Loader2 } from 'lucide-react';

import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';

export function Spinner({
  size = 16,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const t = useT();
  return (
    <Loader2
      width={size}
      height={size}
      strokeWidth={1.75}
      className={cn('animate-spin', className)}
      aria-label={t('common.loadingShort')}
    />
  );
}
