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
    return new Response(JSON.stringify({ ok: true, data: found[1] }), { status: 200, headers: { 'content-type': 'application/json' } });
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
