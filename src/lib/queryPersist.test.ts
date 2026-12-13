import { describe, expect, it } from 'vitest';

import { shouldSave } from './queryPersist';

const ok = { status: 'success' } as never;

describe('which answers are saved on the phone', () => {
  it('saves the screens a dealer opens first', () => {
    for (const key of [['me'], ['today-feed'], ['kavach', 'me'], ['outlet-setup', 'me'], ['conversations', 'mine'], ['guide-videos', 'me', 'posters'], ['report-history'], ['report', 'abc']]) {
      expect(shouldSave({ queryKey: key, state: ok })).toBe(true);
    }
  });

  it('never saves passwords, portal sign-ins or message threads', () => {
    for (const key of [['logins', 'me'], ['portal-logins', 'me'], ['portal-logins', 'sdms-reset', 'x'], ['conversations', 'abc', 'messages'], ['kavach', 'check', 'c1']]) {
      expect(shouldSave({ queryKey: key, state: ok })).toBe(false);
    }
  });

  it('never saves a failed or unfinished answer', () => {
    expect(shouldSave({ queryKey: ['me'], state: { status: 'error' } as never })).toBe(false);
    expect(shouldSave({ queryKey: ['me'], state: { status: 'pending' } as never })).toBe(false);
  });
});
