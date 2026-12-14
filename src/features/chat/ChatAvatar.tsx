import { ArtIcon } from '@/components/ArtIcon';
import { cn } from '@/lib/cn';
import type { ConversationKind } from '@dk/shared/types';

/**
 * The round picture of a chat, one per kind of thread a dealer has, so the two are
 * told apart at a glance in the list: the owners' chat (where MDG answers) is a
 * blue disc with the MDG support person, the manager chat an amber disc with two staff.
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
  return (
    <span
      aria-hidden
      data-chat-avatar={group ? 'manager' : 'owner'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        group ? 'bg-[#fdf0d9]' : 'bg-[#e3ecfd]',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {/* Owner's design (15 Dec 2026): the MDG support person for the owners' chat, two forecourt staff for the
          manager chat, in 3D on a soft disc. */}
      <ArtIcon name={group ? 'chat-managers' : 'chat-owner'} size={Math.round(size * 0.92)} />
    </span>
  );
}
