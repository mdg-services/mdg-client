import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Lang } from '@/store/lang';
import type { CalibrationClaimData, MockDrillData, PaperExpiryData } from '@dk/shared/types';

import { reportOf, signedPhoto } from './_paperwork.fixtures';
import { nozzleLine, view as claimView } from './calibration_claim';
import { view as drillView } from './mock_drill';
import { itemSentence, view as paperView } from './paper_expiry';

/**
 * What Hindi, Hinglish, English and Odia read on the papers-running-out, calibration-claim and mock-drill screens,
 * pinned over a spread of inputs (no reference, one nozzle against twelve, a paper or two, a drill with and without a
 * head count, a paper with a vehicle and without, a paper the portal named itself). These were written against the
 * code as it was before those screens asked the word tables for their sentences: they must stay green through that
 * change, because none of those four languages may read a different letter. The real word tables are loaded, as in the app.
 */
const FOUR: readonly Lang[] = ['hi', 'hl', 'en', 'or'];

// ── calibration claim ───────────────────────────────────────────────────────

const claim = (over: Partial<CalibrationClaimData> = {}): CalibrationClaimData => ({
  kind: 'calibration_claim',
  v: 1,
  financialYear: '2026-27',
  nozzleCount: 12,
  nozzlesIncluded: 12,
  totalAmount: 12600,
  amountPerNozzle: 1050,
  reference: '99120',
  filedAt: '2026-11-24T08:00:00.000Z',
  units: [
    { serial: 'DU-101', make: 'Gilbarco', nozzles: 4, included: true },
    { serial: 'DU-102', make: null, nozzles: 1, included: false },
  ],
  ...over,
});

const CLAIMS: Record<string, CalibrationClaimData> = {
  'twelve of twelve': claim(),
  'one of one': claim({ nozzleCount: 1, nozzlesIncluded: 1, totalAmount: 1050 }),
  'a large amount': claim({ totalAmount: 126000, amountPerNozzle: 10500 }),
  'ten of twelve': claim({ nozzlesIncluded: 10, totalAmount: 10500 }),
  'none of twelve': claim({ nozzlesIncluded: 0, totalAmount: 0 }),
  'a long reference': claim({ reference: '10234567' }),
  'no reference': claim({ reference: null }),
};

/** Each paragraph as drawn, markup included (the reference is a bold, select-all span inside its line); the small cards of single dispensers and photo frames are left out. */
function paragraphs(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('p'))
    .filter((p) => !p.closest('li') && !p.closest('figure'))
    .map((p) => p.outerHTML);
}

/** Lines of one text, for a snapshot that stays short. */
const oneLine = (text: string): string => text.replace(/\n/g, ' ⏎ ');

describe('calibration claim: Hindi, Hinglish, English and Odia read as they did', () => {
  afterEach(() => cleanup());

  it('the stub, the nozzle line, the headline, the share text and every paragraph of the sheet', () => {
    const out: Record<string, unknown> = {};
    for (const [name, data] of Object.entries(CLAIMS)) {
      for (const lang of FOUR) {
        const Overlay = claimView.Overlay;
        const { container, unmount } = render(<Overlay data={data} report={reportOf('calibration_claim')} lang={lang} />);
        out[`${name} / ${lang}`] = {
          nozzleLine: nozzleLine(data, lang),
          headline: claimView.headline(data, lang),
          share: oneLine(claimView.share(data, lang)),
          paragraphs: paragraphs(container),
        };
        unmount();
      }
    }
    expect(out).toMatchInlineSnapshot(`
      {
        "a large amount / en": {
          "headline": "Subsidy claim filed ₹1,26,000, 12 nozzles",
          "nozzleLine": "for 12 nozzles (₹10,500 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your calibration subsidy claim for 2026-27.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,26,000</bdi></p>",
            "<p class="sr-only">1,26,000 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 12 nozzles (₹10,500 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹1,26,000 ⏎ for 12 nozzles (₹10,500 each) ⏎ Filed 24 Nov ⏎ IndianOil reference 99120",
        },
        "a large amount / hi": {
          "headline": "सब्सिडी दावा जमा ₹1,26,000, 12 नोज़ल",
          "nozzleLine": "12 नोज़ल के लिए (हर नोज़ल ₹10,500)",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपका कैलिब्रेशन सब्सिडी का दावा 2026-27 के लिए जमा कर दिया है।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,26,000</bdi></p>",
            "<p class="sr-only">1,26,000 रुपये</p>",
            "<p class="mt-2 text-body text-text leading-[1.7]">12 नोज़ल के लिए (हर नोज़ल ₹10,500)</p>",
            "<p class="text-body text-text leading-[1.7] ">IndianOil रेफरेंस: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "कैलिब्रेशन सब्सिडी दावा 2026-27: ₹1,26,000 ⏎ 12 नोज़ल के लिए (हर नोज़ल ₹10,500) ⏎ जमा: 24 नवंबर ⏎ IndianOil रेफरेंस: 99120",
        },
        "a large amount / hl": {
          "headline": "Subsidy claim jama ₹1,26,000, 12 nozzle",
          "nozzleLine": "12 nozzle ke liye (har nozzle ₹10,500)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapka calibration subsidy ka claim 2026-27 ke liye jama kar diya hai.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,26,000</bdi></p>",
            "<p class="sr-only">1,26,000 rupaye</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 nozzle ke liye (har nozzle ₹10,500)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹1,26,000 ⏎ 12 nozzle ke liye (har nozzle ₹10,500) ⏎ Jama: 24 Nov ⏎ IndianOil reference: 99120",
        },
        "a large amount / or": {
          "headline": "ସବସିଡି ଦାବି ଦାଖଲ ହୋଇଛି ₹1,26,000, 12 ନଜଲ୍",
          "nozzleLine": "12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹10,500)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">ଆମେ 2026-27 ପାଇଁ ଆପଣଙ୍କ କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି ଦାଖଲ କରିଛୁ ।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,26,000</bdi></p>",
            "<p class="sr-only">1,26,000 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹10,500)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି 2026-27: ₹1,26,000 ⏎ 12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹10,500) ⏎ 24 ନଭେମ୍ବର ରେ ଦାଖଲ ହେଲା ⏎ IndianOil reference 99120",
        },
        "a long reference / en": {
          "headline": "Subsidy claim filed ₹12,600, 12 nozzles",
          "nozzleLine": "for 12 nozzles (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your calibration subsidy claim for 2026-27.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 12 nozzles (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">10234567</span></p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹12,600 ⏎ for 12 nozzles (₹1,050 each) ⏎ Filed 24 Nov ⏎ IndianOil reference 10234567",
        },
        "a long reference / hi": {
          "headline": "सब्सिडी दावा जमा ₹12,600, 12 नोज़ल",
          "nozzleLine": "12 नोज़ल के लिए (हर नोज़ल ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपका कैलिब्रेशन सब्सिडी का दावा 2026-27 के लिए जमा कर दिया है।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 रुपये</p>",
            "<p class="mt-2 text-body text-text leading-[1.7]">12 नोज़ल के लिए (हर नोज़ल ₹1,050)</p>",
            "<p class="text-body text-text leading-[1.7] ">IndianOil रेफरेंस: <span class="select-all font-semibold">10234567</span></p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "कैलिब्रेशन सब्सिडी दावा 2026-27: ₹12,600 ⏎ 12 नोज़ल के लिए (हर नोज़ल ₹1,050) ⏎ जमा: 24 नवंबर ⏎ IndianOil रेफरेंस: 10234567",
        },
        "a long reference / hl": {
          "headline": "Subsidy claim jama ₹12,600, 12 nozzle",
          "nozzleLine": "12 nozzle ke liye (har nozzle ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapka calibration subsidy ka claim 2026-27 ke liye jama kar diya hai.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupaye</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 nozzle ke liye (har nozzle ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference: <span class="select-all font-semibold">10234567</span></p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹12,600 ⏎ 12 nozzle ke liye (har nozzle ₹1,050) ⏎ Jama: 24 Nov ⏎ IndianOil reference: 10234567",
        },
        "a long reference / or": {
          "headline": "ସବସିଡି ଦାବି ଦାଖଲ ହୋଇଛି ₹12,600, 12 ନଜଲ୍",
          "nozzleLine": "12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">ଆମେ 2026-27 ପାଇଁ ଆପଣଙ୍କ କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି ଦାଖଲ କରିଛୁ ।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">10234567</span></p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି 2026-27: ₹12,600 ⏎ 12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050) ⏎ 24 ନଭେମ୍ବର ରେ ଦାଖଲ ହେଲା ⏎ IndianOil reference 10234567",
        },
        "no reference / en": {
          "headline": "Subsidy claim filed ₹12,600, 12 nozzles",
          "nozzleLine": "for 12 nozzles (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your calibration subsidy claim for 2026-27.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 12 nozzles (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal text-text-muted">No reference shown by the portal.</p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹12,600 ⏎ for 12 nozzles (₹1,050 each) ⏎ Filed 24 Nov",
        },
        "no reference / hi": {
          "headline": "सब्सिडी दावा जमा ₹12,600, 12 नोज़ल",
          "nozzleLine": "12 नोज़ल के लिए (हर नोज़ल ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपका कैलिब्रेशन सब्सिडी का दावा 2026-27 के लिए जमा कर दिया है।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 रुपये</p>",
            "<p class="mt-2 text-body text-text leading-[1.7]">12 नोज़ल के लिए (हर नोज़ल ₹1,050)</p>",
            "<p class="text-body text-text leading-[1.7] text-text-muted">पोर्टल ने कोई रेफरेंस नहीं दिखाया।</p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "कैलिब्रेशन सब्सिडी दावा 2026-27: ₹12,600 ⏎ 12 नोज़ल के लिए (हर नोज़ल ₹1,050) ⏎ जमा: 24 नवंबर",
        },
        "no reference / hl": {
          "headline": "Subsidy claim jama ₹12,600, 12 nozzle",
          "nozzleLine": "12 nozzle ke liye (har nozzle ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapka calibration subsidy ka claim 2026-27 ke liye jama kar diya hai.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupaye</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 nozzle ke liye (har nozzle ₹1,050)</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Portal ne koi reference nahi dikhaya.</p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹12,600 ⏎ 12 nozzle ke liye (har nozzle ₹1,050) ⏎ Jama: 24 Nov",
        },
        "no reference / or": {
          "headline": "ସବସିଡି ଦାବି ଦାଖଲ ହୋଇଛି ₹12,600, 12 ନଜଲ୍",
          "nozzleLine": "12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">ଆମେ 2026-27 ପାଇଁ ଆପଣଙ୍କ କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି ଦାଖଲ କରିଛୁ ।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)</p>",
            "<p class="text-body text-text leading-normal text-text-muted">No reference shown by the portal.</p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି 2026-27: ₹12,600 ⏎ 12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050) ⏎ 24 ନଭେମ୍ବର ରେ ଦାଖଲ ହେଲା",
        },
        "none of twelve / en": {
          "headline": "Subsidy claim filed ₹0, 0 nozzles",
          "nozzleLine": "for 0 of 12 nozzles (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your calibration subsidy claim for 2026-27.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹0</bdi></p>",
            "<p class="sr-only">0 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 0 of 12 nozzles (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹0 ⏎ for 0 of 12 nozzles (₹1,050 each) ⏎ Filed 24 Nov ⏎ IndianOil reference 99120",
        },
        "none of twelve / hi": {
          "headline": "सब्सिडी दावा जमा ₹0, 0 नोज़ल",
          "nozzleLine": "12 में से 0 नोज़ल के लिए (हर नोज़ल ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपका कैलिब्रेशन सब्सिडी का दावा 2026-27 के लिए जमा कर दिया है।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹0</bdi></p>",
            "<p class="sr-only">0 रुपये</p>",
            "<p class="mt-2 text-body text-text leading-[1.7]">12 में से 0 नोज़ल के लिए (हर नोज़ल ₹1,050)</p>",
            "<p class="text-body text-text leading-[1.7] ">IndianOil रेफरेंस: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "कैलिब्रेशन सब्सिडी दावा 2026-27: ₹0 ⏎ 12 में से 0 नोज़ल के लिए (हर नोज़ल ₹1,050) ⏎ जमा: 24 नवंबर ⏎ IndianOil रेफरेंस: 99120",
        },
        "none of twelve / hl": {
          "headline": "Subsidy claim jama ₹0, 0 nozzle",
          "nozzleLine": "12 mein se 0 nozzle ke liye (har nozzle ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapka calibration subsidy ka claim 2026-27 ke liye jama kar diya hai.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹0</bdi></p>",
            "<p class="sr-only">0 rupaye</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 mein se 0 nozzle ke liye (har nozzle ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹0 ⏎ 12 mein se 0 nozzle ke liye (har nozzle ₹1,050) ⏎ Jama: 24 Nov ⏎ IndianOil reference: 99120",
        },
        "none of twelve / or": {
          "headline": "ସବସିଡି ଦାବି ଦାଖଲ ହୋଇଛି ₹0, 0 ନଜଲ୍",
          "nozzleLine": "for 0 of 12 nozzles (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">ଆମେ 2026-27 ପାଇଁ ଆପଣଙ୍କ କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି ଦାଖଲ କରିଛୁ ।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹0</bdi></p>",
            "<p class="sr-only">0 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 0 of 12 nozzles (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି 2026-27: ₹0 ⏎ for 0 of 12 nozzles (₹1,050 each) ⏎ 24 ନଭେମ୍ବର ରେ ଦାଖଲ ହେଲା ⏎ IndianOil reference 99120",
        },
        "one of one / en": {
          "headline": "Subsidy claim filed ₹1,050, 1 nozzle",
          "nozzleLine": "for 1 nozzle (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your calibration subsidy claim for 2026-27.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,050</bdi></p>",
            "<p class="sr-only">1,050 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 1 nozzle (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹1,050 ⏎ for 1 nozzle (₹1,050 each) ⏎ Filed 24 Nov ⏎ IndianOil reference 99120",
        },
        "one of one / hi": {
          "headline": "सब्सिडी दावा जमा ₹1,050, 1 नोज़ल",
          "nozzleLine": "1 नोज़ल के लिए (हर नोज़ल ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपका कैलिब्रेशन सब्सिडी का दावा 2026-27 के लिए जमा कर दिया है।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,050</bdi></p>",
            "<p class="sr-only">1,050 रुपये</p>",
            "<p class="mt-2 text-body text-text leading-[1.7]">1 नोज़ल के लिए (हर नोज़ल ₹1,050)</p>",
            "<p class="text-body text-text leading-[1.7] ">IndianOil रेफरेंस: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "कैलिब्रेशन सब्सिडी दावा 2026-27: ₹1,050 ⏎ 1 नोज़ल के लिए (हर नोज़ल ₹1,050) ⏎ जमा: 24 नवंबर ⏎ IndianOil रेफरेंस: 99120",
        },
        "one of one / hl": {
          "headline": "Subsidy claim jama ₹1,050, 1 nozzle",
          "nozzleLine": "1 nozzle ke liye (har nozzle ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapka calibration subsidy ka claim 2026-27 ke liye jama kar diya hai.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,050</bdi></p>",
            "<p class="sr-only">1,050 rupaye</p>",
            "<p class="mt-2 text-body text-text leading-normal">1 nozzle ke liye (har nozzle ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹1,050 ⏎ 1 nozzle ke liye (har nozzle ₹1,050) ⏎ Jama: 24 Nov ⏎ IndianOil reference: 99120",
        },
        "one of one / or": {
          "headline": "ସବସିଡି ଦାବି ଦାଖଲ ହୋଇଛି ₹1,050, 1 ନଜଲ୍",
          "nozzleLine": "1 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">ଆମେ 2026-27 ପାଇଁ ଆପଣଙ୍କ କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି ଦାଖଲ କରିଛୁ ।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹1,050</bdi></p>",
            "<p class="sr-only">1,050 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">1 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି 2026-27: ₹1,050 ⏎ 1 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050) ⏎ 24 ନଭେମ୍ବର ରେ ଦାଖଲ ହେଲା ⏎ IndianOil reference 99120",
        },
        "ten of twelve / en": {
          "headline": "Subsidy claim filed ₹10,500, 10 nozzles",
          "nozzleLine": "for 10 of 12 nozzles (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your calibration subsidy claim for 2026-27.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹10,500</bdi></p>",
            "<p class="sr-only">10,500 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 10 of 12 nozzles (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹10,500 ⏎ for 10 of 12 nozzles (₹1,050 each) ⏎ Filed 24 Nov ⏎ IndianOil reference 99120",
        },
        "ten of twelve / hi": {
          "headline": "सब्सिडी दावा जमा ₹10,500, 10 नोज़ल",
          "nozzleLine": "12 में से 10 नोज़ल के लिए (हर नोज़ल ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपका कैलिब्रेशन सब्सिडी का दावा 2026-27 के लिए जमा कर दिया है।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹10,500</bdi></p>",
            "<p class="sr-only">10,500 रुपये</p>",
            "<p class="mt-2 text-body text-text leading-[1.7]">12 में से 10 नोज़ल के लिए (हर नोज़ल ₹1,050)</p>",
            "<p class="text-body text-text leading-[1.7] ">IndianOil रेफरेंस: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "कैलिब्रेशन सब्सिडी दावा 2026-27: ₹10,500 ⏎ 12 में से 10 नोज़ल के लिए (हर नोज़ल ₹1,050) ⏎ जमा: 24 नवंबर ⏎ IndianOil रेफरेंस: 99120",
        },
        "ten of twelve / hl": {
          "headline": "Subsidy claim jama ₹10,500, 10 nozzle",
          "nozzleLine": "12 mein se 10 nozzle ke liye (har nozzle ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapka calibration subsidy ka claim 2026-27 ke liye jama kar diya hai.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹10,500</bdi></p>",
            "<p class="sr-only">10,500 rupaye</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 mein se 10 nozzle ke liye (har nozzle ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹10,500 ⏎ 12 mein se 10 nozzle ke liye (har nozzle ₹1,050) ⏎ Jama: 24 Nov ⏎ IndianOil reference: 99120",
        },
        "ten of twelve / or": {
          "headline": "ସବସିଡି ଦାବି ଦାଖଲ ହୋଇଛି ₹10,500, 10 ନଜଲ୍",
          "nozzleLine": "for 10 of 12 nozzles (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">ଆମେ 2026-27 ପାଇଁ ଆପଣଙ୍କ କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି ଦାଖଲ କରିଛୁ ।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹10,500</bdi></p>",
            "<p class="sr-only">10,500 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 10 of 12 nozzles (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି 2026-27: ₹10,500 ⏎ for 10 of 12 nozzles (₹1,050 each) ⏎ 24 ନଭେମ୍ବର ରେ ଦାଖଲ ହେଲା ⏎ IndianOil reference 99120",
        },
        "twelve of twelve / en": {
          "headline": "Subsidy claim filed ₹12,600, 12 nozzles",
          "nozzleLine": "for 12 nozzles (₹1,050 each)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your calibration subsidy claim for 2026-27.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">for 12 nozzles (₹1,050 each)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹12,600 ⏎ for 12 nozzles (₹1,050 each) ⏎ Filed 24 Nov ⏎ IndianOil reference 99120",
        },
        "twelve of twelve / hi": {
          "headline": "सब्सिडी दावा जमा ₹12,600, 12 नोज़ल",
          "nozzleLine": "12 नोज़ल के लिए (हर नोज़ल ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपका कैलिब्रेशन सब्सिडी का दावा 2026-27 के लिए जमा कर दिया है।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 रुपये</p>",
            "<p class="mt-2 text-body text-text leading-[1.7]">12 नोज़ल के लिए (हर नोज़ल ₹1,050)</p>",
            "<p class="text-body text-text leading-[1.7] ">IndianOil रेफरेंस: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "कैलिब्रेशन सब्सिडी दावा 2026-27: ₹12,600 ⏎ 12 नोज़ल के लिए (हर नोज़ल ₹1,050) ⏎ जमा: 24 नवंबर ⏎ IndianOil रेफरेंस: 99120",
        },
        "twelve of twelve / hl": {
          "headline": "Subsidy claim jama ₹12,600, 12 nozzle",
          "nozzleLine": "12 nozzle ke liye (har nozzle ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapka calibration subsidy ka claim 2026-27 ke liye jama kar diya hai.</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupaye</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 nozzle ke liye (har nozzle ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference: <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Calibration subsidy claim 2026-27: ₹12,600 ⏎ 12 nozzle ke liye (har nozzle ₹1,050) ⏎ Jama: 24 Nov ⏎ IndianOil reference: 99120",
        },
        "twelve of twelve / or": {
          "headline": "ସବସିଡି ଦାବି ଦାଖଲ ହୋଇଛି ₹12,600, 12 ନଜଲ୍",
          "nozzleLine": "12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">ଆମେ 2026-27 ପାଇଁ ଆପଣଙ୍କ କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି ଦାଖଲ କରିଛୁ ।</p>",
            "<p class="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true"><bdi dir="ltr">₹12,600</bdi></p>",
            "<p class="sr-only">12,600 rupees</p>",
            "<p class="mt-2 text-body text-text leading-normal">12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050)</p>",
            "<p class="text-body text-text leading-normal ">IndianOil reference <span class="select-all font-semibold">99120</span></p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "କ୍ୟାଲିବ୍ରେସନ୍ ସବସିଡି ଦାବି 2026-27: ₹12,600 ⏎ 12 ନଜଲ୍ ପାଇଁ (ପ୍ରତ୍ୟେକ ₹1,050) ⏎ 24 ନଭେମ୍ବର ରେ ଦାଖଲ ହେଲା ⏎ IndianOil reference 99120",
        },
      }
    `);
  });
});

// ── papers running out ──────────────────────────────────────────────────────

type PaperItem = PaperExpiryData['items'][number];

const paper = (over: Partial<PaperExpiryData> & { items: PaperItem[] }): PaperExpiryData => ({
  kind: 'paper_expiry',
  v: 1,
  scope: 'tanker',
  allLapsed: false,
  moreCount: 0,
  sentOn: '2026-11-24',
  ...over,
});

const permit = (daysLeft: number, extra: Partial<PaperItem> = {}): PaperItem => ({
  vehicleReg: 'BR01GA1234',
  docType: 'road-permit',
  docLabel: 'License Type - Road Permit',
  daysLeft,
  ...extra,
});

describe('papers running out: Hindi, Hinglish, English and Odia read as they did', () => {
  // The fixtures are a report sent on 24 Nov: the clock is held on that day (in India).
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-24T06:00:00.000Z'));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('the sentence about one paper, its headline, its alert and its share line, for every count of days, with and without a vehicle', () => {
    const out: Record<string, unknown> = {};
    const docs: Array<[string, Partial<PaperItem>]> = [
      ['road permit', {}],
      ['calibration certificate', { docType: 'calibration-certificate', docLabel: 'License Type - Calibration Certificate' }],
      ['paper the portal named', { docType: 'fire-noc', docLabel: 'Fire NOC' }],
    ];
    for (const [docName, extra] of docs) {
      for (const days of [-10, -1, 0, 1, 3, 40]) {
        for (const withPlate of [true, false]) {
          const item = withPlate ? permit(days, extra) : (({ vehicleReg: _v, ...rest }) => rest)(permit(days, extra));
          const data = paper({ items: [item], scope: withPlate ? 'tanker' : 'outlet' });
          for (const lang of FOUR) {
            const alert = paperView.alert(data, lang);
            out[`${docName} / ${days} / ${withPlate ? 'plate' : 'no plate'} / ${lang}`] = [
              itemSentence(item, lang),
              paperView.headline(data, lang),
              alert ? `${alert.headline} (${alert.severity})` : 'no alert',
              oneLine(paperView.share(data, lang)),
            ].join(' || ');
          }
        }
      }
    }
    expect(out).toMatchInlineSnapshot(`
      {
        "calibration certificate / -1 / no plate / en": "Calibration certificate ran out 1 day ago. || Calibration certificate ran out 1 day ago || Calibration certificate ran out 1 day ago (problem) || Papers running out (as of 24 Nov) ⏎ Calibration certificate: ran out 1 day ago",
        "calibration certificate / -1 / no plate / hi": "कैलिब्रेशन सर्टिफ़िकेट 1 दिन पहले खत्म हो गया। || कैलिब्रेशन सर्टिफ़िकेट 1 दिन पहले खत्म हो गया || कैलिब्रेशन सर्टिफ़िकेट 1 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ कैलिब्रेशन सर्टिफ़िकेट: 1 दिन पहले खत्म हो गया",
        "calibration certificate / -1 / no plate / hl": "Calibration certificate 1 din pehle khatam ho gaya. || Calibration certificate 1 din pehle khatam ho gaya || Calibration certificate 1 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Calibration certificate: 1 din pehle khatam ho gaya",
        "calibration certificate / -1 / no plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 1 day ago. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 1 day ago || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 1 day ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ran out 1 day ago",
        "calibration certificate / -1 / plate / en": "Calibration certificate of BR01GA1234 ran out 1 day ago. || Calibration certificate of BR01GA1234 ran out 1 day ago || BR01GA1234: Calibration certificate ran out 1 day ago (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Calibration certificate: ran out 1 day ago",
        "calibration certificate / -1 / plate / hi": "BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 1 दिन पहले खत्म हो गया। || BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 1 दिन पहले खत्म हो गया || BR01GA1234: कैलिब्रेशन सर्टिफ़िकेट 1 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · कैलिब्रेशन सर्टिफ़िकेट: 1 दिन पहले खत्म हो गया",
        "calibration certificate / -1 / plate / hl": "BR01GA1234 ka Calibration certificate 1 din pehle khatam ho gaya. || BR01GA1234 ka Calibration certificate 1 din pehle khatam ho gaya || BR01GA1234: Calibration certificate 1 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Calibration certificate: 1 din pehle khatam ho gaya",
        "calibration certificate / -1 / plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ran out 1 day ago. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ran out 1 day ago || BR01GA1234: କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 1 day ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ran out 1 day ago",
        "calibration certificate / -10 / no plate / en": "Calibration certificate ran out 10 days ago. || Calibration certificate ran out 10 days ago || Calibration certificate ran out 10 days ago (problem) || Papers running out (as of 24 Nov) ⏎ Calibration certificate: ran out 10 days ago",
        "calibration certificate / -10 / no plate / hi": "कैलिब्रेशन सर्टिफ़िकेट 10 दिन पहले खत्म हो गया। || कैलिब्रेशन सर्टिफ़िकेट 10 दिन पहले खत्म हो गया || कैलिब्रेशन सर्टिफ़िकेट 10 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ कैलिब्रेशन सर्टिफ़िकेट: 10 दिन पहले खत्म हो गया",
        "calibration certificate / -10 / no plate / hl": "Calibration certificate 10 din pehle khatam ho gaya. || Calibration certificate 10 din pehle khatam ho gaya || Calibration certificate 10 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Calibration certificate: 10 din pehle khatam ho gaya",
        "calibration certificate / -10 / no plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 10 days ago. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 10 days ago || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 10 days ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ran out 10 days ago",
        "calibration certificate / -10 / plate / en": "Calibration certificate of BR01GA1234 ran out 10 days ago. || Calibration certificate of BR01GA1234 ran out 10 days ago || BR01GA1234: Calibration certificate ran out 10 days ago (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Calibration certificate: ran out 10 days ago",
        "calibration certificate / -10 / plate / hi": "BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 10 दिन पहले खत्म हो गया। || BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 10 दिन पहले खत्म हो गया || BR01GA1234: कैलिब्रेशन सर्टिफ़िकेट 10 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · कैलिब्रेशन सर्टिफ़िकेट: 10 दिन पहले खत्म हो गया",
        "calibration certificate / -10 / plate / hl": "BR01GA1234 ka Calibration certificate 10 din pehle khatam ho gaya. || BR01GA1234 ka Calibration certificate 10 din pehle khatam ho gaya || BR01GA1234: Calibration certificate 10 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Calibration certificate: 10 din pehle khatam ho gaya",
        "calibration certificate / -10 / plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ran out 10 days ago. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ran out 10 days ago || BR01GA1234: କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ran out 10 days ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ran out 10 days ago",
        "calibration certificate / 0 / no plate / en": "Calibration certificate ends today. || Calibration certificate ends today || Calibration certificate ends today (problem) || Papers running out (as of 24 Nov) ⏎ Calibration certificate: ends today",
        "calibration certificate / 0 / no plate / hi": "कैलिब्रेशन सर्टिफ़िकेट आज खत्म हो रहा है। || कैलिब्रेशन सर्टिफ़िकेट आज खत्म हो रहा है || कैलिब्रेशन सर्टिफ़िकेट आज खत्म हो रहा है (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ कैलिब्रेशन सर्टिफ़िकेट: आज खत्म हो रहा है",
        "calibration certificate / 0 / no plate / hl": "Calibration certificate aaj khatam ho raha hai. || Calibration certificate aaj khatam ho raha hai || Calibration certificate aaj khatam ho raha hai (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Calibration certificate: aaj khatam ho raha hai",
        "calibration certificate / 0 / no plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends today. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends today || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends today (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends today",
        "calibration certificate / 0 / plate / en": "Calibration certificate of BR01GA1234 ends today. || Calibration certificate of BR01GA1234 ends today || BR01GA1234: Calibration certificate ends today (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Calibration certificate: ends today",
        "calibration certificate / 0 / plate / hi": "BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट आज खत्म हो रहा है। || BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट आज खत्म हो रहा है || BR01GA1234: कैलिब्रेशन सर्टिफ़िकेट आज खत्म हो रहा है (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · कैलिब्रेशन सर्टिफ़िकेट: आज खत्म हो रहा है",
        "calibration certificate / 0 / plate / hl": "BR01GA1234 ka Calibration certificate aaj khatam ho raha hai. || BR01GA1234 ka Calibration certificate aaj khatam ho raha hai || BR01GA1234: Calibration certificate aaj khatam ho raha hai (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Calibration certificate: aaj khatam ho raha hai",
        "calibration certificate / 0 / plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends today. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends today || BR01GA1234: କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends today (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends today",
        "calibration certificate / 1 / no plate / en": "Calibration certificate ends in 1 day. || Calibration certificate ends in 1 day || Calibration certificate ends in 1 day (problem) || Papers running out (as of 24 Nov) ⏎ Calibration certificate: ends in 1 day",
        "calibration certificate / 1 / no plate / hi": "कैलिब्रेशन सर्टिफ़िकेट 1 दिन में खत्म होगा। || कैलिब्रेशन सर्टिफ़िकेट 1 दिन में खत्म होगा || कैलिब्रेशन सर्टिफ़िकेट 1 दिन में खत्म होगा (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ कैलिब्रेशन सर्टिफ़िकेट: 1 दिन में खत्म होगा",
        "calibration certificate / 1 / no plate / hl": "Calibration certificate 1 din mein khatam hoga. || Calibration certificate 1 din mein khatam hoga || Calibration certificate 1 din mein khatam hoga (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Calibration certificate: 1 din mein khatam hoga",
        "calibration certificate / 1 / no plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 1 day. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 1 day || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 1 day (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends in 1 day",
        "calibration certificate / 1 / plate / en": "Calibration certificate of BR01GA1234 ends in 1 day. || Calibration certificate of BR01GA1234 ends in 1 day || BR01GA1234: Calibration certificate ends in 1 day (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Calibration certificate: ends in 1 day",
        "calibration certificate / 1 / plate / hi": "BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 1 दिन में खत्म होगा। || BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 1 दिन में खत्म होगा || BR01GA1234: कैलिब्रेशन सर्टिफ़िकेट 1 दिन में खत्म होगा (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · कैलिब्रेशन सर्टिफ़िकेट: 1 दिन में खत्म होगा",
        "calibration certificate / 1 / plate / hl": "BR01GA1234 ka Calibration certificate 1 din mein khatam hoga. || BR01GA1234 ka Calibration certificate 1 din mein khatam hoga || BR01GA1234: Calibration certificate 1 din mein khatam hoga (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Calibration certificate: 1 din mein khatam hoga",
        "calibration certificate / 1 / plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends in 1 day. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends in 1 day || BR01GA1234: କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 1 day (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends in 1 day",
        "calibration certificate / 3 / no plate / en": "Calibration certificate ends in 3 days. || Calibration certificate ends in 3 days || Calibration certificate ends in 3 days (attention) || Papers running out (as of 24 Nov) ⏎ Calibration certificate: ends in 3 days",
        "calibration certificate / 3 / no plate / hi": "कैलिब्रेशन सर्टिफ़िकेट 3 दिन में खत्म होगा। || कैलिब्रेशन सर्टिफ़िकेट 3 दिन में खत्म होगा || कैलिब्रेशन सर्टिफ़िकेट 3 दिन में खत्म होगा (attention) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ कैलिब्रेशन सर्टिफ़िकेट: 3 दिन में खत्म होगा",
        "calibration certificate / 3 / no plate / hl": "Calibration certificate 3 din mein khatam hoga. || Calibration certificate 3 din mein khatam hoga || Calibration certificate 3 din mein khatam hoga (attention) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Calibration certificate: 3 din mein khatam hoga",
        "calibration certificate / 3 / no plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 3 days. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 3 days || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 3 days (attention) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends in 3 days",
        "calibration certificate / 3 / plate / en": "Calibration certificate of BR01GA1234 ends in 3 days. || Calibration certificate of BR01GA1234 ends in 3 days || BR01GA1234: Calibration certificate ends in 3 days (attention) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Calibration certificate: ends in 3 days",
        "calibration certificate / 3 / plate / hi": "BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 3 दिन में खत्म होगा। || BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 3 दिन में खत्म होगा || BR01GA1234: कैलिब्रेशन सर्टिफ़िकेट 3 दिन में खत्म होगा (attention) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · कैलिब्रेशन सर्टिफ़िकेट: 3 दिन में खत्म होगा",
        "calibration certificate / 3 / plate / hl": "BR01GA1234 ka Calibration certificate 3 din mein khatam hoga. || BR01GA1234 ka Calibration certificate 3 din mein khatam hoga || BR01GA1234: Calibration certificate 3 din mein khatam hoga (attention) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Calibration certificate: 3 din mein khatam hoga",
        "calibration certificate / 3 / plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends in 3 days. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends in 3 days || BR01GA1234: କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 3 days (attention) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends in 3 days",
        "calibration certificate / 40 / no plate / en": "Calibration certificate ends in 40 days. || Calibration certificate ends in 40 days || no alert || Papers running out (as of 24 Nov) ⏎ Calibration certificate: ends in 40 days",
        "calibration certificate / 40 / no plate / hi": "कैलिब्रेशन सर्टिफ़िकेट 40 दिन में खत्म होगा। || कैलिब्रेशन सर्टिफ़िकेट 40 दिन में खत्म होगा || no alert || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ कैलिब्रेशन सर्टिफ़िकेट: 40 दिन में खत्म होगा",
        "calibration certificate / 40 / no plate / hl": "Calibration certificate 40 din mein khatam hoga. || Calibration certificate 40 din mein khatam hoga || no alert || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Calibration certificate: 40 din mein khatam hoga",
        "calibration certificate / 40 / no plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 40 days. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ ends in 40 days || no alert || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends in 40 days",
        "calibration certificate / 40 / plate / en": "Calibration certificate of BR01GA1234 ends in 40 days. || Calibration certificate of BR01GA1234 ends in 40 days || no alert || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Calibration certificate: ends in 40 days",
        "calibration certificate / 40 / plate / hi": "BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 40 दिन में खत्म होगा। || BR01GA1234 का कैलिब्रेशन सर्टिफ़िकेट 40 दिन में खत्म होगा || no alert || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · कैलिब्रेशन सर्टिफ़िकेट: 40 दिन में खत्म होगा",
        "calibration certificate / 40 / plate / hl": "BR01GA1234 ka Calibration certificate 40 din mein khatam hoga. || BR01GA1234 ka Calibration certificate 40 din mein khatam hoga || no alert || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Calibration certificate: 40 din mein khatam hoga",
        "calibration certificate / 40 / plate / or": "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends in 40 days. || କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍ of BR01GA1234 ends in 40 days || no alert || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends in 40 days",
        "paper the portal named / -1 / no plate / en": "Fire NOC ran out 1 day ago. || Fire NOC ran out 1 day ago || Fire NOC ran out 1 day ago (problem) || Papers running out (as of 24 Nov) ⏎ Fire NOC: ran out 1 day ago",
        "paper the portal named / -1 / no plate / hi": "Fire NOC 1 दिन पहले खत्म हो गया। || Fire NOC 1 दिन पहले खत्म हो गया || Fire NOC 1 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ Fire NOC: 1 दिन पहले खत्म हो गया",
        "paper the portal named / -1 / no plate / hl": "Fire NOC 1 din pehle khatam ho gaya. || Fire NOC 1 din pehle khatam ho gaya || Fire NOC 1 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Fire NOC: 1 din pehle khatam ho gaya",
        "paper the portal named / -1 / no plate / or": "Fire NOC ran out 1 day ago. || Fire NOC ran out 1 day ago || Fire NOC ran out 1 day ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Fire NOC: ran out 1 day ago",
        "paper the portal named / -1 / plate / en": "Fire NOC of BR01GA1234 ran out 1 day ago. || Fire NOC of BR01GA1234 ran out 1 day ago || BR01GA1234: Fire NOC ran out 1 day ago (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Fire NOC: ran out 1 day ago",
        "paper the portal named / -1 / plate / hi": "BR01GA1234 का Fire NOC 1 दिन पहले खत्म हो गया। || BR01GA1234 का Fire NOC 1 दिन पहले खत्म हो गया || BR01GA1234: Fire NOC 1 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · Fire NOC: 1 दिन पहले खत्म हो गया",
        "paper the portal named / -1 / plate / hl": "BR01GA1234 ka Fire NOC 1 din pehle khatam ho gaya. || BR01GA1234 ka Fire NOC 1 din pehle khatam ho gaya || BR01GA1234: Fire NOC 1 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Fire NOC: 1 din pehle khatam ho gaya",
        "paper the portal named / -1 / plate / or": "Fire NOC of BR01GA1234 ran out 1 day ago. || Fire NOC of BR01GA1234 ran out 1 day ago || BR01GA1234: Fire NOC ran out 1 day ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Fire NOC: ran out 1 day ago",
        "paper the portal named / -10 / no plate / en": "Fire NOC ran out 10 days ago. || Fire NOC ran out 10 days ago || Fire NOC ran out 10 days ago (problem) || Papers running out (as of 24 Nov) ⏎ Fire NOC: ran out 10 days ago",
        "paper the portal named / -10 / no plate / hi": "Fire NOC 10 दिन पहले खत्म हो गया। || Fire NOC 10 दिन पहले खत्म हो गया || Fire NOC 10 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ Fire NOC: 10 दिन पहले खत्म हो गया",
        "paper the portal named / -10 / no plate / hl": "Fire NOC 10 din pehle khatam ho gaya. || Fire NOC 10 din pehle khatam ho gaya || Fire NOC 10 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Fire NOC: 10 din pehle khatam ho gaya",
        "paper the portal named / -10 / no plate / or": "Fire NOC ran out 10 days ago. || Fire NOC ran out 10 days ago || Fire NOC ran out 10 days ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Fire NOC: ran out 10 days ago",
        "paper the portal named / -10 / plate / en": "Fire NOC of BR01GA1234 ran out 10 days ago. || Fire NOC of BR01GA1234 ran out 10 days ago || BR01GA1234: Fire NOC ran out 10 days ago (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Fire NOC: ran out 10 days ago",
        "paper the portal named / -10 / plate / hi": "BR01GA1234 का Fire NOC 10 दिन पहले खत्म हो गया। || BR01GA1234 का Fire NOC 10 दिन पहले खत्म हो गया || BR01GA1234: Fire NOC 10 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · Fire NOC: 10 दिन पहले खत्म हो गया",
        "paper the portal named / -10 / plate / hl": "BR01GA1234 ka Fire NOC 10 din pehle khatam ho gaya. || BR01GA1234 ka Fire NOC 10 din pehle khatam ho gaya || BR01GA1234: Fire NOC 10 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Fire NOC: 10 din pehle khatam ho gaya",
        "paper the portal named / -10 / plate / or": "Fire NOC of BR01GA1234 ran out 10 days ago. || Fire NOC of BR01GA1234 ran out 10 days ago || BR01GA1234: Fire NOC ran out 10 days ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Fire NOC: ran out 10 days ago",
        "paper the portal named / 0 / no plate / en": "Fire NOC ends today. || Fire NOC ends today || Fire NOC ends today (problem) || Papers running out (as of 24 Nov) ⏎ Fire NOC: ends today",
        "paper the portal named / 0 / no plate / hi": "Fire NOC आज खत्म हो रहा है। || Fire NOC आज खत्म हो रहा है || Fire NOC आज खत्म हो रहा है (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ Fire NOC: आज खत्म हो रहा है",
        "paper the portal named / 0 / no plate / hl": "Fire NOC aaj khatam ho raha hai. || Fire NOC aaj khatam ho raha hai || Fire NOC aaj khatam ho raha hai (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Fire NOC: aaj khatam ho raha hai",
        "paper the portal named / 0 / no plate / or": "Fire NOC ends today. || Fire NOC ends today || Fire NOC ends today (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Fire NOC: ends today",
        "paper the portal named / 0 / plate / en": "Fire NOC of BR01GA1234 ends today. || Fire NOC of BR01GA1234 ends today || BR01GA1234: Fire NOC ends today (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Fire NOC: ends today",
        "paper the portal named / 0 / plate / hi": "BR01GA1234 का Fire NOC आज खत्म हो रहा है। || BR01GA1234 का Fire NOC आज खत्म हो रहा है || BR01GA1234: Fire NOC आज खत्म हो रहा है (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · Fire NOC: आज खत्म हो रहा है",
        "paper the portal named / 0 / plate / hl": "BR01GA1234 ka Fire NOC aaj khatam ho raha hai. || BR01GA1234 ka Fire NOC aaj khatam ho raha hai || BR01GA1234: Fire NOC aaj khatam ho raha hai (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Fire NOC: aaj khatam ho raha hai",
        "paper the portal named / 0 / plate / or": "Fire NOC of BR01GA1234 ends today. || Fire NOC of BR01GA1234 ends today || BR01GA1234: Fire NOC ends today (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Fire NOC: ends today",
        "paper the portal named / 1 / no plate / en": "Fire NOC ends in 1 day. || Fire NOC ends in 1 day || Fire NOC ends in 1 day (problem) || Papers running out (as of 24 Nov) ⏎ Fire NOC: ends in 1 day",
        "paper the portal named / 1 / no plate / hi": "Fire NOC 1 दिन में खत्म होगा। || Fire NOC 1 दिन में खत्म होगा || Fire NOC 1 दिन में खत्म होगा (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ Fire NOC: 1 दिन में खत्म होगा",
        "paper the portal named / 1 / no plate / hl": "Fire NOC 1 din mein khatam hoga. || Fire NOC 1 din mein khatam hoga || Fire NOC 1 din mein khatam hoga (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Fire NOC: 1 din mein khatam hoga",
        "paper the portal named / 1 / no plate / or": "Fire NOC ends in 1 day. || Fire NOC ends in 1 day || Fire NOC ends in 1 day (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Fire NOC: ends in 1 day",
        "paper the portal named / 1 / plate / en": "Fire NOC of BR01GA1234 ends in 1 day. || Fire NOC of BR01GA1234 ends in 1 day || BR01GA1234: Fire NOC ends in 1 day (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Fire NOC: ends in 1 day",
        "paper the portal named / 1 / plate / hi": "BR01GA1234 का Fire NOC 1 दिन में खत्म होगा। || BR01GA1234 का Fire NOC 1 दिन में खत्म होगा || BR01GA1234: Fire NOC 1 दिन में खत्म होगा (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · Fire NOC: 1 दिन में खत्म होगा",
        "paper the portal named / 1 / plate / hl": "BR01GA1234 ka Fire NOC 1 din mein khatam hoga. || BR01GA1234 ka Fire NOC 1 din mein khatam hoga || BR01GA1234: Fire NOC 1 din mein khatam hoga (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Fire NOC: 1 din mein khatam hoga",
        "paper the portal named / 1 / plate / or": "Fire NOC of BR01GA1234 ends in 1 day. || Fire NOC of BR01GA1234 ends in 1 day || BR01GA1234: Fire NOC ends in 1 day (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Fire NOC: ends in 1 day",
        "paper the portal named / 3 / no plate / en": "Fire NOC ends in 3 days. || Fire NOC ends in 3 days || Fire NOC ends in 3 days (attention) || Papers running out (as of 24 Nov) ⏎ Fire NOC: ends in 3 days",
        "paper the portal named / 3 / no plate / hi": "Fire NOC 3 दिन में खत्म होगा। || Fire NOC 3 दिन में खत्म होगा || Fire NOC 3 दिन में खत्म होगा (attention) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ Fire NOC: 3 दिन में खत्म होगा",
        "paper the portal named / 3 / no plate / hl": "Fire NOC 3 din mein khatam hoga. || Fire NOC 3 din mein khatam hoga || Fire NOC 3 din mein khatam hoga (attention) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Fire NOC: 3 din mein khatam hoga",
        "paper the portal named / 3 / no plate / or": "Fire NOC ends in 3 days. || Fire NOC ends in 3 days || Fire NOC ends in 3 days (attention) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Fire NOC: ends in 3 days",
        "paper the portal named / 3 / plate / en": "Fire NOC of BR01GA1234 ends in 3 days. || Fire NOC of BR01GA1234 ends in 3 days || BR01GA1234: Fire NOC ends in 3 days (attention) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Fire NOC: ends in 3 days",
        "paper the portal named / 3 / plate / hi": "BR01GA1234 का Fire NOC 3 दिन में खत्म होगा। || BR01GA1234 का Fire NOC 3 दिन में खत्म होगा || BR01GA1234: Fire NOC 3 दिन में खत्म होगा (attention) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · Fire NOC: 3 दिन में खत्म होगा",
        "paper the portal named / 3 / plate / hl": "BR01GA1234 ka Fire NOC 3 din mein khatam hoga. || BR01GA1234 ka Fire NOC 3 din mein khatam hoga || BR01GA1234: Fire NOC 3 din mein khatam hoga (attention) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Fire NOC: 3 din mein khatam hoga",
        "paper the portal named / 3 / plate / or": "Fire NOC of BR01GA1234 ends in 3 days. || Fire NOC of BR01GA1234 ends in 3 days || BR01GA1234: Fire NOC ends in 3 days (attention) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Fire NOC: ends in 3 days",
        "paper the portal named / 40 / no plate / en": "Fire NOC ends in 40 days. || Fire NOC ends in 40 days || no alert || Papers running out (as of 24 Nov) ⏎ Fire NOC: ends in 40 days",
        "paper the portal named / 40 / no plate / hi": "Fire NOC 40 दिन में खत्म होगा। || Fire NOC 40 दिन में खत्म होगा || no alert || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ Fire NOC: 40 दिन में खत्म होगा",
        "paper the portal named / 40 / no plate / hl": "Fire NOC 40 din mein khatam hoga. || Fire NOC 40 din mein khatam hoga || no alert || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Fire NOC: 40 din mein khatam hoga",
        "paper the portal named / 40 / no plate / or": "Fire NOC ends in 40 days. || Fire NOC ends in 40 days || no alert || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Fire NOC: ends in 40 days",
        "paper the portal named / 40 / plate / en": "Fire NOC of BR01GA1234 ends in 40 days. || Fire NOC of BR01GA1234 ends in 40 days || no alert || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Fire NOC: ends in 40 days",
        "paper the portal named / 40 / plate / hi": "BR01GA1234 का Fire NOC 40 दिन में खत्म होगा। || BR01GA1234 का Fire NOC 40 दिन में खत्म होगा || no alert || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · Fire NOC: 40 दिन में खत्म होगा",
        "paper the portal named / 40 / plate / hl": "BR01GA1234 ka Fire NOC 40 din mein khatam hoga. || BR01GA1234 ka Fire NOC 40 din mein khatam hoga || no alert || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Fire NOC: 40 din mein khatam hoga",
        "paper the portal named / 40 / plate / or": "Fire NOC of BR01GA1234 ends in 40 days. || Fire NOC of BR01GA1234 ends in 40 days || no alert || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Fire NOC: ends in 40 days",
        "road permit / -1 / no plate / en": "Road permit ran out 1 day ago. || Road permit ran out 1 day ago || Road permit ran out 1 day ago (problem) || Papers running out (as of 24 Nov) ⏎ Road permit: ran out 1 day ago",
        "road permit / -1 / no plate / hi": "रोड परमिट 1 दिन पहले खत्म हो गया। || रोड परमिट 1 दिन पहले खत्म हो गया || रोड परमिट 1 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ रोड परमिट: 1 दिन पहले खत्म हो गया",
        "road permit / -1 / no plate / hl": "Road permit 1 din pehle khatam ho gaya. || Road permit 1 din pehle khatam ho gaya || Road permit 1 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Road permit: 1 din pehle khatam ho gaya",
        "road permit / -1 / no plate / or": "Road permit ran out 1 day ago. || Road permit ran out 1 day ago || Road permit ran out 1 day ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Road permit: ran out 1 day ago",
        "road permit / -1 / plate / en": "Road permit of BR01GA1234 ran out 1 day ago. || Road permit of BR01GA1234 ran out 1 day ago || BR01GA1234: Road permit ran out 1 day ago (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Road permit: ran out 1 day ago",
        "road permit / -1 / plate / hi": "BR01GA1234 का रोड परमिट 1 दिन पहले खत्म हो गया। || BR01GA1234 का रोड परमिट 1 दिन पहले खत्म हो गया || BR01GA1234: रोड परमिट 1 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · रोड परमिट: 1 दिन पहले खत्म हो गया",
        "road permit / -1 / plate / hl": "BR01GA1234 ka Road permit 1 din pehle khatam ho gaya. || BR01GA1234 ka Road permit 1 din pehle khatam ho gaya || BR01GA1234: Road permit 1 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Road permit: 1 din pehle khatam ho gaya",
        "road permit / -1 / plate / or": "Road permit of BR01GA1234 ran out 1 day ago. || Road permit of BR01GA1234 ran out 1 day ago || BR01GA1234: Road permit ran out 1 day ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Road permit: ran out 1 day ago",
        "road permit / -10 / no plate / en": "Road permit ran out 10 days ago. || Road permit ran out 10 days ago || Road permit ran out 10 days ago (problem) || Papers running out (as of 24 Nov) ⏎ Road permit: ran out 10 days ago",
        "road permit / -10 / no plate / hi": "रोड परमिट 10 दिन पहले खत्म हो गया। || रोड परमिट 10 दिन पहले खत्म हो गया || रोड परमिट 10 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ रोड परमिट: 10 दिन पहले खत्म हो गया",
        "road permit / -10 / no plate / hl": "Road permit 10 din pehle khatam ho gaya. || Road permit 10 din pehle khatam ho gaya || Road permit 10 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Road permit: 10 din pehle khatam ho gaya",
        "road permit / -10 / no plate / or": "Road permit ran out 10 days ago. || Road permit ran out 10 days ago || Road permit ran out 10 days ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Road permit: ran out 10 days ago",
        "road permit / -10 / plate / en": "Road permit of BR01GA1234 ran out 10 days ago. || Road permit of BR01GA1234 ran out 10 days ago || BR01GA1234: Road permit ran out 10 days ago (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Road permit: ran out 10 days ago",
        "road permit / -10 / plate / hi": "BR01GA1234 का रोड परमिट 10 दिन पहले खत्म हो गया। || BR01GA1234 का रोड परमिट 10 दिन पहले खत्म हो गया || BR01GA1234: रोड परमिट 10 दिन पहले खत्म हो गया (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · रोड परमिट: 10 दिन पहले खत्म हो गया",
        "road permit / -10 / plate / hl": "BR01GA1234 ka Road permit 10 din pehle khatam ho gaya. || BR01GA1234 ka Road permit 10 din pehle khatam ho gaya || BR01GA1234: Road permit 10 din pehle khatam ho gaya (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Road permit: 10 din pehle khatam ho gaya",
        "road permit / -10 / plate / or": "Road permit of BR01GA1234 ran out 10 days ago. || Road permit of BR01GA1234 ran out 10 days ago || BR01GA1234: Road permit ran out 10 days ago (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Road permit: ran out 10 days ago",
        "road permit / 0 / no plate / en": "Road permit ends today. || Road permit ends today || Road permit ends today (problem) || Papers running out (as of 24 Nov) ⏎ Road permit: ends today",
        "road permit / 0 / no plate / hi": "रोड परमिट आज खत्म हो रहा है। || रोड परमिट आज खत्म हो रहा है || रोड परमिट आज खत्म हो रहा है (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ रोड परमिट: आज खत्म हो रहा है",
        "road permit / 0 / no plate / hl": "Road permit aaj khatam ho raha hai. || Road permit aaj khatam ho raha hai || Road permit aaj khatam ho raha hai (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Road permit: aaj khatam ho raha hai",
        "road permit / 0 / no plate / or": "Road permit ends today. || Road permit ends today || Road permit ends today (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Road permit: ends today",
        "road permit / 0 / plate / en": "Road permit of BR01GA1234 ends today. || Road permit of BR01GA1234 ends today || BR01GA1234: Road permit ends today (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Road permit: ends today",
        "road permit / 0 / plate / hi": "BR01GA1234 का रोड परमिट आज खत्म हो रहा है। || BR01GA1234 का रोड परमिट आज खत्म हो रहा है || BR01GA1234: रोड परमिट आज खत्म हो रहा है (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · रोड परमिट: आज खत्म हो रहा है",
        "road permit / 0 / plate / hl": "BR01GA1234 ka Road permit aaj khatam ho raha hai. || BR01GA1234 ka Road permit aaj khatam ho raha hai || BR01GA1234: Road permit aaj khatam ho raha hai (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Road permit: aaj khatam ho raha hai",
        "road permit / 0 / plate / or": "Road permit of BR01GA1234 ends today. || Road permit of BR01GA1234 ends today || BR01GA1234: Road permit ends today (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Road permit: ends today",
        "road permit / 1 / no plate / en": "Road permit ends in 1 day. || Road permit ends in 1 day || Road permit ends in 1 day (problem) || Papers running out (as of 24 Nov) ⏎ Road permit: ends in 1 day",
        "road permit / 1 / no plate / hi": "रोड परमिट 1 दिन में खत्म होगा। || रोड परमिट 1 दिन में खत्म होगा || रोड परमिट 1 दिन में खत्म होगा (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ रोड परमिट: 1 दिन में खत्म होगा",
        "road permit / 1 / no plate / hl": "Road permit 1 din mein khatam hoga. || Road permit 1 din mein khatam hoga || Road permit 1 din mein khatam hoga (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Road permit: 1 din mein khatam hoga",
        "road permit / 1 / no plate / or": "Road permit ends in 1 day. || Road permit ends in 1 day || Road permit ends in 1 day (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Road permit: ends in 1 day",
        "road permit / 1 / plate / en": "Road permit of BR01GA1234 ends in 1 day. || Road permit of BR01GA1234 ends in 1 day || BR01GA1234: Road permit ends in 1 day (problem) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Road permit: ends in 1 day",
        "road permit / 1 / plate / hi": "BR01GA1234 का रोड परमिट 1 दिन में खत्म होगा। || BR01GA1234 का रोड परमिट 1 दिन में खत्म होगा || BR01GA1234: रोड परमिट 1 दिन में खत्म होगा (problem) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · रोड परमिट: 1 दिन में खत्म होगा",
        "road permit / 1 / plate / hl": "BR01GA1234 ka Road permit 1 din mein khatam hoga. || BR01GA1234 ka Road permit 1 din mein khatam hoga || BR01GA1234: Road permit 1 din mein khatam hoga (problem) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Road permit: 1 din mein khatam hoga",
        "road permit / 1 / plate / or": "Road permit of BR01GA1234 ends in 1 day. || Road permit of BR01GA1234 ends in 1 day || BR01GA1234: Road permit ends in 1 day (problem) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Road permit: ends in 1 day",
        "road permit / 3 / no plate / en": "Road permit ends in 3 days. || Road permit ends in 3 days || Road permit ends in 3 days (attention) || Papers running out (as of 24 Nov) ⏎ Road permit: ends in 3 days",
        "road permit / 3 / no plate / hi": "रोड परमिट 3 दिन में खत्म होगा। || रोड परमिट 3 दिन में खत्म होगा || रोड परमिट 3 दिन में खत्म होगा (attention) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ रोड परमिट: 3 दिन में खत्म होगा",
        "road permit / 3 / no plate / hl": "Road permit 3 din mein khatam hoga. || Road permit 3 din mein khatam hoga || Road permit 3 din mein khatam hoga (attention) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Road permit: 3 din mein khatam hoga",
        "road permit / 3 / no plate / or": "Road permit ends in 3 days. || Road permit ends in 3 days || Road permit ends in 3 days (attention) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Road permit: ends in 3 days",
        "road permit / 3 / plate / en": "Road permit of BR01GA1234 ends in 3 days. || Road permit of BR01GA1234 ends in 3 days || BR01GA1234: Road permit ends in 3 days (attention) || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Road permit: ends in 3 days",
        "road permit / 3 / plate / hi": "BR01GA1234 का रोड परमिट 3 दिन में खत्म होगा। || BR01GA1234 का रोड परमिट 3 दिन में खत्म होगा || BR01GA1234: रोड परमिट 3 दिन में खत्म होगा (attention) || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · रोड परमिट: 3 दिन में खत्म होगा",
        "road permit / 3 / plate / hl": "BR01GA1234 ka Road permit 3 din mein khatam hoga. || BR01GA1234 ka Road permit 3 din mein khatam hoga || BR01GA1234: Road permit 3 din mein khatam hoga (attention) || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Road permit: 3 din mein khatam hoga",
        "road permit / 3 / plate / or": "Road permit of BR01GA1234 ends in 3 days. || Road permit of BR01GA1234 ends in 3 days || BR01GA1234: Road permit ends in 3 days (attention) || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Road permit: ends in 3 days",
        "road permit / 40 / no plate / en": "Road permit ends in 40 days. || Road permit ends in 40 days || no alert || Papers running out (as of 24 Nov) ⏎ Road permit: ends in 40 days",
        "road permit / 40 / no plate / hi": "रोड परमिट 40 दिन में खत्म होगा। || रोड परमिट 40 दिन में खत्म होगा || no alert || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ रोड परमिट: 40 दिन में खत्म होगा",
        "road permit / 40 / no plate / hl": "Road permit 40 din mein khatam hoga. || Road permit 40 din mein khatam hoga || no alert || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Road permit: 40 din mein khatam hoga",
        "road permit / 40 / no plate / or": "Road permit ends in 40 days. || Road permit ends in 40 days || no alert || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Road permit: ends in 40 days",
        "road permit / 40 / plate / en": "Road permit of BR01GA1234 ends in 40 days. || Road permit of BR01GA1234 ends in 40 days || no alert || Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Road permit: ends in 40 days",
        "road permit / 40 / plate / hi": "BR01GA1234 का रोड परमिट 40 दिन में खत्म होगा। || BR01GA1234 का रोड परमिट 40 दिन में खत्म होगा || no alert || कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · रोड परमिट: 40 दिन में खत्म होगा",
        "road permit / 40 / plate / hl": "BR01GA1234 ka Road permit 40 din mein khatam hoga. || BR01GA1234 ka Road permit 40 din mein khatam hoga || no alert || Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Road permit: 40 din mein khatam hoga",
        "road permit / 40 / plate / or": "Road permit of BR01GA1234 ends in 40 days. || Road permit of BR01GA1234 ends in 40 days || no alert || କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Road permit: ends in 40 days",
      }
    `);
  });

  it('the whole sheet: every paragraph, every leaf with its spoken line and its "until" date, the count of papers not drawn', () => {
    const many = Array.from({ length: 10 }, (_, i) => permit(3 + i, { vehicleReg: `BR0${i}XX000${i}` }));
    const sheets: Record<string, PaperExpiryData> = {
      'a tanker with dates': paper({
        items: [
          permit(3, { validUntil: '2026-11-27' }),
          permit(-2, { docType: 'vehicle-insurance', docLabel: 'Insurance' }),
          { vehicleReg: 'BR09GC8009', docType: 'fitness-license-by-rto', docLabel: 'Fitness', daysLeft: 12, validUntil: '2026-12-06' },
          { vehicleReg: 'BR09GC8009', docType: 'calibration-certificate', docLabel: 'Calibration', daysLeft: 0, validUntil: '2026-11-24' },
        ],
      }),
      'one paper not drawn': paper({ items: many.slice(0, 8), moreCount: 1 }),
      'seven papers not drawn': paper({ items: many, moreCount: 5 }),
      'an outlet paper': paper({ scope: 'outlet', askId: 'a1', items: [{ docType: 'fire-noc', docLabel: 'Fire NOC', daysLeft: 12, validUntil: '2026-12-06' }] }),
      'everything has run out': paper({ allLapsed: true, items: many.slice(0, 3).map((i) => ({ ...i, daysLeft: -3 })), moreCount: 2 }),
      'nothing running out': paper({ items: [] }),
    };
    const out: Record<string, unknown> = {};
    for (const [name, data] of Object.entries(sheets)) {
      for (const lang of FOUR) {
        const Overlay = paperView.Overlay;
        const { container, unmount } = render(<Overlay data={data} report={reportOf('paper_expiry')} lang={lang} />);
        out[`${name} / ${lang}`] = {
          paragraphs: Array.from(container.querySelectorAll('p')).map((p) => p.textContent),
          leaves: Array.from(container.querySelectorAll('li[data-status]')).map((li) => li.textContent),
          share: oneLine(paperView.share(data, lang)),
          headline: paperView.headline(data, lang),
        };
        unmount();
      }
    }
    expect(out).toMatchInlineSnapshot(`
      {
        "a tanker with dates / en": {
          "headline": "Road permit of BR01GA1234 ends in 3 days (+3 more)",
          "leaves": [
            "Road permit, 3 days leftRoad permit3days leftUntil 27 Nov",
            "Insurance, ran out 2 days agoInsuranceRan out2days ago",
            "Fitness certificate, 12 days leftFitness certificate12days leftUntil 6 Dec",
            "Calibration certificate, Last dayCalibration certificateLast dayUntil 24 Nov",
          ],
          "paragraphs": [
            "Road permit of BR01GA1234 ends in 3 days.",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "Days counted from 24 Nov",
          ],
          "share": "Papers running out (as of 24 Nov) ⏎ BR01GA1234 · Road permit: ends in 3 days (27 Nov) ⏎ BR01GA1234 · Insurance: ran out 2 days ago ⏎ BR09GC8009 · Fitness certificate: ends in 12 days (6 Dec) ⏎ BR09GC8009 · Calibration certificate: ends today (24 Nov)",
        },
        "a tanker with dates / hi": {
          "headline": "BR01GA1234 का रोड परमिट 3 दिन में खत्म होगा (और 3)",
          "leaves": [
            "रोड परमिट, 3 दिन बाकीरोड परमिट3दिन बाकीतक: 27 नवंबर",
            "गाड़ी का बीमा, 2 दिन पहले खत्म हो गयागाड़ी का बीमाखत्म हो गया2दिन पहले",
            "फ़िटनेस सर्टिफ़िकेट, 12 दिन बाकीफ़िटनेस सर्टिफ़िकेट12दिन बाकीतक: 6 दिसंबर",
            "कैलिब्रेशन सर्टिफ़िकेट, आख़िरी दिनकैलिब्रेशन सर्टिफ़िकेटआख़िरी दिनतक: 24 नवंबर",
          ],
          "paragraphs": [
            "BR01GA1234 का रोड परमिट 3 दिन में खत्म होगा।",
            "अथॉरिटी से रिन्यू करवाएँ। नई तारीख़ हमें रोज़ की जाँच में दिख जाएगी। आपको कुछ अपलोड नहीं करना।",
            "दिनों की गिनती 24 नवंबर से",
          ],
          "share": "कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR01GA1234 · रोड परमिट: 3 दिन में खत्म होगा (27 नवंबर) ⏎ BR01GA1234 · गाड़ी का बीमा: 2 दिन पहले खत्म हो गया ⏎ BR09GC8009 · फ़िटनेस सर्टिफ़िकेट: 12 दिन में खत्म होगा (6 दिसंबर) ⏎ BR09GC8009 · कैलिब्रेशन सर्टिफ़िकेट: आज खत्म हो रहा है (24 नवंबर)",
        },
        "a tanker with dates / hl": {
          "headline": "BR01GA1234 ka Road permit 3 din mein khatam hoga (aur 3)",
          "leaves": [
            "Road permit, 3 din baakiRoad permit3din baakiTak: 27 Nov",
            "Gaadi ka beema, 2 din pehle khatam ho gayaGaadi ka beemaKhatam ho gaya2din pehle",
            "Fitness certificate, 12 din baakiFitness certificate12din baakiTak: 6 Dec",
            "Calibration certificate, Aakhri dinCalibration certificateAakhri dinTak: 24 Nov",
          ],
          "paragraphs": [
            "BR01GA1234 ka Road permit 3 din mein khatam hoga.",
            "Authority se renew karwayein. Nayi date hamein roz ki jaanch mein dikh jayegi. Aapko kuch upload nahi karna.",
            "Din ki ginti 24 Nov se",
          ],
          "share": "Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR01GA1234 · Road permit: 3 din mein khatam hoga (27 Nov) ⏎ BR01GA1234 · Gaadi ka beema: 2 din pehle khatam ho gaya ⏎ BR09GC8009 · Fitness certificate: 12 din mein khatam hoga (6 Dec) ⏎ BR09GC8009 · Calibration certificate: aaj khatam ho raha hai (24 Nov)",
        },
        "a tanker with dates / or": {
          "headline": "Road permit of BR01GA1234 ends in 3 days (+3 ଅଧିକ)",
          "leaves": [
            "Road permit, 3 days leftRoad permit3days leftUntil 27 Nov",
            "Insurance, ran out 2 days agoInsuranceRan out2days ago",
            "Fitness certificate, 12 days leftFitness certificate12days leftUntil 6 Dec",
            "କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍, Last dayକ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍Last dayUntil 24 Nov",
          ],
          "paragraphs": [
            "Road permit of BR01GA1234 ends in 3 days.",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "24 ନଭେମ୍ବର ରୁ ଦିନ ଗଣାଯାଇଛି",
          ],
          "share": "କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR01GA1234 · Road permit: ends in 3 days (27 ନଭେମ୍ବର) ⏎ BR01GA1234 · Insurance: ran out 2 days ago ⏎ BR09GC8009 · Fitness certificate: ends in 12 days (6 ଡିସେମ୍ବର) ⏎ BR09GC8009 · କ୍ୟାଲିବ୍ରେସନ୍ ସାର୍ଟିଫିକେଟ୍: ends today (24 ନଭେମ୍ବର)",
        },
        "an outlet paper / en": {
          "headline": "Fire NOC ends in 12 days",
          "leaves": [
            "Fire NOC, 12 days leftFire NOC12days leftUntil 6 Dec",
          ],
          "paragraphs": [
            "Fire NOC ends in 12 days.",
            "Please send us the new paper. We will file it.",
            "Days counted from 24 Nov",
          ],
          "share": "Papers running out (as of 24 Nov) ⏎ Fire NOC: ends in 12 days (6 Dec)",
        },
        "an outlet paper / hi": {
          "headline": "Fire NOC 12 दिन में खत्म होगा",
          "leaves": [
            "Fire NOC, 12 दिन बाकीFire NOC12दिन बाकीतक: 6 दिसंबर",
          ],
          "paragraphs": [
            "Fire NOC 12 दिन में खत्म होगा।",
            "कृपया नया कागज़ हमें भेज दीजिए। फाइल हम कर देंगे।",
            "दिनों की गिनती 24 नवंबर से",
          ],
          "share": "कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ Fire NOC: 12 दिन में खत्म होगा (6 दिसंबर)",
        },
        "an outlet paper / hl": {
          "headline": "Fire NOC 12 din mein khatam hoga",
          "leaves": [
            "Fire NOC, 12 din baakiFire NOC12din baakiTak: 6 Dec",
          ],
          "paragraphs": [
            "Fire NOC 12 din mein khatam hoga.",
            "Kripya naya kagaz hamein bhej dijiye. File hum kar denge.",
            "Din ki ginti 24 Nov se",
          ],
          "share": "Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ Fire NOC: 12 din mein khatam hoga (6 Dec)",
        },
        "an outlet paper / or": {
          "headline": "Fire NOC ends in 12 days",
          "leaves": [
            "Fire NOC, 12 days leftFire NOC12days leftUntil 6 Dec",
          ],
          "paragraphs": [
            "Fire NOC ends in 12 days.",
            "Please send us the new paper. We will file it.",
            "24 ନଭେମ୍ବର ରୁ ଦିନ ଗଣାଯାଇଛି",
          ],
          "share": "କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ Fire NOC: ends in 12 days (6 ଡିସେମ୍ବର)",
        },
        "everything has run out / en": {
          "headline": "Road permit of BR00XX0000 ran out 3 days ago (+4 more)",
          "leaves": [
            "Road permit, ran out 3 days agoRoad permitRan out3days ago",
            "Road permit, ran out 3 days agoRoad permitRan out3days ago",
            "Road permit, ran out 3 days agoRoad permitRan out3days ago",
          ],
          "paragraphs": [
            "Road permit of BR00XX0000 ran out 3 days ago.",
            "Every paper on this list has run out.",
            "and 2 more papers",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "Days counted from 24 Nov",
          ],
          "share": "Papers running out (as of 24 Nov) ⏎ BR00XX0000 · Road permit: ran out 3 days ago ⏎ BR01XX0001 · Road permit: ran out 3 days ago ⏎ BR02XX0002 · Road permit: ran out 3 days ago ⏎ and 2 more",
        },
        "everything has run out / hi": {
          "headline": "BR00XX0000 का रोड परमिट 3 दिन पहले खत्म हो गया (और 4)",
          "leaves": [
            "रोड परमिट, 3 दिन पहले खत्म हो गयारोड परमिटखत्म हो गया3दिन पहले",
            "रोड परमिट, 3 दिन पहले खत्म हो गयारोड परमिटखत्म हो गया3दिन पहले",
            "रोड परमिट, 3 दिन पहले खत्म हो गयारोड परमिटखत्म हो गया3दिन पहले",
          ],
          "paragraphs": [
            "BR00XX0000 का रोड परमिट 3 दिन पहले खत्म हो गया।",
            "इस सूची के सभी कागज़ खत्म हो चुके हैं।",
            "और 2 कागज़",
            "अथॉरिटी से रिन्यू करवाएँ। नई तारीख़ हमें रोज़ की जाँच में दिख जाएगी। आपको कुछ अपलोड नहीं करना।",
            "दिनों की गिनती 24 नवंबर से",
          ],
          "share": "कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR00XX0000 · रोड परमिट: 3 दिन पहले खत्म हो गया ⏎ BR01XX0001 · रोड परमिट: 3 दिन पहले खत्म हो गया ⏎ BR02XX0002 · रोड परमिट: 3 दिन पहले खत्म हो गया ⏎ और 2 कागज़",
        },
        "everything has run out / hl": {
          "headline": "BR00XX0000 ka Road permit 3 din pehle khatam ho gaya (aur 4)",
          "leaves": [
            "Road permit, 3 din pehle khatam ho gayaRoad permitKhatam ho gaya3din pehle",
            "Road permit, 3 din pehle khatam ho gayaRoad permitKhatam ho gaya3din pehle",
            "Road permit, 3 din pehle khatam ho gayaRoad permitKhatam ho gaya3din pehle",
          ],
          "paragraphs": [
            "BR00XX0000 ka Road permit 3 din pehle khatam ho gaya.",
            "Is list ke sabhi kagaz khatam ho chuke hain.",
            "Aur 2 kagaz",
            "Authority se renew karwayein. Nayi date hamein roz ki jaanch mein dikh jayegi. Aapko kuch upload nahi karna.",
            "Din ki ginti 24 Nov se",
          ],
          "share": "Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR00XX0000 · Road permit: 3 din pehle khatam ho gaya ⏎ BR01XX0001 · Road permit: 3 din pehle khatam ho gaya ⏎ BR02XX0002 · Road permit: 3 din pehle khatam ho gaya ⏎ Aur 2 kagaz",
        },
        "everything has run out / or": {
          "headline": "Road permit of BR00XX0000 ran out 3 days ago (+4 ଅଧିକ)",
          "leaves": [
            "Road permit, ran out 3 days agoRoad permitRan out3days ago",
            "Road permit, ran out 3 days agoRoad permitRan out3days ago",
            "Road permit, ran out 3 days agoRoad permitRan out3days ago",
          ],
          "paragraphs": [
            "Road permit of BR00XX0000 ran out 3 days ago.",
            "Every paper on this list has run out.",
            "and 2 more papers",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "24 ନଭେମ୍ବର ରୁ ଦିନ ଗଣାଯାଇଛି",
          ],
          "share": "କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR00XX0000 · Road permit: ran out 3 days ago ⏎ BR01XX0001 · Road permit: ran out 3 days ago ⏎ BR02XX0002 · Road permit: ran out 3 days ago ⏎ and 2 more",
        },
        "nothing running out / en": {
          "headline": "Papers running out",
          "leaves": [],
          "paragraphs": [
            "No paper is running out.",
            "Days counted from 24 Nov",
          ],
          "share": "Papers running out (as of 24 Nov)",
        },
        "nothing running out / hi": {
          "headline": "कागज़ खत्म होने वाले",
          "leaves": [],
          "paragraphs": [
            "कोई कागज़ खत्म होने वाला नहीं है।",
            "दिनों की गिनती 24 नवंबर से",
          ],
          "share": "कागज़ खत्म होने वाले (24 नवंबर तक का हाल)",
        },
        "nothing running out / hl": {
          "headline": "Kagaz khatam hone wale",
          "leaves": [],
          "paragraphs": [
            "Koi kagaz khatam hone wala nahi hai.",
            "Din ki ginti 24 Nov se",
          ],
          "share": "Kagaz khatam hone wale (24 Nov tak ka haal)",
        },
        "nothing running out / or": {
          "headline": "କାଗଜପତ୍ର ଶେଷ ହେବାକୁ ଯାଉଛି",
          "leaves": [],
          "paragraphs": [
            "No paper is running out.",
            "24 ନଭେମ୍ବର ରୁ ଦିନ ଗଣାଯାଇଛି",
          ],
          "share": "କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ)",
        },
        "one paper not drawn / en": {
          "headline": "Road permit of BR00XX0000 ends in 3 days (+8 more)",
          "leaves": [
            "Road permit, 3 days leftRoad permit3days left",
            "Road permit, 4 days leftRoad permit4days left",
            "Road permit, 5 days leftRoad permit5days left",
            "Road permit, 6 days leftRoad permit6days left",
            "Road permit, 7 days leftRoad permit7days left",
            "Road permit, 8 days leftRoad permit8days left",
            "Road permit, 9 days leftRoad permit9days left",
            "Road permit, 10 days leftRoad permit10days left",
          ],
          "paragraphs": [
            "Road permit of BR00XX0000 ends in 3 days.",
            "and 1 more paper",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "Days counted from 24 Nov",
          ],
          "share": "Papers running out (as of 24 Nov) ⏎ BR00XX0000 · Road permit: ends in 3 days ⏎ BR01XX0001 · Road permit: ends in 4 days ⏎ BR02XX0002 · Road permit: ends in 5 days ⏎ BR03XX0003 · Road permit: ends in 6 days ⏎ BR04XX0004 · Road permit: ends in 7 days ⏎ BR05XX0005 · Road permit: ends in 8 days ⏎ BR06XX0006 · Road permit: ends in 9 days ⏎ BR07XX0007 · Road permit: ends in 10 days ⏎ and 1 more",
        },
        "one paper not drawn / hi": {
          "headline": "BR00XX0000 का रोड परमिट 3 दिन में खत्म होगा (और 8)",
          "leaves": [
            "रोड परमिट, 3 दिन बाकीरोड परमिट3दिन बाकी",
            "रोड परमिट, 4 दिन बाकीरोड परमिट4दिन बाकी",
            "रोड परमिट, 5 दिन बाकीरोड परमिट5दिन बाकी",
            "रोड परमिट, 6 दिन बाकीरोड परमिट6दिन बाकी",
            "रोड परमिट, 7 दिन बाकीरोड परमिट7दिन बाकी",
            "रोड परमिट, 8 दिन बाकीरोड परमिट8दिन बाकी",
            "रोड परमिट, 9 दिन बाकीरोड परमिट9दिन बाकी",
            "रोड परमिट, 10 दिन बाकीरोड परमिट10दिन बाकी",
          ],
          "paragraphs": [
            "BR00XX0000 का रोड परमिट 3 दिन में खत्म होगा।",
            "और 1 कागज़",
            "अथॉरिटी से रिन्यू करवाएँ। नई तारीख़ हमें रोज़ की जाँच में दिख जाएगी। आपको कुछ अपलोड नहीं करना।",
            "दिनों की गिनती 24 नवंबर से",
          ],
          "share": "कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR00XX0000 · रोड परमिट: 3 दिन में खत्म होगा ⏎ BR01XX0001 · रोड परमिट: 4 दिन में खत्म होगा ⏎ BR02XX0002 · रोड परमिट: 5 दिन में खत्म होगा ⏎ BR03XX0003 · रोड परमिट: 6 दिन में खत्म होगा ⏎ BR04XX0004 · रोड परमिट: 7 दिन में खत्म होगा ⏎ BR05XX0005 · रोड परमिट: 8 दिन में खत्म होगा ⏎ BR06XX0006 · रोड परमिट: 9 दिन में खत्म होगा ⏎ BR07XX0007 · रोड परमिट: 10 दिन में खत्म होगा ⏎ और 1 कागज़",
        },
        "one paper not drawn / hl": {
          "headline": "BR00XX0000 ka Road permit 3 din mein khatam hoga (aur 8)",
          "leaves": [
            "Road permit, 3 din baakiRoad permit3din baaki",
            "Road permit, 4 din baakiRoad permit4din baaki",
            "Road permit, 5 din baakiRoad permit5din baaki",
            "Road permit, 6 din baakiRoad permit6din baaki",
            "Road permit, 7 din baakiRoad permit7din baaki",
            "Road permit, 8 din baakiRoad permit8din baaki",
            "Road permit, 9 din baakiRoad permit9din baaki",
            "Road permit, 10 din baakiRoad permit10din baaki",
          ],
          "paragraphs": [
            "BR00XX0000 ka Road permit 3 din mein khatam hoga.",
            "Aur 1 kagaz",
            "Authority se renew karwayein. Nayi date hamein roz ki jaanch mein dikh jayegi. Aapko kuch upload nahi karna.",
            "Din ki ginti 24 Nov se",
          ],
          "share": "Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR00XX0000 · Road permit: 3 din mein khatam hoga ⏎ BR01XX0001 · Road permit: 4 din mein khatam hoga ⏎ BR02XX0002 · Road permit: 5 din mein khatam hoga ⏎ BR03XX0003 · Road permit: 6 din mein khatam hoga ⏎ BR04XX0004 · Road permit: 7 din mein khatam hoga ⏎ BR05XX0005 · Road permit: 8 din mein khatam hoga ⏎ BR06XX0006 · Road permit: 9 din mein khatam hoga ⏎ BR07XX0007 · Road permit: 10 din mein khatam hoga ⏎ Aur 1 kagaz",
        },
        "one paper not drawn / or": {
          "headline": "Road permit of BR00XX0000 ends in 3 days (+8 ଅଧିକ)",
          "leaves": [
            "Road permit, 3 days leftRoad permit3days left",
            "Road permit, 4 days leftRoad permit4days left",
            "Road permit, 5 days leftRoad permit5days left",
            "Road permit, 6 days leftRoad permit6days left",
            "Road permit, 7 days leftRoad permit7days left",
            "Road permit, 8 days leftRoad permit8days left",
            "Road permit, 9 days leftRoad permit9days left",
            "Road permit, 10 days leftRoad permit10days left",
          ],
          "paragraphs": [
            "Road permit of BR00XX0000 ends in 3 days.",
            "and 1 more paper",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "24 ନଭେମ୍ବର ରୁ ଦିନ ଗଣାଯାଇଛି",
          ],
          "share": "କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR00XX0000 · Road permit: ends in 3 days ⏎ BR01XX0001 · Road permit: ends in 4 days ⏎ BR02XX0002 · Road permit: ends in 5 days ⏎ BR03XX0003 · Road permit: ends in 6 days ⏎ BR04XX0004 · Road permit: ends in 7 days ⏎ BR05XX0005 · Road permit: ends in 8 days ⏎ BR06XX0006 · Road permit: ends in 9 days ⏎ BR07XX0007 · Road permit: ends in 10 days ⏎ and 1 more",
        },
        "seven papers not drawn / en": {
          "headline": "Road permit of BR00XX0000 ends in 3 days (+14 more)",
          "leaves": [
            "Road permit, 3 days leftRoad permit3days left",
            "Road permit, 4 days leftRoad permit4days left",
            "Road permit, 5 days leftRoad permit5days left",
            "Road permit, 6 days leftRoad permit6days left",
            "Road permit, 7 days leftRoad permit7days left",
            "Road permit, 8 days leftRoad permit8days left",
            "Road permit, 9 days leftRoad permit9days left",
            "Road permit, 10 days leftRoad permit10days left",
          ],
          "paragraphs": [
            "Road permit of BR00XX0000 ends in 3 days.",
            "and 7 more papers",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "Days counted from 24 Nov",
          ],
          "share": "Papers running out (as of 24 Nov) ⏎ BR00XX0000 · Road permit: ends in 3 days ⏎ BR01XX0001 · Road permit: ends in 4 days ⏎ BR02XX0002 · Road permit: ends in 5 days ⏎ BR03XX0003 · Road permit: ends in 6 days ⏎ BR04XX0004 · Road permit: ends in 7 days ⏎ BR05XX0005 · Road permit: ends in 8 days ⏎ BR06XX0006 · Road permit: ends in 9 days ⏎ BR07XX0007 · Road permit: ends in 10 days ⏎ BR08XX0008 · Road permit: ends in 11 days ⏎ BR09XX0009 · Road permit: ends in 12 days ⏎ and 5 more",
        },
        "seven papers not drawn / hi": {
          "headline": "BR00XX0000 का रोड परमिट 3 दिन में खत्म होगा (और 14)",
          "leaves": [
            "रोड परमिट, 3 दिन बाकीरोड परमिट3दिन बाकी",
            "रोड परमिट, 4 दिन बाकीरोड परमिट4दिन बाकी",
            "रोड परमिट, 5 दिन बाकीरोड परमिट5दिन बाकी",
            "रोड परमिट, 6 दिन बाकीरोड परमिट6दिन बाकी",
            "रोड परमिट, 7 दिन बाकीरोड परमिट7दिन बाकी",
            "रोड परमिट, 8 दिन बाकीरोड परमिट8दिन बाकी",
            "रोड परमिट, 9 दिन बाकीरोड परमिट9दिन बाकी",
            "रोड परमिट, 10 दिन बाकीरोड परमिट10दिन बाकी",
          ],
          "paragraphs": [
            "BR00XX0000 का रोड परमिट 3 दिन में खत्म होगा।",
            "और 7 कागज़",
            "अथॉरिटी से रिन्यू करवाएँ। नई तारीख़ हमें रोज़ की जाँच में दिख जाएगी। आपको कुछ अपलोड नहीं करना।",
            "दिनों की गिनती 24 नवंबर से",
          ],
          "share": "कागज़ खत्म होने वाले (24 नवंबर तक का हाल) ⏎ BR00XX0000 · रोड परमिट: 3 दिन में खत्म होगा ⏎ BR01XX0001 · रोड परमिट: 4 दिन में खत्म होगा ⏎ BR02XX0002 · रोड परमिट: 5 दिन में खत्म होगा ⏎ BR03XX0003 · रोड परमिट: 6 दिन में खत्म होगा ⏎ BR04XX0004 · रोड परमिट: 7 दिन में खत्म होगा ⏎ BR05XX0005 · रोड परमिट: 8 दिन में खत्म होगा ⏎ BR06XX0006 · रोड परमिट: 9 दिन में खत्म होगा ⏎ BR07XX0007 · रोड परमिट: 10 दिन में खत्म होगा ⏎ BR08XX0008 · रोड परमिट: 11 दिन में खत्म होगा ⏎ BR09XX0009 · रोड परमिट: 12 दिन में खत्म होगा ⏎ और 5 कागज़",
        },
        "seven papers not drawn / hl": {
          "headline": "BR00XX0000 ka Road permit 3 din mein khatam hoga (aur 14)",
          "leaves": [
            "Road permit, 3 din baakiRoad permit3din baaki",
            "Road permit, 4 din baakiRoad permit4din baaki",
            "Road permit, 5 din baakiRoad permit5din baaki",
            "Road permit, 6 din baakiRoad permit6din baaki",
            "Road permit, 7 din baakiRoad permit7din baaki",
            "Road permit, 8 din baakiRoad permit8din baaki",
            "Road permit, 9 din baakiRoad permit9din baaki",
            "Road permit, 10 din baakiRoad permit10din baaki",
          ],
          "paragraphs": [
            "BR00XX0000 ka Road permit 3 din mein khatam hoga.",
            "Aur 7 kagaz",
            "Authority se renew karwayein. Nayi date hamein roz ki jaanch mein dikh jayegi. Aapko kuch upload nahi karna.",
            "Din ki ginti 24 Nov se",
          ],
          "share": "Kagaz khatam hone wale (24 Nov tak ka haal) ⏎ BR00XX0000 · Road permit: 3 din mein khatam hoga ⏎ BR01XX0001 · Road permit: 4 din mein khatam hoga ⏎ BR02XX0002 · Road permit: 5 din mein khatam hoga ⏎ BR03XX0003 · Road permit: 6 din mein khatam hoga ⏎ BR04XX0004 · Road permit: 7 din mein khatam hoga ⏎ BR05XX0005 · Road permit: 8 din mein khatam hoga ⏎ BR06XX0006 · Road permit: 9 din mein khatam hoga ⏎ BR07XX0007 · Road permit: 10 din mein khatam hoga ⏎ BR08XX0008 · Road permit: 11 din mein khatam hoga ⏎ BR09XX0009 · Road permit: 12 din mein khatam hoga ⏎ Aur 5 kagaz",
        },
        "seven papers not drawn / or": {
          "headline": "Road permit of BR00XX0000 ends in 3 days (+14 ଅଧିକ)",
          "leaves": [
            "Road permit, 3 days leftRoad permit3days left",
            "Road permit, 4 days leftRoad permit4days left",
            "Road permit, 5 days leftRoad permit5days left",
            "Road permit, 6 days leftRoad permit6days left",
            "Road permit, 7 days leftRoad permit7days left",
            "Road permit, 8 days leftRoad permit8days left",
            "Road permit, 9 days leftRoad permit9days left",
            "Road permit, 10 days leftRoad permit10days left",
          ],
          "paragraphs": [
            "Road permit of BR00XX0000 ends in 3 days.",
            "and 7 more papers",
            "Renew with the authority. We will see the new date in our daily read. Nothing to upload.",
            "24 ନଭେମ୍ବର ରୁ ଦିନ ଗଣାଯାଇଛି",
          ],
          "share": "କାଗଜପତ୍ର ସରି ଆସୁଛି (24 ନଭେମ୍ବର ଅନୁଯାୟୀ) ⏎ BR00XX0000 · Road permit: ends in 3 days ⏎ BR01XX0001 · Road permit: ends in 4 days ⏎ BR02XX0002 · Road permit: ends in 5 days ⏎ BR03XX0003 · Road permit: ends in 6 days ⏎ BR04XX0004 · Road permit: ends in 7 days ⏎ BR05XX0005 · Road permit: ends in 8 days ⏎ BR06XX0006 · Road permit: ends in 9 days ⏎ BR07XX0007 · Road permit: ends in 10 days ⏎ BR08XX0008 · Road permit: ends in 11 days ⏎ BR09XX0009 · Road permit: ends in 12 days ⏎ and 5 more",
        },
      }
    `);
  });
});

// ── mock drill ──────────────────────────────────────────────────────────────

const filed = (over: Partial<MockDrillData> = {}): MockDrillData => ({
  kind: 'mock_drill',
  v: 1,
  outletCode: '1E',
  stage: 'filed',
  submissionId: 's1',
  mode: 'new',
  scenario: { id: 'sc1', family: 'fire', label: 'Fire at the dispensing area' },
  drillDay: '2026-11-22',
  startTime: '11:00',
  durationMinutes: 30,
  allClear: '2026-11-22 11:30',
  level: '1',
  personsPresent: 12,
  headCountShort: 0,
  response: [{ step: 0, expectedSec: 60, actualSec: 45 }],
  photos: [{ key: 'k/p1.jpg', mime: 'image/jpeg', size: 1 }],
  filedAt: '2026-11-23T08:00:00.000Z',
  portalState: 'pending_approval',
  ...over,
});

const DRILLS: Record<string, MockDrillData> = {
  'twelve present, none short': filed(),
  'fourteen present, two short': filed({ personsPresent: 14, headCountShort: 2 }),
  'one present, one short': filed({ personsPresent: 1, headCountShort: 1 }),
  'six present, no head count': filed({ personsPresent: 6, headCountShort: undefined }),
  'no people recorded': filed({ personsPresent: undefined, headCountShort: undefined }),
  'no start time, no all clear': filed({ startTime: undefined, allClear: undefined }),
};

describe('mock drill: Hindi, Hinglish, English and Odia read as they did', () => {
  afterEach(() => cleanup());

  it('every paragraph of the sheet (the people line among them), the headline and the share text', () => {
    const out: Record<string, unknown> = {};
    for (const [name, data] of Object.entries(DRILLS)) {
      for (const lang of FOUR) {
        const Overlay = drillView.Overlay;
        const { container, unmount } = render(
          <Overlay data={data} report={reportOf('mock_drill', [signedPhoto('k/p1.jpg', 'https://signed/1')])} lang={lang} />,
        );
        out[`${name} / ${lang}`] = {
          paragraphs: paragraphs(container),
          headline: drillView.headline(data, lang),
          share: oneLine(drillView.share(data, lang)),
        };
        unmount();
      }
    }
    expect(out).toMatchInlineSnapshot(`
      {
        "fourteen present, two short / en": {
          "headline": "Mock drill filed, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 14. Head count short 2.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Level 1 drill</p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Mock drill filed, 22 Nov, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 14",
        },
        "fourteen present, two short / hi": {
          "headline": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपकी मॉक ड्रिल रिपोर्ट IndianOil के पोर्टल पर जमा कर दी है।</p>",
            "<p class="text-body text-text leading-[1.7] ">मौजूद लोग: 14। गिनती में कम: 2।</p>",
            "<p class="text-body text-text leading-[1.7] text-text-muted">ड्रिल का लेवल 1</p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट ⏎ शुरू: सुबह 11:00 · सब ठीक: सुबह 11:30 ⏎ मौजूद लोग: 14",
        },
        "fourteen present, two short / hl": {
          "headline": "Mock drill jama, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapki mock drill report IndianOil ke portal par jama kar di hai.</p>",
            "<p class="text-body text-text leading-normal ">Maujood log: 14. Ginti mein kam: 2.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Drill ka level 1</p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Mock drill jama, 22 Nov, 30 min ⏎ Shuru: 11:00 am · All clear: 11:30 am ⏎ Maujood log: 14",
        },
        "fourteen present, two short / or": {
          "headline": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 14. Head count short 2.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">ସ୍ତର 1 ଡ୍ରିଲ୍</p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 14",
        },
        "no people recorded / en": {
          "headline": "Mock drill filed, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Level 1 drill</p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Mock drill filed, 22 Nov, 30 min ⏎ Started 11:00 am · All clear 11:30 am",
        },
        "no people recorded / hi": {
          "headline": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपकी मॉक ड्रिल रिपोर्ट IndianOil के पोर्टल पर जमा कर दी है।</p>",
            "<p class="text-body text-text leading-[1.7] text-text-muted">ड्रिल का लेवल 1</p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट ⏎ शुरू: सुबह 11:00 · सब ठीक: सुबह 11:30",
        },
        "no people recorded / hl": {
          "headline": "Mock drill jama, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapki mock drill report IndianOil ke portal par jama kar di hai.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Drill ka level 1</p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Mock drill jama, 22 Nov, 30 min ⏎ Shuru: 11:00 am · All clear: 11:30 am",
        },
        "no people recorded / or": {
          "headline": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">ସ୍ତର 1 ଡ୍ରିଲ୍</p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min ⏎ Started 11:00 am · All clear 11:30 am",
        },
        "no start time, no all clear / en": {
          "headline": "Mock drill filed, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 12. Head count short 0.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Level 1 drill</p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Mock drill filed, 22 Nov, 30 min ⏎ People present 12",
        },
        "no start time, no all clear / hi": {
          "headline": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपकी मॉक ड्रिल रिपोर्ट IndianOil के पोर्टल पर जमा कर दी है।</p>",
            "<p class="text-body text-text leading-[1.7] ">मौजूद लोग: 12। गिनती में कम: 0।</p>",
            "<p class="text-body text-text leading-[1.7] text-text-muted">ड्रिल का लेवल 1</p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट ⏎ मौजूद लोग: 12",
        },
        "no start time, no all clear / hl": {
          "headline": "Mock drill jama, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapki mock drill report IndianOil ke portal par jama kar di hai.</p>",
            "<p class="text-body text-text leading-normal ">Maujood log: 12. Ginti mein kam: 0.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Drill ka level 1</p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Mock drill jama, 22 Nov, 30 min ⏎ Maujood log: 12",
        },
        "no start time, no all clear / or": {
          "headline": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 12. Head count short 0.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">ସ୍ତର 1 ଡ୍ରିଲ୍</p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min ⏎ People present 12",
        },
        "one present, one short / en": {
          "headline": "Mock drill filed, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 1. Head count short 1.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Level 1 drill</p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Mock drill filed, 22 Nov, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 1",
        },
        "one present, one short / hi": {
          "headline": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपकी मॉक ड्रिल रिपोर्ट IndianOil के पोर्टल पर जमा कर दी है।</p>",
            "<p class="text-body text-text leading-[1.7] ">मौजूद लोग: 1। गिनती में कम: 1।</p>",
            "<p class="text-body text-text leading-[1.7] text-text-muted">ड्रिल का लेवल 1</p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट ⏎ शुरू: सुबह 11:00 · सब ठीक: सुबह 11:30 ⏎ मौजूद लोग: 1",
        },
        "one present, one short / hl": {
          "headline": "Mock drill jama, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapki mock drill report IndianOil ke portal par jama kar di hai.</p>",
            "<p class="text-body text-text leading-normal ">Maujood log: 1. Ginti mein kam: 1.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Drill ka level 1</p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Mock drill jama, 22 Nov, 30 min ⏎ Shuru: 11:00 am · All clear: 11:30 am ⏎ Maujood log: 1",
        },
        "one present, one short / or": {
          "headline": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 1. Head count short 1.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">ସ୍ତର 1 ଡ୍ରିଲ୍</p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 1",
        },
        "six present, no head count / en": {
          "headline": "Mock drill filed, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 6.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Level 1 drill</p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Mock drill filed, 22 Nov, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 6",
        },
        "six present, no head count / hi": {
          "headline": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपकी मॉक ड्रिल रिपोर्ट IndianOil के पोर्टल पर जमा कर दी है।</p>",
            "<p class="text-body text-text leading-[1.7] ">मौजूद लोग: 6।</p>",
            "<p class="text-body text-text leading-[1.7] text-text-muted">ड्रिल का लेवल 1</p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट ⏎ शुरू: सुबह 11:00 · सब ठीक: सुबह 11:30 ⏎ मौजूद लोग: 6",
        },
        "six present, no head count / hl": {
          "headline": "Mock drill jama, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapki mock drill report IndianOil ke portal par jama kar di hai.</p>",
            "<p class="text-body text-text leading-normal ">Maujood log: 6.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Drill ka level 1</p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Mock drill jama, 22 Nov, 30 min ⏎ Shuru: 11:00 am · All clear: 11:30 am ⏎ Maujood log: 6",
        },
        "six present, no head count / or": {
          "headline": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 6.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">ସ୍ତର 1 ଡ୍ରିଲ୍</p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 6",
        },
        "twelve present, none short / en": {
          "headline": "Mock drill filed, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 12. Head count short 0.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Level 1 drill</p>",
            "<p class="text-body text-text-muted leading-normal">Filed by MDG's team on IndianOil's portal for you.</p>",
          ],
          "share": "Mock drill filed, 22 Nov, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 12",
        },
        "twelve present, none short / hi": {
          "headline": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट",
          "paragraphs": [
            "<p class="text-heading text-text leading-[1.7]">हमने आपकी मॉक ड्रिल रिपोर्ट IndianOil के पोर्टल पर जमा कर दी है।</p>",
            "<p class="text-body text-text leading-[1.7] ">मौजूद लोग: 12। गिनती में कम: 0।</p>",
            "<p class="text-body text-text leading-[1.7] text-text-muted">ड्रिल का लेवल 1</p>",
            "<p class="text-body text-text-muted leading-[1.7]">MDG की टीम ने आपके लिए IndianOil के पोर्टल पर यह भरा है।</p>",
          ],
          "share": "मॉक ड्रिल जमा, 22 नवंबर, 30 मिनट ⏎ शुरू: सुबह 11:00 · सब ठीक: सुबह 11:30 ⏎ मौजूद लोग: 12",
        },
        "twelve present, none short / hl": {
          "headline": "Mock drill jama, 22 Nov, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">Humne aapki mock drill report IndianOil ke portal par jama kar di hai.</p>",
            "<p class="text-body text-text leading-normal ">Maujood log: 12. Ginti mein kam: 0.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">Drill ka level 1</p>",
            "<p class="text-body text-text-muted leading-normal">MDG ki team ne aapke liye IndianOil ke portal par yeh bhara hai.</p>",
          ],
          "share": "Mock drill jama, 22 Nov, 30 min ⏎ Shuru: 11:00 am · All clear: 11:30 am ⏎ Maujood log: 12",
        },
        "twelve present, none short / or": {
          "headline": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min",
          "paragraphs": [
            "<p class="text-heading text-text leading-normal">We filed your mock drill report on IndianOil's portal.</p>",
            "<p class="text-body text-text leading-normal ">People present 12. Head count short 0.</p>",
            "<p class="text-body text-text leading-normal text-text-muted">ସ୍ତର 1 ଡ୍ରିଲ୍</p>",
            "<p class="text-body text-text-muted leading-normal">ଆପଣଙ୍କ ପାଇଁ IndianOil ର ପୋର୍ଟାଲ୍‌ରେ MDG ଟିମ୍ ଦାଖଲ କରିଛି।</p>",
          ],
          "share": "Mock drill filed, 22 ନଭେମ୍ବର, 30 min ⏎ Started 11:00 am · All clear 11:30 am ⏎ People present 12",
        },
      }
    `);
  });
});
