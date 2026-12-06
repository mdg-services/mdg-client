import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLangStore } from '@/store/lang';

import { DarpanEntryForm } from './DarpanEntryForm';

beforeEach(() => useLangStore.setState({ lang: 'en' }));
afterEach(cleanup);

describe('Darpan entry form', () => {
  it('adds rows and submits every completed row as one quoted reply', () => {
    const onSubmit = vi.fn();
    render(<DarpanEntryForm messageId="prompt-1" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Name 1' }), {
      target: { value: 'Ravi Kumar' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Mobile number 1' }), {
      target: { value: '9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add another' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Name 2' }), {
      target: { value: 'Sita Devi' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Mobile number 2' }), {
      target: { value: '9876543211' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Send entries' }));

    expect(onSubmit).toHaveBeenCalledWith(
      'Ravi Kumar | 9876543210\nSita Devi | 9876543211',
      'prompt-1',
    );
    expect(screen.getByText(/Entries sent/)).toBeInTheDocument();
  });

  it('reads in the dealer’s language, Hindi and Hinglish included', () => {
    useLangStore.setState({ lang: 'hi' });
    render(<DarpanEntryForm messageId="prompt-1" onSubmit={vi.fn()} />);
    expect(screen.getByText('सहमति देने वाले लोगों को जोड़िए')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'एक और जोड़िए' })).toBeInTheDocument();
    cleanup();
    useLangStore.setState({ lang: 'hl' });
    render(<DarpanEntryForm messageId="prompt-1" onSubmit={vi.fn()} />);
    expect(screen.getByText('Sahmati dene wale logon ko jodiye')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Naam 1' })).toBeInTheDocument();
  });
});
