'use client';

import { useState } from 'react';
import { useFarmText } from '@/components/farm/farmPanels';
import { wearOf } from '@/components/farm/farmUi';
import { Face, TierTag } from '@/components/play/Face';
import { roleLabel } from '@/components/play/format';
import {
  FARM_DOMAINS,
  FIT_KINDS,
  FOCUSES,
  PRODUCT,
  PRODUCT_NEEDS,
  PRODUCT_ROLES,
  PRODUCT_TEAM,
  type FarmField,
  type FarmRole,
  type Fit,
  type Focus,
} from '@/game/farm/catalog';
import {
  canStartProduct,
  crewBlock,
  fieldsOf,
  forecastOf,
  isDown,
  isFull,
  isIdle,
  isLive,
  joinBlock,
  paceOfTeam,
  pulseOf,
  ratingOf,
  starters,
  teamOf,
  teamZone,
  updateBonus,
  workClock,
  type FarmAction,
  type FarmState,
  type Product,
  type Staff,
} from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { moneyLocale } from '@/i18n/uiCatalog';
import { pxUrl } from '@/render/pixelArt';

type Props = { state: FarmState; now: number; act: (action: FarmAction) => void };

const HOUR = 60 * 60 * 1000;
/** With less money left than for so many days of bills the start is called risky. */
const TIGHT = 7;

const ICON: Record<FarmField, string> = {
  ecommerce: 'ui/project_shop',
  fintech: 'ui/bubble_money',
  healthtech: 'ui/heart_green',
  gaming: 'decor/arcade',
};

function useProductText() {
  const text = useFarmText();
  const { locale } = useLocale();
  return {
    ...text,
    say: (key: string, params?: Record<string, string | number>) => text.t(`farm.product.${key}`, params),
    num: (n: number) => Math.round(n).toLocaleString(moneyLocale(locale)),
  };
}

function Rating({ value }: { value: number }) {
  return (
    <span className="product-rating">
      <b className="own">★</b> {value.toFixed(1)}
    </span>
  );
}

/** Users, money waiting and whatever needs the player, above the projects. */
export function ProductCard({ state, now, act, onOpen }: Props & { onOpen: () => void }) {
  const { fmt, say, num } = useProductText();
  const p = state.product;
  if (!p && !canStartProduct(state)) return null;
  const live = !!p && isLive(p);
  const down = live && isDown(p, now);
  const bank = Math.floor(p?.bank ?? 0);
  return (
    <div className="card big-card product-card">
      <div className="card-head">
        <img className="px project-icon" src={pxUrl(p ? ICON[p.domain] : 'ui/project_app')} alt="" />
        <div>
          <strong>{p?.name ?? say('title')}</strong>
          <span className="meta">
            {!p ? (
              say('teaser')
            ) : live ? (
              <>
                <Rating value={ratingOf(p)} /> · {say('users', { n: num(p.users) })}
              </>
            ) : (
              say(p.built ? 'ready' : 'making', { pct: Math.floor(p.done * 100) })
            )}
          </span>
          {down && <span className="need">{say('down')}</span>}
          {live && !down && isFull(p, now) && <span className="need">{say('full')}</span>}
        </div>
      </div>
      <div className="row tight">
        {live && bank > 0 && (
          <button type="button" className="btn btn-reward grow" onClick={() => act({ type: 'COLLECT_PRODUCT' })}>
            +{fmt(bank)}
          </button>
        )}
        <button type="button" className={`${live && bank > 0 ? 'btn-ghost' : 'btn'} grow`} disabled={!!state.moving && !p} onClick={onOpen}>
          {say(p ? 'open' : 'create')}
        </button>
      </div>
    </div>
  );
}

/** What an outcome gives, in one line of the forecast. */
function Outcomes({ plan }: { plan: ReturnType<typeof forecastOf> }) {
  const { fmt, say } = useProductText();
  return (
    <table className="product-plan">
      <thead>
        <tr>
          <th scope="col" colSpan={2}>
            {say('cols.chance')}
          </th>
          <th scope="col">{say('cols.daily')}</th>
          <th scope="col">{say('cols.back')}</th>
        </tr>
      </thead>
      <tbody>
        {FIT_KINDS.map((k) => (
          <tr key={k}>
            <th scope="row">{say(`fits.${k}`)}</th>
            <td>
              <b>{Math.round(plan.odds[k] * 100)}%</b>
            </td>
            <td>{fmt(plan.outcomes[k].daily)}</td>
            <td className={plan.outcomes[k].back ? undefined : 'loss'}>
              {plan.outcomes[k].back ? say('days', { n: plan.outcomes[k].back }) : say('never')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Create({ state, now, act }: Props) {
  const { fmt, time, say } = useProductText();
  const [name, setName] = useState('');
  const [field, setField] = useState<FarmField>(state.idea?.field ?? state.field ?? 'ecommerce');
  const [picked, setPicked] = useState<string[] | null>(null);
  const [bet, setBet] = useState<Fit | null>(null);
  const own = fieldsOf(state);
  const people = state.staff.filter((p) => PRODUCT_TEAM.includes(p.role));
  // Somebody may have left while the window was open.
  const ids = (picked ?? starters(state, field)).filter((id) => people.some((p) => p.id === id));
  const plan = forecastOf(state, field, ids, now);
  const block = crewBlock(state, ids);
  const short = PRODUCT.price - state.money;
  const { idea } = state;
  const testing = idea && idea.readyAt > now;
  const toggle = (id: string) => setPicked(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const why = block ? say(`why.${block}`, { n: PRODUCT.team }) : short > 0 ? say('why.money', { amount: fmt(short) }) : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && bet) act({ type: 'START_PRODUCT', name: name.trim(), field, crew: ids, bet });
      }}
    >
      <p>{say('intro', { amount: fmt(PRODUCT.price) })}</p>
      <h3>{say('idea')}</h3>
      {FARM_DOMAINS.map((f) => (
        <label key={f} className={`field-card${field === f ? ' is-active' : ''}`}>
          <input type="radio" name="product-field" checked={field === f} onChange={() => setField(f)} />
          <img className="px" src={pxUrl(ICON[f])} alt="" />
          <span>
            <b>{say(`kinds.${f}`)}</b>
            <span className="meta">{say(`about.${f}`)}</span>
            {own.includes(f) && <span className="fit">{say('own')}</span>}
            {idea?.field === f && !testing && <span className={idea.good ? 'fit' : 'need'}>{say(idea.good ? 'good' : 'bad')}</span>}
          </span>
        </label>
      ))}
      {testing ? (
        <p className="wait">{say('testing', { name: say(`kinds.${idea.field}`), time: time(idea.readyAt - now) })}</p>
      ) : (
        idea?.field !== field && (
          <>
            <button
              type="button"
              className="btn-ghost block product-test"
              disabled={state.money < PRODUCT.idea.price || !!state.moving}
              onClick={() => act({ type: 'TEST_IDEA', field })}
            >
              {say('test', { amount: fmt(PRODUCT.idea.price), time: time(PRODUCT.idea.ms) })}
            </button>
            <p className="meta">{say('testHint')}</p>
          </>
        )
      )}

      <h3>
        {say('team')} · {ids.length}
      </h3>
      <p className="meta">{say('teamHint')}</p>
      <div className="crew-list product-crew">
        {people.map((p) => (
          <label key={p.id} className={`field-card${ids.includes(p.id) ? ' is-active' : ''}`}>
            <input type="checkbox" checked={ids.includes(p.id)} disabled={!ids.includes(p.id) && ids.length >= PRODUCT.team} onChange={() => toggle(p.id)} />
            <Face role={p.role} name={p.name} wear={wearOf(state.look)} />
            <PersonLine p={p} state={state} now={now} />
          </label>
        ))}
      </div>

      <h3>{say('plan')}</h3>
      <dl className="product-stats">
        <div>
          <dt>{say('plans.left')}</dt>
          <dd className={plan.left < 0 ? 'loss' : 'money'}>{fmt(plan.left)}</dd>
        </div>
        {plan.runway != null && (
          <div>
            <dt>{say('plans.runway')}</dt>
            <dd className={plan.runway < TIGHT ? 'loss' : undefined}>{say('days', { n: Math.floor(plan.runway) })}</dd>
          </div>
        )}
        <div>
          <dt>{say('plans.missed')}</dt>
          <dd>{fmt(0 - plan.missed)}</dd>
        </div>
        <div>
          <dt>{say('plans.wages')}</dt>
          <dd>{fmt(0 - plan.wages)}</dd>
        </div>
        {Number.isFinite(plan.build) && (
          <div>
            <dt>{say('plans.build')}</dt>
            <dd>{say('days', { n: plan.build })}</dd>
          </div>
        )}
      </dl>
      {plan.left >= 0 && plan.runway != null && plan.runway < TIGHT && <p className="need">{say('tight', { n: TIGHT })}</p>}
      {!block && <Outcomes plan={plan} />}
      <p className="meta">{say('planHint')}</p>

      <h3>{say('bet')}</h3>
      <p className="meta">{say('betHint')}</p>
      <div className="row tight" role="radiogroup" aria-label={say('bet')}>
        {FIT_KINDS.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={bet === k} className={`chip grow${bet === k ? ' is-active' : ''}`} onClick={() => setBet(k)}>
            {say(`fits.${k}`)}
          </button>
        ))}
      </div>
      <label className="product-name">
        <b>{say('name')}</b>
        <input className="input" value={name} maxLength={20} required placeholder={say('nameHint')} onChange={(e) => setName(e.target.value)} />
      </label>
      {why && <p className="need">{why}</p>}
      <button type="submit" className="btn block" disabled={!name.trim() || !bet || !!why || !!state.moving}>
        {say('start', { amount: fmt(PRODUCT.price) })}
      </button>
    </form>
  );
}

function PersonLine({ p, state, now }: { p: Staff; state: FarmState; now: number }) {
  const { t, time } = useProductText();
  return (
    <span>
      <b>
        {p.name} · {roleLabel(t, p.role)}
      </b>
      <span className="meta">
        <TierTag tier={p.tier} /> {t(`farm.field.names.${p.domain}`)}
      </span>
      {!isIdle(state, p) && (
        <span className="meta">
          {p.task ? t('farm.crew.busy', { time: time(p.task.to - (p.task.kind === 'away' ? now : workClock(state, now))) }) : t('farm.team.holding')}
        </span>
      )}
    </span>
  );
}

/** Who works on the product, and who could. */
function Team({ state, now, act }: Props) {
  const { time, say } = useProductText();
  const [adding, setAdding] = useState(false);
  const team = teamOf(state);
  const zone = teamZone(state);
  const seated = zone?.seats.length ?? 0;
  const others = state.staff.filter((p) => !p.joinedAt && PRODUCT_TEAM.includes(p.role));
  const row = (p: Staff) => {
    const block = p.joinedAt ? null : joinBlock(state, p);
    const wait = p.joinedAt ? p.joinedAt + PRODUCT.stay - now : 0;
    return (
      <div key={p.id} className="field-card">
        <Face role={p.role} name={p.name} wear={wearOf(state.look)} />
        <span>
          <PersonLine p={p} state={state} now={now} />
          {wait > 0 && <span className="meta">{say('stays', { time: time(wait) })}</span>}
          {(block === 'full' || block === 'orders') && <span className="need">{say(`why.${block}`, { n: PRODUCT.team })}</span>}
          <button
            type="button"
            className="btn-ghost block"
            disabled={!!state.moving || wait > 0 || !!block}
            onClick={() => act({ type: p.joinedAt ? 'LEAVE_PRODUCT' : 'JOIN_PRODUCT', id: p.id })}
          >
            {say(p.joinedAt ? 'leave' : 'join')}
          </button>
        </span>
      </div>
    );
  };
  return (
    <>
      <h3>
        {say('team')} · {team.length}/{PRODUCT.team}
      </h3>
      {team.length > 0 && (
        <p className="meta">
          {seated < team.length
            ? say('seatsFew', { n: seated, all: team.length })
            : say('seats', { n: state.rooms.findIndex((r) => r.id === zone!.roomId) + 1 })}
        </p>
      )}
      <div className="product-team">{team.map(row)}</div>
      {others.length > 0 && team.length < PRODUCT.team && (
        <button type="button" className="btn-ghost block" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          {adding ? '−' : '+'} {say('join')}
        </button>
      )}
      {adding && <div className="product-team">{others.map(row)}</div>}
    </>
  );
}

/** What the player expected, and what came out of it. */
function Facts({ p, now }: { p: Product; now: number }) {
  const { fmt, time, say } = useProductText();
  const part = Math.min(1, p.earned / Math.max(1, p.spent));
  return (
    <>
      <h3>{say('fact')}</h3>
      <dl className="product-stats">
        <div>
          <dt>{say('facts.bet')}</dt>
          <dd>{say(`fits.${p.bet}`)}</dd>
        </div>
        <div>
          <dt>{say('facts.fit')}</dt>
          <dd>{p.told ? say(`fits.${p.fit!}`) : say('facts.wait', { time: time(Math.max(HOUR, p.launchedAt! + PRODUCT.known - now)) })}</dd>
        </div>
      </dl>
      <p className="meta">
        {say('facts.back')}: {fmt(Math.floor(p.earned))} / {fmt(p.spent)}
      </p>
      <div className="work-progress" aria-hidden>
        <i style={{ width: `${part * 100}%` }} />
      </div>
      {p.told && <p>{say(`say.${p.fit!}`)}</p>}
    </>
  );
}

/** The company's own product: what it is, how it lives and what to do with it next. */
export function ProductDialog({ state, now, act, onClose }: Props & { onClose: () => void }) {
  const { t, fmt, time, say, num } = useProductText();
  const [closing, setClosing] = useState(false);
  const p = state.product;
  const live = !!p && isLive(p);
  const missing = PRODUCT_ROLES.filter((r) => !state.staff.some((x) => x.role === r));
  const pulse = live ? pulseOf(state, p, now) : null;
  const pace = p ? paceOfTeam(state, p, now) : 0;
  const left = pace ? time(((1 - p!.done) / pace) * HOUR) : null;

  // Who the work stands still without.
  const lacks = (): FarmRole => {
    const need: FarmRole[] = !p!.built ? PRODUCT_NEEDS.slice(0, 2) : p!.focus === 'design' ? ['designer'] : ['dev'];
    return need.find((r) => !teamOf(state).some((x) => x.role === r && isIdle(state, x))) ?? need[0]!;
  };
  const progress = p && (!p.built || live || p.bugs >= 1) && (
    <>
      <div className="work-progress" aria-hidden>
        <i style={{ width: `${p.done * 100}%` }} />
      </div>
      {left ? <p className="meta">{say('leftWork', { time: left })}</p> : !state.moving && <p className="need">{say('stopped', { role: roleLabel(t, lacks()) })}</p>}
    </>
  );
  const effect = (f: Focus) => {
    if (f === 'fix') return say('gives.fix');
    const n = p![f];
    return say(`gives.${f}`, { pct: Math.round(((1 + updateBonus(f, n + 1)) / (1 + updateBonus(f, n)) - 1) * 100) });
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={p?.name ?? say('title')} onClick={onClose}>
      <div className="dialog small product" onClick={(e) => e.stopPropagation()}>
        <h2>{p?.name ?? say('title')}</h2>
        {!p && <Create state={state} now={now} act={act} />}
        {p && (
          <p className="meta">
            {say(`kinds.${p.domain}`)}
            {live && (
              <>
                {' · '}
                <Rating value={ratingOf(p)} />
              </>
            )}
          </p>
        )}
        {p && !live && (
          <>
            <p>{p.built ? (p.bugs >= 1 ? say('launchBugs', { n: Math.floor(p.bugs) }) : say('launchClean')) : say('building', { pct: Math.floor(p.done * 100) })}</p>
            {progress}
            {p.built && (
              <button type="button" className="btn block" onClick={() => act({ type: 'LAUNCH_PRODUCT' })} disabled={!!state.moving}>
                {say(p.bugs >= 1 ? 'launchAsIs' : 'launch')}
              </button>
            )}
          </>
        )}
        {p && live && pulse && (
          <>
            {isDown(p, now) && (
              <div className="wait">
                <b>{say('down')}</b>
                <p>{say('downText', { time: time(p.downTo! - now) })}</p>
                <button type="button" className="btn block" onClick={() => act({ type: 'RESTORE_PRODUCT' })}>
                  {say('restore')}
                </button>
              </div>
            )}
            <dl className="product-stats">
              <div>
                <dt>{say('stats.users')}</dt>
                <dd>{num(p.users)}</dd>
              </div>
              <div>
                <dt>{say('stats.income')}</dt>
                <dd className="money">{fmt(isDown(p, now) ? 0 : pulse.income)}</dd>
              </div>
              <div>
                <dt>{say('stats.come')}</dt>
                <dd>+{num(isDown(p, now) ? 0 : pulse.gain)}</dd>
              </div>
              <div>
                <dt>{say('stats.leave')}</dt>
                <dd>−{num(p.users * pulse.churn)}</dd>
              </div>
              <div>
                <dt>{say('stats.pays')}</dt>
                <dd>{(pulse.pays * 100).toFixed(1)}%</dd>
              </div>
              <div>
                <dt>{say('stats.bugs')}</dt>
                <dd>{Math.floor(p.bugs)}</dd>
              </div>
            </dl>
            {pulse.fresh < 1 && <p className="need">{say('stale', { pct: Math.round((1 - pulse.fresh) * 100) })}</p>}
            <button type="button" className="btn btn-reward block" disabled={p.bank < 1} onClick={() => act({ type: 'COLLECT_PRODUCT' })}>
              {say('collect', { amount: fmt(Math.floor(p.bank)) })}
            </button>
            <p className={isFull(p, now) ? 'need' : 'meta'}>
              {isFull(p, now) ? say('full') : say('fills', { time: time(p.since + PRODUCT.hold - now) })}
            </p>
            <h3>{say('focus')}</h3>
            <div className="row tight" role="radiogroup" aria-label={say('focus')}>
              {FOCUSES.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={p.focus === f}
                  className={`chip grow${p.focus === f ? ' is-active' : ''}`}
                  disabled={!!state.moving || (f === 'fix' && p.bugs < 1)}
                  onClick={() => act({ type: 'SET_FOCUS', focus: f })}
                >
                  {say(`work.${f}`)}
                </button>
              ))}
            </div>
            <p className="fit">{effect(p.focus)}</p>
            {progress}
            <Facts p={p} now={now} />
          </>
        )}
        {p && <Team state={state} now={now} act={act} />}
        {p && missing.length > 0 && (
          <ul className="plain product-tips">
            {missing.map((r) => (
              <li key={r}>
                <b>{roleLabel(t, r)}</b>: {t(`farm.support.${r}`)}
              </li>
            ))}
            <li className="meta">{say('hire')}</li>
          </ul>
        )}
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t(p ? 'common.ok' : 'farm.effect.later')}
        </button>
        {p &&
          (closing ? (
            <div className="let-go" role="group" aria-label={say('close')}>
              <span className="wait">{say('closeAsk', { name: p.name })}</span>
              <button
                type="button"
                className="btn-ghost danger"
                onClick={() => {
                  setClosing(false);
                  act({ type: 'CLOSE_PRODUCT' });
                }}
              >
                {say('close')}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setClosing(false)}>
                {t('farm.team.keep')}
              </button>
            </div>
          ) : (
            <button type="button" className="link-danger" disabled={!!state.moving} onClick={() => setClosing(true)}>
              {say('close')}
            </button>
          ))}
      </div>
    </div>
  );
}
