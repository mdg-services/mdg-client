import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ChatSearchBar } from './ChatBars';

// Unmount BEFORE the shared teardown resets the language store.
afterEach(() => {
  cleanup();
  document.documentElement.dir = 'ltr';
});

function bar(status: string | null, over: Partial<Parameters<typeof ChatSearchBar>[0]> = {}) {
  return render(
    <ChatSearchBar
      value="oil"
      onChange={() => {}}
      onClose={() => {}}
      status={status}
      onOlder={() => {}}
      onNewer={() => {}}
      canOlder
      canNewer
      {...over}
    />,
  );
}

describe('the chat search bar status ("3 of 12")', () => {
  it.each(['ltr', 'rtl'] as const)(
    'is isolated in its own run so the figures keep the order its words give them (%s page)',
    (dir) => {
      document.documentElement.dir = dir;
      bar('3 of 12');
      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('3 of 12');
      // One isolate holding the whole sentence: `bdi` reads its own first letter, not the bar's.
      const isolates = status.querySelectorAll('bdi');
      expect(isolates).toHaveLength(1);
      expect(isolates[0]!.textContent).toBe('3 of 12');
    },
  );

  it('isolates a failed search\'s retry button the same way', () => {
    bar('Search failed. Try again', { statusTone: 'error', onRetry: () => {} });
    const retry = screen.getByRole('button', { name: 'Search failed. Try again' });
    expect(retry.querySelector('bdi')?.textContent).toBe('Search failed. Try again');
  });

  it('draws nothing when there is no status', () => {
    bar(null);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
