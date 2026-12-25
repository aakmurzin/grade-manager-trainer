'use client';

import { BadgeList } from '@/components/farm/Badges';
import { Fragment, useState } from 'react';
import { BIG, FARM_DOMAINS, FIELDS, FIX, FREE_STARS, HOUR, INVOICE, LEADS, MIN, REPICK_LEVEL, SECOND, STARS, STAR_PRICE, type FarmField } from '@/game/farm/catalog';
import {
  awardsOf,
  bigsOf,
  canPickField,
  canPickSecond,
  fameOf,
  fieldsOf,
  levelOf,
  secondReady,
  starsOf,
  starWaits,
  type FarmState,
} from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

const ICON: Record<FarmField, string> = {
  ecommerce: 'ui/project_shop',
  fintech: 'ui/bubble_money',
  healthtech: 'ui/heart_green',
  gaming: 'decor/arcade',
};

type Fact = { key: string; good: boolean; params?: Record<string, number> };
const pct = (share: number) => Math.round(Math.abs(share) * 100);

/** What sets an industry apart, straight from its numbers, so the text never lags behind the rules. */
export function factsOf(f: FarmField): Fact[] {
  const x = FIELDS[f];
  const pay = INVOICE.max / MIN;
  const all: (Fact | false | undefined)[] = [
    x.leads < 1 && { key: 'leads', good: true, params: { min: Math.round((LEADS.every * x.leads) / MIN), usual: LEADS.every / MIN } },
    x.back > 0 && { key: 'back', good: true, params: { pct: pct(x.back) } },
    x.hit && { key: 'hit', good: true, params: { pct: pct(x.hit.chance), n: x.hit.price } },
    x.price > 1 && { key: 'price', good: true, params: { pct: pct(x.price - 1) } },
    x.size > 0 && { key: 'big', good: true },
    x.queue > 1 && { key: 'many', good: true, params: { pct: pct(x.queue - 1) } },
    x.time < 1 && { key: 'faster', good: true, params: { pct: pct(1 - x.time) } },
    x.close > 0 && { key: 'easier', good: true, params: { pct: pct(x.close) } },
    x.bugs < 1 && { key: 'clean', good: true, params: { pct: pct(1 - x.bugs) } },
    x.pay < 1 && { key: 'quick', good: true, params: { min: Math.round(pay * x.pay), usual: pay } },
    x.flop && { key: 'flop', good: false, params: { pct: pct(x.flop.chance), left: pct(x.flop.price) } },
    x.leads > 1 && { key: 'rare', good: false, params: { min: Math.round((LEADS.every * x.leads) / MIN), usual: LEADS.every / MIN } },
    x.queue < 1 && { key: 'few', good: false, params: { pct: pct(1 - x.queue) } },
    x.price < 1 && { key: 'cheap', good: false, params: { pct: pct(1 - x.price) } },
    x.close < 0 && { key: 'harder', good: false, params: { pct: pct(x.close) } },
    x.fine > 0 && { key: 'fine', good: false, params: { pct: pct(FIX.cut + x.fine), usual: pct(FIX.cut) } },
    x.bugs > 1 && { key: 'bugs', good: false, params: { pct: pct(x.bugs - 1) } },
    x.time > 1 && { key: 'slower', good: false, params: { pct: pct(x.time - 1) } },
    x.pay > 1 && { key: 'wait', good: false, params: { h: (INVOICE.max * x.pay) / HOUR, usual: pay } },
    x.size < 0 && { key: 'small', good: false },
  ];
  return all.filter((v): v is Fact => !!v);
}

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" role="img" aria-label={`${count}/${STARS.length}`}>
      {STARS.map((_, i) => (
        <span key={i} className={i < count ? 'on' : undefined}>
          ★
        </span>
      ))}
    </span>
  );
}

function Progress({ state, field }: { state: FarmState; field: FarmField }) {
  const { t } = useLocale();
  const stars = starsOf(state, field);
  const next = STARS[stars];
  return (
    <p className="meta">
      <Stars count={stars} />{' '}
      {next == null
        ? t('farm.field.top')
        : starWaits(state, field)
          ? t('farm.field.wants', { n: stars - FREE_STARS + 1, name: t(`farm.field.names.${field}`) })
          : t('farm.field.next', { have: fameOf(state, field), need: next })}
    </p>
  );
}

/** What a second field asks for, and how far the team is with each of them. */
function Second({ state, onPick }: { state: FarmState; onPick: (field: FarmField) => void }) {
  const { t } = useLocale();
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.second.${key}`, params);
  return (
    <>
      <h3>{say('title')}</h3>
      <p className="meta">{say('hint', { level: SECOND.level, n: SECOND.people })}</p>
      {canPickSecond(state) &&
        FARM_DOMAINS.filter((f) => f !== state.field).map((f) => {
          const { people, senior, ready } = secondReady(state, f);
          const name = t(`farm.field.names.${f}`);
          return (
            <button
              key={f}
              type="button"
              className="field-card"
              disabled={!ready}
              onClick={() => window.confirm(say('confirm', { name })) && onPick(f)}
            >
              <img className="px" src={pxUrl(ICON[f])} alt="" />
              <span>
                <b>{name}</b>
                <span className={people >= SECOND.people ? 'fit' : 'need'}>
                  {say('people', { have: Math.min(people, SECOND.people), need: SECOND.people })}
                </span>
                <span className={senior ? 'fit' : 'need'}>{say(senior ? 'senior' : 'noSenior')}</span>
              </span>
            </button>
          );
        })}
    </>
  );
}

/** Without a field yet it cannot be closed: the choice sets the pace of the whole company. */
export function FieldDialog({
  state,
  onPick,
  onSecond,
  onClose,
}: {
  state: FarmState;
  onPick: (field: FarmField) => void;
  /** Opens a second field next to the first one. */
  onSecond: (field: FarmField) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const { field } = state;
  const choosing = canPickField(state);
  const bigs = bigsOf(state);
  const pick = (f: FarmField) => {
    if (field && !window.confirm(t('farm.field.confirm', { name: t(`farm.field.names.${f}`) }))) return;
    onPick(f);
  };
  const [open, setOpen] = useState<FarmField | null>(null);
  const about = (f: FarmField, full = true) => (
    <>
      <img className="px" src={pxUrl(ICON[f])} alt="" />
      <span>
        <b>{t(`farm.field.names.${f}`)}</b>
        <span className="field-gist">{t(`farm.field.rules.${f}`)}</span>
        {full && factsOf(f).map(({ key, good, params }) => (
          <span key={key} className={`field-fact ${good ? 'plus' : 'minus'}`}>
            {t(`farm.field.facts.${key}`, params)}
          </span>
        ))}
        {full && (
          <span className="meta field-tip">
            <b>{t('farm.field.how')}</b> {t(`farm.field.tips.${f}`)}
          </span>
        )}
        <span className="fit">{t(`farm.field.fits.${f}`)}</span>
      </span>
    </>
  );
  return (
    <div className="overlay" role="dialog" aria-modal="true" onClick={field ? onClose : undefined}>
      <div className="dialog small" onClick={(e) => e.stopPropagation()}>
        <h2>{t(field ? 'farm.field.mine' : 'farm.field.title')}</h2>
        {field ? (
          <>
            {fieldsOf(state).map((f) => (
              <Fragment key={f}>
                <div className="field-card">{about(f)}</div>
                <Progress state={state} field={f} />
              </Fragment>
            ))}
            <p className="meta">
              {t('farm.field.stars', { pct: Math.round(STAR_PRICE * 100) })} {t('farm.field.masters')}
            </p>
            {!state.second && !choosing && <Second state={state} onPick={onSecond} />}
            {levelOf(state) >= BIG.level && (
              <BadgeList got={awardsOf(state)} have={{ done: bigs.done, great: bigs.great, fields: bigs.fields.length }} />
            )}
            {choosing && <p>{t('farm.field.change', { level: REPICK_LEVEL })}</p>}
          </>
        ) : (
          <p className="meta">{t('farm.field.hint', { level: REPICK_LEVEL })}</p>
        )}
        {(field || open) && <p className="meta">{t('farm.field.only')}</p>}
        {choosing &&
          FARM_DOMAINS.filter((f) => f !== field).map((f) => (
            <Fragment key={f}>
              <button type="button" className="field-card" onClick={() => pick(f)}>
                {about(f, !!field || open === f)}
              </button>
              {!field && (
                <button type="button" className="field-more" aria-expanded={open === f} onClick={() => setOpen(open === f ? null : f)}>
                  {t(open === f ? 'farm.field.less' : 'farm.field.more')}
                </button>
              )}
            </Fragment>
          ))}
        {field && (
          <button type="button" className="btn block" onClick={onClose}>
            {t('common.ok')}
          </button>
        )}
      </div>
    </div>
  );
}
