import { X } from 'lucide-react';
import * as React from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import { useMobileExperience } from '@/lib/useMobileExperience';
import '@/features/chat/mobileSheets.css';
import { useT } from '@/lib/i18n';
import { useBackToClose } from '@/lib/useBackToClose';
import { dealerSideIdsOf } from './replyContext';
import type { Conversation, Message } from '@dk/shared/types';

/**
 * Who-reacted detail, opened by tapping a message's reaction chips. The
 * caller's own row is tappable to remove the reaction. Same overlay recipe as
 * the other chat sheets — NO useScrollLock (fixed --vvh frame).
 */
export function ReactionsSheet({
  message,
  conversation,
  currentUserId,
  onToggleReaction,
  onClose,
}: {
  message: Message;
  conversation: Conversation | undefined;
  currentUserId: string | undefined;
  onToggleReaction: (message: Message, emoji: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  // The phone's Back button closes the sheet, not the screen behind it.
  useBackToClose(onClose);
  // Owner's design (15 Dec 2026): a 3D picture by the title, calm rows, a face per person.
  const mobile = useMobileExperience();
  const reactions = message.reactions ?? [];

  const nameFor = (userId: string, wireName?: string): string => {
    if (userId === currentUserId) return t('chat.you');
    // An admin who reacted is MDG, whatever name the wire carries: only people on the
    // dealer's side of the thread are named.
    const side = dealerSideIdsOf(conversation);
    if (side && !side.has(userId)) return t('chat.senderMdg');
    if (wireName) return wireName;
    const p = conversation?.participants?.find((x) => x.userId === userId);
    // Unknown ids are the MDG admin pool (never listed as participants).
    return p?.name ?? t('chat.supportFallbackName');
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label={t('common.dismiss')}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div className={mobile ? 'mobile-sheet relative mx-auto flex max-h-[70vh] w-full max-w-md flex-col safe-bottom animate-in' : 'relative mx-auto flex max-h-[70vh] w-full max-w-md flex-col rounded-t-2xl bg-wa-bar shadow-lg safe-bottom animate-in'}>
        {mobile ? <span className="mobile-sheet__handle" aria-hidden /> : null}
        <header className={mobile ? 'mobile-sheet__head' : 'flex items-center gap-2 border-b border-wa-divider px-3 py-2.5'}>
          {mobile ? <ArtIcon name="react-thumb" size={44} /> : <span className="h-9 w-9" />}
          <h2 className={mobile ? undefined : 'flex-1 text-center text-subheading text-wa-bar-text'}>
            {t('chat.reactions')}
          </h2>
          <button
            type="button"
            aria-label={t('common.dismiss')}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-wa-bar-icon active:bg-wa-row-active"
          >
            <X width={18} strokeWidth={1.75} />
          </button>
        </header>

        <ul className={mobile ? 'mobile-sheet__body' : 'flex-1 overflow-y-auto overscroll-contain py-1'}>
          {reactions.map((r) => {
            const own = r.userId === currentUserId;
            const row = (
              <>
                {mobile ? <ArtIcon name={nameFor(r.userId, r.userName) === t('chat.senderMdg') ? 'chat-owner' : 'field-person'} size={44} /> : null}
                <span className="min-w-0 flex-1 text-start">
                  <span className="block truncate text-body text-wa-bar-text">
                    {nameFor(r.userId, r.userName)}
                  </span>
                  {own ? (
                    <span className="block text-micro text-wa-meta">
                      {t('chat.tapToRemove')}
                    </span>
                  ) : null}
                </span>
                <span className={mobile ? 'mobile-sheet__emoji' : 'text-[20px]'}>{r.emoji}</span>
              </>
            );
            return (
              <li key={`${r.userId}-${r.emoji}`}>
                {own ? (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleReaction(message, r.emoji);
                      onClose();
                    }}
                    className={mobile ? 'mobile-sheet__person' : 'flex h-12 w-full items-center gap-3 px-4 active:bg-wa-row-active'}
                  >
                    {row}
                  </button>
                ) : (
                  <div className={mobile ? 'mobile-sheet__person' : 'flex h-12 w-full items-center gap-3 px-4'}>{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
