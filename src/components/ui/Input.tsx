import * as React from 'react';

import { cn } from '@/lib/cn';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

/**
 * The box pads both sides with `px-4`. A caller that needs room at one end (an eye button, a
 * magnifier) passes `pe-*` (the end) or `ps-*` (the start) in `className`, never `pl-*`/`pr-*`, so
 * the room follows the reading direction.
 *
 * `cn` is `clsx` and nothing more: it does not drop the `px-4` the override is meant to replace.
 * The override wins on CSS order alone: Tailwind 3.4 writes `px-*` before `pe-*` and `ps-*`
 * (Input.test.tsx compiles the real config and checks it). That is also why the base must stay
 * `px-4`: written as `pe-4`, it would come after `pe-12` and beat it. And `pl-*`/`pr-*` come after
 * both, so a physical class on the same box beats a logical one.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ className, invalid, ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'h-11 w-full rounded-xl border bg-surface px-4 text-body text-text',
          'placeholder:text-text-subtle',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
          invalid ? 'border-danger' : 'border-border-strong',
          'disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        {...rest}
      />
    );
  },
);
