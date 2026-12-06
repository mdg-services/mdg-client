import { ApiError } from '@/lib/api';
import { overlayWord } from '@dk/shared';
import type { TFunction } from '@/lib/i18n';
import { refusalLine } from '@/lib/refusals';
import type { Lang } from '@/store/lang';
import { PhotoRejected } from '@/lib/uploadMockDrillPhoto';
import type {
  MockDrillDependentView,
  MockDrillPhotoView,
  MockDrillScenarioOption,
  MockDrillStep,
  MockDrillView,
} from '@dk/shared/types';

import { formatDmy } from '../duOtpView';

/**
 * The small decisions behind the Mock Drill box (ADR 0034), kept apart from the
 * drawing so they can be tested without a screen.
 */

/**
 * A short Hindi gloss for the portal's English scenario names. Only the ones that
 * can be said in Hindi with no doubt about the meaning have one; the rest are shown
 * in the portal's own English words alone. The ids are the portal's own and never
 * change, so the gloss is keyed on the id, never on the label's text.
 */
const SCENARIO_GLOSS_HI: Readonly<Record<string, string>> = {
  e1: 'फ़्लैंज, पाइप या वाल्व से तेल का रिसाव',
  e2: 'पाइप में बारीक छेद से रिसाव',
  e3: 'गैस्केट ख़राब होने से रिसाव',
  e4: 'तेल उतारते समय स्टोरेज टैंक से तेल गिरना',
  e6: 'जंग लगने से ख़राबी',
  e8: 'रोड टैंकर में ख़राबी',
  e9: 'पाइप का पूरा फट जाना',
  e12: 'बाहरी भीड़ का हंगामा या ज़बरदस्ती घुसना',
  e13: 'भूकंप, बाढ़ जैसी प्राकृतिक आपदा',
  e14: 'तोड़फोड़, बम धमाका, धमकी',
  e15: 'टैंकर से तेल उतारते समय आग',
  e16: 'टैंकर से तेल उतारते समय तेल गिरना',
  e17: 'पैनल में बिजली से आग',
  e18: 'DU में बिजली से आग',
  e19: 'सेल्स बिल्डिंग में बिजली से आग',
  e20: 'स्टाफ़ या ठेका मज़दूर को बिजली का झटका',
  e21: 'ग्राहक की गाड़ी में आग',
  e22: 'ऊँचाई से गिरना',
  e23: 'गाड़ी DU से टकराई, सिर्फ़ रिसाव',
  e24: 'गाड़ी DU से टकराई, रिसाव और आग',
  e25: 'स्टाफ़ को गाड़ी की टक्कर',
};

/**
 * The same, in Odia (ଓଡ଼ିଆ), for an Odia reader. Plain spoken words and the English
 * ones a pump says aloud (DU, ଟ୍ୟାଙ୍କର, ଭାଲ୍ଭ, ଗାସ୍କେଟ୍). Only the scenarios whose meaning
 * is beyond doubt have one (the box shows the portal's English alone for the rest, as
 * it does for Hindi): "sabotage, bomb blast, threat" (e14) has none. NOT YET READ BY AN
 * ODIA SPEAKER: someone who reads Odia must check these before the first Odia outlet
 * files a drill.
 */
const SCENARIO_GLOSS_OR: Readonly<Record<string, string>> = {
  e1: 'ଫ୍ଲାଞ୍ଜ, ପାଇପ୍ ବା ଭାଲ୍ଭରୁ ତେଲ ଲିକେଜ୍',
  e2: 'ପାଇପରେ ଛୋଟ ଛିଦ୍ରରୁ ଲିକେଜ୍',
  e3: 'ଗାସ୍କେଟ୍ ଖରାପ ହେବାରୁ ଲିକେଜ୍',
  e4: 'ତେଲ ଖାଲି କରିବା ସମୟରେ ଷ୍ଟୋରେଜ୍ ଟାଙ୍କରୁ ତେଲ ପଡ଼ିଯିବା',
  e6: 'କଳଙ୍କି ଲାଗି ଖରାପ ହେବା',
  e8: 'ରୋଡ୍ ଟ୍ୟାଙ୍କରରେ ସମସ୍ୟା',
  e9: 'ପାଇପ୍ ପୂରା ଫାଟିଯିବା',
  e12: 'ବାହାରର ଭିଡ଼ର ହଙ୍ଗାମା ବା ଜବରଦସ୍ତି ପଶିବା',
  e13: 'ଭୂମିକମ୍ପ, ବନ୍ୟା ଭଳି ପ୍ରାକୃତିକ ବିପର୍ଯ୍ୟୟ',
  e15: 'ଟ୍ୟାଙ୍କରରୁ ତେଲ ଖାଲି କରିବା ସମୟରେ ନିଆଁ ଲାଗିବା',
  e16: 'ଟ୍ୟାଙ୍କରରୁ ତେଲ ଖାଲି କରିବା ସମୟରେ ତେଲ ପଡ଼ିଯିବା',
  e17: 'ପ୍ୟାନେଲରେ ବିଦ୍ୟୁତ୍ ଯୋଗୁଁ ନିଆଁ ଲାଗିବା',
  e18: 'DU ରେ ବିଦ୍ୟୁତ୍ ଯୋଗୁଁ ନିଆଁ ଲାଗିବା',
  e19: 'ସେଲ୍ସ ବିଲ୍ଡିଂରେ ବିଦ୍ୟୁତ୍ ଯୋଗୁଁ ନିଆଁ ଲାଗିବା',
  e20: 'କର୍ମଚାରୀ ବା ଠିକା ଶ୍ରମିକଙ୍କୁ ବିଦ୍ୟୁତ୍ ଝଟକା',
  e21: 'ଗ୍ରାହକଙ୍କ ଗାଡ଼ିରେ ନିଆଁ ଲାଗିବା',
  e22: 'ଉଚ୍ଚ ସ୍ଥାନରୁ ପଡ଼ିଯିବା',
  e23: 'DU ରେ ଗାଡ଼ିର ଧକ୍କା, କେବଳ ଲିକେଜ୍',
  e24: 'DU ରେ ଗାଡ଼ିର ଧକ୍କା, ଲିକେଜ୍ ଏବଂ ନିଆଁ',
  e25: 'କର୍ମଚାରୀଙ୍କୁ ଗାଡ଼ିର ଧକ୍କା',
};

/**
 * The same glosses as plain English sentences. English and Hinglish readers never see them (they
 * read the portal's own English); they are the line a language written through the words overlay
 * translates, so every language but Hindi and Odia has an English sentence to key on.
 */
const SCENARIO_GLOSS_EN: Readonly<Record<string, string>> = {
  e1: 'Oil leaking from a flange, pipe or valve',
  e2: 'Leak from a pinhole in a pipe',
  e3: 'Leak because of a faulty gasket',
  e4: 'Oil spilling from the storage tank while unloading',
  e6: 'Damage caused by rust',
  e8: 'Fault in the road tanker',
  e9: 'A pipe bursting completely',
  e12: 'Outside crowd creating a disturbance or forcing its way in',
  e13: 'Natural disaster such as an earthquake or flood',
  e14: 'Sabotage, bomb blast, threat',
  e15: 'Fire while unloading from the tanker',
  e16: 'Oil spill while unloading from the tanker',
  e17: 'Electrical fire in the panel',
  e18: 'Electrical fire in the DU',
  e19: 'Electrical fire in the sales building',
  e20: 'Electric shock to staff or a contract worker',
  e21: 'Fire in a customer’s vehicle',
  e22: 'Fall from a height',
  e23: 'Vehicle hits the DU, leak only',
  e24: 'Vehicle hits the DU, leak and fire',
  e25: 'Vehicle hits a staff member',
};

/**
 * The gloss for a scenario id in the reader's language, or null where there is none
 * (and always for English and Hinglish, who read the portal's own English). Hindi is
 * the default: the function predates the other languages. A language written through the
 * words overlay reads the line written for the English gloss, and nothing until one exists.
 */
export function scenarioGloss(id: string, lang: Lang = 'hi'): string | null {
  if (lang === 'or') return SCENARIO_GLOSS_OR[id] ?? null;
  if (lang === 'hi') return SCENARIO_GLOSS_HI[id] ?? null;
  if (lang === 'hl' || lang === 'en') return null;
  return overlayWord(lang, SCENARIO_GLOSS_EN[id]) ?? null;
}

/**
 * The dropdown's two groups: the ones an outlet really practises first, in the
 * order the server sent them, then the rest.
 */
export function splitScenarios(scenarios: readonly MockDrillScenarioOption[]): {
  common: MockDrillScenarioOption[];
  more: MockDrillScenarioOption[];
} {
  return {
    common: scenarios.filter((s) => s.common),
    more: scenarios.filter((s) => !s.common),
  };
}

/**
 * The scenario's name as the box writes it: the portal's English label, and, in
 * Hindi or Odia, the gloss when there is one. The label stays because it is what the
 * outlet will see on the portal.
 */
export function scenarioName(
  id: string,
  label: string,
  scenarios: readonly MockDrillScenarioOption[],
  lang: Lang = 'hi',
): { label: string; gloss: string | null } {
  const fromList = scenarios.find((s) => s.id === id)?.label;
  return { label: fromList ?? label, gloss: scenarioGloss(id, lang) };
}

/** The drill details the box shows: the open submission's, or the outlet's saved setup. */
export function dependentOf(view: MockDrillView): MockDrillDependentView | null {
  return view.open?.dependent ?? view.setup ?? null;
}

/**
 * The photo in a slot (1 or 2). The server keeps the photos in the order they
 * were given, so slot N is the Nth.
 */
export function photoInSlot(
  dependent: Pick<MockDrillDependentView, 'photos'> | null | undefined,
  slot: 1 | 2,
): MockDrillPhotoView | null {
  return dependent?.photos[slot - 1] ?? null;
}

/** The step the box is on, when it is collecting. */
export function stepOf(view: MockDrillView): MockDrillStep {
  return view.open?.step ?? (view.setup ? 'choose' : 'scenario');
}

/**
 * Whether "वापस" has somewhere to go. The first question has nothing before it,
 * unless a "same / new" choice came first.
 */
export function canGoBack(step: MockDrillStep, view: Pick<MockDrillView, 'setup'>): boolean {
  if (step === 'choose') return false;
  if (step === 'scenario') return view.setup !== null;
  return true;
}

/** dd-mm-yyyy of the day the owner said the drill was done. */
export function drillDay(view: MockDrillView): string | null {
  return formatDmy(view.open?.confirmedDay ?? null);
}

/** The day the report went on the portal, dd-mm-yyyy. */
export function filedDay(view: MockDrillView): string | null {
  return formatDmy(view.open?.submittedAt ?? view.lastSubmittedAt);
}

/**
 * The words under an answer or an upload that did not go through.
 *
 * The server's own words are shown for a refusal (4xx): the route answers in plain
 * words. A rate limit, a dropped connection or a server fault says it its own way,
 * because what the server says there is for engineers.
 */
export function mockDrillErrorText(err: unknown, t: TFunction, what: 'answer' | 'photo'): string {
  if (err instanceof PhotoRejected) {
    return err.reason === 'size' ? t('chat.mockDrillTooBig') : t('chat.mockDrillBadType');
  }
  if (err instanceof ApiError) {
    if (err.status === 429) return t('chat.portalRateLimited');
    const words = err.message.trim();
    if (err.status >= 400 && err.status < 500) {
      // A sentence the app knows is said in the reader's language; any other is shown as sent.
      const known = refusalLine(err, t);
      if (known) return known;
      if (words) return words;
    }
  }
  return what === 'photo' ? t('chat.duOtpFileFailed') : t('chat.portalSaveFailed');
}
