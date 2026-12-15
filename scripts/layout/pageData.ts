/** Sample answers for the app screens in pages.tsx, keyed by "METHOD /v1/path" (a regular expression). */
import type { User } from '@dk/shared/types';
import { makeCollecting, makeMockDrillDependent } from '@/test/mockDrillFixtures';
import { makeCollect } from '@/test/declarationsFixtures';
import { kItem, kView } from '@/features/kavach/kavachFixtures';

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

const BILL = { title: 'Monthly service', purpose: 'subscription', note: null, amountPaise: 354000, currency: 'INR', createdAt: '2026-12-01T05:00:00.000Z', paidAt: null, method: null, razorpayPaymentId: null, refundedPaise: 0, lastFailure: null, invoice: null, creditNotes: [], autopayOn: null, waitingForAutopayApproval: false };
const BILLS = [
  { ...BILL, id: 'b1', number: 'EXAMPLE-DUE', status: 'due', dueDate: '2026-12-14' },
  { ...BILL, id: 'b2', number: 'EXAMPLE-PENDING', status: 'processing', dueDate: '2026-12-14' },
  { ...BILL, id: 'b3', number: 'EXAMPLE-PAID', status: 'paid', dueDate: '2026-12-10', paidAt: '2026-12-10T04:00:00.000Z', method: 'upi', razorpayPaymentId: 'pay_EXAMPLE' },
];
const AUTOPAY = { autopay: { state: 'on', outletCode: '1E', amountPaise: 354000, nextDebitOn: '2026-12-20', paidThrough: '2026-12-19', debitInProgress: false, stoppedAt: null, firstMonthRefundable: false, refundAskedAt: null } };

const GUIDE = (id: string, en: string, sum: string, ms: number) => ({ id, title: W(en), summary: W(sum), durationMs: ms, service: null, available: true, posterUrl: null, langs: ['en'] });
const GUIDES = [GUIDE('svc_dsr', 'How to read daily sales', 'Look at the day and the volumes.', 8000), GUIDE('start', 'Getting started', 'Introductory guide.', 8000), GUIDE('pay', 'Payments and receipts', 'Bills and receipts.', 11000)];
const PLAY = { id: 'svc_dsr', title: W('How to read daily sales'), url: '', durationMs: 8000, startSec: 0, chapters: [{ startSec: 0, label: W('Sales overview') }, { startSec: 3, label: W('Read the date') }, { startSec: 5, label: W('Check the volumes') }] };

const KAVACH = kView({ now: [
  kItem({ checkId: 'k1', code: 'fire-equipment-register', titleEn: 'Fire equipment register', late: true, dueAt: '2026-12-11T11:00:00.000Z' }),
  kItem({ checkId: 'k2', code: 'forecourt-photo', titleEn: 'Forecourt photo', state: 'sent_back', dueAt: '2026-12-14T11:00:00.000Z' }),
  kItem({ checkId: 'k3', code: 'safety-equipment-photo', titleEn: 'Safety equipment photograph', dueAt: '2026-12-16T11:00:00.000Z' }),
], waiting: [kItem({ checkId: 'k4', code: 'canopy-lights', titleEn: 'Canopy lights photo', state: 'sent', sentAt: '2026-12-14T06:00:00.000Z' })],
done: [kItem({ checkId: 'k5', code: 'fire-extinguisher-refill', titleEn: 'Fire extinguisher refill', state: 'done', validUntil: '2027-03-14T00:00:00.000Z' })],
upcoming: [kItem({ checkId: 'k6', code: 'safety-audit', titleEn: 'Safety audit papers', state: 'done', opensAt: '2026-12-20T00:00:00.000Z' })] });

const EMP = (id: string, name: string, pts: number) => ({ id, dealerId: 'd1', name, designation: 'Attendant', status: 'ACTIVE', createdByUserId: 'u1', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', pointsInWindow: pts, totalPoints: pts * 9, leaveDaysInWindow: 0, onLeaveToday: false });
const WORK = (code: string, en: string, points: number) => ({ code, srNo: 1, labelEn: en, labelHi: en, points, distribution: 'each', pricingMode: 'fixed', domain: 'forecourt', requiresApproval: false, active: true, source: 'default' });

const PLANNER = { active: true, paidThrough: '2026-12-30', bill: { state: 'paid', amountPaise: 23482, autopay: false }, resendInApp: false, freeOffer: false, feeRemoved: false, priceBeforeGstPaise: 19900, priceTotalPaise: 23482, stateCode: 'HR', district: 'Karnal', oilCompany: 'iocl', stage: 'exploring', questionsToday: 0, convertedAt: null };
const MEDIA = (i: number, name: string) => ({ messageId: `m${i}`, senderId: 'mdg', createdAt: '2026-12-12T06:00:00.000Z', attachment: { storageKey: `k${i}`, filename: name, contentType: 'image/png', size: 2048, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzFmNWM1NSIvPjxyZWN0IHg9IjQwIiB5PSI0MCIgd2lkdGg9IjMyMCIgaGVpZ2h0PSIyMjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI0Ii8+PHJlY3QgeD0iNzAiIHk9IjExMCIgd2lkdGg9IjI2MCIgaGVpZ2h0PSIxNCIgZmlsbD0iI2FlZjBkNCIvPjxyZWN0IHg9IjcwIiB5PSIxNTAiIHdpZHRoPSIxODAiIGhlaWdodD0iMTQiIGZpbGw9IiNlOWNmOGUiLz48L3N2Zz4=' } });
const DOC = (i: number, name: string, size: number) => ({ messageId: `d${i}`, senderId: 'mdg', createdAt: '2026-12-1'+i+'T06:00:00.000Z', attachment: { storageKey: `dk${i}`, filename: name, contentType: 'application/pdf', size, kind: 'document', pageCount: 2 } });
const LINK = (i: number, url: string, words: string) => ({ messageId: `l${i}`, senderId: 'mdg', createdAt: '2026-12-1'+i+'T06:00:00.000Z', urls: [url], bodySnippet: words });

const MSG = (id: string, mine: boolean, body: string, at: string) => ({ id, conversationId: 'conv1', senderId: mine ? 'u1' : 'mdg', senderRole: mine ? 'dealer-owner' : 'admin', body, createdAt: at, updatedAt: at, attachments: [], readBy: [], deliveredTo: [] });

const SETUP = { active: true, stage: 'payment', waitingOn: 'dealer', strip: [{ step: 'company', state: 'done' }, { step: 'billing', state: 'done' }, { step: 'payment', state: 'current' }, { step: 'logins', state: 'todo' }, { step: 'start', state: 'todo' }], company: 'iocl', companySavedBy: 'dealer', billing: null, billingSavedBy: null, billingPrefill: { name: null, stateCode: null, gstin: null }, payment: { state: 'sent', amountPaise: 354000, dueOn: '2026-12-19', paidOn: null, paymentId: 'p1', resend: { inApp: true, nextAt: null, sms: false } }, loginsNeeded: ['sdms', 'iras'], inspectionReportOwed: false, canEdit: true };

export const CHATBITS = [
  { ...MSG('b1', true, 'Please send photos of the new dispenser.', '2026-12-14T03:20:00.000Z') },
  { ...MSG('b2', false, 'Here are the photos from today’s visit.', '2026-12-14T03:30:00.000Z'), attachments: [{ storageKey: 'al0', filename: 'photo0.png', contentType: 'image/png', size: 120000, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iODAwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjgwMCIgZmlsbD0iI2NmZDllYSIvPjxyZWN0IHg9IjIwMCIgeT0iMjIwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjM2MCIgcng9IjIwIiBmaWxsPSIjZjZmMmU2Ii8+PHJlY3QgeD0iMjUwIiB5PSIyOTAiIHdpZHRoPSIzMDAiIGhlaWdodD0iMjAiIGZpbGw9IiMyYTRkOTYiLz48cmVjdCB4PSIyNTAiIHk9IjM1MCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSIxMiIgZmlsbD0iIzlhYThjOCIvPjxyZWN0IHg9IjI1MCIgeT0iNDAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEyIiBmaWxsPSIjOWFhOGM4Ii8+PHJlY3QgeD0iMjUwIiB5PSI0NTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iMTIiIGZpbGw9IiM5YWE4YzgiLz48L3N2Zz4=' }, { storageKey: 'al1', filename: 'photo1.png', contentType: 'image/png', size: 120000, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iODAwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjgwMCIgZmlsbD0iI2Q4ZThkZCIvPjxyZWN0IHg9IjIwMCIgeT0iMjIwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjM2MCIgcng9IjIwIiBmaWxsPSIjZmJmYWY0Ii8+PHJlY3QgeD0iMjUwIiB5PSIyOTAiIHdpZHRoPSIzMDAiIGhlaWdodD0iMjAiIGZpbGw9IiMyYTRkOTYiLz48cmVjdCB4PSIyNTAiIHk9IjM1MCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSIxMiIgZmlsbD0iIzlhYThjOCIvPjxyZWN0IHg9IjI1MCIgeT0iNDAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEyIiBmaWxsPSIjOWFhOGM4Ii8+PHJlY3QgeD0iMjUwIiB5PSI0NTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iMTIiIGZpbGw9IiM5YWE4YzgiLz48L3N2Zz4=' }, { storageKey: 'al2', filename: 'photo2.png', contentType: 'image/png', size: 120000, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iODAwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjgwMCIgZmlsbD0iI2VhZGZjZiIvPjxyZWN0IHg9IjIwMCIgeT0iMjIwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjM2MCIgcng9IjIwIiBmaWxsPSIjZmZmYWYwIi8+PHJlY3QgeD0iMjUwIiB5PSIyOTAiIHdpZHRoPSIzMDAiIGhlaWdodD0iMjAiIGZpbGw9IiMyYTRkOTYiLz48cmVjdCB4PSIyNTAiIHk9IjM1MCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSIxMiIgZmlsbD0iIzlhYThjOCIvPjxyZWN0IHg9IjI1MCIgeT0iNDAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEyIiBmaWxsPSIjOWFhOGM4Ii8+PHJlY3QgeD0iMjUwIiB5PSI0NTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iMTIiIGZpbGw9IiM5YWE4YzgiLz48L3N2Zz4=' }, { storageKey: 'al3', filename: 'photo3.png', contentType: 'image/png', size: 120000, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iODAwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjgwMCIgZmlsbD0iI2RjZDZlZSIvPjxyZWN0IHg9IjIwMCIgeT0iMjIwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjM2MCIgcng9IjIwIiBmaWxsPSIjZjdmNWZmIi8+PHJlY3QgeD0iMjUwIiB5PSIyOTAiIHdpZHRoPSIzMDAiIGhlaWdodD0iMjAiIGZpbGw9IiMyYTRkOTYiLz48cmVjdCB4PSIyNTAiIHk9IjM1MCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSIxMiIgZmlsbD0iIzlhYThjOCIvPjxyZWN0IHg9IjI1MCIgeT0iNDAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEyIiBmaWxsPSIjOWFhOGM4Ii8+PHJlY3QgeD0iMjUwIiB5PSI0NTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iMTIiIGZpbGw9IiM5YWE4YzgiLz48L3N2Zz4=' }, { storageKey: 'al4', filename: 'photo4.png', contentType: 'image/png', size: 120000, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iODAwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjgwMCIgZmlsbD0iI2NmZTRlYSIvPjxyZWN0IHg9IjIwMCIgeT0iMjIwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjM2MCIgcng9IjIwIiBmaWxsPSIjZjRmYmZkIi8+PHJlY3QgeD0iMjUwIiB5PSIyOTAiIHdpZHRoPSIzMDAiIGhlaWdodD0iMjAiIGZpbGw9IiMyYTRkOTYiLz48cmVjdCB4PSIyNTAiIHk9IjM1MCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSIxMiIgZmlsbD0iIzlhYThjOCIvPjxyZWN0IHg9IjI1MCIgeT0iNDAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEyIiBmaWxsPSIjOWFhOGM4Ii8+PHJlY3QgeD0iMjUwIiB5PSI0NTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iMTIiIGZpbGw9IiM5YWE4YzgiLz48L3N2Zz4=' }] },
  { ...MSG('b3', false, '', '2026-12-14T03:32:00.000Z'), body: undefined, attachments: [{ storageKey: 'vid1', filename: 'Dispenser check.webm', contentType: 'video/webm', size: 733482, kind: 'video', durationMs: 30000, url: '/v-long.webm' }] },
  { ...MSG('b4', true, 'Thanks, these look good.', '2026-12-14T03:40:00.000Z') },
  { ...MSG('b5', false, 'Your tanker will reach by 4 pm.', '2026-12-14T03:50:00.000Z') },
];

export const PAGE_API: Record<string, unknown> = {
  'GET /v1/me/setup': () => (/name=(setupchat|setupsum)/.test(window.location.search) ? SETUP : null),
  'GET /v1/conversations/conv3/messages': [
    { ...MSG('m1', false, 'Here is the stock register page you asked for.', '2026-12-14T03:30:00.000Z'), conversationId: 'conv3', attachments: [{ storageKey: 'img1', filename: 'register.png', contentType: 'image/png', size: 182000, kind: 'image', url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iNjAwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iI2NmZDllNiIvPjxyZWN0IHg9IjEyMCIgeT0iOTAiIHdpZHRoPSI1NjAiIGhlaWdodD0iNDIwIiByeD0iMjQiIGZpbGw9IiNmNGYxZTgiLz48cmVjdCB4PSIxNzAiIHk9IjE1MCIgd2lkdGg9IjQ2MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNiNWU4YyIvPjxnIGZpbGw9IiM5YWE3YjgiPjxyZWN0IHg9IjE3MCIgeT0iMjEwIiB3aWR0aD0iNDYwIiBoZWlnaHQ9IjEwIi8+PHJlY3QgeD0iMTcwIiB5PSIyNjAiIHdpZHRoPSI0NjAiIGhlaWdodD0iMTAiLz48cmVjdCB4PSIxNzAiIHk9IjMxMCIgd2lkdGg9IjQ2MCIgaGVpZ2h0PSIxMCIvPjxyZWN0IHg9IjE3MCIgeT0iMzYwIiB3aWR0aD0iNDYwIiBoZWlnaHQ9IjEwIi8+PHJlY3QgeD0iMTcwIiB5PSI0MTAiIHdpZHRoPSI0NjAiIGhlaWdodD0iMTAiLz48L2c+PC9zdmc+', width: 800, height: 600 }] },
    { ...MSG('m2', true, 'Got it, thank you.', '2026-12-14T03:40:00.000Z'), conversationId: 'conv3', replyTo: { messageId: 'm1', senderId: 'mdg', body: 'Here is the stock register page you asked for.', attachmentKind: 'image', imageUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iNjAwIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iI2NmZDllNiIvPjxyZWN0IHg9IjEyMCIgeT0iOTAiIHdpZHRoPSI1NjAiIGhlaWdodD0iNDIwIiByeD0iMjQiIGZpbGw9IiNmNGYxZTgiLz48cmVjdCB4PSIxNzAiIHk9IjE1MCIgd2lkdGg9IjQ2MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNiNWU4YyIvPjxnIGZpbGw9IiM5YWE3YjgiPjxyZWN0IHg9IjE3MCIgeT0iMjEwIiB3aWR0aD0iNDYwIiBoZWlnaHQ9IjEwIi8+PHJlY3QgeD0iMTcwIiB5PSIyNjAiIHdpZHRoPSI0NjAiIGhlaWdodD0iMTAiLz48cmVjdCB4PSIxNzAiIHk9IjMxMCIgd2lkdGg9IjQ2MCIgaGVpZ2h0PSIxMCIvPjxyZWN0IHg9IjE3MCIgeT0iMzYwIiB3aWR0aD0iNDYwIiBoZWlnaHQ9IjEwIi8+PHJlY3QgeD0iMTcwIiB5PSI0MTAiIHdpZHRoPSI0NjAiIGhlaWdodD0iMTAiLz48L2c+PC9zdmc+' }, reactions: [{ userId: 'mdg', emoji: '👍', createdAt: '2026-12-14T03:41:00.000Z' }] },
    { ...MSG('m3', false, '', '2026-12-14T04:00:00.000Z'), conversationId: 'conv3', body: undefined, attachments: [{ storageKey: 'doc1', filename: 'Explosive licence.pdf', contentType: 'application/pdf', size: 184320, kind: 'file', pageCount: 2 }] },
    { ...MSG('m4', true, '', '2026-12-14T04:10:00.000Z'), conversationId: 'conv3', body: undefined, attachments: [{ storageKey: 'aud1', filename: 'voice.m4a', contentType: 'audio/mp4', size: 40000, kind: 'audio', durationMs: 14000, peaks: [3,6,9,5,8,12,7,4,9,11,6,3,8,10,5,7,9,4,6,8,5,3,7,9,6,4,5,8,6,3] }] },
  ],
  'GET /v1/auth/password-reset/options': { whatsapp: true, email: true },
  'GET /v1/conversations/conv2/messages': [
    { ...MSG('c1', true, 'Diesel tanker is late today.', '2026-12-14T03:30:00.000Z'), conversationId: 'conv2' },
    { ...MSG('c2', false, 'We have raised it with IndianOil. Should we place tomorrow’s order now?', '2026-12-14T04:00:00.000Z'), conversationId: 'conv2', replyChoices: { key: 'order-now', options: [{ value: 'yes', label: { en: 'Yes, place it', hi: 'हाँ, लगा दो' } }, { value: 'later', label: { en: 'Ask me later', hi: 'बाद में पूछना' } }] } },
  ],
  'GET /v1/conversations/conv1/messages': [
    MSG('t1', false, 'Good morning. Yesterday’s sales report is ready.', '2026-12-14T03:30:00.000Z'),
    MSG('t2', true, 'Thanks. Please check the diesel variation.', '2026-12-14T04:10:00.000Z'),
    MSG('t3', false, 'Checked: the tanker on 11 Dec was counted twice. It is fixed now.', '2026-12-14T04:40:00.000Z'),
    MSG('t4', true, 'Ok 👍', '2026-12-14T04:42:00.000Z'),
  ],
  'GET /v1/auth/outlets': { current: { userId: 'u1', dealerId: 'd1', code: '1E', role: 'dealer-owner' }, outlets: [{ userId: 'u7', dealerId: 'd2', code: '12E', role: 'dealer-owner' }, { userId: 'u8', dealerId: 'd3', code: '29E', role: 'dealer-owner' }] },
  'GET /v1/me/planner': PLANNER,
  'GET /v1/me/declarations': makeCollect(0),
  'GET /v1/dealers/d1/employees': [EMP('e1', 'Sam Example', 13), EMP('e2', 'Nila Example', 12)],
  'GET /v1/dealers/d1/work-items': [WORK('clean_forecourt', 'Clean forecourt', 5), WORK('help_customer', 'Helped a customer', 10), WORK('on_time', 'On time', 5)],
  'GET /v1/dealers/d1/staff-draft': null,
  'GET /v1/dealers/d1/staff-batches': [],
  'GET /v1/me/mock-drill': makeCollecting('photos', { dependent: makeMockDrillDependent({ photos: [] }) }),
  'GET /v1/me/dsr-month-total': { month: '2026-12', title: W('Sales earlier this month'), intro: W('Add litres sold before the reports started.'), fuels: [
    { key: 'HSD', label: W('Diesel'), through: '2026-12-09', throughLabel: W('9 Dec'), value: null },
    { key: 'MS', label: W('Petrol'), through: '2026-12-09', throughLabel: W('9 Dec'), value: null },
  ], complete: false, open: true, closedNote: W('The month has changed.'), canEdit: true },
  'GET /v1/kavach/me': KAVACH,
  'GET /v1/me/guide-videos': GUIDES,
  'GET /v1/me/guide-videos/[^/]+': () => ({ ...PLAY, url: /name=whatsnewend/.test(window.location.search) ? '/v-short.webm' : '/v-long.webm' }),
  'GET /v1/payments/me': { items: BILLS },
  'GET /v1/payments/me/autopay': AUTOPAY,
  'GET /v1/payments/me/b1': BILLS[0],
  'GET /v1/payments/me/b3': BILLS[2],
  'GET /v1/me/your-videos': VIDEOS,
  'GET /v1/me/outlet-details': OUTLET,
  'GET /v1/me/complaints': COMPLAINTS,
  'GET /v1/me/work-permits': PERMITS,
  'GET /v1/dealers/d1/users': TEAM,
  'GET /v1/me/darpan/reports': DARPAN,
  'GET /v1/me/logins': LOGINS,
  'GET /v1/conversations/mine': [
    { id: 'conv1', dealerId: 'd1', kind: 'owner', title: 'Owner chat', participants: [], unreadCount: 3, lastMessageAt: '2026-12-12T06:00:00.000Z', lastMessage: { body: 'The sample report is ready.', senderId: 'mdg', createdAt: '2026-12-12T06:00:00.000Z' } },
    { id: 'conv2', dealerId: 'd1', kind: 'manager', title: 'Manager chat', participants: [], tickets: [{ id: 'tk1', number: 214, state: 'OPEN', seen: true, raisedAt: '2026-12-14T04:00:00.000Z', promiseUntil: '2026-12-15T12:00:00.000Z' }], unreadCount: 1, lastMessageAt: '2026-12-12T09:00:00.000Z', lastMessage: { body: 'We uploaded the register.', senderId: 'mdg', createdAt: '2026-12-12T09:00:00.000Z' } },
    { id: 'conv3', dealerId: 'd1', kind: 'owner', title: 'Owner chat', participants: [], unreadCount: 0, lastMessageAt: '2026-12-11T09:00:00.000Z', lastMessage: { body: 'Voice note', senderId: 'u1', createdAt: '2026-12-11T09:00:00.000Z' } },
  ],
  'GET /v1/conversations/conv1/media': (u: URL) => u.searchParams.get('tab') === 'docs' ? [DOC(1, 'Explosive licence.pdf', 184320), DOC(2, 'Calibration certificate.pdf', 96256), DOC(3, 'November bill.pdf', 51200)] : u.searchParams.get('tab') === 'links' ? [LINK(1, 'https://mdgservices.in/videos/dod-clock', 'How the DOD clock works'), LINK(2, 'https://iocl.com/dealer-portal', 'Dealer portal login')] : [MEDIA(1, 'tank-reading.png'), MEDIA(2, 'second-reading.png')],
};
