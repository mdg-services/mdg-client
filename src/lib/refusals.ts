import { ApiError } from '@/lib/api';
import { hasOwnLine, messages, type MessageKey, type TFunction } from '@/lib/i18n';
import { useLangStore } from '@/store/lang';

/**
 * The server refuses in plain English ("That report just changed. Try again."), and seven flows
 * used to print that sentence raw, so a Tamil dealer read an English refusal. The server's codes are
 * generic (BAD_REQUEST, CONFLICT: the same code carries dozens of different sentences), so the
 * sentence is what is matched, exactly as the server writes it. The server, its codes and its answer
 * shape are untouched: this is the app reading what it already gets.
 *
 * A sentence with no entry here is shown as before (the English), so a refusal added on the server
 * tomorrow is never hidden. The bare technical ones ("Forbidden", "User has no dealerId", "Outlet not found")
 * have no entry on purpose: a not-found must not tell the dealer to try again, and English readers keep
 * reading what they always read; `refusals.test.ts` keeps the English of every key equal to the
 * server's sentence, so an English or Hindi dealer reads what they read before.
 */

/** One sentence the server sends: the key that says it, and how to recognise it. */
interface Rule {
  key: MessageKey;
  /** The server's exact sentences, when they are not simply the key's own English. */
  exact?: readonly string[];
  /** A sentence with values in it; the capture groups fill `vars`, in order. */
  match?: RegExp;
  vars?: readonly string[];
}

const same = (key: MessageKey): Rule => ({ key });

export const REFUSAL_RULES: readonly Rule[] = [
  // Shared
  same('err.outletInactive'),
  same('err.accountInactive'),
  same('err.photoNotYours'),
  same('err.photoMissing'),
  same('err.reportChanged'),

  // DSR month total
  same('err.dsrMonthChanged'),
  {
    key: 'err.dsrLitres',
    match: /^(.+): give the litres sold from the 1st to the (\d+)th, as a number from 0 to ([\d,]+)\.$/,
    vars: ['fuel', 'days', 'max'],
  },
  same('err.dsrNotSaved'),

  // DU OTP
  same('err.duNothingPending'),
  same('err.duSubmitting'),
  same('err.duPressFirst'),
  same('err.duNonePending'),
  same('err.duNoCertificate'),
  same('err.duMissing'),
  { key: 'err.duUndated', match: /^The OTP date of event (.+) could not be read from the portal, so the calibration date is unknown\. MDG's team will look at it\.$/, vars: ['id'] },
  same('err.duFileNotYours'),
  same('err.duUploadMissing'),
  same('err.duNotAttached'),
  same('err.duPaused'),

  // Mock drill
  same('err.mdDayRange'),
  same('err.mdTooEarly'),
  same('err.mdPhotoBig'),
  same('err.mdNotPicture'),
  same('err.mdNotFormat'),
  same('err.mdAlreadyOpen'),
  same('err.mdNoneOpen'),
  same('err.mdNoneOpenShort'),
  same('err.mdFiling'),
  same('err.mdAlreadySent'),
  same('err.mdBlocked'),
  same('err.mdOff'),
  same('err.mdNotAttached'),
  same('err.mdPaused'),
  same('err.mdNoApproved'),
  same('err.mdReusesDrill'),
  same('err.mdReusesPhotos'),
  same('err.mdPickEmergency'),
  { key: 'err.mdBothPhotos', match: /^Send both photos of the drill first \((\d+) are needed\)\.$/, vars: ['n'] },
  same('err.mdSayDay'),
  same('err.mdNeedScenario'),
  same('err.mdApprovedGone'),
  same('err.noStepBefore'),

  // Declarations: the box's own lines where it already had one, new ones for the rest. The older
  // sentences ("MDG is not waiting ...") are kept too, so nothing that matched before stops matching.
  {
    key: 'chat.declNotWanted',
    exact: [
      'We are not waiting for washroom photos from this outlet right now.',
      'MDG is not waiting for washroom photos from this outlet right now.',
    ],
  },
  {
    key: 'chat.declAlreadySent',
    exact: [
      'The photos have already been sent. We are filing the declaration.',
      'The photos have already been sent. MDG is filing the declaration.',
    ],
  },
  {
    key: 'chat.declFailed',
    exact: [
      'We could not file the last declaration and we are looking into it. Nothing is needed from you yet.',
      'MDG could not file the last declaration and the team is looking into it. Nothing is needed from you yet.',
    ],
  },
  { key: 'chat.declSendBoth', exact: ['Send both photos first, one from outside and one from inside the washroom.'] },
  { key: 'chat.declSayFresh', exact: ['Please confirm that the photos were taken today of your own washroom, then send them.'] },
  { key: 'chat.declOff', exact: ['The declarations service is not switched on for this outlet.'] },
  { key: 'chat.declChanged', exact: ['That just changed. Try again.'] },
  { key: 'chat.declBadType', exact: ['That file is not a picture. Send a photo of the washroom.'] },
  same('err.declOldPhoto'),
  same('err.declNoLast'),
  same('err.declLastGone'),
  same('err.declNotJpeg'),
  same('err.declPhotoBig'),

  // Work permits
  same('err.wpGone'),
  same('err.wpNotNow'),
  same('err.wpAnotherOpen'),
  same('err.wpAnswerFailed'),
  same('err.wpNoFile'),

  // Maintenance complaints
  same('err.cmNone'),
  same('err.cmNotYours'),
  same('err.cmNotChoice'),
  same('err.cmTellWrong'),
  same('err.cmPickOne'),
  same('err.cmNoFit'),
  same('err.cmPickButton'),
  same('err.cmNotInSummary'),
  same('err.cmNotOnPortal'),
  same('err.cmDayUnread'),
  same('err.cmDayFuture'),

  // Outlet details (the question's own English label is inside the quotes)
  { key: 'err.odEmpty', match: /^"(.+)" cannot be left empty\. Pick an answer\.$/, vars: ['name'] },
  { key: 'err.odPickState', match: /^"(.+)" — pick a state from the list\.$/, vars: ['name'] },
  { key: 'err.odPickChoice', match: /^"(.+)" — pick one of the choices\.$/, vars: ['name'] },
  { key: 'err.odWrite', match: /^"(.+)" — write an answer\.$/, vars: ['name'] },
  { key: 'err.odTooLong', match: /^"(.+)" — please keep it to (\d+) letters or fewer\.$/, vars: ['name', 'max'] },
  { key: 'err.odNumber', match: /^"(.+)" — write a number\.$/, vars: ['name'] },
  { key: 'err.odTooSmall', match: /^"(.+)" — the number cannot be less than (-?[\d.]+)\.$/, vars: ['name', 'min'] },
  { key: 'err.odTooBig', match: /^"(.+)" — the number cannot be more than (-?[\d.]+)\.$/, vars: ['name', 'max'] },
  { key: 'err.odYesNo', match: /^"(.+)" — answer yes or no\.$/, vars: ['name'] },
  { key: 'err.odDate', match: /^"(.+)" — pick a real date\.$/, vars: ['name'] },
  { key: 'err.odNotHere', match: /^"(.+)" cannot be answered here\.$/, vars: ['name'] },
  same('err.odGoneQuestion'),
];

/** Straight quotes, one space: the server's sentence however a proxy or a paste has touched it. */
function norm(words: string): string {
  return words
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface Refusal {
  key: MessageKey;
  vars?: Record<string, string>;
}

let exactIndex: Map<string, MessageKey> | undefined;

/** Every exact sentence the server sends, mapped to its key. Built on first use. */
function indexExact(): Map<string, MessageKey> {
  if (exactIndex) return exactIndex;
  const index = new Map<string, MessageKey>();
  for (const rule of REFUSAL_RULES) {
    if (rule.match) continue;
    for (const words of rule.exact ?? [messages[rule.key].en]) {
      const at = norm(words);
      if (!index.has(at)) index.set(at, rule.key);
    }
  }
  exactIndex = index;
  return index;
}

/** The key that says what the server's sentence says, with the values it carried; null if none does. */
export function refusalOf(words: string): Refusal | null {
  const text = norm(words);
  if (!text) return null;
  const hit = indexExact().get(text);
  if (hit) return { key: hit };
  for (const rule of REFUSAL_RULES) {
    if (!rule.match) continue;
    const m = rule.match.exec(text);
    if (!m) continue;
    const vars: Record<string, string> = {};
    (rule.vars ?? []).forEach((name, i) => {
      vars[name] = m[i + 1] ?? '';
    });
    return { key: rule.key, vars };
  }
  return null;
}

/**
 * The refusal in the reader's language when the server's sentence is a known one, else null (the
 * caller then shows what it showed before). `value` may swap a captured value for the reader's
 * own word for it (an outlet question's label, a fuel's name).
 */
export function refusalLine(
  err: unknown,
  t: TFunction,
  value?: (name: string, raw: string) => string,
  options?: { exceptEnglish?: boolean; ownLineOnly?: boolean },
): string | null {
  if (!(err instanceof ApiError)) return null;
  // A flow that showed English readers something other than the server's sentence (the declarations
  // box showed its generic line) keeps doing so: English output stays exactly what it was.
  if (options?.exceptEnglish && useLangStore.getState().lang === 'en') return null;
  const hit = refusalOf(err.message);
  if (!hit) return null;
  // Where a flow showed a reader something better than the raw English (the declarations box showed its
  // translated generic line), a language with no line of its own for this key does not get the English.
  if (options?.ownLineOnly && !hasOwnLine(useLangStore.getState().lang, hit.key)) return null;
  if (!hit.vars) return t(hit.key);
  // A reader whose language has no line of its own for this key reads the English frame: putting their
  // own word for a fuel or a question into an English sentence would make a mixed line, so the value the
  // server sent stays, and the sentence reads as it did before this file existed.
  const swap = value && hasOwnLine(useLangStore.getState().lang, hit.key) ? value : undefined;
  const vars: Record<string, string> = {};
  for (const [name, raw] of Object.entries(hit.vars)) vars[name] = swap ? swap(name, raw) : raw;
  return t(hit.key, vars);
}
