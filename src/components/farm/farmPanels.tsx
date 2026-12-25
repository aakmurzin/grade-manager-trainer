'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { BigCard } from '@/components/farm/BigDialog';
import { ProductCard } from '@/components/farm/ProductDialog';
import { HomePicture } from '@/components/farm/HomeDialog';
import { Stars } from '@/components/farm/FieldDialog';
import { duration, wearOf } from '@/components/farm/farmUi';
import { Face, TierTag } from '@/components/play/Face';
import { money, roleLabel } from '@/components/play/format';
import {
  MORALE,
  WISH,
  BIG,
  BILLS,
  BILL_LEVEL,
  COFFEE,
  DEAL,
  DECOR,
  SHOP_DECOR,
  ENERGY,
  KITCHEN,
  COMFORT,
  COMFORTS,
  KITCHEN_ITEMS,
  KITCHEN_KINDS,
  MOOD,
  isKitchen,
  HOMES,
  ROLE_LEVEL,
  SUPPORT,
  TAX,
  demandPrice,
  FUND,
  LEAD_GEN,
  TIER,
  TOOLS,
  officeTier,
  type DecorKind,
  type FarmRole,
  type Goods,
} from '@/game/farm/catalog';
import {
  canLetGo,
  candidateRefreshCost,
  closeChance,
  crewFor,
  dailyCosts,
  dealMs,
  dealOf,
  debtOf,
  deskCount,
  deskOffer,
  deskPayback,
  energyOf,
  freeDesk,
  heldBy,
  hireCost,
  homeOf,
  homeOffer,
  isFree,
  isIdle,
  isLast,
  isMaker,
  leadCap,
  levelOf,
  nextBill,
  bugChance,
  softwareRisk,
  canTake,
  growFor,
  makersFor,
  fixMs,
  givesOf,
  payShare,
  payoutOf,
  perkLock,
  projectMs,
  roomOffer,
  salesFor,
  supportOf,
  savedForBig,
  fieldsOf,
  ownField,
  partnerLeft,
  partnerPays,
  partnerTakes,
  starsOf,
  taxOf,
  trainingFor,
  workClock,
  canStartProduct,
  type FarmAction,
  type FarmState,
  type Lead,
  type Project,
  type Person,
  type Staff,
  canRest,
  isIll,
  comfortBonus,
  kitchenOf,
  moodOf,
  moodRate,
  supplyCost,
} from '@/game/farm/engine';
import { AwayPlan, LeaveAsk } from '@/components/farm/LeaveDialog';
import { needLines, Needs } from '@/components/farm/Needs';
import { useLocale } from '@/i18n/LocaleProvider';
import { decorKey, pxUrl } from '@/render/pixelArt';

type PanelProps = { state: FarmState; now: number; act: (action: FarmAction) => void };

export function useFarmText() {
  const { t, locale } = useLocale();
  return {
    t,
    fmt: (n: number) => money(n, locale),
    time: (ms: number) => duration(t, ms),
    crew: (roles: readonly FarmRole[]) => roles.map((r) => roleLabel(t, r)).join(' + '),
  };
}

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
function Head({ lead, value, own }: { lead: Lead; value: string; own: boolean }) {
  const { t } = useFarmText();
  return (
    <div className="card-head">
      <img className="px project-icon" src={pxUrl(`ui/project_${lead.kind}`)} alt="" />
      <div>
        <strong>{t(`farm.projects.${lead.kind}`)}</strong>
        <span className="meta">
          {own && <span className="own">★ </span>}
          {t(`farm.field.names.${lead.domain}`)}
          {lead.also && ` + ${t(`farm.field.names.${lead.also}`)}`}
        </span>
        <Needs project={lead} />
        {lead.back && <span className="fit">{t('farm.leads.back')}</span>}
        {lead.hot && <span className="fit">{t('farm.leads.hot', { n: Math.round((LEAD_GEN.price - 1) * 100) })}</span>}
        {lead.need && (
          <span className="fit">
            {t('farm.leads.need', { n: Math.round((demandPrice(lead.need, lead.ask) - 1) * 100) })}
          </span>
        )}
        {lead.big && <span className="fit">{t('farm.big.title')}</span>}
        {lead.coop && <span className="fit">{t('farm.coop.title')}</span>}
        {lead.fund && <span className="fit">{t('farm.fund.from')}</span>}
        {lead.gift && <span className="fit">{t('farm.coop.fromFriend')}</span>}
      </div>
      <span className="money">{value}</span>
    </div>
  );
}

/** Next to the start button: somebody else instead of the suggested one. */
function Swap({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="btn-ghost swap" aria-label={label} title={label} onClick={onClick}>
      <img className="px" src={pxUrl('ui/nav_team')} alt="" />
    </button>
  );
}

function PayLine({ price, amount }: { price: number; amount: number }) {
  const { t, fmt } = useFarmText();
  return (
    <span className="meta">
      {t('farm.work.split', { price: fmt(price), team: fmt(price - amount), you: fmt(amount) })}
    </span>
  );
}

function PayShare({ p }: { p: Person }) {
  const { t } = useFarmText();
  const kind = SUPPORT[p.role] ? 'support' : p.role === 'sales' ? 'sales' : 'maker';
  return <>{t(`farm.team.pay.${kind}`, { pct: Math.round(payShare(p) * 100) })}</>;
}

/** What a grade is worth: speed and bugs, deals won, or how much the support gives. */
function Skill({ role, tier }: { role: Person['role']; tier: Person['tier'] }) {
  const { t, time: span } = useFarmText();
  const { time, bugs, close, rate } = TIER[tier];
  const pct = (n: number) => Math.round(n * 100);
  const help = SUPPORT[role];
  const parts = [
    ...(role === 'lead_gen'
      ? [
          t('farm.team.skill.meet', { time: span(LEAD_GEN.every[tier]) }),
          t('farm.team.skill.hot', { n: pct(LEAD_GEN.hot[tier]) }),
          t('farm.team.skill.leads', { n: pct(help![tier]) }),
        ]
      : []),
    ...(help && role !== 'lead_gen' ? [t(`farm.team.skill.${role}`, { n: pct(help[tier]) })] : []),
    ...(!help && time < 1 ? [t('farm.team.skill.fast', { n: pct(1 - time) })] : []),
    ...(!help && role !== 'sales' && rate ? [t('farm.team.skill.rate', { n: pct(rate) })] : []),
    ...(help ? [] : [role === 'sales' ? t('farm.team.skill.close', { n: pct(close) }) : t('farm.team.skill.bugs', { n: pct(bugs) })]),
  ];
  return <>{parts.join(' · ')}</>;
}

function Bar({ from, to, now, kind }: { from: number; to: number; now: number; kind: string }) {
  const pct = Math.max(0, Math.min(100, ((now - from) / (to - from)) * 100));
  return (
    <div className={`work-progress ${kind}`} aria-hidden>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

/** On the move: how long everything waits. */
export function PausedNote({ state, now }: Pick<PanelProps, 'state' | 'now'>) {
  const { t, time } = useFarmText();
  if (!state.moving) return null;
  return (
    <p className="paused" role="status">
      {t('farm.home.paused', { time: time(state.moving.to - now) })}
    </p>
  );
}

function GoodsLine({ goods, have, stock }: { goods: Goods; have?: Goods; stock?: Goods }) {
  return (
    <span className="goods">
      {(['design', 'code'] as const)
        .filter((g) => goods[g] > 0)
        .map((g) => (
          <span key={g} className={have && have[g] < goods[g] ? 'short' : undefined}>
            <img className="px" src={pxUrl(`ui/good_${g}`)} alt={g} />
            {stock ? stock[g] : have ? `${Math.min(have[g], goods[g])}/${goods[g]}` : `+${goods[g]}`}
          </span>
        ))}
    </span>
  );
}

export function LeadsPanel({
  state,
  now,
  act,
  onField,
  onPick,
}: PanelProps & { onField: () => void; onPick: (leadId: string) => void }) {
  const { t, fmt, time } = useFarmText();
  const clock = workClock(state, now);
  const cap = leadCap(state);
  return (
    <>
      {state.field && (
        <button type="button" className="field-line" onClick={onField}>
          {fieldsOf(state).map((f) => (
            <span key={f} className="field-own">
              <b>{t(`farm.field.names.${f}`)}</b> <Stars count={starsOf(state, f)} />
            </span>
          ))}
          <span aria-hidden>?</span>
        </button>
      )}
      <p className="hint">
        {state.nextLeadAt == null
          ? t('farm.leads.full', { cap })
          : t('farm.leads.next', {
              time: time(state.nextLeadAt - clock),
              have: state.leads.length,
              cap,
            })}
      </p>
      <div className="cards">
        {state.leads.map((lead) => {
          const seller = dealOf(state, lead.id);
          const free = seller ? [] : salesFor(state, lead, now);
          const best = free[0];
          const task = seller?.task?.kind === 'deal' ? seller.task : null;
          return (
            <div key={lead.id} className="card">
              <Head lead={lead} value={fmt(lead.price)} own={!!ownField(state, lead)} />
              {seller && task ? (
                <>
                  <span className="meta">
                    {t(task.round > 1 ? 'farm.leads.again' : 'farm.leads.talking', {
                      name: seller.name,
                      round: task.round,
                      rounds: DEAL.rounds,
                      time: time(task.to - clock),
                    })}
                  </span>
                  <Bar {...task} now={clock} kind="lead" />
                </>
              ) : (
                <div className="row tight">
                  <button
                    type="button"
                    className="btn grow"
                    disabled={!best}
                    onClick={() => act({ type: 'SELL', leadId: lead.id })}
                  >
                    {best
                      ? t('farm.leads.sell', {
                          name: best.name,
                          pct: Math.round(closeChance(state, best, lead) * 100),
                          time: time(dealMs(state, best, lead, now)),
                        })
                      : t(canTake(state, lead) ? 'farm.leads.busy' : 'farm.leads.grow', { crew: needLines(t, growFor(state, lead)).join(', ') })}
                  </button>
                  {free.length > 1 && <Swap label={t('farm.pick.seller')} onClick={() => onPick(lead.id)} />}
                  <button
                    type="button"
                    className="btn-ghost"
                    aria-label={t('farm.leads.decline')}
                    title={t('farm.leads.decline')}
                    onClick={() => act({ type: 'DECLINE_LEAD', leadId: lead.id })}
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

const ORDER = { done: 0, ready: 1, doing: 2 };

export function ProjectsPanel({
  state,
  now,
  act,
  onCollect,
  onBig,
  onCrew,
  onPick,
  onGive,
  onProduct,
}: PanelProps & {
  onProduct: () => void;
  /** Asks who gets the project, when there are friends to give it to. */
  onGive?: (projectId: string) => void;
  onCollect: (invoiceId: string) => void;
  onBig: () => void;
  /** Opens the choice of people for a stage of the big contract. */
  onCrew: (projectId: string) => void;
  /** Opens the choice of people for an ordinary project. */
  onPick: (projectId: string) => void;
}) {
  const { t, fmt, time } = useFarmText();
  const clock = workClock(state, now);
  const projects = [...state.projects].sort((a, b) => ORDER[a.status] - ORDER[b.status] || Number(!!b.big || !!b.coop || !!b.fund) - Number(!!a.big || !!a.coop || !!a.fund) || Number(!!b.need) - Number(!!a.need));
  const saved = savedForBig(state, now).length > 0;
  const late = (p: Project) => now > ((p.big ? state.big?.dueAt : p.coop ? state.joint?.dueAt : p.dueAt) ?? Infinity);
  if (!projects.length && !state.invoices.length && !state.big && !state.product && !canStartProduct(state)) {
    return <p className="empty">{t('farm.work.empty')}</p>;
  }
  return (
    <div className="cards">
      <BigCard state={state} now={now} onOpen={onBig} />
      <ProductCard state={state} now={now} act={act} onOpen={onProduct} />
      {[...state.invoices]
        .sort((a, b) => a.dueAt - b.dueAt)
        .map((i) => (
          <div key={i.id} className="card">
            <div className="card-head">
              <img className="px project-icon" src={pxUrl(`ui/project_${i.kind}`)} alt="" />
              <div>
                <strong>{t(`farm.projects.${i.kind}`)}</strong>
                {i.big && <span className="fit">{t('farm.big.title')}</span>}
                {i.coop && <span className="fit">{t('farm.coop.title')}</span>}
                {i.gift && <span className="fit">{t('farm.coop.fromFriend')}</span>}
                {i.luck && <span className={`fit ${i.luck}`}>{t(`farm.work.${i.luck}`)}</span>}
                <span className="meta">
                  {i.dueAt <= now
                    ? t('farm.work.paid')
                    : t('farm.work.paying', { time: time(i.dueAt - now) })}
                </span>
              </div>
              {i.dueAt <= now ? (
                <button type="button" className="btn btn-reward" onClick={() => onCollect(i.id)}>
                  +{fmt(i.amount)}
                </button>
              ) : (
                <span className="money">{fmt(i.amount)}</span>
              )}
            </div>
            {i.price != null && <PayLine price={i.price} amount={i.amount} />}
          </div>
        ))}
      <fieldset className="hold" disabled={!!state.moving}>
        {projects.map((p) => {
          const team = state.staff.filter((x) => p.crew.includes(x.id));
          const task = team[0]?.task;
          const plan = p.status === 'ready' ? crewFor(state, p, now) : null;
          return (
            <div key={p.id} className="card">
              <Head lead={p} value={fmt(p.price)} own={!!ownField(state, p)} />
              {p.dueAt != null && (
                <span className={late(p) ? 'need' : 'meta'}>
                  {late(p)
                    ? t('farm.big.late', { time: time(p.dueAt + FUND.grace - now), pct: Math.round((1 - BIG.late) * 100) })
                    : t('farm.big.left', { time: time(p.dueAt - now) })}
                </span>
              )}
              {!!p.cut && <span className="meta burnt">{t('farm.work.cut', { amount: fmt(p.cut) })}</span>}
              {p.status === 'doing' && task && (
                <>
                  <span className="meta">
                    {p.fixing && `${t('farm.work.fixing')} · `}
                    {team.map((x) => x.name).join(', ')} · {time(task.to - clock)}
                  </span>
                  <Bar {...task} now={clock} kind="project" />
                </>
              )}
              {p.status === 'done' &&
                (p.bugs > 0 ? (
                  <button
                    type="button"
                    className="btn block bug"
                    onClick={() => act({ type: 'FIX_BUG', projectId: p.id })}
                  >
                    {t('farm.work.fix', { n: p.bugs, time: time(fixMs(state, p, team, now)) })}
                  </button>
                ) : (
                  <>
                    <GoodsLine goods={givesOf(p)} />
                    <PayLine {...payoutOf(state, late(p) ? { ...p, price: p.price * BIG.late } : p)} />
                    <button
                      type="button"
                      className="btn block"
                      onClick={() => act({ type: 'RELEASE', projectId: p.id })}
                    >
                      {t('farm.work.release')}
                    </button>
                  </>
                ))}
              {plan && !p.load && !plan.missing.length && (
                <span className="meta">
                  {t('farm.pick.clean', { pct: Math.round((1 - bugChance(state, p, plan.crew)) * 100) })}
                </span>
              )}
              {plan && (
                <div className="row tight">
                <button
                  type="button"
                  className="btn grow"
                  disabled={plan.missing.length > 0}
                  onClick={() => (p.load ? onCrew(p.id) : act({ type: 'START', projectId: p.id }))}
                >
                  {plan.missing.length && !p.big && saved && crewFor(state, p, now, []).missing.length === 0
                    ? t('farm.big.saved')
                    : plan.missing.length
                    ? t('farm.work.missing', { crew: needLines(t, plan.missing).join(', ') })
                    : p.load
                    ? t('farm.crew.pick')
                    : t('farm.work.start', {
                        names: plan.crew.map((x) => x.name).join(', '),
                        time: time(projectMs(state, p, plan.crew, now)),
                      })}
                </button>
                  {!p.load && !plan.missing.length && makersFor(state, p, now).length > plan.crew.length && (
                    <Swap label={t('farm.pick.maker')} onClick={() => onPick(p.id)} />
                  )}
                </div>
              )}
              {plan && plan.missing.length > 0 && partnerTakes(state, p, now) && (
                <button type="button" className="btn-ghost block" onClick={() => (onGive ? onGive(p.id) : act({ type: 'PARTNER', projectId: p.id }))}>
                  {onGive ? t('farm.coop.giveOpen', { sum: fmt(partnerPays(p)) }) : t(ownField(state, p) ? 'farm.partner.fame' : 'farm.partner.give', { sum: fmt(partnerPays(p)) })}
                  <span className="meta">{t('farm.partner.left', { n: partnerLeft(state, now) })}</span>
                </button>
              )}
            </div>
          );
        })}
      </fieldset>
    </div>
  );
}

export function OrdersPanel({ state, now, act }: PanelProps) {
  const { t, fmt, time } = useFarmText();
  return (
    <>
      <p className="hint">{t('farm.orders.hint')}</p>
      <p className="stock">
        {t('farm.orders.have')}
        <GoodsLine goods={{ design: 1, code: 1 }} stock={state.goods} />
      </p>
      <div className="cards">
        {state.orders.map(({ order: o, readyAt }, slot) =>
          o ? (
            <div key={o.id} className="card">
              <div className="card-head">
                <div>
                  <strong>{t(`farm.clients.${o.client}`)}</strong>
                  <GoodsLine goods={o.need} have={state.goods} />
                </div>
                <span className="money">
                  {fmt(o.money)}
                  <br />
                  <small>+{o.xp} XP</small>
                </span>
              </div>
              <div className="row tight">
                <button
                  type="button"
                  className="btn grow"
                  disabled={state.goods.design < o.need.design || state.goods.code < o.need.code}
                  onClick={() => act({ type: 'DELIVER', slot })}
                >
                  {t('farm.orders.deliver')}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  aria-label={t('farm.orders.skip')}
                  title={t('farm.orders.skip')}
                  onClick={() => act({ type: 'SKIP_ORDER', slot })}
                >
                  ✕
                </button>
              </div>
              {(state.goods.design < o.need.design || state.goods.code < o.need.code) && (
                <span className="meta">{t('farm.orders.short')}</span>
              )}
            </div>
          ) : (
            <div key={slot} className="card">
              <span className="meta">{t('farm.orders.wait', { time: time(readyAt - now) })}</span>
            </div>
          ),
        )}
      </div>
    </>
  );
}

/** What somebody is doing and for how much longer. */
function useStatus({ state, now }: Pick<PanelProps, 'state' | 'now'>) {
  const { t, time } = useFarmText();
  return (p: Staff) => {
    const { task } = p;
    if (!task) return { left: '', text: t(heldBy(state, p.id) ? 'farm.team.holding' : p.joinedAt ? 'farm.team.product' : 'farm.team.free') };
    const left = time(task.to - (task.kind === 'away' ? now : workClock(state, now)));
    const what = task.kind !== 'away' ? `team.${task.kind}` : task.leave ? `leave.${task.leave}` : task.rest ? 'team.dayOff' : 'team.away';
    return { left, text: `${t(`farm.${what}`)} · ${left}` };
  };
}

const ROLES = Object.keys(ROLE_LEVEL);
const VIEW_KEY = 'grade.farm.teamView';
const VIEWS = ['tiles', 'list'] as const;
/** Cards are fine for a small team; a big one starts as tiles until the player chooses. */
const LIST_UP_TO = 5;

function savedView(): (typeof VIEWS)[number] | null {
  try {
    return VIEWS.find((v) => v === localStorage.getItem(VIEW_KEY)) ?? null;
  } catch {
    return null;
  }
}

function StaffList(props: PanelProps) {
  const { t } = useFarmText();
  const { staff } = props.state;
  const [view, setView] = useState(() => savedView() ?? (staff.length > LIST_UP_TO ? 'tiles' : 'list'));
  return (
    <>
      <div className="team-view" role="group" aria-label={t('farm.team.view')}>
        {VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => {
              setView(v);
              try {
                localStorage.setItem(VIEW_KEY, v);
              } catch {
                // Private mode: the choice lasts until the tab is closed.
              }
            }}
          >
            {t(`farm.team.${v}`)}
          </button>
        ))}
      </div>
      {view === 'tiles' ? (
        <StaffTiles {...props} />
      ) : (
        <div className="cards">
          {byRole(staff).map((p) => (
            <StaffCard key={p.id} p={p} {...props} />
          ))}
        </div>
      )}
    </>
  );
}

const byRole = (staff: Staff[]) => [...staff].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));

/** The whole team at a glance, by role. A tap opens the card right under the person. */
function StaffTiles({ state, now, act }: PanelProps) {
  const { t } = useFarmText();
  const statusOf = useStatus({ state, now });
  const [open, setOpen] = useState<string | null>(null);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    card.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);
  return (
    <div className="tiles">
      {byRole(state.staff).map((p) => {
        const bars = [
          ['energy', energyOf(state, p, now), ENERGY.tiredBelow],
          ['mood', moodOf(state, p, now), MOOD.burnt],
        ] as const;
        const wants = p.leave && !p.leave.ok ? t('farm.leave.title', { name: p.name }) : t('farm.team.asks');
        const learns = p.task?.kind !== 'training' && trainingFor(p)?.ready;
        return (
          <Fragment key={p.id}>
            <button
              type="button"
              className={`tile${open === p.id ? ' is-open' : ''}`}
              aria-expanded={open === p.id}
              onClick={() => setOpen(open === p.id ? null : p.id)}
            >
              <Face role={p.role} name={p.name} wear={wearOf(state.look)} />
              {(p.wish && p.task?.kind !== 'training') || (p.leave && !p.leave.ok) ? (
                <span className="tile-up asks" role="img" aria-label={wants} title={wants}>
                  !
                </span>
              ) : learns && (
                <span className="tile-up" role="img" aria-label={t('farm.team.canLearn')} title={t('farm.team.canLearn')}>
                  ↑
                </span>
              )}
              <TierTag tier={p.tier} />
              <strong>{p.name}</strong>
              <span>{roleLabel(t, p.role)}</span>
              <span className={`tile-status${isFree(state, p) ? ' is-free' : ''}`}>{statusOf(p).text}</span>
              {bars.map(([kind, value, low]) => (
                <span
                  key={kind}
                  className={`work-progress energy-bar${value < low ? ' low' : ''}`}
                  role="img"
                  aria-label={`${t(`farm.team.${kind}`)} ${Math.round(value)}`}
                >
                  <i style={{ width: `${value}%` }} />
                </span>
              ))}
            </button>
            {open === p.id && (
              <div ref={card} className="tile-card">
                <StaffCard p={p} state={state} now={now} act={act} />
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

function StaffCard({ p, state, now, act }: PanelProps & { p: Staff }) {
  const { t, fmt, time } = useFarmText();
  const energy = Math.round(energyOf(state, p, now));
  const mood = Math.round(moodOf(state, p, now));
  const step = trainingFor(p);
  const free = isIdle(state, p);
  const task = p.task;
  const status = useStatus({ state, now })(p);
  const learning = task?.kind === 'training';
  const [asking, setAsking] = useState(false);
  const canGo = canLetGo(state, p) && !state.moving;
  // Says why nobody can be let go in the middle of the work.
  const stays = isLast(state, p)
    ? t(p.role === 'sales' ? 'farm.team.lastSales' : 'farm.team.lastMaker')
    : task
      ? t('farm.team.goBusy', { time: status.left })
      : heldBy(state, p.id)
        ? t('farm.team.goHeld')
        : p.joinedAt
          ? t('farm.team.goProduct')
          : null;
  const helper = !!SUPPORT[p.role];
  const spare = helper && state.staff.find((x) => x.role === p.role && SUPPORT[x.role]![x.tier] === supportOf(state, p.role)) !== p && !p.joinedAt;
  // Says why the training button cannot be pressed.
  const wait = !step?.ready
    ? null
    : learning
      ? t('farm.team.learning', { tier: t(`tiers.${step.to}`), time: status.left })
      : task
        ? t('farm.team.busy', { time: status.left })
        : !free
          ? t('farm.team.held')
          : state.money < step.cost
            ? t('farm.team.short', { amount: fmt(step.cost - state.money) })
            : null;
  const coffeeWait = p.coffeeAt - now;
  return (
    <div className="card">
      <div className="card-head">
        <Face role={p.role} name={p.name} wear={wearOf(state.look)} />
        <div>
          <strong>
            {p.name} · {roleLabel(t, p.role)}
          </strong>
          <span className="meta">
            <TierTag tier={p.tier} />{' '}
            {helper ? t(`farm.support.${p.role}`) : t(`farm.field.names.${p.domain}`)}
            <br />
            <Skill role={p.role} tier={p.tier} />
            <br />
            <PayShare p={p} />
            <br />
            {status.text}
          </span>
        </div>
      </div>
      <div className="energy">
        <span className="meta">{t('farm.team.energy')}</span>
        <div
          className={`work-progress energy-bar${energy < ENERGY.tiredBelow ? ' low' : ''}`}
          aria-hidden
        >
          <i style={{ width: `${energy}%` }} />
        </div>
        <b>{energy}</b>
      </div>
      <div className="energy">
        <span className="meta">{t('farm.team.mood')}</span>
        <div className={`work-progress energy-bar${mood < MOOD.burnt ? ' low' : ''}`} aria-hidden>
          <i style={{ width: `${mood}%` }} />
        </div>
        <b>{mood}</b>
      </div>
      {p.wish && !learning && (
        <div className="wait wish">
          <b>{t('farm.team.asks')}</b>
          <p>
            {t(`farm.team.${p.wish.warned ? 'wishLast' : p.wish.promised ? 'wishHeard' : 'wish'}`, {
              tier: t(`tiers.${step!.to}`),
              time: time(Math.max(0, p.wish.readyAt - now)),
            })}
          </p>
          {!p.wish.promised && !p.wish.warned && (
            <button type="button" className="btn-ghost block" onClick={() => act({ type: 'PROMISE', id: p.id })}>
              {t('farm.team.promise', { time: time(WISH.promise) })}
            </button>
          )}
        </div>
      )}
      <LeaveAsk p={p} state={state} now={now} act={act} />
      {p.leave?.gone && <span className="need">{t('farm.leave.gone')}</span>}
      {isIll(p) && <span className="need">{t('farm.leave.ill')}</span>}
      {mood < MOOD.burnt && <span className="meta burnt">{t('farm.team.burnt')}</span>}
      {step && !step.ready && !helper && (
        <span className="meta">
          {t('farm.team.practice', { have: p.tasks, need: step.tasks, tier: t(`tiers.${step.to}`) })}
        </span>
      )}
      {step && (
        <span className="meta">
          {t('farm.team.grow', { tier: t(`tiers.${step.to}`) })} <Skill role={p.role} tier={step.to} /> ·{' '}
          <PayShare p={{ ...p, tier: step.to }} />
        </span>
      )}
      {spare && <span className="wait">{t('farm.team.second')}</span>}
      {wait && <span className="wait">{wait}</span>}
      <div className="row tight">
        <button
          type="button"
          className="btn-ghost grow"
          disabled={!!task || coffeeWait > 0 || energy >= 100 || state.money < COFFEE.cost}
          onClick={() => act({ type: 'COFFEE', id: p.id })}
        >
          {coffeeWait > 0
            ? t('farm.team.coffeeWait', { time: time(coffeeWait) })
            : t('farm.team.coffee', { amount: fmt(COFFEE.cost) })}
        </button>
        {canRest(state, p, now) && (
          <button type="button" className="btn-ghost grow" onClick={() => act({ type: 'REST', id: p.id })}>
            {t('farm.team.rest', { time: time(MOOD.rest) })}
          </button>
        )}
        {step?.ready && !learning && (
          <button
            type="button"
            className="btn grow"
            disabled={!free || state.money < step.cost}
            onClick={() => act({ type: 'TRAIN', id: p.id })}
          >
            {t('farm.team.train', {
              tier: t(`tiers.${step.to}`),
              amount: fmt(step.cost),
              time: time(step.ms),
            })}
          </button>
        )}
      </div>
      {asking && canGo ? (
        <div className="let-go" role="group" aria-label={t('farm.team.letGo')}>
          <span className="wait">
            {t('farm.team.letGoConfirm', { name: p.name })}{' '}
            {t('farm.team.moodAll', { all: -MORALE.fired, near: -MORALE.firedNear, role: roleLabel(t, p.role) })}
          </span>
          <button
            type="button"
            className="btn-ghost danger"
            onClick={() => {
              setAsking(false);
              act({ type: 'LET_GO', id: p.id });
            }}
          >
            {t('farm.team.letGo')}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setAsking(false)}>
            {t('farm.team.keep')}
          </button>
        </div>
      ) : (
        <>
          <button type="button" className="link-danger" disabled={!canGo} onClick={() => setAsking(true)}>
            {t('farm.team.letGo')}
          </button>
          {stays && <span className="meta">{stays}</span>}
        </>
      )}
    </div>
  );
}

export function FarmTeamPanel({ state, now, act }: PanelProps) {
  const { t, fmt, time } = useFarmText();
  const seat = freeDesk(state);
  const [view, setView] = useState<'staff' | 'hire'>(seat ? 'hire' : 'staff');
  const refresh = candidateRefreshCost(state);
  return (
    <>
      <div className="row tight segments">
        {(['staff', 'hire'] as const).map((v) => (
          <button
            key={v}
            type="button"
            className={`chip grow${view === v ? ' is-active' : ''}`}
            aria-pressed={view === v}
            onClick={() => setView(v)}
          >
            {t(`farm.team.${v}`)} {v === 'staff' ? `${state.staff.length}/${deskCount(state)}` : ''}
          </button>
        ))}
      </div>
      {view === 'staff' ? (
        <>
          <AwayPlan state={state} now={now} />
          <StaffList state={state} now={now} act={act} />
        </>
      ) : (
        <>
          <p className="hint">
            {seat
              ? t('farm.team.newIn', { time: time(state.candidatesAt - now) })
              : t(deskOffer(state).full && !roomOffer(state) ? 'farm.team.noRoom' : 'farm.team.noDesk')}
          </p>
          <div className="cards">
            {state.candidates.map((c) => {
              const cost = hireCost(state, c);
              return (
                <div key={c.id} className="card">
                  <div className="card-head">
                    <Face role={c.role} name={c.name} />
                    <div>
                      <strong>
                        {c.name} · {roleLabel(t, c.role)}
                      </strong>
                      <span className="meta">
                        <TierTag tier={c.tier} />{' '}
                        {SUPPORT[c.role] ? t(`farm.support.${c.role}`) : t(`farm.field.names.${c.domain}`)}
                        <br />
                        <Skill role={c.role} tier={c.tier} />
                        <br />
                        <PayShare p={c} />
                      </span>
                    </div>
                  </div>
                  {SUPPORT[c.role] && SUPPORT[c.role]![c.tier] <= supportOf(state, c.role) && <span className="wait">{t('farm.team.second')}</span>}
                  <button
                    type="button"
                    className="btn block"
                    disabled={!seat || state.money < cost}
                    onClick={() => act({ type: 'HIRE', id: c.id })}
                  >
                    {t('farm.team.hireFor', { amount: fmt(cost) })}
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              className="btn-ghost block"
              disabled={state.money < refresh}
              onClick={() => act({ type: 'REFRESH_CANDIDATES' })}
            >
              {t('farm.team.refresh', { amount: fmt(refresh) })}
            </button>
          </div>
        </>
      )}
    </>
  );
}

/** The kitchen: bought once, supplied every day. The building decides what can be bought. */
function KitchenCard({ state, now, act }: PanelProps) {
  const { t, fmt, time } = useFarmText();
  const level = levelOf(state);
  const home = homeOf(state);
  const has = kitchenOf(state);
  const placed = state.decor.find((d) => isKitchen(d.kind));
  const owned = Object.keys(has).length > 0;
  const lock = perkLock(state, 'food');
  const mood = state.staff.reduce((n, p) => n + moodOf(state, p, now), 0) / Math.max(1, state.staff.length);
  const pct = (n: number) => Math.round(n * 100);
  return (
    <>
      <h3>{t('farm.kitchen.title')}</h3>
      <p className="hint">{t('farm.kitchen.hint')}</p>
      <div className="card kitchen">
        <div>
          <b>{t('farm.kitchen.team', { n: Math.round(mood) })}</b>
          <br />
          <span className="meta">
            {t('farm.kitchen.rate', { n: Math.round(moodRate(state)), work: MOOD.hour * 10 })}
          </span>
        </div>
        {owned && (!placed || DECOR[placed.kind].w < DECOR[KITCHEN_KINDS[home]!].w) && (
          <p className="debt" role="status">
            {t(placed ? 'farm.kitchen.small' : 'farm.kitchen.noRoom')}
          </p>
        )}
        <ul>
          {KITCHEN_ITEMS.map((k) => {
            const spec = KITCHEN[k];
            const on = has[k];
            const closed = home < spec.home || level < BILL_LEVEL.food;
            const gives = [
              t('farm.kitchen.mood', { n: spec.mood }),
              ...(spec.rest ? [t('farm.kitchen.rest', { n: pct(spec.rest) })] : []),
              ...(spec.price ? [t('farm.kitchen.price', { n: pct(spec.price) })] : []),
            ];
            return (
              <li key={k} className={closed && on == null ? 'closed' : undefined}>
                <img className="px" src={pxUrl(`decor/k_${k}`)} alt="" />
                <div>
                  <b>{t(`farm.kitchen.${k}`)}</b>
                  <span className="meta">
                    {gives.join(' · ')}
                    {(on != null || !closed) && (
                      <>
                        <br />
                        {t('farm.kitchen.day', { amount: fmt(supplyCost(state, k)) })}
                      </>
                    )}
                  </span>
                  {on != null ? (
                    <button
                      type="button"
                      className={`chip${on ? ' is-active' : ''}`}
                      aria-pressed={on}
                      disabled={on && lock > now}
                      onClick={() => act({ type: 'SET_KITCHEN', item: k, on: !on })}
                    >
                      {t(on ? 'farm.kitchen.on' : 'farm.kitchen.off')}
                    </button>
                  ) : closed ? (
                    <span className="meta">
                      {home < spec.home
                        ? t('farm.kitchen.needs', { name: t(`farm.home.names.n${spec.home}`) })
                        : t('farm.kitchen.level', { level: BILL_LEVEL.food })}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn"
                      disabled={state.money < spec.buy}
                      onClick={() => act({ type: 'BUY_KITCHEN', item: k })}
                    >
                      {t('farm.kitchen.buy', { amount: fmt(spec.buy) })}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {lock > now && Object.values(has).some(Boolean) && (
          <span className="meta">{t('farm.costs.locked', { time: time(lock - now) })}</span>
        )}
      </div>
    </>
  );
}

/** Running costs: what a day costs, the next bill and what the player chooses to pay for. */
function CostsCard({ state, now, act }: PanelProps) {
  const { t, fmt, time } = useFarmText();
  const level = levelOf(state);
  const billing = state.billing;
  if (!billing || level < BILL_LEVEL.rent) return null;
  const tier = officeTier(level) - 1;
  const daily = dailyCosts(state);
  const total = (sums: typeof daily) => BILLS.reduce((n, k) => n + sums[k], 0);
  const debt = debtOf(state);
  const tax = taxOf(state);
  const accountant = state.staff.some((p) => p.role === 'accountant');
  const taxLocked = tax.trick && perkLock(state, 'tax') > now;
  const pct = (n: number) => Math.round(n * 1000) / 10;
  const makers = state.staff.filter((p) => isMaker(p.role)).length;
  const risk = softwareRisk(state);
  return (
    <>
      <h3>{t('farm.costs.title')}</h3>
      <div className="card costs">
        {debt > 0 && (
          <p className="debt" role="status">
            {t('farm.costs.debt', { amount: fmt(debt) })}
          </p>
        )}
        <dl>
          {BILLS.filter((k) => level >= BILL_LEVEL[k]).map((k) => (
            <div key={k}>
              <dt>{t(`farm.pnl.${k}`)}</dt>
              <dd>{k === 'tax' ? t('farm.costs.taxRate', { pct: pct(tax.rate) }) : fmt(Math.round(daily[k]))}</dd>
            </div>
          ))}
          <div className="total">
            <dt>{t('farm.costs.day')}</dt>
            <dd>{fmt(Math.round(total(daily)))}</dd>
          </div>
        </dl>
        <p className="meta">
          {t('farm.costs.next', { time: time(billing.billAt - now), amount: fmt(Math.round(total(nextBill(state, now)))) })}
        </p>
        {level >= BILL_LEVEL.tools && (
          <div className="perk" role="group" aria-label={t('farm.pnl.tools')}>
            <b>{t('farm.pnl.tools')}</b>
            <div className="row tight">
              {TOOLS.map((o, i) => (
                <button
                  key={i}
                  type="button"
                  className={`chip grow${billing.tools === i ? ' is-active' : ''}`}
                  aria-pressed={billing.tools === i}
                  disabled={i < billing.tools && perkLock(state, 'tools') > now}
                  onClick={() => act({ type: 'SET_PERK', perk: 'tools', value: i })}
                >
                  {t(`farm.costs.tools${i}`)}
                  <small>{fmt(o.cost[tier]! * makers)}</small>
                </button>
              ))}
            </div>
            <span className="meta">
              {t('farm.costs.toolsHint', {
                from: Math.round(risk.from * 100),
                to: Math.round(risk.to * 100),
                price: Math.round(TOOLS[1]!.price * 100),
              })}
            </span>
            {billing.tools > 0 && perkLock(state, 'tools') > now && (
              <span className="meta">{t('farm.costs.locked', { time: time(perkLock(state, 'tools') - now) })}</span>
            )}
          </div>
        )}
        {tax.full > 0 && (
          <div className="perk" role="group" aria-label={t('farm.pnl.tax')}>
            <b>{t('farm.pnl.tax')}</b>
            {accountant ? (
              <>
                <div className="row tight">
                  {[tax.full, tax.full * (1 - TAX.trick)].map((rate, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`chip grow${Number(tax.trick) === i ? ' is-active' : ''}`}
                      aria-pressed={Number(tax.trick) === i}
                      disabled={i === 0 && taxLocked}
                      onClick={() => act({ type: 'SET_PERK', perk: 'tax', value: i })}
                    >
                      {t(`farm.costs.tax${i}`)}
                      <small>{pct(rate)}%</small>
                    </button>
                  ))}
                </div>
                <span className="meta">{t('farm.costs.taxHint')}</span>
                {taxLocked && (
                  <span className="meta">{t('farm.costs.locked', { time: time(perkLock(state, 'tax') - now) })}</span>
                )}
              </>
            ) : (
              <span className="meta">
                {t('farm.costs.taxAlone', { pct: pct(TAX.alone.rate), less: pct(TAX.junior.rate), best: pct(TAX.senior.rate) })}
              </span>
            )}
          </div>
        )}
        <p className="meta">{t('farm.costs.pause')}</p>
      </div>
    </>
  );
}

/** 0.0125 → 1.3 */
const pct1 = (n: number) => Math.round(n * 1000) / 10;

/** What a new place really costs and when it comes back: the price of the desk alone says little. */
export function DeskPayback({ state }: { state: FarmState }) {
  const { t, fmt } = useFarmText();
  const back = deskPayback(state);
  if (!back) return null;
  return (
    <span className="meta">
      {t(back.to > 30 ? 'farm.home.paybackLong' : 'farm.home.payback', {
        sum: fmt(back.cost),
        n: back.from === back.to ? back.to : `${back.from}–${back.to}`,
      })}
    </span>
  );
}

export function OfficePanel({
  state,
  now,
  act,
  onPickDecor,
  onHome,
  onLook,
  onAwards,
  onCity,
}: PanelProps & {
  onPickDecor: (kind: DecorKind) => void;
  onHome: () => void;
  onLook: () => void;
  onAwards: () => void;
  onCity: () => void;
}) {
  const { t, fmt, time } = useFarmText();
  const home = homeOf(state);
  const next = homeOffer(state);
  const { works, moving } = state;
  const desk = deskOffer(state);
  const room = roomOffer(state);
  return (
    <>
      <h3>{t(`farm.home.names.n${home}`)}</h3>
      <div className="card home-card">
        <HomePicture name={works && !works.ready ? 'works' : `home${works?.home ?? home}`} sign={state.look?.sign} />
        {works && !works.ready && (
          <>
            <span className="meta">
              {t('farm.home.building', { name: t(`farm.home.names.n${works.home}`), time: time(works.readyAt - now) })}
            </span>
            <Bar from={works.from} to={works.readyAt} now={now} kind="project" />
          </>
        )}
        {works?.ready && !moving && (
          <button type="button" className="btn block" onClick={onHome}>
            {t('farm.home.toMove', { name: t(`farm.home.names.n${works.home}`) })}
          </button>
        )}
        {!works && next && (
          <button type="button" className={`${next.needLevel ? 'btn-ghost' : 'btn'} block`} onClick={onHome}>
            {t(`farm.home.names.n${next.home}`)} ·{' '}
            {next.needLevel ? t('farm.needLevel', { level: next.needLevel }) : fmt(next.cost)}
          </button>
        )}
        {!works && (
          <span className="meta">
            {t('farm.home.holds', { rooms: HOMES[home]!.rooms, desks: HOMES[home]!.rooms * HOMES[home]!.desks })}
          </span>
        )}
        <button type="button" className="btn-ghost block" onClick={onLook}>
          {t('farm.look.open')}
        </button>
        <button type="button" className="btn-ghost block" onClick={onAwards}>
          {t('farm.diplomas.title')}
        </button>
        <button type="button" className="btn-ghost block" onClick={onCity}>
          {t('farm.city.open')}
        </button>
      </div>
      <fieldset className="hold" disabled={!!moving}>
        <h3>{t('build.space')}</h3>
        <div className="cards">
          <div className="card">
            {!desk.full && (
              <button
                type="button"
                className="btn block"
                disabled={!!desk.needLevel || state.money < desk.cost}
                onClick={() => act({ type: 'BUY_DESK' })}
              >
                {desk.needLevel
                  ? `${t('build.desk')} · ${t('farm.needLevel', { level: desk.needLevel })}`
                  : `${t('build.desk')} · ${fmt(desk.cost)}`}
              </button>
            )}
            {!desk.full && !desk.needLevel && <DeskPayback state={state} />}
            {room && (
              <button
                type="button"
                className="btn-ghost block"
                disabled={!!room.needLevel || state.money < room.cost}
                onClick={() => act({ type: 'BUY_ROOM' })}
              >
                {room.needLevel
                  ? `${t('build.newRoom')} · ${t('farm.needLevel', { level: room.needLevel })}`
                  : `${t('build.newRoom')} · ${fmt(room.cost)}`}
              </button>
            )}
            <span className="meta">
              {t('farm.team.staff')}: {state.staff.length}/{deskCount(state)}
            </span>
          </div>
        </div>
      </fieldset>
      <fieldset className="hold" disabled={!!moving}>
        <KitchenCard state={state} now={now} act={act} />
      </fieldset>
      <CostsCard state={state} now={now} act={act} />
      <fieldset className="hold" disabled={!!moving}>
        <h3>{t('build.decor')}</h3>
        <p className="hint">
          {COMFORTS.map((k) => (
            <span key={k} className="effect">
              <b>
                {t(`farm.furniture.${k}`)} +{pct1(comfortBonus(state, k))}%
              </b>{' '}
              {t(`farm.furniture.${k}Hint`, { max: pct1(COMFORT[k].max) })}
            </span>
          ))}
        </p>
        <div className="shop">
          {SHOP_DECOR.map((kind) => (
            <button
              key={kind}
              type="button"
              className="shop-item"
              disabled={state.money < DECOR[kind].cost}
              onClick={() => onPickDecor(kind)}
            >
              <span className="shop-art">
                <img className="px" src={pxUrl(decorKey(kind))} alt="" />
              </span>
              <b>{t(`decor.${kind}`)}</b>
              <span className="money">{fmt(DECOR[kind].cost)}</span>
              <span className="meta">
                {t(`farm.furniture.${DECOR[kind].for}`)} +
                {pct1(DECOR[kind].comfort * COMFORT[DECOR[kind].for!].point)}%
              </span>
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}

