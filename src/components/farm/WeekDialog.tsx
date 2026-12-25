'use client';

import { useState } from 'react';
import { useFarmText } from '@/components/farm/farmPanels';
import { IdleReport } from '@/components/farm/IdleReport';
import { roleLabel } from '@/components/play/format';
import type { AimKind } from '@/game/farm/catalog';
import { aimResult, aimsAfter, jamOf, leakOf, profitOf, runwayOf, weekStart, type FarmState, type LedgerWeek } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { moneyLocale } from '@/i18n/uiCatalog';

const DAY = 24 * 60 * 60 * 1000;

/** Once a week: what came in, where the most was lost, how the last goal went and what to do better next. */
export function WeekDialog({
  state,
  week,
  now,
  onPnl,
  onClose,
}: {
  state: FarmState;
  week: LedgerWeek;
  now: number;
  onPnl: () => void;
  onClose: (aim?: AimKind) => void;
}) {
  const { t, fmt } = useFarmText();
  const { locale } = useLocale();
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.week.${key}`, params);
  const { income, costs, profit } = profitOf(week);
  const before = state.ledger.find((w) => w.week === week.week - 1);
  const old = before ? profitOf(before).profit : 0;
  const change = old > 0 ? Math.round((profit / old - 1) * 100) : 0;
  const runway = runwayOf(state);
  const result = aimResult(state, now);
  const leak = leakOf(week);
  const jam = jamOf(state, week);
  const aims = aimsAfter(week);
  // The goal that would stop the biggest loss.
  const advised = aims.find((a) => a.kind === leak?.kind)?.kind ?? aims.at(-1)?.kind;
  const [aim, setAim] = useState<AimKind | null>(advised ?? null);
  const from = weekStart(week.week);
  const dates = new Intl.DateTimeFormat(moneyLocale(locale), { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const measure = (kind: AimKind, n: number) => (kind === 'profit' ? fmt(n) : `${Math.round(n * 100)}%`);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')}>
      <div className="dialog small pnl week">
        <h2>{say('title')}</h2>
        <p className="meta">{dates.formatRange(from, from + 6 * DAY)}</p>
        {result && (
          <div className="wait">
            <b>{result.done ? say('aimDone', { amount: fmt(result.reward) }) : say('aimMissed')}</b>
            <p>
              {say('was', {
                goal: measure(result.kind, result.goal),
                value: result.value == null ? say('noFact') : measure(result.kind, result.value),
              })}
            </p>
          </div>
        )}
        <table>
          <tbody>
            <tr>
              <th scope="row">{say('income')}</th>
              <td>{fmt(income)}</td>
            </tr>
            <tr>
              <th scope="row">{say('costs')}</th>
              <td>{fmt(0 - costs)}</td>
            </tr>
            <tr className="sum total">
              <th scope="row">
                {say('profit')}
                {change !== 0 && <small>{say(change > 0 ? 'up' : 'down', { pct: Math.abs(change) })}</small>}
              </th>
              <td className={profit < 0 ? 'loss' : 'money'}>{fmt(profit)}</td>
            </tr>
          </tbody>
        </table>
        {runway != null && <p className="meta">{say('runway', { n: Math.floor(runway) })}</p>}
        <h3>{say('leak')}</h3>
        {leak ? (
          <p>
            {say(`leaks.${leak.kind}`, {
              amount: fmt(leak.sum),
              n: leak.kind === 'bugs' ? week.bugs!.dirty : week.deals!.lost,
              all: leak.kind === 'bugs' ? week.bugs!.jobs : week.deals!.won + week.deals!.lost,
            })}{' '}
            {say(`fixes.${leak.kind}`)}
          </p>
        ) : (
          <p className="bug-clean">{say('clean')}</p>
        )}
        <IdleReport state={state} weeks={[week]} now={now} />
        {jam && (
          <>
            <h3>{say('jam', { most: roleLabel(t, jam.most) })}</h3>
            <p>
              {say('jamText', { h: Math.round(jam.hours), o: Math.round(jam.other), most: roleLabel(t, jam.most), least: roleLabel(t, jam.least) })}
            </p>
          </>
        )}
        {aims.length > 0 && (
          <>
            <h3>{say('aim')}</h3>
            <p className="meta">{say('aimHint', { amount: fmt(aims[0]!.reward) })}</p>
            {aims.map((a) => (
              <label key={a.kind} className={`field-card${aim === a.kind ? ' is-active' : ''}`}>
                <input type="radio" name="aim" checked={aim === a.kind} onChange={() => setAim(a.kind)} />
                <span>
                  <b>{say(`aims.${a.kind}`, { goal: measure(a.kind, a.goal) })}</b>
                  {a.kind === advised && <span className="fit">{say('advice')}</span>}
                </span>
              </label>
            ))}
          </>
        )}
        <button type="button" className="btn block" style={{ marginTop: 18 }} onClick={() => onClose(aim ?? undefined)}>
          {aim ? say('go') : t('common.ok')}
        </button>
        {aim && (
          <button type="button" className="btn-ghost block" style={{ marginTop: 14 }} onClick={() => onClose()}>
            {say('none')}
          </button>
        )}
        <button type="button" className="btn-ghost block" style={{ marginTop: 14 }} onClick={onPnl}>
          {t('farm.bugs.open')}
        </button>
      </div>
    </div>
  );
}
