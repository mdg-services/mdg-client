import { Check, CheckCheck, X } from 'lucide-react';
import * as React from 'react';

import { momentWords } from '@/lib/dateText';
import { useLang, useT, type TFunction } from '@/lib/i18n';
import { useBackToClose } from '@/lib/useBackToClose';
import type { Lang } from '@/store/lang';
import type { Conversation, Message } from '@dk/shared/types';

function formatWhen(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return momentWords(d, lang, { day: true, month: 'short', time: true });
}

/**
 * Resolve display rows for a set of recipient ids: dealer-side participants by
 * name, and ALL unknown ids (the MDG admin pool, never in the participant
 * list) collapsed into one localized "MDG" row.
 */
function recipientRows(
  ids: string[],
  conversation: Conversation | undefined,
  t: TFunction,
): string[] {
  const rows: string[] = [];
  let unknowns = 0;
  for (const id of ids) {
    const p = conversation?.participants?.find((x) => x.userId === id);
    if (p) rows.push(p.name ?? t('chat.supportFallbackName'));
    else unknowns += 1;
  }
  if (unknowns > 0) rows.push(t('chat.supportFallbackName'));
  return rows;
}

/**
 * Delivery detail for one of the caller's own messages: who has read it and
 * who it only reached so far (read wins over delivered). Same overlay recipe
 * as the other chat sheets — NO useScrollLock (fixed --vvh frame).
 */
export function MessageInfoSheet({
  message,
  conversation,
  onClose,
}: {
  message: Message;
  conversation: Conversation | undefined;
  onClose: () => void;
}) {
  const t = useT();
  const lang = useLang();
  // The phone's Back button closes the sheet, not the screen behind it.
  useBackToClose(onClose);

  const readIds = (message.readBy ?? []).filter((id) => id !== message.senderId);
  const readSet = new Set(readIds);
  const deliveredIds = (message.deliveredTo ?? []).filter(
    (id) => id !== message.senderId && !readSet.has(id),
  );
  const readRows = recipientRows(readIds, conversation, t);
  const deliveredRows = recipientRows(deliveredIds, conversation, t);

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label={t('common.dismiss')}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div className="relative mx-auto flex max-h-[70vh] w-full max-w-md flex-col rounded-t-2xl bg-wa-bar shadow-lg safe-bottom animate-in">
        <header className="flex items-center gap-2 border-b border-wa-divider px-3 py-2.5">
          <span className="h-9 w-9" />
          <h2 className="flex-1 text-center text-subheading text-wa-bar-text">
            {t('chat.messageInfo')}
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

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3">
          <p className="pb-2 text-meta text-wa-meta">
            {t('chat.sentLabel')} · {formatWhen(message.createdAt, lang)}
          </p>

          {readRows.length > 0 ? (
            <section className="pb-2">
              <p className="flex items-center gap-1.5 py-1.5 text-meta font-semibold text-wa-meta">
                <CheckCheck width={14} strokeWidth={2} className="text-wa-tick-read" />
                {t('chat.readBy')}
              </p>
              {readRows.map((name, i) => (
                <p key={`r-${i}`} className="py-1.5 text-meta text-wa-bar-text">
                  {name}
                </p>
              ))}
            </section>
          ) : null}

          {deliveredRows.length > 0 ? (
            <section className="pb-2">
              <p className="flex items-center gap-1.5 py-1.5 text-meta font-semibold text-wa-meta">
                <CheckCheck width={14} strokeWidth={2} />
                {t('chat.deliveredTo')}
              </p>
              {deliveredRows.map((name, i) => (
                <p key={`d-${i}`} className="py-1.5 text-meta text-wa-bar-text">
                  {name}
                </p>
              ))}
            </section>
          ) : null}

          {readRows.length === 0 && deliveredRows.length === 0 ? (
            <p className="flex items-center gap-1.5 py-1.5 text-meta text-wa-meta">
              <Check width={14} strokeWidth={2} />
              {t('chat.sentLabel')}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
