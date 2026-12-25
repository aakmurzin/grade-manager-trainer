'use client';

import { useEffect, useState } from 'react';
import {
  OFFICE_TIER_DESKS,
  WEEKS_PER_QUARTER,
  maxDesksForOffice,
  type GameAction,
  type GameState,
  type SpeedMultiplier,
} from '@/game';
import { OnboardingModal } from '@/components/OnboardingGuide';
import { PLTable } from '@/components/PLTable';
import { FirstSteps, useFirstSteps, type StepTab } from '@/components/play/FirstSteps';
import { isPhone } from '@/components/play/isPhone';
import { money } from '@/components/play/format';
import {
  BuildPanel,
  RecruitPanel,
  SalesPanel,
  TasksPanel,
  TeamPanel,
} from '@/components/play/panels';
import { RoomChips, useFocusRoom } from '@/components/play/RoomChips';
import { useTrainerEarned, useTrainerScene } from '@/components/play/trainerScene';
import { onboardingCopy } from '@/i18n/archetypes';
import { translateEventMessage } from '@/i18n/events';
import { useLocale } from '@/i18n/LocaleProvider';
import { OfficeCanvas } from '@/render/OfficeCanvas';
import type { OfficeTier } from '@/render/scene';
import { pxUrl } from '@/render/pixelArt';

const TABS = ['recruit', 'sales', 'tasks', 'team', 'build'] as const;
type Tab = (typeof TABS)[number];

export function OfficeShell({
  state,
  dispatch,
  weekMs,
  showPL,
  onClosePL,
}: {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  /** Real-time length of the current week, for the week clock. */
  weekMs: number;
  showPL: boolean;
  onClosePL: () => void;
}) {
  const { locale, t } = useLocale();
  const fmt = (n: number) => money(n, locale);
  const [tab, setTab] = useState<Tab>('recruit');
  /** Phone only: whether the list covers the office. The desktop sidebar ignores it. */
  const [open, setOpen] = useState(true);
  useEffect(() => setOpen(!isPhone()), []);
  const steps = useFirstSteps(state);
  const openTab = (id: StepTab) => {
    setTab(id);
    setOpen(true);
  };
  const [showHelp, setShowHelp] = useState(false);
  const roomCount = state.rooms.length;
  const [focusRoom, setFocusRoom] = useFocusRoom(roomCount);
  const scene = useTrainerScene(state);
  const earned = useTrainerEarned(state);

  const tier = (OFFICE_TIER_DESKS.findIndex((d) => d === maxDesksForOffice(state.totalRevenue)) +
    1) as OfficeTier;
  const promo = state.pendingPromotions[0];
  const promoEmp = promo && state.employees.find((e) => e.id === promo.employeeId);
  const badges: Partial<Record<Tab, number>> = {
    sales: state.leads.filter((l) => l.status === 'queued').length,
    tasks: state.projects.filter((p) => p.status === 'queued').length,
  };
  const clockRuns = !state.paused && !promo;

  return (
    <div className="game">
      <header className="hud">
        <div className="stat company">
          <small>{t('mode.trainer')}</small>
          <b>{t(`companies.${state.companyType}`)}</b>
        </div>
        <div className="stat">
          <small>{t('hud.budget')}</small>
          <b style={{ color: state.budget < 0 ? 'var(--red)' : 'var(--green-ink)' }}>
            {fmt(state.budget)}
          </b>
        </div>
        <div className="stat">
          <small>{t('hud.week')}</small>
          <b style={{ color: 'var(--amber)' }}>
            Q{state.quarter} · {((state.week - 1) % WEEKS_PER_QUARTER) + 1}/{WEEKS_PER_QUARTER}
          </b>
        </div>
        <div className="stat">
          <small>{t('hud.rep')}</small>
          <b>{state.reputation}</b>
        </div>
        <div className="hud-controls">
          <button
            type="button"
            className={`btn-ghost${state.paused ? ' is-active' : ''}`}
            aria-label={state.paused ? t('hud.play') : t('hud.pause')}
            onClick={() => dispatch({ type: 'SET_PAUSED', paused: !state.paused })}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              <path d={state.paused ? 'M3 1.5v13l11-6.5z' : 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z'} />
            </svg>
          </button>
          {([1, 2, 3] as SpeedMultiplier[]).map((s) => (
            <button
              key={s}
              type="button"
              className={`btn-ghost${state.speed === s ? ' is-active' : ''}`}
              aria-pressed={state.speed === s}
              onClick={() => dispatch({ type: 'SET_SPEED', speed: s })}
            >
              {s}×
            </button>
          ))}
          <button
            type="button"
            className="btn-ghost"
            aria-label={t('common.howToPlay')}
            title={t('common.howToPlay')}
            onClick={() => setShowHelp(true)}
          >
            {onboardingCopy(locale).help}
          </button>
        </div>
        <div className="week-clock" aria-hidden>
          {clockRuns && (
            <i key={`${state.week}-${state.speed}`} style={{ animationDuration: `${weekMs}ms` }} />
          )}
        </div>
      </header>

      {state.lastEventMessage && (
        <div className="note" role="status">
          <span>{translateEventMessage(locale, state.lastEventMessage)}</span>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => dispatch({ type: 'CLEAR_EVENT_MESSAGE' })}
          >
            {t('common.ok')}
          </button>
        </div>
      )}

      <section className={`scene tier${tier}`} aria-label={t('office.title')}>
        {(['c1', 'c2', 'c3'] as const).map((c) => (
          <div key={c} className={`cloud ${c}`} aria-hidden />
        ))}
        <OfficeCanvas
          scene={scene}
          focusRoom={roomCount > 1 ? focusRoom : null}
          tier={tier}
          earned={earned}
        />
        <div className="scene-top">
          <FirstSteps steps={steps} onOpen={openTab} />
          <RoomChips count={roomCount} value={focusRoom} onPick={setFocusRoom} />
        </div>
      </section>

      <aside className={`side${open ? ' is-open' : ''}`}>
        <nav className="nav">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              className={tab === id && open ? 'is-active' : undefined}
              aria-current={tab === id ? 'true' : undefined}
              onClick={() => {
                // Second tap on the open tab goes back to the office.
                setOpen(!(open && tab === id && isPhone()));
                setTab(id);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny pixel sprite */}
              <img className="px" src={pxUrl(`ui/nav_${id === 'build' ? 'office' : id}`)} alt="" />
              {t(`nav.${id}`)}
              {!!badges[id] && <span className="badge">{badges[id]}</span>}
            </button>
          ))}
        </nav>
        <div className="sheet" key={tab}>
          <div className="sheet-top">
            <strong>{t(`nav.${tab}`)}</strong>
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              {t('farm.city.back')}
            </button>
          </div>
          {/* The office with the same card is behind the list. */}
          <div className="sheet-steps">
            <FirstSteps steps={steps} onOpen={openTab} />
          </div>
          {tab === 'recruit' && <RecruitPanel state={state} dispatch={dispatch} />}
          {tab === 'sales' && <SalesPanel state={state} dispatch={dispatch} />}
          {tab === 'tasks' && <TasksPanel state={state} dispatch={dispatch} />}
          {tab === 'team' && <TeamPanel state={state} dispatch={dispatch} />}
          {tab === 'build' && <BuildPanel state={state} dispatch={dispatch} />}
        </div>
      </aside>

      {promo && promoEmp && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="dialog" style={{ maxWidth: 420 }}>
            <h2>{t('promo.title')}</h2>
            <p style={{ lineHeight: 1.6 }}>
              {t('promo.body', {
                name: promoEmp.name,
                from: t(`tiers.${promo.fromTier}`),
                to: t(`tiers.${promo.toTier}`),
                delta: fmt(promo.salaryDelta),
              })}
            </p>
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={() => dispatch({ type: 'PROMOTION_ACCEPT', employeeId: promo.employeeId })}
              >
                {t('promo.promote')}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => dispatch({ type: 'PROMOTION_DECLINE', employeeId: promo.employeeId })}
              >
                {t('promo.decline')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPL && !promo && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="dialog">
            <h2>{t('pl.title')}</h2>
            <PLTable
              history={state.history.slice(-4)}
              firstQuarter={Math.max(1, state.history.length - 3)}
              light
            />
            <button type="button" className="btn block" style={{ marginTop: 16 }} onClick={onClosePL}>
              {t('common.continue')}
            </button>
          </div>
        </div>
      )}

      <OnboardingModal open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
