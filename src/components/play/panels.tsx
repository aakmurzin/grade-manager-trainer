'use client';

import {
  BONUS_COST,
  ROOM_COSTS,
  companyUsesStack,
  deliveryRoleFor,
  leadAssignOptions,
  maxDesksForOffice,
  projectAssignOptions,
  terminationCost,
  MAX_DESKS_COMPANY,
  type GameAction,
  type GameState,
} from '@/game';
import { recruiterDiscount } from '@/game/engine/support';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';
import { Face, TierTag } from '@/components/play/Face';
import { fieldLabel, money, roleLabel, statusLabel, weeksLeft } from '@/components/play/format';

type PanelProps = { state: GameState; dispatch: React.Dispatch<GameAction> };

function usePlayText() {
  const { t, locale } = useLocale();
  return { t, fmt: (n: number) => money(n, locale) };
}

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
export function RecruitPanel({ state, dispatch }: PanelProps) {
  const { t, fmt } = usePlayText();
  const cooling = Object.entries(state.roleHireCooldown).filter(([, w]) => (w ?? 0) > 0);
  const hasDesk = state.rooms.some((r) => r.desks.some((d) => d.employeeId == null));
  const { discount } = recruiterDiscount(state);

  return (
    <>
      {!hasDesk && <p className="hint">{t('recruit.noDesk')}</p>}
      {cooling.length > 0 && (
        <p className="hint">
          {t('recruit.hireCooldown', {
            list: cooling.map(([role, w]) => `${roleLabel(t, role)} ${w}w`).join(' · '),
          })}
        </p>
      )}
      <div className="cards">
        {state.candidates.map((c) => {
          const price = Math.round(c.salary * (1 - discount));
          const affordable = state.budget >= price;
          return (
            <div key={c.id} className="card">
              <div className="card-head">
                <Face role={c.role} name={c.name} />
                <div>
                  <strong>
                    {c.name} · {roleLabel(t, c.role)}
                  </strong>
                  <span className="meta">
                    <TierTag tier={c.tier} /> {fieldLabel(c.stack ?? c.domain)}
                  </span>
                </div>
                <span className="money">{fmt(price)}</span>
              </div>
              <button
                type="button"
                className="btn block"
                disabled={!hasDesk || !affordable}
                onClick={() => dispatch({ type: 'HIRE', candidateId: c.id })}
              >
                {affordable ? t('recruit.hire') : t('office.needCash', { amount: fmt(price) })}
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="btn-ghost block"
          onClick={() => dispatch({ type: 'REROLL_CANDIDATES' })}
        >
          {t('recruit.reroll')}
        </button>
      </div>
    </>
  );
}

/** Lead and project cards share one layout: what, how much, who, and the decision. */
function WorkCard({
  title,
  value,
  children,
  progress,
  variant,
  options,
  busyText,
  assignText,
  anywayText,
  skipText,
  onAssign,
  onSkip,
}: {
  title: string;
  value: string;
  children: React.ReactNode;
  /** null while queued. */
  progress: number | null;
  variant: 'lead' | 'project';
  options: { canAssign: boolean; mismatchOnly: boolean };
  busyText: string;
  assignText: string;
  anywayText: string;
  skipText: string;
  onAssign: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <strong>{title}</strong>
        </div>
        <span className="money">{value}</span>
      </div>
      <div className="meta">{children}</div>
      {progress != null ? (
        <div className={`work-progress ${variant}`} aria-hidden>
          <i style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
        </div>
      ) : !options.canAssign ? (
        <div className="meta">{busyText}</div>
      ) : (
        <>
          <button type="button" className="btn block" onClick={onAssign}>
            {options.mismatchOnly ? anywayText : assignText}
          </button>
          {options.mismatchOnly && (
            <button type="button" className="btn-ghost block" onClick={onSkip}>
              {skipText}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function SalesPanel({ state, dispatch }: PanelProps) {
  const { t, fmt } = usePlayText();
  const queued = state.leads.filter((l) => l.status === 'queued');
  const allBusy =
    queued.length > 0 &&
    state.employees.some((e) => e.role === 'sales') &&
    !queued.some((l) => leadAssignOptions(state, l.id).hasIdle);

  if (state.leads.length === 0) return <p className="empty">{t('sales.empty')}</p>;
  return (
    <>
      {allBusy && <p className="hint">{t('sales.salesBusyHint')}</p>}
      <div className="cards">
        {state.leads.map((l) => {
          const options = leadAssignOptions(state, l.id);
          const assignee = state.employees.find((e) => e.id === l.assignedEmployeeId);
          const active = l.status === 'inprogress';
          return (
            <WorkCard
              key={l.id}
              title={fieldLabel(l.domain)}
              value={fmt(l.value)}
              progress={active ? l.progress : null}
              variant="lead"
              options={options}
              busyText={t('sales.noCapacity')}
              assignText={t('sales.assign')}
              anywayText={t('sales.assignAnyway')}
              skipText={t('sales.skipWait')}
              onAssign={() => {
                dispatch({ type: 'INSPECT_LEAD', leadId: l.id });
                dispatch({ type: 'ASSIGN_LEAD', leadId: l.id });
              }}
              onSkip={() => dispatch({ type: 'SKIP_LEAD', leadId: l.id })}
            >
              {active ? (
                <>
                  {t('sales.closing')}
                  {assignee ? ` · ${assignee.name}` : ''} · {Math.round(l.progress)}% ·{' '}
                  {t('sales.leftOf', {
                    left: weeksLeft(l.durationWeeks, l.progress),
                    total: l.durationWeeks,
                  })}
                  {l.idleWeeks > 0 ? t('sales.waited', { weeks: l.idleWeeks }) : ''}
                </>
              ) : (
                <>
                  {t('sales.waiting', { weeks: l.durationWeeks })}
                  {l.idleWeeks > 0 ? t('sales.queued', { weeks: l.idleWeeks }) : ''}
                </>
              )}
              {options.mismatchOnly ? t('sales.domainMismatch') : ''}
            </WorkCard>
          );
        })}
      </div>
    </>
  );
}

export function TasksPanel({ state, dispatch }: PanelProps) {
  const { t, fmt } = usePlayText();
  const role = roleLabel(t, deliveryRoleFor(state.companyType));
  const usesStack = companyUsesStack(state.companyType);

  if (state.projects.length === 0) return <p className="empty">{t('tasks.empty')}</p>;
  return (
    <div className="cards">
      {state.projects.map((p) => {
        const options = projectAssignOptions(state, p.id);
        const assignee = state.employees.find((e) => e.id === p.assignedEmployeeId);
        const active = p.status === 'inprogress';
        return (
          <WorkCard
            key={p.id}
            title={[p.domain, usesStack ? p.stack : undefined].filter(Boolean).map(fieldLabel).join(' · ')}
            value={fmt(p.value)}
            progress={active ? p.progress : null}
            variant="project"
            options={options}
            busyText={t('tasks.noIdle', { role })}
            assignText={t('tasks.assign', { role: role.toUpperCase() })}
            anywayText={t('tasks.assignAnyway')}
            skipText={t('tasks.skipWait')}
            onAssign={() => {
              dispatch({ type: 'INSPECT_PROJECT', projectId: p.id });
              dispatch({ type: 'ASSIGN_PROJECT', projectId: p.id });
            }}
            onSkip={() => dispatch({ type: 'SKIP_PROJECT', projectId: p.id })}
          >
            {t(`engagement.${p.engagement}`)} ·{' '}
            {active ? (
              <>
                {t('tasks.shipping', { role })}
                {assignee ? ` · ${assignee.name}` : ''} · {Math.round(p.progress)}% ·{' '}
                {t('sales.leftOf', {
                  left: weeksLeft(p.durationWeeks, p.progress),
                  total: p.durationWeeks,
                })}
                {p.idleWeeks > 0 ? t('sales.waited', { weeks: p.idleWeeks }) : ''}
              </>
            ) : (
              <>
                {t('tasks.waiting', { role, weeks: p.durationWeeks })}
                {p.idleWeeks > 0 ? t('sales.queued', { weeks: p.idleWeeks }) : ''}
              </>
            )}
            {options.mismatchOnly
              ? t(usesStack ? 'tasks.stackMismatch' : 'tasks.domainMismatch')
              : ''}
          </WorkCard>
        );
      })}
    </div>
  );
}

export function TeamPanel({ state, dispatch }: PanelProps) {
  const { t, fmt } = usePlayText();

  if (state.employees.length === 0) return <p className="empty">{t('team.empty')}</p>;
  return (
    <div className="cards">
      {state.employees.map((e) => {
        const heart = e.satisfaction >= 60 ? 'green' : e.satisfaction >= 30 ? 'yellow' : 'red';
        const fire = terminationCost(state, e.id);
        return (
          <div key={e.id} className="card">
            <div className="card-head">
              <Face role={e.role} name={e.name} />
              <div>
                <strong>
                  {e.name} · {roleLabel(t, e.role)}
                </strong>
                <span className="meta">
                  <TierTag tier={e.tier} /> {[fieldLabel(e.stack ?? e.domain), statusLabel(t, e.status)].filter(Boolean).join(' · ')}
                  {e.recruiterCharges != null ? t('team.charges', { n: e.recruiterCharges }) : ''}
                  <br />
                  {t('team.perQuarter', { amount: fmt(e.salary) })}
                </span>
              </div>
              <span className="money" title={t('team.morale')}>
                <img
                  className="px"
                  src={pxUrl(`ui/heart_${heart}`)}
                  alt={t('team.morale')}
                  width={26}
                  height={24}
                  style={{ verticalAlign: 'middle' }}
                />{' '}
                {Math.round(e.satisfaction)}
              </span>
            </div>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <button
                type="button"
                className="btn-ghost block"
                disabled={state.budget < BONUS_COST}
                onClick={() => dispatch({ type: 'GIVE_BONUS', employeeId: e.id })}
              >
                {t('team.bonus')}
              </button>
              {fire && (
                <button
                  type="button"
                  className="btn-ghost danger block"
                  disabled={!fire.canAfford}
                  onClick={() => {
                    const warn = fire.brokeLongDelivery
                      ? t('team.fireBreakConfirm')
                      : t('team.fireConfirm', {
                          name: e.name,
                          prorata: fmt(fire.proratedPay),
                          severance: fmt(fire.severanceCost),
                          total: fmt(fire.total),
                        });
                    if (window.confirm(warn)) {
                      dispatch({ type: 'TERMINATE_EMPLOYEE', employeeId: e.id });
                    }
                  }}
                >
                  {t('team.fire', { amount: fmt(fire.total) })}
                  {fire.brokeLongDelivery ? t('team.breaksLd') : ''}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function BuildPanel({ state, dispatch }: PanelProps) {
  const { t, fmt } = usePlayText();
  const cap = maxDesksForOffice(state.totalRevenue);
  const desksTotal = state.rooms.reduce((n, r) => n + r.desks.length, 0);
  const last = state.rooms[state.rooms.length - 1]!;
  const roomCost = ROOM_COSTS[state.rooms.length] ?? 11_500;
  const maxRooms = state.rooms.length >= ROOM_COSTS.length;
  const roomBlock = maxRooms
    ? t('office.maxRooms')
    : last.desks.length < cap
      ? t('office.fillRoomFirst', { have: last.desks.length, cap })
      : state.budget < roomCost
        ? t('office.needCash', { amount: fmt(roomCost) })
        : null;

  return (
    <>
      <h3>{t('build.space')}</h3>
      <div className="cards">
        {state.rooms.map((room, i) => {
          const full = room.desks.length >= cap || desksTotal >= MAX_DESKS_COMPANY;
          return (
            <div key={room.id} className="card">
              <div className="card-head">
                <div>
                  <strong>{t('build.room', { n: i + 1 })}</strong>
                  <span className="meta">{t('build.desks', { have: room.desks.length, cap })}</span>
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={full || state.budget < room.deskCost}
                  title={full ? t('office.roomFull', { cap }) : undefined}
                  onClick={() => dispatch({ type: 'BUILD_DESK', roomId: room.id })}
                >
                  {t('build.desk')} · {fmt(room.deskCost)}
                </button>
              </div>
            </div>
          );
        })}
        <div className="card">
          <button
            type="button"
            className="btn-ghost block"
            disabled={roomBlock != null}
            onClick={() => dispatch({ type: 'BUILD_ROOM' })}
          >
            {t('build.newRoom')}
            {maxRooms ? '' : ` · ${fmt(roomCost)}`}
          </button>
          {roomBlock && <span className="meta">{roomBlock}</span>}
        </div>
      </div>
    </>
  );
}
