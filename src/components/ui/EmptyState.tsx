import * as React from 'react';

import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  /** The icon is a picture that brings its own look (a 3D scene): no grey circle behind it. */
  bare?: boolean;
  title: string;
  description?: string;
  cta?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  bare = false,
  title,
  description,
  cta,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-12 text-center',
        className,
      )}
    >
      {icon && bare ? (
        <div className="mb-2 flex items-center justify-center" aria-hidden>{icon}</div>
      ) : icon ? (
        <div
          className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-surface-2 text-text-muted"
          aria-hidden
        >
          {icon}
        </div>
      ) : null}
      <p className="text-heading text-text">{title}</p>
      {description ? (
        <p className="max-w-xs text-body text-text-muted">{description}</p>
      ) : null}
      {cta ? <div className="mt-2">{cta}</div> : null}
    </div>
  );
}
