import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useLangStore } from '@/store/lang';

import { TermsSheet } from './TermsSheet';
import { TERMS_EN, TERMS_HI, TERMS_OR } from './terms';

afterEach(() => {
  cleanup();
  useLangStore.setState({ lang: 'hi', explicit: false });
});

const clauses = () => within(screen.getByRole('dialog')).getAllByRole('listitem');

describe('the Terms sheet', () => {
  it('has the same ten clauses in English, Hindi and Odia', () => {
    expect(TERMS_EN).toHaveLength(10);
    expect(TERMS_HI).toHaveLength(10);
    expect(TERMS_OR).toHaveLength(10);
  });

  it('keeps every number, rate and code of the English clause in the Odia one', () => {
    // The facts a dealer agrees to — the days, the interest, the courts — must survive the translation.
    for (const [i, clause] of TERMS_OR.entries()) {
      for (const token of TERMS_EN[i]!.match(/\b(\d+%?|Annexure-I|PESO|OMC|GST|UPI)\b/g) ?? []) {
        expect(clause, `clause ${i + 1} lost "${token}"`).toContain(token);
      }
    }
    expect(TERMS_OR[6]).toContain('18%');
    expect(TERMS_OR[6]).toContain('10');
  });

  it('is written in Odia letters only, in Latin digits, with no joiners', () => {
    for (const clause of TERMS_OR) {
      expect(clause).not.toMatch(/[ऀ-ॣ०-ॿঀ-৿୦-୯‌‍]/);
      expect(clause).toBe(clause.normalize('NFC'));
      expect(clause).toMatch(/[ଅ-ହ]/);
    }
  });

  it('shows an Odia reader the Odia clauses, says English is binding, and offers the original', () => {
    useLangStore.setState({ lang: 'or', explicit: true });
    render(<TermsSheet onClose={vi.fn()} onAgree={vi.fn()} />);
    expect(clauses()).toHaveLength(10);
    expect(clauses()[0]).toHaveTextContent(TERMS_OR[0]!.slice(0, 30));
    expect(screen.getByRole('list')).toHaveAttribute('lang', 'or');

    fireEvent.click(screen.getByRole('button', { name: /ଇଂରାଜୀ ମୂଳ/ }));
    expect(clauses()[0]).toHaveTextContent(TERMS_EN[0]!.slice(0, 30));
    expect(screen.getByRole('list')).toHaveAttribute('lang', 'en');
    // The way back names Odia, not Hindi.
    fireEvent.click(screen.getByRole('button', { name: 'ଓଡ଼ିଆରେ ପଢ଼ନ୍ତୁ' }));
    expect(clauses()[0]).toHaveTextContent(TERMS_OR[0]!.slice(0, 30));
  });

  it('still shows Hindi readers Hindi, and English readers the binding English', () => {
    useLangStore.setState({ lang: 'hi', explicit: true });
    const { unmount } = render(<TermsSheet onClose={vi.fn()} onAgree={vi.fn()} />);
    expect(clauses()[0]).toHaveTextContent(TERMS_HI[0]!.slice(0, 20));
    unmount();

    useLangStore.setState({ lang: 'en', explicit: true });
    render(<TermsSheet onClose={vi.fn()} onAgree={vi.fn()} />);
    expect(clauses()[0]).toHaveTextContent(TERMS_EN[0]!.slice(0, 30));
    expect(screen.queryByRole('button', { name: /ଇଂରାଜୀ ମୂଳ/ })).toBeNull();
  });
});
