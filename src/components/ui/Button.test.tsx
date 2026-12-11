import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Button } from './Button';

describe('Button: heights', () => {
  // Hindi, Hinglish and English draw the fixed heights they always had; the second-line growth of the tall
  // scripts is a stylesheet rule on the `btn-grow-*` marker (see tallScriptRules.test.ts), never a class here.
  it.each([
    ['sm', 'h-8', 'btn-grow-sm'],
    ['md', 'h-10', 'btn-grow-md'],
    ['lg', 'h-12', 'btn-grow-lg'],
  ] as const)('%s keeps its fixed %s and carries the %s marker', (size, height, marker) => {
    render(<Button size={size}>Go</Button>);
    const classes = screen.getByRole('button', { name: 'Go' }).classList;
    expect(classes.contains(height)).toBe(true);
    expect(classes.contains(marker)).toBe(true);
    expect([...classes].some((c) => c.startsWith('min-h-') || /^py-/.test(c))).toBe(false);
  });

  it('the icon size stays a fixed square, with no growth marker', () => {
    render(<Button size="icon" aria-label="Close" />);
    const classes = screen.getByRole('button', { name: 'Close' }).classList;
    expect(classes.contains('h-10') && classes.contains('w-10')).toBe(true);
    expect([...classes].some((c) => c.startsWith('btn-grow'))).toBe(false);
  });

  it('keeps the variant, full width and a caller class beside the size', () => {
    render(
      <Button variant="secondary" fullWidth className="mt-2">
        Go
      </Button>,
    );
    const classes = screen.getByRole('button', { name: 'Go' }).classList;
    for (const c of ['h-10', 'w-full', 'mt-2', 'border', 'rounded-full']) expect(classes.contains(c), c).toBe(true);
  });
});
