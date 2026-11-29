/**
 * Each reader in their own language (owner, 20 Nov 2026): an English owner and a
 * Hindi manager in the same group each see MDG's card and words in theirs, and a
 * translated message offers the writer's own words with one tap.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';
import { makeMessage } from '@/test/utils';
import type { Attachment } from '@dk/shared/types';

import { MessageBubble } from './MessageBubble';
import { readerBody, withReaderPictures } from './readerLanguage';

afterEach(() => {
  cleanup();
  useLangStore.setState({ lang: 'en', explicit: false });
});

const card = (lang: string): Attachment => ({
  storageKey: `chat/c1/card-${lang}.png`,
  filename: `card-${lang}.png`,
  contentType: 'image/png',
  size: 10,
  kind: 'image',
});

describe('withReaderPictures', () => {
  const message = makeMessage({
    attachments: [card('hi')],
    attachmentsByLang: { hi: [card('hi')], en: [card('en')] },
  });

  it('gives the English owner the English card and the Hindi manager the Hindi one', () => {
    expect(withReaderPictures(message, 'en').attachments).toEqual([card('en')]);
    expect(withReaderPictures(message, 'hi').attachments).toEqual([card('hi')]);
  });

  it('keeps the chat language card for a reader whose language was not drawn, unchanged', () => {
    expect(withReaderPictures(message, 'hl')).toBe(message);
  });

  it('returns the same message when there is nothing to swap', () => {
    const plain = makeMessage({ attachments: [card('hi')] });
    expect(withReaderPictures(plain, 'en')).toBe(plain);
  });
});

describe('readerBody', () => {
  const translated = makeMessage({
    senderRole: 'admin',
    body: 'Aapka DSR bhej diya hai.',
    bodyLang: 'hl',
    bodyByLang: { hl: 'Aapka DSR bhej diya hai.', hi: 'आपका DSR भेज दिया है।', en: 'Your DSR has been sent.' },
  });

  it('shows each reader their own language, marked as translated', () => {
    expect(readerBody(translated, 'en')).toEqual({ text: 'Your DSR has been sent.', translated: true });
    expect(readerBody(translated, 'hi')).toEqual({ text: 'आपका DSR भेज दिया है।', translated: true });
  });

  it('shows the writer their own words, not marked', () => {
    expect(readerBody(translated, 'hl')).toEqual({ text: 'Aapka DSR bhej diya hai.', translated: false });
  });

  it('shows the original after "See original"', () => {
    expect(readerBody(translated, 'en', true)).toEqual({ text: 'Aapka DSR bhej diya hai.', translated: false });
  });

  it('never marks a notice MDG wrote in every language as translated', () => {
    const notice = makeMessage({ body: 'रिपोर्ट', bodyByLang: { hi: 'रिपोर्ट', en: 'Report', hl: 'Report' } });
    expect(readerBody(notice, 'en')).toEqual({ text: 'Report', translated: false });
  });

  it('gives an Odia reader their own words, marked as translated, and the original on a tap', () => {
    const odia = makeMessage({
      senderRole: 'admin',
      body: 'Aapka DSR bhej diya hai.',
      bodyLang: 'hl',
      bodyByLang: {
        hl: 'Aapka DSR bhej diya hai.',
        en: 'Your DSR has been sent.',
        or: 'ଆପଣଙ୍କ DSR ପଠାଯାଇଛି।',
      },
    });
    expect(readerBody(odia, 'or')).toEqual({ text: 'ଆପଣଙ୍କ DSR ପଠାଯାଇଛି।', translated: true });
    expect(readerBody(odia, 'or', true)).toEqual({
      text: 'Aapka DSR bhej diya hai.',
      translated: false,
    });
  });

  it('shows an Odia writer their own words, and an English reader the English of an Odia message', () => {
    const fromOdia = makeMessage({
      body: 'ଆଜି 4,500 ଲିଟର ବିକ୍ରି',
      bodyLang: 'or',
      bodyByLang: { or: 'ଆଜି 4,500 ଲିଟର ବିକ୍ରି', en: 'Sold 4,500 litres today' },
    });
    expect(readerBody(fromOdia, 'or')).toEqual({ text: 'ଆଜି 4,500 ଲିଟର ବିକ୍ରି', translated: false });
    expect(readerBody(fromOdia, 'en')).toEqual({ text: 'Sold 4,500 litres today', translated: true });
    // Hindi reader with no Hindi translation yet: the writer's words, never an empty bubble.
    expect(readerBody(fromOdia, 'hi')).toEqual({ text: 'ଆଜି 4,500 ଲିଟର ବିକ୍ରି', translated: false });
  });

  it('reads a notice MDG wrote in every language in Odia for an Odia reader, never as translated', () => {
    const notice = makeMessage({
      body: 'रिपोर्ट',
      bodyByLang: { hi: 'रिपोर्ट', en: 'Report', or: 'ରିପୋର୍ଟ' },
    });
    expect(readerBody(notice, 'or')).toEqual({ text: 'ରିପୋର୍ଟ', translated: false });
    // Missing Odia: the English, as the language's fallback says.
    const noOdia = makeMessage({ body: 'रिपोर्ट', bodyByLang: { hi: 'रिपोर्ट', en: 'Report' } });
    expect(readerBody(noOdia, 'or')).toEqual({ text: 'Report', translated: false });
  });

  it('keeps the original for a reader whose translation was dropped (a number did not survive)', () => {
    const partial = makeMessage({ body: 'Aaj 4,500 litre', bodyLang: 'hl', bodyByLang: { hl: 'Aaj 4,500 litre' } });
    expect(readerBody(partial, 'en')).toEqual({ text: 'Aaj 4,500 litre', translated: false });
  });
});

describe('the bubble', () => {
  it("labels a co-owner's or manager's translated words and switches to the original and back on a tap", () => {
    useLangStore.setState({ lang: 'en', explicit: false });
    render(
      <MessageBubble
        message={makeMessage({
          senderRole: 'dealer-manager',
          senderName: 'Sunil',
          body: 'Aaj ka DSR bhej diya hai.',
          bodyLang: 'hl',
          bodyByLang: { hl: 'Aaj ka DSR bhej diya hai.', en: 'Today’s DSR has been sent.' },
        })}
        mine={false}
      />,
    );
    expect(screen.getByText('Today’s DSR has been sent.')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('translated-toggle'));
    expect(screen.getByText('Aaj ka DSR bhej diya hai.')).toBeInTheDocument();
    expect(screen.getByTestId('translated-toggle')).toHaveTextContent('Original · See translation');
    fireEvent.click(screen.getByTestId('translated-toggle'));
    expect(screen.getByText('Today’s DSR has been sent.')).toBeInTheDocument();
  });

  it("shows MDG's words in the reader's language with no 'Translated · See original' label (ADR 0055)", () => {
    // The label told dealers a machine had translated the team's message.
    useLangStore.setState({ lang: 'en', explicit: false });
    render(
      <MessageBubble
        message={makeMessage({
          senderRole: 'admin',
          body: 'Aapka DSR bhej diya hai.',
          bodyLang: 'hl',
          bodyByLang: { hl: 'Aapka DSR bhej diya hai.', en: 'Your DSR has been sent.' },
        })}
        mine={false}
      />,
    );
    expect(screen.getByText('Your DSR has been sent.')).toBeInTheDocument();
    expect(screen.queryByTestId('translated-toggle')).toBeNull();
    expect(screen.queryByText(/Translated/)).toBeNull();
  });

  it('shows no label on an AI reply or a system notice either', () => {
    useLangStore.setState({ lang: 'en', explicit: false });
    const { rerender } = render(
      <MessageBubble
        message={makeMessage({
          senderRole: 'dealer-owner',
          senderName: 'MDG System',
          body: 'Aapka DSR bhej diya hai.',
          bodyLang: 'hl',
          bodyByLang: { hl: 'Aapka DSR bhej diya hai.', en: 'Your DSR has been sent.' },
        })}
        mine={false}
      />,
    );
    expect(screen.queryByTestId('translated-toggle')).toBeNull();
    rerender(
      <MessageBubble
        message={makeMessage({
          senderRole: 'dealer-owner',
          system: true,
          body: 'Aapka DSR bhej diya hai.',
          bodyLang: 'hl',
          bodyByLang: { hl: 'Aapka DSR bhej diya hai.', en: 'Your DSR has been sent.' },
        })}
        mine={false}
      />,
    );
    expect(screen.queryByTestId('translated-toggle')).toBeNull();
  });

  it("labels a manager's Odia translation in Odia and switches to the original and back on a tap", () => {
    // Only a co-owner's or manager's translated words carry the label (ADR 0055); MDG's never do.
    useLangStore.setState({ lang: 'or', explicit: false });
    render(
      <MessageBubble
        message={makeMessage({
          senderRole: 'dealer-manager',
          senderName: 'Sunil',
          body: 'Aapka DSR bhej diya hai.',
          bodyLang: 'hl',
          bodyByLang: { hl: 'Aapka DSR bhej diya hai.', or: 'ଆପଣଙ୍କ DSR ପଠାଯାଇଛି।' },
        })}
        mine={false}
      />,
    );
    expect(screen.getByText('ଆପଣଙ୍କ DSR ପଠାଯାଇଛି।')).toBeInTheDocument();
    const toggle = screen.getByTestId('translated-toggle');
    // The label itself is Odia, never the English or Hindi one.
    expect(toggle).toHaveTextContent('ଅନୁବାଦିତ · ମୂଳ ଦେଖନ୍ତୁ');
    expect(toggle.textContent).toMatch(/[ଅ-ହ]/);
    fireEvent.click(toggle);
    expect(screen.getByText('Aapka DSR bhej diya hai.')).toBeInTheDocument();
    expect(screen.getByTestId('translated-toggle')).toHaveTextContent('ମୂଳ · ଅନୁବାଦ ଦେଖନ୍ତୁ');
    fireEvent.click(screen.getByTestId('translated-toggle'));
    expect(screen.getByText('ଆପଣଙ୍କ DSR ପଠାଯାଇଛି।')).toBeInTheDocument();
    expect(screen.getByTestId('translated-toggle')).toHaveTextContent('ଅନୁବାଦିତ · ମୂଳ ଦେଖନ୍ତୁ');
  });

  it("shows MDG's words to an Odia reader in Odia with no label and no toggle (ADR 0055)", () => {
    useLangStore.setState({ lang: 'or', explicit: false });
    render(
      <MessageBubble
        message={makeMessage({
          senderRole: 'admin',
          body: 'Aapka DSR bhej diya hai.',
          bodyLang: 'hl',
          bodyByLang: { hl: 'Aapka DSR bhej diya hai.', or: 'ଆପଣଙ୍କ DSR ପଠାଯାଇଛି।' },
        })}
        mine={false}
      />,
    );
    expect(screen.getByText('ଆପଣଙ୍କ DSR ପଠାଯାଇଛି।')).toBeInTheDocument();
    expect(screen.queryByTestId('translated-toggle')).toBeNull();
    expect(screen.queryByText(/ଅନୁବାଦିତ/)).toBeNull();
  });

  it('has no label for the writer, or on a message that was never translated', () => {
    useLangStore.setState({ lang: 'hl', explicit: false });
    render(
      <MessageBubble
        message={makeMessage({
          senderRole: 'dealer-manager',
          senderName: 'Sunil',
          body: 'Aapka DSR bhej diya hai.',
          bodyLang: 'hl',
          bodyByLang: { hl: 'Aapka DSR bhej diya hai.', en: 'Your DSR has been sent.' },
        })}
        mine={false}
      />,
    );
    expect(screen.queryByTestId('translated-toggle')).toBeNull();
  });
});
