'use client';

import { useState } from 'react';
import { money } from '@/components/play/format';
import { levelOf, type FarmState } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';

type Which = 'mine' | 'saved';

/** Signed in with a company in the account and another one in this browser: only one can stay. */
export function CompanyChoice({
  mine,
  saved,
  onChoose,
}: {
  mine: FarmState;
  saved: FarmState;
  onChoose: (keep: Which) => Promise<void>;
}) {
  const { t, locale } = useLocale();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const pick = (which: Which) => {
    if (!window.confirm(t(`farm.account.confirm.${which}`))) return;
    setPending(true);
    setError(false);
    onChoose(which)
      .catch(() => setError(true))
      .finally(() => setPending(false));
  };
  return (
    <main className="splash">
      <div className="dialog small">
        <h2>{t('farm.account.chooseTitle')}</h2>
        <p className="meta">{t('farm.account.chooseHint')}</p>
        {(
          [
            ['saved', saved],
            ['mine', mine],
          ] as const
        ).map(([which, s]) => (
          <div key={which} className="card">
            <b>{t(`farm.account.${which}`)}</b>
            <span className="meta">
              {t('farm.account.summary', { level: levelOf(s), money: money(s.money, locale), team: s.staff.length })}
            </span>
            <button type="button" className="btn block" disabled={pending} onClick={() => pick(which)}>
              {t('farm.account.keep')}
            </button>
          </div>
        ))}
        {error && <p className="error">{t('farm.account.loadFailed')}</p>}
      </div>
    </main>
  );
}
