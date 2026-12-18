import { ChevronRight, Search, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ArtIcon } from '@/components/ArtIcon';
import { BrandMark } from '@/components/BrandMark';
import { SceneArt } from '@/components/mobile/SceneArt';
import { useLang, useT } from '@/lib/i18n';
import { dirFor } from '@/lib/textDir';
import { isRtl, type Conversation } from '@dk/shared/types';

import { conversationPreview, conversationTitle, formatListTime, unreadState } from './conversationLabel';
import './mobileChat.css';

export function MobileInboxHeader({ onSearch }: { onSearch: () => void }) {
  const t = useT();
  return <header className="mobile-inbox__hero">
    <SceneArt subject="chats-hero" priority />
    <div className="mobile-inbox__tools">
      <p><BrandMark size={24} />{t('app.brand')}</p>
      <button type="button" onClick={onSearch} aria-label={t('chatlist.search')}><Search size={20} aria-hidden /></button>
      <Link to="/settings" aria-label={t('settings.title')}><Settings2 size={20} aria-hidden /></Link>
    </div>
    <h1>{t('tabs.chats')}</h1>
    <p>{t('chatlist.mobile.connected')}</p>
  </header>;
}

export function MobileRoomCard({ conv, myId, onOpen }: { conv: Conversation; myId?: string; onOpen: (id: string) => void }) {
  const t = useT();
  const lang = useLang();
  const rtl = isRtl(lang);
  const owner = conv.kind !== 'manager';
  const { unread, count } = unreadState(conv, myId);
  const preview = conversationPreview(conv, myId, t);
  return <li>
    <button type="button" className="mobile-inbox__room" data-room={owner ? 'owner' : 'manager'} onClick={() => onOpen(conv.id)}>
      <span className="mobile-inbox__room-heading">
        <ArtIcon name={owner ? 'chat-owner' : 'chat-managers'} size={68} className="mobile-inbox__face" />
        <span><strong>{conversationTitle(conv, t)}</strong><small>{t(owner ? 'chatlist.mobile.private' : 'chatlist.mobile.team')}</small></span>
        <ChevronRight className="mobile-chat-next" size={18} aria-hidden />
      </span>
      <span className="mobile-inbox__room-preview">
        <span dir={dirFor(rtl, preview)}>{preview}</span>
        <span><small dir={rtl ? 'ltr' : undefined}>{formatListTime(conv.lastMessageAt, lang, t)}</small>{unread ? <b aria-label={count === null ? t('chatlist.filterUnread') : t('chatlist.unreadCount', { n: count })}>{count === null ? '•' : count > 999 ? '999+' : count}</b> : null}</span>
      </span>
    </button>
  </li>;
}
