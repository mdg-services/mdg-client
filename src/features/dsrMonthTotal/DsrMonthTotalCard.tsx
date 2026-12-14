import { Check } from 'lucide-react';

import { ArtIcon } from '@/components/ArtIcon';
import * as React from 'react';

import { Alert, Block, CardBox, CardPending, LinkButton, Note, SaveButton } from '@/features/setup/CardParts';
import { ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { refusalLine } from '@/lib/refusals';
import { sayIn, type DsrMonthTotalDoubt, type DsrMonthTotalView, type SomeDealerWords } from '@dk/shared/types';

import { useDsrMonthTotal, useSaveDsrMonthTotal } from './useDsrMonthTotal';

/** 16px text, so an iPhone does not zoom in on the box; 44px tall, so a thumb finds it. */
const FIELD_CLASS =
  'h-11 w-full rounded-md border border-wa-divider bg-wa-in px-2.5 text-body text-wa-bubble-text placeholder:text-wa-meta focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60';

/**
 * The month total box inside an MDG message (`message.dsrMonthTotal`): the litres
 * sold this month before our first DSR day, one box per fuel. What the dealer
 * gives becomes the month's opening, and the DSR's "+ before 20 Nov" goes away.
 *
 * Every word comes from the server. A figure far off the outlet's own pace comes
 * back once with a line to check it and a "yes, this is right" button.
 */
export function DsrMonthTotalCard() {
  const q = useDsrMonthTotal();
  const view = q.data;
  const { refetch } = q;
  const retry = React.useCallback(() => void refetch(), [refetch]);
  if (!view) {
    if (q.error instanceof ApiError && q.error.status === 404) return null;
    return <CardPending failed={q.isError} onRetry={retry} />;
  }
  return <Box view={view} />;
}

function litres(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}

/** What the box shows typed, from a saved figure. */
function startText(value: number | null): string {
  return value === null ? '' : String(value);
}

function Box({ view }: { view: DsrMonthTotalView }) {
  const t = useT();
  const lang = useLang();
  const save = useSaveDsrMonthTotal();
  const uid = React.useId();
  const say = (w: SomeDealerWords | undefined) => (w ? sayIn(w, lang) : '');

  const [typed, setTyped] = React.useState<Record<string, string>>({});
  const [editing, setEditing] = React.useState(false);
  const [justSaved, setJustSaved] = React.useState(false);
  const [doubts, setDoubts] = React.useState<DsrMonthTotalDoubt[] | null>(null);
  const [confirmLabel, setConfirmLabel] = React.useState<SomeDealerWords | undefined>(undefined);

  const title = say(view.title);
  const intro = say(view.intro);

  if (!view.open) {
    return (
      <CardBox kind="dsr-month-total">
        {title ? <p className="break-words text-meta font-medium leading-snug">{title}</p> : null}
        <Note className="break-words">{say(view.closedNote)}</Note>
      </CardBox>
    );
  }

  const asking = view.canEdit && (editing || !view.complete);

  if (!asking) {
    return (
      <CardBox kind="dsr-month-total">
        <p className="break-words text-meta font-medium leading-snug">{title}</p>
        <Block>
          <dl className="flex flex-col gap-1.5">
            {view.fuels.map((f) => (
              <div key={f.key} className="min-w-0">
                <dt className="break-words text-meta leading-tight text-wa-meta">
                  {say(f.label)} · {say(f.throughLabel)}
                </dt>
                <dd className="flex items-center gap-1.5 text-meta font-medium leading-snug">
                  {f.value === null ? (
                    t('outletDetails.notAnswered')
                  ) : (
                    <>
                      <Check width={14} strokeWidth={2.5} className="shrink-0 text-success" aria-hidden />
                      <span>{litres(f.value)} L</span>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Block>
        {view.canEdit ? (
          <div className="flex items-center justify-between gap-2">
            {justSaved ? (
              <p role="status" className="flex items-center gap-1.5 text-meta leading-snug text-wa-meta">
                <Check width={14} strokeWidth={2.5} className="shrink-0 text-success" aria-hidden />
                {t('outletDetails.saved')}
              </p>
            ) : (
              <span />
            )}
            <LinkButton
              onClick={() => {
                save.reset();
                setJustSaved(false);
                setTyped({});
                setDoubts(null);
                setEditing(true);
              }}
            >
              {t('outletDetails.change')}
            </LinkButton>
          </div>
        ) : null}
      </CardBox>
    );
  }

  const busy = save.isPending;
  const textOf = (key: string, value: number | null) => (key in typed ? typed[key]! : startText(value));
  const values: Record<string, number> = {};
  let incomplete = false;
  for (const f of view.fuels) {
    const raw = textOf(f.key, f.value).trim();
    if (raw === '') {
      incomplete = true;
      continue;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) {
      incomplete = true;
      continue;
    }
    values[f.key] = n;
  }

  const send = async (confirm: boolean) => {
    if (busy || incomplete) return;
    try {
      const result = await save.mutateAsync({ values, ...(confirm ? { confirm: true } : {}) });
      if (!result.saved) {
        setDoubts(result.doubts ?? []);
        setConfirmLabel(result.confirmLabel);
        return;
      }
      setDoubts(null);
      setTyped({});
      setEditing(false);
      setJustSaved(true);
    } catch {
      // The alert below says so; what was typed stays for another try.
    }
  };

  return (
    <CardBox kind="dsr-month-total">
      <p className="break-words text-meta font-medium leading-snug">{title}</p>
      {intro ? <Note className="break-words">{intro}</Note> : null}
      <form
        noValidate
        className="flex flex-col gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          void send(false);
        }}
      >
        {view.fuels.map((f) => {
          const id = `${uid}-${f.key}`;
          return (
            <div key={f.key} className="dk-month-fuel min-w-0" data-fuel={f.key}>
              {/* Owner's design (15 Dec 2026): each fuel its own 3D drop, the litres box carries its unit. */}
              <ArtIcon name={/HSD|DIESEL/i.test(f.key) ? 'fuel-diesel' : 'fuel-petrol'} size={40} className="dk-month-fuel__drop" />
              <label htmlFor={id} className="mb-1 block break-words text-meta font-medium leading-snug">
                {say(f.label)} · {say(f.throughLabel)}
              </label>
              <input
                id={id}
                className={FIELD_CLASS}
                type="number"
                inputMode="decimal"
                min={0}
                autoComplete="off"
                disabled={busy}
                placeholder="0 L"
                value={textOf(f.key, f.value)}
                onChange={(e) => {
                  save.reset();
                  setDoubts(null);
                  setJustSaved(false);
                  setTyped((prev) => ({ ...prev, [f.key]: e.target.value }));
                }}
              />
            </div>
          );
        })}

        {doubts && doubts.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            {doubts.map((d) => (
              <Alert key={d.key}>{say(d.words)}</Alert>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() => void send(true)}
              className="flex h-11 w-full items-center justify-center rounded-lg border border-wa-divider text-meta font-medium text-wa-accent-strong active:bg-black/10 disabled:opacity-60"
            >
              {say(confirmLabel)}
            </button>
          </div>
        ) : null}

        {save.isError ? (
          <Alert>
            {refusalLine(save.error, t, (name, raw) =>
              name === 'fuel' ? say(view.fuels.find((f) => f.label.en === raw)?.label) || raw : raw,
            ) ??
              (save.error instanceof ApiError && save.error.status >= 400 && save.error.status < 500 && save.error.message
                ? save.error.message
                : t('outletDetails.saveFailed'))}
          </Alert>
        ) : null}

        <SaveButton busy={busy} disabled={incomplete}>
          {busy ? t('outletDetails.saving') : t('outletDetails.save')}
        </SaveButton>
        {editing ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              save.reset();
              setTyped({});
              setDoubts(null);
              setEditing(false);
            }}
            className="flex h-11 w-full items-center justify-center rounded-lg text-meta font-medium text-wa-accent-strong active:bg-black/10 disabled:opacity-60"
          >
            {t('common.cancel')}
          </button>
        ) : null}
      </form>
    </CardBox>
  );
}
