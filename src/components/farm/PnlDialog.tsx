'use client';

import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { GradeLink } from '@/components/GradeLink';
import { BugReport } from '@/components/farm/BugReport';
import { IdleReport } from '@/components/farm/IdleReport';
import { RatingReport } from '@/components/farm/RatingReport';
import { money } from '@/components/play/format';
import { BILLS, START_MONEY, type Bill } from '@/game/farm/catalog';
import {
  COSTS,
  DIRECT,
  INCOME,
  OVERHEADS,
  bugsIn,
  homeOf,
  profitOf,
  reportOf,
  recentWeeks,
  totalFlows,
  weekOf,
  weekStart,
  type FarmState,
  type Flow,
  type Flows,
} from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { moneyLocale } from '@/i18n/uiCatalog';

/** As many bars as fit a phone with room for a thumb. */
const WEEKS = 6;
/** Columns of the full report; it scrolls sideways. */
const GRADE_WEEKS = 12;
const DAY = 24 * 60 * 60 * 1000;

const TABS = ['pnl', 'rating'] as const;

/** How the company is doing: its own numbers and its place among the others. */
export function PnlDialog({ state, now, onClose }: { state: FarmState; now: number; onClose: () => void }) {
  const { t } = useLocale();
  const [tab, setTab] = useState<(typeof TABS)[number]>('pnl');
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t(`farm.${tab}.title`)} onClick={onClose}>
      <div className={`dialog small pnl${tab === 'pnl' && homeOf(state) > 2 ? ' wide' : ''}`} onClick={(e) => e.stopPropagation()}>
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

  // The report grows with the company, up to the one in Grade.
  const home = homeOf(state);
  const period = picked === 'all' ? t('farm.pnl.allTime') : range(picked);
  const shown = picked === 'all' ? state.ledger : weeks.filter((w) => w.week === picked);
  const bugs = bugsIn(shown);
  const line = (k: Flow, n: number) => (
    <tr key={k}>
      <th scope="row">{t(`farm.pnl.${k}`)}</th>
      <td>{fmt(n)}</td>
    </tr>
  );

  return (
    <>
        {home < 3 && (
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
        )}
        {home < 2 ? (
          <table>
            <caption>{period}</caption>
            <tbody>
              <tr className="sum">
                <th scope="row">{t('farm.pnl.income')}</th>
                <td>{fmt(income)}</td>
              </tr>
              {home > 0 && INCOME.map((k) => line(k, flows[k]))}
              <tr className="sum">
                <th scope="row">{t('farm.pnl.costs')}</th>
                <td>{fmt(0 - costs)}</td>
              </tr>
              {home > 0 &&
                COSTS.filter((k) => flows[k] || (k !== 'launch' && k !== 'leave' && !BILLS.includes(k as Bill))).map((k) => line(k, 0 - flows[k]))}
              <tr className="sum total">
                <th scope="row">
                  {t('farm.pnl.profit')}
                  {profit > 0 && income > 0 && <small>{t('farm.pnl.margin', { pct: Math.round((profit / income) * 100) })}</small>}
                </th>
                <td className={tone(profit)}>{fmt(profit)}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <GradeTable
            key={home}
            open={home < 3}
            columns={
              home < 3
                ? [{ label: period, flows }]
                : [
                    ...recentWeeks(state, now, GRADE_WEEKS).map((w) => ({
                      label: w.week === current ? t('farm.pnl.now') : short.format(weekStart(w.week)),
                      flows: w,
                    })),
                    { label: t('pl.total'), flows: total },
                  ]
            }
          />
        )}
        {bugs && (
          <>
            <h3>
              {t('farm.bugs.title')} <small>{period}</small>
            </h3>
            <BugReport state={state} bugs={bugs} />
          </>
        )}
        <IdleReport state={state} weeks={shown} now={now} period={period} />
        {home < 3 && (
          <p className="meta">{t('farm.pnl.nextView', { name: t(`farm.home.names.n${home + 1}`) })}</p>
        )}
        {owed > 0 && <p className="meta">{t('farm.pnl.owed', { amount: fmt(owed) })}</p>}
        {partial && <p className="meta">{t('farm.pnl.partial')}</p>}
    </>
  );
}

const GROUPS = { income: INCOME, direct: DIRECT, overheads: OVERHEADS } as const;
type Group = keyof typeof GROUPS;

/** The P&L as Grade shows it: a column per period, and totals that open up into their parts. */
function GradeTable({ columns, open: opened }: { columns: { label: string; flows: Flows }[]; open?: boolean }) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState<Record<Group, boolean>>({ income: !!opened, direct: !!opened, overheads: !!opened });
  const box = useRef<HTMLDivElement>(null);
  // The latest weeks matter most.
  useEffect(() => {
    if (box.current) box.current.scrollLeft = box.current.scrollWidth;
  }, []);
  const lang = moneyLocale(locale);
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 });
  const data = columns.map(({ flows }) => ({ flows, r: reportOf(flows) }));
  type Column = (typeof data)[number];
  const row = (label: ReactNode, get: (c: Column) => number, className?: string, share = false) => (
    <tr className={className}>
      <th scope="row">{label}</th>
      {data.map((c, i) => {
        const n = Math.round(get(c));
        const part = share && c.r.income > 0 ? n / c.r.income : null;
        return (
          <td key={i} className={n < 0 && className?.includes('result') ? 'loss' : undefined}>
            {share ? (part == null ? '–' : percent.format(part)) : n ? number.format(n) : '–'}
          </td>
        );
      })}
    </tr>
  );
  const group = (key: Group, get: (c: Column) => number, sign: 1 | -1) => (
    <>
      {row(
        <button type="button" aria-expanded={open[key]} onClick={() => setOpen({ ...open, [key]: !open[key] })}>
          <i aria-hidden>{open[key] ? '−' : '+'}</i>
          {t(`farm.pnl.${key}Total`)}
        </button>,
        get,
        'bold end',
      )}
      {open[key] &&
        GROUPS[key].map((k: Flow) => (
          <Fragment key={k}>{row(t(`farm.pnl.${k}`), (c) => sign * (c.flows[k] ?? 0), 'part')}</Fragment>
        ))}
    </>
  );
  return (
    <div className="grade-pnl">
      <h3>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/ui/grade_logo_sm.png" alt="Grade" />
        {t('farm.pnl.report')}
      </h3>
      <div className="grade-pnl-scroll" ref={box} tabIndex={0} role="group" aria-label={t('farm.pnl.report')}>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('farm.pnl.category')}</th>
              {columns.map((c, i) => (
                <th key={i} scope="col">
                  {c.label}, $
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {group('income', (c) => c.r.income, 1)}
            {group('direct', (c) => 0 - c.r.direct, -1)}
            {row(t('farm.pnl.gross'), (c) => c.r.gross, 'result bold')}
            {row(`${t('farm.pnl.gross')}, %`, (c) => c.r.gross, 'result bold end', true)}
            {group('overheads', (c) => 0 - c.r.overheads, -1)}
            {row(t('farm.pnl.running'), (c) => 0 - c.r.running, 'bold end')}
            {row('EBITDA', (c) => c.r.ebitda, 'result bold')}
            {row('EBITDA, %', (c) => c.r.ebitda, 'result bold end', true)}
            {row(t('farm.pnl.desks'), (c) => 0 - (c.flows.desks ?? 0))}
            {row(t('farm.pnl.invested'), (c) => 0 - (c.flows.office ?? 0))}
            {data.some((c) => c.flows.launch) && row(t('farm.pnl.launch'), (c) => 0 - (c.flows.launch ?? 0))}
            {row(t('farm.pnl.tax'), (c) => 0 - c.r.tax)}
            {row(t('farm.pnl.net'), (c) => c.r.profit, 'result bold')}
            {row(`${t('farm.pnl.net')}, %`, (c) => c.r.profit, 'result bold end', true)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
