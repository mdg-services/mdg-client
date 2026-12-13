import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';

/**
 * A loading part inside a screen that is already up: the shapes inside are hidden from
 * screen readers, which hear one "Loading" instead. It fades in only after 150 ms, so an
 * answer that comes quickly never flashes grey blocks (skeleton.css, .sk-delayed).
 */
export function LoadingPart({ children, label, className, testId }: { children: ReactNode; label?: string; className?: string; testId?: string }) {
  const t = useT();
  return (
    <div role="status" aria-busy="true" className={cn('sk-delayed flex flex-col', className)} data-testid={testId}>
      <span className="sr-only">{label ?? t('common.loading')}</span>
      <div aria-hidden="true" className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
