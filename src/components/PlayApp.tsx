'use client';

import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  COMPANY_PROFILES,
  QUARTER_MINUTES_1X,
  SECONDS_PER_WEEK_1X,
  SESSION_QUARTERS,
  WEEKS_PER_QUARTER,
  canAccessCompany,
  createInitialState,
  gameReducer,
  type CompanyType,
  type GameState,
  type ManagerLevel,
  type SpeedMultiplier,
} from '@/game';
import { REACHED_WEEKS } from '@/game/decisionLog/types';
import { computeManagerReport } from '@/game/report/computeManagerReport';
import { BrandLogo } from '@/components/BrandLogo';
import { LocaleSelect } from '@/components/LocaleSelect';
import { GradeLink } from '@/components/GradeLink';
import { ManagerReportView } from '@/components/ManagerReportView';
import { OfficeShell } from '@/components/play/OfficeShell';
import { OnboardingPanel } from '@/components/OnboardingGuide';
import { PLTable } from '@/components/PLTable';
import { useLocale } from '@/i18n/LocaleProvider';

const REACHED: number[] = [...REACHED_WEEKS];

type Run = { key: number; initial: GameState; remoteSessionId: string | null };

export function PlayApp() {
  const { data: auth } = useSession();
  const { t } = useLocale();
  const [companyType, setCompanyType] = useState<CompanyType>('design_agency');
  const [speed, setSpeed] = useState<SpeedMultiplier>(1);
  const [managerLevel, setManagerLevel] = useState<ManagerLevel>('trainee');
  const [run, setRun] = useState<Run | null>(null);

  const toMenu = useCallback(() => setRun(null), []);

  const start = async () => {
    const key = Date.now();
    setRun({
      key,
      initial: createInitialState({ companyType, speed, managerLevel }),
      remoteSessionId: null,
    });

    if (auth?.user) {
      try {
        const res = await fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ companyType, speedSelected: speed }),
        });
        if (res.ok) {
          const data = await res.json();
          const remoteSessionId = data.session?.id ?? null;
          setRun((r) => (r?.key === key ? { ...r, remoteSessionId } : r));
        }
      } catch {
        /* offline / no db — local play still works */
      }
    }
  };

  if (run) {
    return (
      <GameSession
        key={run.key}
        initial={run.initial}
        remoteSessionId={run.remoteSessionId}
        onMenu={toMenu}
      />
    );
  }

  return (
    <main className="menu">
      <Link href="/">{t('common.backHome')}</Link>
      <div style={{ margin: '12px 0' }}>
        <BrandLogo size="sm" alt={t('home.brand')} />
      </div>

      <p className="meta">
        {auth?.user
          ? t('select.signedIn', { email: auth.user.email ?? '' })
          : t('select.localPlay')}{' '}
        {t('select.timing', {
          quarters: SESSION_QUARTERS,
          weeks: WEEKS_PER_QUARTER,
          minutes: Math.round(QUARTER_MINUTES_1X),
          seconds: SECONDS_PER_WEEK_1X,
        })}
      </p>
      <h2>{t('select.devLevel')}</h2>
      <div className="row">
        {(['trainee', 'manager', 'director'] as ManagerLevel[]).map((lvl) => (
          <button
            key={lvl}
            type="button"
            className={`btn-ghost${managerLevel === lvl ? ' is-active' : ''}`}
            aria-pressed={managerLevel === lvl}
            onClick={() => {
              setManagerLevel(lvl);
              if (!canAccessCompany(lvl, companyType)) setCompanyType('design_agency');
            }}
          >
            {t(`levels.${lvl}`)}
          </button>
        ))}
      </div>

      <h2>{t('select.company')}</h2>
      <div className="mode-grid">
        {(Object.keys(COMPANY_PROFILES) as CompanyType[]).map((id) => {
          const c = COMPANY_PROFILES[id];
          const locked = !canAccessCompany(managerLevel, id);
          return (
            <button
              key={id}
              type="button"
              disabled={locked}
              aria-pressed={companyType === id}
              className={`mode-card${companyType === id ? ' is-active' : ''}`}
              onClick={() => setCompanyType(id)}
            >
              <strong>{t(`companies.${id}`)}</strong>
              <span>
                {t(`engagement.${c.engagement}`)} ·{' '}
                {t('select.leads', { n: t(`frequency.${c.leadFrequency}`) })}
                {id === 'design_agency' ? ` · ${t('select.volume')}` : ''}
                {locked ? ` · ${t('select.needs', { level: t(`levels.${c.unlockLevel}`) })}` : ''}
              </span>
            </button>
          );
        })}
      </div>

      <h2>{t('select.startSpeed')}</h2>
      <div className="row">
        {([1, 2, 3] as SpeedMultiplier[]).map((s) => (
              <button
                key={s}
                type="button"
                className={`btn-ghost${speed === s ? ' is-active' : ''}`}
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
              >
                {s}×
              </button>
            ))}
          </div>

      <button
        type="button"
        className="btn block"
        style={{ marginTop: 24 }}
        onClick={() => void start()}
      >
        {t('select.start')}
      </button>
      <div style={{ marginTop: 20 }}>
        <LocaleSelect variant="inline" />
      </div>
      <OnboardingPanel />
    </main>
  );
}

function GameSession({
  initial,
  remoteSessionId,
  onMenu,
}: {
  initial: GameState;
  remoteSessionId: string | null;
  onMenu: () => void;
}) {
  const { t } = useLocale();
  const [state, dispatch] = useReducer(gameReducer, initial);
  const [plSeenCount, setPlSeenCount] = useState(0);
  const [saved, setSaved] = useState(false);

  const report = useMemo(
    () =>
      state.gameOver
        ? computeManagerReport(state.decisionLog, {
            finalBudget: state.budget,
            bankrupt: state.bankrupt,
          })
        : null,
    [state.gameOver, state.decisionLog, state.budget, state.bankrupt],
  );

  const weekMs = (SECONDS_PER_WEEK_1X * 1000) / state.speed;
  const waiting = state.gameOver || state.paused || state.pendingPromotions.length > 0;
  useEffect(() => {
    if (waiting) return;
    const id = window.setInterval(() => dispatch({ type: 'TICK_WEEK' }), weekMs);
    return () => window.clearInterval(id);
  }, [waiting, weekMs]);

  useEffect(() => {
    if (!state.gameOver || !remoteSessionId || saved) return;
    setSaved(true);
    void fetch('/api/sessions', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: remoteSessionId,
        finalBudget: state.budget,
        bankrupt: state.bankrupt,
        events: state.decisionLog.map((e) => ({
          week: e.week,
          eventType: e.eventType,
          payload: e.payload,
          createdAt: e.createdAt,
        })),
      }),
    });
  }, [state.gameOver, remoteSessionId, saved, state.budget, state.bankrupt, state.decisionLog]);

  // The log is sent only at the end, so without this nobody would know where unfinished games stop.
  const reached = REACHED.includes(state.week) && !state.gameOver ? state.week : null;
  useEffect(() => {
    if (!reached || !remoteSessionId) return;
    void fetch('/api/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: remoteSessionId, week: reached }),
    }).catch(() => {});
  }, [reached, remoteSessionId]);

  if (report) {
    return (
      <main className="menu" style={{ maxWidth: 900 }}>
        <h1 style={{ fontSize: 24, margin: '8px 0' }}>{t('complete.title')}</h1>
        {state.bankrupt && <p style={{ color: 'var(--red)' }}>{t('complete.bankrupt')}</p>}
        {remoteSessionId && (
          <p className="meta">{saved ? t('complete.saved') : t('complete.saving')}</p>
        )}
        <div className="panel" style={{ marginTop: 16 }}>
          <PLTable history={state.history} includeTotal light />
        </div>
        <div className="panel" style={{ marginTop: 16 }}>
          <ManagerReportView report={report} title={t('report.lastSession')} />
        </div>
        <GradeLink game="trainer" place="manager-report" />
        <div className="row" style={{ marginTop: 20 }}>
          <button type="button" className="btn" onClick={onMenu}>
            {t('complete.playAgain')}
          </button>
          <Link className="btn-ghost" href="/history">
            {t('complete.history')}
          </Link>
          <Link className="btn-ghost" href="/">
            {t('complete.home')}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <OfficeShell
      state={state}
      dispatch={dispatch}
      weekMs={weekMs}
      showPL={state.history.length > plSeenCount && !state.gameOver}
      onClosePL={() => setPlSeenCount(state.history.length)}
    />
  );
}
