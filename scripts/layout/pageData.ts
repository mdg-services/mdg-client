/** Sample answers for the app screens in pages.tsx, keyed by "METHOD /v1/path" (a regular expression). */
import type { User } from '@dk/shared/types';

export const SAMPLE_USER = {
  id: 'u1', email: 'asha@example.test', name: 'Asha Example', role: 'dealer-owner', dealerId: 'd1', title: 'Owner',
  phone: '9000000001', status: 'ACTIVE', lang: 'en', langChosenAt: '2026-11-01T00:00:00.000Z',
} as unknown as User;

const TEAM = [
  SAMPLE_USER,
  { id: 'u2', email: 'ravi@example.test', name: 'Ravi Example', role: 'dealer-staff', dealerId: 'd1', title: 'Manager', phone: '9000000002', status: 'SUSPENDED' },
];

const LOGINS = {
  rows: [
    { portal: 'sdms', name: 'SDMS', needed: true, status: 'saved', username: 'DLR12345', savedAt: '2026-12-01T05:00:00.000Z', savedBy: 'you', history: [] },
    { portal: 'iras', name: 'IRAS', needed: true, status: 'missing', history: [] },
    { portal: 'wemmis', name: 'eMaaptaul', needed: false, status: 'refused', username: 'BR-778', refusedAt: '2026-12-10T05:00:00.000Z', history: [] },
  ],
};

const DARPAN = [
  { day: '2026-12-12', target: 3, submitted: 1, pending: 1, carried: 1, scheduledFor: '2026-12-12T16:30:00.000Z', sentAt: '2026-12-12T16:31:00.000Z', screenshots: [], entries: [
    { name: 'A. Sample', mobile: '9000000001', status: 'submitted', submittedAt: '2026-12-12T16:31:00.000Z' },
    { name: 'B. Sample', mobile: '9000000002', status: 'pending', submittedAt: null },
    { name: 'C. Sample', mobile: '9000000003', status: 'carried', submittedAt: null },
  ] },
];

const W = (en: string) => ({ en, hi: en, hl: en });
const PERMIT = { title: W('Dispenser repair'), stage: 'request', hasPdf: false, hasLetter: false, canCancel: true, canFinish: false, statusLine: W(''), updatedAt: '2026-12-14T05:00:00.000Z' };
const PERMITS = { permits: [
  { ...PERMIT, id: 'p1', liveMessageId: 'm-p1', screen: 'asking', question: { id: 'q1', field: 'main_work', prompt: W('Which type of work is planned?'), options: [{ id: 'MW_9', label: W('Routine equipment maintenance') }, { id: 'else', label: W('Other work') }] } },
  { ...PERMIT, id: 'p2', liveMessageId: 'm-p2', screen: 'issued', stage: 'issued', number: 'EXAMPLE-WP-120', validTill: '2026-12-15T12:00:00.000Z', hasPdf: true, hasLetter: true, canCancel: false, statusLine: W('Work permit issued for the agreed work.') },
  { ...PERMIT, id: 'p3', liveMessageId: 'm-p3', screen: 'done_ask', stage: 'issued', canCancel: false, canFinish: true },
] };

const ROUTE = (id: string, label: string, hint: string) => ({ id: `route:${id}`, label: W(label), hint: W(hint) });
const COMPLAINT = { route: 'du_stp', routeLabel: W('Dispenser'), title: W('Dispenser complaint'), stage: 'raised', steps: [], statusLine: W(''), canCancel: true, canCheckNow: false, updatedAt: '2026-12-14T05:00:00.000Z' };
const COMPLAINTS = { complaints: [
  { ...COMPLAINT, id: 'c1', liveMessageId: 'm-c1', screen: 'asking', title: W('New complaint'), routeLabel: W('Maintenance'), question: { id: 'q1', field: 'route', prompt: W('What is the problem?'), options: [
    ROUTE('du_stp', 'Dispenser', 'Wrong delivery, nozzle, meter'), ROUTE('eracts', 'Automation', 'ATG, automation screen'), ROUTE('eicts', 'Card machine', 'Swipe machine, paper roll'), ROUTE('efms', 'Other facility', 'Air, water, toilet, canopy'),
  ] } },
  { ...COMPLAINT, id: 'c2', liveMessageId: 'm-c2', screen: 'tracking', number: 'CMP-2026-045', statusLine: W('Engineer will visit today at 2:30 pm.'), engineer: { name: 'R. Sample', phone: '9000000004', etaHours: 4 }, steps: [
    { key: 'filed', label: W('Raised'), state: 'done', at: '2026-12-12T05:20:00.000Z' },
    { key: 'assigned', label: W('Assigned'), state: 'done', at: '2026-12-12T06:45:00.000Z' },
    { key: 'fixed', label: W('Engineer visit'), state: 'current', at: '2026-12-14T09:00:00.000Z' },
    { key: 'closed', label: W('Fixed'), state: 'todo' },
  ] },
] };

const ANS = (value: string) => ({ value, savedAt: null, savedVia: null, savedByName: null, suggested: null });
const OUTLET = { title: W('Outlet details'), intro: W('Please confirm these details.'), complete: false, canEdit: true, questions: [
  { id: 'outlet_name', kind: 'text', label: W('Name'), required: true, answer: ANS('ABC Petrol Pump') },
  { id: 'address', kind: 'text', label: W('Address'), required: true, answer: ANS('NH-48, Village Rajpur') },
  { id: 'sap_code', kind: 'text', label: W('SAP code'), required: true, answer: ANS('10045678') },
  { id: 'oil_company', kind: 'text', label: W('Oil company'), required: true, answer: ANS('IOCL') },
] };

const VIDEO = (id: string, en: string, service: string, watched: boolean) => ({ id, title: W(en), summary: W(''), durationMs: 48_000, service, examples: [], watched, watchedAt: watched ? '2026-12-13T05:00:00.000Z' : null, posterUrl: null });
const VIDEOS = { mine: [VIDEO('svc_dsr', 'How to read daily sales', 'dsr-report', false)], more: [VIDEO('svc_getting_started', 'Getting started', 'kavach', true)] };

export const PAGE_API: Record<string, unknown> = {
  'GET /v1/me/your-videos': VIDEOS,
  'GET /v1/me/outlet-details': OUTLET,
  'GET /v1/me/complaints': COMPLAINTS,
  'GET /v1/me/work-permits': PERMITS,
  'GET /v1/dealers/d1/users': TEAM,
  'GET /v1/me/darpan/reports': DARPAN,
  'GET /v1/me/logins': LOGINS,
  'GET /v1/conversations/mine': [{ id: 'conv1', dealerId: 'd1', kind: 'owner', title: 'Owner chat', participants: [], unreadCount: 0, lastMessageAt: '2026-12-14T05:00:00.000Z' }],
  'GET /v1/conversations/conv1/media': [],
};
