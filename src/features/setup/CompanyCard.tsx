import { Check } from 'lucide-react';
import * as React from 'react';

import { OilCompanyMark } from '@/components/mobile/OilCompanyMark';
import { Button, Spinner } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { pick as pickLang, useLang, useT } from '@/lib/i18n';
import { OIL_COMPANIES, OIL_COMPANY_NAMES, type OilCompanyId, type OutletSetupView } from '@dk/shared/types';

import { Alert, Block, CardBox, LinkButton, Note } from './CardParts';
import { companyChangeable, companyLabel } from './cardView';
import { useSaveSetupCompany } from './useOutletSetup';
import { useMobileExperience } from '@/lib/useMobileExperience';
import './mobileSetup.css';

/**
 * The company card: which oil company the pump is with.
 *
 * It is the first thing asked, because the company decides which portal logins come
 * later. Mobile lets the dealer select a company and confirm with Continue.
 * The compact chat presentation saves on selection. Once chosen it shows the company
 * with a tick and "Change", which reopens
 * the three, until the services start (after that the server refuses, and so does
 * the card). A manager sees the same read-only.
 */
export function CompanyCard({ view }: { view: OutletSetupView }) {
  const t = useT();
  const lang = useLang();
  const mobile = useMobileExperience();
  const save = useSaveSetupCompany();
  const questionId = React.useId();
  const saved = view.company;
  const open = companyChangeable(view.stage);
  const canChange = view.canEdit && open;
  const [selection, setSelection] = React.useState<OilCompanyId | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [lockedByServer, setLockedByServer] = React.useState(false);

  const showChoices = canChange && (editing || !saved);

  if (!showChoices) {
    if (!saved) {
      // Past this step with no company on record cannot happen on the server's side;
      // an owner is shown nothing rather than a line that is not true.
      return view.canEdit ? null : (
        <CardBox kind="company">
          <Note>{t('setup.ownerFills')}</Note>
        </CardBox>
      );
    }
    return (
      <CardBox kind="company">
        <Block>
          <div className="flex items-center justify-between gap-2">
            <p className="flex min-w-0 items-center gap-1.5 break-words text-meta font-medium leading-snug">
              {mobile ? <OilCompanyMark company={saved} className="company-choice__saved" /> : null}
              <Check width={14} strokeWidth={2.5} className="shrink-0 text-success" aria-hidden />
              {companyLabel(saved, lang)}
            </p>
            {canChange ? (
              <LinkButton
                onClick={() => {
                  setSelection(saved);
                  setLockedByServer(false);
                  save.reset();
                  setEditing(true);
                }}
              >
                {t('setup.change')}
              </LinkButton>
            ) : null}
          </div>
          {view.companySavedBy === 'mdg' ? <Note>{t('setup.filledByMdg')}</Note> : null}
          {!open ? <Note>{t('setup.companyLocked')}</Note> : null}
        </Block>
      </CardBox>
    );
  }

  const busy = save.isPending;
  const picking = save.isPending ? save.variables.company : null;

  const pick = async (company: OilCompanyId) => {
    if (busy) return;
    // The company it already is: nothing to save, so just close the choice.
    if (company === saved) {
      save.reset();
      setEditing(false);
      return;
    }
    setLockedByServer(false);
    try {
      await save.mutateAsync({ company });
      setEditing(false);
    } catch (err) {
      // 409: the services started while this was open, so it is closed now.
      if (err instanceof ApiError && err.status === 409) setLockedByServer(true);
    }
  };

  return (
    <CardBox kind="company">
      <p id={questionId} className={mobile ? 'company-choice__heading' : 'text-meta font-medium leading-snug'}>
        {t('setup.companyQuestion')}
      </p>
      <div role="group" aria-labelledby={questionId} className={mobile ? 'company-choice' : 'flex flex-col gap-1.5'}>
        {OIL_COMPANIES.map((company) => {
          const names = OIL_COMPANY_NAMES[company];
          const chosen = company === (mobile ? selection ?? saved : saved);
          return (
            <button
              key={company}
              type="button"
              data-company={company}
              aria-pressed={chosen}
              aria-busy={picking === company}
              disabled={busy}
              onClick={() => mobile ? setSelection(company) : void pick(company)}
              className={cn(
                'flex min-h-14 w-full items-center justify-between gap-2 rounded-lg border-2 px-3 py-1.5 text-start text-wa-bubble-text active:bg-black/10 disabled:opacity-60',
                mobile && 'company-choice__option',
                chosen ? 'border-wa-accent bg-wa-row-active' : 'border-wa-divider bg-wa-in',
              )}
            >
              {mobile ? <OilCompanyMark company={company} className="company-choice__logo" /> : null}
              <span className="min-w-0 flex-1">
                <span className="block break-words text-body font-medium leading-snug">
                  {pickLang(lang, names.en, names.hi)}
                </span>
                <span className="block text-meta leading-tight text-wa-meta">{names.short}</span>
              </span>
              {picking === company ? (
                <Spinner size={16} />
              ) : chosen ? (
                <Check
                  width={18}
                  strokeWidth={2.5}
                  className="shrink-0 text-success"
                  aria-hidden
                />
              ) : mobile ? <span className="company-choice__radio" aria-hidden /> : null}
            </button>
          );
        })}
      </div>

      {mobile ? (
        <Button fullWidth size="lg" disabled={!(selection ?? saved) || busy || lockedByServer}
          onClick={() => { const company = selection ?? saved; if (company) void pick(company); }}>
          {t('register.step.next')}
        </Button>
      ) : null}

      {lockedByServer ? (
        <Alert>{t('setup.companyLocked')}</Alert>
      ) : save.isError ? (
        <Alert>{t('setup.saveFailed')}</Alert>
      ) : null}

      {saved ? (
        <button
          type="button"
          onClick={() => {
            save.reset();
            setLockedByServer(false);
            setEditing(false);
          }}
          className="flex h-11 w-full items-center justify-center rounded-lg text-meta font-medium text-wa-accent-strong active:bg-black/10"
        >
          {t('common.cancel')}
        </button>
      ) : null}
    </CardBox>
  );
}
