import * as React from 'react';
import { create } from 'zustand';

import { useLangStore, type Lang } from '@/store/lang';
import {
  DEALER_LANGUAGES,
  baseLangOf,
  isBaseLang,
  isRtl,
  overlayWord,
  registerWords,
  type WordsTable,
} from '@dk/shared/types';

import { hl } from './i18n.hl';
import { plannerMessages } from './i18n.planner';
import { refusalMessages } from './i18n.refusals';
import { rtlReady } from './textDir';

/**
 * Tiny, framework-free i18n for the dealer app (ADR 0008).
 *
 * Two mechanisms, one convention:
 *  - `t(key, vars?)` for UI strings we author — one typed message per concept.
 *  - `pick(lang, en, hi, or?)` for bilingual DATA already shipped as `labelEn`/`labelHi`
 *    sibling fields on the shared contracts (and, where the data has one, `labelOr`
 *    for an Odia reader). A language with a words overlay (`shared/src/words/<code>.ts`,
 *    keyed by the English text) reads its line for that English text; otherwise the English.
 *
 * Keys are dot-namespaced and every value is `{ en, hi }`. The catalog is a
 * single typed object so a MISSING KEY IS A COMPILE ERROR (`t('nav.nope')` fails
 * typechecking). Interpolation uses `{var}` placeholders.
 *
 * Every other language (`shared/types/dealerLanguage.ts`) has its OWN file,
 * `i18n.<code>.ts`. Hinglish (`i18n.hl.ts`) is a BASE language: typed
 * `Record<MessageKey, string>`, so a key added here and not written there is a compile
 * error. The ten MORE languages (or bn mr te ta gu ur kn ml pa) are PARTIAL
 * (`Partial<Record<MessageKey, string>>`): a key they lack reads English, `npm run lang:check`
 * lists the gaps and never blocks a new key. They are loaded lazily, one chunk per language
 * (`loadCatalog`), only when somebody reads that language — adding a language needs no edit here:
 * drop `i18n.<code>.ts` next to this file (ADR 0062, docs/how-to-add-a-language.md).
 */
export interface LangMessage {
  en: string;
  hi: string;
}

export const messages = {
  /* ── common ─────────────────────────────────────────────────────────── */
  'common.loading': { en: 'Loading…', hi: 'लोड हो रहा है…' },
  'common.done': { en: 'Done', hi: 'हो गया' },
  'common.cancel': { en: 'Cancel', hi: 'रद्द करें' },
  'common.required': { en: 'Required', hi: 'ज़रूरी है' },
  'common.dismiss': { en: 'Dismiss', hi: 'बंद करें' },
  'common.networkError': {
    en: 'Something went wrong. Please check your network and try again.',
    hi: 'कुछ गड़बड़ हो गई। कृपया अपना नेटवर्क जांचें और फिर से कोशिश करें।',
  },
  'common.helpDesc': {
    en: "Please check your network and try again. If it keeps happening, send us a message in Chat and we'll help.",
    hi: 'कृपया अपना नेटवर्क जांचें और फिर कोशिश करें। अगर बार-बार हो, तो चैट में हमें लिखें, हम मदद करेंगे।',
  },
  'common.retry': { en: 'Try again', hi: 'फिर कोशिश करें' },
  'common.back': { en: 'Back', hi: 'वापस' },
  'common.moreOptions': { en: 'More options', hi: 'और विकल्प' },
  'common.loadFailed': {
    en: "Couldn't load this. Check your network and try again.",
    hi: 'यह लोड नहीं हो सका। नेटवर्क जांचें और फिर कोशिश करें।',
  },

  /* ── app ────────────────────────────────────────────────────────────── */
  'app.brand': { en: 'Dealer Kavach', hi: 'डीलर कवच' },
  'app.stillLoading': {
    en: 'Still loading — the connection is slow.',
    hi: 'अभी लोड हो रहा है — नेटवर्क धीमा है।',
  },

  /* ── auth / login ───────────────────────────────────────────────────── */
  'auth.welcome': { en: 'Welcome back', hi: 'फिर से स्वागत है' },
  'auth.subtitle': {
    en: 'Sign in to chat with the MDG team.',
    hi: 'MDG टीम से बात करने के लिए साइन इन करें।',
  },
  'auth.email': { en: 'Email', hi: 'ईमेल' },
  // One box for both: a dealer's mobile number is the name most of them sign in
  // with, an email still works.
  'auth.identifier': { en: 'Mobile number or email', hi: 'मोबाइल नंबर या ईमेल' },
  'auth.identifierPlaceholder': {
    en: 'Your mobile number or email',
    hi: 'अपना मोबाइल नंबर या ईमेल लिखिए',
  },
  'auth.identifierRequired': {
    en: 'Enter your mobile number or email',
    hi: 'अपना मोबाइल नंबर या ईमेल भरिए',
  },
  'auth.identifierInvalid': {
    en: 'Enter a 10-digit mobile number or a valid email',
    hi: '10 अंकों का मोबाइल नंबर या सही ईमेल लिखिए',
  },
  'auth.password': { en: 'Password', hi: 'पासवर्ड' },
  'auth.showPassword': { en: 'Show password', hi: 'पासवर्ड दिखाएं' },
  'auth.hidePassword': { en: 'Hide password', hi: 'पासवर्ड छुपाएं' },
  'auth.emailInvalid': { en: 'Enter a valid email', hi: 'सही ईमेल भरें' },
  'auth.passwordRequired': {
    en: 'Enter your password',
    hi: 'अपना पासवर्ड भरें',
  },
  'auth.signIn': { en: 'Sign in', hi: 'साइन इन करें' },
  // A dealer chooses their own password when they register, and signs in with
  // it: at once from the app when the account opens straight away.
  'auth.noLogin': {
    en: 'No account yet? Register your pump and choose your own password. Then sign in with your mobile number and that password.',
    hi: 'अभी खाता नहीं है? अपना पंप रजिस्टर कीजिए और अपना पासवर्ड चुनिए। फिर अपने मोबाइल नंबर और उसी पासवर्ड से साइन इन कीजिए।',
  },
  'auth.register': { en: 'Register your pump', hi: 'अपना पंप रजिस्टर करें' },
  // Above the toll-free number on the sign-in screen, and the hours under it.
  'auth.helpTitle': { en: 'Need help? Call MDG, toll-free', hi: 'मदद चाहिए? MDG को फ़ोन कीजिए, कॉल मुफ़्त है' },
  'auth.helpHours': { en: '9am to 9pm, every day', hi: 'सुबह 9 से रात 9 तक, हर दिन' },
  'auth.loginFailed': {
    en: "That mobile number, email or password didn't work. Try again, or tap \"Forgot your password?\".",
    hi: 'यह मोबाइल नंबर, ईमेल या पासवर्ड सही नहीं है। फिर कोशिश कीजिए, या "पासवर्ड भूल गए?" दबाइए।',
  },
  // A mobile number two accounts share (one owner, two pumps): only an email can
  // tell them apart.
  'auth.multipleAccounts': {
    en: 'This number has more than one account. Sign in with your email.',
    hi: 'इस नंबर पर एक से ज़्यादा खाते हैं। अपने ईमेल से साइन इन कीजिए।',
  },
  'auth.tooManyTries': {
    en: 'Too many tries. Please wait a little and try again.',
    hi: 'बहुत बार कोशिश हो गई। थोड़ी देर बाद फिर कोशिश कीजिए।',
  },
  'auth.accountInactive': {
    en: 'This account is not active right now. Please contact the MDG team.',
    hi: 'यह खाता अभी चालू नहीं है। MDG की टीम से संपर्क कीजिए।',
  },
  /* ── forgot password ─────────────────────────────────────────────────── */
  // A code on WhatsApp or by email, then a new password. "Ask the team to call me"
  // is what is left of the old way: the whole sheet while no code can be sent, a
  // small link under every step otherwise.
  'auth.forgot': { en: 'Forgot your password?', hi: 'पासवर्ड भूल गए?' },
  'auth.mobile.verify': { en: 'Verify your code', hi: 'कोड की पुष्टि करें' },
  'auth.mobile.newPassword': { en: 'Choose a new password', hi: 'नया पासवर्ड चुनें' },
  'auth.forgotTitle': { en: 'Forgot your password?', hi: 'पासवर्ड भूल गए?' },
  'auth.forgotIntro': {
    en: 'Type your mobile number or email. The MDG team will call you on your registered number.',
    hi: 'अपना मोबाइल नंबर या ईमेल लिखिए। MDG की टीम आपके रजिस्टर्ड नंबर पर कॉल करेगी।',
  },
  'auth.forgotIntroCode': {
    en: 'Type your mobile number or email. We will send you a code to choose a new password.',
    hi: 'अपना मोबाइल नंबर या ईमेल लिखिए। नया पासवर्ड बनाने के लिए हम आपको एक कोड भेजेंगे।',
  },
  'auth.forgotSend': { en: 'Send', hi: 'भेजिए' },
  'auth.forgotContinue': { en: 'Continue', hi: 'आगे बढ़िए' },
  'auth.forgotDone': { en: 'The MDG team will call you.', hi: 'MDG की टीम आपको कॉल करेगी।' },
  'auth.forgotOk': { en: 'OK', hi: 'ठीक है' },
  'auth.resetWhere': { en: 'Where should we send the code?', hi: 'कोड कहाँ भेजें?' },
  'auth.resetByWhatsapp': { en: 'On WhatsApp', hi: 'WhatsApp पर' },
  'auth.resetByEmail': { en: 'By email', hi: 'ईमेल पर' },
  // The same words whether or not the number or email is on an account.
  'auth.resetSent': {
    en: 'If this account exists, a code has been sent.',
    hi: 'अगर यह खाता है तो कोड भेज दिया गया है।',
  },
  'auth.resetCode': { en: 'The 6-digit code', hi: '6 अंकों का कोड' },
  'auth.resetCodeShort': { en: 'Enter all 6 digits', hi: 'कोड के सभी 6 अंक भरिए' },
  'auth.resetCodeInvalid': {
    en: 'That code is wrong or has expired.',
    hi: 'कोड सही नहीं है या पुराना हो गया।',
  },
  'auth.resetSendAgain': { en: 'Send again', hi: 'फिर से भेजिए' },
  'auth.resetSendAgainIn': { en: 'Send again in {n} s', hi: '{n} सेकंड में फिर से भेज सकेंगे' },
  'auth.resetNoCode': {
    en: 'No code? Ask the team to call you',
    hi: 'कोड नहीं मिला? टीम से कॉल के लिए कहिए',
  },
  'auth.resetNewIntro': { en: 'Now choose your new password.', hi: 'अब अपना नया पासवर्ड चुनिए।' },
  'auth.resetSave': { en: 'Save new password', hi: 'नया पासवर्ड सेव करें' },
  'auth.resetDone': {
    en: 'Your new password is set. Sign in now.',
    hi: 'नया पासवर्ड बन गया। अब साइन इन कीजिए।',
  },
  'auth.resetExpired': {
    en: 'This reset has expired. Please start again.',
    hi: 'यह रीसेट पुराना हो गया है। कृपया फिर से शुरू कीजिए।',
  },
  /* ── the screen after signing in with a temporary password ───────────── */
  'auth.forcedTitle': { en: 'Create a new password', hi: 'नया पासवर्ड बनाइए' },
  'auth.forcedIntro': {
    en: 'You signed in with a password the MDG team gave you. Before you go on, choose a password of your own.',
    hi: 'आपने MDG की टीम का दिया हुआ पासवर्ड इस्तेमाल किया है। आगे बढ़ने से पहले अपना खुद का पासवर्ड बनाइए।',
  },
  'auth.forcedCurrent': { en: 'The password you were given', hi: 'जो पासवर्ड आपको मिला था' },
  'auth.forcedConfirm': { en: 'New password again', hi: 'नया पासवर्ड दोबारा' },
  'auth.forcedSave': { en: 'Save and continue', hi: 'सेव करके आगे बढ़िए' },
  'auth.forcedSignOut': { en: 'Sign out', hi: 'साइन आउट' },
  'auth.forcedCurrentWrong': {
    en: "That is not the password you were given. Check it and try again.",
    hi: 'यह वो पासवर्ड नहीं है जो आपको मिला था। जाँचकर फिर कोशिश कीजिए।',
  },
  'auth.forcedMustDiffer': {
    en: 'Choose a password different from the one you were given',
    hi: 'जो पासवर्ड मिला था, उससे अलग पासवर्ड चुनिए',
  },

  /* ── register (the website's enrolment form, inside the app) ─────────── */
  // The Hindi wording follows the website's enrolment page word for word where
  // the two say the same thing, so a dealer who has seen one recognises the other.
  'register.title': { en: 'Register your pump', hi: 'अपना पंप रजिस्टर करें' },
  'auth.mobile.signInTitle': { en: 'Sign in to Dealer Kavach', hi: 'डीलर कवच में साइन इन करें' },
  'welcome.mobile.existing': { en: 'Register your operating outlet', hi: 'चल रहे पंप का रजिस्ट्रेशन' },
  'welcome.mobile.planned': { en: 'Get help with a new outlet', hi: 'नए पंप के लिए मदद लें' },
  'register.mobile.edit': { en: 'Edit {section}', hi: '{section} बदलें' },
  'register.step.account': { en: 'Your account', hi: 'आपका खाता' },
  'register.step.outlet': { en: 'Your pump', hi: 'आपका पंप' },
  'register.step.consent': { en: 'Review and submit', hi: 'जाँचें और भेजें' },
  'register.step.next': { en: 'Continue', hi: 'आगे बढ़ें' },
  'register.intro': {
    en: 'Fill in your details and choose a password. You sign in with your mobile number and that password.',
    hi: 'अपनी जानकारी भरिए और अपना पासवर्ड चुनिए। आप अपने मोबाइल नंबर और उसी पासवर्ड से साइन इन करेंगे।',
  },
  // On top of Register, which is the first screen on a phone nobody has signed in on.
  'register.alreadyRegistered': { en: 'Already registered?', hi: 'पहले से रजिस्टर्ड हैं?' },
  'register.back': { en: 'Back to sign in', hi: 'साइन इन पर वापस' },
  'register.optional': { en: '(optional)', hi: '(ज़रूरी नहीं)' },
  'register.name': { en: 'Your name', hi: 'आपका नाम' },
  'register.namePlaceholder': { en: 'Ramesh Kumar', hi: 'रमेश कुमार' },
  'register.mobile': { en: 'Your mobile', hi: 'आपका मोबाइल' },
  'register.mobilePlaceholder': { en: 'Your mobile number', hi: 'अपना मोबाइल नंबर' },
  // The password the dealer chooses here is what they sign in with, together with
  // the mobile number above it.
  'register.password': { en: 'Choose a password', hi: 'पासवर्ड चुनिए' },
  'register.passwordHint': {
    en: 'At least 8 characters. You will sign in with your mobile number and this password.',
    hi: 'कम से कम 8 अक्षर। इसी पासवर्ड और अपने मोबाइल नंबर से साइन इन करेंगे।',
  },
  'register.confirmPassword': { en: 'Password again', hi: 'पासवर्ड दोबारा' },
  'register.passwordTooLong': {
    en: 'Use at most 200 characters',
    hi: 'ज़्यादा से ज़्यादा 200 अक्षर',
  },
  'register.email': { en: 'Your email', hi: 'आपका ईमेल' },
  'register.emailPlaceholder': { en: 'Enter your email', hi: 'अपना ईमेल लिखिए' },
  'register.siteType': { en: 'Site type', hi: 'साइट का प्रकार' },
  'register.pumpName': { en: 'Pump name', hi: 'पंप का नाम' },
  'register.pumpNamePlaceholder': { en: "Your pump's name", hi: 'अपने पंप का नाम' },
  'register.sapCode': { en: 'SAP code', hi: 'SAP कोड' },
  'register.sapCodePlaceholder': { en: 'Your SAP code', hi: 'अपना SAP कोड' },
  // The link sits inside the sentence, and in Hindi the verb lands after it,
  // so the tail carries the verb as well as the full stop.
  // The one tick also covers WhatsApp messages about the account: the approval
  // message and the bill reach the dealer there.
  'register.agreeLead': { en: 'I have read and accept the', hi: 'मैंने' },
  'register.termsLink': { en: 'Terms & Conditions', hi: 'नियम व शर्तें' },
  'register.agreeTail': {
    en: ', and I agree to get messages about my account on WhatsApp.',
    hi: ' पढ़ ली हैं और मुझे मंज़ूर हैं, और मैं अपने खाते से जुड़े संदेश WhatsApp पर पाने के लिए सहमत हूँ।',
  },
  // The link inside the sentence drops out of the box's spoken name, so the
  // box carries the whole sentence itself.
  'register.agreeAria': {
    en: 'I accept the Terms and Conditions and agree to get messages about my account on WhatsApp',
    hi: 'नियम व शर्तें मुझे मंज़ूर हैं और मैं अपने खाते से जुड़े संदेश WhatsApp पर पाने के लिए सहमत हूँ',
  },
  'register.nameRequired': { en: 'Enter your name', hi: 'अपना नाम भरिए' },
  'register.mobileInvalid': {
    en: 'Enter a 10-digit mobile number that starts with 6, 7, 8 or 9',
    hi: '10 अंकों का मोबाइल नंबर लिखिए, जो 6, 7, 8 या 9 से शुरू हो',
  },
  'register.siteTypeRequired': {
    en: 'Choose Type A or Type B',
    hi: 'Type A या Type B चुनिए',
  },
  'register.sapCodeRequired': { en: 'Enter your SAP code', hi: 'अपना SAP कोड भरिए' },
  'register.agreeRequired': {
    en: 'Read and accept the Terms & Conditions to continue',
    hi: 'आगे बढ़ने के लिए नियम व शर्तें पढ़कर मंज़ूर कीजिए',
  },
  'register.submit': { en: 'Submit', hi: 'भेजिए' },
  'register.privacy': {
    en: 'We will never share your details.',
    hi: 'आपकी जानकारी हम किसी के साथ साझा नहीं करेंगे।',
  },
  // The website answers an error when it could not hand the registration to MDG,
  // so a dealer who sees this has NOT registered and should try again.
  'register.failed': {
    en: "Your registration could not be completed. Check your network and try again.",
    hi: 'आपका रजिस्ट्रेशन पूरा नहीं हो सका। नेटवर्क जांचें और फिर कोशिश करें।',
  },
  'register.couldNotOpen': {
    en: 'We could not open your account. Check your details and try again. If you already have an account, sign in.',
    hi: 'आपका खाता नहीं खुल सका। जानकारी जाँचकर फिर कोशिश करें। अगर आपका खाता है, तो साइन इन करें।',
  },
  'register.successBadge': { en: 'Registration received', hi: 'नामांकन मिल गया' },
  'register.successTitle': {
    en: 'You are registered.',
    hi: 'रजिस्ट्रेशन हो गया।',
  },
  // A person at MDG looks at this registration first (the account did not open at once).
  'register.successBody': {
    en: 'The MDG team will check it, and a WhatsApp message will tell you when your account is ready. Then sign in with your mobile number and this same password.',
    hi: 'MDG टीम इसे देखेगी, और खाता तैयार होते ही WhatsApp पर संदेश आएगा। फिर अपने मोबाइल नंबर और इसी पासवर्ड से साइन इन करें।',
  },
  // The account opened, but signing in straight after did not go through.
  'register.readyBadge': { en: 'Account ready', hi: 'खाता तैयार' },
  'register.readyTitle': { en: 'Your account is ready.', hi: 'आपका खाता तैयार है।' },
  'register.readyBody': {
    en: 'Sign in with your mobile number and the password you just chose.',
    hi: 'अपने मोबाइल नंबर और अभी चुने पासवर्ड से साइन इन करें।',
  },
  // This mobile already signs in to an account: registering twice, or a second pump.
  'register.existingBadge': { en: 'Already registered', hi: 'पहले से रजिस्टर्ड' },
  'register.existingTitle': {
    en: 'This mobile number already has an account.',
    hi: 'इस मोबाइल नंबर पर खाता पहले से है।',
  },
  'register.existingBody': {
    en: 'Sign in with it. Forgot the password? Tap "Forgot your password?" on the sign-in screen. If this is another pump of yours, the MDG team will contact you to add it.',
    hi: 'इसी नंबर से साइन इन करें। पासवर्ड भूल गए? साइन-इन स्क्रीन पर "पासवर्ड भूल गए?" दबाइए। अगर यह आपका दूसरा पंप है, तो MDG टीम इसे जोड़ने के लिए संपर्क करेगी।',
  },
  // This mobile already has an account (a dealer we served before the app, or a second
  // try): a WhatsApp code opens it with the password just chosen (`WelcomeBackCard`).
  'register.welcomeBackBadge': { en: 'Already with MDG', hi: 'पहले से MDG के साथ' },
  'register.welcomeBackTitle': {
    en: 'Welcome! Your account is already here.',
    hi: 'स्वागत है! आपका खाता पहले से बना हुआ है।',
  },
  'register.welcomeBackBody': {
    en: 'We have sent a 6-digit code on WhatsApp to {mobile}. Type it below and your account opens, with the password you just chose.',
    hi: 'हमने {mobile} पर WhatsApp पर 6 अंकों का कोड भेजा है। उसे नीचे लिखिए, आपका खाता खुल जाएगा — अभी चुने पासवर्ड के साथ।',
  },
  'register.welcomeBackSending': {
    en: 'Sending the code on WhatsApp…',
    hi: 'WhatsApp पर कोड भेज रहे हैं…',
  },
  'register.welcomeBackOpen': { en: 'Open my account', hi: 'मेरा खाता खोलिए' },
  'register.welcomeBackSignIn': {
    en: 'Your password is set. Sign in with your mobile number and that password.',
    hi: 'आपका पासवर्ड सेट हो गया। मोबाइल नंबर और वही पासवर्ड डालकर साइन इन कीजिए।',
  },
  'register.successEmail': {
    en: 'A welcome email is on its way to {email}.',
    hi: '{email} पर एक स्वागत ईमेल भी भेजा गया है।',
  },
  'register.termsEyebrow': { en: 'The agreement', hi: 'यह समझौता' },
  'register.termsTitle': { en: 'Terms & Conditions', hi: 'नियम व शर्तें' },
  'register.close': { en: 'Close', hi: 'बंद कीजिए' },
  'register.agreeContinue': { en: 'I agree & continue', hi: 'मंज़ूर है, आगे बढ़िए' },
  // The website's footnote ends on "Call us"; the app has no phone link, so
  // only the sentence about Annexure-I is kept.
  'register.annexure': {
    en: 'Services and rates are set out in Annexure-I; anything outside it is negotiated between both parties.',
    hi: 'कौन सी सेवाएँ और उनके कितने पैसे, यह सब Annexure-I में लिखा है। उससे बाहर का कोई भी काम दोनों पक्ष आपस में बात करके तय करते हैं।',
  },
  // Shown on the Hindi screen only: a translation of a contract is not the
  // contract. The English line exists because every key needs both, and is
  // never drawn — on the English screen the clauses already are the original.
  'register.bindingNotice': {
    en: 'The English text is the binding one.',
    hi: 'यह हिंदी अनुवाद सिर्फ़ आपकी सुविधा के लिए है, ताकि आप समझ सकें कि आप किस बात पर हामी भर रहे हैं। क़ानूनी तौर पर अंग्रेज़ी वाली शर्तें ही मान्य होंगी।',
  },
  'register.showEnglish': { en: 'Read the English original', hi: 'अंग्रेज़ी मूल पढ़िए' },
  'register.showHindi': { en: 'Read in Hindi', hi: 'हिंदी में पढ़िए' },

  /* ── chat ───────────────────────────────────────────────────────────── */
  'chat.support': { en: 'Owner chat', hi: 'मालिक चैट' },
  'chat.supportName': { en: 'Support', hi: 'सहायता' },
  'chat.send': { en: 'Send', hi: 'भेजें' },
  'chat.takePhoto': {
    en: 'Take a photo',
    hi: 'फोटो खींचें',
  },
  'chat.closePreview': { en: 'Close preview', hi: 'बंद करें' },
  'chat.recordVoice': {
    en: 'Record voice message',
    hi: 'वॉइस मैसेज रिकॉर्ड करें',
  },
  'chat.sendVoice': { en: 'Send voice message', hi: 'वॉइस मैसेज भेजें' },
  'chat.cancelRecording': {
    en: 'Cancel recording',
    hi: 'रिकॉर्डिंग रद्द करें',
  },
  'chat.voiceMessage': { en: 'Voice message', hi: 'वॉइस मैसेज' },
  'chat.recorded': { en: 'Recorded', hi: 'रिकॉर्ड हो गया' },
  'chat.removeVoice': { en: 'Remove voice message', hi: 'वॉइस मैसेज हटाएं' },
  'chat.removeAttachment': { en: 'Remove attachment', hi: 'अटैचमेंट हटाएं' },
  'chat.playVoice': { en: 'Play voice message', hi: 'वॉइस मैसेज चलाएं' },
  'chat.pauseVoice': { en: 'Pause voice message', hi: 'वॉइस मैसेज रोकें' },
  'chat.slideToCancel': { en: 'Slide to cancel', hi: 'रद्द करने के लिए खिसकाएं' },
  'chat.micBlocked': {
    en: "Can't access the microphone",
    hi: 'माइक्रोफ़ोन एक्सेस नहीं हो पा रहा',
  },
  // "Allow it in Settings" is the right advice for a REFUSED mic and nothing else.
  // If the mic is busy, or absent, or the page is insecure, that instruction sends
  // the dealer to a screen where the permission is already on — they follow it,
  // nothing changes, and they report the mic as broken again. One message per cause.
  'chat.micBlockedHint': {
    en: 'Allow microphone access for Dealer Kavach in your phone Settings, then try again.',
    hi: 'फ़ोन की सेटिंग में Dealer Kavach को माइक्रोफ़ोन की अनुमति दें, फिर दोबारा कोशिश करें।',
  },
  'chat.micMissing': {
    en: 'No microphone found on this phone',
    hi: 'इस फ़ोन में माइक्रोफ़ोन नहीं मिला',
  },
  'chat.micMissingHint': {
    en: 'You can still type your message, or send a photo.',
    hi: 'आप संदेश टाइप कर सकते हैं, या फोटो भेज सकते हैं।',
  },
  'chat.micOpenSettings': { en: 'Open settings', hi: 'सेटिंग खोलें' },
  'chat.micUnavailable': {
    en: "Voice notes don't work on this phone",
    hi: 'इस फ़ोन में वॉइस नोट नहीं चलते',
  },
  'chat.micUnavailableHint': {
    en: 'Please type your message instead. We are looking into it.',
    hi: 'कृपया संदेश टाइप कीजिए। हम इसे देख रहे हैं।',
  },
  'chat.releaseToCancel': {
    en: 'Release to cancel',
    hi: 'छोड़ें, रद्द हो जाएगा',
  },
  'chat.recordingLocked': {
    en: 'Recording… tap Send when done',
    hi: 'रिकॉर्ड हो रहा है… हो जाए तो भेजें दबाएं',
  },

  /* ── the voice-note bar: starting, failing, and the review step ─────────
     WHAT THE MIC FAILURE SAYS, AND WHAT IT NO LONGER SAYS. "The microphone is
     being used by another app" was shown for every start that failed, and on
     the Android app that was nearly every press — the real cause was the app
     itself (see lib/micPolicy). We never knew another app had the mic, so we
     no longer say so. Only `micMutedMid` names a call, and only because the
     phone itself told us it took the mic away mid-recording. */
  'chat.micStarting': { en: 'Starting mic…', hi: 'माइक चालू हो रहा है…' },
  'chat.slideToLock': { en: 'Slide up to lock', hi: 'ऊपर खिसकाएं — लॉक' },
  'chat.micFailedTitle': { en: "The mic didn't start", hi: 'माइक चालू नहीं हो पाया' },
  'chat.micFailedHint': {
    en: "Try again. If you're on a call, finish it first.",
    hi: 'फिर से कोशिश कीजिए। फ़ोन पर कॉल चल रही हो तो पहले उसे खत्म कीजिए।',
  },
  'chat.micTryAgain': { en: 'Try again', hi: 'फिर से कोशिश करें' },
  'chat.micTypeInstead': { en: 'Type instead', hi: 'टाइप करके भेजें' },
  // The phone handed over a mic it was already using — the track arrived muted.
  // Certain, so it may name the likely cause.
  'chat.micMutedTitle': {
    en: 'The phone is using the mic right now (a call?)',
    hi: 'फ़ोन अभी माइक इस्तेमाल कर रहा है (कॉल?)',
  },
  'chat.micMutedHint': {
    en: 'Finish the call, then try again.',
    hi: 'कॉल खत्म कीजिए, फिर से कोशिश कीजिए।',
  },
  'chat.micMutedMid': {
    en: 'The phone took the mic (a call?) — recording paused. Send what was recorded, or delete it.',
    hi: 'फ़ोन माइक इस्तेमाल कर रहा है (कॉल?) — रिकॉर्डिंग रोक दी। जो रिकॉर्ड हुआ वो भेजें या मिटाएं।',
  },
  // An Android app built before the mic fix. Two versions: before the new app is
  // on the Play Store (nothing to update to yet) and after.
  'chat.micUpdateLaterTitle': {
    en: 'Voice messages will work after the next app update',
    hi: 'आवाज़ वाले संदेश ऐप के अगले अपडेट के बाद चलेंगे',
  },
  'chat.micUpdateLaterHint': {
    en: 'Until then, please type your message.',
    hi: 'तब तक संदेश टाइप करके भेजिए।',
  },
  'chat.micUpdateTitle': {
    en: 'Voice messages need the latest Dealer Kavach.',
    hi: 'आवाज़ वाले संदेश के लिए Dealer Kavach का नया वर्शन चाहिए।',
  },
  'chat.micUpdateButton': { en: 'Update from Play Store', hi: 'Play Store से अपडेट करें' },
  'chat.micRefusedTitle': { en: 'Microphone permission is off', hi: 'माइक की अनुमति बंद है' },
  'chat.micRefusedHint': {
    en: 'Tap Allow, then choose “Allow” on the next screen.',
    hi: '“अनुमति दें” दबाइए, फिर अगली स्क्रीन पर “Allow” चुनिए।',
  },
  // Android 11 and later has no "Allow" button for the mic, only "While using
  // the app". The Hindi names both, because many phones are set to English
  // while the dealer reads this app in Hindi.
  'chat.micRefusedHintAndroid': {
    en: 'Tap Allow, then choose “While using the app” on the next screen.',
    hi: '“अनुमति दें” दबाइए, फिर अगली स्क्रीन पर “While using the app / ऐप इस्तेमाल करते समय” चुनिए।',
  },
  'chat.micAllow': { en: 'Allow', hi: 'अनुमति दें' },
  'chat.micSettingsTitle': {
    en: 'Turn on the microphone in Settings',
    hi: 'सेटिंग में माइक चालू कीजिए',
  },
  'chat.micSettingsHint': {
    en: 'Open Settings, turn on Microphone for Dealer Kavach, then come back and press the mic.',
    hi: 'सेटिंग खोलिए, Dealer Kavach के लिए माइक्रोफ़ोन चालू कीजिए, फिर वापस आकर माइक दबाइए।',
  },
  'chat.micExplainer': {
    en: 'To send voice messages, Dealer Kavach needs the microphone. On the next screen, tap Allow.',
    hi: 'आवाज़ से संदेश भेजने के लिए Dealer Kavach को माइक चाहिए। अगली स्क्रीन पर “Allow / अनुमति दें” दबाइए।',
  },
  'chat.micExplainerAndroid': {
    en: 'To send voice messages, Dealer Kavach needs the microphone. On the next screen, tap “While using the app”.',
    hi: 'आवाज़ से संदेश भेजने के लिए Dealer Kavach को माइक चाहिए। अगली स्क्रीन पर “While using the app / ऐप इस्तेमाल करते समय” दबाइए।',
  },
  'chat.micExplainerOk': { en: 'OK', hi: 'ठीक है' },
  // The phone says the mic is allowed, yet it still refuses to open it. Asking
  // again cannot help; on an iPhone in particular, only a fresh start of the
  // app clears it.
  'chat.micRestartTitle': {
    en: "The mic is allowed, but it won't start",
    hi: 'माइक की अनुमति है, फिर भी चालू नहीं हो रहा',
  },
  'chat.micRestartHint': {
    en: 'Close the app completely, open it again, then press the mic.',
    hi: 'ऐप पूरी तरह बंद करके फिर से खोलिए, फिर माइक दबाइए।',
  },
  // A press while the last note is still being saved. That note is kept and
  // still goes; the press just has to come again a moment later.
  'chat.voiceStillSaving': {
    en: 'The last voice message is still being saved. Press the mic again in a moment.',
    hi: 'पिछला आवाज़ वाला संदेश अभी सेव हो रहा है। एक पल बाद माइक फिर से दबाइए।',
  },
  'chat.voiceReviewStopped': {
    en: 'Recording stopped. Send what was recorded, or delete it.',
    hi: 'रिकॉर्डिंग रुक गई। जो रिकॉर्ड हुआ वो भेजें या मिटाएं।',
  },
  'chat.voiceSilent': {
    en: 'No sound was recorded — is the mic covered? Try again.',
    hi: 'आवाज़ रिकॉर्ड नहीं हुई — माइक ढका तो नहीं? फिर से बोलिए।',
  },
  'chat.voiceRecordAgain': { en: 'Record again', hi: 'फिर से रिकॉर्ड करें' },
  'chat.voiceSendAnyway': { en: 'Send anyway', hi: 'फिर भी भेजें' },
  'chat.voiceLost': {
    en: 'The recording was lost. Please record it again.',
    hi: 'रिकॉर्डिंग खो गई। कृपया फिर से रिकॉर्ड कीजिए।',
  },
  'chat.stillConnecting': {
    en: 'Still connecting. Please wait a moment and try again.',
    hi: 'अभी जुड़ रहे हैं। कृपया थोड़ी देर रुककर फिर कोशिश करें।',
  },
  'chat.sendFailed': {
    en: "Your message didn't go through. Please check your network and try again.",
    hi: 'आपका संदेश नहीं पहुंचा। कृपया अपना नेटवर्क जांचें और फिर कोशिश करें।',
  },
  'chat.voiceSendFailed': {
    en: "We couldn't send your voice message. Please check your network and try again.",
    hi: 'आपका वॉइस मैसेज नहीं भेजा जा सका। कृपया अपना नेटवर्क जांचें और फिर कोशिश करें।',
  },
  'chat.fileSendFailed': {
    en: "We couldn't send {name}. Please check your network and try again.",
    hi: '{name} नहीं भेजा जा सका। कृपया अपना नेटवर्क जांचें और फिर कोशिश करें।',
  },
  'chat.emptyTitle': { en: 'How can we help?', hi: 'हम आपकी क्या मदद करें?' },
  // Says WHO answers and WHERE, and nothing about how fast or by what. It is
  // true whether a person or the first line writes the reply, so it never has to
  // change when a dealer's first-line mode does.
  'chat.emptyDesc': {
    en: 'Send a message and the MDG team will answer you here.',
    hi: 'संदेश भेजिए, MDG टीम आपको यहीं जवाब देगी।',
  },
  'chat.quickReportIssue': {
    en: 'Report an issue',
    hi: 'कोई दिक्कत बताएं',
  },
  'chat.quickRequestService': {
    en: 'Request a service',
    hi: 'सेवा के लिए कहें',
  },

  /* ── the AI first line, from the dealer's side ──────────────────────────
     One footnote and a pair of chips. Nothing here says "AI", "bot" or
     "automatic": a dealer does not need to know which desk at MDG answered,
     only that the answer came at once. */


  'chat.today': { en: 'Today', hi: 'आज' },
  'chat.yesterday': { en: 'Yesterday', hi: 'कल' },
  'chat.isTyping': { en: '{name} is typing', hi: '{name} लिख रहे हैं' },
  'chat.mobile.requestDetails': { en: 'Open request', hi: 'अनुरोध खोलें' },
  'chat.mobile.darpan': { en: 'Darpan feedback', hi: 'दर्पण फीडबैक' },
  'chat.mobile.outletDetails': { en: 'Outlet details', hi: 'पंप की जानकारी' },
  'chat.mobile.monthTotal': { en: 'Monthly sales totals', hi: 'महीने की कुल बिक्री' },
  'chat.mobile.signature': { en: 'Letter to sign', hi: 'साइन करने का पत्र' },
  'chat.mobile.darpanPerson': { en: 'Person {n}', hi: 'व्यक्ति {n}' },
  'chat.mobile.darpanDuplicate': { en: 'Each person needs a different mobile number.', hi: 'हर व्यक्ति का अलग मोबाइल नंबर दर्ज करें।' },
  'media.mobile.intro': { en: 'Files and links shared in this chat.', hi: 'इस चैट में भेजी गई फाइलें और लिंक।' },
  'chat.imagePreview': { en: 'Image preview', hi: 'फोटो पूर्वावलोकन' },
  'chat.resetZoom': { en: 'Fit to screen', hi: 'पूरी तस्वीर दिखाएँ' },
  'chat.imageFailed': {
    en: "This picture didn't open. Check your network and try again.",
    hi: 'यह तस्वीर नहीं खुली। नेटवर्क जांचें और फिर कोशिश करें।',
  },
  'chat.mediaLoadFailed': {
    en: "Couldn't load the photos",
    hi: 'फोटो लोड नहीं हो सके',
  },
  'chat.historyLoadFailed': {
    en: "Couldn't load this chat",
    hi: 'यह चैट लोड नहीं हो सकी',
  },
  'chat.voiceTooShort': {
    en: 'Too short to send. Hold the mic a little longer.',
    hi: 'बहुत छोटा था, भेजा नहीं गया। माइक थोड़ी देर और दबाए रखें।',
  },
  'chat.voiceMaxReached': {
    en: 'Ten minutes is the limit — sending what you recorded.',
    hi: 'दस मिनट की सीमा पूरी — जो रिकॉर्ड हुआ वह भेजा जा रहा है।',
  },
  'chat.sessionExpired': {
    en: 'You were signed out — this happens if you sign in on another phone. Please sign in again.',
    hi: 'आप साइन आउट हो गए — ऐसा तब होता है जब किसी दूसरे फ़ोन पर साइन इन किया जाए। कृपया दोबारा साइन इन करें।',
  },
  'chat.managerThread': { en: 'Manager chat', hi: 'मैनेजर चैट' },
  'chat.noConversations': { en: 'No chats yet', hi: 'अभी कोई चैट नहीं' },
  'chat.noConversationsDesc': {
    en: 'Your support chats will appear here.',
    hi: 'आपकी सहायता चैट यहाँ दिखेंगी।',
  },
  'chat.listErrorTitle': {
    en: "We couldn't load your chats",
    hi: 'अभी आपकी चैट लोड नहीं हो पाईं',
  },
  'chat.listErrorDesc': {
    en: 'Your chats are safe. Check your connection and try again.',
    hi: 'आपकी चैट सुरक्षित हैं। कनेक्शन जांचें और फिर कोशिश करें।',
  },
  'chat.retry': { en: 'Try again', hi: 'फिर कोशिश करें' },
  'chat.backToChats': { en: 'Back to chats', hi: 'चैट सूची पर वापस' },
  'chat.conversationNotFound': {
    en: "This chat isn't available.",
    hi: 'यह चैट उपलब्ध नहीं है।',
  },
  'chat.you': { en: 'You', hi: 'आप' },
  'chat.noMessagesYet': { en: 'No messages yet', hi: 'अभी कोई संदेश नहीं' },

  /* ── message actions / reactions / replies ──────────────────────────── */
  'chat.reply': { en: 'Reply', hi: 'जवाब दें' },
  'chat.copy': { en: 'Copy', hi: 'कॉपी करें' },
  'chat.copied': { en: 'Copied', hi: 'कॉपी हो गया' },
  'chat.copyFailed': {
    en: "Couldn't copy the message",
    hi: 'संदेश कॉपी नहीं हो पाया',
  },
  'chat.download': { en: 'Download', hi: 'डाउनलोड करें' },
  'chat.saving': { en: 'Saving…', hi: 'सेव हो रहा है…' },
  'chat.savedToGallery': {
    en: 'Saved to your gallery',
    hi: 'आपकी गैलरी में सेव हो गया',
  },
  // The same words on an iPhone, which has no "gallery" — it has Photos.
  'chat.savedToPhotos': { en: 'Saved to Photos', hi: 'फ़ोटो में सेव हो गया' },
  'chat.downloadingInBrowser': {
    en: 'Download started in your browser',
    hi: 'ब्राउज़र में डाउनलोड शुरू हो गया',
  },
  'chat.downloadFailed': {
    en: "Couldn't download. Please check your network and try again.",
    hi: 'डाउनलोड नहीं हो पाया। कृपया अपना नेटवर्क जांचें और फिर कोशिश करें।',
  },
  // The in-app PDF reader (components/PdfViewer).
  'pdf.loading': { en: 'Opening the file…', hi: 'फ़ाइल खुल रही है…' },
  'pdf.failed': {
    en: "This file couldn't be opened here. Check your network and try again, or save it.",
    hi: 'यह फ़ाइल यहाँ नहीं खुल सकी। नेटवर्क जांचकर फिर कोशिश करें, या इसे सेव कर लें।',
  },
  'pdf.save': { en: 'Save', hi: 'सेव करें' },
  'pdf.pageCount': { en: '{n} pages', hi: '{n} पेज' },
  'pdf.pageN': { en: 'Page {n}', hi: 'पेज {n}' },
  'pdf.zoomIn': { en: 'Zoom in', hi: 'बड़ा करें' },
  'pdf.zoomOut': { en: 'Zoom out', hi: 'छोटा करें' },
  'pdf.firstPagesOnly': {
    en: 'Showing the first {n} pages. Save the file to read the rest.',
    hi: 'पहले {n} पेज दिख रहे हैं। बाकी पढ़ने के लिए फ़ाइल सेव करें।',
  },
  'chat.messageInfo': { en: 'Message info', hi: 'संदेश की जानकारी' },
  'chat.readBy': { en: 'Read by', hi: 'इन्होंने पढ़ा' },
  'chat.deliveredTo': { en: 'Delivered to', hi: 'इन तक पहुंचा' },
  'chat.sentLabel': { en: 'Sent', hi: 'भेजा गया' },
  'chat.reactions': { en: 'Reactions', hi: 'रिएक्शन' },
  'chat.tapToRemove': { en: 'Tap to remove', hi: 'हटाने के लिए दबाएं' },
  'chat.reactionFailed': {
    en: "Your reaction didn't save. Please try again.",
    hi: 'आपका रिएक्शन सेव नहीं हुआ। कृपया फिर कोशिश करें।',
  },
  'chat.replyingTo': { en: 'Replying to {name}', hi: '{name} को जवाब' },
  'chat.cancelReply': { en: 'Cancel reply', hi: 'जवाब रद्द करें' },
  'chat.replyPhoto': { en: 'Photo', hi: 'फोटो' },
  'chat.replyVoice': { en: 'Voice message', hi: 'वॉइस मैसेज' },
  'chat.replyFile': { en: 'File', hi: 'फ़ाइल' },
  'chat.replyVideo': { en: 'Video', hi: 'वीडियो' },
  'chat.originalNotFound': {
    en: 'That message is no longer available',
    hi: 'वह संदेश अब उपलब्ध नहीं है',
  },
  'chat.newMessages': { en: '{n} new messages', hi: '{n} नए संदेश' },
  'chat.scrollToBottom': {
    en: 'Go to the latest message',
    hi: 'सबसे नए संदेश पर जाएं',
  },
  // Whoever at MDG, with no name to show: the dealer only ever sees "MDG".
  'chat.supportFallbackName': { en: 'MDG', hi: 'MDG' },

  /* ── media / docs / links gallery ───────────────────────────────────── */
  'chat.tabMedia': { en: 'Media', hi: 'मीडिया' },
  'chat.tabDocs': { en: 'Docs', hi: 'दस्तावेज़' },
  'chat.tabLinks': { en: 'Links', hi: 'लिंक' },
  'chat.noMedia': { en: 'No photos yet', hi: 'अभी कोई फोटो नहीं' },
  'chat.noDocs': { en: 'No documents yet', hi: 'अभी कोई दस्तावेज़ नहीं' },
  'chat.noLinks': { en: 'No links yet', hi: 'अभी कोई लिंक नहीं' },
  'chat.loadMore': { en: 'Load more', hi: 'और देखें' },

  /* ── profile & team ─────────────────────────────────────────────────── */
  // The "Message us" button on the Profile screen's help line. The key kept its old
  // name (it began life on the Pump health screen, which is gone); renaming it is
  // a separate change with no reader to gain from it.
  'profile.roleOwner': { en: 'Owner', hi: 'मालिक' },
  // The `dealer-staff` LOGIN role — a manager with an app account. Not a warrior
  // (a roster record with no login), so this must not be renamed to "warrior".
  // The admin portal already calls this role "Manager".
  'profile.roleStaff': { en: 'Manager', hi: 'मैनेजर' },
  'profile.roleAdmin': { en: 'Admin', hi: 'एडमिन' },
  'profile.statusActive': { en: 'Active', hi: 'चालू' },
  'profile.statusPaused': { en: 'Paused', hi: 'बंद' },
  'profile.changePassword': { en: 'Change password', hi: 'पासवर्ड बदलें' },
  'profile.currentPassword': {
    en: 'Current password',
    hi: 'मौजूदा पासवर्ड',
  },
  'profile.newPassword': { en: 'New password', hi: 'नया पासवर्ड' },
  'profile.confirmPassword': {
    en: 'Confirm new password',
    hi: 'नया पासवर्ड दोबारा भरें',
  },
  'profile.min8': { en: 'At least 8 characters', hi: 'कम से कम 8 अक्षर' },
  'profile.passwordsDontMatch': {
    en: 'Passwords do not match',
    hi: 'पासवर्ड मेल नहीं खा रहे',
  },
  'profile.passwordChanged': {
    en: 'Your password has been changed',
    hi: 'आपका पासवर्ड बदल गया है',
  },
  'profile.passwordChangeFailed': {
    en: "We couldn't change your password. Please try again, or message us in Chat.",
    hi: 'आपका पासवर्ड नहीं बदल पाए। कृपया फिर कोशिश करें, या चैट में हमें लिखें।',
  },
  'profile.currentPasswordWrong': {
    en: 'That current password is not right.',
    hi: 'मौजूदा पासवर्ड सही नहीं है।',
  },
  'profile.updatePassword': {
    en: 'Update password',
    hi: 'पासवर्ड अपडेट करें',
  },
  'profile.team': { en: 'Team', hi: 'टीम' },
  'profile.invite': { en: 'Invite', hi: 'जोड़ें' },
  'profile.fullName': { en: 'Full name', hi: 'पूरा नाम' },
  'profile.tempPassword': {
    en: 'Temporary password',
    hi: 'अस्थायी पासवर्ड',
  },
  'profile.sendInvite': { en: 'Send invite', hi: 'न्योता भेजें' },
  'profile.managerMobile': {
    en: "Manager's mobile number (they sign in with it)",
    hi: 'मैनेजर का मोबाइल नंबर (इसी से साइन इन करेंगे)',
  },
  'profile.emailOptional': { en: 'Email (optional)', hi: 'ईमेल (ज़रूरी नहीं)' },
  'profile.tempPasswordNote': {
    en: 'Tell your manager this password. They will choose their own when they first sign in.',
    hi: 'यह पासवर्ड अपने मैनेजर को बताइए। पहली बार साइन इन करते ही वे अपना नया पासवर्ड बनाएँगे।',
  },
  // Who the invite is for: the pump's manager, or a partner who is another owner.
  'profile.inviteManager': { en: 'Manager', hi: 'मैनेजर' },
  'profile.invitePartner': { en: 'Partner (another owner)', hi: 'पार्टनर (दूसरे मालिक)' },
  'profile.partnerMobile': {
    en: "Partner's mobile number (they sign in with it)",
    hi: 'पार्टनर का मोबाइल नंबर (इसी से साइन इन करेंगे)',
  },
  'profile.partnerNote': {
    en: 'Tell your partner this password. They choose their own at first sign-in. A partner sees everything you see, and can fill in what MDG asks for.',
    hi: 'यह पासवर्ड अपने पार्टनर को बताइए। पहली बार साइन इन करते ही वे अपना नया पासवर्ड बनाएँगे। पार्टनर वो सब देख सकते हैं जो आप देखते हैं, और MDG जो माँगे वो भर सकते हैं।',
  },
  'profile.partnerAdded': { en: 'Partner added', hi: 'पार्टनर जुड़ गए' },
  'profile.numberHasLogin': {
    en: 'This number already has a Dealer Kavach login. Ask the MDG team in chat.',
    hi: 'इस नंबर से पहले से डीलर कवच लॉगिन है। चैट में MDG टीम से कहें।',
  },
  'profile.tooManyOwners': {
    en: 'Your pump already has 5 owners. Ask the MDG team in chat.',
    hi: 'आपके पंप पर पहले से 5 मालिक हैं। चैट में MDG टीम से कहें।',
  },
  'profile.noTeammates': { en: 'No teammates yet.', hi: 'अभी कोई साथी नहीं।' },
  'profile.actionFailed': {
    en: "That didn't work. Please try again, or message us in Chat.",
    hi: 'यह नहीं हो पाया। कृपया फिर कोशिश करें, या चैट में हमें लिखें।',
  },
  'profile.teammateAdded': { en: 'Teammate added', hi: 'साथी जुड़ गया' },
  'profile.emailInUse': {
    en: 'That email is already used by another login.',
    hi: 'यह ईमेल किसी और लॉगिन में पहले से है।',
  },
  'profile.teammateAddFailed': {
    en: "We couldn't add your teammate. Please try again, or message us in Chat.",
    hi: 'आपका साथी नहीं जुड़ पाया। कृपया फिर कोशिश करें, या चैट में हमें लिखें।',
  },
  'profile.suspend': { en: 'Suspend', hi: 'रोकें' },
  'profile.activate': { en: 'Activate', hi: 'चालू करें' },
  'profile.notSignedIn': { en: 'Not signed in', hi: 'साइन इन नहीं हैं' },
  'profile.notSignedInDesc': {
    en: 'Please sign in to view your profile.',
    hi: 'प्रोफ़ाइल देखने के लिए साइन इन करें।',
  },
  'profile.yourServices': { en: 'Your services', hi: 'आपकी सेवाएं' },
  'profile.servicesRowDesc': {
    en: 'See what we run for your pump',
    hi: 'देखें हम आपके पंप के लिए क्या चलाते हैं',
  },
  'profile.language': { en: 'Language', hi: 'भाषा' },

  /* ── services ───────────────────────────────────────────────────────── */
  'services.title': { en: 'Your services', hi: 'आपकी सेवाएं' },
  'services.mobile.intro': { en: 'Services assigned to your outlet by MDG.', hi: 'MDG ने आपके पंप के लिए ये सेवाएं तय की हैं।' },
  'services.mobile.contact': { en: 'Need to make a change? Ask the MDG team in your chat.', hi: 'सेवा में बदलाव चाहिए? अपनी चैट में MDG टीम से पूछें।' },
  'services.mobile.schedule': { en: 'Schedule', hi: 'समय-सारणी' },
  'services.mobile.last': { en: 'Last run', hi: 'पिछली बार' },
  'services.mobile.next': { en: 'Next run', hi: 'अगली बार' },
  'services.mobile.inspection': { en: 'Collects outlet inspection reports from the portal.', hi: 'पोर्टल से आपके पंप की इंस्पेक्शन रिपोर्ट लेती है।' },
  'services.mobile.iras': { en: 'Reads shift and sales data from IRAS.', hi: 'IRAS से शिफ्ट और बिक्री का डेटा पढ़ती है।' },
  'services.mobile.credit': { en: 'Shows available credit and the amounts due for deposit.', hi: 'उपलब्ध क्रेडिट और जमा करने की बाकी रकम दिखाती है।' },
  'services.active': { en: 'Active', hi: 'चालू' },
  'services.paused': { en: 'Paused', hi: 'बंद' },
  'services.errorTitle': {
    en: "We couldn't show your services just now",
    hi: 'अभी आपकी सेवाएं नहीं दिखा पाए',
  },
  'services.emptyTitle': { en: 'No services yet', hi: 'अभी कोई सेवा नहीं' },
  'services.emptyDesc': {
    en: "Your account manager will set these up for you. We'll show them here once they're active.",
    hi: 'आपका अकाउंट मैनेजर इन्हें सेट करेगा। चालू होने पर ये यहां दिखेंगी।',
  },
  'services.last': { en: 'Last: {date}', hi: 'पिछली: {date}' },
  'services.next': { en: 'Next: {date}', hi: 'अगली: {date}' },
  'services.runsDaily': { en: 'Runs daily', hi: 'रोज़ चलती है' },
  'services.runsWeekly': { en: 'Runs weekly', hi: 'हर हफ्ते चलती है' },
  'services.runsMonthly': { en: 'Runs monthly', hi: 'हर महीने चलती है' },
  'services.runsYearly': { en: 'Runs yearly', hi: 'हर साल चलती है' },
  'services.runsOnDemand': {
    en: 'Runs when needed',
    hi: 'ज़रूरत पड़ने पर चलती है',
  },

  /* ── staff & points ─────────────────────────────────────────────────── */
  'profile.staffPoints': { en: 'Warriors & points', hi: 'योद्धा और पॉइंट' },
  'profile.staffPointsDesc': {
    en: 'Reward your warriors for their work',
    hi: 'अपने योद्धाओं को उनके काम के लिए इनाम दें',
  },

  'staff.title': { en: 'Warriors & points', hi: 'योद्धा और पॉइंट' },
  'planner.mobile.intro': { en: 'Guidance for planning and opening your petrol pump.', hi: 'पेट्रोल पंप की योजना बनाने और खोलने के लिए मार्गदर्शन।' },
  'planner.mobile.questions': { en: 'What would you like to know?', hi: 'आप क्या जानना चाहते हैं?' },
  'planner.mobile.stage': { en: 'Current stage', hi: 'अभी का चरण' },
  'planner.mobile.convert': { en: 'Enter your working outlet’s details to start setup.', hi: 'सेटअप शुरू करने के लिए अपने चालू पंप की जानकारी भरें।' },
  'staff.mobile.intro': { en: 'Manage your warriors, record their work and track points.', hi: 'अपने योद्धाओं, उनके काम और पॉइंट का रिकॉर्ड रखें।' },
  'staff.mobile.roster': { en: 'Your warriors ({n})', hi: 'आपके योद्धा ({n})' },
  'staff.mobile.teamToday': { en: 'Team points today', hi: 'आज टीम के पॉइंट' },
  'staff.mobile.teamMonth': { en: 'Team points this month', hi: 'इस महीने टीम के पॉइंट' },
  'staff.mobile.worker': { en: 'Choose worker', hi: 'योद्धा चुनें' },
  'staff.mobile.work': { en: 'Choose work', hi: 'काम चुनें' },
  'staff.mobile.review': { en: 'Review points', hi: 'पॉइंट देखें' },
  'staff.mobile.total': { en: 'Total draft points', hi: 'ड्राफ्ट के कुल पॉइंट' },
  'staff.givePoints': { en: 'Give points', hi: 'पॉइंट दें' },
  'staff.addWorker': { en: 'Add warrior', hi: 'योद्धा जोड़ें' },
  'staff.windowToday': { en: 'Today', hi: 'आज' },
  'staff.windowMonth': { en: 'This month', hi: 'इस महीने' },
  'staff.points': { en: 'points', hi: 'पॉइंट' },
  'staff.targetLegend': {
    en: 'Each warrior aims for 100 points',
    hi: 'हर योद्धा को 100 पॉइंट चाहिए',
  },
  'staff.reached': { en: 'Reached 100', hi: '100 पूरे' },
  'staff.onLeave': { en: 'On leave', hi: 'छुट्टी पर' },
  'staff.onLeaveShort': { en: 'On leave', hi: 'छुट्टी' },
  'staff.leaveDays': { en: '{n} days leave', hi: '{n} दिन छुट्टी' },
  'staff.markLeave': { en: 'Leave today', hi: 'आज छुट्टी' },
  'staff.markLeaveYesterday': { en: 'Yesterday', hi: 'कल' },
  'staff.markLeaveHint': {
    en: 'On leave? No points are expected for that day.',
    hi: 'छुट्टी पर हैं? उस दिन पॉइंट की उम्मीद नहीं होगी।',
  },
  'staff.clearLeave': { en: 'Remove leave', hi: 'छुट्टी हटाएँ' },
  'staff.leaveTodayHint': { en: 'Off today', hi: 'आज छुट्टी पर' },
  'staff.leaveMarked': {
    en: '{name} marked on leave for today',
    hi: '{name} की आज की छुट्टी लगा दी',
  },
  'staff.leaveMarkedYesterday': {
    en: '{name} marked on leave for yesterday',
    hi: '{name} की कल की छुट्टी लगा दी',
  },
  'staff.leaveCleared': {
    en: "{name}'s leave removed",
    hi: '{name} की छुट्टी हटा दी',
  },
  'staff.emptyTitle': { en: 'Add your first warrior', hi: 'अपना पहला योद्धा जोड़ें' },
  'staff.emptyDesc': {
    en: 'Keep a list of your warriors and give them points for the work they do.',
    hi: 'अपने योद्धाओं की सूची रखें और उनके काम के लिए पॉइंट दें।',
  },
  'staff.errorTitle': {
    en: "We couldn't load this just now",
    hi: 'अभी यह लोड नहीं हो पाया',
  },
  'staff.messageUs': { en: 'Message us', hi: 'हमें लिखें' },

  'staff.form.namePlaceholder': { en: "Warrior's name", hi: 'योद्धा का नाम' },
  'staff.form.phonePlaceholder': {
    en: 'Phone (optional)',
    hi: 'फ़ोन (ज़रूरी नहीं)',
  },
  'staff.form.designationPlaceholder': {
    en: 'Work / role (optional)',
    hi: 'काम / पद (ज़रूरी नहीं)',
  },
  'staff.form.save': { en: 'Save warrior', hi: 'योद्धा सेव करें' },
  'staff.form.nameRequired': { en: 'Please enter a name', hi: 'कृपया नाम भरें' },
  'staff.form.added': { en: 'Warrior added', hi: 'योद्धा जुड़ गया' },
  'staff.form.addFailed': {
    en: "We couldn't add this warrior. Please try again, or message us in Chat.",
    hi: 'योद्धा नहीं जुड़ पाया। कृपया फिर कोशिश करें, या चैट में हमें लिखें।',
  },

  'staff.give.title': { en: 'Give points', hi: 'पॉइंट दें' },
  'staff.give.step1': { en: 'Who did the work?', hi: 'काम किसने किया?' },
  'staff.give.step2': { en: 'What did they do?', hi: 'उन्होंने क्या किया?' },
  'staff.give.step3': { en: 'Confirm', hi: 'पक्का करें' },
  'staff.give.searchWork': { en: 'Search work…', hi: 'काम खोजें…' },
  'staff.give.noWork': { en: 'No matching work', hi: 'कोई काम नहीं मिला' },
  'staff.give.noWorkers': { en: 'Add a warrior first', hi: 'पहले एक योद्धा जोड़ें' },
  'staff.give.date': { en: 'Day', hi: 'दिन' },
  'staff.give.howMany': { en: 'How many?', hi: 'कितने?' },
  'staff.give.splitInfo': {
    en: 'Shared among the warriors',
    hi: 'सबके बीच बँटेगा',
  },
  'staff.give.eachInfo': { en: 'Each warrior gets it', hi: 'हर योद्धा को मिलेगा' },
  'staff.give.perEach': { en: '{points} each', hi: 'हर एक को {points}' },
  'staff.give.whoTogether': {
    en: 'Who did it together?',
    hi: 'यह किसने-किसने किया?',
  },
  'staff.give.total': { en: 'Total {points}', hi: 'कुल {points}' },
  'staff.give.confirm': { en: 'Give points', hi: 'पॉइंट दें' },
  'staff.give.continue': { en: 'Continue', hi: 'आगे बढ़ें' },
  'staff.give.selectedSummary': {
    en: '{count} selected · {points} points',
    hi: '{count} चुने · {points} पॉइंट',
  },
  'staff.give.worksHeader': { en: 'Work done', hi: 'किया गया काम' },
  'staff.give.addMoreWork': { en: '+ Add another', hi: '+ और जोड़ें' },
  'staff.give.removeWork': { en: 'Remove', hi: 'हटाएं' },
  'staff.give.pickWorkHint': {
    en: 'Tap everything they did — pick as many as you like',
    hi: 'उन्होंने जो-जो किया सब चुनें — जितने चाहें उतने',
  },

  'staff.award.toastOne': {
    en: '{points} points given to {name}',
    hi: '{name} को {points} पॉइंट मिले',
  },
  'staff.award.toastMany': {
    en: 'Points given to {count} warriors',
    hi: '{count} योद्धाओं को पॉइंट मिले',
  },
  'staff.award.undo': { en: 'Undo', hi: 'वापस लें' },
  'staff.award.undone': { en: 'Removed', hi: 'वापस ले लिया' },
  'staff.award.failed': {
    en: "That didn't save. Please try again, or message us in Chat.",
    hi: 'यह सेव नहीं हुआ। कृपया फिर कोशिश करें, या चैट में हमें लिखें।',
  },

  'staff.domain.cleaning': { en: 'Cleaning', hi: 'सफ़ाई' },
  'staff.domain.du': { en: 'Dispensing units', hi: 'मशीन (DU)' },
  'staff.domain.equipment': { en: 'Equipment', hi: 'उपकरण' },
  'staff.domain.automation': { en: 'Automation', hi: 'ऑटोमेशन' },
  'staff.domain.tanker': { en: 'Tanker', hi: 'टैंकर' },
  'staff.domain.mobile-dispenser': { en: 'Mobile dispenser', hi: 'मोबाइल डिस्पेंसर' },
  'staff.domain.sales': { en: 'Sales', hi: 'बिक्री' },
  'staff.domain.office': { en: 'Office', hi: 'ऑफिस' },
  'staff.domain.customer': { en: 'Customer', hi: 'ग्राहक' },
  'staff.domain.kitchen': { en: 'Kitchen', hi: 'रसोई' },
  'staff.domain.misc': { en: 'Other', hi: 'अन्य' },

  /* ── rupee-amount work input ─────────────────────────────────────────── */
  'staff.amountRupees': { en: 'Amount (₹)', hi: 'रकम (₹)' },
  'staff.enterAmount': { en: 'Enter amount', hi: 'रकम भरें' },
  'staff.amountRequired': {
    en: 'Enter the sale amount to add this',
    hi: 'इसे जोड़ने के लिए बिक्री की रकम भरें',
  },

  /* ── "Other …" works: what exactly was done? ─────────────────────────── */
  'staff.workNote': { en: 'What did they do?', hi: 'उन्होंने क्या काम किया?' },
  'staff.workNotePlaceholder': {
    en: 'e.g. washed the canopy',
    hi: 'जैसे — छत की सफाई की',
  },
  'staff.workNoteRequired': {
    en: 'Write what work was done to add this',
    hi: 'इसे जोड़ने के लिए लिखिए कि क्या काम किया',
  },
  'staff.workNoteHint': {
    en: "This work doesn't say what was done — please write it.",
    hi: 'इस काम से पता नहीं चलता कि क्या किया — कृपया लिखिए।',
  },

  /* ── draft: build up a submission ───────────────────────────────────── */
  'staff.addToSubmission': { en: 'Add to submission', hi: 'सूची में जोड़ें' },
  'staff.addedToSubmission': {
    en: 'Added to submission',
    hi: 'सूची में जुड़ गया',
  },
  'staff.pendingSubmission': {
    en: 'Pending submission',
    hi: 'जमा करना बाकी',
  },
  'staff.pendingHint': {
    en: 'Review the work, then submit with a hardcopy photo.',
    hi: 'काम जाँच लें, फिर हार्डकॉपी फोटो के साथ जमा करें।',
  },
  'staff.pendingTotal': { en: 'Total {points} points', hi: 'कुल {points} पॉइंट' },
  'staff.removeLine': { en: 'Remove', hi: 'हटाएं' },
  'staff.clearDraft': { en: 'Clear all', hi: 'सब हटाएं' },
  'staff.clearDraftConfirm': {
    en: 'Clear the whole pending submission?',
    hi: 'पूरी बाकी सूची हटा दें?',
  },
  'staff.draftCleared': { en: 'Submission cleared', hi: 'सूची हटा दी गई' },

  'staff.savingDraft': { en: 'Saving…', hi: 'सेव हो रहा है…' },
  'staff.draftSaved': { en: 'Saved', hi: 'सेव हो गया' },
  'staff.draftOffline': {
    en: 'Offline — will sync',
    hi: 'ऑफलाइन — बाद में सिंक होगा',
  },
  'staff.draftRejected': {
    en: "Couldn't be saved",
    hi: 'सेव नहीं हो सका',
  },

  /* ── final submit + hardcopy photo ──────────────────────────────────── */
  'staff.finalSubmit': { en: 'Final submit', hi: 'फ़ाइनल जमा करें' },
  'staff.finalizeTitle': { en: 'Submit points', hi: 'पॉइंट जमा करें' },
  'staff.hardcopyPhoto': { en: 'Hardcopy photo', hi: 'हार्डकॉपी फोटो' },
  'staff.hardcopyHint': {
    en: 'Take a photo of the paper record at the pump so hard and soft copies match.',
    hi: 'पंप पर रखे कागज़ी रिकॉर्ड की फोटो लें ताकि हार्ड और सॉफ्ट कॉपी मेल खाएं।',
  },
  'staff.takePhoto': { en: 'Take photo', hi: 'फोटो खींचें' },
  'staff.choosePhoto': { en: 'Choose photo', hi: 'फोटो चुनें' },
  'staff.retakePhoto': { en: 'Change photo', hi: 'फोटो बदलें' },
  'staff.photoRequired': {
    en: 'A hardcopy photo is required to submit',
    hi: 'जमा करने के लिए हार्डकॉपी फोटो ज़रूरी है',
  },
  'staff.confirmSubmit': { en: 'Submit {points} points', hi: '{points} पॉइंट जमा करें' },
  'staff.submitting': { en: 'Submitting…', hi: 'जमा हो रहा है…' },
  'staff.finalizeSuccess': {
    en: '{points} points submitted',
    hi: '{points} पॉइंट जमा हो गए',
  },
  'staff.finalizeFailed': {
    en: "That didn't submit. Nothing was lost — please try again.",
    hi: 'जमा नहीं हुआ। कुछ खोया नहीं — कृपया फिर कोशिश करें।',
  },
  'staff.finalizeEmpty': {
    en: 'Add some work before submitting.',
    hi: 'जमा करने से पहले कुछ काम जोड़ें।',
  },
  'staff.draftChanged': {
    en: 'Your submission changed — please review and submit again.',
    hi: 'आपकी सूची बदल गई — कृपया दोबारा देखकर जमा करें।',
  },
  'staff.offlineSubmit': {
    en: "You're offline — reconnect to submit.",
    hi: 'आप ऑफलाइन हैं — जमा करने के लिए दोबारा कनेक्ट करें।',
  },
  'staff.rejectedSubmit': {
    en: 'MDG could not save this list. Check that every "Other work" line has a description, or message us in Chat.',
    hi: 'MDG यह सूची सेव नहीं कर सका। देखें कि हर "अन्य काम" वाली लाइन में विवरण लिखा है, या चैट में हमें लिखें।',
  },
  'staff.waitSaving': {
    en: 'Saving your changes…',
    hi: 'आपके बदलाव सेव हो रहे हैं…',
  },
  'staff.finalizeNote': { en: 'Note (optional)', hi: 'नोट (ज़रूरी नहीं)' },
  'staff.notePlaceholder': { en: 'Add a note…', hi: 'नोट लिखें…' },

  /* ── editable roster ─────────────────────────────────────────────────── */
  'staff.editWorker': { en: 'Edit warrior', hi: 'योद्धा बदलें' },
  'staff.renameWorker': { en: 'Edit warrior', hi: 'योद्धा बदलें' },
  'staff.workerName': { en: 'Name', hi: 'नाम' },
  'staff.workerDesignation': { en: 'Work / role', hi: 'काम / पद' },
  'staff.workerPhone': { en: 'Phone', hi: 'फ़ोन' },
  'staff.saveChanges': { en: 'Save changes', hi: 'बदलाव सेव करें' },
  'staff.workerUpdated': { en: 'Warrior updated', hi: 'योद्धा अपडेट हुआ' },
  'staff.removeWorker': { en: 'Remove warrior', hi: 'योद्धा हटाएं' },
  'staff.removeWorkerConfirm': {
    en: 'Remove {name}? Their points history stays.',
    hi: '{name} को हटाएं? उनके पॉइंट का रिकॉर्ड बना रहेगा।',
  },
  'staff.workerRemoved': { en: 'Warrior removed', hi: 'योद्धा हटा दिया' },
  'staff.showRemoved': { en: 'Show removed ({n})', hi: 'हटाए गए देखें ({n})' },
  'staff.hideRemoved': { en: 'Hide removed', hi: 'हटाए गए छिपाएं' },
  'staff.removedSection': { en: 'Removed warriors', hi: 'हटाए गए योद्धा' },
  'staff.reactivate': { en: 'Bring back', hi: 'वापस लाएं' },
  'staff.reactivated': { en: 'Warrior brought back', hi: 'योद्धा वापस आ गया' },

  /* ── past submissions ────────────────────────────────────────────────── */
  'staff.pastSubmissions': { en: 'Past submissions', hi: 'पिछली जमा' },
  'staff.pastEmpty': { en: 'No submissions yet', hi: 'अभी कोई जमा नहीं' },
  'staff.viewHardcopy': { en: 'View hardcopy', hi: 'हार्डकॉपी देखें' },
  'staff.batchSummary': {
    en: '{points} points · {workers} warriors',
    hi: '{points} पॉइंट · {workers} योद्धा',
  },

  /* ── wa:frame — chat list, app bars, settings ────────────────────────── */

  // Chat list. "Unread" is the dealer's own word for "not read yet" — the
  // clinical "अपठित" is what an app says, not what a pump owner says.
  'chatlist.search': { en: 'Search', hi: 'खोजें' },
  'chatlist.searchPlaceholder': { en: 'Search chats…', hi: 'चैट खोजें…' },
  'chatlist.clearSearch': { en: 'Clear', hi: 'मिटाएं' },
  'chatlist.filters': { en: 'Filter chats', hi: 'चैट छाँटें' },
  'chatlist.filterAll': { en: 'All', hi: 'सभी' },
  'chatlist.filterUnread': { en: 'Unread', hi: 'बिना पढ़े' },
  'chatlist.filterGroups': { en: 'Groups', hi: 'ग्रुप' },
  'chatlist.unreadCount': { en: '{n} unread', hi: '{n} बिना पढ़े' },
  'chatlist.noUnread': { en: 'No unread chats', hi: 'कोई चैट बिना पढ़ी नहीं है' },
  'chatlist.noMatch': { en: 'No chats found', hi: 'कोई चैट नहीं मिली' },
  'chatlist.mobile.connected': { en: 'Connect with MDG Services', hi: 'MDG Services से बात करें' },
  'chatlist.mobile.private': { en: 'Private to owners and MDG', hi: 'मालिकों और MDG की निजी चैट' },
  'chatlist.mobile.team': { en: 'Shared with your team', hi: 'आपकी टीम के साथ' },
  'chatlist.settings': { en: 'Settings', hi: 'सेटिंग' },
  'tabs.label': { en: 'App sections', hi: 'ऐप के हिस्से' },
  'tabs.today': { en: 'Today', hi: 'आज' },
  'tabs.chats': { en: 'Chats', hi: 'चैट' },
  'tabs.openTasks': { en: '{n} to do', hi: '{n} काम बाकी' },
  'tabs.unreadChats': { en: '{n} unread', hi: '{n} बिना पढ़े' },
  'tabs.reports': { en: 'Reports', hi: 'रिपोर्ट' },
  'tabs.kavach': { en: 'Kavach', hi: 'कवच' },
  'settings.messageUs': { en: 'Message us', hi: 'हमें लिखें' },
  'profile.photoAdd': { en: 'Add photo', hi: 'फ़ोटो लगाएँ' },
  'profile.photoChange': { en: 'Change photo', hi: 'फ़ोटो बदलें' },
  'profile.photoRemove': { en: 'Remove photo', hi: 'फ़ोटो हटाएँ' },
  'profile.photoSaved': { en: 'Photo updated', hi: 'फ़ोटो बदल गई' },
  'profile.photoRemoved': { en: 'Photo removed', hi: 'फ़ोटो हटा दी' },
  'profile.photoFailed': {
    en: 'Could not save the photo. Please try again.',
    hi: 'फ़ोटो सेव नहीं हुई। कृपया दोबारा कोशिश करें।',
  },
  'profile.photoBadType': {
    en: 'Choose a photo (JPEG, PNG or WebP, up to 5 MB).',
    hi: 'कोई फ़ोटो चुनें (JPEG, PNG या WebP, 5 MB तक)।',
  },
  'kavach.title': { en: 'Kavach', hi: 'कवच' },
  'kavach.page': { en: 'Your Kavach', hi: 'आपका कवच' },
  'kavach.mobile.lead': { en: 'Tasks, evidence and review for your pump', hi: 'आपके पंप के काम, सबूत और जाँच' },
  'kavach.mobile.progress': { en: 'Kavach progress', hi: 'कवच की प्रगति' },
  'kavach.mobile.queues': { en: 'Task groups', hi: 'काम के समूह' },
  'kavach.mobile.none': { en: 'Nothing in this group yet.', hi: 'इस समूह में अभी कुछ नहीं।' },
  'kavach.ring': { en: '{pct} percent done', hi: '{pct} प्रतिशत हो गया' },
  'kavach.sentence.todo': { en: '{n} to do today', hi: 'आज {n} काम बाकी हैं' },
  'kavach.sentence.late': { en: '{n} to do today — {late} late', hi: 'आज {n} काम बाकी हैं — {late} देर से' },
  'kavach.sentence.waiting': { en: 'Nothing to do now. {n} with MDG for checking.', hi: 'अभी कोई काम बाकी नहीं। {n} MDG की जाँच में हैं।' },
  'kavach.sentence.allDone': { en: 'All done for today', hi: 'आज का सारा काम हो गया' },
  'kavach.sentence.week': { en: "Today's work is done. {n} more due this week.", hi: 'आज का काम हो गया। इस हफ़्ते {n} काम और हैं।' },
  'kavach.sentence.none': { en: 'Your Kavach is getting ready', hi: 'आपका कवच तैयार हो रहा है' },
  'kavach.count.done': { en: 'Done', hi: 'हो गया' },
  'kavach.count.sent': { en: 'With MDG', hi: 'MDG के पास' },
  'kavach.count.todo': { en: 'To do', hi: 'करना है' },
  'kavach.sec.now': { en: 'Do today', hi: 'आज करें' },
  'kavach.sec.week': { en: 'This week', hi: 'इस हफ़्ते' },
  'kavach.sec.ownerDoes': { en: 'The owner sends these', hi: 'ये मालिक भेजेंगे' },
  'kavach.sec.managerDoes': { en: 'The manager sends these', hi: 'ये मैनेजर भेजेंगे' },
  'kavach.sec.data': { en: 'MDG checks these from your reports', hi: 'ये MDG आपकी रिपोर्ट से जाँचता है' },
  'kavach.sec.waiting': { en: 'With MDG', hi: 'MDG के पास' },
  'kavach.sec.done': { en: 'Done', hi: 'हो गया' },
  'kavach.sec.upcoming': { en: 'Coming up', hi: 'आगे आने वाले' },
  'kavach.sec.events': { en: 'When it happens', hi: 'जब हो तब' },
  'kavach.sec.eventsHint': { en: 'Send a photo when it happens.', hi: 'जब यह हो, तब फ़ोटो भेजें।' },
  'kavach.sec.waitingHint': { en: 'MDG is checking these.', hi: 'MDG इन्हें जाँच रहा है।' },
  'kavach.sec.nowClear': { en: 'Nothing to do right now.', hi: 'अभी कोई काम बाकी नहीं।' },
  'kavach.show': { en: 'Show {n}', hi: '{n} दिखाएँ' },
  'kavach.hide': { en: 'Hide', hi: 'छिपाएँ' },
  'kavach.tag.todo': { en: 'To do', hi: 'करना है' },
  'kavach.tag.late': { en: 'Late', hi: 'देर से' },
  'kavach.tag.sentBack': { en: 'Send again', hi: 'फिर भेजें' },
  'kavach.tag.sent': { en: 'With MDG', hi: 'MDG के पास' },
  'kavach.tag.done': { en: 'Done', hi: 'हो गया' },
  'kavach.tag.upcoming': { en: 'Coming up', hi: 'जल्द आएगा' },
  'kavach.tag.missed': { en: 'Missed', hi: 'छूट गया' },
  'kavach.tag.excused': { en: 'Not needed', hi: 'ज़रूरी नहीं' },
  'kavach.line.dueTime': { en: 'By {time}', hi: '{time} तक' },
  'kavach.line.dueDate': { en: 'By {date}', hi: '{date} तक' },
  'kavach.line.lateTime': { en: 'Late. Was due {time}', hi: 'देर हो गई। समय {time} था' },
  'kavach.line.lateDate': { en: 'Late. Was due {date}', hi: 'देर हो गई। {date} तक करना था' },
  'kavach.line.lateNoTime': { en: 'Late', hi: 'देर हो गई' },
  'kavach.line.sentBack': { en: 'Please send again: {reason}', hi: 'फिर से भेजें: {reason}' },
  'kavach.line.sentBackPlain': { en: 'Please send it again', hi: 'कृपया फिर से भेजें' },
  'kavach.line.valid': { en: 'Valid till {date}', hi: '{date} तक मान्य' },
  'kavach.line.renewSoon': { en: 'Valid till {date}. Send the new one.', hi: '{date} तक मान्य। नया भेजें।' },
  'kavach.line.renewOver': { en: 'Ran out on {date}. Send a new one.', hi: '{date} को खत्म हो गया। नया भेजें।' },
  'kavach.line.doneToday': { en: 'Done today', hi: 'आज हो गया' },
  'kavach.line.sentAt': { en: 'Sent {time}', hi: '{time} पर भेजा' },
  'kavach.line.sentOn': { en: 'Sent {date}', hi: '{date} को भेजा' },
  'kavach.line.opens': { en: 'Opens {date}', hi: '{date} को खुलेगा' },
  'kavach.line.ownerSends': { en: 'Owner sends this', hi: 'मालिक भेजेंगे' },
  'kavach.line.managerSends': { en: 'Manager sends this', hi: 'मैनेजर भेजेंगे' },
  'kavach.line.data': { en: 'MDG checks this from your reports', hi: 'MDG आपकी रिपोर्ट से इसे जाँचता है' },
  'kavach.line.event': { en: 'Send a photo when it happens', hi: 'जब यह हो, तब फ़ोटो भेजें' },
  'kavach.reason.not_clear': { en: 'The photo is not clear', hi: 'फ़ोटो साफ़ नहीं है' },
  'kavach.reason.wrong_page': { en: 'Wrong page', hi: 'गलत पन्ना है' },
  'kavach.reason.numbers_differ': { en: 'The numbers do not match', hi: 'आँकड़े मेल नहीं खाते' },
  'kavach.reason.not_updated': { en: 'Not updated today', hi: 'आज अपडेट नहीं हुआ' },
  'kavach.act.photo': { en: 'Take photo', hi: 'फ़ोटो लें' },
  'kavach.act.sheet': { en: 'Open sheet', hi: 'शीट खोलें' },
  'kavach.act.sendPhoto': { en: 'Send photo', hi: 'फ़ोटो भेजें' },
  'kavach.act.again': { en: 'Send again', hi: 'फिर भेजें' },
  'kavach.act.choose': { en: 'Choose photo or PDF', hi: 'फ़ोटो या PDF चुनें' },
  'kavach.act.details': { en: 'Details', hi: 'जानकारी' },
  'kavach.act.labelled': { en: '{action}: {title}', hi: '{title}: {action}' },
  'kavach.photo.sending': { en: 'Sending…', hi: 'भेज रहे हैं…' },
  'kavach.photo.sent': { en: 'Sent. MDG will check.', hi: 'भेज दिया। MDG जाँचेगा।' },
  'kavach.photo.failed': { en: 'It did not go.', hi: 'नहीं गया।' },
  'kavach.photo.wrongType': { en: 'Please send a photo.', hi: 'कृपया फोटो भेजें।' },
  'kavach.line.noteFrom': { en: 'MDG wrote: {note}', hi: 'MDG ने लिखा: {note}' },
  'kavach.photo.retry': { en: 'Try again', hi: 'फिर कोशिश करें' },
  'kavach.sheet.opening': { en: 'Opening the sheet…', hi: 'शीट खुल रही है…' },
  'kavach.sheet.failed': { en: 'The sheet could not open. Try again.', hi: 'शीट नहीं खुली। फिर कोशिश करें।' },
  'kavach.sheet.title': { en: '{title}', hi: '{title}' },
  'kavach.detail.what': { en: 'What to do', hi: 'क्या करना है' },
  'kavach.detail.sent': { en: 'The photo you sent', hi: 'आपकी भेजी हुई फ़ोटो' },
  'kavach.detail.last': { en: 'Last accepted photo', hi: 'पिछली मानी गई फ़ोटो' },
  'kavach.detail.history': { en: 'What happened', hi: 'अब तक क्या हुआ' },
  'kavach.detail.noHistory': { en: 'Nothing yet.', hi: 'अभी कुछ नहीं।' },
  'kavach.detail.loading': { en: 'Loading…', hi: 'खुल रहा है…' },
  'kavach.detail.failed': { en: 'This could not load. Try again.', hi: 'यह खुल नहीं सका। फिर कोशिश करें।' },
  'kavach.detail.close': { en: 'Close', hi: 'बंद करें' },
  'kavach.photoAlt': { en: 'Photo', hi: 'फ़ोटो' },
  'kavach.hist.opened': { en: 'Opened', hi: 'शुरू हुआ' },
  'kavach.hist.sent': { en: 'Sent by you', hi: 'आपने भेजा' },
  'kavach.hist.approved': { en: 'Accepted by MDG', hi: 'MDG ने मान लिया' },
  'kavach.hist.sent_back': { en: 'Sent back', hi: 'वापस भेजा गया' },
  'kavach.hist.told_owner': { en: 'MDG told the owner', hi: 'MDG ने मालिक को बताया' },
  'kavach.hist.excused': { en: 'Not needed this time', hi: 'इस बार ज़रूरी नहीं' },
  'kavach.hist.marked_done': { en: 'Marked done', hi: 'पूरा माना गया' },
  'kavach.hist.marked_not_done': { en: 'Marked not done', hi: 'पूरा नहीं माना गया' },
  'kavach.hist.data': { en: 'Checked from your reports', hi: 'आपकी रिपोर्ट से जाँचा गया' },
  'kavach.hist.missed': { en: 'Day ended, not done', hi: 'दिन खत्म, काम नहीं हुआ' },
  'kavach.off.title': { en: 'Kavach is not started for your pump yet', hi: 'आपके पंप के लिए कवच अभी शुरू नहीं हुआ है' },
  'kavach.off.desc': { en: 'MDG will start it and let you know.', hi: 'MDG इसे शुरू करके आपको बताएगा।' },
  'kavach.off.back': { en: 'Go to Today', hi: 'आज के पेज पर जाएँ' },
  'kavach.error.title': { en: 'Kavach could not load', hi: 'कवच नहीं खुल सका' },
  'kavach.error.desc': { en: 'Check your network and try again.', hi: 'नेटवर्क जाँचकर फिर कोशिश करें।' },
  'kavach.offline': { en: 'No network. This may be old.', hi: 'नेटवर्क नहीं है। यह पुराना हो सकता है।' },
  // The strip at the top of every screen while the phone has no internet (NetworkStrip), and
  // the page shown when there is nothing saved to show instead.
  'net.offline': { en: 'No internet. Last updated {time}.', hi: 'इंटरनेट नहीं है। {time} तक की जानकारी दिख रही है।' },
  'net.offlineNoTime': { en: 'No internet. Showing what was saved.', hi: 'इंटरनेट नहीं है। जो सेव है वही दिख रहा है।' },
  'net.updating': { en: 'Back online. Updating…', hi: 'इंटरनेट वापस आ गया। जानकारी ताज़ा हो रही है…' },
  'net.page.title': { en: "You're offline", hi: 'आप ऑफ़लाइन हैं' },
  'net.page.desc': { en: 'No internet connection. Try again once you are connected.', hi: 'इंटरनेट नहीं मिल रहा है। इंटरनेट मिलने के बाद फिर से कोशिश करें।' },
  'net.page.retry': { en: 'Try again', hi: 'फिर से कोशिश करें' },
  'kavach.loading': { en: 'Loading Kavach', hi: 'कवच खुल रहा है' },
  'kavach.allDone': { en: 'All done for today', hi: 'आज का सारा काम हो गया' },
  'kavach.today.sub': { en: '{n} to do today', hi: 'आज {n} काम बाकी' },
  'kavach.today.subClear': { en: 'Done for today', hi: 'आज का काम हो गया' },
  'kavach.today.open': { en: 'Open Kavach', hi: 'कवच खोलें' },
  'report.overview.ledger': { en: 'Daily ledger', hi: 'रोज़ का खाता' },
  'report.overview.pendingSales': { en: 'Not worked out yet', hi: 'अभी निकली नहीं' },
  'report.overview.salesTrend': { en: 'Recent closed-day sales', hi: 'पिछले बंद दिनों की बिक्री' },
  'report.overview.beforeInspection': { en: 'The permitted range starts after the first inspection.', hi: 'मान्य सीमा पहली जाँच के बाद से लागू होती है।' },
  'report.overview.oldReading': { en: 'Old reading', hi: 'पुरानी रीडिंग' },
  'report.overview.noReading': { en: 'Reading unavailable', hi: 'रीडिंग उपलब्ध नहीं' },
  'report.overview.capacity': { en: 'Capacity {amount}', hi: 'क्षमता {amount}' },
  'report.overview.estimatedCapacity': { en: 'Estimated capacity {amount}', hi: 'अनुमानित क्षमता {amount}' },
  'report.overview.tank': { en: 'Tank {n}', hi: 'टंकी {n}' },
  'report.overview.backdated': { en: 'Position for an earlier day', hi: 'पिछले दिन की स्थिति' },
  'report.overview.creditLocked': { en: 'Credit locked', hi: 'क्रेडिट बंद है' },
  'report.overview.creditLimit': { en: 'Credit limit', hi: 'क्रेडिट लिमिट' },
  'report.stock.readingDate': { en: 'Reading date', hi: 'रीडिंग की तारीख' },
  'report.stock.freshness': { en: 'Reading freshness', hi: 'रीडिंग कितनी पुरानी' },
  'report.stock.freshNow': { en: 'Just now', hi: 'अभी-अभी' },
  'report.stock.freshMin': { en: '{n} min old', hi: '{n} मिनट पुरानी' },
  'report.stock.freshHours': { en: 'About {n} hours old', hi: 'लगभग {n} घंटे पुरानी' },
  'report.stock.freshDays': { en: 'About {n} days old', hi: 'लगभग {n} दिन पुरानी' },
  'report.stock.freshHour1': { en: 'About 1 hour old', hi: 'लगभग 1 घंटा पुरानी' },
  'report.stock.freshDay1': { en: 'About 1 day old', hi: 'लगभग 1 दिन पुरानी' },
  'report.stock.tanksRead': { en: '{read} of {all} tanks read', hi: '{all} में से {read} टंकी की रीडिंग' },
  'report.overview.creditUse': { en: 'Credit utilisation', hi: 'क्रेडिट का इस्तेमाल' },
  'report.plan.plannedFor': { en: 'Planned order for {date}, based on current stock.', hi: '{date} का ऑर्डर, अभी के स्टॉक के हिसाब से।' },
  'report.plan.tankerOne': { en: '1 tanker', hi: '1 टैंकर' },
  'report.plan.tankers': { en: '{n} tankers', hi: '{n} टैंकर' },
  'report.plan.copyDay': { en: 'Copy the order line for {date}', hi: '{date} की ऑर्डर लाइन कॉपी करें' },
  'report.plan.runsOut': { en: 'Runs out', hi: 'खत्म' },
  'payments.mobile.bigDue': { en: '{amount} due by {date}', hi: '{date} तक {amount} देना है' },
  'payments.mobile.bigConfirming': { en: '{amount} being confirmed', hi: '{amount} की पुष्टि हो रही है' },
  'payments.mobile.allPaid': { en: 'All paid', hi: 'सब चुका दिया' },
  'darpan.page.title': { en: 'Darpan reports', hi: 'दर्पण रिपोर्ट' },
  'darpan.page.day': { en: 'Day', hi: 'दिन' },
  'darpan.page.confirmed': { en: '{n} of {target} confirmed', hi: '{target} में से {n} पक्के' },
  'darpan.page.none': { en: 'Nothing confirmed for this day yet.', hi: 'इस दिन का अभी कुछ पक्का नहीं हुआ।' },
  'darpan.status.submitted': { en: 'Submitted', hi: 'जमा हुआ' },
  'darpan.status.pending': { en: 'Pending', hi: 'बाकी' },
  'darpan.status.failed': { en: 'Needs attention', hi: 'ध्यान देना है' },
  'darpan.status.carried': { en: 'Carried forward', hi: 'आगे के लिए रखा' },
  'darpan.page.shots': { en: 'Confirmation screenshots', hi: 'पक्के होने के स्क्रीनशॉट' },
  'darpan.page.noShots': { en: 'None saved yet.', hi: 'अभी कोई नहीं।' },
  'darpan.page.sent': { en: 'Night summary sent to your chat.', hi: 'रात की रिपोर्ट आपके चैट में भेज दी गई।' },
  'darpan.page.scheduled': { en: 'Summary comes at 10 pm the next day.', hi: 'रिपोर्ट अगले दिन रात 10 बजे आएगी।' },
  'darpan.page.loadFailed': { en: 'Could not open Darpan reports.', hi: 'दर्पण रिपोर्ट नहीं खुली।' },
  'darpan.page.empty': { en: 'No Darpan entries for this day.', hi: 'इस दिन की कोई दर्पण एंट्री नहीं है।' },
  'report.audit.filed': { en: 'Electrical audit filed', hi: 'इलेक्ट्रिकल ऑडिट जमा हुआ' },
  'report.audit.points': { en: 'points', hi: 'पॉइंट' },
  'report.decl.safety': { en: 'Safety declaration filed', hi: 'सेफ्टी डिक्लेरेशन जमा हुई' },
  'report.decl.washroom': { en: 'Washroom declaration filed', hi: 'वॉशरूम डिक्लेरेशन जमा हुई' },
  'report.decl.streak': { en: 'Streak', hi: 'लगातार' },
  'report.decl.inRow': { en: '{n} days in a row', hi: 'लगातार {n} दिन' },
  'report.decl.nextDue': { en: 'Next due', hi: 'अगली बार' },
  'report.paper.need': { en: '{n} papers need attention', hi: '{n} कागज़ों पर ध्यान दें' },
  'report.paper.needOne': { en: '1 paper needs attention', hi: '1 कागज़ पर ध्यान दें' },
  'report.paper.ranOut': { en: 'ran out', hi: 'खत्म' },
  'report.paper.soon': { en: 'ending soon', hi: 'जल्द खत्म' },
  'report.paper.until': { en: 'Until', hi: 'तक' },
  'report.ledger.charged': { en: 'Money charged', hi: 'आपसे लिया गया' },
  'report.ledger.received': { en: 'Money paid to you', hi: 'आपको मिला' },
  'report.receipt.ok': { en: 'Received, no shortage', hi: 'प्राप्त, कोई कमी नहीं' },
  'report.receipt.check': { en: 'Check the portal', hi: 'पोर्टल देखें' },
  'report.receipt.details': { en: 'Receipt details', hi: 'रसीद का ब्योरा' },
  'report.density.arrived': { en: 'Tanker arrived', hi: 'टैंकर आ गया' },
  'report.order.journey': { en: 'Order journey', hi: 'ऑर्डर का सफ़र' },
  'report.order.total': { en: 'Total', hi: 'कुल' },
  'report.claim.notPaid': { en: 'Filed on IndianOil\'s portal. The payment is not confirmed here.', hi: 'IndianOil के पोर्टल पर जमा। भुगतान की पुष्टि यहाँ नहीं होती।' },
  'report.claim.filed': { en: 'Claim filed', hi: 'दावा जमा हुआ' },
  'report.claim.nozzles': { en: 'Nozzles', hi: 'नोज़ल' },
  'report.claim.amount': { en: 'Claim amount', hi: 'दावे की रकम' },
  'report.claim.each': { en: '{amount} each', hi: 'हर नोज़ल {amount}' },
  'report.drill.filed': { en: 'Mock drill filed', hi: 'मॉक ड्रिल जमा हुई' },
  'report.drill.checking': { en: 'Checking your photos', hi: 'आपकी फोटो जाँच रहे हैं' },
  'report.drill.returned': { en: 'Sent back by IndianOil', hi: 'IndianOil ने लौटा दी' },
  'report.drill.scenario': { en: 'Scenario', hi: 'घटना' },
  'report.drill.duration': { en: 'Duration', hi: 'कुल समय' },
  'report.drill.started': { en: 'Started', hi: 'शुरू' },
  'report.drill.allClear': { en: 'All clear', hi: 'सब ठीक' },
  'report.drill.people': { en: 'People present', hi: 'मौजूद लोग' },
  'report.drill.short': { en: '{n} short', hi: '{n} कम' },
  'report.drill.level': { en: 'Drill level', hi: 'ड्रिल का लेवल' },
  'report.supply.checks': { en: 'Checks and status', hi: 'जाँच और स्थिति' },
  'report.supply.count': { en: '{n} checks', hi: '{n} जाँच' },
  'report.supply.actionNeeded': { en: 'Action needed', hi: 'काम करना है' },
  'report.supply.allFine': { en: '{n} checks are all fine', hi: '{n} जाँच ठीक हैं' },
  'report.supply.allFineOne': { en: '1 check is fine', hi: '1 जाँच ठीक है' },
  'report.supply.pillPending': { en: 'Pending', hi: 'बाक़ी' },
  'report.supply.pillFine': { en: 'All fine', hi: 'ठीक' },
  'report.supply.name.automation_data': { en: 'Automation data', hi: 'ऑटोमेशन डेटा' },
  'report.supply.name.pending_otp': { en: 'OTP approval', hi: 'OTP मंज़ूरी' },
  'report.supply.name.sdms_dar_block': { en: 'SDMS-DAR block', hi: 'SDMS-DAR रोक' },
  'report.supply.name.du_tank_comm': { en: 'Machine and tank data', hi: 'मशीन और टंकी का डेटा' },
  'report.supply.name.mock_drill': { en: 'Quarterly mock drill', hi: 'तिमाही मॉक ड्रिल' },
  'report.supply.name.electrical_audit': { en: 'Electrical audit points', hi: 'बिजली ऑडिट की कमियाँ' },
  'report.supply.name.ro_not_auto': { en: 'Pump automation', hi: 'पंप ऑटोमेशन' },
  'report.overview.utilised': { en: 'Utilised', hi: 'इस्तेमाल हुआ' },
  'report.overview.available': { en: 'Available', hi: 'बाकी लिमिट' },
  'report.overview.advance': { en: 'DOD advance', hi: 'DOD एडवांस' },
  'report.overview.overdue': { en: 'DOD overdue', hi: 'DOD की तारीख़ निकल गई' },
  'report.overview.settled': { en: 'DOD settled', hi: 'DOD बाकी नहीं' },
  'report.overview.due': { en: 'DOD due', hi: 'DOD जमा करना है' },
  'report.overview.deadline': { en: 'Deadline {day}', hi: 'आख़िरी तारीख़ {day}' },
  'report.overview.approxDeadline': { en: 'Approximate deadline {day}', hi: 'अनुमानित आख़िरी तारीख़ {day}' },
  'report.overview.portalLag': { en: 'Your payment may not have appeared on the portal yet.', hi: 'आपका भुगतान अभी पोर्टल पर दिखाई नहीं दिया होगा।' },
  'report.specialist.savedPlan': { en: 'Saved plan for {date}', hi: '{date} का सहेजा प्लान' },
  'report.specialist.plannedOrder': { en: 'Planned order · {date}', hi: 'ऑर्डर की योजना · {date}' },
  'report.specialist.projection': { en: 'Planned orders by day', hi: 'हर दिन के तय ऑर्डर' },
  'report.specialist.depotClosed': { en: 'Depot closed', hi: 'डिपो बंद' },
  'report.specialist.noPlannedOrder': { en: 'No order planned', hi: 'कोई ऑर्डर तय नहीं' },
  'report.specialist.plannedTankers': { en: 'Tankers · {n}', hi: 'टैंकर · {n}' },
  'report.specialist.closedOnPortal': { en: 'Closed on portal', hi: 'पोर्टल पर बंद' },
  'report.enhance.stockIntro': { en: 'Fuel measured in each tank.', hi: 'हर टैंक में मापा गया ईंधन।' },
  'report.enhance.creditIntro': { en: 'Your credit limit and next deposit.', hi: 'आपकी क्रेडिट सीमा और अगली जमा राशि।' },
  'report.enhance.planIntro': { en: 'Suggested fuel quantities and order dates.', hi: 'ईंधन की सुझाई मात्रा और ऑर्डर की तारीखें।' },
  'report.enhance.orderIntro': { en: 'Order status as reported by the portal.', hi: 'पोर्टल पर दर्ज ऑर्डर की स्थिति।' },
  'report.enhance.densityIntro': { en: 'Density readings from the tanker invoice.', hi: 'टैंकर के बिल में दर्ज डेंसिटी।' },
  'report.enhance.hisaabIntro': { en: 'Did the fuel you paid for really reach your tank?', hi: 'जिस तेल के पैसे दिए, क्या वह पूरा टैंक में आया?' },
  'report.enhance.receiptIntro': { en: 'Receipt entries from the portal.', hi: 'पोर्टल पर दर्ज टैंकर रसीदें।' },
  'report.enhance.variationIntro': { en: 'Your tank stock against the book stock, and the allowed limit.', hi: 'टंकी का असली स्टॉक, किताबी स्टॉक और मान्य सीमा।' },
  'report.enhance.salesIntro': { en: 'Each day\'s dip, meter and sales, as on the DSR.', hi: 'हर दिन की डिप, मीटर और बिक्री, DSR जैसी।' },
  'report.enhance.waterIntro': { en: 'See which scheduled checks are recorded.', hi: 'देखें कि तय समय की कौन सी जाँच दर्ज हुई।' },
  'report.enhance.supplyIntro': { en: 'Checks that can affect fuel supply.', hi: 'वे जाँच जो ईंधन की सप्लाई पर असर डालती हैं।' },
  'report.enhance.drillIntro': { en: 'Drill status and submitted evidence.', hi: 'ड्रिल की स्थिति और भेजे गए प्रमाण।' },
  'report.enhance.newsIntro': { en: 'An update from the MDG team.', hi: 'MDG टीम की ओर से सूचना।' },
  'report.enhance.gaugeNote': { en: 'A tank can have no reading even when other tanks show stock.', hi: 'दूसरे टैंकों की रीडिंग होने पर भी किसी टैंक की रीडिंग उपलब्ध नहीं हो सकती।' },
  'report.enhance.projectedStock': { en: 'Projected stock on {day}', hi: '{day} का अनुमानित स्टॉक' },
  'report.enhance.orderFuel': { en: 'Fuel in this order', hi: 'इस ऑर्डर का ईंधन' },
  'report.enhance.receiptInvoices': { en: 'Invoices in this receipt', hi: 'इस रसीद के बिल' },
  'report.enhance.noShortage': { en: 'No shortage recorded', hi: 'कोई कमी दर्ज नहीं' },
  'report.enhance.shortage': { en: 'Shortage', hi: 'कमी' },
  'report.enhance.densityAction': { en: 'Copy the invoice density into your register.', hi: 'बिल की डेंसिटी अपने रजिस्टर में लिखें।' },
  'report.enhance.missedNote': { en: 'Checks missed for this day: {n}', hi: 'इस दिन छूटी जाँच: {n}' },
  'report.enhance.slotTimes': { en: 'Check times and status', hi: 'जाँच का समय और स्थिति' },
  'report.specialist.waterUncertain': { en: 'Individual time slots do not match the reported total.', hi: 'हर समय की जानकारी कुल संख्या से मेल नहीं खाती।' },
  'report.specialist.receiptEntered': { en: 'Receipt entered on the portal', hi: 'रसीद पोर्टल पर दर्ज हुई' },
  'report.specialist.waterSlots': { en: 'Scheduled water checks', hi: 'पानी जाँच के समय' },
  'report.specialist.recorded': { en: 'Recorded', hi: 'दर्ज है' },
  'report.specialist.missed': { en: 'Missed', hi: 'छूटी' },
  'report.specialist.open': { en: 'Still open', hi: 'अभी बाकी' },
  'report.specialist.lastCheck': { en: 'Latest check', hi: 'आख़िरी जाँच' },
  'report.specialist.photo': { en: 'Photo {n}', hi: 'फ़ोटो {n}' },
  'report.specialist.evidence': { en: 'Evidence', hi: 'सबूत' },
  'report.specialist.partialRead': { en: 'Portal read incomplete or old', hi: 'पोर्टल की जानकारी अधूरी या पुरानी है' },
  'report.specialist.includedNozzles': { en: 'Included nozzles', hi: 'शामिल नोज़ल' },
  'report.specialist.perNozzle': { en: 'Per nozzle', hi: 'हर नोज़ल पर' },
  'report.specialist.financialYear': { en: 'Financial year', hi: 'वित्त वर्ष' },
  'report.specialist.filedClaim': { en: 'Claim filed. Reimbursement is not confirmed here.', hi: 'दावा जमा हुआ है। पैसे मिलने की पुष्टि यहाँ नहीं है।' },
  'report.specialist.charged': { en: 'Charged, gross', hi: 'कुल नामे' },
  'report.specialist.received': { en: 'Received, gross', hi: 'कुल जमा' },
  'report.specialist.ledgerPeriod': { en: 'Gross ledger movements for the report period.', hi: 'रिपोर्ट के समय की कुल लेजर एंट्री।' },
  'report.specialist.ledgerShown': { en: 'Gross totals for the reported entries.', hi: 'दी गई एंट्री का कुल।' },
  'report.specialist.filingDay': { en: 'Filing day', hi: 'फाइलिंग का दिन' },
  'report.specialist.nextDue': { en: 'Next due', hi: 'अगली तारीख़' },
  'report.quick.fromInvoice': { en: 'From the invoice', hi: 'बिल से लिया गया' },
  'report.quick.details': { en: 'View detailed report', hi: 'पूरी रिपोर्ट देखें' },
  'report.close': { en: 'Close', hi: 'बंद करें' },
  'report.closeLabel': { en: 'Close this report', hi: 'यह रिपोर्ट बंद करें' },
  'report.genericName': { en: 'Report', hi: 'रिपोर्ट' },
  'report.asOf': { en: 'as of {time}', hi: '{time} तक' },
  'report.older': { en: 'Older', hi: 'पुरानी' },
  'report.share': { en: 'Share', hi: 'शेयर करें' },
  'report.sharePicture': { en: 'Send picture', hi: 'तस्वीर भेजें' },
  'report.shareCopied': { en: 'Copied. Paste it in WhatsApp to send.', hi: 'कॉपी हो गया। भेजने के लिए WhatsApp में पेस्ट करें।' },
  'report.shareFailed': { en: 'Could not share this. Please try again.', hi: 'यह शेयर नहीं हो सका। कृपया फिर कोशिश करें।' },
  'report.seeInChat': { en: 'See in chat', hi: 'चैट में देखें' },
  'report.todayPage': { en: 'Today\'s page', hi: 'आज का पेज' },
  'report.retry': { en: 'Try again', hi: 'फिर कोशिश करें' },
  'report.loading': { en: 'Opening the report…', hi: 'रिपोर्ट खुल रही है…' },
  'report.banner.deleted': { en: 'The team removed this report. The new one will show here.', hi: 'टीम ने यह रिपोर्ट हटा दी है। नई रिपोर्ट आने पर यहीं दिखेगी।' },
  'report.banner.newer': { en: 'A newer report is here.', hi: 'नई रिपोर्ट आ गई है।' },
  'report.banner.seeNewer': { en: 'See newer', hi: 'नई देखें' },
  'report.banner.corrected': { en: 'We corrected a figure in this report.', hi: 'हमने इस रिपोर्ट का एक आंकड़ा ठीक किया है।' },
  'report.banner.partial': { en: 'Some figures are still being worked out.', hi: 'कुछ आंकड़े अभी निकाले जा रहे हैं।' },
  'report.banner.offline': { en: 'Slow network. Showing what we have saved.', hi: 'नेटवर्क धीमा है। जो सेव है वही दिखा रहे हैं।' },
  'report.actionFailed': { en: 'That did not go through. Please try again.', hi: 'यह नहीं हो सका। कृपया फिर कोशिश करें।' },
  'report.pump': { en: 'Pump {code}', hi: 'पंप {code}' },
  'report.otherPump.text': { en: 'This is for pump {code}. Switch pump?', hi: 'यह पंप {code} के लिए है। पंप बदलें?' },
  'report.otherPump.textUnknown': { en: 'This is for another of your pumps. Switch pump?', hi: 'यह आपके दूसरे पंप के लिए है। पंप बदलें?' },
  'report.otherPump.switch': { en: 'Switch pump', hi: 'पंप बदलें' },
  'report.otherPump.title': { en: 'This report is for another pump', hi: 'यह रिपोर्ट दूसरे पंप की है' },
  'report.gone.title': { en: 'This report was removed', hi: 'यह रिपोर्ट हटा दी गई है' },
  'report.gone.desc': { en: 'The team took it down. A new one will come to your chat when it is ready.', hi: 'टीम ने इसे हटा दिया है। नई रिपोर्ट तैयार होते ही आपकी चैट में आएगी।' },
  'report.ownerOnly.title': { en: 'This one is for the owner only', hi: 'यह सिर्फ़ मालिक के लिए है' },
  'report.ownerOnly.desc': { en: 'The owner can read it. Everything else is on Today.', hi: 'मालिक इसे देख सकते हैं। बाकी सब आज के पेज पर है।' },
  'report.notHere.title': { en: 'This report is not here any more', hi: 'यह रिपोर्ट अब यहाँ नहीं है' },
  'report.notHere.desc': { en: 'Today\'s page has the latest ones.', hi: 'आज के पेज पर ताज़ा रिपोर्ट हैं।' },
  'report.offline.title': { en: 'The network is slow', hi: 'नेटवर्क धीमा है' },
  'report.offline.desc': { en: 'We could not open this report yet. Try again in a moment. Nothing is lost.', hi: 'यह रिपोर्ट अभी नहीं खुल सकी। थोड़ी देर में फिर कोशिश करें। कुछ खोया नहीं है।' },
  'report.error.title': { en: 'This report did not open', hi: 'यह रिपोर्ट नहीं खुल सकी' },
  'report.error.desc': { en: 'Please try again. It is also in your chat.', hi: 'कृपया फिर कोशिश करें। यह आपकी चैट में भी है।' },
  'report.fallback.words': { en: 'This is an older kind of report, so it opens as words only. The details are in your chat.', hi: 'यह पुराने तरीके की रिपोर्ट है, इसलिए सिर्फ़ शब्दों में खुलती है। पूरा ब्योरा आपकी चैट में है।' },
  'report.picture.note': { en: 'This is an older report, shown as it was sent.', hi: 'यह पुरानी रिपोर्ट है, जैसी भेजी गई थी वैसी दिखा रहे हैं।' },
  'report.picture.failed': { en: 'The picture did not open', hi: 'तस्वीर नहीं खुली' },
  'report.picture.retry': { en: 'Try again', hi: 'फिर कोशिश करें' },
  'report.picture.zoom': { en: 'Open the picture to zoom', hi: 'ज़ूम करने के लिए तस्वीर खोलें' },
  'report.picture.zoomHint': { en: 'Tap to zoom', hi: 'ज़ूम के लिए छुएँ' },
  'report.picture.openFile': { en: 'Open the file', hi: 'फ़ाइल खोलें' },
  'reports.mobile.fromPump': { en: 'All reports from your pump', hi: 'आपके पंप की सभी रिपोर्ट' },
  'reports.mobile.all': { en: 'All reports', hi: 'सभी रिपोर्ट' },
  'reports.mobile.types': { en: 'Report types', hi: 'रिपोर्ट के प्रकार' },
  'reports.mobile.recent': { en: 'Recent reports', hi: 'हाल की रिपोर्ट' },
  'reports.filterLabel': { en: 'Show reports of one kind', hi: 'एक तरह की रिपोर्ट देखें' },
  'reports.empty.title': { en: 'Your reports will come here', hi: 'आपकी रिपोर्ट यहाँ आएँगी' },
  'reports.empty.desc': { en: 'Every report MDG sends is kept here for 30 days. Nothing for you to do now.', hi: 'MDG की भेजी हर रिपोर्ट यहाँ 30 दिन रहती है। अभी आपको कुछ नहीं करना।' },
  'reports.emptyFiltered': { en: 'Nothing in {group} yet', hi: '{group} में अभी कुछ नहीं' },
  'reports.seeAll': { en: 'See all', hi: 'सब देखें' },
  'reports.showEarlier': { en: 'Show earlier reports', hi: 'पुरानी रिपोर्ट दिखाएँ' },
  'reports.end': { en: 'Older reports are in your chat.', hi: 'इससे पुरानी रिपोर्ट आपकी चैट में हैं।' },
  'reports.openChat': { en: 'Open chat', hi: 'चैट खोलें' },
  'reports.error.title': { en: 'Could not load your reports', hi: 'आपकी रिपोर्ट नहीं खुल सकीं' },
  'reports.error.desc': { en: 'Check your network and try again. Your chats are not affected.', hi: 'नेटवर्क जांचकर फिर कोशिश करें। आपकी चैट पर इसका असर नहीं है।' },
  'reports.offlineBanner': { en: 'No internet. Showing what we saved.', hi: 'इंटरनेट नहीं है। जो सेव है वही दिखा रहे हैं।' },
  'reports.tagReplaced': { en: 'Replaced', hi: 'बदली गई' },
  'reports.tagCorrected': { en: 'Corrected', hi: 'सुधारी गई' },
  'reports.tagPicture': { en: 'Picture', hi: 'तस्वीर' },
  'today.title': { en: 'Today', hi: 'आज' },
  'today.greeting': { en: 'Namaste, {name} ji', hi: 'नमस्ते, {name} जी' },
  'today.greetingBare': { en: 'Namaste', hi: 'नमस्ते' },
  'today.role.manager': { en: 'Manager', hi: 'मैनेजर' },
  'today.mobile.status': { en: 'Your day at the pump', hi: 'आपके पंप पर आज' },
  'today.mobile.shortcuts': { en: 'Quick actions', hi: 'ज़रूरी विकल्प' },
  'today.mobile.browseServices': { en: 'Explore services', hi: 'सेवाएँ देखें' },
  'today.work.title': { en: 'Your work', hi: 'आपका काम' },
  'today.work.clear': { en: 'Nothing needed from you today.', hi: 'आज आपसे कुछ नहीं चाहिए।' },
  'today.work.position': { en: '{n} of {total}', hi: '{total} में से {n}' },
  'today.work.prev': { en: 'Previous task', hi: 'पिछला काम' },
  'today.work.next': { en: 'Next task', hi: 'अगला काम' },
  'today.work.slider': { en: 'slider', hi: 'स्लाइडर' },
  'today.work.slide': { en: 'task', hi: 'काम' },
  'today.more': { en: '{n} more', hi: '{n} और' },
  'today.less': { en: 'Show less', hi: 'कम दिखाएँ' },
  'today.late': { en: 'Waiting a while', hi: 'काफ़ी समय से बाकी' },
  'today.act.photo': { en: 'Send photo', hi: 'फ़ोटो भेजें' },
  'today.act.file': { en: 'Send photo or PDF', hi: 'फ़ोटो या PDF भेजें' },
  'today.act.open': { en: 'Open in chat', hi: 'चैट में खोलें' },
  'today.act.login': { en: 'Fix login', hi: 'लॉगिन ठीक करें' },
  'today.act.order': { en: 'See the order', hi: 'ऑर्डर देखें' },
  'today.actionLabel': { en: '{action}: {title}', hi: '{title}: {action}' },
  'today.photo.sending': { en: 'Sending the photo…', hi: 'फ़ोटो भेज रहे हैं…' },
  'today.photo.sent': { en: 'Sent. We are checking.', hi: 'भेज दिया। हम जाँच रहे हैं।' },
  'today.photo.failed': { en: 'The photo did not go.', hi: 'फ़ोटो नहीं गई।' },
  'today.photo.retry': { en: 'Try again', hi: 'फिर कोशिश करें' },
  'today.photo.confirmTitle': { en: 'Send this photo?', hi: 'यह फ़ोटो भेजें?' },
  'today.photo.confirmAlt': { en: 'The photo you picked', hi: 'आपकी चुनी हुई फ़ोटो' },
  'today.photo.confirmSend': { en: 'Send', hi: 'भेजें' },
  'today.photo.confirmAnother': { en: 'Choose another', hi: 'दूसरी चुनें' },
  'today.attention.title': { en: 'Needs a look', hi: 'ध्यान दें' },
  'today.attention.clear': { en: 'Nothing needs a look right now.', hi: 'अभी कुछ भी ध्यान देने वाला नहीं है।' },
  'today.seeDetails': { en: 'See details', hi: 'विवरण देखें' },
  'today.pump.title': { en: 'Your pump today', hi: 'आपके पंप का हाल' },
  'today.pump.empty': { en: 'Your numbers will show here as the first reports come in.', hi: 'पहली रिपोर्ट आते ही आपके आँकड़े यहाँ दिखेंगे।' },
  'today.pump.ghost': { en: 'Your reports will appear here after setup.', hi: 'सेटअप पूरा होने के बाद आपकी रिपोर्ट यहाँ दिखेंगी।' },
  'today.pump.notReady': { en: 'Not ready yet', hi: 'अभी तैयार नहीं' },
  'today.pump.earlier': { en: 'Earlier reports', hi: 'पिछली रिपोर्ट' },
  'today.pump.seeAll': { en: 'See all reports', hi: 'सभी रिपोर्ट देखें' },
  'today.done.title': { en: 'Done for you', hi: 'आज MDG ने किया' },
  'today.done.clear': { en: 'Nothing done for you yet today. Finished work will show here.', hi: 'आज अभी कुछ पूरा नहीं हुआ। पूरा होते ही यहाँ दिखेगा।' },
  'today.dayToday': { en: 'Today', hi: 'आज' },
  'today.dayYesterday': { en: 'Yesterday', hi: 'कल' },
  // Under a pump card whose figures are not today's: which day's report they come from.
  'today.tile.reportDay': { en: 'From {day}', hi: '{day} की रिपोर्ट' },
  'today.seeInChat': { en: 'See in chat', hi: 'चैट में देखें' },
  'today.openReport': { en: 'Open {title}', hi: '{title} खोलें' },
  'today.setup.continue': { en: 'Continue in chat', hi: 'चैट में आगे बढ़ें' },
  'today.empty.title': { en: 'Nothing for today yet', hi: 'आज अभी कुछ नहीं है' },
  'today.empty.desc': { en: 'Your reports, and anything that needs you, show up here as soon as they are ready. Messages from the team stay in Chats.', hi: 'आपकी रिपोर्ट और जिस काम में आपकी ज़रूरत होगी, वह तैयार होते ही यहाँ दिखेगा। टीम के संदेश चैट में रहते हैं।' },
  'today.error.title': { en: 'Could not load Today', hi: 'आज का पेज नहीं खुल सका' },
  'today.error.desc': { en: 'Check your network and try again. Your chats are not affected.', hi: 'नेटवर्क जांचकर फिर कोशिश करें। आपकी चैट पर इसका असर नहीं है।' },
  'today.loading': { en: 'Loading today’s page', hi: 'आज का पेज लोड हो रहा है' },

  // The banner at the top of the chat list while notifications are off.
  'push.askTurnOn': { en: 'Turn on', hi: 'चालू करें' },
  'push.offTitle': { en: 'Notifications are off', hi: 'नोटिफ़िकेशन बंद हैं' },
  'push.offDesc': {
    en: "Turn them on in your phone's Settings to get MDG's replies.",
    hi: 'MDG के जवाब पाने के लिए फ़ोन की सेटिंग में इन्हें चालू कीजिए।',
  },
  'push.offDescAsk': {
    en: "Turn them on to get MDG's replies and your daily report.",
    hi: 'MDG के जवाब और रोज़ की रिपोर्ट पाने के लिए इन्हें चालू कीजिए।',
  },
  'push.openSettings': { en: 'Open settings', hi: 'सेटिंग खोलें' },

  // The battery-saver guide (ADR 0040 §7): phones that put apps to sleep and hide their notifications.
  'battery.title': { en: "Make sure MDG's messages reach you", hi: 'MDG के मैसेज समय पर पाने के लिए' },
  'battery.why': {
    en: '{maker} phones put apps to sleep to save battery, and then their notifications do not show. Two minutes in settings fixes it.',
    hi: '{maker} फ़ोन बैटरी बचाने के लिए ऐप को सुला देते हैं, फिर उसके नोटिफ़िकेशन नहीं दिखते। सेटिंग में दो मिनट लगेंगे।',
  },
  'battery.whyAny': {
    en: 'Some phones put apps to sleep to save battery, and then their notifications do not show. These steps stop that.',
    hi: 'कुछ फ़ोन बैटरी बचाने के लिए ऐप को सुला देते हैं, फिर उसके नोटिफ़िकेशन नहीं दिखते। ये कदम उसे रोकते हैं।',
  },
  'battery.show': { en: 'Show me how', hi: 'कैसे करें, दिखाएँ' },
  'battery.later': { en: 'Not now', hi: 'अभी नहीं' },
  'battery.done': { en: 'Done', hi: 'हो गया' },
  'battery.openSettings': { en: 'Open app settings', hi: 'ऐप की सेटिंग खोलें' },
  'battery.step.openSettings': {
    en: 'Tap "Open app settings" below. It opens Dealer Kavach\'s page in your phone\'s settings.',
    hi: 'नीचे "ऐप की सेटिंग खोलें" दबाइए। फ़ोन की सेटिंग में Dealer Kavach का पेज खुलेगा।',
  },
  'battery.step.xiaomiAutostart': { en: 'Turn on "Autostart".', hi: '"Autostart" चालू कीजिए।' },
  'battery.step.xiaomiSaver': {
    en: 'Tap "Battery saver" and choose "No restrictions".',
    hi: '"Battery saver" दबाइए और "No restrictions" चुनिए।',
  },
  'battery.step.colorosBackground': {
    en: 'Tap "Battery usage" (or "Battery") and turn on "Allow background activity".',
    hi: '"Battery usage" (या "Battery") दबाइए और "Allow background activity" चालू कीजिए।',
  },
  'battery.step.colorosAutoLaunch': {
    en: 'On the same screen, turn on "Allow auto launch" if you see it.',
    hi: 'उसी स्क्रीन पर "Allow auto launch" दिखे तो उसे भी चालू कीजिए।',
  },
  'battery.step.vivoBackground': {
    en: 'Tap "Battery" and choose "Allow background power consumption" (or "Unrestricted").',
    hi: '"Battery" दबाइए और "Allow background power consumption" (या "Unrestricted") चुनिए।',
  },
  'battery.step.vivoAutostart': {
    en: 'If you see "Autostart" or "Auto-start", turn it on for Dealer Kavach.',
    hi: '"Autostart" या "Auto-start" दिखे तो Dealer Kavach के लिए चालू कीजिए।',
  },
  'battery.step.samsungUnrestricted': {
    en: 'Tap "Battery" and choose "Unrestricted".',
    hi: '"Battery" दबाइए और "Unrestricted" चुनिए।',
  },
  'battery.step.samsungSleeping': {
    en: 'In your phone\'s Settings → Battery → Background usage limits, make sure Dealer Kavach is not in "Sleeping apps" or "Deep sleeping apps".',
    hi: 'फ़ोन की Settings → Battery → Background usage limits में देखिए कि Dealer Kavach "Sleeping apps" या "Deep sleeping apps" में न हो।',
  },
  'battery.step.genericUnrestricted': {
    en: 'Tap "Battery" and choose "Unrestricted" (or "Don\'t optimise").',
    hi: '"Battery" दबाइए और "Unrestricted" (या "Don\'t optimise") चुनिए।',
  },
  'battery.step.popUp': {
    en: 'Tap "Notifications", open "Messages from MDG", and turn on pop-up (or "Floating") notifications.',
    hi: '"Notifications" दबाइए, "Messages from MDG" खोलिए और pop-up (या "Floating") नोटिफ़िकेशन चालू कीजिए।',
  },
  'battery.step.lockRecent': {
    en: 'Do not swipe Dealer Kavach away from your recent apps — that stops its notifications on this phone.',
    hi: 'हाल के ऐप्स (recent apps) से Dealer Kavach को हटाइए (swipe) मत — इस फ़ोन पर उससे नोटिफ़िकेशन रुक जाते हैं।',
  },
  'settings.batteryGuide': { en: 'Messages not arriving?', hi: 'मैसेज नहीं आ रहे?' },
  'settings.batteryGuideDesc': {
    en: 'Stop your phone from hiding notifications',
    hi: 'फ़ोन को नोटिफ़िकेशन छिपाने से रोकें',
  },

  // Settings and what hangs off it.
  'settings.mobile.lead': { en: 'Manage your profile, outlet and app preferences', hi: 'प्रोफ़ाइल, पंप और ऐप की सेटिंग देखें' },
  'settings.mobile.outlet': { en: 'My outlet', hi: 'मेरा पंप' },
  'settings.mobile.outletCode': { en: 'Outlet code {code}', hi: 'पंप कोड {code}' },
  'settings.mobile.outletHelp': { en: 'Ask the team to update outlet details.', hi: 'पंप की जानकारी बदलवाने के लिए टीम को लिखें।' },
  'settings.mobile.outletWork': { en: 'Outlet and team', hi: 'पंप और टीम' },
  'settings.mobile.personal': { en: 'Personal details', hi: 'आपकी जानकारी' },
  'settings.title': { en: 'Settings', hi: 'सेटिंग' },
  'settings.profileTitle': { en: 'Profile', hi: 'प्रोफ़ाइल' },
  'settings.account': { en: 'Account', hi: 'खाता' },
  'settings.accountDesc': {
    en: 'Change your password, or delete your account',
    hi: 'पासवर्ड बदलें या अपना खाता हटाएँ',
  },
  // ── Settings → Account → Delete my account (Apple's rule for apps people sign up from) ──
  'account.delete': { en: 'Delete my account', hi: 'मेरा खाता हटाएँ' },
  'account.deleteDesc': {
    en: 'Your login stops working straight away. After {days} days your name, email and phone are wiped.',
    hi: 'आपका लॉगिन तुरंत बंद हो जाएगा। {days} दिन बाद आपका नाम, ईमेल और फ़ोन मिटा दिया जाएगा।',
  },
  'account.deleteTitle': { en: 'Delete your account?', hi: 'अपना खाता हटाएँ?' },
  'account.deleteNow': {
    en: 'You are signed out, and your login stops working at once.',
    hi: 'आप साइन आउट हो जाएँगे और आपका लॉगिन तुरंत बंद हो जाएगा।',
  },
  'account.deleteAllOutlets': {
    en: 'This removes you from every pump you sign in to.',
    hi: 'आप उन सभी पंपों से हट जाएँगे जिनमें आप साइन इन करते हैं।',
  },
  'account.deleteWipe': {
    en: 'Your name, email and phone are wiped after {days} days.',
    hi: '{days} दिन बाद आपका नाम, ईमेल और फ़ोन मिटा दिया जाएगा।',
  },
  'account.deleteRecordsStay': {
    en: "Your outlet's reports and records stay with the outlet.",
    hi: 'आउटलेट की रिपोर्ट और रिकॉर्ड आउटलेट के पास ही रहेंगे।',
  },
  'account.deleteUndo': {
    en: 'Changed your mind? Call or WhatsApp the MDG team within {days} days.',
    hi: 'मन बदल गया? {days} दिन के अंदर MDG टीम को कॉल या WhatsApp कीजिए।',
  },
  'account.deleteConfirm': { en: 'Delete account', hi: 'खाता हटाएँ' },
  'account.deleted': { en: 'Your account is deleted.', hi: 'आपका खाता हटा दिया गया है।' },
  'account.deleteFailed': {
    en: 'Could not delete your account. Check your network and try again.',
    hi: 'खाता नहीं हट सका। नेटवर्क जाँचिए और फिर कोशिश कीजिए।',
  },
  'settings.team': { en: 'Your team', hi: 'आपकी टीम' },
  'settings.teamDesc': { en: 'Add your manager or a partner', hi: 'मैनेजर या पार्टनर जोड़ें' },
  // Notifications: what the phone has been told, on one line. Only inside the app.
  'settings.notifications': { en: 'Notifications', hi: 'नोटिफ़िकेशन' },
  'settings.notificationsOn': { en: 'On', hi: 'चालू' },
  'settings.notificationsOff': {
    en: 'Off — tap to turn on in Settings',
    hi: 'बंद — सेटिंग में चालू करने के लिए दबाइए',
  },
  'settings.notificationsAsk': { en: 'Not turned on yet', hi: 'अभी चालू नहीं हैं' },
  // The two pages on the website. They open in the phone's browser; Apple wants
  // the privacy policy reachable from inside the app, before sign-in too.
  'legal.privacyPolicy': { en: 'Privacy policy', hi: 'प्राइवेसी पॉलिसी' },
  'legal.termsOfService': { en: 'Terms of service', hi: 'सेवा की शर्तें' },
  'settings.help': { en: 'Help videos', hi: 'मदद के वीडियो' },
  'settings.helpDesc': {
    en: 'Learn the app with short videos',
    hi: 'छोटे वीडियो से ऐप चलाना सीखिए',
  },
  // ── billing: the Payments & receipts row ──
  // What is due and what was paid, read-only. The words name the page (a list of
  // bills and receipts); none of them asks for anything or points to a way to pay.
  'settings.payments': { en: 'Payments & receipts', hi: 'भुगतान और रसीदें' },
  'settings.paymentsDesc': {
    en: 'Your bills, receipts and GST invoices',
    hi: 'आपके बिल, रसीदें और GST इनवॉइस',
  },
  // ── end billing ──
  // ── guide-site retirement: the Help videos screen (Settings → Help videos) ──
  'help.mobile.intro': { en: 'Short guides for using Dealer Kavach and its services.', hi: 'Dealer Kavach और इसकी सेवाओं के छोटे वीडियो गाइड।' },
  'help.mobile.chapters': { en: 'Chapters', hi: 'अध्याय' },
  'help.title': { en: 'Help videos', hi: 'मदद के वीडियो' },
  'help.intro': {
    en: 'Short videos in Hindi. Tap one to watch.',
    hi: 'हिंदी में छोटे वीडियो। देखने के लिए किसी पर दबाइए।',
  },
  'help.play': { en: 'Play {title}', hi: '{title} चलाइए' },
  'help.close': { en: 'Close video', hi: 'वीडियो बंद करें' },
  'help.playerFailed': {
    en: "This video didn't play. Tap to try again.",
    hi: 'यह वीडियो नहीं चला। फिर कोशिश करने के लिए दबाइए।',
  },
  // A video with no cut narrated in the reader's own language is narrated in Hindi (ADR 0062): said in a small line
  // under its title, to every reader but a Hindi or Hinglish one.
  'help.narratedInHindi': { en: 'Narrated in Hindi', hi: 'हिंदी में सुनाया गया' },
  // ── the one-time "what is new" video on the next phone open (ADR 0056) ──
  'whatsNew.title': { en: 'What is new in the app', hi: 'ऐप में नया क्या है' },
  'whatsNew.close': { en: 'Close', hi: 'बंद करें' },
  'whatsNew.soundOn': { en: 'Turn on sound', hi: 'आवाज़ चालू करें' },
  'whatsNew.goToday': { en: 'Go to Today', hi: 'आज का पेज देखें' },
  'whatsNew.again': { en: 'Watch again', hi: 'फिर से देखें' },
  'help.emptyTitle': { en: 'No videos yet', hi: 'अभी कोई वीडियो नहीं है' },
  'help.emptyDesc': {
    en: 'Ask us in the chat and the MDG team will help you.',
    hi: 'चैट में पूछिए, MDG की टीम आपकी मदद करेगी।',
  },
  'help.loadFailed': { en: 'The videos did not load', hi: 'वीडियो लोड नहीं हुए' },
  'help.loadFailedDesc': {
    en: 'Check your network and try again.',
    hi: 'नेटवर्क जाँचिए और फिर कोशिश कीजिए।',
  },
  'help.askInChat': { en: 'Ask in chat', hi: 'चैट में पूछिए' },
  'help.askInChatDesc': {
    en: 'Not here? Write to the MDG team.',
    hi: 'यहाँ नहीं मिला? MDG की टीम को लिखिए।',
  },
  // ── end guide-site retirement ──
  'settings.logout': { en: 'Log out', hi: 'लॉग आउट' },
  'settings.logoutTitle': { en: 'Log out?', hi: 'लॉग आउट करें?' },
  'settings.logoutDesc': {
    en: 'You will need your email and password to come back in.',
    hi: 'वापस आने के लिए ईमेल और पासवर्ड चाहिए होगा।',
  },
  'settings.fieldName': { en: 'Name', hi: 'नाम' },
  'settings.fieldRole': { en: 'Role', hi: 'पद' },
  'settings.fieldPhone': { en: 'Phone', hi: 'फ़ोन' },
  'settings.fieldStatus': { en: 'Status', hi: 'स्थिति' },
  'settings.notAdded': { en: 'Not added', hi: 'जुड़ा नहीं है' },
  'settings.profileHint': {
    en: 'To change your name, email or phone, message the MDG team.',
    hi: 'नाम, ईमेल या फ़ोन बदलना हो तो MDG टीम को चैट में लिखिए।',
  },

  /* ── wa:thread — the open chat: header, bubbles, selection, search ───── */

  // Who is who in a picture's header and in a group.
  'chat.senderMdg': { en: 'MDG', hi: 'MDG' },
  // A report in the chat is words and this button (ADR 0055): the card itself is on Today.
  // What a report bubble says when the message has no words of its own.
  'chat.reportSentenceDsrSales': { en: 'Here is the sales report.', hi: 'बिक्री की रिपोर्ट यह रही।' },
  'chat.reportSentenceDsrVariation': {
    en: 'Here is the stock variation report.',
    hi: 'स्टॉक वेरिएशन की रिपोर्ट यह रही।',
  },
  'chat.reportSentenceCreditDod': {
    en: 'Here is where your credit and DOD stand.',
    hi: 'आपका क्रेडिट और DOD का हाल यह रहा।',
  },
  'chat.reportSentenceWaterIngress': {
    en: 'Here is the tank water check.',
    hi: 'टैंक में पानी की जाँच यह रही।',
  },
  'chat.reportSentenceRoSupply': { en: 'Here is your supply status.', hi: 'आपकी सप्लाई की स्थिति यह रही।' },
  'chat.reportSentenceStockCheck': { en: 'Here is the stock in your tanks.', hi: 'आपके टैंक का स्टॉक यह रहा।' },
  'chat.reportSentenceLoadPlan': { en: 'Here is the tanker plan.', hi: 'टैंकर का प्लान यह रहा।' },
  'chat.reportSentenceTankerDensity': {
    en: "The tanker's density has come in.",
    hi: 'टैंकर की डेंसिटी आ गई है।',
  },
  'chat.reportSentenceTankHisaab': { en: 'The hisaab of your tank is ready.', hi: 'आपके टैंक का हिसाब तैयार है।' },
  'chat.reportSentenceTtAck': { en: "The tanker's acknowledgement is done.", hi: 'टैंकर की पावती हो गई है।' },
  'chat.reportSentenceFuelOrder': {
    en: 'There is an update on your fuel order.',
    hi: 'आपके फ्यूल ऑर्डर की जानकारी आई है।',
  },
  'chat.reportSentenceDeclarationFiled': {
    en: 'Your declaration has been filed.',
    hi: 'आपका डिक्लेरेशन भर दिया गया है।',
  },
  'chat.reportSentenceDuOtp': { en: 'The DU OTP acknowledgement is done.', hi: 'DU OTP की पावती हो गई है।' },
  'chat.reportSentenceMockDrill': { en: 'The mock drill has been filed.', hi: 'मॉक ड्रिल भर दी गई है।' },
  'chat.reportSentenceLedgerWatch': {
    en: 'There are new entries on your account.',
    hi: 'आपके खाते में नई एंट्री आई हैं।',
  },
  'chat.reportSentenceAnnouncement': { en: 'We have a notice for you.', hi: 'आपके लिए एक सूचना है।' },
  'chat.reportSentenceElectricalAudit': { en: 'The electrical audit has been filed.', hi: 'इलेक्ट्रिकल ऑडिट भर दिया गया है।' },
  'chat.reportSentenceCalibrationClaim': { en: 'The calibration subsidy claim has been filed.', hi: 'कैलिब्रेशन सब्सिडी का क्लेम भर दिया गया है।' },
  'chat.reportSentencePaperExpiry': { en: 'Some of your papers are running out.', hi: 'आपके कुछ कागज़ खत्म होने वाले हैं।' },

  // The bar of the open chat.
  'chat.barSupportSubtitle': { en: 'MDG team', hi: 'MDG टीम' },
  'chat.typing': { en: 'typing…', hi: 'लिख रहे हैं…' },
  'chat.openInfo': { en: 'Chat info', hi: 'चैट की जानकारी' },
  'chat.menuMedia': {
    en: 'Media, links and docs',
    hi: 'मीडिया, लिंक और दस्तावेज़',
  },
  'chat.menuSearch': { en: 'Search', hi: 'खोजें' },

  // The unread band the thread opens at.
  'chat.unreadOne': { en: '1 unread message', hi: '1 नया संदेश' },
  'chat.unreadMany': { en: '{n} unread messages', hi: '{n} नए संदेश' },

  // Older history that loads by itself; this only shows when it could not.
  'chat.olderFailed': {
    en: "Couldn't load older messages. Tap to try again",
    hi: 'पुराने संदेश नहीं आ सके। दोबारा दबाइए',
  },

  // A picture or voice note that will not open.
  'chat.imageTapToRetry': {
    en: "Couldn't load. Tap to try again",
    hi: 'फोटो नहीं खुली। दोबारा दबाइए',
  },
  'chat.voiceSpeed': { en: 'Speed {rate}', hi: 'रफ़्तार {rate}' },
  // The words of a voice note, written down once MDG has listened to it.
  'chat.transcript': { en: 'Transcript', hi: 'लिखा हुआ' },
  'chat.transcriptMore': { en: 'Show more', hi: 'और दिखाइए' },
  'chat.transcriptLess': { en: 'Show less', hi: 'कम दिखाइए' },
  // Under a message MDG's team or assistant wrote in another language (20 Nov 2026).
  'chat.translatedSeeOriginal': { en: 'Translated · See original', hi: 'अनुवाद किया गया · असली देखें' },
  'chat.originalSeeTranslation': { en: 'Original · See translation', hi: 'असली संदेश · अनुवाद देखें' },
  'chat.voiceFailed': {
    en: "Couldn't play. Tap to try again",
    hi: 'चल नहीं सका। दोबारा दबाइए',
  },
  // Not a bad link: this phone has no way to play that kind of recording. Trying
  // again cannot help, so the line does not offer it.
  'chat.voiceUnplayable': {
    en: "This phone can't play this voice note.",
    hi: 'यह फ़ोन यह वॉइस मैसेज नहीं चला सकता।',
  },

  // A request MDG posted in the chat (ADR 0019). The message itself says what is
  // wanted and for which day, in the dealer's language, so these are only the
  // button and the three things that can be under it. A dealer's word for the
  // whole thing is the same as before — "photo" for what they send, "MDG" for
  // who checks it — and never a state name (no "pending", "submitted").
  // The Hindi spelling is the one MDG's own message uses ("नीचे “फ़ोटो भेजें”
  // दबाइए"), so the words on the button are the words the message points to.
  'chat.askSendPhoto': { en: 'Send photo', hi: 'फ़ोटो भेजें' },
  'chat.askChooseFile': { en: 'Choose file', hi: 'फ़ाइल चुनें' },
  'chat.askChooseGallery': { en: 'Choose from gallery', hi: 'गैलरी से चुनें' },
  'chat.askChoosePhotos': { en: 'Choose from Photos', hi: 'फ़ोटो से चुनें' },
  'chat.askSent': { en: 'Sent — MDG is checking', hi: 'भेज दिया — MDG टीम देख रही है' },
  'chat.askReceived': { en: 'Received', hi: 'मिल गया' },
  'chat.askSentBack': { en: 'MDG sent it back', hi: 'MDG ने वापस भेजा है' },
  // The answer to "where does this stand" did not come. Not "nothing to do" — it
  // says so and offers the retry, because a request that cannot be checked is
  // not a request that is closed.
  'chat.askStateFailed': {
    en: "Couldn't check this just now",
    hi: 'अभी यह जाँच नहीं हो पाया',
  },

  // The login box MDG posts when it needs the outlet's portal logins (SDMS and
  // IRAS, or the one BPCL / HPCL portal). The words above it are the message's
  // own; these are the box. "{portal}" is the portal's name, the same in both
  // languages. What is typed goes to the outlet's record and never into the
  // chat, and the box says so.
  'chat.portalTitle': { en: '{portal} login', hi: '{portal} लॉगिन' },
  'chat.portalNeeded': { en: 'Needed', hi: 'बाकी' },
  // Shown instead of "Needed" when the team marked this login not needed for the outlet.
  'chat.portalNotNeeded': { en: 'Not needed', hi: 'ज़रूरत नहीं' },
  'chat.portalSaved': { en: 'Saved', hi: 'मिल गया' },
  'chat.portalRefused': { en: 'Old password not working', hi: 'पुराना पासवर्ड नहीं चल रहा' },
  'chat.portalSavedOn': { en: 'Saved · {date}', hi: 'मिल गया · {date}' },
  'chat.portalChange': { en: 'Change', hi: 'बदलें' },
  'chat.portalOwnerFills': { en: 'The owner fills this', hi: 'मालिक भरेंगे' },
  'chat.portalUserId': { en: 'User ID', hi: 'यूज़र आईडी' },
  'chat.portalPassword': { en: 'Password', hi: 'पासवर्ड' },
  'chat.portalShowPassword': { en: 'Show password', hi: 'पासवर्ड दिखाएं' },
  'chat.portalHidePassword': { en: 'Hide password', hi: 'पासवर्ड छुपाएं' },
  'chat.portalSave': { en: 'Save', hi: 'सेव करें' },
  'chat.portalKeptSafe': {
    en: 'Kept safe — never shown in the chat',
    hi: 'सुरक्षित रखा जाएगा, चैट में नहीं दिखेगा',
  },
  'chat.portalSameAsRefused': {
    en: 'This is the password that stopped working. Enter the new one.',
    hi: 'यही पासवर्ड नहीं चल रहा था। नया पासवर्ड भरिए।',
  },
  'chat.portalRateLimited': {
    en: 'Try again in a little while',
    hi: 'थोड़ी देर बाद फिर कोशिश करें',
  },
  'chat.portalSaveFailed': {
    en: "Couldn't save — try again",
    hi: 'सेव नहीं हुआ, फिर से कोशिश करें',
  },
  // "Do you also own a tanker?" — asked inside an Indian Oil pump's login box. A yes
  // adds the IndianOil Partners row. "IndianOil Partners" is IndianOil's own name for
  // the site and stays in Latin letters in both languages.
  'chat.tankerQuestion': { en: 'Do you also own a tanker?', hi: 'क्या आपका टैंकर भी है?' },
  'chat.tankerWhy': {
    en: 'If yes, MDG also needs your IndianOil Partners login.',
    hi: 'हाँ तो MDG को आपका IndianOil Partners लॉगिन भी चाहिए।',
  },
  'chat.tankerYes': { en: 'Yes', hi: 'हाँ' },
  'chat.tankerNo': { en: 'No', hi: 'नहीं' },
  'chat.tankerOwns': { en: 'Tanker: yes', hi: 'टैंकर: है' },
  'chat.tankerNone': { en: 'Tanker: no', hi: 'टैंकर: नहीं है' },
  'chat.tankerOwnerAnswers': { en: 'The owner answers this', hi: 'मालिक जवाब देंगे' },
  'chat.tankerSaveFailed': {
    en: "Couldn't save the answer — try again",
    hi: 'जवाब सेव नहीं हुआ, फिर से कोशिश करें',
  },
  'chat.partnersUserIdHint': {
    en: 'Your user ID is your vendor SAP code',
    hi: 'आपकी यूज़र आईडी आपका वेंडर SAP कोड है',
  },
  // The owner's "Forgot password?" on IndianOil Partners: MDG fills IndianOil's reset
  // page, and IndianOil sends a new password to the mobile or email it has on record.
  'chat.portalForgot': { en: 'Forgot password?', hi: 'पासवर्ड भूल गए?' },
  'chat.portalResetExplain': {
    en: 'MDG will ask IndianOil for a new password. IndianOil sends it to the mobile or email registered with them, and the old password stops working.',
    hi: 'MDG, IndianOil से नया पासवर्ड माँगेगा। IndianOil उसे अपने रिकॉर्ड वाले मोबाइल या ईमेल पर भेजेगा, और पुराना पासवर्ड बंद हो जाएगा।',
  },
  'chat.portalResetGo': { en: 'Get a new password', hi: 'नया पासवर्ड मँगाएं' },
  'chat.portalResetRunning': {
    en: 'Asking IndianOil for a new password… this takes about a minute.',
    hi: 'IndianOil से नया पासवर्ड माँग रहे हैं… करीब एक मिनट लगेगा।',
  },
  'chat.portalResetSent': {
    en: 'IndianOil has sent a new password to your registered mobile or email. Enter it below.',
    hi: 'IndianOil ने नया पासवर्ड आपके रजिस्टर्ड मोबाइल या ईमेल पर भेज दिया है। नीचे भरिए।',
  },
  'chat.portalResetUnclear': {
    en: 'We asked IndianOil for a new password. If it reaches your registered mobile or email, enter it below.',
    hi: 'हमने IndianOil से नया पासवर्ड माँग लिया है। रजिस्टर्ड मोबाइल या ईमेल पर आए तो नीचे भरिए।',
  },
  'chat.portalResetWrongId': {
    en: 'IndianOil did not recognise that user ID. Check your vendor SAP code and try again.',
    hi: 'IndianOil को ये यूज़र आईडी नहीं मिली। अपना वेंडर SAP कोड जाँचकर फिर कोशिश करें।',
  },
  'chat.portalResetFailed': {
    en: "Couldn't reset the password just now. Try again in a while.",
    hi: 'अभी पासवर्ड रीसेट नहीं हो पाया। थोड़ी देर बाद फिर कोशिश करें।',
  },
  'chat.portalResetSaid': { en: 'IndianOil said: “{words}”', hi: 'IndianOil ने लिखा: “{words}”' },
  'chat.portalResetTooMany': {
    en: 'The password has been reset too many times today. Try again tomorrow.',
    hi: 'आज बहुत बार रीसेट हो चुका। कल फिर कोशिश करें।',
  },
  'chat.partnersResetBusy': {
    en: 'A reset is already under way.',
    hi: 'रीसेट पहले से चल रहा है।',
  },
  'chat.portalResetNeedsId': {
    en: 'Type your user ID (vendor SAP code) above, then tap Forgot password? again.',
    hi: 'ऊपर अपनी यूज़र आईडी (वेंडर SAP कोड) भरिए, फिर से पासवर्ड भूल गए? दबाइए।',
  },
  // IOC XtraPower's "Forgot password?" is GUIDED: the owner resets it on XtraPower's own
  // page (its last step has Google's "I'm not a robot" tick), with these steps beside it,
  // then types the new password into the row. The button names are XtraPower's own, in
  // English in both languages, because that is what its page shows.
  'chat.xtrapowerGuideIntro': {
    en: "Reset it yourself on XtraPower's own page. It takes about 2 minutes:",
    hi: 'XtraPower के अपने पेज पर खुद पासवर्ड बदलिए, लगभग 2 मिनट लगेंगे:',
  },
  'chat.xtrapowerStep1': {
    en: 'Type your User ID and tap Continue.',
    hi: 'अपनी User ID भरकर Continue दबाइए।',
  },
  'chat.xtrapowerStep2': {
    en: 'Type the mobile number registered with XtraPower (and your PAN or TAN if it asks), then tap Generate OTP.',
    hi: 'XtraPower में रजिस्टर्ड मोबाइल नंबर भरिए (माँगे तो PAN या TAN भी), फिर Generate OTP दबाइए।',
  },
  'chat.xtrapowerStep3': {
    en: 'Type the 6-digit code from the SMS and tap Verify & Continue.',
    hi: 'SMS में आया 6 अंकों का कोड भरकर Verify & Continue दबाइए।',
  },
  'chat.xtrapowerStep4': {
    en: "Choose a new password: at least 8 characters, with a capital letter, a small letter, a number and one of @ # $ % & * _ (no spaces). Tick I'm not a robot and save.",
    hi: "नया पासवर्ड बनाइए: कम से कम 8 अक्षर, जिसमें एक बड़ा अक्षर, एक छोटा अक्षर, एक अंक और @ # $ % & * _ में से एक हो (स्पेस नहीं)। I'm not a robot पर टिक करके सेव कीजिए।",
  },
  'chat.xtrapowerGuideOpen': { en: 'Open XtraPower', hi: 'XtraPower खोलें' },
  'chat.xtrapowerGuideBack': {
    en: 'Done? Enter your User ID and the new password below.',
    hi: 'हो गया? नीचे अपनी User ID और नया पासवर्ड भरिए।',
  },
  'chat.xtrapowerPortalTitle': { en: 'XtraPower password reset', hi: 'XtraPower पासवर्ड रीसेट' },
  // In the phone app the reset is FILLED IN for the owner (`openPortalAssist`): they type
  // these four things once, the app does XtraPower's screens, and only the "I'm not a
  // robot" tick and the Continue under it are theirs.
  'chat.xtrapowerAssistIntro': {
    en: "Fill these in and the app does XtraPower's steps for you. You only type the SMS code, tick I'm not a robot and tap Continue.",
    hi: "ये भरिए, XtraPower के स्टेप ऐप खुद कर देगा। आपको बस SMS कोड भरना है, I'm not a robot पर टिक करना है और Continue दबाना है।",
  },
  'chat.xtrapowerMobile': {
    en: 'Mobile number registered with XtraPower',
    hi: 'XtraPower में रजिस्टर्ड मोबाइल नंबर',
  },
  'chat.xtrapowerPan': {
    en: 'PAN or TAN (only if XtraPower asks for it)',
    hi: 'PAN या TAN (सिर्फ़ अगर XtraPower माँगे)',
  },
  'chat.xtrapowerNewPassword': { en: 'New password', hi: 'नया पासवर्ड' },
  'chat.xtrapowerRule': {
    en: 'At least 8 characters, starting with a letter, with a capital letter, a small letter, a number and one of @ # $ % & * _. Only letters, numbers and those symbols: no other symbols, no spaces.',
    hi: 'कम से कम 8 अक्षर, शुरुआत किसी अक्षर से, जिसमें एक बड़ा अक्षर, एक छोटा अक्षर, एक अंक और @ # $ % & * _ में से एक हो। सिर्फ़ अक्षर, अंक और यही चिह्न: कोई दूसरा चिह्न या स्पेस नहीं।',
  },
  'chat.xtrapowerStart': { en: 'Start reset', hi: 'रीसेट शुरू करें' },
  'chat.xtrapowerNeedsId': {
    en: 'Type your XtraPower User ID.',
    hi: 'अपनी XtraPower User ID भरिए।',
  },
  'chat.xtrapowerBadMobile': {
    en: 'Type the 10-digit mobile number registered with XtraPower.',
    hi: 'XtraPower में रजिस्टर्ड 10 अंकों का मोबाइल नंबर भरिए।',
  },
  'chat.xtrapowerBadPan': {
    en: 'A PAN or TAN has 10 letters and numbers.',
    hi: 'PAN या TAN में 10 अक्षर और अंक होते हैं।',
  },
  'chat.xtrapowerBadPassword': {
    en: "This password doesn't follow XtraPower's rule above.",
    hi: 'यह पासवर्ड ऊपर लिखे XtraPower के नियम के हिसाब से नहीं है।',
  },
  'chat.xtrapowerOpenNow': {
    en: "XtraPower is open. Finish there: type the SMS code, tick I'm not a robot and tap Continue.",
    hi: "XtraPower खुला है। वहीं पूरा कीजिए: SMS कोड भरिए, I'm not a robot पर टिक करके Continue दबाइए।",
  },
  'chat.xtrapowerOpenAgain': { en: 'Open again', hi: 'फिर से खोलें' },
  'chat.xtrapowerClosedAsk': {
    en: 'Did XtraPower say your password was changed?',
    hi: 'क्या XtraPower ने बताया कि आपका पासवर्ड बदल गया?',
  },
  'chat.xtrapowerYesSave': { en: 'Yes, save it', hi: 'हाँ, सेव करें' },
  'chat.xtrapowerTryAgain': { en: 'Try again', hi: 'फिर से कोशिश करें' },
  // The panel above XtraPower's page in the phone app.
  'chat.xpaWorking': { en: "Filling in XtraPower's steps…", hi: 'XtraPower के स्टेप भरे जा रहे हैं…' },
  'chat.xpaOtp': {
    en: 'Type the 6-digit code XtraPower sent by SMS.',
    hi: 'XtraPower ने SMS से जो 6 अंकों का कोड भेजा है, वह भरिए।',
  },
  'chat.xpaOtpPlaceholder': { en: '6-digit code', hi: '6 अंकों का कोड' },
  'chat.xpaOtpButton': { en: 'Fill code', hi: 'कोड भरें' },
  'chat.xpaPan': {
    en: 'XtraPower is asking for your PAN or TAN. Type it on the page below and tap Generate OTP.',
    hi: 'XtraPower आपका PAN या TAN माँग रहा है। नीचे पेज पर भरकर Generate OTP दबाइए।',
  },
  'chat.xpaCaptcha': {
    en: "Last step is yours: tick I'm not a robot below, then tap Continue.",
    hi: "आख़िरी स्टेप आपका है: नीचे I'm not a robot पर टिक करके Continue दबाइए।",
  },
  'chat.xpaTapVerify': {
    en: 'Code filled in. Now tap Verify & Change Password below.',
    hi: 'कोड भर दिया। अब नीचे Verify & Change Password दबाइए।',
  },
  'chat.xpaError': {
    en: 'XtraPower said no. Check the page below and carry on there:',
    hi: 'XtraPower ने मना किया। नीचे पेज देखिए और वहीं आगे बढ़िए:',
  },
  'chat.xpaStuck': {
    en: 'Please carry on yourself on the page below.',
    hi: 'नीचे पेज पर खुद आगे बढ़िए।',
  },
  'chat.xpaDone': {
    en: 'Password changed. Saving it in Dealer Kavach…',
    hi: 'पासवर्ड बदल गया। Dealer Kavach में सेव हो रहा है…',
  },
  'chat.xpaClose': { en: 'Close', hi: 'बंद करें' },
  'chat.portalResetOff': {
    en: "Password reset isn't available right now. Try again later.",
    hi: 'पासवर्ड रीसेट अभी उपलब्ध नहीं है। बाद में कोशिश करें।',
  },
  'chat.portalResetBusy': {
    en: 'A new SDMS password is being set right now. Wait a moment.',
    hi: 'अभी नया SDMS पासवर्ड बन रहा है। थोड़ा रुकिए।',
  },

  // SDMS "Forgot password?" under the login box. IndianOil expires the SDMS
  // password every few months; MDG has the OTP sent to the mobile registered with
  // SDMS and the owner types it with a new password. "OTP" is the word dealers use.
  'chat.sdmsForgot': { en: 'Forgot password?', hi: 'पासवर्ड भूल गए?' },
  // "Which password?" — the list MDG posts when an owner asks to reset or change "my
  // password" without saying which.
  'chat.pickerBack': { en: 'All passwords', hi: 'सभी पासवर्ड' },
  'chat.pickerApp': { en: 'Dealer Kavach app', hi: 'डीलर कवच ऐप' },
  'chat.pickerAppHow': {
    en: "The app's own password is changed in Settings › Account. Forgot it? Sign out, then tap \"Forgot your password?\" on the sign-in screen.",
    hi: 'ऐप का अपना पासवर्ड सेटिंग › खाता में बदलता है। भूल गए हों तो लॉग आउट करके साइन-इन पेज पर "पासवर्ड भूल गए?" दबाइए।',
  },
  'chat.pickerAppOpen': { en: 'Open Settings', hi: 'सेटिंग खोलें' },
  'chat.sdmsResetIntro': {
    en: 'MDG will ask IndianOil to send an OTP to the mobile registered with SDMS. Keep that phone with you.',
    hi: 'MDG, IndianOil से SDMS में दर्ज मोबाइल पर OTP भिजवाएगा। वो फ़ोन अपने पास रखिए।',
  },
  'chat.sdmsResetSend': { en: 'Send OTP', hi: 'OTP भिजवाएं' },
  'chat.sdmsResetOpening': {
    en: 'Asking IndianOil to send the OTP…',
    hi: 'IndianOil से OTP भिजवा रहे हैं…',
  },
  'chat.sdmsResetStartedBy': { en: '{name} started this', hi: '{name} ने शुरू किया' },
  'chat.sdmsResetSent': { en: 'OTP sent to the mobile registered with SDMS', hi: 'SDMS में दर्ज मोबाइल पर OTP भेजा गया' },
  'chat.sdmsResetTimeLeft': { en: 'Time left {time}', hi: '{time} बाकी' },
  'chat.sdmsResetOtp': { en: 'OTP', hi: 'OTP' },
  'chat.sdmsResetNew': { en: 'New password', hi: 'नया पासवर्ड' },
  'chat.sdmsResetRepeat': { en: 'New password again', hi: 'नया पासवर्ड दोबारा' },
  'chat.sdmsResetRule': {
    en: '8 to 15 letters and numbers, with at least one capital letter, one small letter and one number',
    hi: '8 से 15 अक्षर और अंक — कम से कम एक बड़ा अक्षर (A-Z), एक छोटा अक्षर (a-z) और एक अंक',
  },
  'chat.sdmsResetRuleBad': {
    en: "The new password doesn't follow the rule below",
    hi: 'नया पासवर्ड नीचे लिखे नियम जैसा नहीं है',
  },
  'chat.sdmsResetMismatch': { en: "The two passwords don't match", hi: 'दोनों पासवर्ड एक जैसे नहीं हैं' },
  'chat.sdmsResetOtpBad': { en: 'Type the OTP from the SMS', hi: 'SMS में आया OTP भरिए' },
  'chat.sdmsResetSubmit': { en: 'Set new password', hi: 'नया पासवर्ड बनाएं' },
  'chat.sdmsResetChecking': {
    en: 'Setting the new password on IndianOil…',
    hi: 'IndianOil पर नया पासवर्ड बना रहे हैं…',
  },
  'chat.sdmsResetCheckingBy': {
    en: '{name} typed the OTP. Setting the new password on IndianOil…',
    hi: '{name} ने OTP भर दिया। IndianOil पर नया पासवर्ड बना रहे हैं…',
  },
  'chat.sdmsResetWrongOtp': {
    en: "IndianOil says that OTP isn't right. Check the SMS and type it again.",
    hi: 'IndianOil के हिसाब से OTP सही नहीं है। SMS देखकर फिर से भरिए।',
  },
  'chat.sdmsResetUsed': {
    en: "IndianOil doesn't take a password used before. Choose a new one.",
    hi: 'IndianOil पहले इस्तेमाल हुआ पासवर्ड नहीं लेता। नया पासवर्ड चुनिए।',
  },
  'chat.sdmsResetRuleRefused': {
    en: "IndianOil didn't accept that password. Follow the rule and try again.",
    hi: 'IndianOil ने ये पासवर्ड नहीं लिया। नियम के हिसाब से फिर से भरिए।',
  },
  'chat.sdmsResetDone': {
    en: 'New password set on IndianOil and saved ✓ Your services will run again shortly.',
    hi: 'नया पासवर्ड IndianOil पर बन गया और सेव हो गया ✓ सेवाएं थोड़ी देर में फिर चलेंगी।',
  },
  'chat.sdmsResetFailed': { en: "The reset didn't go through.", hi: 'रीसेट नहीं हो पाया।' },
  'chat.sdmsResetTaken': {
    en: 'Another owner has already typed the OTP. Wait a moment.',
    hi: 'दूसरे मालिक ने OTP भर दिया है। थोड़ा रुकिए।',
  },
  'chat.sdmsResetOver': { en: 'This reset has ended. Start again.', hi: 'ये रीसेट खत्म हो गया। फिर से शुरू कीजिए।' },
  'chat.sdmsResetNoSap': {
    en: 'Your SDMS ID is not saved with MDG yet. Fill in the ID and password instead.',
    hi: 'आपकी SDMS ID अभी MDG में सेव नहीं है। ID और पासवर्ड भरिए।',
  },
  'chat.sdmsResetSendFailed': { en: "Couldn't start — try again", hi: 'शुरू नहीं हो पाया, फिर से कोशिश करें' },
  'chat.sdmsResetOtherGoing': {
    en: 'A password reset for another of your logins is going right now. Finish it first, or try again in a few minutes.',
    hi: 'आपके दूसरे लॉगिन का पासवर्ड रीसेट अभी चल रहा है। पहले उसे पूरा कीजिए, या कुछ मिनट बाद फिर कोशिश कीजिए।',
  },

  // The Old SDMS login (IndianOil's "Business Login", access.ex.indianoil.in): asked only
  // when MDG's team posts the box. Its "Forgot password?" is the SDMS one's steps — an OTP
  // to the registered mobile, typed with a new password — on its own portal.
  'chat.sdmsOldUserIdHint': {
    en: 'Usually the same as your SDMS ID',
    hi: 'आमतौर पर आपकी SDMS ID जैसी ही होती है',
  },
  'chat.sdmsOldNeedsId': {
    en: 'Type your Old SDMS user ID above, then tap Forgot password? again.',
    hi: 'ऊपर पुराने SDMS की यूज़र ID भरिए, फिर से पासवर्ड भूल गए? दबाइए।',
  },
  'chat.sdmsOldBadId': {
    en: "That user ID doesn't look right. Check it (letters, numbers or _) and try again.",
    hi: 'ये यूज़र ID सही नहीं लग रही। जाँचिए (अक्षर, अंक या _) और फिर कोशिश कीजिए।',
  },
  'chat.sdmsOldChangeId': { en: 'Type a different user ID', hi: 'दूसरी यूज़र ID भरें' },
  'chat.sdmsOldResetTooMany': {
    en: 'The password has been reset too many times in the last hour. Try again in an hour.',
    hi: 'पिछले एक घंटे में बहुत बार रीसेट हो चुका। एक घंटे बाद फिर कोशिश कीजिए।',
  },
  'chat.sdmsOldResetIntro': {
    en: 'MDG will ask IndianOil to send an OTP to the mobile registered with your Old SDMS login. Keep that phone with you.',
    hi: 'MDG, IndianOil से आपके पुराने SDMS लॉगिन में दर्ज मोबाइल पर OTP भिजवाएगा। वो फ़ोन अपने पास रखिए।',
  },
  'chat.sdmsOldResetSent': {
    en: 'OTP sent to the mobile registered with your Old SDMS login',
    hi: 'पुराने SDMS लॉगिन में दर्ज मोबाइल पर OTP भेजा गया',
  },
  'chat.sdmsOldResetRule': {
    en: '8 to 15 characters, with at least one capital letter, one small letter, one number and one symbol such as @',
    hi: '8 से 15 अक्षर — कम से कम एक बड़ा अक्षर (A-Z), एक छोटा अक्षर (a-z), एक अंक और @ जैसा एक चिह्न',
  },
  'chat.sdmsOldResetDone': {
    en: 'New password set on IndianOil and saved ✓',
    hi: 'नया पासवर्ड IndianOil पर बन गया और सेव हो गया ✓',
  },

  // The IRAS login's "Forgot password?": IRAS's own reset box, done for the owner — an OTP to the
  // registered mobile, typed with a new password (a symbol too), the same box as SDMS's.
  'chat.irasUserIdHint': {
    en: 'The ID you use to log in to IRAS',
    hi: 'वही ID जिससे आप IRAS में लॉगिन करते हैं',
  },
  'chat.irasNeedsId': {
    en: 'Type your IRAS user ID above, then tap Forgot password? again.',
    hi: 'ऊपर IRAS की यूज़र ID भरिए, फिर से पासवर्ड भूल गए? दबाइए।',
  },
  'chat.irasBadId': {
    en: "That user ID doesn't look right. Check it and try again.",
    hi: 'ये यूज़र ID सही नहीं लग रही। जाँचिए और फिर कोशिश कीजिए।',
  },
  'chat.irasResetIntro': {
    en: 'MDG will ask IndianOil to send an OTP to the mobile registered with your IRAS login. Keep that phone with you.',
    hi: 'MDG, IndianOil से आपके IRAS लॉगिन में दर्ज मोबाइल पर OTP भिजवाएगा। वो फ़ोन अपने पास रखिए।',
  },
  'chat.irasResetSent': {
    en: 'OTP sent to the mobile registered with your IRAS login',
    hi: 'IRAS लॉगिन में दर्ज मोबाइल पर OTP भेजा गया',
  },
  'chat.irasResetRule': {
    en: '8 to 15 characters, with at least one capital letter, one small letter, one number and one symbol such as @',
    hi: '8 से 15 अक्षर — कम से कम एक बड़ा अक्षर (A-Z), एक छोटा अक्षर (a-z), एक अंक और @ जैसा एक चिह्न',
  },
  'chat.irasResetDone': {
    en: 'New IRAS password set on IndianOil and saved ✓ Your reports will start coming in again shortly.',
    hi: 'नया IRAS पासवर्ड IndianOil पर बन गया और सेव हो गया ✓ रिपोर्टें थोड़ी देर में फिर आने लगेंगी।',
  },

  // The eMaaptaul login box (ADR 0029): the Bihar weights-and-measures site where
  // the calibration certificate and the fee receipt are downloaded. "eMaaptaul"
  // is the site's name and stays in Latin letters in both languages, like the
  // portal names above. The box has its own form, and a "Forgot password?" that
  // resets the password with an OTP sent to the mobile registered on the site.
  // The words a dealer already uses: "OTP", "मोबाइल", "सर्टिफ़िकेट". What is typed
  // goes to the outlet's record, never into the chat — the line under the form
  // is the other login box's (`chat.portalKeptSafe`).
  'chat.wemmisTitle': { en: 'eMaaptaul login', hi: 'eMaaptaul लॉगिन' },
  'chat.wemmisWhy': {
    en: 'To download your calibration certificate and fee receipt',
    hi: 'आपका कैलिब्रेशन सर्टिफ़िकेट और फ़ीस की रसीद डाउनलोड करने के लिए',
  },
  'chat.wemmisSavedAs': { en: 'Saved ✓ {username}', hi: 'मिल गया ✓ {username}' },
  'chat.wemmisRefusedNote': {
    en: 'The site did not accept the saved password. Enter it again, or reset it.',
    hi: 'साइट ने सेव किया हुआ पासवर्ड नहीं माना। फिर से भरिए, या रीसेट कीजिए।',
  },
  'chat.wemmisForgot': { en: 'Forgot password?', hi: 'पासवर्ड भूल गए?' },
  'chat.wemmisMobile': { en: 'Mobile number', hi: 'मोबाइल नंबर' },
  'chat.wemmisMobileHelp': {
    en: 'The mobile number registered on eMaaptaul',
    hi: 'eMaaptaul पर दर्ज मोबाइल नंबर',
  },
  'chat.wemmisSendOtp': { en: 'Send OTP', hi: 'OTP भेजें' },
  'chat.wemmisOpening': {
    en: 'Opening the eMaaptaul site… this can take up to a minute',
    hi: 'eMaaptaul साइट खुल रही है… एक मिनट तक लग सकता है',
  },
  'chat.wemmisOtpSentTo': { en: 'OTP sent to {mobile}', hi: '{mobile} पर OTP भेजा गया' },
  'chat.wemmisOtpSent': { en: 'OTP sent to your mobile', hi: 'आपके मोबाइल पर OTP भेजा गया' },
  'chat.wemmisOtpGroup': { en: 'OTP', hi: 'OTP' },
  'chat.wemmisOtpDigit': { en: 'OTP digit {n} of {total}', hi: 'OTP का अंक {n} / {total}' },
  'chat.wemmisTimeLeft': { en: 'Time left {time}', hi: '{time} बाकी' },
  'chat.wemmisCheck': { en: 'Check', hi: 'जाँचें' },
  'chat.wemmisChecking': { en: 'Checking your OTP…', hi: 'OTP जाँच रहे हैं…' },
  'chat.wemmisResetting': { en: 'Setting your new password…', hi: 'नया पासवर्ड बना रहे हैं…' },
  'chat.wemmisWrongOtp': {
    en: 'That OTP did not match. Type it again.',
    hi: 'यह OTP मेल नहीं खाया। फिर से डालिए।',
  },
  'chat.wemmisCaptchaLabel': { en: 'Letters in the picture', hi: 'तस्वीर में लिखे अक्षर' },
  'chat.wemmisCaptchaAlt': { en: 'Letters to type', hi: 'डालने वाले अक्षर' },
  'chat.wemmisChooseUser': {
    en: "Several logins use this mobile. Which one is the pump's?",
    hi: 'इस मोबाइल पर कई लॉगिन हैं। पंप का कौन-सा है?',
  },
  'chat.wemmisDone': {
    en: "Password reset. MDG's team will now download your certificate.",
    hi: 'पासवर्ड रीसेट हो गया। MDG की टीम अब आपका सर्टिफ़िकेट डाउनलोड करेगी।',
  },
  // Only when the server sent no words of its own for a failed reset.
  'chat.wemmisFailed': { en: 'The reset did not go through.', hi: 'रीसेट नहीं हो पाया।' },
  'chat.wemmisExpired': {
    en: 'Time ran out. Send a new OTP.',
    hi: 'समय निकल गया। नया OTP भेजिए।',
  },
  // A 409 from the server: a reset is already running for this pump, or the step
  // the owner answered is already over.
  'chat.wemmisBusy': {
    en: 'A reset is already running. Wait a minute, then try again.',
    hi: 'रीसेट पहले से चल रहा है। एक मिनट रुककर फिर कोशिश करें।',
  },
  'chat.wemmisMoved': {
    en: 'That step is already over. Wait a moment.',
    hi: 'यह कदम पूरा हो चुका है। थोड़ा रुकिए।',
  },
  'chat.wemmisSendFailed': {
    en: "Couldn't send — try again",
    hi: 'भेजा नहीं जा सका, फिर से कोशिश करें',
  },

  // DU OTP Acknowledgement (ADR 0033): a dispensing unit (DU) was opened with an
  // OTP — re-calibrated, a pulser repaired, a part replaced — and IndianOil's
  // portal wants each such event acknowledged, or it stops the pump's supply. MDG
  // posts a box in the chat; the owner gives the answers one step at a time; MDG
  // files it. Hindi first, in the words a dealer already uses: "DU", "OTP",
  // "नोज़ल", "सर्टिफ़िकेट", "सर्विस रिपोर्ट", "रिमार्क". "IndianOil", "eMaaptaul" and
  // "Acknowledgement" stay in Latin letters, as on the portal and in MDG's messages.
  'chat.duOtpTitle': { en: 'DU OTP Acknowledgement', hi: 'DU OTP Acknowledgement' },
  'chat.duOtpNone': {
    en: 'No DU OTP acknowledgement is pending',
    hi: 'कोई DU OTP acknowledgement बाकी नहीं है',
  },
  'chat.duOtpBlocked': {
    en: 'IndianOil has stopped your fuel supply until this is done.',
    hi: 'जब तक यह नहीं होता, IndianOil ने आपकी सप्लाई रोक रखी है।',
  },
  'chat.duOtpDu': { en: 'DU {name}', hi: 'DU {name}' },
  'chat.duOtpSerial': { en: 'serial {serial}', hi: 'सीरियल {serial}' },
  'chat.duOtpNozzle': { en: 'Nozzle {n}', hi: 'नोज़ल {n}' },
  'chat.duOtpNozzles': { en: 'Nozzles {n}', hi: 'नोज़ल {n}' },
  'chat.duOtpOtpDate': { en: 'OTP date {date}', hi: 'OTP की तारीख {date}' },
  'chat.duOtpNeedTitle': { en: 'What MDG will need from you', hi: 'MDG को आपसे ये चाहिए' },
  'chat.duOtpNeedReasons': { en: 'Why the DU was opened', hi: 'DU क्यों खोला गया' },
  'chat.duOtpNeedCertificate': {
    en: 'Calibration certificate (PDF or photo)',
    hi: 'कैलिब्रेशन सर्टिफ़िकेट (PDF या फ़ोटो)',
  },
  'chat.duOtpNeedReport': {
    en: 'DU service report (PDF or photo)',
    hi: 'DU सर्विस रिपोर्ट (PDF या फ़ोटो)',
  },
  'chat.duOtpNeedOther': {
    en: 'Any other paper (only if you have one)',
    hi: 'कोई और कागज़ (हो तो)',
  },
  'chat.duOtpNeedRemark': { en: 'A short remark', hi: 'एक छोटा रिमार्क' },
  'chat.duOtpNeedDate': {
    en: 'Calibration date: the OTP date, filled in by us',
    hi: 'कैलिब्रेशन की तारीख: OTP की तारीख, हम भर देंगे',
  },
  'chat.duOtpStart': { en: 'Do it for me', hi: 'मेरे लिए कर दो' },
  'chat.duOtpStep': { en: 'Step {n} of {total}', hi: 'कदम {n} / {total}' },
  'chat.duOtpStepReasons': { en: 'Why was the DU opened?', hi: 'DU क्यों खोला गया?' },
  'chat.duOtpStepCertificate': { en: 'Calibration certificate', hi: 'कैलिब्रेशन सर्टिफ़िकेट' },
  'chat.duOtpStepReport': { en: 'DU service report', hi: 'DU सर्विस रिपोर्ट' },
  'chat.duOtpStepOther': { en: 'Any other paper?', hi: 'कोई और कागज़?' },
  'chat.duOtpStepRemarks': { en: 'A short remark', hi: 'एक छोटा रिमार्क' },
  'chat.duOtpStepReview': { en: 'Check and submit', hi: 'देखिए और जमा कीजिए' },
  // The four reasons the portal offers, in the owner's words.
  'chat.duOtpReasonCalibration': { en: 'e-Calibration', hi: 'ई-कैलिब्रेशन' },
  'chat.duOtpReasonPulsar': { en: 'Pulsar repair', hi: 'पल्सर रिपेयर' },
  'chat.duOtpReasonReplacement': { en: 'A part was replaced', hi: 'कोई पार्ट बदला गया' },
  'chat.duOtpReasonOthers': { en: 'Something else', hi: 'कुछ और' },
  'chat.duOtpReasonsHint': {
    en: 'Tick everything that applies',
    hi: 'जो-जो हुआ हो, सब पर टिक कीजिए',
  },
  'chat.duOtpNext': { en: 'Next', hi: 'आगे' },
  'chat.duOtpUpload': { en: 'Upload PDF or photo', hi: 'PDF या फ़ोटो अपलोड करें' },
  'chat.duOtpUploadHint': {
    en: 'PDF or photo, up to 10 MB. Photos are made into a PDF for you.',
    hi: 'PDF या फ़ोटो, 10 MB तक। फ़ोटो का PDF हम बना देंगे।',
  },
  'chat.duOtpUploading': { en: 'Uploading…', hi: 'अपलोड हो रहा है…' },
  'chat.duOtpAdded': { en: 'Added', hi: 'डाल दिया' },
  'chat.duOtpFetch': { en: 'Fetch it from eMaaptaul for me', hi: 'eMaaptaul से मँगवा दो' },
  'chat.duOtpOnFile': { en: 'Use the one MDG has', hi: 'MDG के पास जो है, वही लगा दो' },
  'chat.duOtpVc': { en: 'VC {vc}', hi: 'VC {vc}' },
  'chat.duOtpDated': { en: 'dated {date}', hi: 'तारीख {date}' },
  'chat.duOtpFetching': {
    en: 'Fetching it from eMaaptaul… this can take a few minutes',
    hi: 'eMaaptaul से मँगवा रहे हैं… कुछ मिनट लग सकते हैं',
  },
  // Only when the server sent no words of its own for the fetch.
  'chat.duOtpFetchLogin': {
    en: 'We need your eMaaptaul login first.',
    hi: 'पहले आपका eMaaptaul लॉगिन चाहिए।',
  },
  'chat.duOtpFetchFailed': {
    en: "We couldn't get it from eMaaptaul.",
    hi: 'eMaaptaul से नहीं मिल पाया।',
  },
  'chat.duOtpFetchUploadInstead': {
    en: 'You can upload it yourself instead.',
    hi: 'आप खुद अपलोड भी कर सकते हैं।',
  },
  'chat.duOtpSkipOther': { en: 'No other document', hi: 'कोई और कागज़ नहीं' },
  // The review step's row names.
  'chat.duOtpLblReasons': { en: 'Why it was opened', hi: 'क्यों खोला गया' },
  'chat.duOtpLblOther': { en: 'Other paper', hi: 'दूसरा कागज़' },
  'chat.duOtpLblRemarks': { en: 'Remark', hi: 'रिमार्क' },
  'chat.duOtpLblDate': { en: 'Calibration date', hi: 'कैलिब्रेशन की तारीख' },
  'chat.duOtpDateNote': {
    en: 'the OTP date, filled in by us',
    hi: 'OTP की तारीख, हम भर देंगे',
  },
  'chat.duOtpSrcEmaaptaul': { en: 'from eMaaptaul', hi: 'eMaaptaul से' },
  'chat.duOtpSrcOnFile': { en: "MDG's copy", hi: 'MDG के पास की कॉपी' },
  'chat.duOtpSrcAdmin': { en: 'added by MDG', hi: 'MDG ने डाला' },
  'chat.duOtpChangeField': { en: 'Change {field}', hi: '{field} बदलें' },
  'chat.duOtpSubmit': { en: 'Submit to IndianOil', hi: 'IndianOil पर जमा करें' },
  'chat.duOtpSubmitting': {
    en: 'Submitting to IndianOil…',
    hi: 'IndianOil पर जमा हो रहा है…',
  },
  // Only when the server sent no words of its own for a failed submit.
  'chat.duOtpFailedFallback': { en: 'IndianOil did not take it.', hi: 'IndianOil ने इसे नहीं लिया।' },
  'chat.duOtpTeamTold': {
    en: 'The MDG team has been told.',
    hi: 'MDG टीम को बता दिया गया है।',
  },
  'chat.duOtpDone': {
    en: 'Done. Filed with IndianOil on {date}.',
    hi: 'हो गया। {date} को IndianOil पर जमा हुआ।',
  },
  'chat.duOtpGone': {
    en: 'Closed on IndianOil on {date}.',
    hi: '{date} को IndianOil पर बंद हो गया।',
  },
  'chat.duOtpFileFailed': {
    en: 'The upload did not go through. Check your network and try again.',
    hi: 'अपलोड नहीं हो पाया। नेटवर्क देखकर फिर कोशिश कीजिए।',
  },
  'chat.duOtpBadType': {
    en: 'Choose a PDF or a photo (JPEG, PNG or WebP).',
    hi: 'PDF या फ़ोटो (JPEG, PNG, WebP) चुनिए।',
  },
  'chat.duOtpTooBig': {
    en: 'That file is over 10 MB. Choose a smaller one.',
    hi: 'यह फ़ाइल 10 MB से बड़ी है। छोटी फ़ाइल चुनिए।',
  },

  // The Mock Drill box (ADR 0034). The owner tells us which emergency was
  // practised, sends two photos and says which day it was; the long form on
  // IndianOil's website is filled in by MDG. "इंडियन ऑयल की वेबसाइट" is how the owner
  // says the portal. Tapping "today"/"yesterday" is the owner's word that the drill
  // really happened, and the line above those buttons says so.
  'chat.mockDrillTitle': { en: 'Mock drill report', hi: 'मॉक ड्रिल रिपोर्ट' },
  'chat.mockDrillOff': {
    en: 'Mock drill reports are not switched on for your pump.',
    hi: 'आपके पंप पर मॉक ड्रिल रिपोर्ट अभी चालू नहीं है।',
  },
  'chat.mockDrillStartLine': {
    en: 'Did you do a mock drill? We fill in the long form on the IndianOil website. You only tell us which drill it was and send two photos.',
    hi: 'क्या आपने मॉक ड्रिल की? इंडियन ऑयल की वेबसाइट का लंबा फ़ॉर्म हम भर देंगे। आप बस बताइए कौन-सी ड्रिल थी और दो फ़ोटो भेजिए।',
  },
  'chat.mockDrillStart': { en: 'Start', hi: 'शुरू करें' },
  'chat.mockDrillChooseTitle': { en: 'Which drill was it this time?', hi: 'इस बार कौन-सी ड्रिल थी?' },
  'chat.mockDrillSame': { en: 'Same as last time', hi: 'पिछली बार जैसा' },
  'chat.mockDrillNew': { en: 'A new kind of drill', hi: 'नई तरह की ड्रिल' },
  'chat.mockDrillStepScenario': {
    en: 'Which emergency did you practise?',
    hi: 'आपने किस तरह की इमरजेंसी की ड्रिल की?',
  },
  'chat.mockDrillStepPhotos': { en: 'Two photos of the drill', hi: 'ड्रिल की दो फ़ोटो' },
  'chat.mockDrillStepWhen': { en: 'Which day was the drill?', hi: 'ड्रिल किस दिन की थी?' },
  'chat.mockDrillStepReview': { en: 'Check and send', hi: 'देखिए और भेजिए' },
  'chat.mockDrillPick': { en: 'Choose', hi: 'चुनिए' },
  'chat.mockDrillListLabel': { en: 'Kinds of emergency', hi: 'इमरजेंसी के प्रकार' },
  'chat.mockDrillMore': { en: 'More options', hi: 'और विकल्प' },
  'chat.mockDrillFewer': { en: 'Fewer options', hi: 'कम विकल्प' },
  'chat.mockDrillPhotosHint': {
    en: 'Photos taken during the drill. Each one up to 5 MB.',
    hi: 'ड्रिल के समय की फ़ोटो चुनिए। हर फ़ोटो 5 MB तक।',
  },
  'chat.mockDrillPhotoN': { en: 'Photo {n}', hi: 'फ़ोटो {n}' },
  'chat.mockDrillPhotoTake': { en: 'Take or choose a photo', hi: 'फ़ोटो लीजिए या चुनिए' },
  'chat.mockDrillPhotoReplace': { en: 'Replace', hi: 'बदलें' },
  'chat.mockDrillPhotoFirst': { en: 'Add photo 1 first.', hi: 'पहले फ़ोटो 1 डालिए।' },
  'chat.mockDrillPhotoAdded': { en: 'Added', hi: 'डाल दी' },
  'chat.mockDrillUploading': { en: 'Uploading…', hi: 'अपलोड हो रहा है…' },
  'chat.mockDrillBadType': {
    en: 'That is not a photo. Choose a JPEG, PNG or WebP photo.',
    hi: 'यह फ़ोटो नहीं है। JPEG, PNG या WebP फ़ोटो चुनिए।',
  },
  'chat.mockDrillTooBig': {
    en: 'That photo is over 5 MB. Choose a smaller one.',
    hi: 'यह फ़ोटो 5 MB से बड़ी है। छोटी फ़ोटो चुनिए।',
  },
  'chat.mockDrillWhenHint': {
    en: 'Send this only if the drill really happened. Pressing a button means the drill was really done.',
    hi: 'ड्रिल सचमुच की गई हो, तभी भेजें। बटन दबाने का मतलब है कि ड्रिल सच में हुई थी।',
  },
  'chat.mockDrillToday': { en: 'Drill done today', hi: 'आज की ड्रिल' },
  'chat.mockDrillYesterday': { en: 'Drill done yesterday', hi: 'कल की ड्रिल' },
  'chat.mockDrillLblScenario': { en: 'Emergency', hi: 'इमरजेंसी' },
  'chat.mockDrillLblPhotos': { en: 'Photos', hi: 'फ़ोटो' },
  'chat.mockDrillLblDay': { en: 'Day of the drill', hi: 'ड्रिल का दिन' },
  'chat.mockDrillSend': { en: 'Send', hi: 'भेजें' },
  'chat.mockDrillSendChecked': {
    en: 'The MDG team will look at the photos first. Then the report goes on the IndianOil website.',
    hi: 'पहले MDG टीम फ़ोटो देखेगी। फिर रिपोर्ट इंडियन ऑयल की वेबसाइट पर डाली जाएगी।',
  },
  'chat.mockDrillSendDirect': {
    en: 'The report will go on the IndianOil website.',
    hi: 'रिपोर्ट इंडियन ऑयल की वेबसाइट पर डाल दी जाएगी।',
  },
  'chat.mockDrillSentBack': {
    en: 'The MDG team sent this back: {reason}',
    hi: 'MDG टीम ने इसे वापस भेजा है: {reason}',
  },
  'chat.mockDrillReturned': {
    en: 'IndianOil sent your last report back: {remark}',
    hi: 'इंडियन ऑयल ने आपकी पिछली रिपोर्ट वापस भेजी है: {remark}',
  },
  'chat.mockDrillWaitingCheck': {
    en: 'The MDG team is looking at your photos. Then the report goes on the IndianOil website.',
    hi: 'MDG टीम आपकी फ़ोटो देख रही है। फिर रिपोर्ट इंडियन ऑयल की वेबसाइट पर डाली जाएगी।',
  },
  'chat.mockDrillWaitingFiling': {
    en: 'Putting your report on the IndianOil website…',
    hi: 'आपकी रिपोर्ट इंडियन ऑयल की वेबसाइट पर डाली जा रही है…',
  },
  'chat.mockDrillDone': {
    en: 'Done. Your report went on the IndianOil website on {date}. Their officer will approve it next.',
    hi: 'हो गया। आपकी रिपोर्ट {date} को इंडियन ऑयल की वेबसाइट पर डाल दी गई। अब उनके अफ़सर इसे मंज़ूर करेंगे।',
  },
  'chat.mockDrillDoneNoDate': {
    en: 'Done. Your report went on the IndianOil website. Their officer will approve it next.',
    hi: 'हो गया। आपकी रिपोर्ट इंडियन ऑयल की वेबसाइट पर डाल दी गई। अब उनके अफ़सर इसे मंज़ूर करेंगे।',
  },
  'chat.mockDrillBlocked': {
    en: 'Your last mock drill report is still waiting for approval on the IndianOil website. A new one can go only after that.',
    hi: 'आपकी पिछली मॉक ड्रिल की रिपोर्ट इंडियन ऑयल की वेबसाइट पर अभी मंज़ूरी का इंतज़ार कर रही है। मंज़ूरी के बाद ही नई रिपोर्ट जा सकती है।',
  },
  // Only when the server sent no words of its own for a failed filing.
  'chat.mockDrillFailedFallback': {
    en: 'The report did not go through.',
    hi: 'रिपोर्ट नहीं जा पाई।',
  },

  // The Declarations box (ADR 0037). IndianOil wants two photos of the outlet's
  // washroom every week; MDG files the rest. The owner only sends the photos and
  // says they are today's and of their own washroom, and the tick is that word.
  // English says "IndianOil's portal"; Hindi says "इंडियन ऑयल की वेबसाइट", the way
  // the owner says it everywhere else in the app. The Hindi here has not been read
  // by a Hindi reader yet: it is kept to the plainest words.
  'chat.declTitle': { en: 'Washroom cleanliness', hi: 'वॉशरूम की सफ़ाई' },
  'chat.declOff': {
    en: 'Washroom photos are not switched on for your pump.',
    hi: 'आपके पंप पर वॉशरूम की फ़ोटो भेजना अभी चालू नहीं है।',
  },
  'chat.declIdleBoth': {
    en: 'Nothing needed now. Washroom photos last sent {last}; next due {next}.',
    hi: 'अभी कुछ करना नहीं है। वॉशरूम की फ़ोटो पिछली बार {last} को भेजी थी; अगली {next} को चाहिए।',
  },
  'chat.declIdleLast': {
    en: 'Nothing needed now. Washroom photos last sent {last}.',
    hi: 'अभी कुछ करना नहीं है। वॉशरूम की फ़ोटो पिछली बार {last} को भेजी थी।',
  },
  'chat.declIdleNext': {
    en: 'Nothing needed now. Washroom photos are next due {next}.',
    hi: 'अभी कुछ करना नहीं है। वॉशरूम की अगली फ़ोटो {next} को चाहिए।',
  },
  'chat.declIdleNone': { en: 'Nothing needed now.', hi: 'अभी कुछ करना नहीं है।' },
  'chat.declCollectLine': {
    en: 'IndianOil needs 2 photos of your washroom this week:',
    hi: 'इंडियन ऑयल को इस हफ़्ते आपके वॉशरूम की 2 फ़ोटो चाहिए:',
  },
  'chat.declSlotOutside': { en: '1. From outside', hi: '1. वॉशरूम के बाहर से' },
  'chat.declSlotInside': { en: '2. From inside', hi: '2. वॉशरूम के अंदर से' },
  'chat.declPhotoTake': { en: 'Take or choose a photo', hi: 'फ़ोटो लीजिए या चुनिए' },
  'chat.declPhotoRetake': { en: 'Retake', hi: 'दोबारा लीजिए' },
  'chat.declPhotoAdded': { en: 'Added', hi: 'डाल दी' },
  'chat.declUploading': { en: 'Uploading…', hi: 'अपलोड हो रहा है…' },
  'chat.declFresh': {
    en: 'These photos were taken today of my own washroom',
    hi: 'ये फ़ोटो आज मेरे अपने वॉशरूम की खींची गई हैं',
  },
  'chat.declSend': { en: 'Send', hi: 'भेजें' },
  'chat.declSendNeeds': {
    en: 'To send, add both photos and tick the box above.',
    hi: 'भेजने के लिए दोनों फ़ोटो डालिए और ऊपर का डिब्बा टिक कीजिए।',
  },
  'chat.declWaiting': {
    en: "Photos received. MDG is filing it on IndianOil's portal.",
    hi: 'फ़ोटो मिल गईं। MDG इसे इंडियन ऑयल की वेबसाइट पर भर रहा है।',
  },
  'chat.declDone': {
    en: "Filed on IndianOil's portal on {date}.",
    hi: '{date} को इंडियन ऑयल की वेबसाइट पर भर दिया गया।',
  },
  'chat.declDoneNoDate': {
    en: "Filed on IndianOil's portal.",
    hi: 'इंडियन ऑयल की वेबसाइट पर भर दिया गया।',
  },
  'chat.declFailed': {
    en: 'MDG could not file it. Our team is looking into it.',
    hi: 'MDG इसे भर नहीं पाया। हमारी टीम इसे देख रही है।',
  },
  // A photo turned away on the phone, before anything was sent.
  'chat.declTooBig': {
    en: 'This photo is too big. Take it again from a little further away.',
    hi: 'यह फ़ोटो बहुत बड़ी है। थोड़ा दूर से दोबारा खींचिए।',
  },
  'chat.declBadType': {
    en: 'That is not a photo. Take a new one, or choose one from your gallery.',
    hi: 'यह फ़ोटो नहीं है। नई फ़ोटो खींचिए या गैलरी से चुनिए।',
  },
  'chat.declHeic': {
    en: 'This kind of photo cannot be opened here. Take a new photo with the camera.',
    hi: 'इस तरह की फ़ोटो यहाँ खुल नहीं सकती। कैमरे से नई फ़ोटो खींचिए।',
  },
  'chat.declUnreadable': {
    en: 'This photo could not be read. Take it again, or choose another one.',
    hi: 'यह फ़ोटो पढ़ी नहीं जा सकी। दोबारा खींचिए या दूसरी चुनिए।',
  },
  // A photo held from an earlier day: it must be taken again today before it can be sent.
  'chat.declPhotoOld': {
    en: 'Added on {date}. Please take it again today.',
    hi: '{date} को डाली थी। आज दोबारा खींचिए।',
  },
  // "Use the same photos as last time": the washroom looks the same week to week, so the
  // owner can put last filing's two photos back instead of taking them again. The tick then
  // says the washroom still looks like those photos, not that they were taken today.
  'chat.declLastTitle': { en: "Last time's photos", hi: 'पिछली बार की फ़ोटो' },
  'chat.declLastWhen': { en: 'Sent on {date}', hi: '{date} को भेजी थीं' },
  'chat.declLastOutside': { en: 'Outside', hi: 'बाहर से' },
  'chat.declLastInside': { en: 'Inside', hi: 'अंदर से' },
  'chat.declReuse': { en: 'Use the same photos', hi: 'यही फ़ोटो फिर से लगाइए' },
  'chat.declOrNew': { en: 'Or take new photos', hi: 'या नई फ़ोटो लीजिए' },
  'chat.declPhotoReused': { en: 'Same as last time', hi: 'पिछली बार वाली' },
  // Said when ANY photo in the box is one put back from last time, whatever the other holds:
  // it is true of a photo taken today as well, so a box with one put-back and one new photo
  // never says "taken today" about the put-back one.
  'chat.declFreshSame': {
    en: 'My washroom still looks like it does in these photos',
    hi: 'मेरा वॉशरूम अभी भी वैसा ही है जैसा इन फ़ोटो में दिख रहा है',
  },
  // Under Send once both photos are in and only the tick is missing. The one tap that puts
  // last time's photos back fills the slots and nothing more: Send is still the owner's.
  'chat.declSendTick': {
    en: 'Done. Now tick the box and press Send.',
    hi: 'हो गया। अब डिब्बा टिक करके भेजें दबाइए।',
  },
  // A photo put back on an earlier day and still held today: the same-photos button dates
  // both of them today again. {button} is that button's own label.
  'chat.declPhotoOldReused': {
    en: 'Put back on {date}. Tap "{button}" again, or take a new photo.',
    hi: '{date} को लगाई थी। "{button}" फिर से दबाइए, या नई फ़ोटो लीजिए।',
  },
  // What the server says when it turns an answer away, in the box's own words. The server
  // answers these in English only; the box speaks Hindi first.
  'chat.declChanged': {
    en: 'Something just changed. Look at the box again, then try once more.',
    hi: 'अभी कुछ बदल गया है। डिब्बा फिर से देखिए और एक बार फिर कोशिश कीजिए।',
  },
  'chat.declSendBoth': {
    en: 'Send both photos first, one from outside and one from inside the washroom.',
    hi: 'पहले दोनों फ़ोटो भेजिए, एक वॉशरूम के बाहर से और एक अंदर से।',
  },
  'chat.declSayFresh': {
    en: 'Tick the box to say the photos were taken today of your own washroom, then send.',
    hi: 'डिब्बा टिक करके बताइए कि फ़ोटो आज आपके अपने वॉशरूम की हैं, फिर भेजिए।',
  },
  'chat.declAlreadySent': {
    en: 'The photos are already sent. MDG is filing it.',
    hi: 'फ़ोटो भेजी जा चुकी हैं। MDG इसे भर रहा है।',
  },
  'chat.declNotWanted': {
    en: 'MDG is not asking for washroom photos right now.',
    hi: 'अभी MDG वॉशरूम की फ़ोटो नहीं माँग रहा है।',
  },

  // The signed letter (ADR 0029): MDG posts a letter as a PDF and asks the owner
  // to print it, sign it, stamp it and send a photo back. Three short steps sit
  // above the buttons, in a dealer's own words: "लेटर", "साइन", "मोहर", "फ़ोटो".
  'chat.letterStepsLabel': {
    en: 'How to send the signed letter',
    hi: 'साइन किया लेटर कैसे भेजें',
  },
  'chat.letterStep1': {
    en: 'Download the letter and print it',
    hi: 'लेटर डाउनलोड करके प्रिंट निकालिए',
  },
  'chat.letterStep2': {
    en: "Sign it and put the pump's stamp",
    hi: 'उस पर साइन कीजिए और पंप की मोहर लगाइए',
  },
  'chat.letterStep3': {
    en: 'Send a photo of the signed page (or the scanned PDF)',
    hi: 'साइन किए पेज की फ़ोटो (या स्कैन की PDF) भेजिए',
  },
  'chat.letterDownload': { en: 'Download letter', hi: 'लेटर डाउनलोड करें' },
  'chat.letterPhoto': { en: 'Photo of signed letter', hi: 'साइन किए लेटर की फ़ोटो भेजें' },
  'chat.letterNoPrinter': {
    en: 'No printer? Reply here and our team will help.',
    hi: 'प्रिंटर नहीं है? यहीं लिखिए, हमारी टीम मदद करेगी।',
  },

  // Selecting messages (long-press).
  'chat.clearSelection': { en: 'Clear selection', hi: 'चुनाव हटाएं' },

  // Searching inside the chat.
  'chat.searchPlaceholder': { en: 'Search', hi: 'खोजें' },
  'chat.searchClear': { en: 'Clear', hi: 'मिटाएं' },
  'chat.searchOlder': { en: 'Older result', hi: 'पुराना नतीजा' },
  'chat.searchNewer': { en: 'Newer result', hi: 'नया नतीजा' },
  'chat.searchHint': { en: 'Type 2 letters', hi: '2 अक्षर लिखिए' },
  'chat.searching': { en: 'Searching…', hi: 'खोज रहे हैं…' },
  'chat.searchFailed': {
    en: "Couldn't search. Try again",
    hi: 'खोज नहीं हो सकी। फिर कोशिश करें',
  },
  'chat.searchNone': { en: 'No results', hi: 'कुछ नहीं मिला' },
  'chat.searchCount': { en: '{i} of {n}', hi: '{n} में से {i}' },

  // Chat info (tap the chat's name).
  'chat.infoTitle': { en: 'Chat info', hi: 'चैट की जानकारी' },
  'chat.infoGroupSubtitle': { en: 'Group · {n} members', hi: 'ग्रुप · {n} सदस्य' },
  'chat.infoMembers': { en: '{n} members', hi: '{n} सदस्य' },
  'chat.infoWhoAnswers': {
    en: 'The MDG team answers your messages here.',
    hi: 'यहाँ आपके संदेशों का जवाब MDG की टीम देती है।',
  },

  /* ── wa:media — viewer, gallery, composer, send preview ──────────────── */
  'media.viewer.showInChat': { en: 'Show in chat', hi: 'चैट में दिखाएं' },
  'media.viewer.loadingOlder': {
    en: 'Getting older pictures…',
    hi: 'पुरानी फोटो आ रही हैं…',
  },
  'media.mobile.previous': { en: 'Previous', hi: 'पिछला' },
  'media.mobile.next': { en: 'Next', hi: 'अगला' },
  'media.title': { en: 'Media, links and docs', hi: 'मीडिया, लिंक और दस्तावेज़' },
  'media.thisMonth': { en: 'This month', hi: 'इस महीने' },
  'media.loadMoreFailed': {
    en: "Couldn't load more. Tap to try again.",
    hi: 'और लोड नहीं हो सके। फिर कोशिश करने के लिए दबाएं।',
  },
  'media.gallery': { en: 'Photos in this chat', hi: 'इस चैट की फोटो' },
  'composer.mobile.room': { en: 'Message {room}', hi: '{room} में संदेश' },
  'composer.message': { en: 'Message', hi: 'मैसेज' },
  'composer.attach': { en: 'Attach', hi: 'जोड़ें' },
  'composer.attachDocument': { en: 'Document', hi: 'दस्तावेज़' },
  'composer.attachCamera': { en: 'Camera', hi: 'कैमरा' },
  'composer.attachGallery': { en: 'Gallery', hi: 'गैलरी' },
  'composer.attachPhotos': { en: 'Photos', hi: 'फ़ोटो' },
  'composer.maxFiles': {
    en: 'You can send up to {n} files at once',
    hi: 'एक बार में {n} फाइल तक भेज सकते हैं',
  },
  'composer.captionPlaceholder': { en: 'Add a caption…', hi: 'कैप्शन लिखें…' },
  'composer.addMore': { en: 'Add more photos', hi: 'और फोटो जोड़ें' },
  'composer.dropPhoto': { en: 'Remove this photo', hi: 'यह फोटो हटाएं' },
  'composer.photoN': { en: 'Photo {n} of {total}', hi: 'फोटो {n} / {total}' },

  /* ── drop files or a folder on a conversation ───────────────────────── */
  'drop.title': { en: 'Drop to send', hi: 'भेजने के लिए यहाँ छोड़ें' },
  'drop.hint': {
    en: 'Photos, PDF, Word, Excel or text files. A folder works too.',
    hi: 'फोटो, PDF, Word, Excel या टेक्स्ट फाइल। फोल्डर भी चलेगा।',
  },
  'drop.sending': {
    en: 'Sending files: {done} of {total}',
    hi: 'फाइलें भेजी जा रही हैं: {total} में से {done}',
  },
  'drop.reading': { en: 'Reading the files…', hi: 'फाइलें पढ़ी जा रही हैं…' },
  'drop.stopping': { en: 'Stopping…', hi: 'रोक रहे हैं…' },
  'drop.sentOne': { en: 'Sent 1 file', hi: '1 फाइल भेज दी गई' },
  'drop.sentAll': { en: 'Sent {n} files', hi: '{n} फाइल भेज दी गईं' },
  'drop.sentSome': { en: 'Sent {n} of {total}', hi: '{total} में से {n} फाइल भेजी गईं' },
  'drop.stopped': {
    en: 'Stopped. Sent {n} of {total}.',
    hi: 'रोक दिया। {total} में से {n} फाइल भेजी गईं।',
  },
  'drop.noneToSend': {
    en: 'None of these files can be sent.',
    hi: 'इनमें से कोई फाइल भेजी नहीं जा सकती।',
  },
  'drop.tooMany': {
    en: 'Only the first {n} files were read. Drop the rest again.',
    hi: 'सिर्फ़ पहली {n} फाइल पढ़ी गईं। बाकी फिर से छोड़ें।',
  },
  'drop.busy': {
    en: 'Files are still being sent. Wait, or press Cancel.',
    hi: 'फाइलें अभी भेजी जा रही हैं। रुकिए, या रद्द करें दबाइए।',
  },
  'drop.busyReading': {
    en: 'Still reading the files you dropped. Wait a moment.',
    hi: 'आपकी छोड़ी हुई फाइलें अभी पढ़ी जा रही हैं। थोड़ा रुकिए।',
  },
  'drop.reason.type': {
    en: 'This kind of file cannot be sent',
    hi: 'इस तरह की फाइल नहीं भेज सकते',
  },
  'drop.reason.audio': {
    en: 'Send voice notes with the mic button',
    hi: 'वॉइस नोट माइक बटन से भेजिए',
  },
  'drop.reason.size': { en: 'Bigger than 25 MB', hi: '25 MB से बड़ी है' },
  'drop.reason.empty': { en: 'The file is empty', hi: 'फाइल खाली है' },
  'drop.reason.unreadable': { en: 'Could not be read', hi: 'पढ़ी नहीं जा सकी' },
  'drop.reason.upload': { en: 'Did not go through', hi: 'भेजी नहीं जा सकी' },

  /* ── inside the Dealer Kavach extension's side panel ────────────────── */
  'embed.opening': { en: 'Opening your chat…', hi: 'आपकी चैट खुल रही है…' },
  'embed.signedOut': { en: 'Signed out', hi: 'साइन आउट हो गया' },
  'embed.signedOutDesc': {
    en: 'Sign in again from the Dealer Kavach panel.',
    hi: 'डीलर कवच पैनल से फिर साइन इन करें।',
  },

  /* ── setting up a new outlet (onboarding): the strip and its cards ───── */
  'setup.stripLabel': { en: 'Getting your services started', hi: 'आपकी सेवाएँ शुरू करने के कदम' },
  'setup.stepCompany': { en: 'Company', hi: 'कंपनी' },
  'setup.stepBilling': { en: 'Bill address', hi: 'बिल का पता' },
  'setup.stepPayment': { en: 'Payment', hi: 'भुगतान' },
  'setup.stepLogins': { en: 'Logins', hi: 'लॉगिन' },
  'setup.stepStart': { en: 'Start', hi: 'शुरू' },
  // Spoken by a screen reader beside each step, never drawn.
  'setup.stateDone': { en: 'done', hi: 'हो गया' },
  'setup.stateCurrent': { en: 'now', hi: 'अभी' },
  'setup.stateTodo': { en: 'later', hi: 'बाद में' },
  'setup.stateSkipped': { en: 'not needed', hi: 'ज़रूरत नहीं' },
  // The living card (ADR 0059): one card per flow, answered by tapping.
  'flow.change': { en: 'Change', hi: 'बदलें' },
  'flow.type': { en: 'Type it', hi: 'लिखिए' },
  'flow.typeOk': { en: 'OK', hi: 'ठीक' },
  'flow.typeLabel': { en: 'Type the amount', hi: 'मात्रा लिखिए' },
  'flow.readOnly': { en: 'An owner answers this card', hi: 'इस कार्ड का जवाब मालिक देंगे' },
  'flow.saveFailed': { en: 'That did not save. Please try again.', hi: 'यह सेव नहीं हुआ। फिर से कोशिश कीजिए।' },
  'flow.stateProblem': { en: 'problem', hi: 'दिक्कत' },
  'flow.stateWorking': { en: 'in progress', hi: 'चल रहा है' },
  'flow.minutes': { en: '{n} min', hi: '{n} मिनट' },
  'flow.watch': { en: 'Watch the video', hi: 'वीडियो देखिए' },
  'flow.setupTitle': { en: 'Start Dealer Kavach', hi: 'डीलर कवच शुरू करें' },
  'flow.progress': { en: '{done} of {total} done', hi: '{total} में से {done} पूरे' },
  'flow.setupDoneBy': { en: 'Done by MDG', hi: 'MDG ने किया' },
  'flow.paid': { en: 'Payment received', hi: 'भुगतान मिल गया' },
  'flow.loginsSaved': { en: 'Logins saved', hi: 'लॉगिन सेव हो गए' },
  'flow.ownWords': { en: 'Something else? Write it', hi: 'कुछ और? लिखिए' },
  'flow.fillNow': { en: 'Fill now', hi: 'अभी भरें' },
  'flow.ownWordsLabel': { en: 'Write your answer in your own words', hi: 'अपने शब्दों में जवाब लिखिए' },
  'flow.ownWordsSend': { en: 'Send', hi: 'भेजें' },
  'flow.ownWordsSent': { en: 'Sent. We will fill it into this card.', hi: 'भेज दिया। हम इसे इसी कार्ड में भर देंगे।' },
  'flow.ownWordsSentChat': { en: 'Sent in the chat. We will answer here.', hi: 'चैट में भेज दिया। हम यहीं जवाब देंगे।' },
  // Under the strip, once the setup walkthrough video is uploaded.
  'setup.howItWorks': { en: 'How setup works — a short video', hi: 'सेटअप कैसे होता है — छोटा वीडियो' },
  // The one line under the strip: what is happening now. Nothing here says how
  // to pay, or where: the Play Store does not allow it inside the app.
  'setup.nowCompany': {
    en: 'Tell us which company your pump is with',
    hi: 'बताइए आपका पंप किस कंपनी का है',
  },
  'setup.nowBilling': {
    en: 'Fill in the name and address for your bill',
    hi: 'बिल का नाम और पता भरिए',
  },
  'setup.nowBillPrep': {
    en: "MDG's team is getting your bill ready",
    hi: 'MDG की टीम आपका बिल तैयार कर रही है',
  },
  'setup.nowBillSent': { en: 'Your bill has been sent', hi: 'आपका बिल भेज दिया गया है' },
  'setup.nowLogins': { en: 'Add your portal logins', hi: 'अपने पोर्टल के लॉगिन भरिए' },
  'setup.nowSetup': {
    en: "MDG's team is getting your services ready",
    hi: 'MDG की टीम आपकी सेवाएँ तैयार कर रही है',
  },
  'setup.nowInspectionReport': {
    en: 'Send a photo of your last inspection report in this chat',
    hi: 'अपनी पिछली इंस्पेक्शन रिपोर्ट की फ़ोटो इस चैट में भेजिए',
  },
  'setup.nowWatch': { en: 'Your services have started', hi: 'आपकी सेवाएँ शुरू हो गई हैं' },
  'setup.loadFailed': { en: "Couldn't load this just now", hi: 'अभी यह लोड नहीं हो सका' },
  'setup.ownerFills': { en: 'The owner fills this', hi: 'मालिक भरेंगे' },
  'setup.change': { en: 'Change', hi: 'बदलें' },
  'setup.saveFailed': { en: "Couldn't save — try again", hi: 'सेव नहीं हो सका — फिर कोशिश कीजिए' },
  /* company card */
  'setup.companyQuestion': {
    en: 'Which company is your petrol pump with?',
    hi: 'आपका पेट्रोल पंप किस कंपनी का है?',
  },
  'setup.companyFirst': {
    en: "First tell us which company your pump is with, in the company card in this chat.",
    hi: 'पहले इस चैट के कंपनी वाले कार्ड में बताइए कि आपका पंप किस कंपनी का है।',
  },
  'setup.companyLocked': {
    en: 'Your services have started, so the company cannot be changed here any more.',
    hi: 'आपकी सेवाएँ शुरू हो चुकी हैं, इसलिए कंपनी अब यहाँ बदली नहीं जा सकती।',
  },
  /* billing card */
  // The line on top of the bill-details form (owner, 15 Dec 2026): short, and not a gate.
  'setup.billIntro': {
    en: 'Takes a minute. Nothing waits on this — your setup carries on.',
    hi: 'बस एक मिनट लगेगा। इसके लिए कुछ रुकता नहीं — आपका सेटअप चलता रहेगा।',
  },
  'setup.billName': { en: 'Name on the bill', hi: 'बिल पर नाम' },
  'setup.billAddress': { en: 'Address (one line)', hi: 'पता (एक लाइन में)' },
  'setup.billState': { en: 'State', hi: 'राज्य' },
  'setup.billStatePick': { en: 'Choose your state', hi: 'अपना राज्य चुनिए' },
  'setup.billGstin': { en: 'GST number (only if you have one)', hi: 'GST नंबर (हो तो)' },
  'setup.billNoGst': { en: 'No GST number', hi: 'GST नंबर नहीं देना' },
  'setup.noGstGiven': { en: 'No GST number given', hi: 'GST नंबर नहीं दिया' },
  'setup.gstinHelp': {
    en: 'Only if you want GST credit. 15 letters and digits.',
    hi: 'GST क्रेडिट चाहिए तभी भरिए। 15 अक्षर और अंक।',
  },
  'setup.gstinCount': { en: '{n} of 15', hi: '{n} / 15' },
  'setup.gstinOk': { en: 'GST number looks right', hi: 'GST नंबर सही है' },
  'setup.gstinBad': {
    en: 'This GST number does not look right. Please check it.',
    hi: 'यह GST नंबर सही नहीं लगता। कृपया जाँच लीजिए।',
  },
  'setup.gstinState': {
    en: 'State taken from the GST number',
    hi: 'राज्य GST नंबर से लिया गया है',
  },
  // Beside a step MDG's team did for the dealer: only where the view says so.
  'setup.filledByMdg': { en: "Filled in by MDG's team", hi: 'MDG की टीम ने भरा' },
  'setup.billSave': { en: 'Save', hi: 'सेव करें' },
  'setup.billSaved': { en: 'Bill details saved', hi: 'बिल की जानकारी सेव हो गई' },
  'setup.billLocked': {
    en: 'Payment has been received, so these details cannot be changed here any more.',
    hi: 'भुगतान मिल चुका है, इसलिए ये जानकारी अब यहाँ बदली नहीं जा सकती।',
  },
  'setup.billErrName': { en: 'Enter the name for the bill', hi: 'बिल का नाम भरिए' },
  'setup.billErrAddress': { en: 'Enter the address', hi: 'पता भरिए' },
  'setup.billErrState': { en: 'Choose your state', hi: 'अपना राज्य चुनिए' },
  /* the bill: what is due and what was paid, and nothing to press */
  'setup.payPreparing': {
    en: "MDG's team is getting your bill ready.",
    hi: 'MDG की टीम आपका बिल तैयार कर रही है।',
  },
  'setup.billLine': { en: 'Bill: {amount} · due {date}', hi: 'बिल: {amount} · आख़िरी तारीख़ {date}' },
  'setup.billLineNoDate': { en: 'Bill: {amount}', hi: 'बिल: {amount}' },
  'setup.payPaid': { en: 'Payment received', hi: 'भुगतान मिल गया' },
  'setup.payPaidOn': { en: 'Received on {date}', hi: '{date} को मिला' },
  // A bill past its day, and the receipt of one that was paid: facts about the bill,
  // never an instruction. The receipt link opens the read-only receipt page.
  'setup.billOverdue': { en: 'The due date has passed', hi: 'आख़िरी तारीख़ निकल चुकी है' },
  'setup.viewReceipt': { en: 'View receipt', hi: 'रसीद देखें' },
  'setup.started': { en: 'Your services have started', hi: 'आपकी सेवाएँ शुरू हो गई हैं' },
  // Under the bill line: nothing waits for the money (owner, 16 Nov 2026). A fact, not
  // a way to pay — no button, no link, no method (ADR 0022 §1).
  'setup.billMeanwhile': {
    en: 'Any time until {date}. Your setup and services carry on meanwhile.',
    hi: '{date} तक कभी भी। तब तक आपका सेटअप और सेवाएँ नहीं रुकेंगी।',
  },
  /* ── The thin bill strip at the top of the app (BillDueBanner) ─────────── */
  // When it is due, and "send it again" OUTSIDE the app. No amount (owner, 16 Nov 2026),
  // never a link, never how to pay.
  'billBanner.dueInDays': {
    en: 'Bill · any time in {n} days',
    hi: 'बिल · {n} दिन में कभी भी',
  },
  'billBanner.dueTomorrow': {
    en: 'Bill · any time until tomorrow',
    hi: 'बिल · कल तक कभी भी',
  },
  'billBanner.dueToday': {
    en: 'Bill · last day · {time} left',
    hi: 'बिल · आज आख़िरी दिन · {time} बाकी',
  },
  'billBanner.overdue': {
    en: 'Bill · due date {date} passed',
    hi: 'बिल · {date} की तारीख़ निकल गई',
  },
  'billBanner.sendAgain': { en: 'Send my bill', hi: 'बिल भेजें' },
  'billBanner.sending': { en: 'Sending…', hi: 'भेज रहे हैं…' },
  'billBanner.sent': { en: 'Sent on {where}', hi: '{where} पर भेज दिया' },
  'billBanner.sentJustNow': { en: 'Sent just now', hi: 'अभी भेजा है' },
  'billBanner.failed': { en: "Couldn't send — try again", hi: 'नहीं भेज पाए — फिर कोशिश करें' },
  'billBanner.email': { en: 'email', hi: 'ईमेल' },
  'billBanner.and': { en: 'and', hi: 'और' },
  'billBanner.hide': { en: 'Hide for today', hi: 'आज के लिए छिपाएँ' },
  /* ── The pop-up when the app opens, and the warning before it (BillModal; owner, 17 Dec 2026) ── */
  // A fact and one button that sends the bill OUTSIDE the app. No amount, no link, never "pay
  // on the website" (ADR 0022 §1). The dealer can close it; the chat carries the same words.
  'billModal.pausedTitle': { en: 'Your services are paused', hi: 'आपकी सेवाएँ रुकी हुई हैं' },
  'billModal.pausedBody': {
    en: 'Your bill has expired and is still unpaid, so your reports and checks have stopped. You can keep using the app. They start again as soon as the bill is paid.',
    hi: 'आपके बिल की तारीख़ निकल गई है और बिल अभी बाकी है, इसलिए आपकी रिपोर्ट और जाँच रुकी हुई हैं। आप ऐप चलाते रह सकते हैं। बिल भरते ही ये फिर शुरू हो जाएँगी।',
  },
  'billModal.noticeTitle': { en: 'Please pay your pending bill', hi: 'कृपया बाकी बिल भर दीजिए' },
  'billModal.noticeBody': {
    en: 'Your bill is pending. Please pay it by {date}, otherwise your services will pause. You can keep using the app.',
    hi: 'आपका बिल बाकी है। कृपया {date} तक भर दीजिए, नहीं तो आपकी सेवाएँ रुक जाएँगी। आप ऐप चलाते रह सकते हैं।',
  },
  'billModal.managerHint': { en: 'Please tell the owner.', hi: 'कृपया मालिक को बताइए।' },
  'billModal.cta': { en: 'Get my bill on WhatsApp', hi: 'बिल WhatsApp पर पाएँ' },
  'billModal.later': { en: 'Not now', hi: 'अभी नहीं' },
  'billModal.close': { en: 'Close', hi: 'बंद करें' },
  /* ── Pump details form (पंप की जानकारी) ─────────────────────────────── */
  // ONLY the form's own buttons and notes live here. The title, the intro, every
  // question, its help line, its options and its placeholder come from the server
  // (they travel with each read), so a new question is a server change and needs
  // no release of this app.
  'outletDetails.save': { en: 'Save', hi: 'सेव करें' },
  'outletDetails.saving': { en: 'Saving…', hi: 'सेव हो रहा है…' },
  'outletDetails.saved': { en: 'Saved', hi: 'सेव हो गया' },
  'outletDetails.change': { en: 'Change', hi: 'बदलें' },
  'outletDetails.ownerFills': { en: 'The owner fills this', hi: 'मालिक भरेंगे' },
  'outletDetails.suggested': {
    en: 'Suggested — press Save to confirm',
    hi: 'सुझाया गया — पक्का करने के लिए सेव दबाएँ',
  },
  'outletDetails.saveFailed': { en: 'Could not save', hi: 'सेव नहीं हो सका' },
  'outletDetails.yes': { en: 'Yes', hi: 'हाँ' },
  'outletDetails.no': { en: 'No', hi: 'नहीं' },
  'outletDetails.pick': { en: 'Choose', hi: 'चुनिए' },
  'outletDetails.notAnswered': { en: 'Not answered', hi: 'अभी भरा नहीं है' },
  /* ── Your videos (आपके वीडियो) ────────────────────────────────────────── */
  // The list MDG puts in the chat: a video for each service and the sentences to type to it.
  // The videos' own titles and the sentences come from the server with each read.
  'yourVideos.title': { en: 'Your videos', hi: 'आपके वीडियो' },
  'yourVideos.mine': { en: 'Your services', hi: 'आपकी सेवाएं' },
  'yourVideos.more': { en: 'Also available', hi: 'और भी उपलब्ध' },
  'yourVideos.progress': { en: '{done} of {total} watched', hi: '{total} में से {done} देखे' },
  'yourVideos.play': { en: 'Watch {title}', hi: '{title} देखें' },
  'yourVideos.playWatched': { en: 'Watch {title} again — already watched', hi: '{title} फिर देखें — देख चुके हैं' },
  'yourVideos.watched': { en: 'Watched', hi: 'देख लिया' },
  'yourVideos.empty': { en: 'No videos yet', hi: 'अभी कोई वीडियो नहीं है' },
  /* ── payments (ADR 0022) ─────────────────────────────────────────────── */
  // What MDG has asked this pump to pay, and what it has paid. Written to be
  // true wherever the screen runs: the same words are shown inside the Android
  // app, where nothing here may tell the dealer to pay anywhere else (Google
  // Play's Payments policy), so no sentence points at a place or a way to pay.
  'payments.title': { en: 'Payments', hi: 'भुगतान' },
  'payments.mobile.title': { en: 'Bills', hi: 'बिल' },
  'payments.mobile.detail': { en: 'Bill details', hi: 'बिल की जानकारी' },
  'payments.mobile.intro': { en: 'View your MDG bills and Autopay status.', hi: 'अपने MDG बिल और ऑटोपे की स्थिति देखें।' },
  'payments.mobile.dueBills': { en: 'Due bills ({n})', hi: 'बाकी बिल ({n})' },
  'payments.mobile.history': { en: 'Past bills', hi: 'पिछले बिल' },
  'payments.mobile.number': { en: 'Bill {number}', hi: 'बिल {number}' },
  'payments.mobile.amount': { en: 'Amount', hi: 'रकम' },
  'payments.mobile.due': { en: 'Due date', hi: 'अंतिम तारीख' },
  'payments.mobile.reason': { en: 'Reason', hi: 'किसके लिए' },
  'payments.mobile.purpose.subscription': { en: 'Subscription', hi: 'सदस्यता' },
  'payments.mobile.purpose.setup': { en: 'Setup', hi: 'सेटअप' },
  'payments.mobile.purpose.service': { en: 'Service', hi: 'सेवा' },
  'payments.mobile.purpose.other': { en: 'Other', hi: 'अन्य' },
  'autopay.mobile.intro': { en: 'Automatic payments for your MDG bills.', hi: 'आपके MDG बिलों का ऑटोमेटिक भुगतान।' },
  'autopay.mobile.next': { en: 'Next debit', hi: 'अगला भुगतान' },
  'autopay.mobile.through': { en: 'Paid through', hi: 'इस तारीख तक भुगतान हुआ' },
  'autopay.mobile.monthly': { en: 'Monthly amount', hi: 'महीने की रकम' },
  'autopay.mobile.on': { en: 'Autopay is active', hi: 'ऑटोपे चालू है' },
  'payments.detailTitle': { en: 'Payment', hi: 'भुगतान' },
  'payments.sectionDue': { en: 'Due', hi: 'बाकी भुगतान' },
  'payments.sectionHistory': { en: 'Paid and earlier', hi: 'हो चुके भुगतान' },
  'payments.nothingDue': {
    en: 'Nothing is due right now.',
    hi: 'अभी कुछ भी बाकी नहीं है।',
  },
  'payments.dueBy': { en: 'Due by {date}', hi: '{date} तक देना है' },
  'payments.paidOn': { en: 'Paid on {date}', hi: '{date} को चुकाया' },
  'payments.paidOnVia': {
    en: 'Paid on {date} · {method}',
    hi: '{date} को चुकाया · {method}',
  },
  'payments.refundedAmount': { en: '{amount} refunded', hi: '{amount} वापस हुए' },
  'payments.receiptNo': { en: 'Receipt {number}', hi: 'रसीद {number}' },
  'payments.pay': { en: 'Pay {amount}', hi: '{amount} चुकाएँ' },
  'payments.opening': { en: 'Opening payment…', hi: 'भुगतान खुल रहा है…' },
  'payments.checking': { en: 'Checking…', hi: 'जाँच रहे हैं…' },
  'payments.confirming': {
    en: 'Confirming your payment…',
    hi: 'आपका भुगतान पक्का कर रहे हैं…',
  },
  // After a minute with no answer. The money is not lost and the dealer is not
  // told it failed: the server finds it on its own, and a message follows.
  'payments.confirmingNote': {
    en: 'Your payment is being confirmed. You will get a message when it is done.',
    hi: 'आपका भुगतान पक्का हो रहा है। हो जाने पर आपको मैसेज आएगा।',
  },
  'payments.paidNow': {
    en: 'Payment received. Thank you.',
    hi: 'भुगतान मिल गया। धन्यवाद।',
  },
  'payments.lastFailure': {
    en: 'Your last try did not go through: {reason}',
    hi: 'आपकी पिछली कोशिश नहीं हो पाई: {reason}',
  },
  // The last try failed and we could not tell why: no reason is made up.
  'payments.lastFailureGeneric': {
    en: 'Your last try did not go through.',
    hi: 'आपकी पिछली कोशिश नहीं हो पाई।',
  },
  // Razorpay's reasons are English and meant for developers. Only these short
  // phrases of ours are ever shown, chosen by what the reason says.
  'payments.failReason.declined': {
    en: 'the bank did not accept it',
    hi: 'बैंक ने इसे स्वीकार नहीं किया',
  },
  'payments.failReason.insufficient': {
    en: 'there was not enough balance',
    hi: 'खाते में पूरे पैसे नहीं थे',
  },
  'payments.failReason.expired': {
    en: 'the payment request ran out of time',
    hi: 'भुगतान का समय निकल गया',
  },
  'payments.failReason.cancelled': {
    en: 'the payment was cancelled',
    hi: 'भुगतान रद्द हो गया',
  },
  'payments.failReason.auth': {
    en: 'the bank could not confirm it was you',
    hi: 'बैंक आपकी पहचान पक्की नहीं कर पाया',
  },
  'payments.emptyTitle': { en: 'No payments yet', hi: 'अभी कोई भुगतान नहीं' },
  'payments.emptyDesc': {
    en: 'When MDG raises a payment for your pump, it will show here.',
    hi: 'जब MDG आपके पंप के लिए कोई भुगतान बनाएगी, वह यहाँ दिखेगा।',
  },
  'payments.errorTitle': {
    en: "We couldn't show your payments just now",
    hi: 'अभी आपके भुगतान नहीं दिख पाए',
  },
  // The server has no Razorpay keys yet (ADR 0022 rule 7): every payments route
  // answers 503, the reading ones too. Not a network fault, so not the network line.
  'payments.notConfiguredTitle': {
    en: 'Payments are not switched on yet',
    hi: 'भुगतान की सुविधा अभी चालू नहीं है',
  },
  'payments.notConfiguredDesc': {
    en: 'Please check again later.',
    hi: 'कृपया बाद में फिर देखें।',
  },
  'payments.notFoundTitle': {
    en: "We couldn't find this payment",
    hi: 'यह भुगतान नहीं मिला',
  },
  'payments.notFoundDesc': {
    en: 'It may have been removed.',
    hi: 'हो सकता है इसे हटा दिया गया हो।',
  },

  // The six statuses, in the dealer's own words.
  'payments.status.due': { en: 'Due', hi: 'बाकी' },
  'payments.status.processing': { en: 'Being confirmed', hi: 'पक्का हो रहा है' },
  'payments.status.paid': { en: 'Paid', hi: 'चुका दिया' },
  'payments.status.cancelled': { en: 'Cancelled', hi: 'रद्द' },
  'payments.status.partiallyRefunded': { en: 'Part refunded', hi: 'कुछ पैसे वापस' },
  'payments.status.refunded': { en: 'Refunded', hi: 'पैसे वापस' },

  // How it was paid. Razorpay's own name is shown for anything not listed.
  'payments.method.upi': { en: 'UPI', hi: 'UPI' },
  'payments.method.card': { en: 'Card', hi: 'कार्ड' },
  'payments.method.netbanking': { en: 'Net banking', hi: 'नेट बैंकिंग' },
  'payments.method.wallet': { en: 'Wallet', hi: 'वॉलेट' },
  'payments.method.emi': { en: 'EMI', hi: 'EMI' },
  'payments.method.paylater': { en: 'Pay later', hi: 'बाद में भुगतान' },
  'payments.method.bankTransfer': { en: 'Bank transfer', hi: 'बैंक ट्रांसफर' },
  'payments.method.cash': { en: 'Cash', hi: 'नकद' },
  'payments.method.cheque': { en: 'Cheque', hi: 'चेक' },

  // The receipt.
  'payments.receipt.title': { en: 'Receipt', hi: 'रसीद' },
  'payments.receipt.number': { en: 'Receipt number', hi: 'रसीद नंबर' },
  'payments.receipt.amount': { en: 'Amount paid', hi: 'चुकाई गई रकम' },
  'payments.receipt.paidAt': { en: 'Paid on', hi: 'चुकाने का समय' },
  'payments.receipt.method': { en: 'Paid by', hi: 'कैसे चुकाया' },
  'payments.receipt.reference': { en: 'Reference', hi: 'रेफ़रेंस नंबर' },
  'payments.receipt.refunded': { en: 'Refunded', hi: 'वापस हुए' },

  // The GST invoice and credit notes under the receipt (ADR 0022 §11). Shown
  // inside the Android app too: it is a paper for something already paid.
  'payments.invoice.title': { en: 'GST invoice', hi: 'GST इनवॉइस' },
  'payments.invoice.number': { en: 'Invoice number', hi: 'इनवॉइस नंबर' },
  'payments.invoice.date': { en: 'Date', hi: 'तारीख' },
  'payments.invoice.taxable': { en: 'Value before tax', hi: 'टैक्स से पहले की रकम' },
  // The tax names are the names on the return, so they read the same in both languages.
  'payments.invoice.cgst': { en: 'CGST ({rate}%)', hi: 'CGST ({rate}%)' },
  'payments.invoice.sgst': { en: 'SGST ({rate}%)', hi: 'SGST ({rate}%)' },
  'payments.invoice.igst': { en: 'IGST ({rate}%)', hi: 'IGST ({rate}%)' },
  'payments.invoice.roundOff': { en: 'Round off', hi: 'राउंड ऑफ़' },
  'payments.invoice.total': { en: 'Total', hi: 'कुल' },
  'payments.invoice.creditNoteTitle': { en: 'Credit note', hi: 'क्रेडिट नोट' },
  'payments.invoice.creditNoteNumber': { en: 'Credit note number', hi: 'क्रेडिट नोट नंबर' },
  'payments.invoice.against': { en: 'Against invoice', hi: 'किस इनवॉइस पर' },
  'payments.invoice.totalCredited': { en: 'Total credited', hi: 'कुल क्रेडिट' },
  'payments.invoice.download': { en: 'Download', hi: 'डाउनलोड करें' },
  // What a screen reader says: two buttons that both read "Download" need telling apart.
  'payments.invoice.downloadInvoiceAs': {
    en: 'Download GST invoice {number}',
    hi: 'GST इनवॉइस {number} डाउनलोड करें',
  },
  'payments.invoice.downloadCreditNoteAs': {
    en: 'Download credit note {number}',
    hi: 'क्रेडिट नोट {number} डाउनलोड करें',
  },
  // Paid, but the invoice is not issued yet. One quiet line: the reason is ours to fix.
  'payments.invoice.preparing': {
    en: 'GST invoice is being prepared',
    hi: 'GST इनवॉइस तैयार हो रहा है',
  },
  'payments.invoice.downloading': {
    en: 'Your download is starting',
    hi: 'आपका डाउनलोड शुरू हो रहा है',
  },
  // The invoice printer is busy or could not finish: it passes, so say when to try.
  'payments.invoice.busy': {
    en: 'Your invoice is being prepared. Please try again in a minute.',
    hi: 'आपका इनवॉइस तैयार हो रहा है। कृपया एक मिनट बाद फिर कोशिश करें।',
  },
  'payments.invoice.downloadFailed': {
    en: "Couldn't download this. Please check your network and try again.",
    hi: 'यह डाउनलोड नहीं हो पाया। कृपया अपना नेटवर्क जांचें और फिर कोशिश करें।',
  },

  // What to say when a step of paying did not work. By the server's own codes.
  'payments.err.notConfigured': {
    en: 'Online payment is not switched on yet. Please try again later.',
    hi: 'ऑनलाइन भुगतान अभी चालू नहीं है। कृपया बाद में कोशिश करें।',
  },
  'payments.err.notPayable': {
    en: 'This payment cannot be paid any more. It may already be paid or cancelled.',
    hi: 'यह भुगतान अब नहीं हो सकता। हो सकता है यह पहले ही चुका दिया गया हो या रद्द हो गया हो।',
  },
  'payments.err.waitingForAutopay': {
    en: 'This bill is paid by the autopay approval we sent you by SMS. Approve it once with your UPI PIN.',
    hi: 'यह बिल उस ऑटोपे मंज़ूरी से चुकेगा जो हमने आपको SMS से भेजी है। उसे एक बार अपने UPI PIN से मंज़ूर करें।',
  },
  'payments.err.badSignature': {
    en: "We couldn't confirm this payment just now. If money was cut from your account, please don't pay again. We will check it.",
    hi: 'अभी यह भुगतान पक्का नहीं हो पाया। अगर आपके खाते से पैसे कट गए हों, तो दोबारा न चुकाएँ। हम जाँच लेंगे।',
  },
  'payments.err.rateLimited': {
    en: 'Too many tries. Please wait a few minutes and try again.',
    hi: 'बहुत बार कोशिश हो गई। कृपया कुछ मिनट रुककर फिर कोशिश करें।',
  },
  'payments.err.provider': {
    en: 'The payment service did not answer. Please try again in a minute.',
    hi: 'पेमेंट सर्विस से जवाब नहीं आया। कृपया एक मिनट बाद फिर कोशिश करें।',
  },
  'payments.err.script': {
    en: 'The payment window did not load. Check your network and try again.',
    hi: 'पेमेंट विंडो लोड नहीं हुई। नेटवर्क जांचें और फिर कोशिश करें।',
  },
  'payments.err.window': {
    en: 'The payment window could not open. Please try again.',
    hi: 'पेमेंट विंडो नहीं खुल पाई। कृपया फिर कोशिश करें।',
  },
  'payments.err.failed': {
    en: 'The payment did not go through. You can try again.',
    hi: 'भुगतान नहीं हो पाया। आप फिर कोशिश कर सकते हैं।',
  },
  'payments.err.failedWith': {
    en: 'The payment did not go through: {reason}',
    hi: 'भुगतान नहीं हो पाया: {reason}',
  },
  'payments.err.notCompleted': {
    en: 'The payment was not completed. You can try again.',
    hi: 'भुगतान पूरा नहीं हुआ। आप फिर कोशिश कर सकते हैं।',
  },
  // A due bill that autopay will take by itself, in place of "Due by …".
  'payments.autopayWillTake': {
    en: 'Autopay will take this on {date}',
    hi: 'ऑटोपे {date} को काटेगा',
  },
  // The day autopay was to take the bill has passed and the bill is still due:
  // the debit did not go through and autopay is trying again.
  'payments.autopayRetrying': {
    en: 'Autopay could not take this yet. It is trying again.',
    hi: 'ऑटोपे अभी इसे नहीं काट पाया। वह फिर कोशिश कर रहा है।',
  },

  // A first bill whose autopay approval is out and not yet approved. Said in the
  // app too: it names no link and no way to pay, only where the bill stands.
  'payments.waitingForApproval': {
    en: 'Waiting for your autopay approval. Nothing has been taken yet.',
    hi: 'आपकी ऑटोपे मंज़ूरी का इंतज़ार है। अभी तक कुछ नहीं कटा है।',
  },

  /* ── autopay (ADR 0022 §13) ──────────────────────────────────────────── */
  // The monthly bill taken by itself. Inside the app autopay is only SHOWN and
  // STOPPED: nothing here points at a way to turn it on (Google Play's Payments
  // policy), and stopping it is one screen and one confirm — no second "are you
  // sure", no required reason, no guilt (India's dark-patterns rules).
  'autopay.title': { en: 'Autopay', hi: 'ऑटोपे' },
  'autopay.pump': { en: 'Pump {code}', hi: 'पंप {code}' },

  // The state in a word, on the chip.
  'autopay.chip.settingUp': { en: 'Waiting', hi: 'इंतज़ार' },
  'autopay.chip.on': { en: 'On', hi: 'चालू' },
  'autopay.chip.failing': { en: 'Needs attention', hi: 'ध्यान दें' },
  'autopay.chip.off': { en: 'Off', hi: 'बंद' },

  // The line under "Autopay" on the Help row and the Payments card.
  'autopay.sub.settingUp': {
    en: 'Waiting for your approval',
    hi: 'आपकी मंज़ूरी का इंतज़ार',
  },
  'autopay.sub.on': {
    en: '{amount} a month · next {date}',
    hi: '{amount} हर महीने · अगली {date}',
  },
  'autopay.sub.onNoDate': { en: '{amount} a month', hi: '{amount} हर महीने' },
  'autopay.sub.failing': {
    en: 'Last payment did not go through',
    hi: 'पिछला भुगतान नहीं हुआ',
  },
  'autopay.sub.off': { en: 'Off · works till {date}', hi: 'बंद · {date} तक चलेगा' },
  'autopay.sub.offNoDate': { en: 'Off', hi: 'बंद' },

  // The body of the card on the Autopay screen.
  'autopay.body.settingUp': {
    en: 'Waiting for your approval. Nothing has been taken.',
    hi: 'आपकी मंज़ूरी का इंतज़ार है। अभी कुछ नहीं कटा।',
  },
  'autopay.body.on': {
    en: 'Taken from your UPI account every month. Next: {date}. Your UPI app warns you a day before. You can also stop it in your UPI app.',
    hi: 'हर महीने आपके UPI खाते से कटेंगे। अगली तारीख: {date}। UPI ऐप एक दिन पहले बता देगा। आप इसे UPI ऐप में भी बंद कर सकते हैं।',
  },
  'autopay.body.onNoDate': {
    en: 'Taken from your UPI account every month. Your UPI app warns you a day before. You can also stop it in your UPI app.',
    hi: 'हर महीने आपके UPI खाते से कटेंगे। UPI ऐप एक दिन पहले बता देगा। आप इसे UPI ऐप में भी बंद कर सकते हैं।',
  },
  'autopay.body.failing': {
    en: 'The last {amount} debit did not go through. Check the balance in your UPI account.',
    hi: 'पिछले {amount} नहीं कट पाए। अपने UPI खाते की रकम जाँचिए।',
  },

  // The one button, and the dialog it opens.
  'autopay.stop': { en: 'Stop autopay', hi: 'ऑटोपे बंद करें' },
  'autopay.cancelSetup': { en: 'Cancel setup', hi: 'सेटअप रद्द करें' },
  'autopay.dialog.title': { en: 'Stop autopay?', hi: 'ऑटोपे बंद करें?' },
  'autopay.dialog.cancelSetupTitle': {
    en: 'Cancel autopay setup?',
    hi: 'ऑटोपे सेटअप रद्द करें?',
  },
  'autopay.dialog.inProgress': {
    en: '{amount} is being taken right now. Stopping will not undo it.',
    hi: 'अभी {amount} कट रहे हैं। बंद करने से यह वापस नहीं होगा।',
  },
  'autopay.dialog.body': {
    en: 'No money will be taken automatically after this. Dealer Kavach keeps working till {date}. After that you get a bill each month.',
    hi: 'इसके बाद पैसे अपने-आप नहीं कटेंगे। डीलर कवच {date} तक चलता रहेगा। उसके बाद हर महीने का बिल आएगा।',
  },
  // No month is paid yet (the first bill is still open): do not say the service is running on a paid month.
  'autopay.dialog.bodyNoDate': {
    en: 'No money will be taken automatically after this. Nothing has been taken so far. Your first bill is still to be paid.',
    hi: 'इसके बाद पैसे अपने-आप नहीं कटेंगे। अभी तक कुछ नहीं कटा है। आपका पहला बिल अभी चुकाना बाकी है।',
  },
  // The same, while "Also give me my first month back" is ticked: no promise of a
  // bill each month to a dealer who is asking for the money back.
  'autopay.dialog.bodyRefund': {
    en: 'No money will be taken automatically after this. Dealer Kavach keeps working till {date}.',
    hi: 'इसके बाद पैसे अपने-आप नहीं कटेंगे। डीलर कवच {date} तक चलता रहेगा।',
  },
  'autopay.dialog.bodyRefundNoDate': {
    en: 'No money will be taken automatically after this.',
    hi: 'इसके बाद पैसे अपने-आप नहीं कटेंगे।',
  },
  'autopay.dialog.reasonLabel': { en: 'Why? (optional)', hi: 'क्यों? (ज़रूरी नहीं)' },
  'autopay.reason.pay_myself': {
    en: "I'll pay myself each month",
    hi: 'हर महीने खुद भरूँगा',
  },
  'autopay.reason.too_expensive': { en: 'Price is too much', hi: 'दाम ज़्यादा है' },
  'autopay.reason.not_useful': {
    en: 'Not useful / something is wrong',
    hi: 'काम का नहीं / कुछ गड़बड़ है',
  },
  'autopay.reason.closing': {
    en: 'Closing or selling the pump',
    hi: 'पंप बंद या बेच रहा हूँ',
  },
  'autopay.reason.other': { en: 'Something else', hi: 'कुछ और' },
  'autopay.dialog.help': {
    en: 'Something not right? Ask in chat.',
    hi: 'कुछ ठीक नहीं? चैट में पूछिए।',
  },
  'autopay.dialog.helpRefund': {
    en: 'Not happy with the first month? We refund it in full. Ask in chat.',
    hi: 'पहला महीना पसंद नहीं आया? पूरा पैसा वापस होगा। चैट में पूछिए।',
  },
  // Only inside the first month. Off at first; ticking it asks for the money back.
  'autopay.dialog.refundTick': {
    en: 'Also give me my first month back',
    hi: 'मेरा पहला महीना भी वापस कर दें',
  },
  'autopay.dialog.keep': { en: 'Keep autopay', hi: 'ऑटोपे चालू रखें' },
  'autopay.dialog.keepSetup': { en: 'Keep setup', hi: 'सेटअप रखें' },
  'autopay.dialog.saving': { en: 'Stopping…', hi: 'बंद हो रहा है…' },
  // Only said when the server itself answered "Razorpay did not answer, nothing changed".
  'autopay.dialog.failed': {
    en: 'Not stopped. The payment service did not answer. Nothing has changed. Please try again in a minute.',
    hi: 'बंद नहीं हुआ। पेमेंट सर्विस से जवाब नहीं आया। कुछ नहीं बदला। कृपया एक मिनट बाद फिर कोशिश करें।',
  },
  // The server said online payments are switched off: it touched nothing.
  'autopay.dialog.notConfigured': {
    en: 'Not stopped. Online payment is switched off right now. Nothing has changed. Please try again later.',
    hi: 'बंद नहीं हुआ। ऑनलाइन भुगतान अभी बंद है। कुछ नहीं बदला। कृपया बाद में फिर कोशिश करें।',
  },
  // The payment service answered, and refused: the server touched nothing.
  'autopay.dialog.refused': {
    en: 'Not stopped. The payment service refused it. Nothing has changed. Please try again in a minute.',
    hi: 'बंद नहीं हुआ। पेमेंट सर्विस ने मना कर दिया। कुछ नहीं बदला। कृपया एक मिनट बाद फिर कोशिश करें।',
  },
  // Any other refusal the server itself gave (too many tries, a bad request): it touched nothing.
  'autopay.dialog.notStopped': {
    en: 'Not stopped. Nothing has changed. Please try again in a minute.',
    hi: 'बंद नहीं हुआ। कुछ नहीं बदला। कृपया एक मिनट बाद फिर कोशिश करें।',
  },
  // The answer never came (a slow link, a timeout): it may or may not have stopped.
  'autopay.dialog.unconfirmed': {
    en: 'We could not confirm. Autopay may already be stopped. The screen will show how it stands now.',
    hi: 'जवाब नहीं मिल पाया। हो सकता है ऑटोपे बंद हो गया हो। स्क्रीन पर अभी की हालत दिखेगी।',
  },

  // After the server has answered, and only then.
  'autopay.toast.stopped': {
    en: 'Autopay stopped. No more money will be taken.',
    hi: 'ऑटोपे बंद हो गया। अब पैसे नहीं कटेंगे।',
  },
  'autopay.toast.alreadyOff': { en: 'Autopay is already off.', hi: 'ऑटोपे पहले से बंद है।' },
  // The refund tick was ticked, and there was no autopay left to stop: the ask did not
  // go anywhere, so say how to make it.
  'autopay.toast.alreadyOffRefund': {
    en: 'Autopay was already off. To get your first month back, ask us in chat.',
    hi: 'ऑटोपे पहले से बंद था। पहला महीना वापस पाने के लिए चैट में हमसे कहिए।',
  },

  // The screen once it is off.
  'autopay.off.title': { en: 'Autopay is off', hi: 'ऑटोपे बंद है' },
  'autopay.off.body': {
    en: 'Dealer Kavach works till {date}. Nothing will be taken automatically.',
    hi: 'डीलर कवच {date} तक चलेगा। पैसे अपने-आप नहीं कटेंगे।',
  },
  'autopay.off.bodyNoDate': {
    en: 'Nothing will be taken automatically.',
    hi: 'पैसे अपने-आप नहीं कटेंगे।',
  },
  // After a stop that also asked for the first month back, and under the tick while it is
  // ticked. The refund never depends on the call.
  'autopay.off.refundAsked': {
    en: 'We will refund your first month. Our team will call you about it.',
    hi: 'हम आपके पहले महीने का पैसा लौटा देंगे। हमारी टीम इस बारे में आपको कॉल करेगी।',
  },
  // On the card while autopay is running: the last day already paid for.
  'autopay.paidTill': {
    en: 'Services paid till {date}',
    hi: 'डीलर कवच {date} तक चलेगा',
  },
  'autopay.off.stopService': {
    en: 'Want to stop Dealer Kavach itself? Tell us in chat.',
    hi: 'डीलर कवच ही बंद करना है? चैट में बताइए।',
  },

  // The other screens.
  // The Help row and the Payments card when the status would not load: they still
  // lead to the Autopay screen, which has its own Try again.
  'autopay.sub.unknown': {
    en: 'Could not load just now. Tap to open.',
    hi: 'अभी लोड नहीं हुआ। खोलने के लिए छुएँ।',
  },
  'autopay.loadFailedTitle': {
    en: "We couldn't load your autopay",
    hi: 'आपका ऑटोपे लोड नहीं हुआ',
  },
  'autopay.noneTitle': {
    en: 'Autopay is not on for this pump',
    hi: 'इस पंप पर ऑटोपे चालू नहीं है',
  },
  'autopay.ownerOnlyTitle': {
    en: 'Only the owner can change autopay',
    hi: 'ऑटोपे सिर्फ़ मालिक बदल सकते हैं',
  },

  // ── one person, several outlets ──────────────────────────────────────────
  // The dealer's own word is "pump"; the chip shows the pump's code (15E).
  'outlets.chipLabel': {
    en: 'Pump {code}. Tap to switch pump',
    hi: 'पंप {code}। पंप बदलने के लिए दबाइए',
  },
  'outlets.title': { en: 'Your pumps', hi: 'आपके पंप' },
  'outlets.switchRow': { en: 'Switch pump', hi: 'पंप बदलें' },
  'outlets.switchRowDesc': { en: 'You are in {code} now', hi: 'अभी आप {code} में हैं' },
  'outlets.here': { en: 'You are here', hi: 'अभी आप यहीं हैं' },
  'outlets.opening': { en: 'Opening {code}…', hi: '{code} खुल रहा है…' },
  'outlets.loading': { en: 'Loading your pumps…', hi: 'आपके पंप आ रहे हैं…' },
  'outlets.failed': {
    en: "Couldn't switch pump. Check your network and try again.",
    hi: 'पंप बदला नहीं जा सका। नेटवर्क जांचकर फिर कोशिश कीजिए।',
  },
  'outlets.unavailable': {
    en: 'That pump is not active right now. Please write to the MDG team in chat.',
    hi: 'यह पंप अभी चालू नहीं है। कृपया चैट में MDG टीम को लिखिए।',
  },
  /* ── Settings → IDs & passwords (the owner's logins page) ─────────────── */
  'logins.title': { en: 'IDs & passwords', hi: 'आईडी और पासवर्ड' },
  'logins.rowDesc': {
    en: 'Your portal logins, and what they were before',
    hi: 'आपके पोर्टल के लॉगिन और उनका पुराना रिकॉर्ड',
  },
  'logins.intro': {
    en: 'These are the logins MDG uses on the portals for you. Only you can see this page.',
    hi: 'इन लॉगिन से MDG आपके लिए पोर्टल चलाती है। यह पेज सिर्फ़ आप देख सकते हैं।',
  },
  'logins.safe': {
    en: 'Do not share these with anyone. If you change a password on a portal, put the new one here too.',
    hi: 'इन्हें किसी को न बताएं। पोर्टल पर पासवर्ड बदलें तो नया पासवर्ड यहां भी डाल दें।',
  },
  'logins.empty': { en: 'No logins yet', hi: 'अभी कोई लॉगिन नहीं' },
  'logins.emptyDesc': {
    en: 'When MDG needs a login from you, it asks in the chat, and it will show up here.',
    hi: 'MDG को आपसे कोई लॉगिन चाहिए होगा तो वह चैट में पूछेगी, और वह यहां दिखेगा।',
  },
  'logins.status.missing': { en: 'Not added yet', hi: 'अभी नहीं डाला' },
  'logins.show': { en: 'Show', hi: 'दिखाएं' },
  'logins.hide': { en: 'Hide', hi: 'छुपाएं' },
  'logins.showFor': { en: 'Show password: {name}', hi: 'पासवर्ड दिखाएं: {name}' },
  'logins.hideFor': { en: 'Hide password: {name}', hi: 'पासवर्ड छुपाएं: {name}' },
  'logins.copyIdFor': { en: 'Copy ID: {name}', hi: 'आईडी कॉपी करें: {name}' },
  'logins.copyPasswordFor': { en: 'Copy password: {name}', hi: 'पासवर्ड कॉपी करें: {name}' },
  'logins.copied': { en: 'Copied', hi: 'कॉपी हो गया' },
  'logins.copyFailed': { en: "Couldn't copy", hi: 'कॉपी नहीं हो सका' },
  'logins.showFailed': { en: "Couldn't show it. Try again.", hi: 'दिखा नहीं सके। फिर कोशिश करें।' },
  'logins.opening': { en: 'Opening…', hi: 'खुल रहा है…' },
  'logins.savedLine': { en: 'Saved {when}', hi: 'सेव किया: {when}' },
  'logins.by.you': { en: 'by you', hi: 'आपने' },
  'logins.by.mdg': { en: 'by MDG team', hi: 'MDG टीम ने' },
  'logins.by.owner': { en: 'by {name}', hi: '{name} ने' },
  'logins.by.otherOwner': { en: 'by another owner', hi: 'दूसरे मालिक ने' },
  'logins.by.reset': { en: 'with "Forgot password?"', hi: '"पासवर्ड भूल गए?" से' },
  'logins.history': { en: 'History ({n})', hi: 'पुराना रिकॉर्ड ({n})' },
  'logins.historyHide': { en: 'Hide history', hi: 'रिकॉर्ड छुपाएं' },
  'logins.h.first': { en: 'Added', hi: 'डाला गया' },
  'logins.h.id': { en: 'ID changed', hi: 'आईडी बदली' },
  'logins.h.password': { en: 'Password changed', hi: 'पासवर्ड बदला' },
  'logins.h.both': { en: 'ID and password changed', hi: 'आईडी और पासवर्ड बदले' },
  'logins.h.removed': { en: 'Removed', hi: 'हटाया गया' },
  'logins.h.was': { en: 'before: {id}', hi: 'पहले: {id}' },
  'logins.h.now': { en: 'Now', hi: 'अभी' },
  'logins.missingLead': {
    en: 'Type it here so MDG can use it.',
    hi: 'यहां डालें ताकि MDG इसे इस्तेमाल कर सके।',
  },
  'logins.refusedLead': {
    en: '{name} did not accept this password. Type the new one.',
    hi: '{name} ने यह पासवर्ड नहीं माना। नया पासवर्ड डालें।',
  },
  'logins.changeLead': {
    en: 'Change what is different, then Save.',
    hi: 'जो अलग है उसे बदलें, फिर सेव करें।',
  },
  'logins.notNeeded': {
    en: 'MDG is not using this one for you right now.',
    hi: 'अभी MDG आपके लिए इसका इस्तेमाल नहीं कर रही।',
  },
  'logins.add': { en: 'Add it', hi: 'डालें' },
  'logins.savedToast': { en: 'Saved', hi: 'सेव हो गया' },
  // The complaint box (ADR 0052): the words around the buttons. What each question,
  // summary row and step says comes from the server in every language.
  'chat.complaintsTitle': { en: 'Complaint', hi: 'शिकायत' },
  'chat.complaintsFile': { en: 'File complaint', hi: 'शिकायत दर्ज करें' },
  'chat.complaintsChange': { en: 'Change', hi: 'बदलें' },
  'chat.complaintsLeave': { en: 'Leave it', hi: 'रहने दें' },
  'chat.complaintsDone': { en: 'Done', hi: 'हो गया' },
  'chat.complaintsSend': { en: 'Send', hi: 'भेजें' },
  'chat.complaintsNumberHint': { en: 'Type a number', hi: 'नंबर लिखें' },
  'chat.complaintsTextHint': { en: 'Write here', hi: 'यहाँ लिखें' },
  'chat.complaintsFiling': { en: 'Filing your complaint. This takes a minute.', hi: 'शिकायत दर्ज हो रही है। एक मिनट लगेगा।' },
  'chat.complaintsAcknowledging': { en: 'Telling IndianOil. One moment.', hi: 'इंडियन ऑयल को बताया जा रहा है। ज़रा रुकिए।' },
  'chat.complaintsNumber': { en: 'Complaint number {number}', hi: 'शिकायत नंबर {number}' },
  'chat.complaintsEngineer': { en: 'Engineer', hi: 'इंजीनियर' },
  'chat.complaintsEta': { en: 'Will come within {hours} hours', hi: '{hours} घंटे के अंदर आएगा' },
  'chat.complaintsCheckNow': { en: 'Check now', hi: 'अभी देखें' },
  'chat.complaintsAckQuestion': { en: 'Is it working now?', hi: 'क्या अब ठीक चल रहा है?' },
  'chat.complaintsYesFixed': { en: 'Yes, it\'s fixed', hi: 'हाँ, ठीक हो गया' },
  'chat.complaintsNotFixed': { en: 'No, still not working', hi: 'नहीं, अभी भी ख़राब है' },
  'chat.complaintsStepsLabel': { en: 'Where your complaint stands', hi: 'आपकी शिकायत कहाँ तक पहुँची' },
  'chat.complaintsStepFailed': { en: 'Stopped', hi: 'रुक गया' },
  // The e-mail to the card machine company (ADR 0052): the card the dealer copies from.
  'chat.complaintsMailTitle': { en: 'E-mail to send', hi: 'भेजने वाला ई-मेल' },
  'chat.complaintsMailTo': { en: 'To', hi: 'किसको' },
  'chat.complaintsMailSubject': { en: 'Subject', hi: 'विषय' },
  'chat.complaintsMailBody': { en: 'Message', hi: 'मैसेज' },
  'chat.complaintsMailAttach': { en: 'Attach', hi: 'साथ में लगाएँ' },
  'chat.complaintsMailCopy': { en: 'Copy', hi: 'कॉपी' },
  'chat.complaintsMailCopied': { en: 'Copied', hi: 'कॉपी हो गया' },
  'chat.complaintsMailGmail': { en: 'Open in Gmail', hi: 'Gmail में खोलें' },
  'chat.complaintsMailApp': { en: 'Open mail app', hi: 'मेल ऐप खोलें' },
  'chat.complaintsMailSentByMdg': { en: 'E-mail sent by MDG to {to}', hi: 'MDG ने ई-मेल भेजा: {to}' },
  'chat.complaintsMailCopyTo': { en: 'copy to {cc}', hi: 'कॉपी: {cc}' },
  'chat.complaintsPickDay': { en: 'Pick the day', hi: 'दिन चुनें' },
  'chat.workPermitLabel': { en: 'Work permit', hi: 'वर्क परमिट' },
  'chat.workPermitIssue': { en: 'Issue the permit', hi: 'परमिट बनाइए' },
  'chat.workPermitChange': { en: 'Change something', hi: 'बदलना है' },
  'chat.workPermitLeave': { en: 'Leave it', hi: 'रहने दीजिए' },
  'chat.workPermitCancel': { en: 'Cancel this permit', hi: 'परमिट रद्द करें' },
  'chat.workPermitCancelAsk': {
    en: 'Cancel this permit? It is closed on SDMS as cancelled, and the engineer must not start the work.',
    hi: 'यह परमिट रद्द करें? SDMS पर यह रद्द होकर बंद हो जाएगा, और इंजीनियर काम शुरू न करे।',
  },
  'chat.workPermitCancelYes': { en: 'Yes, cancel the permit', hi: 'हाँ, परमिट रद्द करें' },
  'chat.workPermitSend': { en: 'Send', hi: 'भेजें' },
  'chat.workPermitNumberHint': { en: 'Type a number', hi: 'नंबर लिखें' },
  'chat.workPermitTextHint': { en: 'Write here', hi: 'यहाँ लिखें' },
  'chat.workPermitPickDay': { en: 'Pick the day', hi: 'दिन चुनें' },
  'chat.workPermitPhotoTake': { en: 'Take or choose a photo', hi: 'फ़ोटो लीजिए या चुनिए' },
  'chat.workPermitPhotoReplace': { en: 'Choose another photo', hi: 'दूसरी फ़ोटो चुनिए' },
  'chat.workPermitPhotoPreview': { en: 'The photo you picked', hi: 'आपकी चुनी हुई फ़ोटो' },
  'chat.workPermitUploading': { en: 'Sending the photo', hi: 'फ़ोटो भेजी जा रही है' },
  'chat.workPermitTooBig': { en: 'This photo is too big. Please take it again.', hi: 'यह फ़ोटो बहुत बड़ी है। दोबारा खींचिए।' },
  'chat.workPermitBadType': { en: 'Please send a photo, not another kind of file.', hi: 'कृपया फ़ोटो भेजिए, कोई और फ़ाइल नहीं।' },
  'chat.workPermitVideo': { en: 'Watch the video', hi: 'वीडियो देखिए' },
  'chat.workPermitLookingUp': { en: 'Checking the details. One moment.', hi: 'जानकारी देखी जा रही है। ज़रा रुकिए।' },
  'chat.workPermitIssuing': { en: 'Making your permit. This takes a few minutes.', hi: 'आपका परमिट बन रहा है। कुछ मिनट लगेंगे।' },
  'chat.workPermitClosing': { en: 'Closing the permit. One moment.', hi: 'परमिट बंद किया जा रहा है। ज़रा रुकिए।' },
  'chat.workPermitNumberLabel': { en: 'Permit number', hi: 'परमिट नंबर' },
  'chat.workPermitValidTill': { en: 'Valid till {when}', hi: '{when} तक चलेगा' },
  'chat.workPermitViewPdf': { en: 'View the permit PDF', hi: 'परमिट PDF देखिए' },
  'chat.workPermitViewLetter': { en: 'View the letter', hi: 'पत्र देखिए' },
  'chat.workPermitPdfTitle': { en: 'Work permit', hi: 'वर्क परमिट' },
  'chat.workPermitLetterTitle': { en: 'Letter', hi: 'पत्र' },
  'chat.workPermitFileFailed': { en: 'Could not open the file. Please try again.', hi: 'फ़ाइल नहीं खुल सकी। कृपया फिर कोशिश कीजिए।' },
  'chat.workPermitDoneQuestion': { en: 'Is the work finished?', hi: 'काम हो गया?' },
  'chat.workPermitYesDone': { en: 'Yes, the work is done', hi: 'हाँ, काम हो गया' },
  'chat.workPermitMoreTime': { en: 'No, more time is needed', hi: 'नहीं, और समय चाहिए' },

  /* ── Darpan: the form that collects consenting people's names and mobile numbers ── */
  'common.loadingShort': { en: 'Loading', hi: 'लोड हो रहा है' },
  'darpan.title': { en: 'Add consenting people', hi: 'सहमति देने वाले लोगों को जोड़िए' },
  'darpan.uniqueMobile': {
    en: 'A mobile number can be used only once for this outlet.',
    hi: 'एक मोबाइल नंबर इस आउटलेट के लिए सिर्फ़ एक बार इस्तेमाल हो सकता है।',
  },
  'darpan.name': { en: 'Name', hi: 'नाम' },
  'darpan.namePlaceholder': { en: 'Full name', hi: 'पूरा नाम' },
  'darpan.nameN': { en: 'Name {n}', hi: 'नाम {n}' },
  'darpan.mobile': { en: 'Mobile number', hi: 'मोबाइल नंबर' },
  'darpan.mobilePlaceholder': { en: '10-digit number', hi: '10 अंकों का नंबर' },
  'darpan.mobileN': { en: 'Mobile number {n}', hi: 'मोबाइल नंबर {n}' },
  'darpan.removeN': { en: 'Remove person {n}', hi: 'व्यक्ति {n} को हटाइए' },
  'darpan.addAnother': { en: 'Add another', hi: 'एक और जोड़िए' },
  'darpan.send': { en: 'Send entries', hi: 'एंट्री भेजिए' },
  'darpan.sent': {
    en: 'Entries sent. MDG will submit up to today’s limit and carry the rest forward.',
    hi: 'एंट्री भेज दी गई हैं। MDG आज की सीमा तक जमा करेगा और बाक़ी आगे बढ़ा देगा।',
  },

  /* ── New Pump Guide (ADR 0058): its own file, see i18n.planner.ts ───── */
  ...plannerMessages,

  /* ── The server's plain-English refusals in seven flows: see i18n.refusals.ts ── */
  ...refusalMessages,
} satisfies Record<string, LangMessage>;

/** Every catalog key. Passing anything else to `t()` is a compile error. */
export type MessageKey = keyof typeof messages;

/** Interpolation variables for `{placeholder}` substitution. */
export type TVars = Record<string, string | number>;

/** The translate function returned by `useT()`. */
export type TFunction = (key: MessageKey, vars?: TVars) => string;

function interpolate(template: string, vars?: TVars, isolate = false): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    if (value === undefined) return match;
    // In a right-to-left sentence (Urdu) a value such as an outlet code "15E", an amount or a date is wrapped in
    // Unicode isolates (FSI ... PDI) so it keeps its own order and cannot shuffle the words around it.
    // A figure inside the value ("24 نومبر, 3:16 pm") is isolated again, left to right, by `rtlReady`. An e-mail
    // address or a link is isolated whole and left as it is: marks inside it would travel with a copy.
    const text = String(value);
    if (!isolate) return text;
    return `\u2068${/@|https?:\/\/|www\./i.test(text) ? text : rtlReady(text)}\u2069`;
  });
}

/** One language's catalog: every key a language has been written for; the rest reads its fallback. */
export type PartialCatalog = Readonly<Partial<Record<MessageKey, string>>>;

/**
 * Catalogs held in memory. Hinglish is always there (a base language, in the main bundle); every
 * other language arrives through `loadCatalog` and is read synchronously from here.
 */
const CATALOGS = new Map<Lang, PartialCatalog>([['hl', hl]]);

/** A language's chunk, found by file name: `./i18n.<code>.ts`, any two-letter code except Hinglish. */
const CATALOG_FILES = import.meta.glob<Record<string, unknown>>(['./i18n.??.ts', '!./i18n.hl.ts']);
/** A language's words overlay, found by file name: `shared/src/words/<code>.ts`. */
const WORDS_FILES = import.meta.glob<{ words?: WordsTable }>('../../shared/src/words/??.ts');

/** Bumped each time a catalog or overlay arrives, so `useT` re-reads and the screen redraws. */
interface CatalogState {
  version: number;
}
const useCatalogStore = create<CatalogState>(() => ({ version: 0 }));

function bump(): void {
  useCatalogStore.setState((s) => ({ version: s.version + 1 }));
}

/** Install a catalog (tests, and `loadCatalog`). */
export function registerCatalog(lang: Lang, catalog: PartialCatalog): void {
  CATALOGS.set(lang, catalog);
  bump();
}

/** True when `lang` can be read from memory right now (a base language, or a loaded chunk). */
export function isCatalogLoaded(lang: Lang): boolean {
  return isBaseLang(lang) || CATALOGS.has(lang);
}

const pending = new Map<Lang, Promise<void>>();

/**
 * Bring a language's screen words and its overlay lines into memory. Resolves when both are
 * there; never rejects — a chunk that cannot be fetched leaves that language reading English,
 * and the next call tries again. A base language resolves at once.
 */
export function loadCatalog(lang: Lang): Promise<void> {
  if (isBaseLang(lang) && lang !== 'hl') return Promise.resolve();
  if (CATALOGS.has(lang) && (lang === 'hl' || WORDS_DONE.has(lang))) return Promise.resolve();
  const running = pending.get(lang);
  if (running) return running;
  const job = (async () => {
    const catalogLoader = CATALOG_FILES[`./i18n.${lang}.ts`];
    const wordsLoader = WORDS_FILES[`../../shared/src/words/${lang}.ts`];
    const [catalogModule, wordsModule] = await Promise.all([
      catalogLoader ? catalogLoader().catch(() => null) : Promise.resolve(null),
      wordsLoader ? wordsLoader().catch(() => null) : Promise.resolve(null),
    ]);
    const table = (catalogModule?.[lang] ?? catalogModule?.default) as PartialCatalog | undefined;
    if (table && typeof table === 'object') CATALOGS.set(lang, table);
    else if (!catalogLoader) CATALOGS.set(lang, {});
    if (wordsModule?.words) registerWords(lang, wordsModule.words);
    if (catalogModule || !catalogLoader) WORDS_DONE.add(lang);
    bump();
  })().finally(() => pending.delete(lang));
  pending.set(lang, job);
  return job;
}
const WORDS_DONE = new Set<Lang>();

/** Load every language that has a file (tests, `lang:check`). */
export async function loadAllCatalogs(): Promise<void> {
  const codes = Object.keys(CATALOG_FILES).map((f) => f.slice(7, 9) as Lang);
  await Promise.all(codes.map((c) => loadCatalog(c)));
}

/** The codes that have a catalog file (for `lang:check`). */
export function catalogLangs(): Lang[] {
  return ['hl', ...Object.keys(CATALOG_FILES).map((f) => f.slice(7, 9) as Lang)];
}

/** What is in memory for a language right now (for `lang:check` and tests). */
export function catalogOf(lang: Lang): PartialCatalog | undefined {
  return CATALOGS.get(lang);
}

/** The words for a key in `lang`: its own, else along the language's fallback to English. */
function textFor(lang: Lang, key: MessageKey): string {
  let at: Lang | null = lang;
  for (let i = 0; at && i < 8; i++) {
    if (at === 'hi' || at === 'en') return messages[key][at];
    const text = CATALOGS.get(at)?.[key];
    if (text) return text;
    at = DEALER_LANGUAGES[at].fallback;
  }
  return messages[key].en;
}

/**
 * Whether `lang` has a line of its own for the key (its own catalog entry; Hindi, English and Hinglish
 * always do), as opposed to reading the English by fallback.
 */
export function hasOwnLine(lang: Lang, key: MessageKey): boolean {
  if (lang === 'hi' || lang === 'en') return true;
  return Boolean(CATALOGS.get(lang)?.[key]);
}

/** Translate a catalog key for an explicit language (use outside React). */
export function translate(lang: Lang, key: MessageKey, vars?: TVars): string {
  return interpolate(textFor(lang, key), vars, isRtl(lang));
}

/**
 * Choose between already-authored strings — for two-language DATA fields
 * (`labelEn`/`labelHi`). A third language reads the one of the two its fallback
 * reaches: Hinglish shares English's letters, so it reads the English label.
 * An Odia reader gets `or` when the data has an Odia sibling (`labelOr`). Every language
 * with a words overlay reads the line written for the English text, else the English,
 * exactly as the language's `fallback` says.
 */
export function pick(lang: Lang, en: string, hi: string, or?: string): string {
  if (lang === 'or' && or !== undefined && or !== '') return or;
  const overlaid = overlayWord(lang, en);
  if (overlaid !== undefined) return overlaid;
  return baseLangOf(lang) === 'hi' ? hi : en;
}

/** The `Intl` locale for dates and numbers in `lang`. */
export function localeOf(lang: Lang): string {
  return DEALER_LANGUAGES[lang].locale;
}

/** Read the current language reactively (for `pick()` at call sites). */
export function useLang(): Lang {
  return useLangStore((s) => s.lang);
}

/**
 * The primary hook: returns a stable `t(key, vars?)` bound to the current
 * language. Re-renders when the language changes.
 */
export function useT(): TFunction {
  const lang = useLangStore((s) => s.lang);
  // A catalog that arrives after the first paint redraws the screen in the right words.
  const version = useCatalogStore((s) => s.version);
  return React.useCallback(
    (key: MessageKey, vars?: TVars) => translate(lang, key, vars),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` is the trigger, not an input
    [lang, version],
  );
}
