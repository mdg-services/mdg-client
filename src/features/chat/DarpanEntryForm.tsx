import { Plus, Send, X } from 'lucide-react';

import './darpanForm.css';
import * as React from 'react';

import { useT } from '@/lib/i18n';
import { cn } from '@/lib/cn';

interface DarpanEntryFormProps {
  messageId: string;
  onSubmit: (body: string, replyToMessageId: string) => void;
}

interface EntryRow {
  id: number;
  name: string;
  phone: string;
}

let nextRowId = 1;

/** Repeatable name/mobile intake rows for the Darpan prompt. */
export function DarpanEntryForm({ messageId, onSubmit }: DarpanEntryFormProps) {
  const t = useT();
  const [rows, setRows] = React.useState<EntryRow[]>([{ id: nextRowId++, name: '', phone: '' }]);
  const [submitted, setSubmitted] = React.useState(false);

  const update = (id: number, key: 'name' | 'phone', value: string) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
  };

  const people = rows.map((row) => {
    const digits = row.phone.replace(/\D/g, '');
    const phone = digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
    const name = row.name.trim();
    return { name, phone, valid: name.length >= 2 && name.length <= 100 && !/[|\r\n]/.test(name) && /^[6-9]\d{9}$/.test(phone) };
  });
  const valid = people.every((person) => person.valid);
  const duplicate = valid && new Set(people.map((person) => person.phone)).size < people.length;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid || duplicate) return;
    const body = people.map(({ name, phone }) => `${name} | ${phone}`).join('\n');
    onSubmit(body, messageId);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="mt-2 rounded-lg border border-wa-divider bg-black/[0.03] px-3 py-2 text-meta text-wa-meta">
        {t('darpan.sent')}
      </div>
    );
  }

  return (
    <form
      data-testid="darpan-entry-form"
      data-darpan
      onSubmit={submit}
      onPointerDown={(event) => event.stopPropagation()}
      className="darpan-form mt-2 flex flex-col gap-2 rounded-lg border border-wa-divider bg-black/[0.03] p-2"
    >
      {/* Owner's design (14 Dec 2026): a 3D mark in each box; the sheet's header carries the picture. */}
      <div className="darpan-form__head text-meta font-medium text-text">{t('darpan.title')}</div>
      <div className="text-micro leading-snug text-wa-meta">
        {t('darpan.uniqueMobile')}
      </div>
      {rows.map((row, index) => (
        <fieldset key={row.id} className="flex items-end gap-1.5">
          <legend className="sr-only">{t('chat.mobile.darpanPerson', { n: index + 1 })}</legend>
          <label className="min-w-0 flex-1 text-micro text-wa-meta">
            {t('darpan.name')}
            <input
              data-no-swipe
              aria-label={t('darpan.nameN', { n: index + 1 })}
              value={row.name}
              onChange={(event) => update(row.id, 'name', event.target.value)}
              className="mt-0.5 h-9 w-full rounded-md border border-wa-divider bg-wa-in px-2 text-body text-text outline-none focus:border-wa-accent"
              placeholder={t('darpan.namePlaceholder')}
            />
          </label>
          <label className="min-w-0 flex-1 text-micro text-wa-meta">
            {t('darpan.mobile')}
            <input
              data-no-swipe
              aria-label={t('darpan.mobileN', { n: index + 1 })}
              inputMode="tel"
              value={row.phone}
              onChange={(event) => update(row.id, 'phone', event.target.value)}
              className="mt-0.5 h-9 w-full rounded-md border border-wa-divider bg-wa-in px-2 text-body text-text outline-none focus:border-wa-accent"
              placeholder={t('darpan.mobilePlaceholder')}
            />
          </label>
          {rows.length > 1 ? (
            <button
              type="button"
              data-no-swipe
              aria-label={t('darpan.removeN', { n: index + 1 })}
              onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
              className="mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-md text-wa-meta hover:bg-black/[0.06]"
            >
              <X width={16} strokeWidth={1.8} />
            </button>
          ) : null}
        </fieldset>
      ))}
      {duplicate ? <p role="alert" className="text-danger text-meta">{t('chat.mobile.darpanDuplicate')}</p> : null}
      <div className="flex gap-2">
        <button
          type="button"
          data-no-swipe
          onClick={() =>
            setRows((current) => [...current, { id: nextRowId++, name: '', phone: '' }])
          }
          className="flex min-h-9 flex-1 items-center justify-center gap-1 rounded-md border border-wa-divider px-2 text-meta font-medium text-wa-accent-strong active:bg-black/[0.06]"
        >
          <Plus width={16} strokeWidth={2} />
          {t('darpan.addAnother')}
        </button>
        <button
          type="submit"
          data-no-swipe
          disabled={!valid || duplicate}
          className={cn(
            'flex min-h-9 flex-1 items-center justify-center gap-1 rounded-md px-2 text-meta font-medium text-white',
            'bg-wa-accent-strong disabled:cursor-not-allowed disabled:opacity-45',
          )}
        >
          <Send width={15} strokeWidth={2} />
          {t('darpan.send')}
        </button>
      </div>
    </form>
  );
}
