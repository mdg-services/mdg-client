import { describe, expect, it } from 'vitest';

import { kavachKey } from '@/hooks/api/useKavach';
import { myConversationsKey } from '@/hooks/api/useMyConversations';
import { todayFeedKey } from '@/hooks/api/useTodayFeed';

import { START_QUERIES } from './startScreen';

describe('the opening screen asked for early', () => {
  it('uses the screens’ own keys, so the screen finds the answer already there', () => {
    expect(START_QUERIES.today).toEqual(todayFeedKey);
    expect(START_QUERIES.kavach).toEqual(kavachKey);
    expect(START_QUERIES.conversations).toEqual(myConversationsKey);
    expect(START_QUERIES.me).toEqual(['me']);
  });
});
