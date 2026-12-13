import { describe, expect, it } from 'vitest';

import { skeletonScreenFor } from './screenFor';

describe('which loading screen an address opens on', () => {
  it.each([
    ['/', true, false, 'today'],
    ['/', true, true, 'plain'],
    ['/report/abc/def', true, false, 'today'],
    ['/chat', true, false, 'chats'],
    ['/chat/', true, false, 'chats'],
    ['/chat/6b1c740dd31583ac51b0de7e', true, false, 'thread'],
    ['/chat/6b1c740dd31583ac51b0de7e/media', true, false, 'page'],
    ['/reports', true, false, 'reports'],
    ['/kavach', true, false, 'kavach'],
    ['/settings', true, false, 'settings'],
    ['/settings/help', true, false, 'page'],
    ['/login', true, false, 'today'],
    ['/', false, false, 'login'],
    ['/chat', false, false, 'login'],
  ] as const)('%s (signed in %s, planner %s) → %s', (path, signedIn, planner, screen) => {
    expect(skeletonScreenFor(path, signedIn, planner)).toBe(screen);
  });

  it('works on its own, as the copy the build writes into index.html', () => {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const copy = new Function(`return ${skeletonScreenFor.toString()}`)() as typeof skeletonScreenFor;
    expect(copy('/chat/abc', true, false)).toBe('thread');
    expect(copy('/', true, false)).toBe('today');
  });
});
