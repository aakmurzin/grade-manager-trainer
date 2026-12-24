'use client';

import { BadgeRow } from '@/components/farm/Badges';
import { useFarmText } from '@/components/farm/farmPanels';
import { Face } from '@/components/play/Face';
import { roleLabel } from '@/components/play/format';
import { BIG, BIG_SIZES, PROJECTS, TIER, TWISTS, type FarmField, type FarmRole, type TwistOption } from '@/game/farm/catalog';
import {
  bigTeam,
  bigEnd,
  talkChance,
  twistBlock,
  twistCost,
  twistOf,
  type BigDeal,
  type FarmAction,
  type FarmState,
} from '@/game/farm/engine';

const HOUR = 3_600_000;
/** How the person from each client is dressed. */
const DRESS: Record<FarmField, FarmRole> = {
  ecommerce: 'marketer',
  fintech: 'accountant',
  healthtech: 'hr',
  gaming: 'designer',
};
const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

export function Trust({ mood }: { mood: number }) {
  const { t } = useFarmText();
  return (
    <span className="trust" role="img" aria-label={`${t('farm.big.trust')}: ${mood}/${BIG.top}`}>
      {Array.from({ length: BIG.top }, (_, i) => (
        <span key={i} className={i < mood ? 'on' : undefined}>
          ♥
        </span>
      ))}
    </span>
  );
}

function Client({ deal, title }: { deal: BigDeal; title: string }) {
  const { t } = useFarmText();
  return (
    <div className="surprise-head">
      <Face role={DRESS[deal.client]} name={deal.who} />
      <div>
        <h2>{title}</h2>
        <span className="meta">
          {deal.who} · {t(`farm.big.names.${deal.client}`)}
        </span>
      </div>
    </div>
  );
}

/** The contract under way, above the ordinary projects. */
export function BigCard({ state, now, onOpen }: { state: FarmState; now: number; onOpen: () => void }) {
  const { t, time } = useFarmText();
  const deal = state.big;
  if (!deal) return null;
  const working = deal.status === 'work';
  const left = (deal.dueAt ?? 0) - now;
  return (
    <div className="card big-card">
      <Client deal={deal} title={t('farm.big.title')} />
      {(working || deal.status === 'twist') && (
        <>
          <span className="meta">
            {t('farm.big.stage', { n: deal.stage + 1, all: BIG.stages })} · {t('farm.big.trust')}{' '}
            <Trust mood={deal.mood} />
          </span>
          <div className="work-progress" aria-hidden>
            <i style={{ width: `${(deal.stage / BIG.stages) * 100}%` }} />
          </div>
          <span className={left < 0 ? 'need' : 'meta'}>
            {left < 0
              ? t('farm.big.late', { time: time(bigEnd(deal) - now), pct: Math.round((1 - BIG.late) * 100) })
              : t('farm.big.left', { time: time(left) })}
          </span>
        </>
      )}
      {!working && (
        <button type="button" className="btn block" disabled={!!state.moving} onClick={onOpen}>
          {t('farm.big.open')}
        </button>
      )}
    </div>
  );
}

/** A big client asks something or says goodbye. It can wait, the deadline cannot. */
export function BigDialog({
  state,
  deal,
  now,
  act,
  onClose,
}: {
  state: FarmState;
  deal: BigDeal;
  now: number;
  act: (action: FarmAction) => void;
  onClose: () => void;
}) {
  const { t, fmt, time } = useFarmText();
  const crew = (roles: FarmRole[]) =>
    [...new Set(roles)]
      .map((r) => {
        const n = roles.filter((x) => x === r).length;
        return n > 1 ? `${n} × ${roleLabel(t, r)}` : roleLabel(t, r);
      })
      .join(' + ');
  const { kind, load, days } = BIG_SIZES[deal.size]!;
  const twist = twistOf(deal);
  const name = deal.who;
  const pct = Math.round(talkChance(state) * 100);
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.big.${key}`, params);
  const pick = (choice: number) => {
    act({ type: 'ANSWER_BIG', id: deal.id, choice });
    onClose();
  };

  const effects = (o: TwistOption): string => {
    const cost = twistCost(state, o);
    const more = o.price ? say('price', { pct: Math.round((o.price - 1) * 100) }) : '';
    const lines = [
      ...(cost ? [`−${fmt(cost)}`] : []),
      ...(o.work ? [say('work', { pct: Math.round((o.work - 1) * 100) })] : []),
      ...(o.hours ? [say('sooner', { time: time(-o.hours * HOUR) })] : []),
      ...(o.away ? [say('away', { time: time(o.away * HOUR) })] : []),
      ...(o.talk ? [say('chance', { pct, what: more })] : more ? [more] : []),
      ...(o.mood ? [say('mood', { n: signed(o.mood) })] : []),
    ];
    return lines.join(' · ') || say('nothing');
  };
  const option = (choice: number, label: string, meta: string, need?: string | null) => (
    <button key={choice} type="button" className="field-card" disabled={!!need} onClick={() => pick(choice)}>
      <span>
        <b>{label}</b>
        <span className="meta">{meta}</span>
        {need && <span className="need">{need}</span>}
      </span>
    </button>
  );
  const frame = (title: string, body: React.ReactNode, close: React.ReactNode) => (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="dialog small surprise" onClick={(e) => e.stopPropagation()}>
        <Client deal={deal} title={title} />
        {body}
        {close}
      </div>
    </div>
  );
  const later = (
    <button type="button" className="btn-ghost block" onClick={onClose}>
      {t('farm.effect.later')}
    </button>
  );

  if (deal.status === 'offer') {
    const { need, missing } = bigTeam(state, deal);
    const regular = state.regulars?.[deal.client] ?? 0;
    return frame(
      say('title'),
      <>
        <p>{say(`pitch.${deal.client}`)}</p>
        <ul className="plain big-terms">
          <li>{say('terms.stages', { n: BIG.stages, name: t(`farm.projects.${kind}`) })}</li>
          {deal.also && (
            <li>
              {say('terms.fields', { a: t(`farm.field.names.${deal.client}`), b: t(`farm.field.names.${deal.also}`) })}
            </li>
          )}
          <li>{say('terms.team', { crew: crew(need), max: BIG.crew })}</li>
          <li>{say('terms.time', { time: time(PROJECTS[kind].ms * load * TIER.middle.time) })}</li>
          <li>{say('terms.days', { days })}</li>
          <li>
            {say('terms.pay')} <b>{fmt(deal.price * BIG.stages)}</b>
            {regular > 0 && ` · ${say('regular', { pct: Math.round(regular * BIG.regular * 100) })}`}
          </li>
        </ul>
        {missing.length > 0 && <p className="need">{say('short', { crew: crew(missing) })}</p>}
        {option(0, say('accept'), say('mood3'))}
        {option(1, say('haggle'), say('haggleHint', { pct, more: Math.round((BIG.haggle - 1) * 100) }))}
        {option(2, say('decline'), say('declineHint'))}
        <p className="meta">{say('waits', { time: time(bigEnd(deal) - now) })}</p>
      </>,
      later,
    );
  }
  if (twist) {
    return frame(
      say(`twist.${twist}.title`),
      <>
        <p>{say(`twist.${twist}.text`, { name })}</p>
        <p className="meta">
          {say('trust')} <Trust mood={deal.mood} /> ·{' '}
          {say('left', { time: time(Math.max(0, deal.dueAt! - now)) })}
        </p>
        {TWISTS[twist].map((o, i) => {
          const block = twistBlock(state, o);
          return option(
            i,
            say(`twist.${twist}.o${i}`),
            effects(o),
            block &&
              (block === 'role'
                ? t('farm.effect.needs', { role: roleLabel(t, o.needs!) })
                : block === 'sales'
                  ? say('noSales')
                  : t('farm.effect.money')),
          );
        })}
      </>,
      later,
    );
  }
  const end = deal.status === 'lost' ? 'lost' : (deal.outcome ?? 'good');
  const sure = deal.status === 'lost' ? 0 : BIG.sure[deal.outcome ?? 'good'];
  return frame(
    say(`end.${end}.title`),
    <>
      <p>{say(`end.${end}.text`)}</p>
      {deal.status === 'done' && (
        <p className="meta">
          {say('trust')} <Trust mood={deal.mood} />
        </p>
      )}
      {deal.awards?.map((k) => (
        <div key={k} className="badge-new">
          <BadgeRow got={[k]} />
          {t('farm.awards.got', { name: t(`farm.awards.${k}`) })}
        </div>
      ))}
      {sure > 0 && <p>{t('farm.effect.sure', { n: sure })}</p>}
    </>,
    <button type="button" className="btn block big-ok" onClick={() => pick(0)}>
      {t('common.ok')}
    </button>,
  );
}
