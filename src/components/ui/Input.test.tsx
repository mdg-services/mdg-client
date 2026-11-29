import { render, screen } from '@testing-library/react';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import { describe, expect, it } from 'vitest';

import tailwindConfig from '../../../tailwind.config';

import { Input } from './Input';

/**
 * `cn` only joins class names (no tailwind-merge), so `<Input className="pe-12">` carries both
 * `px-4` and `pe-12`. The end padding is the override's only if its CSS comes after `px-4`'s.
 */

async function emittedOrder(classes: string[]): Promise<string[]> {
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: `<i class="${classes.join(' ')}"></i>` }] }),
  ]).process('@tailwind utilities;', { from: undefined });
  const names: string[] = [];
  result.root.walkRules((rule) => {
    names.push(rule.selector.replace(/\\/g, '').replace(/^\./, ''));
  });
  return names;
}

describe('Input padding', () => {
  it('pads both sides with px-4 and keeps whatever the caller adds', () => {
    const { rerender } = render(<Input aria-label="x" />);
    // No physical padding of its own, and no logical one that an override would have to beat.
    const base = screen.getByLabelText('x').className;
    expect(base).toContain('px-4');
    expect(base).not.toMatch(/\b(pl|pr|ps|pe)-/);
    rerender(<Input aria-label="x" className="pe-12" />);
    expect(screen.getByLabelText('x')).toHaveClass('px-4', 'pe-12');
  });

  it('lets pe-* and ps-* win over px-4: Tailwind writes them after it', async () => {
    const order = await emittedOrder(['ps-9', 'pe-12', 'px-4']);
    expect(order.indexOf('px-4')).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('pe-12')).toBeGreaterThan(order.indexOf('px-4'));
    expect(order.indexOf('ps-9')).toBeGreaterThan(order.indexOf('px-4'));
  });
});
