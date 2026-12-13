import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { newestSavedAt, savedAtWords } from './network';

describe('how old the saved screens are', () => {
  it('is the newest answer on the phone', () => {
    const client = new QueryClient();
    client.setQueryData(['me'], { id: 1 }, { updatedAt: 1_000 });
    client.setQueryData(['today-feed'], { rows: [] }, { updatedAt: 5_000 });
    expect(newestSavedAt(client)).toBe(5_000);
  });

  it('is nothing when nothing is saved', () => {
    expect(newestSavedAt(new QueryClient())).toBeNull();
  });

  it('reads as a clock today and with the date before that', () => {
    const now = new Date(2026, 11, 14, 16, 30);
    expect(savedAtWords(new Date(2026, 11, 14, 16, 2).getTime(), 'en', now)).toBe('4:02 pm');
    expect(savedAtWords(new Date(2026, 11, 13, 16, 2).getTime(), 'en', now)).toMatch(/^13 Dec,? 4:02 pm$/);
  });
});
