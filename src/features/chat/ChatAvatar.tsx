import { UserRound, Users } from 'lucide-react';

import { cn } from '@/lib/cn';
import type { ConversationKind } from '@dk/shared/types';

/**
 * The round picture of a chat, one per kind of thread a dealer has, so the two are
 * told apart at a glance in the list: the owners' chat (where MDG answers) is a
 * green circle with one person, the manager chat is an amber circle with a group.
 * White glyphs on a solid colour, so both read the same on a light or a dark screen.
 *
 * Used in the chat list, the open chat's bar and the chat info screen.
 */
export function ChatAvatar({
  kind,
  size = 40,
  className,
}: {
  kind: ConversationKind | undefined;
  size?: number;
  className?: string;
}) {
  const group = kind === 'manager';
  const glyph = Math.round(size * 0.54);
  return (
    <span
      aria-hidden
      data-chat-avatar={group ? 'manager' : 'owner'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full text-white',
        group ? 'bg-[#d97706]' : 'bg-[#15803d]',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {group ? (
        <Users width={glyph} height={glyph} strokeWidth={1.75} />
      ) : (
        <UserRound width={glyph} height={glyph} strokeWidth={1.75} />
      )}
    </span>
  );
}
