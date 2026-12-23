'use client';

import { useState } from 'react';
import { GradeLink } from '@/components/GradeLink';
import { RatingReport } from '@/components/farm/RatingReport';
import { money } from '@/components/play/format';
import { BILLS, START_MONEY, type Bill } from '@/game/farm/catalog';
import {
  COSTS,
  INCOME,
  profitOf,
  recentWeeks,
  totalFlows,
  weekOf,
  weekStart,
  type FarmState,
} from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { moneyLocale } from '@/i18n/uiCatalog';

/** As many bars as fit a phone with room for a thumb. */
const WEEKS = 6;
const DAY = 24 * 60 * 60 * 1000;

const TABS = ['pnl', 'rating'] as const;

/** How the company is doing: its own numbers and its place among the others. */
export function PnlDialog({ state, now, onClose }: { state: FarmState; now: number; onClose: () => void }) {
  const { t } = useLocale();
  const [tab, setTab] = useState<(typeof TABS)[number]>('pnl');
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t(`farm.${tab}.title`)} onClick={onClose}>
      <div className="dialog small pnl" onClick={(e) => e.stopPropagation()}>
        <div className="row tight segments">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              className={`chip grow${tab === id ? ' is-active' : ''}`}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              {t(`farm.${id}.tab`)}
            </button>
          ))}
        </div>
        {tab === 'pnl' ? <PnlReport state={state} now={now} /> : <RatingReport state={state} now={now} />}
        <button type="button" className="btn block" style={{ marginTop: 14 }} onClick={onClose}>
          {t('common.ok')}
        </button>
        <GradeLink game="free-play" place={tab} compact />
      </div>
    </div>
  );
}

function PnlReport({ state, now }: { state: FarmState; now: number }) {
  const { t, locale } = useLocale();
  const fmt = (n: number) => money(n, locale);
  const current = weekOf(now);
  const [picked, setPicked] = useState<number | 'all'>(current);

  const weeks = recentWeeks(state, now, WEEKS);
  const total = totalFlows(state.ledger);
  const flows = picked === 'all' ? total : (weeks.find((w) => w.week === picked) ?? weeks.at(-1)!);
  const { income, costs, profit } = profitOf(flows);
  const peak = Math.max(1, ...weeks.map((w) => Math.abs(profitOf(w).profit)));
  const owed = state.invoices.reduce((n, i) => n + i.amount, 0);
  // Companies older than the P&L earned something nobody wrote down.
  const partial = START_MONEY + profitOf(total).profit !== state.money;

  const dates = new Intl.DateTimeFormat(moneyLocale(locale), { day: 'numeric', month: 'short', timeZone: 'UTC' });
  // Digits only: month names of neighbouring bars would run into each other.
  const short = new Intl.DateTimeFormat(moneyLocale(locale), { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  const range = (week: number) => dates.formatRange(weekStart(week), weekStart(week) + 6 * DAY);
  const tone = (n: number) => (n < 0 ? 'loss' : n > 0 ? 'money' : 'none');

  return (
    <>
        <div className="pnl-weeks" role="group" aria-label={t('farm.pnl.byWeek')}>
          {weeks.map((w) => {
            const p = profitOf(w).profit;
            return (
              <button
                key={w.week}
                type="button"
                aria-pressed={picked === w.week}
                aria-label={`${range(w.week)}: ${fmt(p)}`}
                onClick={() => setPicked(w.week)}
              >
                <span>
                  <i className={tone(p)} style={{ height: `${(Math.abs(p) / peak) * 100}%` }} />
                </span>
                <small>{w.week === current ? t('farm.pnl.now') : short.format(weekStart(w.week))}</small>
              </button>
            );
          })}
          <button type="button" className="all" aria-pressed={picked === 'all'} onClick={() => setPicked('all')}>
            {t('farm.pnl.all')}
          </button>
        </div>
        <table>
          <caption>{picked === 'all' ? t('farm.pnl.allTime') : range(picked)}</caption>
          <tbody>
            <tr className="sum">
              <th scope="row">{t('farm.pnl.income')}</th>
              <td>{fmt(income)}</td>
            </tr>
            {INCOME.map((k) => (
              <tr key={k}>
                <th scope="row">{t(`farm.pnl.${k}`)}</th>
                <td>{fmt(flows[k])}</td>
              </tr>
            ))}
            <tr className="sum">
              <th scope="row">{t('farm.pnl.costs')}</th>
              <td>{fmt(0 - costs)}</td>
            </tr>
            {COSTS.filter((k) => flows[k] || !BILLS.includes(k as Bill)).map((k) => (
              <tr key={k}>
                <th scope="row">{t(`farm.pnl.${k}`)}</th>
                <td>{fmt(0 - flows[k])}</td>
              </tr>
            ))}
            <tr className="sum total">
              <th scope="row">
                {t('farm.pnl.profit')}
                {profit > 0 && income > 0 && <small>{t('farm.pnl.margin', { pct: Math.round((profit / income) * 100) })}</small>}
              </th>
              <td className={tone(profit)}>{fmt(profit)}</td>
            </tr>
          </tbody>
        </table>
        {owed > 0 && <p className="meta">{t('farm.pnl.owed', { amount: fmt(owed) })}</p>}
        {partial && <p className="meta">{t('farm.pnl.partial')}</p>}
    </>
  );
}
