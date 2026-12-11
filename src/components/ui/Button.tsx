import * as React from 'react';

import { cn } from '@/lib/cn';

import { Spinner } from './Spinner';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg' | 'icon';

// `hover:` is gated to real pointers (tailwind hoverOnlyWhenSupported), so each
// variant carries a matching `active:` state to give a press flash on touch.
const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brand text-text-inverse hover:bg-brand-hover active:bg-brand-hover disabled:bg-brand/60',
  secondary:
    'bg-surface text-text border border-border-strong hover:bg-surface-2 active:bg-surface-2',
  ghost: 'bg-transparent text-text hover:bg-surface-2 active:bg-surface-2',
  danger: 'bg-danger text-white hover:bg-danger/90 active:bg-danger/90',
};

// Fixed heights, as they have always been. The `btn-grow-*` marker has no style of its own: for the nine
// tall-script languages only, index.css turns the fixed height into a minimum, so a label that needs two lines
// (Malayalam "Delete my account" at 360 px) grows the button instead of spilling over its edges. Every other
// language draws exactly these classes.
const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-meta font-semibold gap-1.5 btn-grow-sm',
  md: 'h-10 px-4 text-cta gap-2 btn-grow-md',
  lg: 'h-12 px-5 text-cta gap-2 btn-grow-lg',
  icon: 'h-10 w-10 p-0',
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth,
      children,
      disabled,
      type = 'button',
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center rounded-full font-medium',
          'transition-colors disabled:cursor-not-allowed disabled:opacity-70',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
          VARIANTS[variant],
          SIZES[size],
          fullWidth && 'w-full',
          className,
        )}
        disabled={disabled || loading}
        {...rest}
      >
        {loading ? <Spinner size={size === 'sm' ? 14 : 16} /> : leftIcon}
        {children ? <span>{children}</span> : null}
        {!loading && rightIcon}
      </button>
    );
  },
);
