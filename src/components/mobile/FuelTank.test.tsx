import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FuelTank, levelOf } from './FuelTank';

describe('the animated fuel tank', () => {
  it('reads the level from the volume of a horizontal cylinder', () => {
    expect(levelOf(0)).toBe(0);
    expect(levelOf(1)).toBe(1);
    expect(levelOf(0.5)).toBeCloseTo(0.5, 5);
    // The bottom of a lying cylinder is narrow, so a tenth of the litres stands higher than a tenth of the height.
    expect(levelOf(0.1)).toBeGreaterThan(0.1);
    expect(levelOf(0.9)).toBeLessThan(0.9);
    expect(levelOf(0.1) + levelOf(0.9)).toBeCloseTo(1, 5);
  });

  it('shows the percentage, "≈" for an estimated size, and no fuel for a silent gauge', () => {
    const { container, rerender } = render(<FuelTank fill={0.62} fuel="diesel" label="Tank 4" />);
    expect(container.textContent).toBe('62%');
    expect(container.querySelector('.fuel-tank__fuel')).not.toBeNull();
    rerender(<FuelTank fill={0.62} fuel="diesel" estimated label="Tank 4" />);
    expect(container.textContent).toBe('≈62%');
    rerender(<FuelTank fill={null} fuel="diesel" state="none" label="Tank 8" />);
    expect(container.querySelector('.fuel-tank__fuel')).toBeNull();
    expect(container.textContent).toBe('');
  });

  it('says what it shows to a screen reader', () => {
    const { getByRole } = render(<FuelTank fill={0.5} fuel="petrol" label="Tank 1, 8,130 litres, 54 percent" />);
    expect(getByRole('img', { name: 'Tank 1, 8,130 litres, 54 percent' })).toBeInTheDocument();
  });
});
