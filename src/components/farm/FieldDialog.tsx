'use client';

import { BadgeList } from '@/components/farm/Badges';
import { Fragment } from 'react';
import { BIG, FARM_DOMAINS, FREE_STARS, REPICK_LEVEL, SECOND, STARS, STAR_PRICE, type FarmField } from '@/game/farm/catalog';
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
  const about = (f: FarmField) => (
    <>
      <img className="px" src={pxUrl(ICON[f])} alt="" />
      <span>
        <b>{t(`farm.field.names.${f}`)}</b>
        <span className="meta">{t(`farm.field.rules.${f}`)}</span>
        {!field && <span className="fit">{t(`farm.field.fits.${f}`)}</span>}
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
        {choosing &&
          FARM_DOMAINS.filter((f) => f !== field).map((f) => (
            <button key={f} type="button" className="field-card" onClick={() => pick(f)}>
              {about(f)}
            </button>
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
