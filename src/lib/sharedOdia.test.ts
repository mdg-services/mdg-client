import { describe, expect, it } from 'vitest';

import {
  AI_FIRSTLINE_LANGS,
  AI_LANG_LABEL,
  ANNOUNCEMENT_TONES,
  DOCUMENT_KIND_SEED,
  FESTIVAL_CATALOG,
  GST_STATES,
  GST_STATE_NAMES_OR,
  OR_MONTHS,
  RO_SUPPLY_CONDITIONS,
  SERVICE_ABOUT,
  SERVICE_LABELS,
  TICKET_BAR_TEXT,
  TICKET_DEALER_STATUS_TEXT,
  announcementToneLabel,
  consequenceFor,
  dealerProfileDateLabel,
  documentPeriodLabel,
  documentValidityLabel,
  dsrProductProfile,
  labelLangOf,
  labelWordsOf,
  roSupplyConditionCopy,
  sayIn,
  schemas,
  searchVideos,
  serviceLabel,
  ticketBarText,
  ticketDealerUpdateBy,
  titleWordsOf,
  ttProductProfile,
  whatsAppVideoCaption,
  withoutTemplateRepeats,
  promiseTimeText,
} from '@dk/shared';

/** Letters of the Odia block. */
const ODIA_LETTER = /[ଅ-ହୟ-ୡ]/;

/** What the Odia house style forbids inside an Odia string: other Indic letters, Odia digits, joiners, non-NFC. */
function badOdia(text: string): string[] {
  const bad: string[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp >= 0x0900 && cp <= 0x097f && cp !== 0x0964) bad.push(`devanagari ${ch}`);
    else if (cp >= 0x0980 && cp <= 0x09ff) bad.push(`bengali ${ch}`);
    else if (cp >= 0x0b66 && cp <= 0x0b6f) bad.push(`odia digit ${ch}`);
    else if (cp === 0x0b5c || cp === 0x0b5d) bad.push(`precomposed ${ch}`);
    else if (cp === 0x200c || cp === 0x200d) bad.push('joiner');
  }
  if (text.normalize('NFC') !== text) bad.push('not NFC');
  return bad;
}

/** Every Odia string the shared tables hold, with where it came from. */
function allOdiaStrings(): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const add = (where: string, text: string | undefined) => {
    if (text) out.push([where, text]);
  };
  for (const [id, l] of Object.entries(SERVICE_LABELS)) add(`label ${id}`, l.or);
  for (const [id, a] of Object.entries(SERVICE_ABOUT)) add(`about ${id}`, a.or);
  for (const [code, name] of Object.entries(GST_STATE_NAMES_OR)) add(`state ${code}`, name);
  for (const k of DOCUMENT_KIND_SEED) {
    add(`kind ${k.code} title`, k.titleOr);
    add(`kind ${k.code} hint`, k.hintOr);
    add(`kind ${k.code} confirm`, k.confirmOr);
  }
  for (const c of RO_SUPPLY_CONDITIONS) {
    add(`ro ${c.portal}`, c.or);
    add(`ro ok ${c.portal}`, c.okOr);
    add(`ro action ${c.portal}`, c.actionOr);
  }
  for (const f of FESTIVAL_CATALOG) add(`festival ${f.key}`, f.greetingOr);
  for (const [phase, w] of Object.entries(TICKET_BAR_TEXT)) add(`bar ${phase}`, w.or);
  for (const [state, w] of Object.entries(TICKET_DEALER_STATUS_TEXT)) add(`status ${state}`, w.or);
  for (const m of OR_MONTHS) add('month', m);
  for (const hi of [consequenceFor({ variationNotWithinLimit: 1 } as never), consequenceFor({ variationNotWithinLimit: -1 } as never)])
    add('consequence', hi?.or);
  return out;
}

describe('Odia in @dk/shared: word tables', () => {
  it('every Odia string is Odia script only: no Hindi or Bengali letters, no Odia digits, no joiners, NFC', () => {
    const strings = allOdiaStrings();
    // A guard that the collector found the tables at all. Odia is optional (ADR 0062): a line main rewrote
    // in English lost its old Odia on purpose and reads English, so the count is not a target to keep up.
    expect(strings.length).toBeGreaterThan(100);
    const problems = strings
      .map(([where, text]) => [where, badOdia(text)] as const)
      .filter(([, bad]) => bad.length > 0);
    expect(problems).toEqual([]);
  });

  it('every Odia string that is not just a brand or code holds Odia letters', () => {
    const lettersless = allOdiaStrings().filter(([, text]) => !ODIA_LETTER.test(text));
    expect(lettersless).toEqual([]);
  });

  it('every service that has an Odia name has a clean one, and one without reads the English', () => {
    const withOdia: string[] = [];
    const withoutOdia: string[] = [];
    for (const id of Object.keys(SERVICE_LABELS)) {
      const own = SERVICE_LABELS[id]!.or;
      if (own) {
        withOdia.push(id);
        expect(ODIA_LETTER.test(own), `${id} name has Odia letters`).toBe(true);
        expect(badOdia(own), `${id} name is clean`).toEqual([]);
        expect(sayIn(serviceLabel(id), 'or'), `${id} name read by an Odia reader`).toBe(own);
      } else {
        withoutOdia.push(id);
        expect(sayIn(serviceLabel(id), 'or'), `${id} name falls back to English`).toBe(SERVICE_LABELS[id]!.en);
      }
      // The description follows the same rule.
      const about = SERVICE_ABOUT[id];
      if (about?.or) {
        expect(ODIA_LETTER.test(about.or), `${id} description has Odia letters`).toBe(true);
        expect(badOdia(about.or), `${id} description is clean`).toEqual([]);
        expect(sayIn(about, 'or'), `${id} description read by an Odia reader`).toBe(about.or);
      } else if (about) {
        expect(sayIn(about, 'or'), `${id} description falls back to English`).toBe(about.en);
      }
    }
    // Most services still carry their Odia name; the few without one are named, so a new gap shows up here.
    expect(withOdia.length).toBeGreaterThan(withoutOdia.length);
    expect(withoutOdia.sort()).toEqual(['iras-password-reset', 'maintenance-complaints', 'tanker-documents', 'work-permits']);
    expect(sayIn(serviceLabel('dsr-report'), 'or')).toBe('ପ୍ରତିଦିନର ବିକ୍ରି ରିପୋର୍ଟ');
    // Hinglish has no words of its own here and reads the English; Odia reads Odia.
    expect(sayIn(serviceLabel('dsr-report'), 'hl')).toBe('Daily Sales Report');
    expect(sayIn(serviceLabel('dsr-report'), 'hi')).toBe('रोज़ की बिक्री रिपोर्ट');
    // A service main added without Odia reads English for an Odia reader.
    expect(sayIn(serviceLabel('work-permits'), 'or')).toBe('Work permits');
    // An unknown id degrades to the id in every language.
    expect(sayIn(serviceLabel('brand-new-service'), 'or')).toBe('brand-new-service');
  });

  it('an Odia text must keep the numbers and brand names of its English twin', () => {
    // The things a dealer acts on: no digit in the descriptions (the AI fence rule), brands left in Latin.
    for (const [id, about] of Object.entries(SERVICE_ABOUT)) {
      // A description without Odia reads English and has no Odia twin to compare.
      if (!about.or) continue;
      expect(/\d/.test(about.or), `${id} must carry no digit`).toBe(/\d/.test(about.en));
    }
    expect(SERVICE_LABELS['hpcl-account']!.or.startsWith('HPCL')).toBe(true);
    expect(SERVICE_ABOUT['sdms-password-reset']!.or).toContain('SDMS');
    expect(SERVICE_ABOUT['sdms-password-reset']!.or).toContain('OTP');
  });

  it('GST state names cover every state code, with Odisha spelled ଓଡ଼ିଶା', () => {
    expect(Object.keys(GST_STATE_NAMES_OR).sort()).toEqual(Object.keys(GST_STATES).sort());
    expect(GST_STATE_NAMES_OR['21']).toBe('ଓଡ଼ିଶା');
  });

  it('the shipped document kinds have Odia words and still pass the catalog schema', () => {
    for (const kind of DOCUMENT_KIND_SEED) {
      expect(kind.titleOr, kind.code).toBeTruthy();
      expect(kind.hintOr, kind.code).toBeTruthy();
      expect(kind.confirmOr, kind.code).toBeTruthy();
      // Odia is optional in the schema, so a stored row without it still parses.
      const { titleOr, hintOr, confirmOr, ...older } = kind;
      void titleOr;
      void hintOr;
      void confirmOr;
      expect(schemas.documentKindSchema.safeParse(older).success, `${kind.code} without Odia`).toBe(true);
      expect(schemas.documentKindSchema.safeParse(kind).success, `${kind.code} with Odia`).toBe(true);
    }
  });

  it('a kind without Odia words falls back to the English for an Odia reader', () => {
    const older = { titleEn: 'Fire NOC', titleHi: 'फायर एनओसी' };
    expect(sayIn(titleWordsOf(older), 'or')).toBe('Fire NOC');
    expect(sayIn(titleWordsOf({ ...older, titleOr: 'ଫାୟାର NOC' }), 'or')).toBe('ଫାୟାର NOC');
    expect(sayIn(titleWordsOf({ ...older, titleOr: 'ଫାୟାର NOC' }), 'hl')).toBe('Fire NOC');
  });

  it('a supply condition says its cleared state in its own Odia words, never the negative one', () => {
    for (const c of RO_SUPPLY_CONDITIONS) {
      expect(c.or, c.portal).toBeTruthy();
      expect(c.okOr, c.portal).toBeTruthy();
      expect(c.okOr).not.toBe(c.or);
      expect(c.actionOr, c.portal).toBeTruthy();
    }
    expect(roSupplyConditionCopy('Pending OTP')?.okOr).toBe('କୌଣସି OTP ବାକି ନାହିଁ');
  });

  it('festival greetings, product names and declaration words have Odia, and a brand falls back to English', () => {
    for (const f of FESTIVAL_CATALOG) expect(f.greetingOr, f.key).toBeTruthy();
    expect(sayIn(labelWordsOf(dsrProductProfile('HS')), 'or')).toBe('ହାଇ ସ୍ପିଡ୍ ଡିଜେଲ୍');
    expect(sayIn(labelWordsOf(ttProductProfile('16730', '')), 'or')).toBe('ମୋଟର ସ୍ପିରିଟ୍');
    // A brand grade has no Odia form: the Odia reader reads its English name.
    expect(sayIn(labelWordsOf(dsrProductProfile('X2')), 'or')).toBe('XTRAPREMIUM');
    expect(sayIn(labelWordsOf(dsrProductProfile('NOPE')), 'or')).toBe('NOPE');
  });

  it('the announcement strip is Odia for an Odia reader and unchanged for everybody else', () => {
    for (const tone of ANNOUNCEMENT_TONES) {
      expect(ODIA_LETTER.test(announcementToneLabel(tone, 'or'))).toBe(true);
      expect(announcementToneLabel(tone, 'hl')).toBe(announcementToneLabel(tone, 'hi'));
    }
    expect(announcementToneLabel('notice', 'or')).toBe('ସୂଚନା');
  });

  it('the AI first line may answer in Odia', () => {
    expect([...AI_FIRSTLINE_LANGS]).toContain('or');
    expect(schemas.aiFirstLineLangSchema.safeParse('or').success).toBe(true);
    expect(AI_LANG_LABEL.or).toBe('Odia');
  });
});

describe('Odia in @dk/shared: functions that spell words out', () => {
  // 21 Nov 2026, 12:30 IST.
  const now = new Date('2026-11-21T07:00:00Z');

  it('labelLangOf keeps Odia and reads Hinglish as English', () => {
    expect(labelLangOf('or')).toBe('or');
    expect(labelLangOf('hi')).toBe('hi');
    expect(labelLangOf('hl')).toBe('en');
    expect(labelLangOf('en')).toBe('en');
  });

  it('"on it until" times read the way an Odia speaker says them', () => {
    expect(promiseTimeText('2026-11-21T12:30:00Z', 'or', now)).toBe('ଆଜି ସନ୍ଧ୍ୟା 6ଟା');
    expect(promiseTimeText('2026-11-22T04:30:00Z', 'or', now)).toBe('ଆସନ୍ତାକାଲି ସକାଳ 10ଟା');
    expect(promiseTimeText('2026-11-25T04:30:00Z', 'or', now)).toBe('25 ନଭେମ୍ବର ସକାଳ 10ଟା');
    expect(promiseTimeText('2026-11-21T09:15:00Z', 'or', now)).toBe('ଆଜି ଦିନ 2:45ଟା');
    // Past midnight from the evening before is "tonight", never "tomorrow night".
    const lateEvening = new Date('2026-11-21T18:00:00Z'); // 23:30 IST
    expect(promiseTimeText('2026-11-21T19:00:00Z', 'or', lateEvening)).toBe('ଆଜି ରାତି 12:30ଟା');
  });

  it('the ticket bar is Odia where a line has Odia and English where it has none; the update-by line is Odia', () => {
    const promiseUntil = '2026-11-21T12:30:00Z';
    // No ticket number leads the bar any more. "Done" still has its Odia line.
    expect(ticketBarText({ promiseUntil: null }, 'closed', 'or', now)).toBe('ହୋଇଗଲା ✓');
    // "We have your message" lost its old Odia on purpose: an Odia reader reads the English.
    expect(ticketBarText({ promiseUntil: null }, 'new', 'or', now)).toBe('We have your message');
    // "We are on it" reads English too, but its time is still spelled in Odia.
    expect(ticketBarText({ promiseUntil }, 'working', 'or', now)).toBe('We are on it · update by ଆଜି ସନ୍ଧ୍ୟା 6ଟା');
    // The update-by line has its own Odia wording.
    expect(ticketDealerUpdateBy(promiseUntil, 'or', now)).toBe('ଆଜି ସନ୍ଧ୍ୟା 6ଟା ପର୍ଯ୍ୟନ୍ତ ଅପଡେଟ୍');
    // The other languages did not move.
    expect(ticketDealerUpdateBy(promiseUntil, 'en', now)).toBe('update by 6:00 pm');
  });

  it('periods, validity and profile dates are spelled in Odia, with Latin digits', () => {
    expect(documentPeriodLabel('DAY', '2026-11-21', 'or', '2026-11-21')).toBe('ଆଜି');
    expect(documentPeriodLabel('DAY', '2026-11-20', 'or', '2026-11-21')).toBe('ଗତକାଲି');
    expect(documentPeriodLabel('DAY', '2026-11-14', 'or', '2026-11-21')).toBe('14 ନଭେମ୍ବର');
    expect(documentPeriodLabel('MONTH', '2026-11', 'or', '2026-11-21')).toBe('ନଭେମ୍ବର 2026');
    expect(documentPeriodLabel('YEAR', '2026', 'or', '2026-11-21')).toBe('2026');
    expect(documentPeriodLabel('NONE', '', 'or', '2026-11-21')).toBe('');
    expect(documentValidityLabel(5, 'or')).toBe('5 ଦିନ ବାକି');
    expect(documentValidityLabel(1, 'or')).toBe('1 ଦିନ ବାକି');
    expect(documentValidityLabel(0, 'or')).toBe('ଆଜି ମିଆଦ ଶେଷ');
    expect(documentValidityLabel(-3, 'or')).toBe('3 ଦିନ ଆଗେ ମିଆଦ ଶେଷ');
    expect(documentValidityLabel(null, 'or')).toBe('—');
    // A profile date always carries its year.
    expect(dealerProfileDateLabel('2027-12-31', 'or')).toBe('31 ଡିସେମ୍ବର 2027');
    expect(dealerProfileDateLabel('not-a-date', 'or')).toBe('not-a-date');
    // English and Hindi are untouched.
    expect(documentValidityLabel(5, 'en')).toBe('5 days left');
    expect(documentValidityLabel(5, 'hi')).toBe('5 दिन बाकी');
  });

  it('the WhatsApp video caption is Odia when asked, Hindi otherwise', () => {
    const video = {
      title: { hi: 'पासवर्ड रीसेट', en: 'Password reset', or: 'ପାସୱାର୍ଡ ରିସେଟ୍' },
      chapters: [
        { startSec: 0, label: { hi: 'शुरू', en: 'Start' } },
        { startSec: 112, label: { hi: 'OTP डालें', en: 'Type the OTP', or: 'OTP ଲେଖନ୍ତୁ' } },
      ],
    };
    expect(whatsAppVideoCaption(video, 112, 'or')).toBe('🎬 ପାସୱାର୍ଡ ରିସେଟ୍\n1:52 ରୁ ଦେଖନ୍ତୁ: OTP ଲେଖନ୍ତୁ');
    expect(whatsAppVideoCaption(video, 112)).toBe('🎬 पासवर्ड रीसेट\n1:52 से देखें: OTP डालें');
    expect(whatsAppVideoCaption(video, 112, 'en')).toBe('🎬 पासवर्ड रीसेट\n1:52 से देखें: OTP डालें');
    // No Odia words on the video: Hindi stands in.
    expect(whatsAppVideoCaption({ ...video, title: { hi: 'पासवर्ड रीसेट', en: 'x' } }, 0, 'or')).toBe('🎬 पासवर्ड रीसेट');
  });

  it('the video search finds a video by its Odia title', () => {
    const videos = [
      {
        title: { hi: 'पासवर्ड रीसेट', en: 'Password reset', or: 'ପାସୱାର୍ଡ ରିସେଟ୍' },
        summary: { hi: 'x', en: 'x' },
        chapters: [],
      },
      { title: { hi: 'बिल भरना', en: 'Paying the bill' }, summary: { hi: 'y', en: 'y' }, chapters: [] },
    ];
    expect(searchVideos(videos, 'ପାସୱାର୍ଡ').map((h) => h.item.title.en)).toEqual(['Password reset']);
    // Odia small words that ask rather than name are dropped, as "how" and "kaise" are.
    expect(searchVideos(videos, 'ପାସୱାର୍ଡ କିପରି').map((h) => h.item.title.en)).toEqual(['Password reset']);
  });

  it('a greeting and a thanks typed in Odia are recognised as template repeats', () => {
    expect(withoutTemplateRepeats('ନମସ୍କାର, ଆପଣଙ୍କ ରିପୋର୍ଟ ପ୍ରସ୍ତୁତ ଅଛି।\nଧନ୍ୟବାଦ, ଟିମ୍ MDG Services')).toBe(
      'ଆପଣଙ୍କ ରିପୋର୍ଟ ପ୍ରସ୍ତୁତ ଅଛି।',
    );
  });
});
