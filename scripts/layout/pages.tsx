/**
 * The app's own screens with sample data, for before/after pictures (&view=page&name=…). A pretend server answers the
 * screens' requests from PAGE_API; any request it has no answer for is logged as "[mock] GET /path" and gets a 404.
 */
import * as React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { ChatInfoPage } from '@/pages/ChatInfoPage';
import { DarpanReportsPage } from '@/pages/DarpanReportsPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { WelcomePage } from '@/pages/WelcomePage';
import { SettingsProfilePage } from '@/pages/settings/ProfileInfoPage';
import { SettingsTeamPage } from '@/pages/settings/TeamPage';
import { LoginsPage } from '@/features/logins/LoginsPage';
import { useAuthStore } from '@/store/auth';
import { NewPumpRegisterPage } from '@/pages/NewPumpRegisterPage';
import { SwitchToDealerKavachPage } from '@/features/planner/SwitchToDealerKavachPage';
import { DeclarationsBox } from '@/features/chat/Declarations/DeclarationsBox';
import { PlannerHome } from '@/features/planner/PlannerHome';
import { PlannerPlanPage } from '@/features/planner/PlannerPlanPage';
import { ChatMediaPage } from '@/pages/ChatMediaPage';
import { OutletSheet } from '@/features/outlets/OutletSheet';
import { LanguageSheet } from '@/components/LanguageSheet';
import { EditWorkerDialog } from '@/features/staff/EditWorkerDialog';
import { ChatPage } from '@/pages/ChatPage';
import { PdfViewer } from '@/components/PdfViewer';
import { MediaViewer } from '@/features/chat/MediaViewer';
import { MediaSendPreview } from '@/features/chat/MediaSendPreview';
import { MessageInfoSheet } from '@/features/chat/MessageInfoSheet';
import { ReactionsSheet } from '@/features/chat/ReactionsSheet';
import { SdmsResetFlow } from '@/features/chat/SdmsResetFlow';
import { MessageList } from '@/features/chat/MessageList';
import { WhatsNewVideo } from '@/features/whatsNew/WhatsNewVideo';
import { CHATBITS } from './pageData';
import { BatteryGuideSheet } from '@/features/push/BatteryGuide';
import { PushNotice } from '@/features/push/PushNotice';
import { usePushStore } from '@/store/push';
import { OfflinePage } from '@/features/network/OfflinePage';
import { ChatSelectionBar } from '@/features/chat/ChatBars';
import { ChooseLanguageScreen } from '@/components/ChooseLanguageScreen';
import { PhotoConfirmSheet } from '@/features/today/PhotoConfirmSheet';
import { ChunkErrorBoundary } from '@/components/ChunkErrorBoundary';
import { SetupSummary } from '@/features/today/SetupSummary';
import { MicExplainerSheet, MicStatusStrip, VoiceReviewBar } from '@/features/chat/VoiceNoteParts';
import { StaffPage } from '@/pages/StaffPage';
import { MockDrillBox } from '@/features/chat/MockDrill/MockDrillBox';
import { DsrMonthTotalCard } from '@/features/dsrMonthTotal/DsrMonthTotalCard';
import { ReportsPage } from '@/pages/ReportsPage';
import { KavachPage } from '@/pages/KavachPage';
import { HelpVideosPage } from '@/features/help/HelpVideosPage';
import { ChatListPage } from '@/pages/ChatListPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SettingsAccountPage } from '@/pages/settings/AccountPage';
import { SetupJourneyCard } from '@/features/setup/SetupJourneyCard';
import { makeSetupView, makeStrip } from '@/test/setupFixtures';
import { PaymentDetailPage } from '@/features/payments/PaymentDetailPage';
import { PaymentsPage } from '@/features/payments/PaymentsPage';
import { AutopayPage } from '@/features/autopay/AutopayPage';
import { YourVideosCard } from '@/features/yourVideos/YourVideosCard';
import { MobileRequest } from '@/features/chat/MobileRequest';
import { SignLetterOpen } from '@/features/chat/SignLetterAsk';
import { OutletDetailsCard } from '@/features/outletDetails/OutletDetailsCard';
import { DarpanEntryForm } from '@/features/chat/DarpanEntryForm';
import { ComplaintBox } from '@/features/chat/Complaints/ComplaintBox';
import { WorkPermitBox } from '@/features/chat/WorkPermits/WorkPermitBox';

import { PAGE_API, SAMPLE_USER } from './pageData';

const LETTER = { id: 'm1', attachments: [{ kind: 'file', contentType: 'application/pdf', filename: 'letter.pdf', storageKey: 'k1' }], ask: { variant: 'sign-letter' } };

function WithPerson({ children }: { children: React.ReactElement }) {
  React.useState(() => useAuthStore.setState((st) => ({ user: { ...(st.user as object), personId: 'p1' } as never })));
  return children;
}

function Boom(): React.ReactElement {
  throw new Error('Failed to fetch dynamically imported module');
}

function PushOffDemo() {
  React.useState(() => usePushStore.setState({ pushState: 'off', canAskAgain: true } as never));
  return <div style={{ paddingTop: 80 }}><PushNotice /></div>;
}

function ChatBits({ up }: { up?: boolean }) {
  React.useEffect(() => {
    if (!up) return;
    const id = window.setTimeout(() => {
      const el = [...document.querySelectorAll<HTMLElement>('*')].find((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY));
      el?.scrollBy(0, -900);
    }, 1500);
    return () => window.clearTimeout(id);
  }, [up]);
  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <MessageList mobile messages={CHATBITS as never} currentUserId="u1" conversationId="conv1" typing={{ active: true, userName: "MDG" }} />
    </div>
  );
}

const PAGES: Record<string, { at: string; path: string; element: React.ReactElement; signedIn: boolean; planner?: boolean }> = {
  welcome: { at: '/welcome', path: '/welcome', element: <WelcomePage />, signedIn: false },
  login: { at: '/login', path: '/login', element: <LoginPage />, signedIn: false },
  register: { at: '/register', path: '/register', element: <RegisterPage />, signedIn: false },
  team: { at: '/settings/team', path: '/settings/team', element: <SettingsTeamPage />, signedIn: true },
  profile: { at: '/settings/profile', path: '/settings/profile', element: <SettingsProfilePage />, signedIn: true },
  chatinfo: { at: '/chat/conv1/info', path: '/chat/:id/info', element: <ChatInfoPage />, signedIn: true },
  logins: { at: '/settings/logins', path: '/settings/logins', element: <LoginsPage />, signedIn: true },
  permit: { at: '/chat', path: '/chat', element: <SheetStack>{['p1', 'p2', 'p3'].map((id) => <WorkPermitBox key={id} permitId={id} messageId={`m-${id}`} />)}</SheetStack>, signedIn: true },
  complaint: { at: '/chat', path: '/chat', element: <SheetStack>{['c1', 'c2'].map((id) => <ComplaintBox key={id} complaintId={id} messageId={`m-${id}`} />)}</SheetStack>, signedIn: true },
  darpanform: { at: '/chat', path: '/chat', element: <SheetStack><DarpanEntryForm messageId="m1" onSubmit={() => undefined} /></SheetStack>, signedIn: true },
  letter: { at: '/chat', path: '/chat', element: <SheetStack><MobileRequest title="Letter to sign" art="letter-sign"><SignLetterOpen message={LETTER as never} source={{ conversationId: 'conv1', messageId: 'm1' }} /></MobileRequest></SheetStack>, signedIn: true },
  outlet: { at: '/chat', path: '/chat', element: <SheetStack><MobileRequest title="Outlet details" art="outlet-pin"><OutletDetailsCard /></MobileRequest></SheetStack>, signedIn: true },
  videos: { at: '/chat', path: '/chat', element: <SheetStack><YourVideosCard /></SheetStack>, signedIn: true },
  bills: { at: '/payments', path: '/payments', element: <PaymentsPage />, signedIn: true },
  billdue: { at: '/payments/b1', path: '/payments/:id', element: <PaymentDetailPage />, signedIn: true },
  billpaid: { at: '/payments/b3', path: '/payments/:id', element: <PaymentDetailPage />, signedIn: true },
  autopay: { at: '/autopay', path: '/autopay', element: <AutopayPage />, signedIn: true },
  setupbill: { at: '/chat', path: '/chat', element: <SheetStack><SetupJourneyCard view={makeSetupView()} /></SheetStack>, signedIn: true },
  setupco: { at: '/chat', path: '/chat', element: <SheetStack><SetupJourneyCard view={makeSetupView({ stage: 'company', company: null, strip: makeStrip(['current', 'todo', 'todo', 'todo', 'todo']) })} /></SheetStack>, signedIn: true },
  settings: { at: '/settings', path: '/settings', element: <SettingsPage />, signedIn: true },
  account: { at: '/settings/account', path: '/settings/account', element: <SettingsAccountPage />, signedIn: true },
  chats: { at: '/chats', path: '/chats', element: <ChatListPage />, signedIn: true },
  help: { at: '/settings/help', path: '/settings/help', element: <HelpVideosPage />, signedIn: true },
  kavach: { at: '/kavach', path: '/kavach', element: <KavachPage />, signedIn: true },
  reports: { at: '/reports', path: '/reports', element: <ReportsPage />, signedIn: true },
  totals: { at: '/chat', path: '/chat', element: <SheetStack><MobileRequest title="Monthly sales totals" art="totals-hero"><DsrMonthTotalCard /></MobileRequest></SheetStack>, signedIn: true },
  drill: { at: '/chat', path: '/chat', element: <SheetStack><MobileRequest title="Mock drill report" art="drill-hero"><MockDrillBox /></MobileRequest></SheetStack>, signedIn: true },
  warriors: { at: '/staff', path: '/staff', element: <StaffPage />, signedIn: true },
  newpump: { at: '/new-pump', path: '/new-pump', element: <NewPumpRegisterPage />, signedIn: false },
  switch: { at: '/switch', path: '/switch', element: <SwitchToDealerKavachPage />, signedIn: true, planner: true },
  washroom: { at: '/chat', path: '/chat', element: <SheetStack><MobileRequest title="Washroom cleanliness" art="washroom-hero"><DeclarationsBox /></MobileRequest></SheetStack>, signedIn: true },
  plannerhome: { at: '/', path: '/', element: <PlannerHome />, signedIn: true, planner: true },
  plannerplan: { at: '/settings/new-pump-guide', path: '/settings/new-pump-guide', element: <PlannerPlanPage />, signedIn: true, planner: true },
  media: { at: '/chat/conv1/media', path: '/chat/:id/media', element: <ChatMediaPage />, signedIn: true },
  outletsheet: { at: '/', path: '/', element: <WithPerson><OutletSheet onClose={() => {}} /></WithPerson>, signedIn: true },
  langsheet: { at: '/', path: '/', element: <LanguageSheet onClose={() => {}} />, signedIn: true },
  editwarrior: { at: '/staff', path: '/staff', element: <EditWorkerDialog dealerId="d1" employee={{ id: 'e1', dealerId: 'd1', name: 'Sam Example', designation: 'Attendant', phone: '9000000003', status: 'ACTIVE', createdByUserId: 'u1', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', pointsInWindow: 13, totalPoints: 120, leaveDaysInWindow: 0, onLeaveToday: false }} onClose={() => {}} />, signedIn: true },
  thread: { at: '/chat/conv1', path: '/chat/:id', element: <ChatPage />, signedIn: true },
  pdfview: { at: '/', path: '/', element: <PdfViewer title="example-test-record.pdf" load={() => fetch('data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUiA1IDAgUl0gL0NvdW50IDIgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA0MjAgNTk1XSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA3IDAgUiA+PiA+PiAvQ29udGVudHMgNCAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCAxMzggPj4Kc3RyZWFtCkJUIC9GMSAyMCBUZiA0MCA1MjAgVGQgKEZJQ1RJT05BTCBERUFMRVIgS0FWQUNIIFJFQ09SRCkgVGogRVQgQlQgL0YxIDExIFRmIDQwIDQ5NSBUZCAoU2FtcGxlIGF0dGFjaG1lbnQgZm9yIHByb2R1Y3QgZGlzY292ZXJ5IG9ubHkuKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCjUgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA0MjAgNTk1XSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA3IDAgUiA+PiA+PiAvQ29udGVudHMgNiAwIFIgPj4KZW5kb2JqCjYgMCBvYmoKPDwgL0xlbmd0aCA5NyA+PgpzdHJlYW0KQlQgL0YxIDIwIFRmIDQwIDUyMCBUZCAoUEFHRSBUV08pIFRqIEVUIEJUIC9GMSAxMSBUZiA0MCA0OTUgVGQgKFNlY29uZCBwYWdlIG9mIHRoZSBzYW1wbGUuKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCjcgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhLUJvbGQgPj4KZW5kb2JqCnhyZWYKMCA4CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMjEgMDAwMDAgbiAKMDAwMDAwMDI0NyAwMDAwMCBuIAowMDAwMDAwNDM2IDAwMDAwIG4gCjAwMDAwMDA1NjIgMDAwMDAgbiAKMDAwMDAwMDcwOSAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDggL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjc4NAolJUVPRg==').then((r) => r.arrayBuffer())} onSave={() => {}} onClose={() => {}} />, signedIn: true },
  photoview: { at: '/', path: '/', element: <MediaViewer items={[{ key: 'p1', attachment: { storageKey: 'p1', filename: 'first.png', contentType: 'image/svg+xml', size: 2048, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iNTYwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjU2MCIgZmlsbD0iIzIyMzQ2YSIvPjxyZWN0IHg9IjYwIiB5PSI2MCIgd2lkdGg9IjY4MCIgaGVpZ2h0PSI0NDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI0Ii8+PHJlY3QgeD0iMTEwIiB5PSIxNDAiIHdpZHRoPSI1MjAiIGhlaWdodD0iMTgiIGZpbGw9IiNmZmYiLz48cmVjdCB4PSIxMTAiIHk9IjIwMCIgd2lkdGg9IjQ2MCIgaGVpZ2h0PSIxOCIgZmlsbD0iI2NmZDhmZiIvPjxyZWN0IHg9IjExMCIgeT0iMjYwIiB3aWR0aD0iNTAwIiBoZWlnaHQ9IjE4IiBmaWxsPSIjZmZmIi8+PHJlY3QgeD0iMTEwIiB5PSIzMjAiIHdpZHRoPSIzODAiIGhlaWdodD0iMTgiIGZpbGw9IiNjZmQ4ZmYiLz48L3N2Zz4=' }, source: { messageId: 'p1', conversationId: 'conv1' } as never, senderLabel: 'MDG', createdAt: '2026-12-12T05:00:00.000Z' },{ key: 'p2', attachment: { storageKey: 'p2', filename: 'second.png', contentType: 'image/svg+xml', size: 2048, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iNTYwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjU2MCIgZmlsbD0iIzFmNWM1NSIvPjxyZWN0IHg9IjYwIiB5PSI2MCIgd2lkdGg9IjY4MCIgaGVpZ2h0PSI0NDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI0Ii8+PHJlY3QgeD0iMTEwIiB5PSIyMDAiIHdpZHRoPSI1NjAiIGhlaWdodD0iMTgiIGZpbGw9IiNhZWYwZDQiLz48cmVjdCB4PSIxMTAiIHk9IjI3MCIgd2lkdGg9IjM4MCIgaGVpZ2h0PSIxOCIgZmlsbD0iI2U5Y2Y4ZSIvPjwvc3ZnPg==' }, source: { messageId: 'p2', conversationId: 'conv1' } as never, senderLabel: 'MDG', createdAt: '2026-12-12T05:00:00.000Z' }]} initialKey="p2" onClose={() => {}} onDownload={() => {}} />, signedIn: true },
  sendpreview: { at: '/', path: '/', element: <MediaSendPreview items={[{ id: 's1', file: new File([''], 'tank-reading.jpg', { type: 'image/jpeg' }), kind: 'image', contentType: 'image/jpeg', previewUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MDAiIGhlaWdodD0iNjAwIj48cmVjdCB3aWR0aD0iNjAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iI2M5ZDZlOCIvPjxjaXJjbGUgY3g9IjMwMCIgY3k9IjMwMCIgcj0iMTkwIiBmaWxsPSIjM2I1ZThjIi8+PHJlY3QgeD0iMTkwIiB5PSIyNTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iMTAwIiByeD0iMTIiIGZpbGw9IiNlZWYyZjYiLz48dGV4dCB4PSIzMDAiIHk9IjMxOCIgZm9udC1zaXplPSI1NiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmaWxsPSIjMjIyIj4xMjU0NyBMPC90ZXh0Pjwvc3ZnPg==' }] as never} onClose={() => {}} onRemove={() => {}} onAddMore={() => {}} onSend={() => {}} />, signedIn: true },
  msginfo: { at: '/', path: '/', element: <MessageInfoSheet message={{ id: 'i1', conversationId: 'conv1', senderId: 'u1', senderRole: 'dealer-owner', body: 'Thanks. Please check the diesel variation.', createdAt: '2026-12-14T04:10:00.000Z', updatedAt: '2026-12-14T04:10:00.000Z', attachments: [], readBy: ['u1', 'mdg'], deliveredTo: ['mdg'], reactions: [{ emoji: '👍', userIds: ['mdg'] }] } as never} conversation={{ id: 'conv1', dealerId: 'd1', kind: 'owner', title: 'Owner chat', participants: [] } as never} onClose={() => {}} />, signedIn: true },
  reactions: { at: '/', path: '/', element: <ReactionsSheet message={{ id: 'i1', conversationId: 'conv1', senderId: 'u1', senderRole: 'dealer-owner', body: 'Thanks. Please check the diesel variation.', createdAt: '2026-12-14T04:10:00.000Z', updatedAt: '2026-12-14T04:10:00.000Z', attachments: [], readBy: ['u1', 'mdg'], deliveredTo: ['mdg'], reactions: [{ emoji: '👍', userIds: ['mdg'] }] } as never} conversation={{ id: 'conv1', dealerId: 'd1', kind: 'owner', title: 'Owner chat', participants: [] } as never} currentUserId="u1" onToggleReaction={() => {}} onClose={() => {}} />, signedIn: true },
  sdmsreset: { at: '/', path: '/', element: <SdmsResetFlow initial={{ id: 'r1', state: 'otp_sent', sentTo: '98XXXXXX21', expiresAt: '2026-12-15T12:10:00.000Z', retry: null } as never} onClose={() => {}} onDone={() => {}} />, signedIn: true },
  battery: { at: '/', path: '/', element: <BatteryGuideSheet onClose={() => {}} />, signedIn: true },
  pushoff: { at: '/', path: '/', element: <PushOffDemo />, signedIn: true },
  offline: { at: '/', path: '/', element: <OfflinePage />, signedIn: true },
  selectbar: { at: '/', path: '/', element: <div style={{ paddingTop: 0 }}><ChatSelectionBar count={1} onClear={() => {}} onReply={() => {}} onCopy={() => {}} onInfo={() => {}} /></div>, signedIn: true },
  langchoose: { at: '/', path: '/', element: <ChooseLanguageScreen />, signedIn: true },
  photoconfirm: { at: '/', path: '/', element: <PhotoConfirmSheet pending={{ item: { file: new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))], 'register-page.png', { type: 'image/png' }), kind: 'image', contentType: 'image/png' }, title: 'Photo of the stock register page', acceptsFile: true } as never} onSend={() => {}} onReplace={() => {}} onClose={() => {}} />, signedIn: true },
  chunkerror: { at: '/', path: '/', element: <ChunkErrorBoundary onReload={() => {}}><Boom /></ChunkErrorBoundary>, signedIn: true },
  thread3: { at: '/chat/conv3', path: '/chat/:id', element: <ChatPage />, signedIn: true },
  setupchat: { at: '/chat/conv1', path: '/chat/:id', element: <ChatPage />, signedIn: true },
  setupsum: { at: '/', path: '/', element: <div style={{ padding: 12 }}><SetupSummary onOpen={() => {}} /></div>, signedIn: true },
  voicereview: { at: '/', path: '/', element: <div style={{ position: 'fixed', insetInline: 0, bottom: 0 }}><VoiceReviewBar clip={{ blob: new Blob([''], { type: 'audio/mp4' }), durationMs: 14000, mimeType: 'audio/mp4', peaks: [0.2,0.5,0.8,0.4,0.7,0.9,0.5,0.3,0.6,0.8,0.4,0.2,0.6,0.7,0.3,0.5,0.8,0.3,0.4,0.6,0.3,0.2,0.5,0.7,0.4,0.3,0.4,0.6,0.4,0.2] } as never} url="" reason="background" onDelete={() => {}} onSend={() => {}} onRecordAgain={() => {}} /></div>, signedIn: true },
  micstrip: { at: '/', path: '/', element: <div style={{ paddingTop: 80 }}><MicStatusStrip title="Microphone is blocked" hint="Allow the microphone for Dealer Kavach to send voice notes." tone="warning" actions={[{ label: 'Open settings', onClick: () => {}, primary: true }, { label: 'Type instead', onClick: () => {} }]} onDismiss={() => {}} /></div>, signedIn: true },
  micsheet: { at: '/', path: '/', element: <MicExplainerSheet onOk={() => {}} onClose={() => {}} />, signedIn: true },
  chatbits: { at: '/', path: '/', element: <ChatBits />, signedIn: true },
  chatjump: { at: '/', path: '/', element: <ChatBits up />, signedIn: true },
  whatsnew: { at: '/', path: '/', element: <WhatsNewVideo videoId="svc_dsr" onStarted={() => {}} onClose={() => {}} />, signedIn: true },
  whatsnewend: { at: '/', path: '/', element: <WhatsNewVideo videoId="svc_dsr" onStarted={() => {}} onClose={() => {}} />, signedIn: true },
  resetstart: { at: '/', path: '/', element: <SdmsResetFlow initial={{ id: 'r1', state: 'starting', sentTo: '98XXXXXX21', expiresAt: '2026-12-15T12:10:00.000Z', retry: null } as never} onClose={() => {}} onDone={() => {}} />, signedIn: true },
  resetdone: { at: '/', path: '/', element: <SdmsResetFlow initial={{ id: 'r1', state: 'done', sentTo: '98XXXXXX21', expiresAt: '2026-12-15T12:10:00.000Z', retry: null } as never} onClose={() => {}} onDone={() => {}} />, signedIn: true },
  resetfail: { at: '/', path: '/', element: <SdmsResetFlow initial={{ id: 'r1', state: 'failed', sentTo: '98XXXXXX21', expiresAt: '2026-12-15T12:10:00.000Z', retry: null } as never} onClose={() => {}} onDone={() => {}} />, signedIn: true },
  thread2: { at: '/chat/conv2', path: '/chat/:id', element: <ChatPage />, signedIn: true },
  darpan: { at: '/darpan', path: '/darpan', element: <DarpanReportsPage />, signedIn: true },
};

/** Chat boxes shown one under another, each in a white bubble, the way the chat shows them. */
function SheetStack({ children }: { children: React.ReactNode }) {
  return <div style={{ display: 'grid', gap: 16, padding: 12, background: '#efeaf8', minHeight: '100vh' }}>
    {React.Children.map(children, (c) => <div style={{ background: '#fff', borderRadius: 16, padding: 10 }}>{c}</div>)}
  </div>;
}

export function pageNames(): string[] {
  return Object.keys(PAGES);
}

function installServer(): void {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, window.location.href);
    const at = url.pathname.indexOf('/v1/');
    if (at < 0) return real(input, init);
    const method = (init?.method ?? 'GET').toUpperCase();
    const key = `${method} ${url.pathname.slice(at)}`;
    const found = Object.entries(PAGE_API).find(([pattern]) => new RegExp(`^${pattern}$`).test(key));
    if (!found) {
      console.warn(`[mock] ${key}`);
      return new Response(JSON.stringify({ ok: false, error: { code: 'NOT_FOUND', message: 'not in the sample' } }), { status: 404, headers: { 'content-type': 'application/json' } });
    }
    const data = typeof found[1] === 'function' ? (found[1] as (u: URL) => unknown)(url) : found[1];
    return new Response(JSON.stringify({ ok: true, data }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

export function pageScreen(name: string): React.ReactElement | null {
  const page = PAGES[name];
  if (!page) return null;
  installServer();
  if (page.signedIn) useAuthStore.setState({ token: 'sample.token.value', user: page.planner ? { ...SAMPLE_USER, dealerStatus: 'PLANNING' } : SAMPLE_USER });
  else useAuthStore.setState({ token: null, user: null });
  return (
    <MemoryRouter initialEntries={[page.at]}>
      <Routes>
        <Route path={page.path} element={page.element} />
        <Route path="*" element={<p>left the page</p>} />
      </Routes>
    </MemoryRouter>
  );
}
