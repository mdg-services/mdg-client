/**
 * The words for the refusals the server sends in plain English, in the seven flows that used to show
 * them raw to the dealer: DSR month total, DU OTP, maintenance complaints, mock drill, work permits,
 * declarations and outlet details. The matching of each server sentence to its key is in
 * `refusals.ts`; the sentences themselves stay exactly as the server writes them (the English here
 * is the server's own text, so an English dealer reads the same line as before).
 *
 * Own file for the same reason as `i18n.planner.ts`: the words sit together, are spread into the
 * app's one catalog (`i18n.ts` → `messages`, `i18n.hl.ts` → `hl`), and a missing Hinglish line is
 * still a compile error there.
 */
import type { LangMessage } from './i18n';

export const refusalMessages = {
  /* ── Shared ─────────────────────────────────────────────────────────── */
  'err.outletInactive': {
    en: 'This outlet is not active any more.',
    hi: 'यह आउटलेट अब चालू नहीं है।',
  },
  'err.accountInactive': {
    en: 'This account is no longer active.',
    hi: 'यह अकाउंट अब चालू नहीं है।',
  },
  'err.photoNotYours': {
    en: 'That photo was not uploaded for this outlet. Send it again.',
    hi: 'यह फ़ोटो इस आउटलेट के लिए नहीं भेजी गई थी। इसे दोबारा भेजिए।',
  },
  'err.photoMissing': {
    en: 'The photo did not arrive. Send it again.',
    hi: 'फ़ोटो पहुँची नहीं। इसे दोबारा भेजिए।',
  },
  'err.reportChanged': {
    en: 'That report just changed. Try again.',
    hi: 'यह रिपोर्ट अभी बदल गई है। फिर से कोशिश कीजिए।',
  },

  /* ── DSR month total ────────────────────────────────────────────────── */
  'err.dsrMonthChanged': {
    en: 'There is nothing to fill now: the month has changed and the total covers the whole month.',
    hi: 'अभी भरने के लिए कुछ नहीं है: महीना बदल गया है और टोटल पूरे महीने का है।',
  },
  'err.dsrLitres': {
    en: '{fuel}: give the litres sold from the 1st to the {days}th, as a number from 0 to {max}.',
    hi: '{fuel}: 1 तारीख़ से {days} तारीख़ तक बेचे गए लीटर लिखिए, 0 से {max} के बीच की संख्या में।',
  },
  'err.dsrNotSaved': {
    en: 'The figure could not be saved to the DSR settings.',
    hi: 'यह आँकड़ा DSR की सेटिंग में सेव नहीं हो सका।',
  },

  /* ── DU OTP ─────────────────────────────────────────────────────────── */
  'err.duNothingPending': {
    en: 'That DU has nothing pending any more.',
    hi: 'इस DU पर अब कुछ बाक़ी नहीं है।',
  },
  'err.duSubmitting': {
    en: 'It is being submitted to IndianOil right now. Wait a minute.',
    hi: 'यह अभी IndianOil को भेजा जा रहा है। एक मिनट रुकिए।',
  },
  'err.duPressFirst': {
    en: 'Press “Do it for me” first.',
    hi: 'पहले “मेरे लिए कर दो” दबाइए।',
  },
  'err.duNonePending': {
    en: 'There is no DU OTP acknowledgement pending.',
    hi: 'DU OTP की कोई पावती अभी बाक़ी नहीं है।',
  },
  'err.duNoCertificate': {
    en: 'We have no calibration certificate for this outlet yet. Upload it, or fetch it from eMaaptaul.',
    hi: 'इस आउटलेट का कैलिब्रेशन सर्टिफ़िकेट अभी हमारे पास नहीं है। उसे अपलोड कीजिए, या eMaaptaul से निकालिए।',
  },
  'err.duMissing': {
    en: 'Something is still missing. Fill every step first.',
    hi: 'अभी कुछ बाक़ी है। पहले हर स्टेप भर दीजिए।',
  },
  'err.duUndated': {
    en: "The OTP date of event {id} could not be read from the portal, so the calibration date is unknown. MDG's team will look at it.",
    hi: 'इवेंट {id} की OTP तारीख़ पोर्टल से पढ़ी नहीं जा सकी, इसलिए कैलिब्रेशन की तारीख़ पता नहीं है। MDG की टीम इसे देखेगी।',
  },
  'err.duFileNotYours': {
    en: 'That file was not uploaded for this outlet. Upload it again.',
    hi: 'यह फ़ाइल इस आउटलेट के लिए अपलोड नहीं हुई थी। इसे दोबारा अपलोड कीजिए।',
  },
  'err.duUploadMissing': {
    en: 'The upload did not arrive. Upload the file again.',
    hi: 'अपलोड पहुँचा नहीं। फ़ाइल दोबारा अपलोड कीजिए।',
  },
  'err.duNotAttached': {
    en: 'The DU OTP acknowledgement service is not attached to this outlet.',
    hi: 'इस आउटलेट पर DU OTP पावती की सेवा लगी हुई नहीं है।',
  },
  'err.duPaused': {
    en: 'The DU OTP acknowledgement service is paused for this outlet.',
    hi: 'इस आउटलेट के लिए DU OTP पावती की सेवा अभी रुकी हुई है।',
  },

  /* ── Mock drill ─────────────────────────────────────────────────────── */
  'err.mdDayRange': {
    en: 'A drill can only be recorded for today or yesterday. Pick the day again.',
    hi: 'ड्रिल सिर्फ़ आज या कल की दर्ज हो सकती है। दिन फिर से चुनिए।',
  },
  'err.mdTooEarly': {
    en: 'It is too early to record a drill for today. Pick yesterday, or try again after 10 AM.',
    hi: 'आज की ड्रिल दर्ज करने के लिए अभी जल्दी है। कल चुनिए, या सुबह 10 बजे के बाद फिर कोशिश कीजिए।',
  },
  'err.mdPhotoBig': {
    en: 'That photo is larger than 5 MB, which IndianOil’s page does not take. Send a smaller one.',
    hi: 'यह फ़ोटो 5 MB से बड़ी है, जो IndianOil का पेज नहीं लेता। छोटी फ़ोटो भेजिए।',
  },
  'err.mdNotPicture': {
    en: 'That file is not a picture. Send a photo of the drill.',
    hi: 'यह फ़ाइल फ़ोटो नहीं है। ड्रिल की फ़ोटो भेजिए।',
  },
  'err.mdNotFormat': {
    en: 'That file is not a JPEG, PNG or WebP picture. Send a photo of the drill.',
    hi: 'यह फ़ाइल JPEG, PNG या WebP फ़ोटो नहीं है। ड्रिल की फ़ोटो भेजिए।',
  },
  'err.mdAlreadyOpen': {
    en: 'A mock drill report is already open for this outlet.',
    hi: 'इस आउटलेट की मॉक ड्रिल की एक रिपोर्ट पहले से खुली है।',
  },
  'err.mdNoneOpen': {
    en: 'There is no mock drill report open. Start one first.',
    hi: 'मॉक ड्रिल की कोई रिपोर्ट खुली नहीं है। पहले एक शुरू कीजिए।',
  },
  'err.mdNoneOpenShort': {
    en: 'There is no mock drill report open.',
    hi: 'मॉक ड्रिल की कोई रिपोर्ट खुली नहीं है।',
  },
  'err.mdFiling': {
    en: 'It is being filed on IndianOil’s portal right now. Wait a minute.',
    hi: 'यह अभी IndianOil के पोर्टल पर भरा जा रहा है। एक मिनट रुकिए।',
  },
  'err.mdAlreadySent': {
    en: 'That report has already been sent. It cannot be changed now.',
    hi: 'यह रिपोर्ट भेजी जा चुकी है। अब इसे बदला नहीं जा सकता।',
  },
  'err.mdBlocked': {
    en: "IndianOil already has a mock drill report waiting for the Field Officer's approval, so another cannot be filed yet. We are checking again; try in a few minutes.",
    hi: 'IndianOil के पास फ़ील्ड ऑफ़िसर की मंज़ूरी के इंतज़ार में एक मॉक ड्रिल रिपोर्ट पहले से है, इसलिए दूसरी अभी नहीं भरी जा सकती। हम फिर देख रहे हैं; कुछ मिनट बाद कोशिश कीजिए।',
  },
  'err.mdOff': {
    en: 'The mock drill service is not switched on for this outlet.',
    hi: 'इस आउटलेट पर मॉक ड्रिल की सेवा चालू नहीं है।',
  },
  'err.mdNotAttached': {
    en: 'The mock drill service is not attached to this outlet.',
    hi: 'इस आउटलेट पर मॉक ड्रिल की सेवा लगी हुई नहीं है।',
  },
  'err.mdPaused': {
    en: 'The mock drill service is paused for this outlet.',
    hi: 'इस आउटलेट के लिए मॉक ड्रिल की सेवा अभी रुकी हुई है।',
  },
  'err.mdNoApproved': {
    en: 'No mock drill has been approved for this outlet yet. Start a new one.',
    hi: 'इस आउटलेट की कोई मॉक ड्रिल अभी मंज़ूर नहीं हुई है। नई शुरू कीजिए।',
  },
  'err.mdReusesDrill': {
    en: 'This report reuses the last drill. Choose “A new kind of drill” to pick another emergency.',
    hi: 'यह रिपोर्ट पिछली ड्रिल को ही दोहरा रही है। दूसरी इमरजेंसी चुनने के लिए “नई तरह की ड्रिल” चुनिए।',
  },
  'err.mdReusesPhotos': {
    en: 'This report reuses the last drill’s photos. Choose “A new kind of drill” to send new ones.',
    hi: 'यह रिपोर्ट पिछली ड्रिल की फ़ोटो ही लगा रही है। नई फ़ोटो भेजने के लिए “नई तरह की ड्रिल” चुनिए।',
  },
  'err.mdPickEmergency': {
    en: 'Pick which emergency you practised first.',
    hi: 'पहले चुनिए कि आपने कौन-सी इमरजेंसी की ड्रिल की।',
  },
  'err.mdBothPhotos': {
    en: 'Send both photos of the drill first ({n} are needed).',
    hi: 'पहले ड्रिल की दोनों फ़ोटो भेजिए ({n} चाहिए)।',
  },
  'err.mdSayDay': {
    en: 'Say which day you did the drill first (today or yesterday).',
    hi: 'पहले बताइए कि ड्रिल किस दिन की थी (आज या कल)।',
  },
  'err.mdNeedScenario': {
    en: 'The scenario and both photos are needed first.',
    hi: 'पहले इमरजेंसी और दोनों फ़ोटो चाहिए।',
  },
  'err.mdApprovedGone': {
    en: 'The approved drill is gone. Start a new one.',
    hi: 'मंज़ूर हुई ड्रिल अब नहीं मिल रही। नई शुरू कीजिए।',
  },
  'err.noStepBefore': {
    en: 'There is no step before this one.',
    hi: 'इससे पहले कोई स्टेप नहीं है।',
  },

  /* ── Declarations (the ones the box did not already have) ───────────── */
  'err.declOldPhoto': {
    en: 'One of the photos is from an earlier day. Please take both photos again today, or tap “Use the same photos”.',
    hi: 'एक फ़ोटो पिछले दिन की है। कृपया आज दोनों फ़ोटो फिर से खींचकर भेजिए, या “यही फ़ोटो फिर से लगाइए” दबाइए।',
  },
  'err.declNoLast': {
    en: 'There are no photos from last time to use. Please send new photos.',
    hi: 'पिछली बार की फ़ोटो नहीं मिली। कृपया नई फ़ोटो भेजिए।',
  },
  'err.declLastGone': {
    en: 'The photos from last time are gone. Please send new photos.',
    hi: 'पिछली बार की फ़ोटो अब हमारे पास नहीं हैं। कृपया नई फ़ोटो भेजिए।',
  },
  'err.declNotJpeg': {
    en: 'That file is not a JPEG picture, and IndianOil’s page only takes JPEG. Take a photo of the washroom with the camera and send it.',
    hi: 'यह फ़ाइल JPEG फ़ोटो नहीं है, और IndianOil का पेज सिर्फ़ JPEG लेता है। कैमरे से वॉशरूम की फ़ोटो खींचकर भेजिए।',
  },
  'err.declPhotoBig': {
    en: 'That photo is larger than 500 KB, which IndianOil’s page does not take. Send a smaller one, or take it again with the camera.',
    hi: 'यह फ़ोटो 500 KB से बड़ी है, जो IndianOil का पेज नहीं लेता। छोटी फ़ोटो भेजिए, या कैमरे से दोबारा खींचिए।',
  },

  /* ── Work permits ───────────────────────────────────────────────────── */
  'err.wpGone': {
    en: 'That work permit is not here',
    hi: 'यह वर्क परमिट यहाँ नहीं है।',
  },
  'err.wpNotNow': {
    en: 'MDG cannot issue work permits for this pump right now (the service is paused or the SDMS login is not working). Please issue it on SDMS yourself, or ask MDG’s team in this chat.',
    hi: 'MDG अभी इस पंप के लिए वर्क परमिट नहीं निकाल सकता (सेवा रुकी है या SDMS का लॉगिन नहीं चल रहा)। कृपया SDMS पर खुद निकाल लीजिए, या इस चैट में MDG की टीम से पूछिए।',
  },
  'err.wpAnotherOpen': {
    en: 'Finish the permit you are already filling in first.',
    hi: 'पहले वह परमिट पूरा कीजिए जो आप पहले से भर रहे हैं।',
  },
  'err.wpAnswerFailed': {
    en: 'That answer did not work. Please try again.',
    hi: 'यह जवाब नहीं चला। कृपया फिर से कोशिश कीजिए।',
  },
  'err.wpNoFile': {
    en: 'No such file',
    hi: 'ऐसी कोई फ़ाइल नहीं है।',
  },

  /* ── Maintenance complaints ─────────────────────────────────────────── */
  'err.cmNone': {
    en: 'No such complaint',
    hi: 'ऐसी कोई शिकायत नहीं है।',
  },
  'err.cmNotYours': {
    en: 'This one is not yours to answer',
    hi: 'इसका जवाब देना आपके हाथ में नहीं है।',
  },
  'err.cmNotChoice': {
    en: 'That is not one of the choices',
    hi: 'यह दिए गए विकल्पों में से नहीं है।',
  },
  'err.cmTellWrong': {
    en: 'Tell me what is still wrong',
    hi: 'बताइए कि अब भी क्या ख़राब है।',
  },
  'err.cmPickOne': {
    en: 'Pick one',
    hi: 'एक चुनिए।',
  },
  'err.cmNoFit': {
    en: 'That does not fit the question',
    hi: 'यह जवाब इस सवाल से मेल नहीं खाता।',
  },
  'err.cmPickButton': {
    en: 'Pick one of the buttons',
    hi: 'बटनों में से एक चुनिए।',
  },
  'err.cmNotInSummary': {
    en: 'That is not in the summary',
    hi: 'यह सारांश में नहीं है।',
  },
  'err.cmNotOnPortal': {
    en: 'It is not on the portal yet',
    hi: 'यह अभी पोर्टल पर नहीं चढ़ी है।',
  },
  'err.cmDayUnread': {
    en: 'I could not read that day',
    hi: 'मैं वह तारीख़ पढ़ नहीं पाया।',
  },
  'err.cmDayFuture': {
    en: 'That day has not come yet',
    hi: 'वह तारीख़ अभी आई नहीं है।',
  },

  /* ── Outlet details ─────────────────────────────────────────────────── */
  'err.odEmpty': {
    en: '"{name}" cannot be left empty. Pick an answer.',
    hi: '"{name}" खाली नहीं छोड़ सकते। एक जवाब चुनिए।',
  },
  'err.odPickState': {
    en: '"{name}" — pick a state from the list.',
    hi: '"{name}" — सूची में से राज्य चुनिए।',
  },
  'err.odPickChoice': {
    en: '"{name}" — pick one of the choices.',
    hi: '"{name}" — दिए गए विकल्पों में से एक चुनिए।',
  },
  'err.odWrite': {
    en: '"{name}" — write an answer.',
    hi: '"{name}" — जवाब लिखिए।',
  },
  'err.odTooLong': {
    en: '"{name}" — please keep it to {max} letters or fewer.',
    hi: '"{name}" — कृपया इसे {max} अक्षरों या उससे कम में रखिए।',
  },
  'err.odNumber': {
    en: '"{name}" — write a number.',
    hi: '"{name}" — संख्या लिखिए।',
  },
  'err.odTooSmall': {
    en: '"{name}" — the number cannot be less than {min}.',
    hi: '"{name}" — संख्या {min} से कम नहीं हो सकती।',
  },
  'err.odTooBig': {
    en: '"{name}" — the number cannot be more than {max}.',
    hi: '"{name}" — संख्या {max} से ज़्यादा नहीं हो सकती।',
  },
  'err.odYesNo': {
    en: '"{name}" — answer yes or no.',
    hi: '"{name}" — हाँ या ना में जवाब दीजिए।',
  },
  'err.odDate': {
    en: '"{name}" — pick a real date.',
    hi: '"{name}" — सही तारीख़ चुनिए।',
  },
  'err.odNotHere': {
    en: '"{name}" cannot be answered here.',
    hi: '"{name}" का जवाब यहाँ नहीं दिया जा सकता।',
  },
  'err.odGoneQuestion': {
    en: 'One of these questions is not on the form any more. Please open the form again.',
    hi: 'इनमें से एक सवाल अब फ़ॉर्म में नहीं है। कृपया फ़ॉर्म फिर से खोलिए।',
  },
} satisfies Record<string, LangMessage>;

type RefusalKey = keyof typeof refusalMessages;

/** Hinglish: Hindi in English letters, the same plain voice as the rest of `i18n.hl.ts`. */
export const refusalHl: Readonly<Record<RefusalKey, string>> = {
  'err.outletInactive': 'Yeh outlet ab chalu nahi hai.',
  'err.accountInactive': 'Yeh account ab chalu nahi hai.',
  'err.photoNotYours': 'Yeh photo is outlet ke liye nahi bheji gayi thi. Ise dobara bhejiye.',
  'err.photoMissing': 'Photo pahunchi nahi. Ise dobara bhejiye.',
  'err.reportChanged': 'Yeh report abhi badal gayi hai. Phir se koshish kijiye.',

  'err.dsrMonthChanged':
    'Abhi bharne ke liye kuch nahi hai: mahina badal gaya hai aur total poore mahine ka hai.',
  'err.dsrLitres':
    '{fuel}: 1 tareekh se {days} tareekh tak ki bikri litre mein likhiye, 0 se {max} ke beech ke number mein.',
  'err.dsrNotSaved': 'Yeh aankda DSR ki setting mein save nahi ho saka.',

  'err.duNothingPending': 'Is DU par ab kuch baaki nahi hai.',
  'err.duSubmitting': 'Yeh abhi IndianOil ko bheja ja raha hai. Ek minute rukiye.',
  'err.duPressFirst': 'Pehle “Mere liye kar do” dabaiye.',
  'err.duNonePending': 'DU OTP ki koi pavati abhi baaki nahi hai.',
  'err.duNoCertificate':
    'Is outlet ka calibration certificate abhi hamare paas nahi hai. Use upload kijiye, ya eMaaptaul se nikaliye.',
  'err.duMissing': 'Abhi kuch baaki hai. Pehle har step bhar dijiye.',
  'err.duUndated':
    'Event {id} ki OTP tareekh portal se padhi nahi ja saki, isliye calibration ki tareekh pata nahi hai. MDG ki team ise dekhegi.',
  'err.duFileNotYours': 'Yeh file is outlet ke liye upload nahi hui thi. Ise dobara upload kijiye.',
  'err.duUploadMissing': 'Upload pahuncha nahi. File dobara upload kijiye.',
  'err.duNotAttached': 'Is outlet par DU OTP pavati ki service lagi hui nahi hai.',
  'err.duPaused': 'Is outlet ke liye DU OTP pavati ki service abhi ruki hui hai.',

  'err.mdDayRange': 'Drill sirf aaj ya kal ki darj ho sakti hai. Din phir se chuniye.',
  'err.mdTooEarly':
    'Aaj ki drill darj karne ke liye abhi jaldi hai. Kal chuniye, ya subah 10 baje ke baad phir koshish kijiye.',
  'err.mdPhotoBig':
    'Yeh photo 5 MB se badi hai, jo IndianOil ka page nahi leta. Chhoti photo bhejiye.',
  'err.mdNotPicture': 'Yeh file photo nahi hai. Drill ki photo bhejiye.',
  'err.mdNotFormat': 'Yeh file JPEG, PNG ya WebP photo nahi hai. Drill ki photo bhejiye.',
  'err.mdAlreadyOpen': 'Is outlet ki mock drill ki ek report pehle se khuli hai.',
  'err.mdNoneOpen': 'Mock drill ki koi report khuli nahi hai. Pehle ek shuru kijiye.',
  'err.mdNoneOpenShort': 'Mock drill ki koi report khuli nahi hai.',
  'err.mdFiling': 'Yeh abhi IndianOil ke portal par bhari ja rahi hai. Ek minute rukiye.',
  'err.mdAlreadySent': 'Yeh report bheji ja chuki hai. Ab ise badla nahi ja sakta.',
  'err.mdBlocked':
    'IndianOil ke paas Field Officer ki manzoori ke intezaar mein ek mock drill report pehle se hai, isliye doosri abhi nahi bhari ja sakti. Hum phir dekh rahe hain; kuch minute baad koshish kijiye.',
  'err.mdOff': 'Is outlet par mock drill ki service chalu nahi hai.',
  'err.mdNotAttached': 'Is outlet par mock drill ki service lagi hui nahi hai.',
  'err.mdPaused': 'Is outlet ke liye mock drill ki service abhi ruki hui hai.',
  'err.mdNoApproved': 'Is outlet ki koi mock drill abhi manzoor nahi hui hai. Nayi shuru kijiye.',
  'err.mdReusesDrill':
    'Yeh report pichhli drill ko hi dohra rahi hai. Doosri emergency chunne ke liye “Nayi tarah ki drill” chuniye.',
  'err.mdReusesPhotos':
    'Yeh report pichhli drill ki photo hi laga rahi hai. Nayi photo bhejne ke liye “Nayi tarah ki drill” chuniye.',
  'err.mdPickEmergency': 'Pehle chuniye ki aapne kaun-si emergency ki drill ki.',
  'err.mdBothPhotos': 'Pehle drill ki dono photo bhejiye ({n} chahiye).',
  'err.mdSayDay': 'Pehle bataiye ki drill kis din ki thi (aaj ya kal).',
  'err.mdNeedScenario': 'Pehle emergency aur dono photo chahiye.',
  'err.mdApprovedGone': 'Manzoor hui drill ab nahi mil rahi. Nayi shuru kijiye.',
  'err.noStepBefore': 'Isse pehle koi step nahi hai.',

  'err.declOldPhoto':
    'Ek photo pichhle din ki hai. Kripya aaj dono photo phir se khinchkar bhejiye, ya “Yahi photo phir se lagaiye” dabaiye.',
  'err.declNoLast': 'Pichhli baar ki photo nahi mili. Kripya nayi photo bhejiye.',
  'err.declLastGone': 'Pichhli baar ki photo ab hamare paas nahi hain. Kripya nayi photo bhejiye.',
  'err.declNotJpeg':
    'Yeh file JPEG photo nahi hai, aur IndianOil ka page sirf JPEG leta hai. Camera se washroom ki photo khinchkar bhejiye.',
  'err.declPhotoBig':
    'Yeh photo 500 KB se badi hai, jo IndianOil ka page nahi leta. Chhoti photo bhejiye, ya camera se dobara khinchiye.',

  'err.wpGone': 'Yeh work permit yahan nahi hai.',
  'err.wpNotNow':
    'MDG abhi is pump ke liye work permit nahi nikal sakta (service ruki hai ya SDMS ka login nahi chal raha). Kripya SDMS par khud nikal lijiye, ya is chat mein MDG ki team se poochiye.',
  'err.wpAnotherOpen': 'Pehle woh permit poora kijiye jo aap pehle se bhar rahe hain.',
  'err.wpAnswerFailed': 'Yeh jawab nahi chala. Kripya phir se koshish kijiye.',
  'err.wpNoFile': 'Aisi koi file nahi hai.',

  'err.cmNone': 'Aisi koi shikayat nahi hai.',
  'err.cmNotYours': 'Iska jawab dena aapke haath mein nahi hai.',
  'err.cmNotChoice': 'Yeh diye gaye options mein se nahi hai.',
  'err.cmTellWrong': 'Bataiye ki ab bhi kya kharab hai.',
  'err.cmPickOne': 'Ek chuniye.',
  'err.cmNoFit': 'Yeh jawab is sawal se mel nahi khata.',
  'err.cmPickButton': 'Buttons mein se ek chuniye.',
  'err.cmNotInSummary': 'Yeh summary mein nahi hai.',
  'err.cmNotOnPortal': 'Yeh abhi portal par nahi chadhi hai.',
  'err.cmDayUnread': 'Main woh tareekh padh nahi paaya.',
  'err.cmDayFuture': 'Woh tareekh abhi aayi nahi hai.',

  'err.odEmpty': '"{name}" khali nahi chhod sakte. Ek jawab chuniye.',
  'err.odPickState': '"{name}" — list mein se state chuniye.',
  'err.odPickChoice': '"{name}" — diye gaye options mein se ek chuniye.',
  'err.odWrite': '"{name}" — jawab likhiye.',
  'err.odTooLong': '"{name}" — kripya ise {max} akshar ya usse kam mein rakhiye.',
  'err.odNumber': '"{name}" — number likhiye.',
  'err.odTooSmall': '"{name}" — number {min} se kam nahi ho sakta.',
  'err.odTooBig': '"{name}" — number {max} se zyada nahi ho sakta.',
  'err.odYesNo': '"{name}" — haan ya na mein jawab dijiye.',
  'err.odDate': '"{name}" — sahi tareekh chuniye.',
  'err.odNotHere': '"{name}" ka jawab yahan nahi diya ja sakta.',
  'err.odGoneQuestion':
    'Inmein se ek sawal ab form mein nahi hai. Kripya form phir se kholiye.',
};
