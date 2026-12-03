import { Plus, Send, X } from 'lucide-react';
import * as React from 'react';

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
  const [rows, setRows] = React.useState<EntryRow[]>([{ id: nextRowId++, name: '', phone: '' }]);
  const [submitted, setSubmitted] = React.useState(false);

  const update = (id: number, key: 'name' | 'phone', value: string) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const valid = rows.every((row) => row.name.trim().length >= 2 && row.phone.trim().length > 0);
    if (!valid) return;
    const body = rows.map((row) => `${row.name.trim()} | ${row.phone.trim()}`).join('\n');
    onSubmit(body, messageId);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="mt-2 rounded-lg border border-wa-divider bg-black/[0.03] px-3 py-2 text-meta text-wa-meta">
        Entries sent. MDG will submit up to today’s limit and carry the rest forward.
      </div>
    );
  }

  return (
    <form
      data-testid="darpan-entry-form"
      onSubmit={submit}
      onPointerDown={(event) => event.stopPropagation()}
      className="mt-2 flex flex-col gap-2 rounded-lg border border-wa-divider bg-black/[0.03] p-2"
    >
      <div className="text-meta font-medium text-text">Add consenting people</div>
      <div className="text-micro leading-snug text-wa-meta">
        A mobile number can be used only once for this outlet.
      </div>
      {rows.map((row, index) => (
        <div key={row.id} className="flex items-end gap-1.5">
          <label className="min-w-0 flex-1 text-micro text-wa-meta">
            Name
            <input
              data-no-swipe
              aria-label={`Name ${index + 1}`}
              value={row.name}
              onChange={(event) => update(row.id, 'name', event.target.value)}
              className="mt-0.5 h-9 w-full rounded-md border border-wa-divider bg-wa-in px-2 text-body text-text outline-none focus:border-wa-accent"
              placeholder="Full name"
            />
          </label>
          <label className="min-w-0 flex-1 text-micro text-wa-meta">
            Mobile number
            <input
              data-no-swipe
              aria-label={`Mobile number ${index + 1}`}
              inputMode="tel"
              value={row.phone}
              onChange={(event) => update(row.id, 'phone', event.target.value)}
              className="mt-0.5 h-9 w-full rounded-md border border-wa-divider bg-wa-in px-2 text-body text-text outline-none focus:border-wa-accent"
              placeholder="10-digit number"
            />
          </label>
          {rows.length > 1 ? (
            <button
              type="button"
              data-no-swipe
              aria-label={`Remove person ${index + 1}`}
              onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
              className="mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-md text-wa-meta hover:bg-black/[0.06]"
            >
              <X width={16} strokeWidth={1.8} />
            </button>
          ) : null}
        </div>
      ))}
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
          Add another
        </button>
        <button
          type="submit"
          data-no-swipe
          disabled={
            !rows.every((row) => row.name.trim().length >= 2 && row.phone.trim().length > 0)
          }
          className={cn(
            'flex min-h-9 flex-1 items-center justify-center gap-1 rounded-md px-2 text-meta font-medium text-white',
            'bg-wa-accent-strong disabled:cursor-not-allowed disabled:opacity-45',
          )}
        >
          <Send width={15} strokeWidth={2} />
          Send entries
        </button>
      </div>
    </form>
  );
}
