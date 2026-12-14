import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as React from 'react';
import { MemoryRouter, Route, Routes, useNavigate, type NavigateFunction } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/components/ui';
import type { ComposerHandle, ComposerProps } from '@/features/chat/Composer';
import { useConversationsListSocket } from '@/features/chat/useConversationsListSocket';
import type * as UploadModule from '@/lib/uploadAttachment';
import { GHOST_CLICK_GRACE_MS, LONG_PRESS_MS } from '@/lib/useLongPress';
import { useLangStore } from '@/store/lang';
import { makeFakeSocket, type FakeSocket } from '@/test/fakeSocket';
import { makeSetupView, makeStrip } from '@/test/setupFixtures';
import {
  makeMessage,
  makeTestQueryClient,
  renderWithProviders,
  resetStores,
  signIn,
} from '@/test/utils';
import type {
  Attachment,
  ChatAskState,
  Conversation,
  Message,
  OutletSetupView,
  TicketDealerView,
} from '@dk/shared/types';

import { ChatPage } from './ChatPage';

const h = vi.hoisted(() => ({
  socket: null as unknown as FakeSocket,
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() },
  composer: null as null | ComposerProps,
  copyText: vi.fn(),
  download: vi.fn(),
  upload: vi.fn(),
  openCamera: vi.fn(),
  openFiles: vi.fn(),
  openGallery: vi.fn(),
}));
vi.mock('@/lib/socket', () => ({ getSocket: () => h.socket }));
vi.mock('@/lib/api', () => ({ api: h.api }));
vi.mock('@/lib/clipboard', () => ({ copyText: (...a: unknown[]) => h.copyText(...a) }));
vi.mock('@/lib/downloadAttachment', () => ({
  useAttachmentDownload: () => h.download,
  fetchFreshInlineUrl: vi.fn(),
}));
vi.mock('@/lib/uploadAttachment', async (orig) => ({
  ...(await orig<typeof UploadModule>()),
  uploadAttachment: (...a: unknown[]) => h.upload(...a),
}));
// The composer is another builder's component, with a lot of its own machinery
// (the mic, the camera, the attach sheet). What this page owes it is a handful
// of props — and the calls it makes through the composer's handle, to open the
// camera, the files or the photos for a request — so those are what is captured.
// (The composer's own half of that — holding the request until a file really
// arrives — is tested against the REAL composer in ChatPage.askFlow.test.tsx.)
vi.mock('@/features/chat/Composer', async () => {
  const react = await import('react');
  return {
    Composer: react.forwardRef<ComposerHandle, ComposerProps>((props, ref) => {
      h.composer = props;
      react.useImperativeHandle(ref, () => ({
        openCamera: (ask) => h.openCamera(ask),
        openFiles: (ask) => h.openFiles(ask),
        openGallery: (ask) => h.openGallery(ask),
      }));
      return <div data-testid="composer" />;
    }),
  };
});

/**
 * The dealer's chat, end to end through the real list cache.
 *
 * The status line under a bubble reads `conversation.tickets`, and that comes
 * from the conversations LIST cache, which `useConversationsListSocket` (mounted
 * once in AppShell) upserts on `conversation:updated`. This mounts both, with
 * the real page, list and bubble, and drives the server's event.
 */

const CONVERSATION_ID = 'c1';

function ticket(over: Partial<TicketDealerView> = {}): TicketDealerView {
  return {
    id: 't-42',
    number: 42,
    state: 'OPEN',
    seen: false,
    raisedAt: '2026-10-12T09:00:00.000Z',
    ...over,
  };
}

function conversation(
  tickets: TicketDealerView[] | undefined,
  over: Partial<Conversation> = {},
): Conversation {
  return {
    id: CONVERSATION_ID,
    dealerId: 'd1',
    userId: 'u1',
    kind: 'support',
    participantUserIds: ['u1'],
    status: 'OPEN',
    unreadByAdmin: false,
    unreadByDealer: false,
    unreadDealerUserIds: [],
    lastMessageAt: '2026-10-12T09:00:05.000Z',
    lastMessagePreview: 'hi',
    ...(tickets ? { tickets } : {}),
    createdAt: '',
    updatedAt: '',
    ...over,
  } as Conversation;
}

const history = [
  makeMessage({
    id: 'q',
    conversationId: CONVERSATION_ID,
    senderId: 'u1',
    body: 'Mera credit limit kab badhega?',
    readBy: ['u1'],
    createdAt: '2026-10-12T09:00:00.000Z',
  }),
  makeMessage({
    id: 'handoff',
    conversationId: CONVERSATION_ID,
    senderId: 'system-user',
    senderRole: 'admin',
    senderName: 'MDG',
    body: 'Ye MDG team ko bhej diya hai.',
    readBy: ['u1'],
    createdAt: '2026-10-12T09:00:05.000Z',
    ai: {
      turnId: 'turn-1',
      kind: 'handoff',
      intent: 'talk_to_human',
      templateId: 'handoff.escalated',
      ticketId: 't-42',
    } as never,
  }),
];

/** AppShell mounts the list listener; so does this, around the page. */
function Harness() {
  useConversationsListSocket();
  return (
    <Routes>
      <Route path="/chat/:id" element={<ChatPage />} />
      <Route path="/chat/:id/info" element={<div>INFO PAGE</div>} />
      <Route path="/chat/:id/media" element={<div>MEDIA PAGE</div>} />
      <Route path="/chat" element={<div>CHAT LIST</div>} />
    </Routes>
  );
}

interface MountOptions {
  messages?: Message[];
  /**
   * What `GET /asks/me/states` answers — called each time it is asked, so a test
   * can change the answer between asks. A rejection is a failed request.
   */
  askStates?: () => ChatAskState[] | Promise<ChatAskState[]>;
  /** Answer the search endpoint with this (or reject with an Error). */
  search?: (q: string) => Promise<unknown> | unknown;
  listError?: boolean;
  messagesError?: boolean;
  /** What `GET /me/setup` answers. Default: an outlet that is not in onboarding. */
  setup?: OutletSetupView;
}

function mount(initial: Conversation, opts: MountOptions = {}) {
  h.api.get.mockImplementation((path: string, query?: { q?: string }) => {
    if (path === '/v1/conversations/mine') {
      return opts.listError ? Promise.reject(new Error('boom')) : Promise.resolve([initial]);
    }
    if (path === `/v1/conversations/${CONVERSATION_ID}/messages`) {
      return opts.messagesError
        ? Promise.reject(new Error('boom'))
        : Promise.resolve(opts.messages ?? history);
    }
    if (path === `/v1/conversations/${CONVERSATION_ID}/messages/search`) {
      return Promise.resolve(opts.search ? opts.search(query?.q ?? '') : []);
    }
    if (path === '/v1/asks/me/states') {
      return Promise.resolve(opts.askStates ? opts.askStates() : []);
    }
    if (path === '/v1/me/setup') {
      return Promise.resolve(opts.setup ?? makeSetupView({ active: false }));
    }
    return Promise.resolve([]);
  });
  return renderWithProviders(<Harness />, { route: `/chat/${CONVERSATION_ID}` });
}

/** What the server sends every dealer participant when a ticket changes. */
function serverUpdates(next: Conversation) {
  act(() => h.socket.server('conversation:updated', { conversation: next }));
}

beforeEach(() => {
  h.socket = makeFakeSocket(true);
  h.api.get.mockReset();
  h.api.post.mockReset();
  h.api.del.mockReset();
  h.copyText.mockReset();
  h.download.mockReset();
  h.upload.mockReset();
  h.openCamera.mockReset();
  h.openFiles.mockReset();
  h.openGallery.mockReset();
  h.composer = null;
  signIn({ id: 'u1', name: 'Ramesh' });
  useLangStore.setState({ lang: 'en', explicit: true });
});
afterEach(() => resetStores());

/**
 * No line under the bubble that raised the ticket (ADR 0055): "#42 · Sent to the MDG team"
 * under a message told the dealer a machine had passed their question on. Where it stands
 * is the pinned bar's job — so what is looked for here is the thread only, outside the bar.
 */
function linesUnderBubbles() {
  return Array.from(document.querySelectorAll('p')).filter(
    (el) => /#42/.test(el.textContent ?? '') && !el.closest('[data-ticket-bar]'),
  );
}

describe('ChatPage — no ticket status line under the bubble', () => {
  it('draws no line under the message that raised the ticket, whatever state it is in', async () => {
    mount(conversation([ticket()]));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(linesUnderBubbles()).toHaveLength(0);

    // An admin opens it, then resolves it: still nothing under the bubble.
    serverUpdates(conversation([ticket({ seen: true })]));
    serverUpdates(
      conversation([ticket({ seen: true, state: 'RESOLVED', resolvedAt: '2026-10-12T09:30:00.000Z' })]),
    );
    await waitFor(() => expect(screen.getByText('Ye MDG team ko bhej diya hai.')).toBeInTheDocument());
    expect(linesUnderBubbles()).toHaveLength(0);
    expect(screen.queryByText('#42 · Closed by the MDG team')).toBeNull();
    expect(screen.queryByText(/Sent to the MDG team/)).toBeNull();
  });

  it('shows nothing from a server that sends no tickets at all', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(screen.queryByText(/#42/)).toBeNull();
  });

  it('offers no way to ask for a person: no button under the reply, no chip', async () => {
    mount(conversation([ticket()]));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(screen.queryByText(/talk to a person/i)).toBeNull();
    expect(screen.queryByText(/talk to support/i)).toBeNull();
    expect(screen.queryByText(/someone from mdg is coming/i)).toBeNull();
  });
});

/**
 * The pinned bar under the header. Which phase reads when is the shared helpers'
 * and `TicketBar`'s own tests; this is the page: where it hangs, that it follows
 * the conversation the server sends, the language, and when it steps aside.
 *
 * Times are taken from the real clock, an hour or two either side of now, so
 * these hold at any hour of the day — "being worked on" and "done" do not depend
 * on whether the team is in.
 */
describe('ChatPage — the pinned ticket bar', () => {
  const HOUR = 3_600_000;
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
  const ahead = (ms: number) => new Date(Date.now() + ms).toISOString();
  const closedHourAgo = () =>
    ticket({ seen: true, state: 'RESOLVED', resolvedAt: ago(HOUR) });
  const theBar = () => document.querySelector('[data-ticket-bar]');

  it('hangs under the header and above the thread, as one line of text', async () => {
    mount(conversation([closedHourAgo()]));
    expect(await screen.findByText('Done ✓')).toBeInTheDocument();
    const bar = theBar()!;
    const header = screen.getByRole('button', { name: 'More options' });
    const thread = document.querySelectorAll('[data-scroller]')[0]!;
    expect(header.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bar.compareDocumentPosition(thread) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bar.querySelector('button, a')).toBeNull();
  });

  it('is the only place the ticket shows: nothing under the bubble repeats it', async () => {
    mount(conversation([closedHourAgo()]));
    await screen.findByText('Done ✓');
    // And the bar itself carries no helpdesk number: that is a tell a machine raised it.
    expect(theBar()!.textContent).not.toMatch(/#\d/);
    expect(linesUnderBubbles()).toHaveLength(0);
    expect(screen.queryByText('#42 · Closed by the MDG team')).toBeNull();
  });

  it('says what is being worked on and by when', async () => {
    mount(conversation([ticket({ seen: true, promiseUntil: ahead(2 * HOUR) })]));
    await screen.findByText(/^We are on it · update by /);
    expect(theBar()).toHaveAttribute('data-phase', 'working');
  });

  it('follows the conversation the server sends', async () => {
    mount(conversation([ticket({ seen: true, promiseUntil: ahead(2 * HOUR) })]));
    await screen.findByText(/^We are on it · update by /);

    // The team closes it.
    serverUpdates(conversation([closedHourAgo()]));
    expect(await screen.findByText('Done ✓')).toBeInTheDocument();
    expect(screen.queryByText(/We are on it/)).toBeNull();

    // And a day later the conversation no longer lists it.
    serverUpdates(conversation([]));
    await waitFor(() => expect(theBar()).toBeNull());
  });

  it('speaks Hindi when the app does, and follows a switch', async () => {
    useLangStore.setState({ lang: 'hi', explicit: true });
    mount(conversation([closedHourAgo()]));
    expect(await screen.findByText('पूरा हुआ ✓')).toBeInTheDocument();
    act(() => useLangStore.setState({ lang: 'en', explicit: true }));
    expect(await screen.findByText('Done ✓')).toBeInTheDocument();
  });

  it('is not there without a ticket, or with one closed more than a day ago', async () => {
    mount(conversation([ticket({ seen: true, state: 'RESOLVED', resolvedAt: ago(25 * HOUR) })]));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(theBar()).toBeNull();
  });

  it('is not there from a server that sends no tickets at all', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(theBar()).toBeNull();
  });

  it('steps aside while searching, and comes back when the search closes', async () => {
    mount(conversation([closedHourAgo()]));
    await screen.findByText('Done ✓');
    fireEvent.click(await screen.findByRole('button', { name: 'More options' }));
    fireEvent.click(within(screen.getByRole('menu')).getByText('Search'));
    await screen.findByRole('searchbox');
    expect(theBar()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('Done ✓')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-scroller]')).toHaveLength(1);
  });
});

describe('ChatPage — the bar', () => {
  it('shows the chat\'s name with who answers under it, and no fake "Online"', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(screen.getByText('Owner chat')).toBeInTheDocument();
    expect(screen.getByText('MDG team')).toBeInTheDocument();
    expect(screen.queryByText('Online')).toBeNull();
    expect(screen.queryByText('ऑनलाइन')).toBeNull();
  });

  it('wears the MDG mark for the support chat and a group glyph for the manager chat', async () => {
    const view = mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    const bar = screen.getByRole('button', { name: 'Chat info' });
    // The 3D MDG support person (owner's design, 15 Dec 2026), never the two-staff picture.
    expect(bar.querySelector('[data-chat-avatar="owner"] img')).toBeTruthy();
    expect(bar.querySelector('[data-chat-avatar="manager"]')).toBeNull();
    view.unmount();

    mount(
      conversation(undefined, {
        kind: 'manager',
        participants: [
          { userId: 'u1', name: 'Ramesh' },
          { userId: 'u9', name: 'Raju' },
        ],
      }),
    );
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(screen.getByRole('button', { name: 'Chat info' }).querySelector('[data-chat-avatar="manager"] img')).toBeTruthy();
  });

  it('lists the other members under a group\'s name', async () => {
    mount(
      conversation(undefined, {
        kind: 'manager',
        participants: [
          { userId: 'u1', name: 'Ramesh' },
          { userId: 'u9', name: 'Raju' },
          { userId: 'u10', name: 'Sita' },
        ],
      }),
    );
    expect(await screen.findByText('Raju, Sita')).toBeInTheDocument();
  });

  it('says "typing…" in green in place of the subtitle while MDG writes', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    act(() =>
      h.socket.server('typing', { conversationId: CONVERSATION_ID, userId: 'system-user', userName: 'MDG' }),
    );
    const typing = await screen.findByText('typing…');
    expect(typing.className).toContain('text-wa-accent-strong');
    expect(screen.queryByText('MDG team')).toBeNull();
  });

  it('names who is writing in a group', async () => {
    mount(
      conversation(undefined, {
        kind: 'manager',
        participants: [
          { userId: 'u1', name: 'Ramesh' },
          { userId: 'u9', name: 'Raju' },
        ],
      }),
    );
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    act(() =>
      h.socket.server('typing', { conversationId: CONVERSATION_ID, userId: 'u9', userName: 'Raju' }),
    );
    expect(await screen.findByText('Raju is typing…')).toBeInTheDocument();
  });

  it('shows an admin typing in a group as MDG, never by name', async () => {
    mount(
      conversation(undefined, {
        kind: 'manager',
        participants: [
          { userId: 'u1', name: 'Ramesh' },
          { userId: 'u9', name: 'Raju' },
        ],
      }),
    );
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    act(() =>
      h.socket.server('typing', { conversationId: CONVERSATION_ID, userId: 'adm1', userName: 'Sunita Verma' }),
    );
    expect(await screen.findByText('MDG is typing…')).toBeInTheDocument();
    expect(screen.queryByText(/Sunita/)).toBeNull();
  });

  it('opens the chat\'s info when its name is tapped', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    fireEvent.click(screen.getByRole('button', { name: 'Chat info' }));
    expect(await screen.findByText('INFO PAGE')).toBeInTheDocument();
  });

  it('keeps Media and Search in the ⋮ menu, and Media opens the gallery', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    fireEvent.click(screen.getByRole('button', { name: 'More options' }));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByText('Search')).toBeInTheDocument();
    fireEvent.click(within(menu).getByText('Media, links and docs'));
    expect(await screen.findByText('MEDIA PAGE')).toBeInTheDocument();
  });

  it('goes back to the chat list from the arrow', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    fireEvent.click(screen.getByRole('button', { name: 'Back to chats' }));
    expect(await screen.findByText('CHAT LIST')).toBeInTheDocument();
  });

  it('a chat that is not the member\'s says so, with a way out — and a failed list says it failed', async () => {
    mount(conversation(undefined, { id: 'someone-elses' }));
    expect(await screen.findByText("This chat isn't available.")).toBeInTheDocument();
    fireEvent.click(screen.getByText('Back to chats'));
    expect(await screen.findByText('CHAT LIST')).toBeInTheDocument();
  });
});

describe('ChatPage — a thread that will not load', () => {
  it('says it could not load; it is never drawn as a new, empty chat', async () => {
    mount(conversation(undefined), { messagesError: true });
    expect(await screen.findByText("Couldn't load this chat")).toBeInTheDocument();
    expect(screen.queryByText('How can we help?')).toBeNull();
    const asked = () =>
      h.api.get.mock.calls.filter(([p]) => p === `/v1/conversations/${CONVERSATION_ID}/messages`)
        .length;
    const before = asked();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(asked()).toBeGreaterThan(before));
  });
});

/**
 * Long-press, then taps: WhatsApp's selection mode in place of an action sheet.
 */
describe('ChatPage — selecting messages', () => {
  const mdg = (over: Partial<Message> = {}) =>
    makeMessage({
      conversationId: CONVERSATION_ID,
      senderId: 'system-user',
      senderRole: 'admin',
      senderName: 'MDG',
      readBy: ['u1', 'system-user'],
      ...over,
    });
  const mine = (over: Partial<Message> = {}) =>
    makeMessage({
      conversationId: CONVERSATION_ID,
      senderId: 'u1',
      readBy: ['u1'],
      deliveredTo: ['system-user'],
      ...over,
    });

  const thread = () => [
    mine({ id: 'm1', body: 'first line', createdAt: '2026-10-12T09:00:00.000Z' }),
    mdg({ id: 'm2', body: 'second line', createdAt: '2026-10-12T09:01:00.000Z' }),
    mdg({
      id: 'm3',
      body: undefined,
      createdAt: '2026-10-12T09:02:00.000Z',
      attachments: [
        {
          storageKey: 'dealers/d1/rate.pdf',
          filename: 'rate.pdf',
          contentType: 'application/pdf',
          size: 1000,
          kind: 'file',
          url: 'https://files.test/rate.pdf',
        } as Attachment,
      ],
    }),
    mdg({ id: 'm4', body: 'third line', createdAt: '2026-10-12T09:03:00.000Z' }),
  ];

  /** Hold a finger on a bubble until the long-press fires. */
  async function holdOn(text: string) {
    const bubble = screen.getByText(text).closest('.bg-wa-in, .bg-wa-out')!;
    fireEvent.pointerDown(bubble, { pointerId: 1, clientX: 5, clientY: 5 });
    await act(async () => {
      await new Promise((r) => setTimeout(r, LONG_PRESS_MS + 60));
    });
    fireEvent.pointerUp(bubble, { pointerId: 1, clientX: 5, clientY: 5 });
    await settle();
  }

  /**
   * A real finger takes longer than this to come down again. The long-press
   * swallows the click its own release would produce, for a short grace after
   * the finger lifts; a test that clicks at once would be swallowed too.
   */
  async function settle() {
    await act(async () => {
      await new Promise((r) => setTimeout(r, GHOST_CLICK_GRACE_MS + 40));
    });
  }

  /** A tap on a row, the way a finger lands on its words. */
  function tap(text: string) {
    fireEvent.click(screen.getByText(text));
  }

  async function open() {
    mount(conversation(undefined), { messages: thread() });
    await screen.findByText('second line');
  }

  it('long-press turns the bar into the selection bar and tints the row', async () => {
    await open();
    await holdOn('second line');
    const bar = await screen.findByRole('button', { name: 'Clear selection' });
    expect(bar).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reply' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
    // MDG's, not mine; no file: neither Info nor Download.
    expect(screen.queryByRole('button', { name: 'Message info' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
    expect(
      screen.getByText('second line').closest('[data-mid]')!.className,
    ).toContain('bg-wa-select');
    // The chat's own bar is gone, not stacked under this one.
    expect(screen.queryByRole('button', { name: 'More options' })).toBeNull();
  });

  it('floats the six reactions over the one selected message', async () => {
    await open();
    await holdOn('second line');
    const strip = await screen.findByRole('group', { name: 'Reactions' });
    expect(within(strip).getAllByRole('button')).toHaveLength(6);
  });

  it('a reaction from the strip is sent, and selection mode ends', async () => {
    h.api.post.mockResolvedValue(mdg({ id: 'm2', reactions: [] }));
    await open();
    await holdOn('second line');
    const strip = await screen.findByRole('group', { name: 'Reactions' });
    fireEvent.click(within(strip).getByRole('button', { name: '🙏' }));
    await waitFor(() =>
      expect(h.api.post).toHaveBeenCalledWith(
        `/v1/conversations/${CONVERSATION_ID}/messages/m2/reactions`,
        { emoji: '🙏' },
      ),
    );
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
    expect(screen.getByRole('button', { name: 'More options' })).toBeInTheDocument();
  });

  it('offers Info only for my own message', async () => {
    await open();
    await holdOn('first line');
    expect(await screen.findByRole('button', { name: 'Message info' })).toBeInTheDocument();
  });

  it('shows Download for one message that carries a file, and downloads it', async () => {
    await open();
    // A document bubble has no words to hold; hold on its name.
    const doc = screen.getByText('rate.pdf').closest('.bg-wa-in')!;
    fireEvent.pointerDown(doc, { pointerId: 1, clientX: 5, clientY: 5 });
    await act(async () => {
      await new Promise((r) => setTimeout(r, LONG_PRESS_MS + 60));
    });
    fireEvent.pointerUp(doc, { pointerId: 1 });
    await settle();
    const download = await screen.findByRole('button', { name: 'Download' });
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull(); // nothing to copy
    fireEvent.click(download);
    await waitFor(() => expect(h.download).toHaveBeenCalledTimes(1));
    expect(h.download).toHaveBeenCalledWith(
      expect.objectContaining({ storageKey: 'dealers/d1/rate.pdf' }),
      { conversationId: CONVERSATION_ID, messageId: 'm3' },
    );
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
  });

  it("offers no Download on a report: its card is drawn in the report view, and here it is words", async () => {
    mount(conversation(undefined), {
      messages: [
        makeMessage({
          id: 'rep',
          conversationId: CONVERSATION_ID,
          senderId: 'system-user',
          senderRole: 'admin',
          system: true,
          body: 'Aaj ki bikri ki report bhej di hai.',
          readBy: ['u1'],
          createdAt: '2026-10-12T09:00:00.000Z',
          attachments: [
            {
              storageKey: 'dsr/15E/2026-10-12/sales.png',
              filename: 'dsr-sales-2026-10-12.png',
              contentType: 'image/png',
              size: 10,
              kind: 'image',
              url: 'https://files.test/sales.png',
            },
          ],
          report: { kind: 'dsr_sales', status: 'ok', day: '2026-10-12' },
        }),
      ],
    });
    await screen.findByText('Aaj ki bikri ki report bhej di hai.');
    // The card is not a picture in the chat, and the bubble carries the button that names the report.
    expect(document.querySelector('img:not([data-art])')).toBeNull();
    expect(screen.getByRole('button', { name: 'See sales report' })).toBeInTheDocument();
    await holdOn('Aaj ki bikri ki report bhej di hai.');
    expect(await screen.findByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
    expect(h.download).not.toHaveBeenCalled();
  });

  it('tapping other messages adds and removes them; the count follows', async () => {
    await open();
    await holdOn('second line');
    tap('third line');
    expect(await screen.findByText('2')).toBeInTheDocument();
    // Two selected: no Reply, no reaction strip, no Info.
    expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Reactions' })).toBeNull();
    tap('third line'); // off again
    expect(await screen.findByText('1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reply' })).toBeInTheDocument();
  });

  it('copies SEVERAL selected messages as one text, oldest first, with no names or times', async () => {
    h.copyText.mockResolvedValue(true);
    await open();
    // Picked newest first on purpose.
    await holdOn('third line');
    tap('second line');
    tap('first line');
    expect(await screen.findByText('3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(h.copyText).toHaveBeenCalledTimes(1));
    expect(h.copyText).toHaveBeenCalledWith('first line\nsecond line\nthird line');
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
  });

  it('copies only the messages that have words when a picture is in the selection', async () => {
    h.copyText.mockResolvedValue(true);
    await open();
    await holdOn('second line');
    // Select the document row too.
    fireEvent.click(screen.getByText('rate.pdf'));
    fireEvent.click(await screen.findByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(h.copyText).toHaveBeenCalledWith('second line'));
  });

  it('says so when copying fails', async () => {
    h.copyText.mockResolvedValue(false);
    await open();
    await holdOn('second line');
    fireEvent.click(await screen.findByRole('button', { name: 'Copy' }));
    expect(await screen.findByText("Couldn't copy the message")).toBeInTheDocument();
  });

  it('Reply puts the message in the composer\'s reply strip and ends selection', async () => {
    await open();
    await holdOn('second line');
    fireEvent.click(await screen.findByRole('button', { name: 'Reply' }));
    expect(h.composer!.replyingTo).toMatchObject({ senderLabel: 'MDG', text: 'second line' });
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
  });

  it('✕ clears the selection', async () => {
    await open();
    await holdOn('second line');
    fireEvent.click(await screen.findByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
    expect(
      screen.getByText('second line').closest('[data-mid]')!.className,
    ).not.toContain('bg-wa-select');
  });

  it('the phone\'s Back button leaves selection mode, not the chat', async () => {
    await open();
    await holdOn('second line');
    await screen.findByRole('button', { name: 'Clear selection' });
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
    // Still in the chat.
    expect(screen.getByText('second line')).toBeInTheDocument();
    expect(screen.queryByText('CHAT LIST')).toBeNull();
  });

  it('deselecting the last message ends selection mode', async () => {
    await open();
    await holdOn('second line');
    tap('second line');
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull(),
    );
  });

  it('opens the message info sheet for my own message', async () => {
    await open();
    await holdOn('first line');
    fireEvent.click(await screen.findByRole('button', { name: 'Message info' }));
    // The sheet waits for the selection\'s history entry to rewind, then opens.
    expect(await screen.findByRole('heading', { name: 'Message info' })).toBeInTheDocument();
  });
});

describe('ChatPage — what was unread when it opened', () => {
  const waiting = (id: string, at: string, readBy: string[] = ['system-user']) =>
    makeMessage({
      id,
      conversationId: CONVERSATION_ID,
      senderId: 'system-user',
      senderRole: 'admin',
      senderName: 'MDG',
      body: `msg ${id}`,
      readBy,
      createdAt: at,
    });

  const thread = () => [
    waiting('old', '2026-10-12T08:00:00.000Z', ['system-user', 'u1']),
    waiting('n1', '2026-10-12T09:00:00.000Z'),
    waiting('n2', '2026-10-12T09:01:00.000Z'),
  ];

  const band = (container: HTMLElement) => container.querySelector('[data-unread-band]');

  it('puts "N unread messages" above the first unread one', async () => {
    const view = mount(conversation(undefined), { messages: thread() });
    await screen.findByText('msg n2');
    const el = band(view.container)!;
    expect(el.textContent).toBe('2 unread messages');
    expect(el.nextElementSibling!.getAttribute('data-mid')).toBe('n1');
    expect(el.previousElementSibling!.getAttribute('data-mid')).toBe('old');
  });

  it('counts what sits below the line, even when the list said more were waiting', async () => {
    // The list says 45; one page holds two of them. "45 unread messages" over
    // two messages is a number the dealer cannot find by scrolling.
    const view = mount(conversation(undefined, { unreadCount: 45 }), { messages: thread() });
    await screen.findByText('msg n2');
    expect(band(view.container)!.textContent).toBe('2 unread messages');
  });

  it('says it in the singular for one', async () => {
    const view = mount(conversation(undefined), {
      messages: [thread()[0]!, thread()[1]!],
    });
    await screen.findByText('msg n1');
    expect(band(view.container)!.textContent).toBe('1 unread message');
  });

  it('draws no band when everything was already read', async () => {
    const view = mount(conversation(undefined), {
      messages: [waiting('a', '2026-10-12T09:00:00.000Z', ['system-user', 'u1'])],
    });
    await screen.findByText('msg a');
    expect(band(view.container)).toBeNull();
  });

  it('tells the server it has read them — after the band was worked out', async () => {
    const view = mount(conversation(undefined), { messages: thread() });
    await screen.findByText('msg n2');
    await waitFor(() =>
      expect(h.socket.emit).toHaveBeenCalledWith('read', {
        conversationId: CONVERSATION_ID,
        messageIds: ['n1', 'n2'],
      }),
    );
    expect(band(view.container)).not.toBeNull();
  });

  it('keeps the band when the server confirms they are read — it says where the dealer left off', async () => {
    const view = mount(conversation(undefined), { messages: thread() });
    await screen.findByText('msg n2');
    act(() =>
      h.socket.server('read', {
        conversationId: CONVERSATION_ID,
        userId: 'u1',
        messageIds: ['n1', 'n2'],
      }),
    );
    expect(band(view.container)!.textContent).toBe('2 unread messages');
    expect(band(view.container)!.nextElementSibling!.getAttribute('data-mid')).toBe('n1');
  });

  it('a message that arrives while the chat is open is not "unread" — it is read on arrival', async () => {
    const view = mount(conversation(undefined), {
      messages: [waiting('a', '2026-10-12T09:00:00.000Z', ['system-user', 'u1'])],
    });
    await screen.findByText('msg a');
    act(() =>
      h.socket.server('message:new', {
        message: waiting('live', '2026-10-12T09:05:00.000Z'),
        conversation: {},
      }),
    );
    await screen.findByText('msg live');
    expect(band(view.container)).toBeNull();
  });
});

describe('ChatPage — searching inside the chat', () => {
  const hit = (messageId: string, createdAt: string) => ({
    messageId,
    senderId: 'system-user',
    createdAt,
    snippet: 'rate',
  });
  const thread = () => [
    makeMessage({
      id: 'old',
      conversationId: CONVERSATION_ID,
      senderId: 'system-user',
      senderRole: 'admin',
      body: 'Dal rate was 90',
      readBy: ['u1'],
      createdAt: '2026-10-12T08:00:00.000Z',
    }),
    makeMessage({
      id: 'mid',
      conversationId: CONVERSATION_ID,
      senderId: 'u1',
      body: 'something else',
      readBy: ['u1'],
      createdAt: '2026-10-12T08:30:00.000Z',
    }),
    makeMessage({
      id: 'new',
      conversationId: CONVERSATION_ID,
      senderId: 'system-user',
      senderRole: 'admin',
      body: 'Dal rate is now 95',
      readBy: ['u1'],
      createdAt: '2026-10-12T09:00:00.000Z',
    }),
  ];

  async function startSearch() {
    fireEvent.click(await screen.findByRole('button', { name: 'More options' }));
    fireEvent.click(within(screen.getByRole('menu')).getByText('Search'));
    return await screen.findByRole('searchbox');
  }

  const jumped = () => {
    const calls: Element[] = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      calls.push(this);
    });
    return calls;
  };

  it('turns the bar into a search field', async () => {
    mount(conversation(undefined), { messages: thread() });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    expect(field).toHaveAttribute('placeholder', 'Search');
    expect(screen.queryByRole('button', { name: 'Chat info' })).toBeNull();
  });

  it('asks the server for the typed words (trimmed), once typing has paused', async () => {
    mount(conversation(undefined), { messages: thread(), search: () => [] });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: '  ra' } });
    fireEvent.change(field, { target: { value: '  rate  ' } });
    await screen.findByText('No results');
    const searches = h.api.get.mock.calls.filter(
      ([p]) => p === `/v1/conversations/${CONVERSATION_ID}/messages/search`,
    );
    // One request for the finished word, none for the half-typed "ra".
    expect(searches).toHaveLength(1);
    expect(searches[0]![1]).toEqual({ q: 'rate' });
  });

  it('does not search for a single letter, and says so', async () => {
    mount(conversation(undefined), { messages: thread() });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: 'r' } });
    expect(await screen.findByText('Type 2 letters')).toBeInTheDocument();
    expect(
      h.api.get.mock.calls.some(([p]) => String(p).endsWith('/messages/search')),
    ).toBe(false);
  });

  it('starts at the NEWEST hit, scrolls to it, and counts the hits', async () => {
    const calls = jumped();
    const view = mount(conversation(undefined), {
      messages: thread(),
      search: () => [hit('new', '2026-10-12T09:00:00.000Z'), hit('old', '2026-10-12T08:00:00.000Z')],
    });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: 'rate' } });
    expect(await screen.findByText('1 of 2')).toBeInTheDocument();
    await waitFor(() =>
      expect(calls).toContain(view.container.querySelector('[data-mid="new"]')),
    );
  });

  it('paints the matched words in the bubbles', async () => {
    const view = mount(conversation(undefined), {
      messages: thread(),
      search: () => [hit('new', '2026-10-12T09:00:00.000Z')],
    });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: 'rate' } });
    await screen.findByText('1 of 1');
    const marks = view.container.querySelectorAll('mark');
    expect(marks.length).toBeGreaterThan(0);
    expect(marks[0]!.textContent).toBe('rate');
    // Not in a bubble that does not hold the words.
    expect(
      screen.getByText('something else').querySelector('mark'),
    ).toBeNull();
  });

  it('↑ goes to the next OLDER hit and ↓ back to the newer one', async () => {
    const calls = jumped();
    const view = mount(conversation(undefined), {
      messages: thread(),
      search: () => [hit('new', '2026-10-12T09:00:00.000Z'), hit('old', '2026-10-12T08:00:00.000Z')],
    });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: 'rate' } });
    await screen.findByText('1 of 2');

    const up = screen.getByRole('button', { name: 'Older result' });
    const down = screen.getByRole('button', { name: 'Newer result' });
    expect(down).toBeDisabled(); // already on the newest
    fireEvent.click(up);
    expect(await screen.findByText('2 of 2')).toBeInTheDocument();
    await waitFor(() =>
      expect(calls).toContain(view.container.querySelector('[data-mid="old"]')),
    );
    expect(up).toBeDisabled(); // nothing older
    fireEvent.click(down);
    expect(await screen.findByText('1 of 2')).toBeInTheDocument();
  });

  it('says "No results" when nothing matches', async () => {
    mount(conversation(undefined), { messages: thread(), search: () => [] });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: 'zzzz' } });
    expect(await screen.findByText('No results')).toBeInTheDocument();
  });

  it('a search that FAILED is not "No results" — it says so and offers to try again', async () => {
    let fail = true;
    mount(conversation(undefined), {
      messages: thread(),
      search: () => {
        if (fail) return Promise.reject(new Error('timeout'));
        return [hit('new', '2026-10-12T09:00:00.000Z')];
      },
    });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: 'rate' } });
    const failed = await screen.findByRole('button', { name: "Couldn't search. Try again" }, { timeout: 3000 });
    expect(screen.queryByText('No results')).toBeNull();
    fail = false;
    fireEvent.click(failed);
    expect(await screen.findByText('1 of 1')).toBeInTheDocument();
  });

  it('← closes the search, brings the chat\'s bar back and clears the highlights', async () => {
    const view = mount(conversation(undefined), {
      messages: thread(),
      search: () => [hit('new', '2026-10-12T09:00:00.000Z')],
    });
    await screen.findByText('Dal rate is now 95');
    const field = await startSearch();
    fireEvent.change(field, { target: { value: 'rate' } });
    await screen.findByText('1 of 1');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('button', { name: 'Chat info' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(view.container.querySelector('mark')).toBeNull();
  });

  it('the phone\'s Back button closes the search, not the chat', async () => {
    mount(conversation(undefined), { messages: thread() });
    await screen.findByText('Dal rate is now 95');
    await startSearch();
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.getByText('Dal rate is now 95')).toBeInTheDocument();
  });
});

describe('ChatPage — sending', () => {
  const photo = (name = 'IMG_1.jpg'): File => new File(['x'], name, { type: 'image/jpeg' });
  const sent = (over: Partial<Message> = {}) =>
    makeMessage({
      id: 'real-1',
      conversationId: CONVERSATION_ID,
      senderId: 'u1',
      readBy: ['u1'],
      ...over,
    });

  beforeEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:local-1'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });
  afterEach(() => {
    delete (URL as unknown as Record<string, unknown>).createObjectURL;
    delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
  });

  it('draws the sent text at once, before the server has answered', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    let resolvePost!: (m: Message) => void;
    h.api.post.mockReturnValue(new Promise<Message>((r) => (resolvePost = r)));
    let done = false;
    act(() => {
      void h.composer!.onSend('Hello MDG', []).then(() => (done = true));
    });
    const text = await screen.findByText('Hello MDG');
    expect(text.closest('[data-mid]')!.getAttribute('data-mid')).toMatch(/^temp-/);
    expect(done).toBe(false);
    await act(async () => resolvePost(sent({ body: 'Hello MDG' })));
    await waitFor(() => expect(done).toBe(true));
    expect(screen.getByText('Hello MDG').closest('[data-mid]')!.getAttribute('data-mid')).toBe(
      'real-1',
    );
  });

  it('a just-sent photo is drawn AS the photo at once — and keeps its row when the server confirms it', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    let finishUpload!: (a: Attachment) => void;
    h.upload.mockReturnValue(new Promise<Attachment>((r) => (finishUpload = r)));
    h.api.post.mockResolvedValue(
      sent({
        body: undefined,
        attachments: [
          {
            storageKey: 'chat/c1/real.jpg',
            filename: 'IMG_1.jpg',
            contentType: 'image/jpeg',
            size: 1,
            kind: 'image',
            url: 'https://files.test/real.jpg',
          },
        ],
      }),
    );
    act(() => {
      void h.composer!.onSend('', [{ file: photo(), kind: 'image', contentType: 'image/jpeg' }]);
    });
    // On screen before the upload has even finished: the phone's own copy, with
    // the sending spinner on it, in a bubble that is not yet the server's.
    const img = await screen.findByAltText('IMG_1.jpg');
    expect(img).toHaveAttribute('src', 'blob:local-1');
    const row = img.closest('[data-mid]') as HTMLElement;
    expect(row.getAttribute('data-mid')).toMatch(/^temp-/);
    expect(row.querySelector('.animate-spin')).toBeTruthy();
    expect(row.querySelector('.lucide-file-text')).toBeNull();

    await act(async () =>
      finishUpload({
        storageKey: 'chat/c1/real.jpg',
        filename: 'IMG_1.jpg',
        contentType: 'image/jpeg',
        size: 1,
        kind: 'image',
      }),
    );
    await waitFor(() =>
      expect(screen.getByAltText('IMG_1.jpg').closest('[data-mid]')!.getAttribute('data-mid')).toBe(
        'real-1',
      ),
    );
    // THE SAME ROW: it was not torn down and rebuilt, so the picture did not blink.
    expect(screen.getByAltText('IMG_1.jpg').closest('[data-mid]')).toBe(row);
    expect(row.querySelector('.animate-spin')).toBeNull();
  });

  it('every file failing with no text is reported once, the bubble goes, and the composer gets it back', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    h.upload.mockRejectedValue(new Error('network'));
    let rejected: unknown;
    await act(async () => {
      await h.composer!
        .onSend('', [{ file: photo('a.jpg'), kind: 'image', contentType: 'image/jpeg' }])
        .catch((e: unknown) => (rejected = e));
    });
    expect(rejected).toBeInstanceOf(Error);
    expect(h.api.post).not.toHaveBeenCalled();
    // One red toast for one failure.
    expect(await screen.findByText(/We couldn't send a\.jpg/)).toBeInTheDocument();
    expect(screen.queryByText(/Your message didn't go through/)).toBeNull();
    expect(screen.queryByAltText('a.jpg')).toBeNull();
  });

  it('a file that fails is reported and the rest of the message still goes', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    h.upload
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        storageKey: 'chat/c1/b.jpg',
        filename: 'b.jpg',
        contentType: 'image/jpeg',
        size: 1,
        kind: 'image',
      });
    h.api.post.mockResolvedValue(sent({ body: 'two photos' }));
    await act(async () => {
      await h.composer!.onSend('two photos', [
        { file: photo('a.jpg'), kind: 'image', contentType: 'image/jpeg' },
        { file: photo('b.jpg'), kind: 'image', contentType: 'image/jpeg' },
      ]);
    });
    expect(h.api.post).toHaveBeenCalledTimes(1);
    const body = h.api.post.mock.calls[0]![1] as { attachments: { storageKey: string }[] };
    expect(body.attachments.map((a) => a.storageKey)).toEqual(['chat/c1/b.jpg']);
    expect(await screen.findByText(/a\.jpg/)).toBeInTheDocument();
  });

  it('sends files dropped on the conversation through the same upload and post, ten to a message', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    h.upload.mockImplementation(async (item: { file: File }) => ({
      storageKey: `chat/${CONVERSATION_ID}/${item.file.name}`,
      filename: item.file.name,
      contentType: 'image/jpeg',
      size: 1,
      kind: 'image',
    }));
    let n = 0;
    h.api.post.mockImplementation(async () => {
      n += 1;
      return sent({ id: `real-${n}`, body: undefined });
    });

    const files = Array.from({ length: 12 }, (_, i) => photo(`p${i}.jpg`));
    // The drop zone is the screen's own frame, which the composer sits in.
    fireEvent.drop(screen.getByTestId('composer').parentElement!, {
      dataTransfer: {
        types: ['Files'],
        files,
        items: files.map((f) => ({ kind: 'file', webkitGetAsEntry: () => null, getAsFile: () => f })),
      },
    });

    expect(await screen.findByText('Sent 12 files')).toBeInTheDocument();
    expect(h.upload).toHaveBeenCalledTimes(12);
    expect(h.upload.mock.calls.every((c) => c[1] === CONVERSATION_ID)).toBe(true);
    expect(h.api.post).toHaveBeenCalledTimes(2);
    expect(h.api.post.mock.calls.every((c) => c[0] === `/v1/conversations/${CONVERSATION_ID}/messages`)).toBe(
      true,
    );
    const bodies = h.api.post.mock.calls.map(
      (c) => c[1] as { attachments: { filename: string }[] } & Record<string, unknown>,
    );
    expect(bodies.map((b) => b.attachments.length)).toEqual([10, 2]);
    expect(bodies[0]!.attachments[0]!.filename).toBe('p0.jpg');
    expect(bodies[1]!.attachments[1]!.filename).toBe('p11.jpg');
    // Plain messages: never a quote, never the answer to one of MDG's requests.
    for (const b of bodies) {
      expect(b).not.toHaveProperty('replyToMessageId');
      expect(b).not.toHaveProperty('answersAsk');
    }
  });

  it('Cancel on a drop stops uploading, sends what is already up, and says how many went', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    const uploads: Array<() => void> = [];
    h.upload.mockImplementation(
      (item: { file: File }) =>
        new Promise<Attachment>((resolve) =>
          uploads.push(() =>
            resolve({
              storageKey: `chat/${CONVERSATION_ID}/${item.file.name}`,
              filename: item.file.name,
              contentType: 'image/jpeg',
              size: 1,
              kind: 'image',
            }),
          ),
        ),
    );
    h.api.post.mockResolvedValue(sent({ id: 'real-1', body: undefined }));

    const files = Array.from({ length: 12 }, (_, i) => photo(`p${i}.jpg`));
    fireEvent.drop(screen.getByTestId('composer').parentElement!, {
      dataTransfer: {
        types: ['Files'],
        files,
        items: files.map((f) => ({ kind: 'file', webkitGetAsEntry: () => null, getAsFile: () => f })),
      },
    });
    await waitFor(() => expect(h.upload).toHaveBeenCalledTimes(1));

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await act(async () => uploads[0]!());

    expect(await screen.findByText('Stopped. Sent 1 of 12.')).toBeInTheDocument();
    // The first file was already on its way and went; the other eleven were never started.
    expect(h.upload).toHaveBeenCalledTimes(1);
    expect(h.api.post).toHaveBeenCalledTimes(1);
    const body = h.api.post.mock.calls[0]![1] as { attachments: { filename: string }[] };
    expect(body.attachments.map((a) => a.filename)).toEqual(['p0.jpg']);
  });

  it('a send that the server refuses takes its bubble away, says so, and gives back the reply target', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    // Reply to the handoff message first.
    swipeReply('handoff');
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    h.api.post.mockRejectedValue(new Error('500'));
    let rejected = false;
    await act(async () => {
      await h.composer!.onSend('will fail', []).catch(() => (rejected = true));
    });
    expect(rejected).toBe(true);
    expect(await screen.findByText(/Your message didn't go through/)).toBeInTheDocument();
    expect(screen.queryByText('will fail')).toBeNull();
    expect(h.composer!.replyingTo).not.toBeNull();
  });

  it('keeps messages that arrived while a send was failing', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    let failPost!: (e: Error) => void;
    h.api.post.mockReturnValue(new Promise((_, rej) => (failPost = rej)));
    let rejected = false;
    act(() => {
      void h.composer!.onSend('slow one', []).catch(() => (rejected = true));
    });
    await screen.findByText('slow one');
    act(() =>
      h.socket.server('message:new', {
        message: makeMessage({
          id: 'arrived',
          conversationId: CONVERSATION_ID,
          senderId: 'system-user',
          senderRole: 'admin',
          body: 'arrived meanwhile',
        }),
        conversation: {},
      }),
    );
    await screen.findByText('arrived meanwhile');
    await act(async () => failPost(new Error('500')));
    await waitFor(() => expect(rejected).toBe(true));
    expect(screen.queryByText('slow one')).toBeNull();
    expect(screen.getByText('arrived meanwhile')).toBeInTheDocument();
  });

  /** The swipe a finger makes on a row. */
  function swipeReply(id: string) {
    const row = document.querySelector(`[data-mid="${id}"]`)!;
    fireEvent.pointerDown(row, { pointerType: 'touch', pointerId: 1, clientX: 40, clientY: 0 });
    fireEvent.pointerMove(row, { pointerType: 'touch', pointerId: 1, clientX: 130, clientY: 2 });
    fireEvent.pointerUp(row, { pointerType: 'touch', pointerId: 1, clientX: 130, clientY: 2 });
  }
});

/**
 * ASKS LIVE IN THE CHAT (ADR 0019). A request MDG posts is a message carrying
 * `ask`; the dealer's answer is a photo sent as a reply to it, naming it.
 */
describe('ChatPage — answering one of MDG\'s requests', () => {
  const REF = 'doc:ask1';
  const photo = (name = 'IMG_9.jpg'): File => new File(['x'], name, { type: 'image/jpeg' });
  const sent = (over: Partial<Message> = {}) =>
    makeMessage({
      id: 'real-1',
      conversationId: CONVERSATION_ID,
      senderId: 'u1',
      readBy: ['u1'],
      ...over,
    });
  const askMessage = (over: Partial<Message> = {}) =>
    makeMessage({
      id: 'ask-msg',
      conversationId: CONVERSATION_ID,
      senderId: 'system-user',
      senderRole: 'admin',
      senderName: 'MDG',
      system: true,
      readBy: ['u1'],
      body: 'MDG needs your Fire NOC. Tap Send photo.',
      createdAt: '2026-10-12T09:00:00.000Z',
      ask: { ref: REF, kind: 'document', title: 'Fire NOC', acceptsFile: true },
      ...over,
    });
  const open = (status: ChatAskState['status'] = 'open', extra: Partial<ChatAskState> = {}) => ({
    ref: REF,
    status,
    ...extra,
  });

  beforeEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:local-1'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });
  afterEach(() => {
    delete (URL as unknown as Record<string, unknown>).createObjectURL;
    delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
  });

  async function openThread(opts: MountOptions = {}) {
    mount(conversation(undefined), {
      messages: [askMessage()],
      askStates: () => [open()],
      ...opts,
    });
    await screen.findByText('MDG needs your Fire NOC. Tap Send photo.');
  }

  const statesCalls = () => h.api.get.mock.calls.filter(([p]) => p === '/v1/asks/me/states');

  it('asks where the request stands — once, for the requests among the loaded messages', async () => {
    await openThread();
    expect(await screen.findByRole('button', { name: 'Send photo' })).toBeInTheDocument();
    expect(statesCalls()).toHaveLength(1);
    expect(statesCalls()[0]![1]).toEqual({ refs: REF });
  });

  it('asks nothing in a thread that holds no request', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(statesCalls()).toHaveLength(0);
  });

  it('draws the title and day on the message, and the button while the request is open', async () => {
    await openThread({
      messages: [
        askMessage({
          ask: { ref: REF, kind: 'register', title: 'Register page', periodLabel: '12 Oct' },
        }),
      ],
    });
    expect(screen.getByText('Register page')).toBeInTheDocument();
    expect(screen.getByText('12 Oct')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Send photo' })).toBeInTheDocument();
    // No "Choose file" for a photo-only request.
    expect(screen.queryByRole('button', { name: 'Choose file' })).toBeNull();
  });

  /**
   * What the composer does when a file really arrives for the request the dealer
   * pressed a button on: it tells the page to make that request the reply target.
   */
  const fileArrives = (ask = askMessage()) => act(() => h.composer!.onAnswerPicked!(ask));

  it('Send photo opens the camera for that request, in the one tap — and does NOT make it the reply target yet', async () => {
    await openThread();
    const button = await screen.findByRole('button', { name: 'Send photo' });
    expect(h.composer!.replyingTo).toBeNull();

    fireEvent.click(button);

    // Straight away: no await between the tap and the call.
    expect(h.openCamera).toHaveBeenCalledTimes(1);
    expect(h.openCamera).toHaveBeenCalledWith(expect.objectContaining({ id: 'ask-msg' }));
    expect(h.openFiles).not.toHaveBeenCalled();
    // A chooser can be cancelled with nothing chosen; the strip must not have been raised.
    expect(h.composer!.replyingTo).toBeNull();
  });

  it('the request becomes the reply target when a file arrives for it — and the keyboard stays down', async () => {
    await openThread();
    fireEvent.click(await screen.findByRole('button', { name: 'Send photo' }));

    fileArrives();

    await waitFor(() =>
      expect(h.composer!.replyingTo).toMatchObject({
        senderLabel: 'MDG',
        text: 'MDG needs your Fire NOC. Tap Send photo.',
        // The photo is in hand: the composer must not raise the keyboard.
        quiet: true,
      }),
    );
  });

  it('backing out of the answer lets go of the reply target', async () => {
    await openThread();
    fileArrives();
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());

    act(() => h.composer!.onAnswerDropped!(askMessage()));

    await waitFor(() => expect(h.composer!.replyingTo).toBeNull());
  });

  it('backing out does not take away a reply the dealer has since made to something else', async () => {
    await openThread({
      messages: [
        askMessage(),
        makeMessage({
          id: 'note',
          conversationId: CONVERSATION_ID,
          senderId: 'system-user',
          senderRole: 'admin',
          senderName: 'MDG',
          readBy: ['u1'],
          body: 'Tanker reaches by 4 pm.',
          createdAt: '2026-10-12T09:01:00.000Z',
        }),
      ],
    });
    fileArrives();
    await waitFor(() => expect(h.composer!.replyingTo?.text).toContain('Fire NOC'));
    // While the photo waits, the dealer swipes a different message.
    swipeReplyTo('note');
    await waitFor(() => expect(h.composer!.replyingTo?.text).toBe('Tanker reaches by 4 pm.'));

    act(() => h.composer!.onAnswerDropped!(askMessage()));

    expect(h.composer!.replyingTo?.text).toBe('Tanker reaches by 4 pm.');
  });

  it('Choose file opens the files for that request', async () => {
    await openThread();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose file' }));
    expect(h.openFiles).toHaveBeenCalledTimes(1);
    expect(h.openFiles).toHaveBeenCalledWith(expect.objectContaining({ id: 'ask-msg' }));
    expect(h.openCamera).not.toHaveBeenCalled();
    expect(h.composer!.replyingTo).toBeNull();
  });

  it('a photo-only request opens the photos, not the camera and not the files', async () => {
    await openThread({
      messages: [
        askMessage({
          ask: { ref: 'reg:2026-10-11', kind: 'register', title: 'Register page', periodLabel: '11 Oct' },
        }),
      ],
      askStates: () => [{ ref: 'reg:2026-10-11', status: 'open' }],
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Choose from gallery' }));
    expect(h.openGallery).toHaveBeenCalledTimes(1);
    expect(h.openGallery).toHaveBeenCalledWith(expect.objectContaining({ id: 'ask-msg' }));
    expect(h.openCamera).not.toHaveBeenCalled();
    expect(h.openFiles).not.toHaveBeenCalled();
    expect(h.composer!.replyingTo).toBeNull();
  });

  it('sends the photo as a reply to the request, naming it', async () => {
    await openThread();
    fireEvent.click(await screen.findByRole('button', { name: 'Send photo' }));
    fileArrives();
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    h.upload.mockResolvedValue({
      storageKey: 'chat/c1/noc.jpg',
      filename: 'IMG_9.jpg',
      contentType: 'image/jpeg',
      size: 1,
      kind: 'image',
    });
    h.api.post.mockResolvedValue(
      sent({
        body: undefined,
        replyTo: { messageId: 'ask-msg', senderId: 'system-user' },
        answersAsk: REF,
        attachments: [
          { storageKey: 'chat/c1/noc.jpg', filename: 'IMG_9.jpg', contentType: 'image/jpeg', size: 1, kind: 'image' },
        ],
      }),
    );

    await act(async () => {
      await h.composer!.onSend('', [{ file: photo(), kind: 'image', contentType: 'image/jpeg' }]);
    });

    expect(h.api.post).toHaveBeenCalledWith(
      `/v1/conversations/${CONVERSATION_ID}/messages`,
      expect.objectContaining({
        replyToMessageId: 'ask-msg',
        answersAsk: REF,
        attachments: [expect.objectContaining({ storageKey: 'chat/c1/noc.jpg' })],
      }),
    );
    // The strip is spent once it has gone.
    expect(h.composer!.replyingTo).toBeNull();
  });

  it('once answered, the button is replaced by "Sent — MDG is checking" without waiting on the server', async () => {
    await openThread();
    fireEvent.click(await screen.findByRole('button', { name: 'Send photo' }));
    fileArrives();
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    h.upload.mockResolvedValue({
      storageKey: 'chat/c1/noc.jpg',
      filename: 'IMG_9.jpg',
      contentType: 'image/jpeg',
      size: 1,
      kind: 'image',
    });
    h.api.post.mockResolvedValue(
      sent({
        body: undefined,
        attachments: [
          { storageKey: 'chat/c1/noc.jpg', filename: 'IMG_9.jpg', contentType: 'image/jpeg', size: 1, kind: 'image' },
        ],
      }),
    );

    await act(async () => {
      await h.composer!.onSend('', [{ file: photo(), kind: 'image', contentType: 'image/jpeg' }]);
    });

    expect(await screen.findByText('Sent — MDG is checking')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send photo' })).toBeNull();
  });

  /** The swipe a finger makes on a row. */
  function swipeReplyTo(id: string) {
    const row = document.querySelector(`[data-mid="${id}"]`)!;
    fireEvent.pointerDown(row, { pointerType: 'touch', pointerId: 1, clientX: 40, clientY: 0 });
    fireEvent.pointerMove(row, { pointerType: 'touch', pointerId: 1, clientX: 130, clientY: 2 });
    fireEvent.pointerUp(row, { pointerType: 'touch', pointerId: 1, clientX: 130, clientY: 2 });
  }

  it('a swipe-reply with a photo answers the request too', async () => {
    await openThread();
    swipeReplyTo('ask-msg');
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    // A plain swipe-reply does not open anything: the dealer picks how to answer.
    expect(h.openCamera).not.toHaveBeenCalled();

    h.upload.mockResolvedValue({
      storageKey: 'chat/c1/noc.jpg',
      filename: 'IMG_9.jpg',
      contentType: 'image/jpeg',
      size: 1,
      kind: 'image',
    });
    h.api.post.mockResolvedValue(sent({ body: undefined }));
    await act(async () => {
      await h.composer!.onSend('', [{ file: photo(), kind: 'image', contentType: 'image/jpeg' }]);
    });
    expect(h.api.post).toHaveBeenCalledWith(
      `/v1/conversations/${CONVERSATION_ID}/messages`,
      expect.objectContaining({ replyToMessageId: 'ask-msg', answersAsk: REF }),
    );
  });

  it('a swipe-reply to a request still raises the keyboard — the dealer is about to type', async () => {
    await openThread();
    swipeReplyTo('ask-msg');
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    // `quiet` is what tells the composer to leave the keyboard down.
    expect(h.composer!.replyingTo!.quiet).toBeUndefined();
  });

  it('words alone are a reply, not an answer — and neither is a voice note', async () => {
    await openThread();
    // A swipe-reply to the request: quoted, but no photo is on its way.
    swipeReplyTo('ask-msg');
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    h.api.post.mockResolvedValue(sent({ body: 'kal bhejunga' }));

    await act(async () => {
      await h.composer!.onSend('kal bhejunga', []);
    });

    const body = h.api.post.mock.calls[0]![1] as Record<string, unknown>;
    expect(body.replyToMessageId).toBe('ask-msg');
    expect(body).not.toHaveProperty('answersAsk');
    // …and the request still waits for its photo.
    expect(screen.queryByText('Sent — MDG is checking')).toBeNull();

    // A voice note is the same: quoted, but not claiming to be the paper.
    h.api.post.mockClear();
    h.upload.mockResolvedValue({
      storageKey: 'chat/c1/v.webm',
      filename: 'v.webm',
      contentType: 'audio/webm',
      size: 1,
      kind: 'audio',
    });
    h.api.post.mockResolvedValue(sent({ body: undefined }));
    swipeReplyTo('ask-msg');
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    await act(async () => {
      await h.composer!.onSend('', [
        { file: new File(['x'], 'v.webm', { type: 'audio/webm' }), kind: 'audio', contentType: 'audio/webm' },
      ]);
    });
    expect(h.api.post.mock.calls[0]![1]).not.toHaveProperty('answersAsk');
  });

  it('a photo sent with no reply target is just a photo — no request is named', async () => {
    await openThread();
    h.upload.mockResolvedValue({
      storageKey: 'chat/c1/x.jpg',
      filename: 'IMG_9.jpg',
      contentType: 'image/jpeg',
      size: 1,
      kind: 'image',
    });
    h.api.post.mockResolvedValue(sent({ body: undefined }));
    await act(async () => {
      await h.composer!.onSend('', [{ file: photo(), kind: 'image', contentType: 'image/jpeg' }]);
    });
    expect(h.api.post.mock.calls[0]![1]).not.toHaveProperty('answersAsk');
  });

  it('a failed photo takes nothing with it: no text-only "answer", and the reply target comes back', async () => {
    await openThread();
    fireEvent.click(await screen.findByRole('button', { name: 'Send photo' }));
    fileArrives();
    await waitFor(() => expect(h.composer!.replyingTo).not.toBeNull());
    h.upload.mockRejectedValue(new Error('network'));
    let rejected = false;
    await act(async () => {
      await h.composer!
        .onSend('noc attached', [{ file: photo(), kind: 'image', contentType: 'image/jpeg' }])
        .catch(() => (rejected = true));
    });
    expect(rejected).toBe(true);
    expect(h.api.post).not.toHaveBeenCalled();
    expect(h.composer!.replyingTo).not.toBeNull();
    // The request is still the dealer's turn.
    expect(screen.getByRole('button', { name: 'Send photo' })).toBeInTheDocument();
  });

  it('shows "Received" in place of the button once MDG has it, and nothing to press', async () => {
    await openThread({ askStates: () => [open('received')] });
    expect(await screen.findByText('Received')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send photo' })).toBeNull();
  });

  it('shows "Sent — MDG is checking" for a request already answered', async () => {
    await openThread({ askStates: () => [open('sent')] });
    expect(await screen.findByText('Sent — MDG is checking')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send photo' })).toBeNull();
  });

  it('draws nothing under a request that is closed (withdrawn, lapsed)', async () => {
    await openThread({ askStates: () => [open('closed')] });
    await waitFor(() => expect(statesCalls()).toHaveLength(1));
    expect(screen.getByText('Fire NOC')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send photo' })).toBeNull();
    expect(screen.queryByText('Received')).toBeNull();
    expect(screen.queryByText('Sent — MDG is checking')).toBeNull();
  });

  it('shows MDG\'s reason, verbatim, when it sent the answer back — and the button comes back', async () => {
    await openThread({
      askStates: () => [open('open', { rejectReason: 'The photo is blurred — retake it' })],
    });
    expect(await screen.findByText(/The photo is blurred — retake it/)).toBeInTheDocument();
    expect(screen.getByText(/MDG sent it back/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send photo' })).toBeInTheDocument();
  });

  it('a request that could not be checked is NOT drawn as nothing to do — it says so, and retries', async () => {
    let fail = true;
    await openThread({
      askStates: () => {
        if (fail) throw new Error('boom');
        return [open()];
      },
    });
    expect(await screen.findByText("Couldn't check this just now")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send photo' })).toBeNull();

    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Send photo' })).toBeInTheDocument();
    expect(screen.queryByText("Couldn't check this just now")).toBeNull();
  });

  it('asks again when MDG writes — "Received" replaces the button when its reply lands', async () => {
    let status: ChatAskState['status'] = 'open';
    await openThread({ askStates: () => [open(status)] });
    await screen.findByRole('button', { name: 'Send photo' });
    expect(statesCalls()).toHaveLength(1);

    status = 'received';
    act(() =>
      h.socket.server('message:new', {
        message: makeMessage({
          id: 'received-reply',
          conversationId: CONVERSATION_ID,
          senderId: 'system-user',
          senderRole: 'admin',
          senderName: 'MDG',
          body: '✓ Received — Fire NOC',
          createdAt: '2026-10-12T09:05:00.000Z',
        }),
        conversation: {},
      }),
    );

    expect(await screen.findByText('Received')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send photo' })).toBeNull();
    expect(statesCalls().length).toBeGreaterThanOrEqual(2);
  });

  it('puts the button on the NEWEST post of a request only — a nudge does not leave two', async () => {
    mount(conversation(undefined), {
      messages: [
        askMessage({ id: 'ask-old', createdAt: '2026-10-11T09:00:00.000Z' }),
        askMessage({ id: 'ask-new', createdAt: '2026-10-12T09:00:00.000Z' }),
      ],
      askStates: () => [open()],
    });
    await screen.findAllByText('Fire NOC');
    expect(await screen.findAllByRole('button', { name: 'Send photo' })).toHaveLength(1);
    const row = screen.getByRole('button', { name: 'Send photo' }).closest('[data-mid]')!;
    expect(row.getAttribute('data-mid')).toBe('ask-new');
    // One call for the one request, however many times it was posted.
    expect(statesCalls()).toHaveLength(1);
    expect(statesCalls()[0]![1]).toEqual({ refs: REF });
  });

  it('batches several requests into one call', async () => {
    mount(conversation(undefined), {
      messages: [
        askMessage({ id: 'a1', ask: { ref: 'doc:a', kind: 'document', title: 'Fire NOC' }, createdAt: '2026-10-12T09:00:00.000Z' }),
        askMessage({ id: 'a2', ask: { ref: 'reg:2026-10-11', kind: 'register', title: 'Register page' }, createdAt: '2026-10-12T09:01:00.000Z' }),
        askMessage({ id: 'a3', ask: { ref: 'kv:k1', kind: 'kavach', title: 'Fire drill photo' }, createdAt: '2026-10-12T09:02:00.000Z' }),
      ],
      askStates: () => [
        { ref: 'doc:a', status: 'open' },
        { ref: 'reg:2026-10-11', status: 'received' },
        { ref: 'kv:k1', status: 'sent' },
      ],
    });
    await screen.findByText('Fire drill photo');
    await screen.findByText('Received');
    expect(statesCalls()).toHaveLength(1);
    // Newest request first, as the hook asks for them.
    expect(String((statesCalls()[0]![1] as { refs: string }).refs).split(',').sort()).toEqual([
      'doc:a',
      'kv:k1',
      'reg:2026-10-11',
    ]);
    expect(screen.getAllByRole('button', { name: 'Send photo' })).toHaveLength(1);
    expect(screen.getByText('Sent — MDG is checking')).toBeInTheDocument();
  });
});

describe('ChatPage — "Show in chat" from the gallery', () => {
  it('scrolls to the message the gallery named, once the thread is on screen', async () => {
    const calls: Element[] = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      calls.push(this);
    });
    h.api.get.mockImplementation((path: string) => {
      if (path === '/v1/conversations/mine') return Promise.resolve([conversation(undefined)]);
      if (path === `/v1/conversations/${CONVERSATION_ID}/messages`) return Promise.resolve(history);
      return Promise.resolve([]);
    });
    const qc = makeTestQueryClient();
    const view = render(
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <MemoryRouter
            initialEntries={[
              { pathname: `/chat/${CONVERSATION_ID}`, state: { jumpToMessageId: 'q' } },
            ]}
          >
            <Routes>
              <Route path="/chat/:id" element={<ChatPage />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
    await screen.findByText('Mera credit limit kab badhega?');
    await waitFor(() =>
      expect(calls).toContain(view.container.querySelector('[data-mid="q"]')),
    );
  });
});

describe('ChatPage — a sentence another screen typed for the dealer (a report\'s "Order now")', () => {
  function openWith(state: unknown) {
    h.api.get.mockImplementation((path: string) => {
      if (path === '/v1/conversations/mine') return Promise.resolve([conversation(undefined)]);
      if (path === `/v1/conversations/${CONVERSATION_ID}/messages`) return Promise.resolve(history);
      return Promise.resolve([]);
    });
    return render(
      <QueryClientProvider client={makeTestQueryClient()}>
        <ToastProvider>
          <MemoryRouter initialEntries={[{ pathname: `/chat/${CONVERSATION_ID}`, state }]}>
            <Routes>
              <Route path="/chat/:id" element={<ChatPage />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
  }

  it('puts it in the message box and sends nothing', async () => {
    openWith({ draftText: 'Please place an order for Diesel 8,000 L' });
    await waitFor(() => expect(h.composer?.initialText).toBe('Please place an order for Diesel 8,000 L'));
    expect(h.api.post).not.toHaveBeenCalled();
  });

  it('leaves the box alone when nothing was typed for it', async () => {
    openWith(null);
    await screen.findByText('Mera credit limit kab badhega?');
    expect(h.composer?.initialText).toBeUndefined();
  });
});

describe('ChatPage — the setup strip', () => {
  const onTheWay = makeSetupView({
    stage: 'billing',
    strip: makeStrip(['done', 'current', 'todo', 'todo', 'todo']),
  });
  const setupCalls = () => h.api.get.mock.calls.filter(([p]) => p === '/v1/me/setup');
  const strip = () => document.querySelector('[data-setup-strip]');
  const list = () => document.querySelectorAll('[data-scroller]');

  it('sits between the top bar and the messages in the owner\'s chat with MDG', async () => {
    mount(conversation(undefined), { setup: onTheWay });
    await screen.findByText('Fill in the name and address for your bill');
    const bar = screen.getByRole('button', { name: 'More options' });
    const scroller = list()[0]!;
    expect(bar.compareDocumentPosition(strip()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(strip()!.compareDocumentPosition(scroller) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(list()).toHaveLength(1);
  });

  it('takes no room for an outlet that is not in onboarding', async () => {
    mount(conversation(undefined));
    await screen.findByText('Mera credit limit kab badhega?');
    await waitFor(() => expect(setupCalls()).toHaveLength(1));
    expect(strip()).toBeNull();
  });

  it('is not in the managers\' group chat, and does not even ask there', async () => {
    mount(conversation(undefined, { kind: 'manager' }), { setup: onTheWay });
    await screen.findByText('Mera credit limit kab badhega?');
    await Promise.resolve();
    expect(strip()).toBeNull();
    expect(setupCalls()).toHaveLength(0);
  });

  // The strip steps aside while messages are picked or searched, and the thread
  // must come out of that exactly as it went in: one list, not two.
  it('steps aside while a message is selected, and comes back with one list, not two', async () => {
    mount(conversation(undefined), { setup: onTheWay });
    await screen.findByText('Fill in the name and address for your bill');
    const bubble = screen.getByText('Mera credit limit kab badhega?').closest('.bg-wa-in, .bg-wa-out')!;
    fireEvent.pointerDown(bubble, { pointerId: 1, clientX: 5, clientY: 5 });
    await act(async () => {
      await new Promise((r) => setTimeout(r, LONG_PRESS_MS + 60));
    });
    fireEvent.pointerUp(bubble, { pointerId: 1, clientX: 5, clientY: 5 });
    // The long-press swallows the click its own release makes, for a moment.
    await act(async () => {
      await new Promise((r) => setTimeout(r, GHOST_CLICK_GRACE_MS + 40));
    });
    const clear = await screen.findByRole('button', { name: 'Clear selection' });
    expect(strip()).toBeNull();
    expect(list()).toHaveLength(1);
    fireEvent.click(clear);
    await waitFor(() => expect(strip()).not.toBeNull());
    expect(list()).toHaveLength(1);
    expect(document.querySelectorAll('[data-mid="q"]')).toHaveLength(1);
  });

  it('steps aside while searching, and comes back when the search closes', async () => {
    mount(conversation(undefined), { setup: onTheWay });
    await screen.findByText('Fill in the name and address for your bill');
    fireEvent.click(await screen.findByRole('button', { name: 'More options' }));
    fireEvent.click(within(screen.getByRole('menu')).getByText('Search'));
    await screen.findByRole('searchbox');
    expect(strip()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(strip()).not.toBeNull());
    expect(list()).toHaveLength(1);
  });

  it('a card MDG posted in the thread draws from the outlet, under its words', async () => {
    mount(conversation(undefined), {
      setup: onTheWay,
      messages: [
        makeMessage({
          id: 'card',
          conversationId: CONVERSATION_ID,
          senderId: 'system-user',
          senderRole: 'admin',
          system: true,
          body: 'To begin, fill in your bill details.',
          setupCard: { card: 'billing' },
          createdAt: '2026-10-12T09:00:00.000Z',
        }),
      ],
    });
    await screen.findByText('To begin, fill in your bill details.');
    // Both: the strip above, the card in its bubble — one question to the server.
    expect(await screen.findByLabelText('Name on the bill')).toBeInTheDocument();
    expect(setupCalls()).toHaveLength(1);
  });

  it('an old "which services?" card is not in the thread at all: no words, no card', async () => {
    mount(conversation(undefined), {
      setup: onTheWay,
      messages: [
        makeMessage({
          id: 'old-card',
          conversationId: CONVERSATION_ID,
          senderId: 'system-user',
          senderRole: 'admin',
          system: true,
          body: 'Which services would you like?',
          setupCard: { card: 'services' },
          createdAt: '2026-10-12T09:00:00.000Z',
        }),
        makeMessage({
          id: 'after',
          conversationId: CONVERSATION_ID,
          senderId: 'system-user',
          senderRole: 'admin',
          system: true,
          body: 'To begin, fill in your bill details.',
          setupCard: { card: 'billing' },
          createdAt: '2026-10-12T09:05:00.000Z',
        }),
      ],
    });
    await screen.findByText('To begin, fill in your bill details.');
    expect(await screen.findByLabelText('Name on the bill')).toBeInTheDocument();
    expect(screen.queryByText('Which services would you like?')).toBeNull();
    expect(document.querySelectorAll('[data-setup-card]')).toHaveLength(1);
    expect(screen.queryByRole('checkbox', { name: /Daily Sales Report/ })).toBeNull();
  });
});

describe('ChatPage — telling the phone which chat is open', () => {
  let postMessage: ReturnType<typeof vi.fn>;
  const posted = () => postMessage.mock.calls.map(([raw]) => JSON.parse(raw as string));

  beforeEach(() => {
    postMessage = vi.fn();
    (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView = { postMessage };
  });
  afterEach(() => {
    delete (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView;
  });

  it('says so when a conversation is shown, so the phone clears its notifications', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(posted()).toEqual([{ type: 'chat:open', conversationId: 'c1' }]);
  });

  it('says so again when the dealer leaves it, so notifications may show', async () => {
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    fireEvent.click(screen.getByRole('button', { name: 'Chat info' }));
    expect(await screen.findByText('INFO PAGE')).toBeInTheDocument();
    expect(posted().map((m) => m.type)).toEqual(['chat:open', 'chat:close']);
  });

  it('closes when the page goes away altogether', async () => {
    const view = mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    view.unmount();
    expect(posted().at(-1)).toEqual({ type: 'chat:close' });
  });

  it('closes the first chat and opens the second when the id changes', async () => {
    let navigate!: NavigateFunction;
    function Probe() {
      navigate = useNavigate();
      return null;
    }
    h.api.get.mockImplementation(() => Promise.resolve([]));
    renderWithProviders(
      <>
        <Probe />
        <Harness />
      </>,
      { route: '/chat/c1' },
    );
    act(() => navigate('/chat/c2'));
    // Let the queries of both screens answer before the page is torn down.
    await act(async () => {});
    expect(posted()).toEqual([
      { type: 'chat:open', conversationId: 'c1' },
      { type: 'chat:close' },
      { type: 'chat:open', conversationId: 'c2' },
    ]);
  });

  it('is silent in a plain browser', async () => {
    delete (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView;
    mount(conversation(undefined));
    await screen.findByText('Ye MDG team ko bhej diya hai.');
    expect(postMessage).not.toHaveBeenCalled();
  });
});
